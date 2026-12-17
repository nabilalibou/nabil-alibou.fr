/* Language switch: French by default, choice remembered locally.
   Runs in <head> so the right language is shown on first paint. */
(function () {
  "use strict";
  var KEY = "lang", root = document.documentElement, lang = "fr";
  try {
    var q = new URLSearchParams(location.search).get("lang");
    var saved = localStorage.getItem(KEY);
    if (q === "fr" || q === "en") lang = q;
    else if (saved === "fr" || saved === "en") lang = saved;
  } catch (e) { /* storage blocked: keep default */ }

  var META = {
    fr: "Nabil Alibou — Data Scientist & Ingénieur Bioinformatique basé à Montpellier.",
    en: "Nabil Alibou — Data Scientist & Bioinformatics Engineer based in Montpellier, France."
  };

  function apply(l) {
    lang = l;
    root.setAttribute("data-lang", l);
    root.lang = l;
    var d = document.querySelector('meta[name="description"]');
    if (d) d.setAttribute("content", META[l]);
    var btns = document.querySelectorAll("[data-set-lang]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-pressed", String(btns[i].getAttribute("data-set-lang") === l));
    }
  }
  apply(lang);

  document.addEventListener("DOMContentLoaded", function () {
    apply(lang);
    var y = document.querySelector("[data-year]");
    if (y) y.textContent = String(new Date().getFullYear());
    document.addEventListener("click", function (ev) {
      var b = ev.target.closest && ev.target.closest("[data-set-lang]");
      if (!b) return;
      var l = b.getAttribute("data-set-lang");
      apply(l);
      try { localStorage.setItem(KEY, l); } catch (e) {}
    });
  });
})();
