/* Opens the wedding page in the browser. Nothing personal is in this file:
   the content and photos are AES-256-GCM encrypted (see tools/build_wedding.py).
   The key comes from the guests' link, after the "#":  …/mariage-358r4f/#<key>
   Browsers never send that part to the server, and it is not in the repository. */
(function () {
  "use strict";
  var ITERATIONS = 100000;           // must match tools/build_wedding.py
  var STORE = "invitation-key-v2";   // remembered on this device only
  var root = document.documentElement;
  var subtle = window.crypto && window.crypto.subtle;
  var msg = document.getElementById("lock-msg");
  var app = document.getElementById("app");
  var bgImg = document.querySelector(".bg img");

  function say(text) { msg.textContent = text; }
  var NO_LINK = "Pour l'ouvrir, utilisez le lien ou le QR code de votre faire-part.";

  if (!subtle) { say("Votre navigateur est trop ancien pour ouvrir l'invitation. Essayez avec un navigateur récent."); return; }

  // 1) Key from the link. It stays in the address bar so the link can be copied and shared.
  var key = null;
  var m = location.hash.match(/^#(?:k=)?([A-Za-z0-9_-]{12,64})$/);
  if (m) key = m[1];

  // In-page links (#rsvp, #programme…) scroll without replacing the key in the address bar.
  document.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href^="#"]');
    if (!a || a.getAttribute("href").length < 2) return;
    var target = document.getElementById(a.getAttribute("href").slice(1));
    if (!target) return;
    ev.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  // 2) Otherwise, the key remembered from a previous visit on this device.
  var saved = null;
  try { saved = localStorage.getItem(STORE); } catch (e) {}
  if (!key && saved) {
    key = saved;
    history.replaceState(null, "", location.pathname + location.search + "#" + key); // so a copied link works
  }
  if (!key) { say(NO_LINK); return; }

  function get(url) {
    return fetch(url, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.arrayBuffer();
    });
  }
  var big = window.innerWidth * (window.devicePixelRatio || 1) > 1400;
  var content = get("content.enc");
  var photo = get(big ? "photo-2400.enc" : "photo-1280.enc");

  function open(aes, buf) {
    return subtle.decrypt({ name: "AES-GCM", iv: buf.slice(0, 12) }, aes, buf.slice(12));
  }

  root.classList.add("busy");
  var aes;
  content.then(function (buf) {
    return subtle.importKey("raw", new TextEncoder().encode(key), "PBKDF2", false, ["deriveKey"])
      .then(function (base) {
        return subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: buf.slice(0, 16), iterations: ITERATIONS },
          base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
      })
      .then(function (k) { aes = k; return open(aes, buf.slice(16)); });
  }).then(function (plain) {
    var payload = JSON.parse(new TextDecoder().decode(plain));
    try { localStorage.setItem(STORE, key); } catch (e) {}
    app.innerHTML = payload.html;   // authenticated (GCM) content from our own build
    if (payload.data.title) document.title = payload.data.title;
    if (window.Wedding) window.Wedding.init(payload.data);
    root.classList.add("unlocked");
    return photo.then(function (pbuf) { return open(aes, pbuf); }).then(function (img) {
      bgImg.src = URL.createObjectURL(new Blob([img], { type: "image/webp" }));
      return bgImg.decode ? bgImg.decode() : null;
    }).catch(function () {}).then(function () { root.classList.add("photo-ready"); });
  }).catch(function (err) {
    root.classList.remove("busy");
    if (/HTTP|fetch|network/i.test(String((err && err.message) || err))) {
      say("Impossible de charger l'invitation. Vérifiez votre connexion et réessayez.");
    } else {
      // Wrong or truncated key (or an outdated remembered one)
      try { localStorage.removeItem(STORE); } catch (e) {}
      say("Ce lien semble incomplet. " + NO_LINK);
    }
  });
})();
