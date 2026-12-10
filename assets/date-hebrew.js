/* תאריך עברי: כ״ט בכסלו תשפ״ז */

(function () {
  "use strict";

  var ONES = ["", "א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט"];
  var TENS = ["", "י", "כ", "ל", "מ", "נ", "ס", "ע", "פ", "צ"];
  var HUNDREDS = ["", "ק", "ר", "ש", "ת"];

  function toHebrewNumeral(n) {
    if (!n || n < 1) return "";
    var out = "";
    while (n >= 400) { out += "ת"; n -= 400; }
    if (n >= 100) { out += HUNDREDS[Math.floor(n / 100)]; n = n % 100; }
    if (n === 15) { out += "טו"; n = 0; }
    else if (n === 16) { out += "טז"; n = 0; }
    else {
      if (n >= 10) { out += TENS[Math.floor(n / 10)]; n = n % 10; }
      out += ONES[n];
    }
    if (out.length === 1) return out + "׳";
    return out.slice(0, -1) + "״" + out.slice(-1);
  }

  var formatter = null;
  try {
    formatter = new Intl.DateTimeFormat("he-IL-u-ca-hebrew", {
      day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jerusalem"
    });
  } catch (e) { formatter = null; }

  function hebrewDate(isoString) {
    var d = new Date(isoString);
    if (isNaN(d.getTime())) return "";
    if (!formatter) {
      try {
        return new Intl.DateTimeFormat("he-IL", {
          day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jerusalem"
        }).format(d);
      } catch (e2) { return ""; }
    }
    var parts = formatter.formatToParts(d);
    var day = 0, month = "", year = 0;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (p.type === "day") day = parseInt(p.value.replace(/[^\d]/g, ""), 10);
      else if (p.type === "month") month = p.value.replace(/^ב/, "");
      else if (p.type === "year") year = parseInt(p.value.replace(/[^\d]/g, ""), 10);
    }
    if (!day || !month || !year) return "";
    return toHebrewNumeral(day) + " ב" + month + " " + toHebrewNumeral(year % 1000);
  }

  window.Todah = window.Todah || {};
  window.Todah.toHebrewNumeral = toHebrewNumeral;
  window.Todah.hebrewDate = hebrewDate;
})();
