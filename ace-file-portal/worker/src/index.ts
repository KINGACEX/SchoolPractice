import { createRemoteJWKSet, jwtVerify } from "jose";

interface Env {
  DB: D1Database;
  FILES: R2Bucket;
  ACCESS_TEAM_DOMAIN: string;
  ACCESS_AUD: string;
  MAX_FILE_BYTES?: string;
}

interface Identity {
  id: string;
  email?: string;
}

const DEFAULT_MAX_FILE_BYTES = 20 * 1024 * 1024;
const USER_STORAGE_LIMIT = 250 * 1024 * 1024;
const GLOBAL_STORAGE_LIMIT = 1024 * 1024 * 1024;
const DAILY_UPLOAD_LIMIT = 30;
const GLOBAL_FILE_LIMIT = 10000;
export const ALLOWED: Record<string, { mime: string; signature: "pdf" | "png" | "jpeg" | "zip" | "ole" | "text" }> = {
  pdf: { mime: "application/pdf", signature: "pdf" },
  docx: { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", signature: "zip" },
  doc: { mime: "application/msword", signature: "ole" },
  txt: { mime: "text/plain", signature: "text" },
  png: { mime: "image/png", signature: "png" },
  jpg: { mime: "image/jpeg", signature: "jpeg" },
  jpeg: { mime: "image/jpeg", signature: "jpeg" },
};

const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

async function hashShareToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

function newShareToken(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, "0")).join("");
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function getJwks(issuer: string) {
  let keySet = jwksCache.get(issuer);
  if (!keySet) {
    keySet = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
    jwksCache.set(issuer, keySet);
  }
  return keySet;
}

async function authenticate(request: Request, env: Env): Promise<Identity | Response> {
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) {
    return json({ error: "Authentication is not configured." }, 503);
  }
  const token = request.headers.get("cf-access-jwt-assertion");
  if (!token) return json({ error: "Authentication required." }, 401);

  const issuer = env.ACCESS_TEAM_DOMAIN.startsWith("https://")
    ? env.ACCESS_TEAM_DOMAIN.replace(/\/$/, "")
    : `https://${env.ACCESS_TEAM_DOMAIN.replace(/\/$/, "")}`;

  try {
    const { payload } = await jwtVerify(token, getJwks(issuer), {
      issuer,
      audience: env.ACCESS_AUD,
      algorithms: ["RS256"],
    });
    if (typeof payload.sub !== "string" || payload.sub.length < 1) {
      return json({ error: "Invalid authenticated identity." }, 401);
    }
    return { id: payload.sub, email: typeof payload.email === "string" ? payload.email : undefined };
  } catch {
    return json({ error: "Authentication token is invalid or expired." }, 401);
  }
}

function isResponse(value: Identity | Response): value is Response {
  return value instanceof Response;
}

export function cleanFilename(raw: string | null): string | null {
  if (!raw) return null;
  let decoded = raw;
  try { decoded = decodeURIComponent(raw); } catch { /* keep original header value */ }
  const leaf = decoded.split(/[\\/]/).pop() ?? "";
  const safe = leaf.replace(/[\u0000-\u001f\u007f]/g, "").replace(/[^\p{L}\p{N} ._()\-]/gu, "_").trim();
  if (!safe || safe.length > 180 || safe === "." || safe === "..") return null;
  return safe;
}

export function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : "";
}

export function hasValidSignature(bytes: Uint8Array, kind: string): boolean {
  const starts = (...values: number[]) => values.every((value, index) => bytes[index] === value);
  switch (kind) {
    case "pdf": return new TextDecoder().decode(bytes.slice(0, 5)) === "%PDF-";
    case "png": return starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
    case "jpeg": return starts(0xff, 0xd8, 0xff);
    case "zip": return starts(0x50, 0x4b, 0x03, 0x04) || starts(0x50, 0x4b, 0x05, 0x06) || starts(0x50, 0x4b, 0x07, 0x08);
    case "ole": return starts(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1);
    case "text": return !bytes.slice(0, Math.min(bytes.length, 8192)).includes(0);
    default: return false;
  }
}

export function maxFileBytes(env: Env): number {
  const configured = Number(env.MAX_FILE_BYTES);
  if (!Number.isSafeInteger(configured) || configured <= 0) return DEFAULT_MAX_FILE_BYTES;
  return Math.min(configured, DEFAULT_MAX_FILE_BYTES);
}

/**
 * Reads an upload body without ever buffering more than the configured limit.
 * Returns null when the stream exceeds the limit.
 */
export async function readBodyWithinLimit(request: Request, limit: number): Promise<Uint8Array | null> {
  if (!request.body) return new Uint8Array();
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}

function fileDto(row: { file_id: string; name: string; content_type: string; size_bytes: number; created_at: string }) {
  return {
    id: row.file_id,
    name: row.name,
    contentType: row.content_type,
    size: row.size_bytes,
    uploadedAt: row.created_at,
  };
}

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const publicShareMatch = url.pathname.match(/^\/api\/share\/([a-f0-9]{64})$/i);
  if (publicShareMatch && request.method === "GET") {
    const tokenHash = await hashShareToken(publicShareMatch[1]);
    const shared = await env.DB.prepare(
      "SELECT f.r2_key, f.name, f.content_type, f.size_bytes FROM share_tokens s JOIN files f ON f.file_id = s.file_id AND f.owner_id = s.owner_id WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ?",
    ).bind(tokenHash, new Date().toISOString()).first<{
      r2_key: string; name: string; content_type: string; size_bytes: number;
    }>();
    if (!shared) return json({ error: "Share link is invalid, expired, or revoked." }, 404);
    const object = await env.FILES.get(shared.r2_key);
    if (!object) return json({ error: "Shared file is unavailable." }, 404);
    const safeName = shared.name.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
    return new Response(object.body, {
      headers: {
        "content-type": shared.content_type,
        "content-length": String(shared.size_bytes),
        "content-disposition": "attachment; filename=\"" + safeName + "\"",
        "x-content-type-options": "nosniff",
        "cache-control": "private, no-store",
        "referrer-policy": "no-referrer",
        "x-robots-tag": "noindex, nofollow",
      },
    });
  }
  if (url.pathname === "/api/health" && request.method === "GET") {
    return json({ status: "ok", authenticationConfigured: Boolean(env.ACCESS_TEAM_DOMAIN && env.ACCESS_AUD) });
  }
  if (["POST", "DELETE"].includes(request.method) && request.headers.get("origin") !== url.origin) {
    return json({ error: "Cross-origin state changes are not allowed." }, 403);
  }
  if (!url.pathname.startsWith("/api/")) return json({ error: "Not found." }, 404);

  const identity = await authenticate(request, env);
  if (isResponse(identity)) return identity;

  if (url.pathname === "/api/me" && request.method === "GET") {
    return json({ authenticated: true, email: identity.email ?? null });
  }

  if (url.pathname === "/api/files" && request.method === "GET") {
    const query = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
    const statement = query
      ? env.DB.prepare("SELECT file_id, name, content_type, size_bytes, created_at FROM files WHERE owner_id = ? AND name LIKE ? ESCAPE '\\' ORDER BY created_at DESC LIMIT 200")
          .bind(identity.id, `%${query.replace(/[\\%_]/g, "\\$&")}%`)
      : env.DB.prepare("SELECT file_id, name, content_type, size_bytes, created_at FROM files WHERE owner_id = ? ORDER BY created_at DESC LIMIT 200")
          .bind(identity.id);
    const result = await statement.all<{ file_id: string; name: string; content_type: string; size_bytes: number; created_at: string }>();
    return json({ files: result.results.map(fileDto) });
  }

  if (url.pathname === "/api/files" && request.method === "POST") {
    const name = cleanFilename(request.headers.get("x-file-name"));
    if (!name) return json({ error: "A valid file name is required." }, 400);
    const extension = extensionOf(name);
    const rule = ALLOWED[extension];
    if (!rule) return json({ error: "This file type is not supported." }, 415);

    const contentType = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (contentType !== rule.mime) return json({ error: "File type does not match its extension." }, 415);

    const limit = maxFileBytes(env);
    const lengthHeader = request.headers.get("content-length");
    if (lengthHeader !== null) {
      const declaredLength = Number(lengthHeader);
      if (!Number.isSafeInteger(declaredLength) || declaredLength < 0) {
        return json({ error: "Invalid content length." }, 400);
      }
      if (declaredLength > limit) return json({ error: "File exceeds the 20 MiB upload limit." }, 413);
    }

    const bytes = await readBodyWithinLimit(request, limit);
    if (bytes === null) return json({ error: "File exceeds the 20 MiB upload limit." }, 413);
    if (bytes.length === 0) return json({ error: "Empty files cannot be uploaded." }, 400);
    if (!hasValidSignature(bytes, rule.signature)) return json({ error: "File content does not match the selected file type." }, 415);

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const userUsage = await env.DB.prepare(
      "SELECT COALESCE(SUM(size_bytes), 0) AS total_bytes, COUNT(*) AS file_count, COALESCE(SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END), 0) AS daily_uploads FROM files WHERE owner_id = ?",
    ).bind(since, identity.id).first<{ total_bytes: number; file_count: number; daily_uploads: number }>();
    if ((userUsage?.daily_uploads ?? 0) >= DAILY_UPLOAD_LIMIT) {
      return json({ error: "Daily upload limit reached. Try again later." }, 429);
    }
    if ((userUsage?.total_bytes ?? 0) + bytes.length > USER_STORAGE_LIMIT) {
      return json({ error: "Your account storage limit has been reached." }, 413);
    }

    const globalUsage = await env.DB.prepare(
      "SELECT COALESCE(SUM(size_bytes), 0) AS total_bytes, COUNT(*) AS file_count FROM files",
    ).first<{ total_bytes: number; file_count: number }>();
    if ((globalUsage?.total_bytes ?? 0) + bytes.length > GLOBAL_STORAGE_LIMIT || (globalUsage?.file_count ?? 0) >= GLOBAL_FILE_LIMIT) {
      return json({ error: "Portal storage is temporarily full. Contact the administrator." }, 507);
    }

    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    await env.FILES.put(id, bytes, { httpMetadata: { contentType: rule.mime } });
    try {
      await env.DB.prepare(
        "INSERT INTO files (file_id, owner_id, r2_key, name, content_type, size_bytes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      ).bind(id, identity.id, id, name, rule.mime, bytes.length, createdAt).run();
    } catch {
      await env.FILES.delete(id);
      return json({ error: "Could not save file information. Please retry." }, 500);
    }
    return json({ file: { id, name, contentType: rule.mime, size: bytes.length, uploadedAt: createdAt } }, 201);
  }

  const shareAction = url.pathname.match(/^\/api\/files\/([0-9a-f-]{36})\/share$/i);
  const match = url.pathname.match(/^\/api\/files\/([0-9a-f-]{36})$/i);
  const selectedRoute = shareAction ?? match;
  if (!selectedRoute) return json({ error: "Not found." }, 404);
  const fileId = selectedRoute[1];
  const row = await env.DB.prepare(
    "SELECT file_id, owner_id, r2_key, name, content_type, size_bytes, created_at FROM files WHERE file_id = ? AND owner_id = ?",
  ).bind(fileId, identity.id).first<{
    file_id: string; owner_id: string; r2_key: string; name: string;
    content_type: string; size_bytes: number; created_at: string;
  }>();
  if (!row) return json({ error: "File not found." }, 404);

  if (shareAction) {
    if (request.method === "POST") {
      const now = new Date();
      const createdAt = now.toISOString();
      const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
      const token = newShareToken();
      const tokenHash = await hashShareToken(token);
      await env.DB.batch([
        env.DB.prepare(
          "UPDATE share_tokens SET revoked_at = ? WHERE file_id = ? AND owner_id = ? AND revoked_at IS NULL",
        ).bind(createdAt, fileId, identity.id),
        env.DB.prepare(
          "INSERT INTO share_tokens (token_hash, file_id, owner_id, created_at, expires_at, revoked_at) VALUES (?, ?, ?, ?, ?, NULL)",
        ).bind(tokenHash, fileId, identity.id, createdAt, expiresAt),
      ]);
      return json({ url: new URL("/api/share/" + token, request.url).toString(), expiresAt }, 201);
    }
    if (request.method === "DELETE") {
      await env.DB.prepare(
        "UPDATE share_tokens SET revoked_at = ? WHERE file_id = ? AND owner_id = ? AND revoked_at IS NULL",
      ).bind(new Date().toISOString(), fileId, identity.id).run();
      return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
    }
    return json({ error: "Method not allowed." }, 405);
  }

  if (request.method === "GET") {
    const object = await env.FILES.get(row.r2_key);
    if (!object) return json({ error: "Stored file is unavailable." }, 404);
    const preview = url.searchParams.get("preview") === "1" && ["application/pdf", "image/png", "image/jpeg"].includes(row.content_type);
    const safeAsciiName = row.name.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
    return new Response(object.body, {
      headers: {
        "content-type": row.content_type,
        "content-length": String(row.size_bytes),
        "content-disposition": `${preview ? "inline" : "attachment"}; filename="${safeAsciiName}"`,
        "x-content-type-options": "nosniff",
        "cache-control": "private, no-store",
      },
    });
  }

  if (request.method === "DELETE") {
    await env.FILES.delete(row.r2_key);
    await env.DB.prepare("DELETE FROM files WHERE file_id = ? AND owner_id = ?").bind(fileId, identity.id).run();
    return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
  }

  return json({ error: "Method not allowed." }, 405);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return await route(request, env);
    } catch {
      return json({ error: "An unexpected server error occurred." }, 500);
    }
  },
};
