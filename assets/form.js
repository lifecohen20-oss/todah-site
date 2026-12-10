/* טופס כתיבת תודה, מסך התודה ושיתוף */

(function () {
  "use strict";

  var shared = window.Todah = window.Todah || {};
  var API = shared.apiBase || "";

  var $ = function (sel) { return document.querySelector(sel); };
  var writeWrap = $("#write");
  var form = $("#thanks-form");
  var textArea = $("#text");
  var charCount = $("#char-count");
  var formStatus = $("#form-status");
  var submitBtn = $("#submit-btn");
  var thanksEl = $("#thanks");
  var shareStatus = $("#share-status");
  var openBtn = $("#open-form");

  function updateCount() {
    charCount.textContent = textArea.value.length + " / 300";
  }
  textArea.addEventListener("input", updateCount);
  updateCount();

  function openForm() {
    thanksEl.hidden = true;
    writeWrap.hidden = false;
    openBtn.setAttribute("aria-expanded", "true");
    writeWrap.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(function () { textArea.focus({ preventScroll: true }); }, 350);
  }

  function showOwnThanks(data, text, name, city) {
    try {
      var m = (data && data.message) || {
        id: (data && data.id) || "new",
        text: text,
        name: name || "אנונימי",
        city: city || "",
        createdAt: new Date().toISOString(),
        pinned: false
      };
      var listEl = document.getElementById("list");
      if (!listEl || !window.Todah || typeof window.Todah.buildCard !== "function") return;
      listEl.insertBefore(window.Todah.buildCard(m), listEl.firstChild);
      var statusEl = document.getElementById("list-status");
      if (statusEl) statusEl.textContent = "";
      var counter = document.getElementById("counter");
      if (counter) {
        var n = parseInt(String(counter.textContent).replace(/[^0-9]/g, ""), 10);
        if (!isNaN(n)) counter.textContent = new Intl.NumberFormat("he-IL").format(n + 1) + " תודות שנכתבו כאן";
      }
    } catch (e) {}
  }

  openBtn.setAttribute("aria-expanded", "false");
  openBtn.addEventListener("click", openForm);

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    formStatus.className = "form-status";
    formStatus.textContent = "";

    var text = textArea.value.trim();
    var sentName = $("#name").value.trim();
    var sentCity = $("#city").value;
    if (!text) {
      formStatus.className = "form-status is-error";
      formStatus.textContent = "צריך לכתוב תודה לפני השליחה.";
      textArea.focus();
      return;
    }
    if (text.length > 300) {
      formStatus.className = "form-status is-error";
      formStatus.textContent = "התודה ארוכה מדי. אפשר עד 300 תווים.";
      return;
    }

    submitBtn.disabled = true;
    formStatus.textContent = "שולח…";

    fetch(API + "/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        name: $("#name").value.trim(),
        city: $("#city").value,
        text: text,
        website: $("#website").value
      })
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          return { ok: res.ok, status: res.status, data: data };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          formStatus.className = "form-status is-error";
          if (result.status === 429) {
            formStatus.textContent = "נשלחו כמה תודות ברצף. אפשר לנסות שוב בעוד כמה דקות.";
          } else if (result.status === 400 && result.data && result.data.error) {
            formStatus.textContent = result.data.error;
          } else {
            formStatus.textContent = "השליחה לא עברה. אפשר לנסות שוב.";
          }
          return;
        }
        form.reset();
        updateCount();
        writeWrap.hidden = true;
        thanksEl.hidden = false;
        thanksEl.scrollIntoView({ behavior: "smooth", block: "center" });
        showOwnThanks(result.data, text, sentName, sentCity);
        if (typeof shared.reloadList === "function") {
          window.setTimeout(shared.reloadList, 20000);
        }
      })
      .catch(function () {
        formStatus.className = "form-status is-error";
        formStatus.textContent = "אין חיבור כרגע. אפשר לנסות שוב מאוחר יותר.";
      })
      .then(function () { submitBtn.disabled = false; });
  });

  $("#again-btn").addEventListener("click", function () {
    thanksEl.hidden = true;
    writeWrap.hidden = false;
    writeWrap.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(function () { textArea.focus({ preventScroll: true }); }, 300);
  });

  $("#share-btn").addEventListener("click", function () {
    var data = {
      title: "תודה לה' יתברך שמו",
      text: "כאן כותבים תודה. כל תודה קטנה היא משהו גדול.",
      url: location.origin + location.pathname
    };
    if (navigator.share) {
      navigator.share(data).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(data.url).then(function () {
        shareStatus.textContent = "הקישור הועתק. אפשר לשלוח אותו הלאה.";
      }).catch(function () { shareStatus.textContent = data.url; });
    } else {
      shareStatus.textContent = data.url;
    }
  });
})();
