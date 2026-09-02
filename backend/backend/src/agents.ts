import type { AgentDefinition } from "./types.ts";

export const agents: AgentDefinition[] = [
  {
    id: "base-operator",
    name: "Godseye Operator",
    status: "available",
    description: "General WordPress operations agent.",
    allowedCapabilities: ["content", "media", "comments", "taxonomy"],
  },
  {
    id: "seo-strategist",
    name: "SEO Strategist",
    status: "coming_soon",
    description: "Reviews pages, keywords, and metadata.",
    allowedCapabilities: ["content", "seo"],
  },
  {
    id: "competitor-analyst",
    name: "Competitor Analyst",
    status: "coming_soon",
    description: "Researches competitors and turns findings into site actions.",
    allowedCapabilities: ["content"],
  },
  {
    id: "ecommerce-optimizer",
    name: "Ecommerce Optimizer",
    status: "coming_soon",
    description: "Improves product listings and commerce workflows.",
    allowedCapabilities: ["woocommerce", "media", "seo"],
  },
];

