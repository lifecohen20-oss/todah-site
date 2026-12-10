/* כרטיס הודעה בממשק הניהול: עריכה, הסתרה, נבחרת ומחיקה */

(function () {
  "use strict";

  var Admin = window.TodahAdmin;
  var el = Admin.el;
  var api = Admin.api;

  /* onChanged נאמר אחרי כל פעולה שהתקבלה בשרת */
  Admin.buildItem = function (item, onChanged) {
    var wrap = el("article", "card item" + (item.hidden ? " is-hidden" : "") + (item.pinned ? " is-pinned" : ""));
    wrap.setAttribute("data-id", item.id);
    wrap.appendChild(el("p", "item-text", String(item.text || "")));

    var meta = el("p", "item-meta");
    meta.appendChild(el("span", "", String(item.name || "אנונימי") + (item.city ? " · " + item.city : "")));
    meta.appendChild(el("span", "", Admin.formatDate(item.createdAt)));
    if (item.pinned) meta.appendChild(el("span", "badge gold", "נבחרת"));
    if (item.hidden) meta.appendChild(el("span", "badge gray", "מוסתרת"));
    wrap.appendChild(meta);

    var actions = el("div", "item-actions");
    var editBtn = el("button", "btn btn-quiet", "עריכה");
    var hideBtn = el("button", "btn btn-quiet", item.hidden ? "הצג באתר" : "הסתר מהאתר");
    var pinBtn = el("button", "btn btn-quiet", item.pinned ? "בטל נבחרת" : "סמן כנבחרת");
    var delBtn = el("button", "btn btn-danger", "מחיקה");
    [editBtn, hideBtn, pinBtn, delBtn].forEach(function (b) {
      b.type = "button";
      actions.appendChild(b);
    });
    wrap.appendChild(actions);

    var edit = el("div", "item-edit");
    edit.hidden = true;

    var row = el("div", "row");
    function field(labelText, value, max) {
      var box = el("div");
      box.appendChild(el("label", "", labelText));
      var input = el("input");
      input.type = "text";
      input.maxLength = max;
      input.value = value || "";
      box.appendChild(input);
      return { box: box, input: input };
    }
    var nameField = field("שם", item.name, 40);
    var cityField = field("עיר", item.city, 40);
    row.appendChild(nameField.box);
    row.appendChild(cityField.box);
    edit.appendChild(row);

    edit.appendChild(el("label", "", "התודה"));
    var textInput = el("textarea");
    textInput.maxLength = 300;
    textInput.value = item.text || "";
    edit.appendChild(textInput);

    var editActions = el("div", "item-actions");
    var saveBtn = el("button", "btn btn-gold", "שמור");
    var cancelBtn = el("button", "btn btn-quiet", "ביטול");
    saveBtn.type = "button";
    cancelBtn.type = "button";
    editActions.appendChild(saveBtn);
    editActions.appendChild(cancelBtn);
    edit.appendChild(editActions);
    var editStatus = el("p", "status", "");
    edit.appendChild(editStatus);
    wrap.appendChild(edit);

    editBtn.setAttribute("aria-expanded", "false");
    editBtn.addEventListener("click", function () {
      edit.hidden = !edit.hidden;
      editBtn.setAttribute("aria-expanded", edit.hidden ? "false" : "true");
      if (!edit.hidden) textInput.focus();
    });
    cancelBtn.addEventListener("click", function () {
      edit.hidden = true;
      Admin.setStatus(editStatus, "", false);
      editBtn.setAttribute("aria-expanded", "false");
    });

    saveBtn.addEventListener("click", function () {
      var newText = textInput.value.trim();
      if (!newText) { Admin.setStatus(editStatus, "התודה לא יכולה להיות ריקה.", true); return; }
      if (newText.length > 300) { Admin.setStatus(editStatus, "אפשר עד 300 תווים.", true); return; }
      saveBtn.disabled = true;
      api("/api/admin/messages/" + encodeURIComponent(item.id), {
        method: "PUT",
        body: { text: newText, name: nameField.input.value.trim(), city: cityField.input.value.trim() }
      }).then(function (r) {
        saveBtn.disabled = false;
        if (!r.ok) { Admin.setStatus(editStatus, "השמירה לא עברה. אפשר לנסות שוב.", true); return; }
        onChanged("ההודעה נשמרה.");
      }).catch(function () {
        saveBtn.disabled = false;
        Admin.setStatus(editStatus, "אין חיבור כרגע.", true);
      });
    });

    function quickToggle(button, body, okMessage) {
      button.disabled = true;
      api("/api/admin/messages/" + encodeURIComponent(item.id), { method: "PUT", body: body })
        .then(function (r) {
          button.disabled = false;
          if (!r.ok) { onChanged("העדכון לא עבר.", true); return; }
          onChanged(okMessage);
        }).catch(function () {
          button.disabled = false;
          onChanged("אין חיבור כרגע.", true);
        });
    }

    hideBtn.addEventListener("click", function () {
      quickToggle(hideBtn, { hidden: !item.hidden },
        item.hidden ? "ההודעה הוצגה באתר." : "ההודעה הוסתרה מהאתר.");
    });

    pinBtn.addEventListener("click", function () {
      quickToggle(pinBtn, { pinned: !item.pinned },
        item.pinned ? "ההודעה הוסרה מהנבחרות." : "ההודעה תופיע למעלה באתר.");
    });

    delBtn.addEventListener("click", function () {
      if (!window.confirm("למחוק את ההודעה לצמיתות? אי אפשר לבטל פעולה זו.")) return;
      delBtn.disabled = true;
      api("/api/admin/messages/" + encodeURIComponent(item.id), { method: "DELETE" })
        .then(function (r) {
          delBtn.disabled = false;
          if (!r.ok) { onChanged("המחיקה לא עברה.", true); return; }
          onChanged("ההודעה נמחקה.");
        }).catch(function () {
          delBtn.disabled = false;
          onChanged("אין חיבור כרגע.", true);
        });
    });

    return wrap;
  };
})();
