/* Worker קטן לאתר "תודה לה' יתברך שמו" — ניתוב בקשות */

import { json, corsHeaders } from "./lib.js";
import { handlePublicList, handleCreate } from "./public.js";
import {
  handleLogin, handleAdminList, handleAdminUpdate, handleAdminDelete
} from "./admin.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(env, origin) });
    }

    const rawAllowed = (env.ALLOWED_ORIGINS || "").trim();
    if (origin && rawAllowed && rawAllowed !== "*") {
      const list = rawAllowed.split(",").map((s) => s.trim());
      if (!list.includes(origin)) {
        return new Response(JSON.stringify({ error: "origin not allowed" }), {
          status: 403,
          headers: { "content-type": "application/json; charset=utf-8" }
        });
      }
    }

    try {
      if (path === "/api/health") return json({ ok: true }, 200, env, origin);

      if (path === "/api/messages") {
        if (request.method === "GET") {
          return json(await handlePublicList(env, url), 200, env, origin);
        }
        if (request.method === "POST") return handleCreate(env, request, origin);
        return json({ error: "method not allowed" }, 405, env, origin);
      }

      if (path === "/api/admin/login" && request.method === "POST") {
        return handleLogin(env, request, origin);
      }

      if (path === "/api/admin/messages") {
        if (request.method === "GET") return handleAdminList(env, url, request, origin);
        return json({ error: "method not allowed" }, 405, env, origin);
      }

      const match = path.match(/^\/api\/admin\/messages\/([a-z0-9-]{1,64})$/i);
      if (match) {
        const id = match[1];
        if (request.method === "PUT" || request.method === "PATCH") {
          return handleAdminUpdate(env, id, request, origin);
        }
        if (request.method === "DELETE") return handleAdminDelete(env, id, request, origin);
        return json({ error: "method not allowed" }, 405, env, origin);
      }

      return json({ error: "not found" }, 404, env, origin);
    } catch (error) {
      return json({ error: "שגיאה זמנית. אפשר לנסות שוב." }, 500, env, origin);
    }
  }
};
