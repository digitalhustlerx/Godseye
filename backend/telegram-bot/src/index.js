const API_BASE_URL = (process.env.GODSEYE_API_BASE_URL ?? "https://api.godseyes.digitalhustlerx.com").replace(/\/+$/, "");
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN ?? "";
const sessions = new Map();

// Force IPv4 for outbound fetch. The VPS resolves api.telegram.org to IPv6 by
// default but has no working IPv6 route to Telegram, so node's fetch fails
// every poll ("fetch failed"). IPv4 works consistently on this box.
import { setDefaultResultOrder } from "node:dns";
setDefaultResultOrder("ipv4first");

async function api(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { "content-type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) throw new Error(data?.error || data?.message || `API request failed with HTTP ${response.status}`);
  return data;
}

async function telegram(method, payload) {
  if (!TELEGRAM_BOT_TOKEN) throw new Error("TELEGRAM_BOT_TOKEN is required.");
  // IMPORTANT: getUpdates is a LONG-POLL — Telegram holds the connection open up to
  // `timeout` seconds (30s). The AbortSignal budget MUST exceed the poll window or the
  // request aborts mid-poll on slightly unstable egress, silently killing every update
  // cycle (the bot stays "active" but never delivers a message).
  const abortMs = method === "getUpdates" ? 75000 : 30000; // polls at 30s -> budget 75s
  try {
    const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(abortMs),
    });
    const data = await response.json();
    if (!data.ok) throw new Error(data.description || "Telegram API request failed.");
    return data.result;
  } catch (err) {
    if (err.name === "TimeoutError" || err.code === "ETIMEDOUT") {
      console.log(`[telegram] ${method} timed out, retrying...`);
      return null;
    }
    throw err;
  }
}

function session(chatId) {
  const key = String(chatId);
  if (!sessions.has(key)) sessions.set(key, { licenseKey: null, siteId: null, conversationId: null, pendingTaskId: null });
  return sessions.get(key);
}

async function send(chatId, text) {
  return telegram("sendMessage", { chat_id: chatId, text });
}

async function findSitesForLicense(licenseKey) {
  const data = await api(`/api/sites?licenseKey=${encodeURIComponent(licenseKey)}&active=true`);
  return data.sites || [];
}

async function handleCommand(chatId, text) {
  const state = session(chatId);
  const [command, ...rest] = text.trim().split(/\s+/);

  if (command === "/start" || command === "/help") {
    state.onboarding = true;
    // Chill onboarding: welcome, quick assessment prompt, and a soft offer of
    // the $1 Taste plan so new users see value before any credit block.
    return send(
      chatId,
      "👁️ Welcome to GodsEye — hire an agent to build your business.\n\n" +
        "This is your onboarding. Take a breath, no setup app, no dashboard — just chat here.\n\n" +
        "Quick question to tailor everything: what are you building?\n" +
        "1️⃣ A business / store\n" +
        "2️⃣ A blog or content site\n" +
        "3️⃣ Just curious — show me what it can do\n\n" +
        "Reply with 1, 2, or 3. Or type /menu to see what the agent can already do.\n\n" +
        "Psst — there's a $1 Taste plan to try every feature once. Type /taste to see it."
    );
  }

  if (command === "/menu") {
    return send(
      chatId,
      "Here's what your agent can do on your behalf:\n" +
        "• Content — write, format, schedule posts and pages\n" +
        "• Store — check orders, update products, adjust prices\n" +
        "• Security — monitor site health 24/7\n" +
        "• Marketing — find customers, run campaigns\n" +
        "• Revenue — manage payments and plans\n\n" +
        "Connect a license with /connect <license_key>, or start with /taste for the $1 plan."
    );
  }

  if (command === "/taste" || command === "/plan") {
    // Pay-through-the-bot: surface the $1 Taste plan and its pay link.
    return send(
      chatId,
      "The $1 Taste plan:\n\n" +
        "• 100 credits — try every feature once\n" +
        "• 1 WordPress site\n" +
        "• Content, store, security, marketing\n" +
        "• Credits expire after ~7 days, then you re-subscribe to keep the agent working\n\n" +
        "Ready? Open the site and grab it:\n" +
        "https://godseye-staging.62.84.186.1.sslip.io/start?plan=taste&tg=" + chatId + "\n\n" +
        "Once you pay, your Telegram comes online and the agent is live for you."
    );
  }

  if (command === "/status" && false) {
    // placeholder — actual /status is below
  }

  if (command === "/connect") {
    const licenseKey = rest[0];
    if (!licenseKey) return send(chatId, "Usage: /connect <license_key>");
    await api(`/api/licenses/${licenseKey}`);
    const sites = await findSitesForLicense(licenseKey);
    state.licenseKey = licenseKey;
    state.siteId = sites[0]?.id ?? null;
    return send(chatId, state.siteId ? `Connected. Active site: ${state.siteId}` : "License connected. Install/connect the WordPress plugin, then use /sites.");
  }

  if (command === "/sites") {
    if (!state.licenseKey) return send(chatId, "Connect a license first with /connect <license_key>.");
    const sites = await findSitesForLicense(state.licenseKey);
    if (!sites.length) return send(chatId, "No sites found for this license yet.");
    return send(chatId, sites.map((site) => `${site.id} - ${site.name} - ${site.connectionStatus} - plugin ${site.pluginVersion || "unknown"}`).join("\n"));
  }

  if (command === "/site") {
    const siteId = rest[0];
    if (!siteId) return send(chatId, "Usage: /site <site_id>");
    await api(`/api/sites/${siteId}`);
    state.siteId = siteId;
    return send(chatId, `Active site set to ${siteId}.`);
  }

  if (command === "/status") {
    if (!state.siteId) return send(chatId, "No active site. Use /connect and /site first.");
    const data = await api(`/api/sites/${state.siteId}`);
    return send(chatId, `${data.site.name}: ${data.site.connectionStatus}. Plugin: ${data.site.pluginVersion || "unknown"}. Last bridge check: ${data.site.lastBridgeCheckAt || "not checked"}.`);
  }

  if (command === "/approve") {
    if (!state.pendingTaskId) return send(chatId, "No pending task to approve.");
    const data = await api(`/api/tasks/${state.pendingTaskId}/approve`, { method: "POST" });
    state.pendingTaskId = null;
    return send(chatId, data.task.result?.message || "Task approved and executed.");
  }

  if (command === "/reject") {
    if (!state.pendingTaskId) return send(chatId, "No pending task to reject.");
    await api(`/api/tasks/${state.pendingTaskId}/reject`, { method: "POST" });
    state.pendingTaskId = null;
    return send(chatId, "Task rejected.");
  }

  return send(chatId, "Unknown command. Use /help.");
}

export async function planTelegramMessage({ siteId, conversationId, text }) {
  return api("/api/tasks/plan", {
    method: "POST",
    body: JSON.stringify({ siteId, conversationId, prompt: text }),
  });
}

async function handleMessage(message) {
  const chatId = message.chat.id;
  const text = message.text || "";
  const state = session(chatId);

  try {
    if (text.startsWith("/")) return await handleCommand(chatId, text);

    // Onboarding assessment replies (1/2/3 from /start) — warm, tailored nudge.
    if (state.onboarding && ["1", "2", "3"].includes(text.trim())) {
      state.onboarding = false;
      const paths = {
        "1": "A business/store — the agent can manage your store, payments (Flutterwave / Polar.sh), content, and find customers.\n\nType /connect <license> to link it, or /taste to start on the $1 plan.",
        "2": "A blog/content site — the agent writes, formats, and schedules your posts 24/7 and keeps the site healthy.\n\nType /connect <license> to link it, or /taste to start on the $1 plan.",
        "3": "Let's show you. Here's what it can do:\n• Content — write & schedule posts\n• Store — orders, products, prices\n• Security — 24/7 monitoring\n• Marketing — find customers\n\nWant to try it? /taste is the $1 plan; or /connect <license> if you have a key.",
      }[text.trim()];
      return send(chatId, paths[text.trim()] || "What are you building?");
    }

    // If they never picked a path, treat the first non-command as starting.
    if (state.onboarding) {
      state.onboarding = false;
    }

    // Soft credit/plan block: if the account is on a lapsed (cold) plan or out
    // of credits, offer the $1 plan instead of failing silently.
    const account = await api(`/api/account`).catch(() => null);
    const cold = account && (account.plan_status === "cold" || account.next_step === "resubscribe");
    if (cold || (account && Number(account.subscription?.credits_remaining) <= 0)) {
      return send(
        chatId,
        "You're out of the trial window (or your taste credits are spent) — the agent is paused. That's intentional: it goes cold so nothing runs without you.\n\n" +
          "Re-subscribe with the $1 Taste plan (or your plan) and the agent wakes right back up for you:\n" +
          "https://godseye-staging.62.84.186.1.sslip.io/start?plan=taste&tg=" + chatId + "\n\n" +
          "One tap and you're back in."
      );
    }

    if (!state.siteId) return await send(chatId, "Connect a site first with /connect <license_key>.");

    const planned = await planTelegramMessage({ siteId: state.siteId, conversationId: state.conversationId, text });
    state.conversationId = planned.conversationId;
    state.pendingTaskId = planned.task.id;
    const needsApproval = planned.task.plan.operations.some((operation) => operation.requiresApproval);

    if (!needsApproval) {
      const executed = await api(`/api/tasks/${planned.task.id}/approve`, { method: "POST" });
      state.pendingTaskId = null;
      return await send(chatId, executed.task.result?.message || "Task executed.");
    }

    return await send(chatId, `${planned.task.plan.summary}\nApprove with /approve or reject with /reject.`);
  } catch (error) {
    // Treat any "cold" 403 from the backend as the soft-block too.
    const msg = error instanceof Error ? error.message : "Unknown error";
    if (/cold|expire|inactive|resubscribe|credits/.test(msg)) {
      return await send(
        chatId,
        "Your plan went cold (trial window lapsed or credits spent). The agent is paused until you re-subscribe — grab the $1 Taste plan to wake it up:\n" +
          "https://godseye-staging.62.84.186.1.sslip.io/start?plan=taste&tg=" + chatId
      );
    }
    return await send(chatId, `Godseye error: ${msg}`);
  }
}

export async function runPolling() {
  if (!TELEGRAM_BOT_TOKEN) {
    console.log("Set TELEGRAM_BOT_TOKEN to start the Telegram bot.");
    return;
  }

  let offset = 0;
  console.log("Godseye Telegram bot polling started.");
  while (true) {
    try {
      const updates = await telegram("getUpdates", { offset, timeout: 30 });
      if (!updates) continue; // timeout, retry
      for (const update of updates) {
        offset = update.update_id + 1;
        if (update.message?.text) await handleMessage(update.message);
      }
    } catch (err) {
      console.error(`[telegram] Polling error: ${err.message}`);
      await new Promise(r => setTimeout(r, 5000)); // wait before retry
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runPolling().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
