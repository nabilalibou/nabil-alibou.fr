/* Wedding page behaviour. Contains no personal data: everything comes from the
   decrypted payload passed to Wedding.init(data) by unlock.js. No tracking. */
(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.add("js");

  var ICONS = {
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.2-1.36A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3.08.8.82-3-.2-.31a8.2 8.2 0 1 1 6.96 3.84Zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.23-.09-.39-.13-.55.12-.17.25-.64.8-.78.96-.14.17-.29.19-.54.06a6.7 6.7 0 0 1-3.32-2.9c-.25-.43.25-.4.72-1.34.08-.16.04-.3-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47a.9.9 0 0 0-.65.3c-.22.25-.86.84-.86 2.04s.88 2.37 1 2.53c.13.17 1.73 2.64 4.2 3.7 1.56.68 2.17.73 2.95.62.48-.07 1.46-.6 1.67-1.18.2-.58.2-1.07.14-1.18-.06-.1-.22-.16-.47-.29Z"/></svg>',
    tel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M5 3.5h3.2l1.6 4-2 1.3a11 11 0 0 0 5.4 5.4l1.3-2 4 1.6V17a2.5 2.5 0 0 1-2.5 2.5A15.5 15.5 0 0 1 2.5 6 2.5 2.5 0 0 1 5 3.5Z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>'
  };

  function link(href, label, icon, external) {
    var a = document.createElement("a");
    a.className = "contact";
    a.href = href;
    a.setAttribute("aria-label", label);
    a.title = label;
    if (external) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
    a.innerHTML = ICONS[icon]; // static markup defined above
    return a;
  }

  function contacts(data) {
    var boxes = document.querySelectorAll("[data-person]");
    for (var i = 0; i < boxes.length; i++) {
      var p = data.people[boxes[i].getAttribute("data-person")];
      if (!p) continue;
      var intl = "33" + p.phone.replace(/\D/g, "").replace(/^0/, "");
      var pretty = p.phone.replace(/\D/g, "").replace(/(\d{2})(?=\d)/g, "$1 ");
      var box = boxes[i].querySelector(".actions");
      box.appendChild(link("https://wa.me/" + intl + "?text=" + encodeURIComponent(data.rsvpText), "WhatsApp " + p.name, "wa", true));
      box.appendChild(link("tel:+" + intl, "Appeler " + p.name + " (" + pretty + ")", "tel"));
      box.appendChild(link("mailto:" + p.email + "?subject=" + encodeURIComponent(data.mailSubject) +
        "&body=" + encodeURIComponent(data.rsvpText), "Écrire à " + p.name + " (" + p.email + ")", "mail"));
      var num = document.createElement("span");
      num.className = "num";
      num.textContent = pretty;
      boxes[i].appendChild(num);
    }
  }

  function countdown(data) {
    var cd = document.querySelector("[data-countdown]");
    if (!cd || !data.eventStart) return;
    var days = Math.ceil((Date.parse(data.eventStart) - Date.now()) / 864e5);
    if (days > 1) cd.textContent = "Plus que " + days + " jours avant la fête";
    else if (days === 1) cd.textContent = "C'est demain !";
    else if (days > -2) cd.textContent = "C'est aujourd'hui ! 💛";
    else return;
    cd.hidden = false;
  }

  function calendar(data) {
    var a = document.querySelector("[data-ics]");
    if (!a || !data.ics) return;
    a.href = URL.createObjectURL(new Blob([data.ics], { type: "text/calendar;charset=utf-8" }));
  }

  function motion() {
    var hero = document.querySelector(".hero");
    var cards = document.querySelectorAll(".card");
    if ("IntersectionObserver" in window && hero) {
      new IntersectionObserver(function (entries) {
        root.classList.toggle("scrolled", entries[0].intersectionRatio < 0.55);
      }, { threshold: [0, 0.55, 1] }).observe(hero);
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
        });
      }, { rootMargin: "0px 0px -8% 0px" });
      cards.forEach(function (c) { io.observe(c); });
    } else {
      cards.forEach(function (c) { c.classList.add("in"); });
    }
  }

  function peek() {
    var btn = document.querySelector("[data-peek]");
    if (!btn) return;
    var label = btn.querySelector("[data-peek-label]");
    btn.hidden = false;
    btn.addEventListener("click", function () {
      var on = root.classList.toggle("peeking");
      btn.setAttribute("aria-pressed", String(on));
      label.textContent = on ? "Revenir aux infos" : "Voir la photo";
    });
  }

  window.Wedding = {
    init: function (data) {
      contacts(data);
      countdown(data);
      calendar(data);
      motion();
      peek();
    }
  };
})();
