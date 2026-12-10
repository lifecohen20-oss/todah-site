/* ממשק הניהול: כניסה עם סיסמה ורשימת ההודעות */

(function () {
  "use strict";

  var Admin = window.TodahAdmin;
  var $ = function (sel) { return document.querySelector(sel); };
  var el = Admin.el;

  var loginEl = $("#login");
  var loginForm = $("#login-form");
  var loginStatus = $("#login-status");
  var loginBtn = $("#login-btn");
  var panel = $("#panel");
  var listEl = $("#admin-list");
  var panelStatus = $("#panel-status");
  var panelCount = $("#panel-count");
  var moreBtn = $("#more-btn");
  var headSub = $("#head-sub");

  var state = { cursor: null, loading: false, done: false, total: 0 };
  var NOT_CONNECTED = "האתר עדיין לא מחובר לשרת. צריך להשלים את החיבור לפי README.";

  function showLogin(msg) {
    panel.hidden = true;
    loginEl.hidden = false;
    headSub.textContent = "כניסה עם סיסמה";
    if (msg) Admin.setStatus(loginStatus, msg, true);
    $("#password").focus();
  }

  Admin.onUnauthorized = function () {
    showLogin("פג תוקף הכניסה. צריך להיכנס שוב עם הסיסמה.");
  };

  function afterChange(msg, isError) {
    Admin.setStatus(panelStatus, msg, !!isError);
    loadPanel(true);
  }

  function loadPanel(reset) {
    if (!Admin.configured) {
      Admin.setStatus(panelStatus, NOT_CONNECTED, true);
      return;
    }
    if (state.loading) return;
    if (reset) {
      state.cursor = null;
      state.done = false;
      listEl.textContent = "";
    }
    if (state.done) return;

    state.loading = true;
    moreBtn.disabled = true;
    if (!state.cursor) Admin.setStatus(panelStatus, "טוען הודעות…", false);

    var path = "/api/admin/messages?limit=50";
    if (state.cursor) path += "&cursor=" + encodeURIComponent(state.cursor);

    Admin.api(path).then(function (r) {
      state.loading = false;
      moreBtn.disabled = false;
      if (!r.ok) {
        if (r.status !== 401) Admin.setStatus(panelStatus, "לא הצלחנו לטעון את ההודעות.", true);
        return;
      }
      var items = Array.isArray(r.data.items) ? r.data.items : [];
      for (var i = 0; i < items.length; i++) {
        listEl.appendChild(Admin.buildItem(items[i], afterChange));
      }
      state.cursor = r.data.nextCursor || null;
      state.done = !state.cursor;
      if (typeof r.data.total === "number") state.total = r.data.total;
      panelCount.textContent = state.total + " הודעות";
      moreBtn.hidden = state.done;
      if (!items.length && !listEl.children.length) {
        listEl.appendChild(el("p", "empty", "אין הודעות עדיין."));
      }
      Admin.setStatus(panelStatus, state.done ? "אלה כל ההודעות." : "", false);
    }).catch(function () {
      state.loading = false;
      moreBtn.disabled = false;
      Admin.setStatus(panelStatus, "אין חיבור לשרת כרגע.", true);
    });
  }

  function showPanel() {
    loginEl.hidden = true;
    panel.hidden = false;
    headSub.textContent = "מחובר";
    loadPanel(true);
  }

  $("#refresh-btn").addEventListener("click", function () { loadPanel(true); });
  $("#logout-btn").addEventListener("click", function () {
    Admin.clearToken();
    listEl.textContent = "";
    state.cursor = null;
    state.done = false;
    showLogin("יצאתם מהממשק.");
  });
  moreBtn.addEventListener("click", function () { loadPanel(false); });

  loginForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!Admin.configured) {
      Admin.setStatus(loginStatus, NOT_CONNECTED, true);
      return;
    }
    var password = $("#password").value;
    if (!password) { Admin.setStatus(loginStatus, "צריך להקליד סיסמה.", true); return; }
    loginBtn.disabled = true;
    Admin.setStatus(loginStatus, "בודק…", false);

    Admin.api("/api/admin/login", { method: "POST", body: { password: password } })
      .then(function (r) {
        loginBtn.disabled = false;
        if (!r.ok || !r.data.token) {
          Admin.setStatus(loginStatus,
            r.status === 429 ? "יותר מדי ניסיונות. אפשר לנסות שוב בעוד כמה דקות." : "הסיסמה לא נכונה.",
            true);
          return;
        }
        Admin.setToken(r.data.token);
        $("#password").value = "";
        Admin.setStatus(loginStatus, "", false);
        showPanel();
      })
      .catch(function () {
        loginBtn.disabled = false;
        Admin.setStatus(loginStatus, "אין חיבור לשרת כרגע.", true);
      });
  });

  if (Admin.getToken()) showPanel();
  else showLogin("");
})();
