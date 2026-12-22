/* ===== Site settings — fill these in ===== */
var CONFIG = {
  whatsapp: "",   // international number, digits only, e.g. "37120000000". Empty = WhatsApp buttons are hidden.
  phone: "",      // shown as text, e.g. "+371 20 000 000"
  address: "K. Barona iela 88"   // shown after "Riga, centre"
};

(function () {
  var doc = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* --- contacts from CONFIG --- */
  var waUrl = CONFIG.whatsapp ? "https://wa.me/" + CONFIG.whatsapp.replace(/\D/g, "") : "";
  $$("[data-wa]").forEach(function (el) {
    if (!waUrl) { if (!doc.classList.contains("draft")) el.style.display = "none"; return; }
    if (el.tagName === "A") el.href = waUrl;
  });
  $$('[data-cfg="phone"]').forEach(function (el) { el.textContent = CONFIG.phone || ""; });
  $$('[data-cfg="address"]').forEach(function (el) { el.textContent = CONFIG.address ? " · " + CONFIG.address : ""; });
  $("#year").textContent = new Date().getFullYear();

  /* --- language --- */
  var D = window.I18N || {};
  var nodes = $$("[data-i]");
  D.ru = D.ru || {};
  nodes.forEach(function (el) { var k = el.getAttribute("data-i"); if (!(k in D.ru)) D.ru[k] = el.innerHTML; });
  var lang = "ru";
  function t(k) { return (D[lang] && D[lang][k] != null) ? D[lang][k] : D.ru[k]; }
  function setLang(l) {
    if (!D[l]) l = "ru";
    lang = l;
    nodes.forEach(function (el) { var v = t(el.getAttribute("data-i")); if (v != null) el.innerHTML = v; });
    doc.lang = l;
    document.title = t("title");
    $$("#lang button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.l === l); });
    try { localStorage.setItem("sc-lang", l); } catch (e) {}
    if (current) pick(current, true);
  }
  $$("#lang button").forEach(function (b) { b.addEventListener("click", function () { setLang(b.dataset.l); }); });

  /* --- mobile menu --- */
  var header = $("header"), burger = $("#burger");
  function closeMenu() { header.classList.remove("nav-open"); burger.setAttribute("aria-expanded", "false"); }
  burger.addEventListener("click", function () {
    var open = header.classList.toggle("nav-open");
    burger.setAttribute("aria-expanded", open);
  });
  $$("#menu a").forEach(function (a) { a.addEventListener("click", closeMenu); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });

  /* --- header shadow, scroll-spy, floating buttons --- */
  var links = $$("#menu a");
  var sections = links.map(function (a) { return $(a.getAttribute("href")); });
  var contacts = $("#contacts"), hero = $(".hero");
  var floaters = [$("#float"), $("#mbar")];
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle("scrolled", y > 8);
    var active = -1;
    sections.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < 140) active = i; });
    links.forEach(function (a, i) { a.classList.toggle("active", i === active); });
    var c = contacts.getBoundingClientRect().top < window.innerHeight * 0.8;
    var h = hero.getBoundingClientRect().bottom > 80;
    floaters.forEach(function (f) { f.classList.toggle("hide", c || h); });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* --- reveal on scroll + counters --- */
  function countUp(el) {
    var end = +el.dataset.count, start = null;
    if (!end || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / 900, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        $$("[data-count]", e.target).forEach(countUp);
        io.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  /* --- schedule: mark today --- */
  var today = new Date().getDay();
  $$(".sched tr[data-days]").forEach(function (tr) {
    if (tr.dataset.days.split(",").indexOf(String(today)) > -1) tr.classList.add("today");
  });

  /* --- age finder --- */
  var current = null;
  var cards = $("#group-cards");
  function pick(g, silent) {
    current = g;
    $$(".finder button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.g === g); });
    cards.classList.add("filtering");
    $$("[data-g]", $("#groups")).concat($$(".sched tr[data-g]")).forEach(function (el) {
      if (el.tagName !== "BUTTON") el.classList.toggle("pick", el.dataset.g === g);
    });
    var rows = $$('.sched tr[data-g="' + g + '"]');
    var days = rows.map(function (r) { return r.children[1].textContent; }).join(" / ");
    var res = t("res").replace("{g}", t("resg")[g - 1])
      .replace("{d}", days).replace("{t}", rows[0].children[2].textContent);
    $("#finder-res").innerHTML = res + ' &nbsp;<a href="#contacts" style="text-decoration:underline">' + t("cta.signup") + " →</a>";
    if (!silent && window.innerWidth < 640) {
      var target = $('.g[data-g="' + g + '"]');
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }
  $$(".finder button").forEach(function (b) {
    b.addEventListener("click", function () {
      if (current === b.dataset.g) {
        current = null; cards.classList.remove("filtering");
        $$(".pick").forEach(function (el) { el.classList.remove("pick"); });
        b.setAttribute("aria-pressed", "false"); $("#finder-res").textContent = "";
        return;
      }
      pick(b.dataset.g);
    });
  });

  /* --- parrot's speech bubble: types idle phrases; mascot.js uses SCBubble.say() for spoken words --- */
  var phrases = ["Let's speak English!", "How was your day?", "I can do it!", "Nice to meet you!", "What do you think?"];
  var typed = $("#typed"), pi = 0, timer = null;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var bubble = window.SCBubble = { typing: false, say: function (text) { type(text, 4500); } };
  function type(text, hold) {
    clearTimeout(timer);
    var n = calm ? text.length : 0;
    (function step() {
      typed.textContent = text.slice(0, n) || "\u200b";
      bubble.typing = n < text.length;
      if (n++ < text.length) { timer = setTimeout(step, 60); return; }
      if (!calm) timer = setTimeout(function () { pi = (pi + 1) % phrases.length; type(phrases[pi], 4500); }, hold);
    })();
  }
  if (!calm) timer = setTimeout(function () { pi = 1; type(phrases[1], 4500); }, 5000);

  /* --- initial language: ?lang= > saved > browser > ru --- */
  var q = (location.search.match(/lang=(ru|lv|en)/) || [])[1];
  var saved = null; try { saved = localStorage.getItem("sc-lang"); } catch (e) {}
  var nav = (navigator.language || "").slice(0, 2);
  setLang(q || saved || (nav === "lv" || nav === "en" ? nav : "ru"));
})();
