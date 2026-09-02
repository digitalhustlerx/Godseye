import type { ExecutionResult, Operation, SiteRecord } from "./types.ts";
import { callBridge } from "./bridge-client.ts";

function simulateOperation(operation: Operation, site: SiteRecord) {
  if (operation.type === "manual_review") {
    return {
      type: operation.type,
      status: "blocked" as const,
      detail: "The connected site does not report the required capability yet.",
    };
  }

  if (operation.type === "create_post") {
    return {
      type: operation.type,
      status: "simulated" as const,
      detail: `Would create a draft post on ${site.url}.`,
    };
  }

  if (operation.type === "list_posts") {
    return {
      type: operation.type,
      status: "simulated" as const,
      detail: `Would list posts from ${site.url}.`,
    };
  }

  return {
    type: operation.type,
    status: "simulated" as const,
    detail: `Would check current site status for ${site.url}.`,
  };
}

async function executeOperation(operation: Operation, site: SiteRecord) {
  if (process.env.GODSEYE_EXECUTION_MODE === "simulate") {
    return simulateOperation(operation, site);
  }

  if (operation.type === "manual_review") {
    return simulateOperation(operation, site);
  }

  if (operation.type === "site_status") {
    const result = await callBridge(site, "GET", "/site");
    return {
      type: operation.type,
      status: "executed" as const,
      detail: `Bridge online: ${result.name ?? site.name}`,
      data: result,
    };
  }

  if (operation.type === "list_posts") {
    const result = await callBridge(site, "GET", "/posts");
    return {
      type: operation.type,
      status: "executed" as const,
      detail: `Listed ${Array.isArray(result.posts) ? result.posts.length : 0} posts.`,
      data: result,
    };
  }

  if (operation.type === "create_post") {
    const result = await callBridge(site, "POST", "/posts", operation.arguments);
    return {
      type: operation.type,
      status: "executed" as const,
      detail: `Created draft post #${result.post?.id ?? "unknown"}.`,
      data: result,
    };
  }

  if (operation.type === "list_pages") {
    const result = await callBridge(site, "GET", "/pages");
    return {
      type: operation.type,
      status: "executed" as const,
      detail: `Listed ${Array.isArray(result.pages) ? result.pages.length : 0} pages.`,
      data: result,
    };
  }

  if (operation.type === "create_page") {
    const result = await callBridge(site, "POST", "/pages", operation.arguments);
    return {
      type: operation.type,
      status: "executed" as const,
      detail: `Created draft page #${result.page?.id ?? "unknown"}.`,
      data: result,
    };
  }

  if (operation.type === "update_page") {
    const pageId = operation.arguments.id;
    if (!pageId) throw new Error("Page id is required.");
    const result = await callBridge(site, "POST", `/pages/${pageId}`, operation.arguments);
    return {
      type: operation.type,
      status: "executed" as const,
      detail: `Updated page #${result.page?.id ?? pageId}.`,
      data: result,
    };
  }

  if (operation.type === "list_media") {
    const result = await callBridge(site, "GET", "/media");
    return {
      type: operation.type,
      status: "executed" as const,
      detail: `Listed ${Array.isArray(result.media) ? result.media.length : 0} media items.`,
      data: result,
    };
  }

  if (operation.type === "list_comments") {
    const result = await callBridge(site, "GET", "/comments");
    return {
      type: operation.type,
      status: "executed" as const,
      detail: `Listed ${Array.isArray(result.comments) ? result.comments.length : 0} comments.`,
      data: result,
    };
  }

  if (operation.type === "approve_comment" || operation.type === "unapprove_comment" || operation.type === "trash_comment") {
    const commentId = operation.arguments.id;
    if (!commentId) throw new Error("Comment id is required.");
    const action = operation.type.replace("_comment", "");
    const result = await callBridge(site, "POST", `/comments/${commentId}`, { action });
    return {
      type: operation.type,
      status: "executed" as const,
      detail: `Comment #${result.comment?.id ?? commentId} ${action} action completed.`,
      data: result,
    };
  }

  if (operation.type === "list_taxonomy") {
    const result = await callBridge(site, "GET", "/taxonomy");
    const categories = Array.isArray(result.categories) ? result.categories.length : 0;
    const tags = Array.isArray(result.tags) ? result.tags.length : 0;
    return {
      type: operation.type,
      status: "executed" as const,
      detail: `Listed ${categories} categories and ${tags} tags.`,
      data: result,
    };
  }

  if (operation.type === "create_term") {
    const result = await callBridge(site, "POST", "/taxonomy", operation.arguments);
    return {
      type: operation.type,
      status: "executed" as const,
      detail: `Created ${result.term?.taxonomy ?? "term"} #${result.term?.id ?? "unknown"}.`,
      data: result,
    };
  }

  if (operation.type === "list_products") {
    const result = await callBridge(site, "GET", "/woocommerce/products");
    return {
      type: operation.type,
      status: "executed" as const,
      detail: result.available === false ? "WooCommerce is not available." : `Listed ${Array.isArray(result.products) ? result.products.length : 0} products.`,
      data: result,
    };
  }

  if (operation.type === "update_product") {
    const productId = operation.arguments.id;
    if (!productId) throw new Error("Product id is required.");
    const result = await callBridge(site, "POST", `/woocommerce/products/${productId}`, operation.arguments);
    return {
      type: operation.type,
      status: "executed" as const,
      detail: result.available === false ? "WooCommerce is not available." : `Updated product #${result.product?.id ?? productId}.`,
      data: result,
    };
  }

  if (operation.type === "seo_status") {
    const result = await callBridge(site, "GET", "/seo");
    return {
      type: operation.type,
      status: "executed" as const,
      detail: `SEO detected: ${result.plugin ?? "none"}.`,
      data: result,
    };
  }

  if (operation.type === "plugin_status") {
    const result = await callBridge(site, "GET", "/plugins");
    return {
      type: operation.type,
      status: "executed" as const,
      detail: `Listed ${Array.isArray(result.plugins) ? result.plugins.length : 0} plugins.`,
      data: result,
    };
  }

  if (operation.type === "theme_status") {
    const result = await callBridge(site, "GET", "/themes");
    return {
      type: operation.type,
      status: "executed" as const,
      detail: `Active theme: ${result.activeTheme?.name ?? "unknown"}.`,
      data: result,
    };
  }

  if (operation.type === "cache_flush") {
    const result = await callBridge(site, "POST", "/cache/flush", {});
    return {
      type: operation.type,
      status: "executed" as const,
      detail: result.flushed ? "Cache flush completed." : "Cache flush is not available.",
      data: result,
    };
  }

  if (operation.type === "cron_status") {
    const result = await callBridge(site, "GET", "/cron");
    return {
      type: operation.type,
      status: "executed" as const,
      detail: `Listed ${Array.isArray(result.events) ? result.events.length : 0} cron events.`,
      data: result,
    };
  }

  return simulateOperation(operation, site);
}

export async function executePlan(site: SiteRecord, operations: Operation[]): Promise<ExecutionResult> {
  const results = [];
  for (const operation of operations) {
    try {
      results.push(await executeOperation(operation, site));
    } catch (error) {
      results.push({
        type: operation.type,
        status: "error" as const,
        detail: error instanceof Error ? error.message : "Unknown bridge error",
      });
    }
  }
  const blocked = results.some((result) => result.status === "blocked");
  const errored = results.some((result) => result.status === "error");
  return {
    ok: !blocked && !errored,
    message: blocked
      ? "One or more operations were blocked."
      : errored
        ? "One or more bridge operations failed."
        : "Plan executed through the WordPress bridge.",
    operations: results,
  };
}
