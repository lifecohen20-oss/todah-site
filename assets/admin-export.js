/* ייצוא כל ההודעות לקובץ — כפתור בממשק הניהול */

(function () {
  "use strict";

  var Admin = window.TodahAdmin;
  var btn = document.getElementById("export-btn");
  var statusEl = document.getElementById("panel-status");
  if (!btn || !Admin) return;

  function csvCell(v) {
    var s = String(v == null ? "" : v);
    if (/[",\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function download(name, text, type) {
    var blob = new Blob(["\ufeff" + text], { type: type || "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
  }

  function fetchAll() {
    var all = [];
    var cursor = null;
    function next() {
      var path = "/api/admin/messages?limit=100";
      if (cursor) path += "&cursor=" + encodeURIComponent(cursor);
      return Admin.api(path).then(function (res) {
        if (!res.ok) throw new Error("failed");
        var items = res.data.items || [];
        all = all.concat(items);
        cursor = res.data.nextCursor;
        if (cursor) return next();
        return all;
      });
    }
    return next();
  }

  btn.addEventListener("click", function () {
    if (!Admin.configured) {
      Admin.setStatus(statusEl, "האתר עדיין לא מחובר לשרת.", true);
      return;
    }
    btn.disabled = true;
    Admin.setStatus(statusEl, "מכין קובץ ייצוא…", false);
    fetchAll().then(function (items) {
      var rows = [["תאריך", "שם", "עיר", "תודה", "נבחרת", "מוסתרת"]];
      items.forEach(function (m) {
        rows.push([
          m.createdAt || "",
          m.name || "",
          m.city || "",
          m.text || "",
          m.pinned ? "כן" : "לא",
          m.hidden ? "כן" : "לא"
        ]);
      });
      var csv = rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n");
      var stamp = new Date().toISOString().slice(0, 10);
      download("todot-" + stamp + ".csv", csv);
      Admin.setStatus(statusEl, "יוצאו " + items.length + " הודעות לקובץ.", false);
      btn.disabled = false;
    }).catch(function () {
      Admin.setStatus(statusEl, "לא הצלחתי לייצא. נסה שוב.", true);
      btn.disabled = false;
    });
  });
})();
