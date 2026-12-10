/* כלים משותפים לממשק הניהול: קריאות לשרת, טוקן ועיצוב */

(function () {
  "use strict";

  var cfg = window.TODAH_CONFIG || {};
  var API = String(cfg.apiBase || "").replace(/\/+$/, "");
  var TOKEN_KEY = "todah_admin_token";

  var Admin = window.TodahAdmin = window.TodahAdmin || {};

  Admin.apiBase = API;
  Admin.configured = !!(API && API.indexOf("YOUR-SUBDOMAIN") === -1);

  Admin.el = function (tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };

  Admin.setStatus = function (node, msg, isError) {
    node.textContent = msg || "";
    node.className = "status" + (isError ? " is-error" : "");
  };

  Admin.getToken = function () { return sessionStorage.getItem(TOKEN_KEY) || ""; };
  Admin.setToken = function (t) { sessionStorage.setItem(TOKEN_KEY, t); };
  Admin.clearToken = function () { sessionStorage.removeItem(TOKEN_KEY); };

  Admin.formatDate = function (iso) {
    try {
      return new Intl.DateTimeFormat("he-IL", {
        day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
        timeZone: "Asia/Jerusalem"
      }).format(new Date(iso));
    } catch (e) { return iso || ""; }
  };

  Admin.onUnauthorized = function () {};

  Admin.api = function (path, options) {
    options = options || {};
    var headers = options.headers || {};
    headers.Accept = "application/json";
    if (options.body) headers["Content-Type"] = "application/json";
    var t = Admin.getToken();
    if (t) headers.Authorization = "Bearer " + t;

    return fetch(API + path, {
      method: options.method || "GET",
      headers: headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (res.status === 401 && t) {
          Admin.clearToken();
          Admin.onUnauthorized();
        }
        return { ok: res.ok, status: res.status, data: data };
      });
    });
  };
})();
