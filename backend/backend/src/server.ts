import http from "node:http";
import { agents } from "./agents.ts";
import { executePlan } from "./executor.ts";
import { createPlan, estimateTokens } from "./planner.ts";
import { Store } from "./store.ts";
import { handleMagicLinkRequest, handleMagicLinkVerify, handleMagicLinkAuth } from "./magic-link.ts";
import type { Operation } from "./types.ts";

const store = new Store();
const PORT = Number(process.env.PORT ?? 8787);

// GOD-14: the landing/referral API (Godseye Landing Page API) that owns the
// referral ledger + reward ladder. The agent backend proxies referral lookups
// from the WordPress plugin using a license key as the identity. Overridable
// in the backend .env (LANDING_API_BASE_URL) for local testing.
const LANDING_API_BASE_URL = (process.env.LANDING_API_BASE_URL ?? "https://godseye.digitalhustlerx.com").replace(/\/+$/, "");

const plans = [
  { id: "trial", name: "Trial", monthlyUsd: 0, siteLimit: 1, actionLimit: 50 },
  { id: "starter", name: "Starter", monthlyUsd: 9, siteLimit: 1, actionLimit: 500 },
  { id: "pro", name: "Pro", monthlyUsd: 29, siteLimit: 3, actionLimit: 2000 },
  { id: "agency", name: "Agency", monthlyUsd: 99, siteLimit: 10, actionLimit: 10000 },
];

const allowedOrigins = new Set([
  "https://app.digitalhustlerx.com",
  "https://godseye.digitalhustlerx.com",
  "https://godseyes.digitalhustlerx.com",
  "https://api.godseyes.digitalhustlerx.com",
  "http://100.118.153.40:8790",
  "http://localhost:8790",
  "http://127.0.0.1:8790",
]);

const rateLimits = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 180;

function logEvent(event: string, details: Record<string, unknown>) {
  console.log(JSON.stringify({ event, at: new Date().toISOString(), ...details }));
}

function clientIp(req: http.IncomingMessage) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) return forwarded.split(",")[0].trim();
  return req.socket.remoteAddress ?? "unknown";
}

function isRateLimited(req: http.IncomingMessage) {
  const key = `${clientIp(req)}:${new URL(req.url ?? "/", "http://localhost").pathname}`;
  const now = Date.now();
  const bucket = rateLimits.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateLimits.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_LIMIT_MAX_REQUESTS;
}

function activeSites(sites: Array<ReturnType<Store["getSite"]>>) {
  const latest = new Map<string, NonNullable<ReturnType<Store["getSite"]>>>();
  for (const site of sites) {
    if (!site) continue;
    const key = `${site.licenseKey}:${site.url}`;
    const current = latest.get(key);
    const currentTime = current ? Date.parse(current.lastVerifiedAt ?? current.updatedAt ?? current.createdAt) : 0;
    const siteTime = Date.parse(site.lastVerifiedAt ?? site.updatedAt ?? site.createdAt);
    if (!current || siteTime >= currentTime) latest.set(key, site);
  }
  return Array.from(latest.values());
}

function publicSite(site: NonNullable<ReturnType<Store["getSite"]>>) {
  const { backendSecret, ...safeSite } = site;
  return safeSite;
}

function corsHeaders(req: http.IncomingMessage) {
  const origin = req.headers.origin;
  const allowOrigin = typeof origin === "string" && allowedOrigins.has(origin) ? origin : "";
  return {
    ...(allowOrigin ? { "access-control-allow-origin": allowOrigin } : {}),
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type",
    "access-control-max-age": "86400",
    vary: "Origin",
  };
}

function json(req: http.IncomingMessage, res: http.ServerResponse, statusCode: number, payload: unknown) {
  res.writeHead(statusCode, { "content-type": "application/json; charset=utf-8", ...corsHeaders(req) });
  res.end(JSON.stringify(payload, null, 2));
}

async function readBody(req: http.IncomingMessage) {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

function notFound(res: http.ServerResponse) {
  res.writeHead(404, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify({ ok: false, error: "Not found" }, null, 2));
}

function badRequest(req: http.IncomingMessage, res: http.ServerResponse, message: string) {
  json(req, res, 400, { ok: false, error: message });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
  const { pathname } = url;

  if (req.method === "OPTIONS") {
    res.writeHead(204, corsHeaders(req));
    res.end();
    return;
  }

  if (pathname.startsWith("/api/") && isRateLimited(req)) {
    json(req, res, 429, { ok: false, error: "Rate limit exceeded" });
    return;
  }

  if (req.method === "GET" && pathname === "/health") {
    json(req, res, 200, {
      ok: true,
      service: "godseye-backend",
      level: "1-20 scaffold",
      customers: Object.keys(store.getState().customers).length,
      sites: Object.keys(store.getState().sites).length,
      conversations: Object.keys(store.getState().conversations).length,
      tasks: Object.keys(store.getState().tasks).length,
    });
    return;
  }

  if (req.method === "GET" && pathname === "/api/agents") {
    json(req, res, 200, { ok: true, agents });
    return;
  }

  if (req.method === "GET" && pathname === "/api/usage") {
    json(req, res, 200, { ok: true, usage: Object.values(store.getState().usage) });
    return;
  }

  if (req.method === "GET" && pathname === "/api/plans") {
    const polarToken = process.env.POLAR_TOKEN;
    json(req, res, 200, { 
      ok: true, 
      plans, 
      billingMode: polarToken ? "polar" : "manual"
    });
    return;
  }

  if (req.method === "GET" && pathname === "/api/sites") {
    const licenseKey = url.searchParams.get("licenseKey");
    const activeOnly = url.searchParams.get("active") === "true";
    let sites = Object.values(store.getState().sites);
    if (licenseKey) sites = sites.filter((site) => site.licenseKey === licenseKey);
    if (activeOnly) sites = activeSites(sites);
    json(req, res, 200, { ok: true, sites: sites.map(publicSite) });
    return;
  }

  if (req.method === "POST" && pathname === "/api/signup") {
    const body = (await readBody(req)) as { name?: string; email?: string; plan?: string };
    if (!body.name || !body.email) {
      badRequest(req, res, "name and email are required");
      return;
    }
    const plan = plans.some((item) => item.id === body.plan) ? body.plan! : "starter";
    const customer = store.createCustomer(body.name, body.email);
    const license = store.createLicense(customer.id, plan);
    logEvent("signup.created", { customerId: customer.id, plan });
    json(req, res, 201, {
      ok: true,
      customer,
      license,
      onboarding: {
        backendUrl: "https://api.godseyes.digitalhustlerx.com",
        pluginZip: "/dist/godseye-bridge-0.2.0.zip",
      },
    });
    return;
  }

  if (req.method === "POST" && pathname === "/api/auth/magic-link") {
    const body = (await readBody(req)) as { email?: string };
    return handleMagicLinkRequest(req, res, store, body);
  }

  if (req.method === "POST" && pathname === "/api/auth/verify-magic-link") {
    const body = (await readBody(req)) as { token?: string; email?: string };
    return handleMagicLinkVerify(req, res, store, body);
  }

  // Backward-compatible aliases: /api/auth/login and /api/auth/register
  // both delegate to the magic-link request flow (no password needed).
  if (req.method === "POST" && (pathname === "/api/auth/login" || pathname === "/api/auth/register")) {
    const body = (await readBody(req)) as { email?: string };
    return handleMagicLinkRequest(req, res, store, body);
  }

  if (req.method === "GET" && pathname === "/api/auth/me") {
    const authHeader = req.headers.authorization;
    return handleMagicLinkAuth(req, res, store, authHeader);
  }

  if (req.method === "POST" && pathname === "/api/billing/checkout") {
    const body = (await readBody(req)) as { customerId?: string; plan?: string };
    if (!body.customerId || !body.plan) {
      badRequest(req, res, "customerId and plan are required");
      return;
    }
    const plan = plans.find((item) => item.id === body.plan);
    if (!plan) {
      badRequest(req, res, "Unknown plan");
      return;
    }
    json(req, res, 200, {
      ok: true,
      mode: process.env.STRIPE_SECRET_KEY ? "stripe_not_configured_in_scaffold" : "manual",
      checkoutUrl: null,
      message: "Billing is in manual/test mode until Stripe keys and webhook handling are configured.",
      plan,
    });
    return;
  }

  if (req.method === "POST" && pathname === "/api/billing/webhook") {
    const body = await readBody(req);
    const polarToken = process.env.POLAR_TOKEN;
    const isPolarMode = !!polarToken;

    logEvent("webhook.received", { 
      billingMode: isPolarMode ? "polar" : "manual",
      hasPolarToken: !!polarToken,
      eventType: body.type,
      bodyKeys: Object.keys(body)
    });

    // TODO: Implement actual subscription mutation when Polar webhook signature verification is ready
    // For now, log and acknowledge receipt
    json(req, res, 200, {
      ok: true,
      mode: isPolarMode ? "polar" : "manual",
      message: isPolarMode 
        ? "Webhook received. Polar integration active (mutation pending implementation)."
        : "Webhook received. Subscription mutation is pending integration.",
    });
    return;
  }

  if (req.method === "POST" && pathname === "/api/licenses") {
    const body = (await readBody(req)) as { name?: string; email?: string; plan?: string };
    if (!body.name || !body.email) {
      badRequest(req, res, "name and email are required");
      return;
    }
    const customer = store.createCustomer(body.name, body.email);
    const license = store.createLicense(customer.id, body.plan ?? "starter");
    json(req, res, 201, { ok: true, customer, license });
    return;
  }

  if (req.method === "GET" && pathname.startsWith("/api/licenses/")) {
    const key = pathname.split("/").pop() ?? "";
    const license = store.getLicense(key);
    if (!license) {
      notFound(res);
      return;
    }
    // GOD-14: expose the owning customer's email so the bot can resolve a
    // license key back to the referral identity (drives the activation hook).
    const customer = store.getCustomer(license.customerId);
    json(req, res, 200, { ok: true, license: { ...license, email: customer?.email ?? null } });
    return;
  }

  // GOD-14 §B: in-product "Bring your team" referral surface for the WordPress
  // plugin. The plugin only knows its license key; we resolve the owner's email,
  // then proxy the landing API's referral token + reward ladder so the plugin can
  // show the user's personal link. No email is ever required from the plugin.
  if (req.method === "GET" && pathname.startsWith("/api/referral/link")) {
    const licenseKey = url.searchParams.get("licenseKey")?.trim() ?? "";
    if (!licenseKey) {
      badRequest(req, res, "licenseKey is required");
      return;
    }
    const license = store.getLicense(licenseKey);
    if (!license) {
      json(req, res, 404, { ok: false, error: "License not found" });
      return;
    }
    const customer = store.getCustomer(license.customerId);
    const email = customer?.email ?? "";
    if (!email) {
      json(req, res, 404, { ok: false, error: "No customer email for this license" });
      return;
    }
    try {
      const [tokenRes, statsRes] = await Promise.all([
        fetch(`${LANDING_API_BASE_URL}/api/referral?email=${encodeURIComponent(email)}`),
        fetch(`${LANDING_API_BASE_URL}/api/referral/stats?email=${encodeURIComponent(email)}`),
      ]);
      const tokenData = (await tokenRes.json()) as Record<string, unknown>;
      const statsData = (await statsRes.json()) as Record<string, unknown>;
      const referralToken = String(tokenData.referral_token ?? "");
      json(req, res, 200, {
        ok: true,
        email,
        referral_token: referralToken || null,
        referral_link: referralToken ? `${LANDING_API_BASE_URL}/?ref=${encodeURIComponent(referralToken)}` : null,
        stats: statsRes.ok ? statsData : null,
        license: { key: license.key, plan: license.plan, status: license.status },
      });
    } catch (e: any) {
      json(req, res, 502, { ok: false, error: `Referral service unreachable: ${e?.message ?? "unknown error"}` });
    }
    return;
  }

  if (req.method === "POST" && pathname === "/api/sites/connect") {
    const body = (await readBody(req)) as {
      licenseKey?: string;
      siteUrl?: string;
      siteName?: string;
      bridgeUrl?: string;
      pluginVersion?: string;
      wpVersion?: string;
    };
    if (!body.licenseKey || !body.siteUrl || !body.siteName) {
      badRequest(req, res, "licenseKey, siteUrl, and siteName are required");
      return;
    }
    const license = store.getLicense(body.licenseKey);
    const expired = license?.expiresAt ? Date.parse(license.expiresAt) <= Date.now() : true;
    if (!license || license.status !== "active" || !license.paid || expired) {
      json(req, res, 403, { ok: false, error: "Active paid license required" });
      return;
    }
    store.touchLicense(body.licenseKey);
    const site = store.createSite({
      customerId: license.customerId,
      licenseKey: license.key,
      name: body.siteName,
      url: body.siteUrl,
      bridgeUrl: body.bridgeUrl ?? null,
      pluginVersion: body.pluginVersion ?? null,
      wpVersion: body.wpVersion ?? null,
    });
    logEvent("site.connected", { siteId: site.id, customerId: site.customerId, pluginVersion: site.pluginVersion });
    json(req, res, 201, {
      ok: true,
      site: {
        id: site.id,
        name: site.name,
        url: site.url,
        connectionStatus: site.connectionStatus,
        backendSecret: site.backendSecret,
      },
    });
    return;
  }

  if (req.method === "POST" && pathname === "/api/sites/verify") {
    const body = (await readBody(req)) as { siteId?: string; backendSecret?: string };
    if (!body.siteId || !body.backendSecret) {
      badRequest(req, res, "siteId and backendSecret are required");
      return;
    }
    const site = store.verifySite(body.siteId, body.backendSecret);
    if (!site) {
      json(req, res, 403, { ok: false, error: "Invalid site credentials" });
      return;
    }
    json(req, res, 200, { ok: true, site: publicSite(site) });
    return;
  }

  if (req.method === "POST" && pathname === "/api/sites/capabilities") {
    const body = (await readBody(req)) as {
      siteId?: string;
      backendSecret?: string;
      capabilities?: Record<string, boolean>;
    };
    if (!body.siteId || !body.backendSecret || !body.capabilities) {
      badRequest(req, res, "siteId, backendSecret, and capabilities are required");
      return;
    }
    const site = store.updateCapabilities(body.siteId, body.backendSecret, body.capabilities);
    if (!site) {
      json(req, res, 403, { ok: false, error: "Invalid site credentials" });
      return;
    }
    json(req, res, 200, { ok: true, site: publicSite(site) });
    return;
  }

  if (req.method === "POST" && pathname === "/api/conversations") {
    const body = (await readBody(req)) as {
      siteId?: string;
      channel?: "telegram" | "dashboard" | "api";
      title?: string;
    };
    if (!body.siteId) {
      badRequest(req, res, "siteId is required");
      return;
    }
    const site = store.getSite(body.siteId);
    if (!site) {
      notFound(res);
      return;
    }
    const conversation = store.createConversation({
      customerId: site.customerId,
      siteId: site.id,
      channel: body.channel ?? "api",
      title: body.title,
    });
    json(req, res, 201, { ok: true, conversation });
    return;
  }

  if (req.method === "GET" && pathname.startsWith("/api/conversations/")) {
    const conversationId = pathname.split("/").pop() ?? "";
    const conversation = store.getConversation(conversationId);
    if (!conversation) {
      notFound(res);
      return;
    }
    json(req, res, 200, { ok: true, conversation });
    return;
  }

  if (req.method === "POST" && pathname === "/api/tasks/plan") {
    const body = (await readBody(req)) as { siteId?: string; conversationId?: string; prompt?: string };
    if (!body.siteId || !body.prompt) {
      badRequest(req, res, "siteId and prompt are required");
      return;
    }
    const site = store.getSite(body.siteId);
    if (!site) {
      notFound(res);
      return;
    }
    const conversation =
      body.conversationId && store.getConversation(body.conversationId)
        ? store.getConversation(body.conversationId)!
        : store.createConversation({ customerId: site.customerId, siteId: site.id, channel: "api" });
    store.addMessage(conversation.id, "user", body.prompt);
    const plan = createPlan(body.prompt, site.capabilities);
    const task = store.createTask({
      customerId: site.customerId,
      siteId: site.id,
      conversationId: conversation.id,
      prompt: body.prompt,
      plan,
    });
    store.createUsage({
      customerId: site.customerId,
      taskId: task.id,
      provider: plan.provider,
      model: plan.model,
      estimatedTokens: estimateTokens(body.prompt),
      estimatedCostUsd: plan.provider === "ollama" ? 0 : 0.002,
    });
    json(req, res, 201, { ok: true, conversationId: conversation.id, task });
    return;
  }

  if (req.method === "POST" && pathname.match(/^\/api\/tasks\/[^/]+\/approve$/)) {
    const taskId = pathname.split("/")[3];
    const task = store.approveTask(taskId);
    if (!task) {
      notFound(res);
      return;
    }
    const site = store.getSite(task.siteId);
    if (!site) {
      notFound(res);
      return;
    }
    const result = await executePlan(site, task.plan.operations);
    const completed = store.completeTask(task.id, result);
    store.updateBridgeHealth(site.id, result.ok, result.ok ? null : result.message);
    store.addMessage(task.conversationId, "assistant", result.message);
    logEvent("task.executed", { taskId: task.id, siteId: site.id, ok: result.ok });
    json(req, res, 200, { ok: true, task: completed });
    return;
  }

  if (req.method === "POST" && pathname.match(/^\/api\/tasks\/[^/]+\/reject$/)) {
    const taskId = pathname.split("/")[3];
    const task = store.rejectTask(taskId);
    if (!task) {
      notFound(res);
      return;
    }
    store.addMessage(task.conversationId, "assistant", "Task rejected.");
    json(req, res, 200, { ok: true, task });
    return;
  }

  if (req.method === "GET" && pathname.startsWith("/api/tasks/")) {
    const taskId = pathname.split("/").pop() ?? "";
    const task = store.getTask(taskId);
    if (!task) {
      notFound(res);
      return;
    }
    json(req, res, 200, { ok: true, task });
    return;
  }

  if (req.method === "GET" && pathname.startsWith("/api/sites/")) {
    const siteId = pathname.split("/").pop() ?? "";
    const site = store.getSite(siteId);
    if (!site) {
      notFound(res);
      return;
    }
    json(req, res, 200, { ok: true, site: publicSite(site) });
    return;
  }

  if (req.method === "POST" && pathname.match(/^\/api\/sites\/[^/]+\/execute$/)) {
    const siteId = pathname.split("/")[3];
    const site = store.getSite(siteId);
    if (!site) {
      notFound(res);
      return;
    }
    const body = (await readBody(req)) as { operations?: Array<Record<string, unknown>> };
    if (!Array.isArray(body.operations) || body.operations.length === 0) {
      badRequest(req, res, "operations are required");
      return;
    }
    const result = await executePlan(
      site,
      body.operations.map((operation) => ({
        type: String(operation.type ?? "manual_review") as Operation["type"],
        title: String(operation.title ?? operation.type ?? "Operation"),
        requiresApproval: Boolean(operation.requiresApproval ?? false),
        arguments: (operation.arguments ?? {}) as Record<string, unknown>,
      })),
    );
    store.updateBridgeHealth(site.id, result.ok, result.ok ? null : result.message);
    logEvent("site.execute", { siteId: site.id, ok: result.ok, operations: body.operations.map((operation) => operation.type) });
    json(req, res, 200, { ok: true, site: publicSite(site), result });
    return;
  }

  
  if (req.method === "GET" && pathname === "/api/account") {
    const chatId = url.searchParams.get("telegramChatId")?.trim() ?? "";
    if (!chatId) { badRequest(req, res, "telegramChatId query is required"); return; }
    const customer = store.getCustomerByTelegramChatId(chatId);
    if (!customer) { json(req, res, 404, { ok: false, error: "No account bound to telegramChatId. Send /start to create one." }); return; }
    const license = Object.values(store.getState().licenses).find(l => l.customerId === customer.id) ?? null;
    json(req, res, 200, { ok: true, customer, license });
    return;
  }

  if (req.method === "POST" && pathname === "/api/telegram/signup-from-chat") {
    const body = (await readBody(req)) as { chatId?: string; name?: string; username?: string };
    if (!body.chatId) { badRequest(req, res, "chatId is required"); return; }
    let customer = store.getCustomerByTelegramChatId(body.chatId);
    let created = false;
    let license = customer ? (Object.values(store.getState().licenses).find(l => l.customerId === customer.id) ?? null) : null;
    if (!customer) {
      const name = body.name || `tg_${body.chatId}`;
      customer = store.createCustomer(name, `tg_${body.chatId}@godseye.ai`);
      store.setCustomerTelegram(customer.id, body.chatId);
      license = store.createLicense(customer.id, "trial");
      created = true;
    }
    logEvent("telegram.signup", { customerId: customer.id, chatId: body.chatId, created });
    json(req, res, created ? 201 : 200, { ok: true, created, customer, license, greeting: `Account ready, ${customer.name}.` });
    return;
  }

notFound(res);
});

server.listen(PORT, () => {
  console.log(`Godseye backend listening on http://localhost:${PORT}`);
});
