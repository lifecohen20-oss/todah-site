/* נקודות הקצה של המנהל: כניסה, רשימה, עריכה ומחיקה */

import {
  MAX_TEXT, MAX_NAME, MAX_CITY, ADMIN_PAGE_SIZE,
  json, clean, clientIp, rateLimit, readTotal, listRecords
} from "./lib.js";
import { createToken, isAuthorized, passwordMatches } from "./auth.js";

export async function handleLogin(env, request, origin) {
  if (!env.ADMIN_PASSWORD) {
    return json({ error: "ממשק הניהול לא הוגדר עדיין." }, 503, env, origin);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "הבקשה לא תקינה." }, 400, env, origin);
  }

  const allowed = await rateLimit(env, "login", clientIp(request), 10, 600);
  if (!allowed) {
    return json({ error: "יותר מדי ניסיונות. אפשר לנסות שוב בעוד כמה דקות." }, 429, env, origin);
  }

  const given = body && typeof body.password === "string" ? body.password : "";
  if (!(await passwordMatches(env, given))) {
    return json({ error: "הסיסמה לא נכונה." }, 401, env, origin);
  }

  return json(await createToken(env), 200, env, origin);
}

export async function handleAdminList(env, url, request, origin) {
  if (!(await isAuthorized(request, env))) {
    return json({ error: "צריך להיכנס מחדש." }, 401, env, origin);
  }
  const cursor = url.searchParams.get("cursor") || undefined;
  const page = await env.MESSAGES.list({ prefix: "m:", cursor, limit: ADMIN_PAGE_SIZE });
  const records = await listRecords(env, page.keys.map((k) => k.name));

  return json(
    {
      items: records,
      nextCursor: page.list_complete ? null : page.cursor,
      total: await readTotal(env)
    },
    200,
    env,
    origin
  );
}

export async function handleAdminUpdate(env, id, request, origin) {
  if (!(await isAuthorized(request, env))) {
    return json({ error: "צריך להיכנס מחדש." }, 401, env, origin);
  }

  const key = `m:${id}`;
  const record = await env.MESSAGES.get(key, "json");
  if (!record) return json({ error: "ההודעה לא נמצאה." }, 404, env, origin);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "הבקשה לא תקינה." }, 400, env, origin);
  }

  const updated = Object.assign({}, record);

  if (body.text !== undefined) {
    const text = clean(body.text, MAX_TEXT);
    if (!text) return json({ error: "התודה לא יכולה להיות ריקה." }, 400, env, origin);
    if (text.length > MAX_TEXT) return json({ error: "אפשר עד 300 תווים." }, 400, env, origin);
    updated.text = text;
  }
  if (body.name !== undefined) updated.name = clean(body.name, MAX_NAME) || "אנונימי";
  if (body.city !== undefined) updated.city = clean(body.city, MAX_CITY);
  if (body.hidden !== undefined) updated.hidden = !!body.hidden;
  if (body.pinned !== undefined) updated.pinned = !!body.pinned;

  await env.MESSAGES.put(key, JSON.stringify(updated));

  if (updated.pinned) await env.MESSAGES.put(`p:${id}`, "1");
  else await env.MESSAGES.delete(`p:${id}`);

  return json({ ok: true, item: updated }, 200, env, origin);
}

export async function handleAdminDelete(env, id, request, origin) {
  if (!(await isAuthorized(request, env))) {
    return json({ error: "צריך להיכנס מחדש." }, 401, env, origin);
  }

  const key = `m:${id}`;
  const record = await env.MESSAGES.get(key, "json");
  if (!record) return json({ error: "ההודעה לא נמצאה." }, 404, env, origin);

  await env.MESSAGES.delete(key);
  await env.MESSAGES.delete(`p:${id}`);

  const total = await readTotal(env);
  if (total > 0) await env.MESSAGES.put("stat:total", String(total - 1));

  return json({ ok: true }, 200, env, origin);
}
