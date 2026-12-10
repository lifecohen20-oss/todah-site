/* טעינת רשימת התודות, עמוד אחרי עמוד */

(function () {
  "use strict";

  var shared = window.Todah = window.Todah || {};
  var cfg = window.TODAH_CONFIG || {};
  var API = String(cfg.apiBase || "").replace(/\/+$/, "");
  var CONFIGURED = API && API.indexOf("YOUR-SUBDOMAIN") === -1;

  var listEl = document.getElementById("list");
  var counterEl = document.getElementById("counter");
  var statusEl = document.getElementById("list-status");
  var moreBtn = document.getElementById("load-more");
  var sentinel = document.getElementById("sentinel");

  var state = { cursor: null, loading: false, done: false, pages: 0 };

  function formatCount(n) {
    try { return new Intl.NumberFormat("he-IL").format(n); }
    catch (e) { return String(n); }
  }

  function showStatus(msg) { statusEl.textContent = msg || ""; }

  function loadMore() {
    if (!CONFIGURED) {
      showStatus("האתר עדיין לא מחובר לשרת. אפשר להשלים את החיבור לפי ההוראות בקובץ README.");
      return;
    }
    if (state.loading || state.done) return;
    state.loading = true;
    moreBtn.disabled = true;
    if (state.pages === 0) showStatus("טוען תודות…");

    var url = API + "/api/messages?limit=24";
    if (state.cursor) url += "&cursor=" + encodeURIComponent(state.cursor);

    fetch(url, { headers: { Accept: "application/json" } })
      .then(function (res) {
        if (!res.ok) throw new Error("http " + res.status);
        return res.json();
      })
      .then(function (data) {
        state.pages += 1;
        var items = Array.isArray(data.items) ? data.items : [];
        var frag = document.createDocumentFragment();
        for (var i = 0; i < items.length; i++) frag.appendChild(shared.buildCard(items[i]));
        listEl.appendChild(frag);

        state.cursor = data.nextCursor || null;
        state.done = !state.cursor;
        if (typeof data.total === "number") {
          counterEl.textContent = formatCount(data.total) + " תודות שנכתבו כאן";
        }
        if (state.pages === 1 && items.length === 0) {
          showStatus("עוד לא נכתבו כאן תודות. תהיו הראשונים.");
        } else if (state.done) {
          showStatus(items.length === 0 && state.pages > 1 ? "" : "אלה כל התודות שנכתבו עד עכשיו.");
        } else {
          showStatus("");
        }
        moreBtn.hidden = state.done;
        if (state.done) moreBtn.hidden = true;
        else if (!("IntersectionObserver" in window)) moreBtn.hidden = false;
      })
      .catch(function () {
        showStatus("לא הצלחנו לטעון את התודות כרגע. אפשר לנסות שוב.");
      })
      .then(function () {
        state.loading = false;
        moreBtn.disabled = false;
      });
  }

  function reload() {
    state.cursor = null;
    state.done = false;
    state.pages = 0;
    listEl.textContent = "";
    loadMore();
  }

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting && !state.done) loadMore();
      }
    }, { rootMargin: "500px 0px" });
    io.observe(sentinel);
  }
  moreBtn.addEventListener("click", loadMore);

  shared.reloadList = reload;
  shared.apiBase = API;
  loadMore();
})();
