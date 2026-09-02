import http from "node:http";
import { createHmac } from "node:crypto";

const apiBase = process.env.GODSEYE_API_BASE_URL ?? "http://localhost:8787";
const bridgePort = Number(process.env.GODSEYE_MOCK_BRIDGE_PORT ?? 9977);
const bridgeBase = `http://localhost:${bridgePort}/wp-json/godseye/v1`;

let connectedSiteId = "";
let connectedSecret = "";

function sign(secret: string, method: string, path: string, timestamp: string, body = "") {
  return createHmac("sha256", secret).update([method.toUpperCase(), path, timestamp, body].join("\n")).digest("hex");
}

function verify(req: http.IncomingMessage, body: string) {
  const siteId = String(req.headers["x-godseye-site-id"] ?? "");
  const timestamp = String(req.headers["x-godseye-timestamp"] ?? "");
  const provided = String(req.headers["x-godseye-signature"] ?? "");
  const path = new URL(req.url ?? "/", `http://${req.headers.host}`).pathname.replace("/wp-json/godseye/v1", "");
  return siteId === connectedSiteId && provided === sign(connectedSecret, req.method ?? "GET", path, timestamp, body);
}

function startMockBridge() {
  const server = http.createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(Buffer.from(chunk));
    const body = Buffer.concat(chunks).toString("utf8");

    if (!verify(req, body)) {
      res.writeHead(403, { "content-type": "application/json" });
      res.end(JSON.stringify({ message: "bad signature" }));
      return;
    }

    const path = new URL(req.url ?? "/", `http://${req.headers.host}`).pathname;
    res.writeHead(200, { "content-type": "application/json" });
    if (path.endsWith("/site")) {
      res.end(JSON.stringify({ name: "Mock WordPress", url: "https://mock.test" }));
      return;
    }
    if (path.endsWith("/posts") && req.method === "GET") {
      res.end(JSON.stringify({ posts: [{ id: 1, title: "Hello", status: "publish" }] }));
      return;
    }
    if (path.endsWith("/posts") && req.method === "POST") {
      res.end(JSON.stringify({ post: { id: 22, title: "Godseye draft", status: "draft" } }));
      return;
    }
    res.end(JSON.stringify({ ok: true }));
  });
  return new Promise<http.Server>((resolve) => server.listen(bridgePort, () => resolve(server)));
}

async function post(path: string, body: unknown) {
  const response = await fetch(apiBase + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await response.json();
  if (!response.ok || json.ok === false) throw new Error(`${path} failed: ${JSON.stringify(json)}`);
  return json;
}

const server = await startMockBridge();
try {
  const licenseResponse = await post("/api/licenses", {
    name: "Bridge Test",
    email: "bridge-test@godseye.local",
    plan: "starter",
  });
  const siteResponse = await post("/api/sites/connect", {
    licenseKey: licenseResponse.license.key,
    siteUrl: "https://mock.test",
    bridgeUrl: bridgeBase,
    siteName: "Mock WordPress",
    pluginVersion: "0.1.0",
    wpVersion: "6.5",
  });
  connectedSiteId = siteResponse.site.id;
  connectedSecret = siteResponse.site.backendSecret;
  await post("/api/sites/verify", { siteId: connectedSiteId, backendSecret: connectedSecret });
  const conversation = await post("/api/conversations", { siteId: connectedSiteId, channel: "api" });
  const task = await post("/api/tasks/plan", {
    siteId: connectedSiteId,
    conversationId: conversation.conversation.id,
    prompt: "Write a draft post about Godseye",
  });
  const approved = await post(`/api/tasks/${task.task.id}/approve`, {});
  if (approved.task.status !== "executed") throw new Error("Task did not execute");
  console.log(JSON.stringify({ ok: true, siteId: connectedSiteId, taskId: task.task.id }, null, 2));
} finally {
  server.close();
}

