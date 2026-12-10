/* בניית כרטיס תודה אחד */

(function () {
  "use strict";

  var shared = window.Todah = window.Todah || {};

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function buildCard(item) {
    var card = el("article", "card card-thanks" + (item.pinned ? " is-pinned" : ""));

    if (item.pinned) card.appendChild(el("p", "pinned-badge", "נבחרת"));

    var text = el("p", "thanks-text", String(item.text || ""));
    card.appendChild(text);

    if (String(item.text || "").length > 170) {
      text.classList.add("is-clamped");
      var more = el("button", "more-btn", "קרא עוד");
      more.type = "button";
      more.setAttribute("aria-expanded", "false");
      more.addEventListener("click", function () {
        var expanded = text.classList.toggle("is-clamped") === false;
        more.textContent = expanded ? "הצג פחות" : "קרא עוד";
        more.setAttribute("aria-expanded", expanded ? "true" : "false");
      });
      card.appendChild(more);
    }

    var meta = el("p", "card-meta");
    var who = el("span", "who", String(item.name || "אנונימי"));
    if (item.city) who.textContent += " · " + item.city;
    meta.appendChild(who);

    var dateStr = shared.hebrewDate(item.createdAt);
    if (dateStr) {
      meta.appendChild(el("span", "meta-dot", "·"));
      var time = el("time", "", dateStr);
      time.setAttribute("datetime", item.createdAt || "");
      meta.appendChild(time);
    }
    card.appendChild(meta);
    return card;
  }

  shared.el = el;
  shared.buildCard = buildCard;
})();
