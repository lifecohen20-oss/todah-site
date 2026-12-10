/* נקודות הקצה הציבוריות: קריאת התודות וכתיבת תודה חדשה */

import {
  MAX_TEXT, MAX_NAME, MAX_CITY, PAGE_SIZE,
  json, clean, clientIp, rateLimit, newId, view, readTotal, listRecords
} from "./lib.js";

export async function handlePublicList(env, url) {
  const cursor = url.searchParams.get("cursor");
  const items = [];

  if (!cursor) {
    const pinnedKeys = await env.MESSAGES.list({ prefix: "p:", limit: 50 });
    const pinned = await listRecords(env, pinnedKeys.keys.map((k) => `m:${k.name.slice(2)}`));
    const visible = pinned
      .filter((record) => !record.hidden)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    for (const record of visible) items.push(view(record));
  }

  let kvCursor = cursor || undefined;
  let nextCursor = null;
  let loops = 0;

  while (items.length < PAGE_SIZE && loops < 6) {
    loops += 1;
    const page = await env.MESSAGES.list({ prefix: "m:", cursor: kvCursor, limit: PAGE_SIZE });
    const records = await listRecords(env, page.keys.map((k) => k.name));
    for (const record of records) {
      if (record.hidden || record.pinned) continue;
      items.push(view(record));
    }
    nextCursor = page.list_complete ? null : page.cursor;
    if (!nextCursor) break;
    kvCursor = page.cursor;
  }

  return { items, nextCursor, total: await readTotal(env) };
}

export async function handleCreate(env, request, origin) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "הבקשה לא תקינה." }, 400, env, origin);
  }
  if (!body || typeof body !== "object") {
    return json({ error: "הבקשה לא תקינה." }, 400, env, origin);
  }

  // Honeypot: bots fill it. Answer politely and store nothing.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return json({ ok: true }, 200, env, origin);
  }

  const text = clean(body.text, MAX_TEXT);
  if (!text) {
    return json({ error: "צריך לכתוב תודה לפני השליחה." }, 400, env, origin);
  }
  if (text.length > MAX_TEXT) {
    return json({ error: "התודה ארוכה מדי. אפשר עד 300 תווים." }, 400, env, origin);
  }

  const allowed = await rateLimit(env, "post", clientIp(request), 5, 600);
  if (!allowed) {
    return json({ error: "נשלחו כמה תודות ברצף. אפשר לנסות שוב בעוד כמה דקות." }, 429, env, origin);
  }

  const record = {
    id: newId(),
    text,
    name: clean(body.name, MAX_NAME) || "אנונימי",
    city: clean(body.city, MAX_CITY),
    createdAt: new Date().toISOString(),
    hidden: false,
    pinned: false
  };

  await env.MESSAGES.put(`m:${record.id}`, JSON.stringify(record));
  await env.MESSAGES.put("stat:total", String((await readTotal(env)) + 1));

  return json({ ok: true, id: record.id }, 201, env, origin);
}
