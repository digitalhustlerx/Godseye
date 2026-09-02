import { createHmac, timingSafeEqual } from "node:crypto";
import type { SiteRecord } from "./types.ts";

function signature(secret: string, method: string, path: string, timestamp: string, body: string) {
  return createHmac("sha256", secret).update([method.toUpperCase(), path, timestamp, body].join("\n")).digest("hex");
}

export function signBridgeRequest(site: SiteRecord, method: string, path: string, timestamp: string, body = "") {
  return signature(site.backendSecret, method, path, timestamp, body);
}

export function verifySignature(secret: string, method: string, path: string, timestamp: string, body: string, provided: string) {
  const expected = signature(secret, method, path, timestamp, body);
  const expectedBuffer = Buffer.from(expected, "hex");
  const providedBuffer = Buffer.from(provided, "hex");
  return expectedBuffer.length === providedBuffer.length && timingSafeEqual(expectedBuffer, providedBuffer);
}

export async function callBridge(site: SiteRecord, method: string, path: string, payload?: unknown) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${site.bridgeUrl.replace(/\/+$/, "")}${normalizedPath}`;
  const body = payload === undefined ? "" : JSON.stringify(payload);
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const response = await fetch(url, {
    method,
    headers: {
      "content-type": "application/json",
      "x-godseye-site-id": site.id,
      "x-godseye-timestamp": timestamp,
      "x-godseye-signature": signBridgeRequest(site, method, normalizedPath, timestamp, body),
    },
    body: body || undefined,
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new Error(data?.message || data?.error || `Bridge request failed with HTTP ${response.status}`);
  }
  return data;
}

