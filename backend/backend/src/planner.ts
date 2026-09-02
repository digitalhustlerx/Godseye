import type { CapabilitySet, PlanRecord } from "./types.ts";

export function classifyPrompt(prompt: string) {
  const lower = prompt.toLowerCase();
  if (lower.includes("publish") || lower.includes("delete") || lower.includes("plugin")) return "high";
  if (lower.includes("write") || lower.includes("draft") || lower.includes("update")) return "medium";
  return "low";
}

export function chooseModel(prompt: string) {
  const risk = classifyPrompt(prompt);
  if (risk === "low") return { provider: "ollama", model: process.env.GODSEYE_SMALL_MODEL ?? "llama3.2:3b" };
  if (risk === "medium") return { provider: "ollama", model: process.env.GODSEYE_DEFAULT_MODEL ?? "qwen2.5:7b" };
  return {
    provider: process.env.ENABLE_PREMIUM_FALLBACK === "true" ? "premium-fallback" : "ollama",
    model: process.env.GODSEYE_STRONG_MODEL ?? "qwen2.5:14b",
  };
}

export function createPlan(prompt: string, capabilities: CapabilitySet): PlanRecord {
  const lower = prompt.toLowerCase();
  const model = chooseModel(prompt);

  if (lower.includes("list") && lower.includes("post")) {
    return {
      summary: "List WordPress posts for the active site.",
      risk: "low",
      ...model,
      operations: [
        {
          type: "list_posts",
          title: "List posts",
          requiresApproval: false,
          arguments: {},
        },
      ],
    };
  }

  if ((lower.includes("write") || lower.includes("draft") || lower.includes("create")) && lower.includes("post")) {
    return {
      summary: "Create a draft WordPress post from the request.",
      risk: "medium",
      ...model,
      operations: [
        {
          type: capabilities.content ? "create_post" : "manual_review",
          title: "Create draft post",
          requiresApproval: true,
          arguments: {
            title: "Godseye draft",
            content: prompt,
            status: "draft",
          },
        },
      ],
    };
  }

  return {
    summary: "Inspect the connected site and prepare a safe response.",
    risk: "low",
    ...model,
    operations: [
      {
        type: "site_status",
        title: "Check site status",
        requiresApproval: false,
        arguments: {},
      },
    ],
  };
}

export function estimateTokens(prompt: string) {
  return Math.max(250, Math.ceil(prompt.length / 4) + 300);
}

