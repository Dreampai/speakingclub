/* ===== Site settings — fill these in ===== */
var CONFIG = {
  whatsapp: "37127555541",    // international number, digits only. Empty = WhatsApp buttons are hidden.
  phone: "+371 27 555 541",   // shown as text
  address: "K. Barona iela 88"   // shown after "Riga, centre"
};

(function () {
  var doc = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* --- contacts from CONFIG --- */
  var waUrl = CONFIG.whatsapp ? "https://wa.me/" + CONFIG.whatsapp.replace(/\D/g, "") : "";
  var waEls = $$("[data-wa]");
  if (!waUrl && !doc.classList.contains("draft")) waEls.forEach(function (el) { el.style.display = "none"; });
  function waLink(msg) { return waUrl + "?text=" + encodeURIComponent(msg); }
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
    if (waUrl) waEls.forEach(function (el) { if (el.tagName === "A") el.href = waLink(t("wa.msg")); });
    if (current) pick(current);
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

  /* --- age picker: age -> group; days and times are read from the schedule table --- */
  var current = null;
  var cards = $("#group-cards"), ageRes = $("#age-res"), ageBtns = $$("#ages button");
  function pick(age) {
    current = age;
    var g = age ? (+age <= 12 ? "2" : "3") : null;
    ageBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.age === age); });
    cards.classList.toggle("filtering", !!g);
    $$(".g[data-g], .sched tr[data-g]").forEach(function (el) { el.classList.toggle("pick", el.dataset.g === g); });
    ageRes.hidden = !g;
    if (!g) return;
    $("#age-title").textContent = t("ap.res").replace("{a}", age).replace("{g}", g === "2" ? "Kids" : "Teens");
    var slots = $("#age-slots");
    slots.textContent = "";
    $$('.sched tr[data-g="' + g + '"]').forEach(function (r) {
      var name = r.dataset.name, days = r.children[1].textContent, time = r.children[2].textContent;
      var link = document.createElement("a");
      link.className = "slot";
      link.target = "_blank"; link.rel = "noopener";
      link.href = waUrl ? waLink(t("wa.slot").replace("{a}", age).replace("{g}", name).replace("{d}", days).replace("{t}", time))
        : "https://ig.me/m/speakingclub.lv";
      [["small", name], ["b", days], ["span", time], ["em", t(waUrl ? "slot.cta" : "cta.ig")]].forEach(function (p) {
        var n = document.createElement(p[0]); n.textContent = p[1]; link.appendChild(n);
      });
      slots.appendChild(link);
    });
  }
  ageBtns.forEach(function (b) {
    b.addEventListener("click", function () { pick(current === b.dataset.age ? null : b.dataset.age); });
  });

  /* --- typing bubble --- */
  var phrases = ["Let's speak English!", "How was your day?", "I can do it!", "Nice to meet you!", "What do you think?"];
  var typed = $("#typed"), pi = 0, ci = phrases[0].length, del = true;
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    (function tick() {
      var p = phrases[pi];
      if (del) { ci--; if (ci <= 0) { del = false; pi = (pi + 1) % phrases.length; } }
      else { ci++; if (ci >= phrases[pi].length) { del = true; typed.textContent = phrases[pi]; return setTimeout(tick, 2200); } }
      typed.textContent = phrases[pi].slice(0, ci) || "​";
      setTimeout(tick, del ? 35 : 70);
    })();
  }

  /* --- initial language: ?lang= > saved > browser > ru --- */
  var q = (location.search.match(/lang=(ru|lv|en)/) || [])[1];
  var saved = null; try { saved = localStorage.getItem("sc-lang"); } catch (e) {}
  var nav = (navigator.language || "").slice(0, 2);
  setLang(q || saved || (nav === "lv" || nav === "en" ? nav : "ru"));
})();
