import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { randomUUID, randomBytes, createHash } from "node:crypto";

const STATE_PATH = resolve(process.cwd(), ".data", "state.json");

// Magic link tokens stored separately for persistence
const TOKENS_PATH = resolve(process.cwd(), ".data", "magic-tokens.json");

// Types
export type Customer = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
};

export type LicenseRecord = {
  key: string;
  customerId: string;
  plan: string;
  status: "pending" | "active" | "revoked";
  paid: boolean;
  paidAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  lastUsedAt: string | null;
};

export type SiteRecord = {
  id: string;
  customerId: string;
  licenseKey: string;
  name: string;
  url: string;
  bridgeUrl: string;
  pluginVersion: string | null;
  wpVersion: string | null;
  backendSecret: string;
  connectionStatus: "pending" | "connected" | "verified" | "error";
  createdAt: string;
  updatedAt: string;
  lastVerifiedAt: string | null;
  lastBridgeCheckAt: string | null;
  lastBridgeError: string | null;
  capabilities: CapabilitySet;
};

export type CapabilitySet = {
  content: boolean;
  media: boolean;
  comments: boolean;
  taxonomy: boolean;
  users: boolean;
  woocommerce: boolean;
  seo: boolean;
  plugins: boolean;
  themes: boolean;
  cache: boolean;
  cron: boolean;
  options: boolean;
};

export type MessageRecord = {
  id: string;
  conversationId: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
};

export type ConversationRecord = {
  id: string;
  customerId: string;
  siteId: string;
  channel: "telegram" | "dashboard" | "api";
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: MessageRecord[];
};

export type Operation = {
  type: string;
  title: string;
  requiresApproval: boolean;
  arguments: Record<string, unknown>;
};

export type PlanRecord = {
  summary: string;
  risk: "low" | "medium" | "high";
  model: string;
  provider: string;
  operations: Operation[];
};

export type TaskRecord = {
  id: string;
  customerId: string;
  siteId: string;
  conversationId: string;
  prompt: string;
  status: "planned" | "approved" | "executed" | "rejected" | "failed";
  plan: PlanRecord;
  result: ExecutionResult | null;
  createdAt: string;
  updatedAt: string;
};

export type ExecutionResult = {
  ok: boolean;
  message: string;
  operations: Array<{
    type: string;
    status: "simulated" | "executed" | "blocked" | "error";
    detail: string;
    data?: unknown;
  }>;
};

export type UsageRecord = {
  id: string;
  customerId: string;
  taskId: string;
  provider: string;
  model: string;
  estimatedTokens: number;
  estimatedCostUsd: number;
  createdAt: string;
};

export type AgentDefinition = {
  id: string;
  name: string;
  status: "available" | "coming_soon";
  description: string;
  allowedCapabilities: Array<keyof CapabilitySet>;
};

export type AppState = {
  customers: Record<string, Customer>;
  licenses: Record<string, LicenseRecord>;
  sites: Record<string, SiteRecord>;
  conversations: Record<string, ConversationRecord>;
  tasks: Record<string, TaskRecord>;
  usage: Record<string, UsageRecord>;
};

// Magic link token type
export type MagicToken = {
  token: string;
  email: string;
  customerId: string | null;
  createdAt: string;
  expiresAt: string;
  used: boolean;
};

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
      "utf8",
    );
  }
}

function defaultState(): AppState {
  return { customers: {}, licenses: {}, sites: {}, conversations: {}, tasks: {}, usage: {} };
}

export function defaultCapabilities(): CapabilitySet {
  return {
    content: true,
    media: true,
    comments: true,
    taxonomy: true,
    users: false,
    woocommerce: false,
    seo: false,
    plugins: false,
    themes: false,
    cache: false,
    cron: false,
    options: false,
  };
}

// Token management

export function loadTokens(): Record<string, MagicToken> {
  if (!existsSync(TOKENS_PATH)) {
    return {};
  }
  try {
    return JSON.parse(readFileSync(TOKENS_PATH, "utf8"));
  } catch {
    return {};
  }
}

export function saveTokens(tokens: Record<string, MagicToken>) {
  writeFileSync(TOKENS_PATH, JSON.stringify(tokens, null, 2), "utf8");
}

export function generateMagicToken(): string {
  return randomBytes(32).toString("hex");
}

export function tokenExpiryMinutes() {
  return 15; // 15 minutes
}

export function createMagicLinkToken(email: string, customerId: string | null = null): MagicToken {
  const tokens = pruneExpiredTokens(loadTokens());
  const token: MagicToken = {
    token: generateMagicToken(),
    email,
    customerId,
    createdAt: now(),
    expiresAt: new Date(Date.now() + tokenExpiryMinutes() * 60_000).toISOString(),
    used: false,
  };
  const all = loadTokens();
  all[token.token] = token;
  saveTokens(all);
  return token;
}

export function verifyMagicLinkToken(token: string): MagicToken | null {
  const tokens = loadTokens();
  const entry = tokens[token];
  if (!entry) return null;
  if (entry.used) return null;
  if (Date.parse(entry.expiresAt) < Date.now()) {
    delete tokens[token];
    saveTokens(tokens);
    return null;
  }
  // Mark as used (single-use token)
  entry.used = true;
  tokens[token] = entry;
  saveTokens(tokens);
  return entry;
}

export function pruneExpiredTokens(tokens: Record<string, MagicToken>): Record<string, MagicToken> {
  const cutoff = Date.now() - 15 * 60_000;
  for (const [token, data] of Object.entries(tokens)) {
    if (Date.parse(data.expiresAt) < cutoff || data.used) {
      delete tokens[token];
    }
  }
  return tokens;
}

export class Store {
  private state: AppState;

  constructor() {
    ensureStateFile();
    this.state = this.load();
  }

  private load(): AppState {
    try {
      const raw = readFileSync(STATE_PATH, "utf8");
      const parsed = { ...defaultState(), ...(JSON.parse(raw) as Partial<AppState>) };
      for (const site of Object.values(parsed.sites)) {
        site.capabilities = { ...defaultCapabilities(), ...(site.capabilities ?? {}) };
        site.bridgeUrl = site.bridgeUrl ?? `${site.url.replace(/\/+$/, "")}/wp-json/godseye/v1`;
        site.lastBridgeCheckAt = site.lastBridgeCheckAt ?? null;
        site.lastBridgeError = site.lastBridgeError ?? null;
      }
      return parsed;
    } catch {
      return defaultState();
    }
  }

  private persist() {
    writeFileSync(STATE_PATH, JSON.stringify(this.state, null, 2), "utf8");
  }

  getState() {
    return this.state;
  }

  createCustomer(name: string, email: string): Customer {
    const customer: Customer = { id: randomUUID(), name, email, createdAt: now() };
    this.state.customers[customer.id] = customer;
    this.persist();
    return customer;
  }

  getCustomer(customerId: string): Customer | null {
    return this.state.customers[customerId] ?? null;
  }

  getCustomerByEmail(email: string): Customer | null {
    for (const customer of Object.values(this.state.customers)) {
      if (customer.email.toLowerCase() === email.toLowerCase()) {
        return customer;
      }
    }
    return null;
  }

  createLicense(customerId: string, plan = "starter"): LicenseRecord {
    const key = `GS-${randomBytes(4).toString("hex").toUpperCase()}-${randomBytes(4).toString("hex").toUpperCase()}`;
    const license: LicenseRecord = {
      key,
      customerId,
      plan,
      status: "pending",
      paid: false,
      paidAt: null,
      expiresAt: null,
      createdAt: now(),
      lastUsedAt: null,
    };
    this.state.licenses[key] = license;
    this.persist();
    return license;
  }

  getLicense(key: string) {
    return this.state.licenses[key] ?? null;
  }

  activateLicense(key: string, expiresAt: string) {
    const license = this.state.licenses[key];
    if (!license) return null;
    license.status = "active";
    license.paid = true;
    license.paidAt = license.paidAt ?? now();
    license.expiresAt = expiresAt;
    this.persist();
    return license;
  }

  touchLicense(key: string) {
    const license = this.state.licenses[key];
    if (license) {
      license.lastUsedAt = now();
      this.persist();
    }
    return license ?? null;
  }

  createSite(input: {
    customerId: string;
    licenseKey: string;
    name: string;
    url: string;
    pluginVersion?: string | null;
    wpVersion?: string | null;
    bridgeUrl?: string | null;
  }): SiteRecord {
    const id = `site_${randomBytes(5).toString("hex")}`;
    const backendSecret = `gst_${randomBytes(16).toString("hex")}`;
    const site: SiteRecord = {
      id,
      customerId: input.customerId,
      licenseKey: input.licenseKey,
      name: input.name,
      url: input.url,
      bridgeUrl: input.bridgeUrl ?? `${input.url.replace(/\/+$/, "")}/wp-json/godseye/v1`,
      pluginVersion: input.pluginVersion ?? null,
      wpVersion: input.wpVersion ?? null,
      backendSecret,
      connectionStatus: "connected",
      createdAt: now(),
      updatedAt: now(),
      lastVerifiedAt: null,
      lastBridgeCheckAt: null,
      lastBridgeError: null,
      capabilities: defaultCapabilities(),
    };
    this.state.sites[id] = site;
    this.persist();
    return site;
  }

  getSite(id: string) {
    return this.state.sites[id] ?? null;
  }

  findSiteBySecret(siteId: string, backendSecret: string) {
    const site = this.state.sites[siteId];
    if (!site || site.backendSecret !== backendSecret) return null;
    return site;
  }

  verifySite(siteId: string, backendSecret: string) {
    const site = this.findSiteBySecret(siteId, backendSecret);
    if (!site) return null;
    site.connectionStatus = "verified";
    site.lastVerifiedAt = now();
    site.updatedAt = now();
    this.persist();
    return site;
  }

  updateCapabilities(siteId: string, backendSecret: string, capabilities: Partial<CapabilitySet>) {
    const site = this.findSiteBySecret(siteId, backendSecret);
    if (!site) return null;
    site.capabilities = { ...site.capabilities, ...capabilities };
    site.updatedAt = now();
    this.persist();
    return site;
  }

  updateBridgeHealth(siteId: string, ok: boolean, error: string | null) {
    const site = this.getSite(siteId);
    if (!site) return null;
    site.lastBridgeCheckAt = now();
    site.lastBridgeError = ok ? null : error;
    site.updatedAt = now();
    this.persist();
    return site;
  }

  createConversation(input: {
    customerId: string;
    siteId: string;
    channel: ConversationRecord["channel"];
    title?: string;
  }): ConversationRecord {
    const conversation: ConversationRecord = {
      id: `conv_${randomBytes(5).toString("hex")}`,
      customerId: input.customerId,
      siteId: input.siteId,
      channel: input.channel,
      title: input.title ?? "Godseye conversation",
      createdAt: now(),
      updatedAt: now(),
      messages: [],
    };
    this.state.conversations[conversation.id] = conversation;
    this.persist();
    return conversation;
  }

  getConversation(id: string) {
    return this.state.conversations[id] ?? null;
  }

  addMessage(conversationId: string, role: MessageRecord["role"], content: string) {
    const conversation = this.getConversation(conversationId);
    if (!conversation) return null;
    const message: MessageRecord = {
      id: `msg_${randomBytes(5).toString("hex")}`,
      conversationId,
      role,
      content,
      createdAt: now(),
    };
    conversation.messages.push(message);
    conversation.updatedAt = now();
    this.persist();
    return message;
  }

  createTask(input: {
    customerId: string;
    siteId: string;
    conversationId: string;
    prompt: string;
    plan: PlanRecord;
  }): TaskRecord {
    const task: TaskRecord = {
      id: `task_${randomBytes(5).toString("hex")}`,
      customerId: input.customerId,
      siteId: input.siteId,
      conversationId: input.conversationId,
      prompt: input.prompt,
      status: "planned",
      plan: input.plan,
      result: null,
      createdAt: now(),
      updatedAt: now(),
    };
    this.state.tasks[task.id] = task;
    this.persist();
    return task;
  }

  getTask(id: string) {
    return this.state.tasks[id] ?? null;
  }

  approveTask(id: string) {
    const task = this.getTask(id);
    if (!task) return null;
    task.status = "approved";
    task.updatedAt = now();
    this.persist();
    return task;
  }

  rejectTask(id: string) {
    const task = this.getTask(id);
    if (!task) return null;
    task.status = "rejected";
    task.updatedAt = now();
    this.persist();
    return task;
  }

  completeTask(id: string, result: ExecutionResult) {
    const task = this.getTask(id);
    if (!task) return null;
    task.status = result.ok ? "executed" : "failed";
    task.result = result;
    task.updatedAt = now();
    this.persist();
    return task;
  }

  createUsage(input: {
    customerId: string;
    taskId: string;
    provider: string;
    model: string;
    estimatedTokens: number;
    estimatedCostUsd: number;
  }): UsageRecord {
    const usage: UsageRecord = {
      id: `use_${randomBytes(5).toString("hex")}`,
      createdAt: now(),
      ...input,
    };
    this.state.usage[usage.id] = usage;
    this.persist();
    return usage;
  }

  reset() {
    this.state = defaultState();
    this.persist();
  }

  resetTokens() {
    if (existsSync(TOKENS_PATH)) {
      writeFileSync(TOKENS_PATH, JSON.stringify({}, null, 2), "utf8");
    }
  }
}
