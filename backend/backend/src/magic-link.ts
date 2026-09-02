import { randomBytes } from "node:crypto";
import { Store } from "./store.ts";
import type { Customer, LicenseRecord, MagicToken } from "./store.ts";

const plans = [
  { id: "trial", name: "Trial", monthlyUsd: 0, siteLimit: 1, actionLimit: 50 },
  { id: "starter", name: "Starter", monthlyUsd: 9, siteLimit: 1, actionLimit: 500 },
  { id: "pro", name: "Pro", monthlyUsd: 29, siteLimit: 3, actionLimit: 2000 },
  { id: "agency", name: "Agency", monthlyUsd: 99, siteLimit: 10, actionLimit: 10000 },
];

// Token storage — in-memory + persisted via store
const MAGIC_TOKENS: Record<string, MagicToken> = {};

export function generateMagicLinkToken(): string {
  return randomBytes(32).toString("hex");
}

const MAGIC_TTL_MINUTES = 15;

export function createToken(email: string, customerId: string | null = null): MagicToken {
  const token: MagicToken = {
    token: generateMagicLinkToken(),
    email,
    customerId,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + MAGIC_TTL_MINUTES * 60_000).toISOString(),
    used: false,
  };
  MAGIC_TOKENS[token.token] = token;
  return token;
}

export function verifyToken(token: string): MagicToken | null {
  const entry = MAGIC_TOKENS[token];
  if (!entry) return null;
  if (entry.used) return null;
  if (Date.parse(entry.expiresAt) < Date.now()) return null;
  entry.used = true;
  return entry;
}

export async function sendMagicLinkEmail(email: string, link: string): Promise<boolean> {
  const resendKey = process.env.RESEND_API_KEY;
  
  // If Resend is configured, send real email
  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "Godseye <support@digitalhustlerx.com>",
          to: [email],
          subject: "Your GodsEye Magic Link",
          html: `
            <div style="background:#0A0A0A;color:#F2F2F2;padding:40px;border-radius:12px;font-family:Inter,sans-serif;max-width:500px;">
              <h1 style="color:#C4A484;font-family:'Space Grotesk',sans-serif;">Your GodsEye Magic Link</h1>
              <p style="margin:20px 0;">Click below to sign in. This link expires in ${MAGIC_TTL_MINUTES} minutes.</p>
              <a href="${link}" style="display:inline-block;background:#C4A484;color:#0A0A0A;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700;font-family:'Space Grotesk',sans-serif;">Open GodsEye</a>
              <p style="margin-top:24px;color:#999;font-size:0.85rem;">Or paste this link: <span style="color:#C4A484;word-break:break-all;">${link}</span></p>
            </div>
          `,
          text: `Your GodsEye Magic Link — click or paste: ${link} (expires in ${MAGIC_TTL_MINUTES} minutes)`,
        }),
      });
      if (res.ok) {
        console.log(`[MagicMail] Email sent to ${email}`);
        return true;
      } else {
        console.error(`[MagicMail] Resend error: ${res.status}`);
        return false;
      }
    } catch (e) {
      console.error("[MagicMail] Send failed:", e);
      return false;
    }
  }

  // Fallback: log the link (for dev/testing)
  console.log(`[MagicMail] No Resend key — magic link for ${email}: ${link}`);
  return false;
}


// CORS: allow requests from the Godseye frontend origins.
const ALLOWED_ORIGINS = new Set([
  "https://app.digitalhustlerx.com",
  "https://godseye.digitalhustlerx.com",
  "https://godseyes.digitalhustlerx.com",
  "https://api.godseyes.digitalhustlerx.com",
  "http://localhost:8790",
  "http://127.0.0.1:8790",
]);

function corsHeaders(req: { headers?: { origin?: string } }): Record<string, string> {
  const origin = req.headers?.origin;
  const allowOrigin = typeof origin === "string" && ALLOWED_ORIGINS.has(origin) ? origin : "*";
  return {
    "access-control-allow-origin": allowOrigin,
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type,authorization",
    "access-control-max-age": "86400",
    vary: "Origin",
  };
}

function json(req: { headers?: { origin?: string } }, res: { writeHead: (s: number, h: Record<string, string>) => void; end: (d: string) => void }, status: number, payload: unknown) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", ...corsHeaders(req) });
  res.end(JSON.stringify(payload, null, 2));
}

export async function handleMagicLinkRequest(req: any, res: any, store: Store, body: any) {
  const email = (body.email || "").trim().toLowerCase();
  
  if (!email || !email.includes("@")) {
    json(req, res, 400, { ok: false, error: "Valid email is required" }); return;
  }

  // Find or create customer
  let customer = store["getCustomerByEmail"] ? store.getCustomerByEmail(email) : null;
  let isNew = false;
  
  if (!customer) {
    isNew = true;
    customer = store.createCustomer(email.split("@")[0], email);
  }

  // Create license if needed
  let license = Object.values(store.getState().licenses).find(l => l.customerId === customer.id);
  if (!license) {
    license = store.createLicense(customer.id, "starter");
  }

  // Generate magic link token
  const token = createToken(email, customer.id);
  const appUrl = process.env.GODSEYE_APP_URL || "https://app.digitalhustlerx.com";
  const magicLink = `${appUrl}/magic-callback?token=${token.token}&email=${encodeURIComponent(email)}`;

  // Send email
  const emailSent = await sendMagicLinkEmail(email, magicLink);

  if (!emailSent) {
    // Fallback: return link in response for dev/testing
    json(req, res, 200, { ok: true, message: "Magic link created. Check your email or use the link below (dev fallback).", magicLink, customerId: customer.id, licenseKey: license.key, isNewCustomer: isNew, emailSent: false }); return;
  }

  json(req, res, 200, {
    ok: true,
    message: "Magic link sent to your email.",
    customerId: customer.id,
    licenseKey: license.key,
    isNewCustomer: isNew,
    emailSent: true,
  }); return;
}

export function handleMagicLinkVerify(req: any, res: any, store: Store, body: any) {
  const { token, email } = body;
  
  if (!token || !email) {
    json(req, res, 400, { ok: false, error: "Token and email are required" }); return;
  }

  const entry = verifyToken(token);
  if (!entry) {
    json(req, res, 401, { ok: false, error: "Invalid or expired token" }); return;
  }

  if (entry.email.toLowerCase() !== email.toLowerCase()) {
    json(req, res, 401, { ok: false, error: "Token/email mismatch" }); return;
  }

  // Find or create customer
  let customer = store["getCustomerByEmail"] ? store.getCustomerByEmail(email) : null;
  let isNew = false;
  
  if (!customer) {
    isNew = true;
    customer = store.createCustomer(email.split("@")[0], email);
  }

  // Create license if needed
  let license = Object.values(store.getState().licenses).find(l => l.customerId === customer.id);
  if (!license) {
    license = store.createLicense(customer.id, "starter");
  }

  json(req, res, 200, {
    ok: true,
    customerId: customer.id,
    licenseKey: license.key,
    isNewCustomer: isNew,
    token_valid: true,
  }); return;
}

// Non-consuming token lookup (for session auth after initial verify)
export function lookupToken(token: string): MagicToken | null {
  const entry = MAGIC_TOKENS[token];
  if (!entry) return null;
  if (Date.parse(entry.expiresAt) < Date.now()) {
    delete MAGIC_TOKENS[token];
    return null;
  }
  return entry;
}

export function handleMagicLinkAuth(req: any, res: any, store: Store, authHeader: string | undefined) {
  // Parse bearer token
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    json(req, res, 401, { ok: false, error: "Bearer token required" }); return;
  }
  
  const token = authHeader.substring(7);
  const entry = lookupToken(token); // non-consuming
  
  if (!entry || !entry.customerId) {
    json(req, res, 401, { ok: false, error: "Invalid or expired token" }); return;
  }

  const customer = store.getCustomer(entry.customerId);
  if (!customer) {
    json(req, res, 404, { ok: false, error: "Customer not found" }); return;
  }

  const license = Object.values(store.getState().licenses).find(l => l.customerId === customer.id);
  
  json(req, res, 200, {
    ok: true,
    customer: { id: customer.id, name: customer.name, email: customer.email },
    license: license ? { key: license.key, plan: license.plan, status: license.status } : null,
  }); return;
}
