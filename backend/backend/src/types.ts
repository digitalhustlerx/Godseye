export type Customer = {
  id: string;
  name: string;
  email: string;
  telegramChatId?: string;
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
  type:
    | "site_status"
    | "list_posts"
    | "create_post"
    | "list_pages"
    | "create_page"
    | "update_page"
    | "list_media"
    | "list_comments"
    | "approve_comment"
    | "unapprove_comment"
    | "trash_comment"
    | "list_taxonomy"
    | "create_term"
    | "list_products"
    | "update_product"
    | "seo_status"
    | "plugin_status"
    | "theme_status"
    | "cache_flush"
    | "cron_status"
    | "mcp_tool"
    | "manual_review";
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
