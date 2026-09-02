const BACKEND_URL = (process.env.GODSEYE_BACKEND_URL || "http://127.0.0.1:8787").replace(/\/+$/, "");
const DEFAULT_SITE_ID = process.env.GODSEYE_DEFAULT_SITE_ID || "";

const tools = [
  {
    name: "list_sites",
    description: "List connected Godseye sites known by the backend.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "site_status",
    description: "Fetch live site metadata and bridge status for a connected site.",
    inputSchema: {
      type: "object",
      properties: { siteId: { type: "string" } },
      required: [],
      additionalProperties: false,
    },
  },
  {
    name: "bridge_capabilities",
    description: "Return the bridge capability set for a connected site.",
    inputSchema: {
      type: "object",
      properties: { siteId: { type: "string" } },
      required: [],
      additionalProperties: false,
    },
  },
  {
    name: "execute_operations",
    description: "Execute one or more WordPress bridge operations for a site.",
    inputSchema: {
      type: "object",
      properties: {
        siteId: { type: "string" },
        operations: {
          type: "array",
          items: {
            type: "object",
            properties: {
              type: { type: "string" },
              title: { type: "string" },
              requiresApproval: { type: "boolean" },
              arguments: { type: "object" },
            },
            required: ["type"],
            additionalProperties: true,
          },
        },
      },
      required: ["operations"],
      additionalProperties: false,
    },
  },
  {
    name: "list_posts",
    description: "List WordPress posts through the live bridge.",
    inputSchema: {
      type: "object",
      properties: {
        siteId: { type: "string" },
        status: { type: "string" },
        limit: { type: "number" },
        search: { type: "string" },
      },
      required: [],
      additionalProperties: false,
    },
  },
  {
    name: "create_post",
    description: "Create a draft WordPress post through the live bridge.",
    inputSchema: {
      type: "object",
      properties: {
        siteId: { type: "string" },
        title: { type: "string" },
        content: { type: "string" },
        excerpt: { type: "string" },
      },
      required: ["content"],
      additionalProperties: false,
    },
  },
  {
    name: "task_plan",
    description: "Create a Godseye task plan from a prompt for a specific site.",
    inputSchema: {
      type: "object",
      properties: {
        siteId: { type: "string" },
        prompt: { type: "string" },
        conversationId: { type: "string" },
      },
      required: ["prompt"],
      additionalProperties: false,
    },
  },
  {
    name: "task_approve",
    description: "Approve and execute a planned Godseye task.",
    inputSchema: {
      type: "object",
      properties: { taskId: { type: "string" } },
      required: ["taskId"],
      additionalProperties: false,
    },
  },
  {
    name: "task_reject",
    description: "Reject a planned Godseye task.",
    inputSchema: {
      type: "object",
      properties: { taskId: { type: "string" } },
      required: ["taskId"],
      additionalProperties: false,
    },
  },
  {
    name: "list_media",
    description: "List WordPress media items through the live bridge.",
    inputSchema: { type: "object", properties: { siteId: { type: "string" } }, additionalProperties: false },
  },
  {
    name: "list_comments",
    description: "List WordPress comments through the live bridge.",
    inputSchema: { type: "object", properties: { siteId: { type: "string" } }, additionalProperties: false },
  },
  {
    name: "approve_comment",
    description: "Approve a WordPress comment through the live bridge.",
    inputSchema: { type: "object", properties: { siteId: { type: "string" }, id: { type: "number" } }, required: ["id"], additionalProperties: false },
  },
  {
    name: "unapprove_comment",
    description: "Move a WordPress comment back to moderation.",
    inputSchema: { type: "object", properties: { siteId: { type: "string" }, id: { type: "number" } }, required: ["id"], additionalProperties: false },
  },
  {
    name: "trash_comment",
    description: "Trash a WordPress comment through the live bridge.",
    inputSchema: { type: "object", properties: { siteId: { type: "string" }, id: { type: "number" } }, required: ["id"], additionalProperties: false },
  },
  {
    name: "list_pages",
    description: "List WordPress pages through the live bridge.",
    inputSchema: { type: "object", properties: { siteId: { type: "string" } }, additionalProperties: false },
  },
  {
    name: "create_page",
    description: "Create a draft WordPress page through the live bridge.",
    inputSchema: {
      type: "object",
      properties: { siteId: { type: "string" }, title: { type: "string" }, content: { type: "string" }, excerpt: { type: "string" } },
      required: ["content"],
      additionalProperties: false,
    },
  },
  {
    name: "update_page",
    description: "Update an existing WordPress page draft/content through the live bridge.",
    inputSchema: {
      type: "object",
      properties: { siteId: { type: "string" }, id: { type: "number" }, title: { type: "string" }, content: { type: "string" }, excerpt: { type: "string" } },
      required: ["id"],
      additionalProperties: false,
    },
  },
  {
    name: "list_taxonomy",
    description: "List categories and tags through the live bridge.",
    inputSchema: { type: "object", properties: { siteId: { type: "string" } }, additionalProperties: false },
  },
  {
    name: "create_term",
    description: "Create a category or tag through the live bridge.",
    inputSchema: {
      type: "object",
      properties: { siteId: { type: "string" }, taxonomy: { type: "string" }, name: { type: "string" } },
      required: ["name"],
      additionalProperties: false,
    },
  },
  {
    name: "list_products",
    description: "List WooCommerce products when WooCommerce is available.",
    inputSchema: { type: "object", properties: { siteId: { type: "string" } }, additionalProperties: false },
  },
  {
    name: "update_product",
    description: "Update simple WooCommerce product fields when WooCommerce is available.",
    inputSchema: { type: "object", properties: { siteId: { type: "string" }, id: { type: "number" }, name: { type: "string" }, regularPrice: { type: "string" }, salePrice: { type: "string" }, description: { type: "string" }, shortDescription: { type: "string" } }, required: ["id"], additionalProperties: false },
  },
  {
    name: "seo_summary",
    description: "Return SEO plugin availability and status.",
    inputSchema: { type: "object", properties: { siteId: { type: "string" } }, additionalProperties: false },
  },
  {
    name: "plugin_status",
    description: "Return active plugin status.",
    inputSchema: { type: "object", properties: { siteId: { type: "string" } }, additionalProperties: false },
  },
  {
    name: "theme_status",
    description: "Return active theme status.",
    inputSchema: { type: "object", properties: { siteId: { type: "string" } }, additionalProperties: false },
  },
  {
    name: "cache_flush",
    description: "Flush WordPress object cache when available.",
    inputSchema: { type: "object", properties: { siteId: { type: "string" } }, additionalProperties: false },
  },
  {
    name: "cron_status",
    description: "List WordPress cron events.",
    inputSchema: { type: "object", properties: { siteId: { type: "string" } }, additionalProperties: false },
  },
];

function send(result) {
  process.stdout.write(`${JSON.stringify(result)}\n`);
}

function ok(id, result) {
  send({ jsonrpc: "2.0", id, result });
}

function fail(id, code, message, data) {
  const error = { code, message };
  if (data !== undefined) error.data = data;
  send({ jsonrpc: "2.0", id, error });
}

async function backend(path, options = {}) {
  const response = await fetch(`${BACKEND_URL}${path}`, {
    headers: {
      "content-type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    const errorMessage = data?.error || data?.message || `Backend request failed with HTTP ${response.status}`;
    const error = new Error(errorMessage);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

function normalizeSiteId(params = {}) {
  return params.siteId || DEFAULT_SITE_ID || null;
}

function asTextResult(text, extra = {}) {
  return {
    content: [{ type: "text", text }],
    ...extra,
  };
}

async function handleToolsList(id) {
  ok(id, { tools });
}

async function handleListSites(id) {
  const data = await backend("/api/sites");
  ok(id, {
    content: [
      {
        type: "text",
        text: JSON.stringify(data.sites ?? [], null, 2),
      },
    ],
  });
}

async function handleSiteStatus(id, params = {}) {
  const siteId = normalizeSiteId(params);
  if (!siteId) return fail(id, -32602, "siteId is required or GODSEYE_DEFAULT_SITE_ID must be set");
  const data = await backend(`/api/sites/${siteId}`);
  ok(id, asTextResult(JSON.stringify(data.site, null, 2), { site: data.site }));
}

async function handleCapabilities(id, params = {}) {
  const siteId = normalizeSiteId(params);
  if (!siteId) return fail(id, -32602, "siteId is required or GODSEYE_DEFAULT_SITE_ID must be set");
  const data = await backend(`/api/sites/${siteId}`);
  ok(id, asTextResult(JSON.stringify(data.site.capabilities, null, 2), { capabilities: data.site.capabilities }));
}

async function handleExecuteOperations(id, params = {}) {
  const siteId = normalizeSiteId(params);
  if (!siteId) return fail(id, -32602, "siteId is required or GODSEYE_DEFAULT_SITE_ID must be set");
  if (!Array.isArray(params.operations) || params.operations.length === 0) {
    return fail(id, -32602, "operations is required");
  }
  const data = await backend(`/api/sites/${siteId}/execute`, {
    method: "POST",
    body: JSON.stringify({ operations: params.operations }),
  });
  ok(id, asTextResult(JSON.stringify(data.result, null, 2), { result: data.result }));
}

async function handleListPosts(id, params = {}) {
  const siteId = normalizeSiteId(params);
  if (!siteId) return fail(id, -32602, "siteId is required or GODSEYE_DEFAULT_SITE_ID must be set");
  const operation = {
    type: "list_posts",
    title: "List posts",
    requiresApproval: false,
    arguments: {
      status: params.status || "any",
      limit: params.limit || 10,
      search: params.search || "",
    },
  };
  const data = await backend(`/api/sites/${siteId}/execute`, {
    method: "POST",
    body: JSON.stringify({ operations: [operation] }),
  });
  ok(id, asTextResult(JSON.stringify(data.result, null, 2), { result: data.result }));
}

async function handleCreatePost(id, params = {}) {
  const siteId = normalizeSiteId(params);
  if (!siteId) return fail(id, -32602, "siteId is required or GODSEYE_DEFAULT_SITE_ID must be set");
  if (!params.content) return fail(id, -32602, "content is required");
  const operation = {
    type: "create_post",
    title: "Create draft post",
    requiresApproval: true,
    arguments: {
      title: params.title || "Godseye draft",
      content: params.content,
      excerpt: params.excerpt || "",
      status: "draft",
    },
  };
  const data = await backend(`/api/sites/${siteId}/execute`, {
    method: "POST",
    body: JSON.stringify({ operations: [operation] }),
  });
  ok(id, asTextResult(JSON.stringify(data.result, null, 2), { result: data.result }));
}

async function handleOperationTool(id, params = {}, operationType, title, args = params) {
  const siteId = normalizeSiteId(params);
  if (!siteId) return fail(id, -32602, "siteId is required or GODSEYE_DEFAULT_SITE_ID must be set");
  const data = await backend(`/api/sites/${siteId}/execute`, {
    method: "POST",
    body: JSON.stringify({
      operations: [
        {
          type: operationType,
          title,
          requiresApproval: Boolean(["create_page", "update_page", "approve_comment", "unapprove_comment", "trash_comment", "create_term", "update_product", "cache_flush"].includes(operationType)),
          arguments: args,
        },
      ],
    }),
  });
  ok(id, asTextResult(JSON.stringify(data.result, null, 2), { result: data.result }));
}

async function handleTaskPlan(id, params = {}) {
  const siteId = normalizeSiteId(params);
  if (!siteId) return fail(id, -32602, "siteId is required or GODSEYE_DEFAULT_SITE_ID must be set");
  if (!params.prompt) return fail(id, -32602, "prompt is required");
  const data = await backend("/api/tasks/plan", {
    method: "POST",
    body: JSON.stringify({
      siteId,
      prompt: params.prompt,
      conversationId: params.conversationId,
    }),
  });
  ok(id, asTextResult(JSON.stringify(data, null, 2), { task: data.task, conversationId: data.conversationId }));
}

async function handleTaskApprove(id, params = {}) {
  if (!params.taskId) return fail(id, -32602, "taskId is required");
  const data = await backend(`/api/tasks/${params.taskId}/approve`, { method: "POST" });
  ok(id, asTextResult(JSON.stringify(data, null, 2), { task: data.task }));
}

async function handleTaskReject(id, params = {}) {
  if (!params.taskId) return fail(id, -32602, "taskId is required");
  const data = await backend(`/api/tasks/${params.taskId}/reject`, { method: "POST" });
  ok(id, asTextResult(JSON.stringify(data, null, 2), { task: data.task }));
}

const handlers = {
  list_sites: handleListSites,
  site_status: handleSiteStatus,
  bridge_capabilities: handleCapabilities,
  execute_operations: handleExecuteOperations,
  list_posts: handleListPosts,
  create_post: handleCreatePost,
  task_plan: handleTaskPlan,
  task_approve: handleTaskApprove,
  task_reject: handleTaskReject,
  list_pages: (id, params) => handleOperationTool(id, params, "list_pages", "List pages"),
  create_page: (id, params) => handleOperationTool(id, params, "create_page", "Create draft page"),
  update_page: (id, params) => handleOperationTool(id, params, "update_page", "Update page"),
  list_media: (id, params) => handleOperationTool(id, params, "list_media", "List media"),
  list_comments: (id, params) => handleOperationTool(id, params, "list_comments", "List comments"),
  approve_comment: (id, params) => handleOperationTool(id, params, "approve_comment", "Approve comment"),
  unapprove_comment: (id, params) => handleOperationTool(id, params, "unapprove_comment", "Unapprove comment"),
  trash_comment: (id, params) => handleOperationTool(id, params, "trash_comment", "Trash comment"),
  list_taxonomy: (id, params) => handleOperationTool(id, params, "list_taxonomy", "List taxonomy"),
  create_term: (id, params) => handleOperationTool(id, params, "create_term", "Create term"),
  list_products: (id, params) => handleOperationTool(id, params, "list_products", "List products"),
  update_product: (id, params) => handleOperationTool(id, params, "update_product", "Update product"),
  seo_summary: (id, params) => handleOperationTool(id, params, "seo_status", "SEO status"),
  plugin_status: (id, params) => handleOperationTool(id, params, "plugin_status", "Plugin status"),
  theme_status: (id, params) => handleOperationTool(id, params, "theme_status", "Theme status"),
  cache_flush: (id, params) => handleOperationTool(id, params, "cache_flush", "Flush cache"),
  cron_status: (id, params) => handleOperationTool(id, params, "cron_status", "Cron status"),
};

async function handleRequest(request) {
  const { id, method, params } = request;
  if (method === "initialize") {
    return ok(id, {
      protocolVersion: "2024-11-05",
      serverInfo: {
        name: "godseye-mcp-server",
        version: "0.1.0",
      },
      capabilities: {
        tools: {},
      },
    });
  }

  if (method === "tools/list") {
    return handleToolsList(id);
  }

  if (method === "tools/call") {
    const toolName = params?.name;
    const handler = handlers[toolName];
    if (!handler) return fail(id, -32601, `Unknown tool: ${toolName}`);
    return handler(id, params?.arguments || {});
  }

  return fail(id, -32601, `Unknown method: ${method}`);
}

process.stdin.setEncoding("utf8");
let buffer = "";

process.stdin.on("data", async (chunk) => {
  buffer += chunk;
  const lines = buffer.split(/\r?\n/);
  buffer = lines.pop() || "";
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const request = JSON.parse(line);
      await handleRequest(request);
    } catch (error) {
      send({
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32700,
          message: error instanceof Error ? error.message : "Parse error",
        },
      });
    }
  }
});

process.stdin.on("end", () => {
  if (buffer.trim()) {
    try {
      const request = JSON.parse(buffer);
      handleRequest(request);
    } catch (error) {
      send({
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32700,
          message: error instanceof Error ? error.message : "Parse error",
        },
      });
    }
  }
});
