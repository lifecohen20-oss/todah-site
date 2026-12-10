/* כלים משותפים ל-Worker: CORS, תשובות JSON, ניקוי קלט והגבלת קצב */

export const MAX_TEXT = 300;
export const MAX_NAME = 40;
export const MAX_CITY = 40;
export const PAGE_SIZE = 24;
export const ADMIN_PAGE_SIZE = 50;

export function corsHeaders(env, origin) {
  const raw = (env.ALLOWED_ORIGINS || "").trim();
  let allow = "*";
  if (raw && raw !== "*") {
    const list = raw.split(",").map((s) => s.trim()).filter(Boolean);
    allow = list.includes(origin) ? origin : null;
  }
  const headers = {
    "access-control-allow-methods": "GET,POST,PUT,DELETE,OPTIONS",
    "access-control-allow-headers": "Content-Type, Authorization",
    "access-control-max-age": "86400",
    vary: "Origin",
    "cache-control": "no-store"
  };
  if (allow) headers["access-control-allow-origin"] = allow;
  return headers;
}

export function json(data, status, env, origin) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign(
      { "content-type": "application/json; charset=utf-8" },
      corsHeaders(env, origin)
    )
  });
}

export function clean(value, max) {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, max + 1);
}

export function clientIp(request) {
  return request.headers.get("CF-Connecting-IP") || "unknown";
}

export async function rateLimit(env, bucket, ip, max, windowSec) {
  const window = Math.floor(Date.now() / 1000 / windowSec);
  const key = `rl:${bucket}:${ip}:${window}`;
  const current = parseInt((await env.MESSAGES.get(key)) || "0", 10) || 0;
  if (current >= max) return false;
  await env.MESSAGES.put(key, String(current + 1), { expirationTtl: windowSec * 2 });
  return true;
}

/* המזהה מסודר כך שסדר עולה של המפתחות ב-KV הוא מהחדש לישן. */
export function newId() {
  const inverted = (9999999999999 - Date.now()).toString(36).padStart(9, "0");
  const rand = crypto.getRandomValues(new Uint8Array(4));
  let suffix = "";
  for (const byte of rand) suffix += (byte % 36).toString(36);
  return `${inverted}-${suffix}`;
}

export function view(record) {
  return {
    id: record.id,
    text: record.text,
    name: record.name,
    city: record.city,
    createdAt: record.createdAt,
    pinned: !!record.pinned
  };
}

export async function readTotal(env) {
  const n = parseInt((await env.MESSAGES.get("stat:total")) || "0", 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export async function listRecords(env, keys) {
  const records = await Promise.all(keys.map((key) => env.MESSAGES.get(key, "json")));
  return records.filter(Boolean);
}
