import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { randomUUID, randomBytes, createHash, randomBytes as rb } from "node:crypto";

const STATE_PATH = resolve(process.cwd(), ".data", "state.json");

// Magic link tokens stored in a separate file so they survive restarts
const TOKENS_PATH = resolve(process.cwd(), ".data", "magic-tokens.json");

function now() {
  return new Date().toISOString();
}

function ensureStateFile() {
  if (!existsSync(dirname(STATE_PATH))) {
    mkdirSync(dirname(STATE_PATH), { recursive: true });
  }
  if (!existsSync(STATE_PATH)) {
    writeFileSync(
      STATE_PATH,
      JSON.stringify({ customers: {}, licenses: {}, sites: {}, conversations: {}, tasks: {}, usage: {} }, null, 2),
      "utf8"
    );
  }
}

// Token management — stored in .magic-tokens.json for persistence
interface MagicToken {
  token: string;
  email: string;
  customerId: string | null;
  createdAt: string;
  expiresAt: string;
  used: boolean;
}

function loadTokens(): Record<string, MagicToken> {
  if (!existsSync(TOKENS_PATH)) {
    return {};
  }
  try {
    return JSON.parse(readFileSync(TOKENS_PATH, "utf8"));
  } catch {
    return {};
  }
}

function saveTokens(tokens: Record<string, MagicToken>) {
  writeFileSync(TOKENS_PATH, JSON.stringify(tokens, null, 2), "utf8");
}

function generateMagicToken(): string {
  return rb(32).toString("hex");
}

function tokenExpiryMinutes() {
  return 15; // 15 minutes
}

function pruneExpiredTokens(tokens: Record<string, MagicToken>): Record<string, MagicToken> {
  const cutoff = Date.now() - 15 * 60_000; // 15 min ago
  for (const [token, data] of Object.entries(tokens)) {
    if (Date.parse(data.expiresAt) < cutoff || data.used) {
      delete tokens[token];
    }
  }
  return tokens;
}

// Re-export everything from the original store, with added token methods
export { Store } from "./store.ts";
export type { Customer, LicenseRecord, SiteRecord, AppState } from "./types.ts";

export {
  STATE_PATH,
  now,
  ensureStateFile,
  loadTokens,
  saveTokens,
  generateMagicToken,
  tokenExpiryMinutes,
  pruneExpiredTokens,
};

export interface {
  MagicToken
}
