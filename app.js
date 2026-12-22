/* ===== Site settings — fill these in ===== */
var CONFIG = {
  whatsapp: "37127555541",    // international number, digits only. Empty = WhatsApp buttons are hidden.
  phone: "+371 27 555 541",   // shown as text
  address: "K. Barona iela 88",  // shown after "Riga, centre"
  /* groups offered at the end of the quiz. days: "d.mw" = Mon, Wed; "d.tt" = Tue, Thu (texts in i18n.js) */
  groups: [
    { type: "Kids",  name: "Kids 1",  days: "d.mw", time: "17:15–18:15" },
    { type: "Kids",  name: "Kids 2",  days: "d.tt", time: "17:15–18:15" },
    { type: "Teens", name: "Teens 1", days: "d.mw", time: "18:30–19:30" },
    { type: "Teens", name: "Teens 2", days: "d.tt", time: "18:30–19:30" }
  ]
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

  /* --- language (remembered from page to page) --- */
  var onHome = !!$("#quiz");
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
    document.title = doc.dataset.title ? t(doc.dataset.title) + " — Speaking Club" : t("title");
    $$("#lang button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.l === l); });
    try { localStorage.setItem("sc-lang", l); } catch (e) {}
    if (waUrl) waEls.forEach(function (el) { if (el.tagName === "A") el.href = waLink(t(el.dataset.msg || "wa.msg")); });
    /* English goes to the quiz, RU / LV to the age picker until the quiz is translated */
    var home = onHome ? "" : "./", en = l === "en";
    $$("[data-go]").forEach(function (el) { el.href = home + (en ? "#quiz" : "#groups"); });
    if (current) pick(l === "en" ? null : current);
  }
  $$("#lang button").forEach(function (b) { b.addEventListener("click", function () {
    setLang(b.dataset.l);
    if (/[?&]lang=/.test(location.search)) history.replaceState(null, "", location.search.replace(/lang=\w+/, "lang=" + b.dataset.l) + location.hash);
  }); });

  /* --- mobile menu --- */
  var header = $("header"), burger = $("#burger");
  function closeMenu() { header.classList.remove("nav-open"); burger.setAttribute("aria-expanded", "false"); }
  burger.addEventListener("click", function () {
    var open = header.classList.toggle("nav-open");
    burger.setAttribute("aria-expanded", open);
  });
  $$("#menu a").forEach(function (a) { a.addEventListener("click", closeMenu); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });

  /* --- moving sash: repeat the words so one row is wider than any screen and the loop has no gap --- */
  $$(".strip .row").forEach(function (r) { r.innerHTML = new Array(9).join(r.innerHTML); });

  /* --- header shadow, floating buttons --- */
  var contacts = $("#contacts") || $("#go"), hero = $(".hero, .p-hero"), quizEl = $("#quiz");
  var floaters = [$("#float"), $("#mbar")];
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle("scrolled", y > 8);
    var c = contacts.getBoundingClientRect().top < window.innerHeight * 0.8;
    var h = hero.getBoundingClientRect().bottom > 80;
    var qr = quizEl && quizEl.getBoundingClientRect();
    var q = qr && qr.top < window.innerHeight * 0.7 && qr.bottom > window.innerHeight * 0.4;
    floaters.forEach(function (f) { f.classList.toggle("hide", c || h || q); });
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

  /* --- age picker: age -> group; days and times are in CONFIG.groups --- */
  var current = null;
  var cards = $("#group-cards"), ageRes = $("#age-res"), ageBtns = $$("#ages button");
  function pick(age) {
    current = age;
    var g = age ? (+age <= 12 ? "2" : "3") : null;
    ageBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.age === age); });
    cards.classList.toggle("filtering", !!g);
    $$(".g[data-g]").forEach(function (el) { el.classList.toggle("pick", el.dataset.g === g); });
    ageRes.hidden = !g;
    if (!g) return;
    $("#age-title").textContent = t("ap.res").replace("{a}", age).replace("{g}", g === "2" ? "Kids" : "Teens");
    fillSlots($("#age-slots"), g === "2" ? "Kids" : "Teens", function (name, days, time) {
      return t("wa.slot").replace("{a}", age).replace("{g}", name).replace("{d}", days).replace("{t}", time);
    });
  }
  /* one booking card per group; days and times come from CONFIG.groups */
  function fillSlots(box, type, message) {
    box.textContent = "";
    CONFIG.groups.filter(function (r) { return r.type === type; }).forEach(function (r) {
      var name = r.name, days = t(r.days), time = r.time;
      var link = document.createElement("a");
      link.className = "slot";
      link.target = "_blank"; link.rel = "noopener";
      link.href = waUrl ? waLink(message(name, days, time)) : "https://ig.me/m/speakingclub.lv";
      [["small", name], ["b", days], ["span", time], ["em", t(waUrl ? "slot.cta" : "cta.ig")]].forEach(function (p) {
        var n = document.createElement(p[0]); n.textContent = p[1]; link.appendChild(n);
      });
      box.appendChild(link);
    });
  }
  ageBtns.forEach(function (b) {
    b.addEventListener("click", function () { pick(current === b.dataset.age ? null : b.dataset.age); });
  });

  /* --- quiz: answers stay in this page until the parent sends the WhatsApp message --- */
  if (onHome) (function () {
    var Q = D.en.quiz, body = $("#quiz-body"), bar = $("#quiz-bar"), card = $("#quiz-card");
    var steps = ["age", "name", "char", "charHope", "speak", "speakHope", "likes", "likesHope", "worry", "worryHope", "promise", "result"];
    var at = 0, A = { likes: [] }, timer = null, busy = false;
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function fill(s) {
      return s.replace(/\{(\w)\}/g, function (m, k) {
        return k === "n" ? A.name : k === "a" ? A.age : k === "g" ? group() : m;
      });
    }
    function group() { return +A.age <= 12 ? "Kids" : "Teens"; }
    /* text always goes in as plain text, so a typed name can never become HTML */
    function add(tag, cls, text, parent) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) text.split("*").forEach(function (part, i) {   /* *part* = highlighted */
        if (!part) return;
        if (i % 2) { var m = document.createElement("mark"); m.textContent = fill(part); n.appendChild(m); }
        else n.appendChild(document.createTextNode(fill(part)));
      });
      (parent || body).appendChild(n);
      return n;
    }
    function title(text) { var n = add("h3", "quiz-q", text); n.tabIndex = -1; return n; }
    function nextBtn(label, parent) {
      var b = add("button", "btn btn-main quiz-next", label, parent);
      b.type = "button";
      b.addEventListener("click", function () { go(at + 1); });
      return b;
    }
    function option(o, box, onTap) {
      var b = add("button", "quiz-opt", null, box);
      b.type = "button";
      add("span", "", o.e, b).setAttribute("aria-hidden", "true");
      add("b", "", o.t, b);
      b.addEventListener("click", function () { onTap(b); });
      return b;
    }
    /* show the tapped answer for a moment, then move on */
    function chosen(b) {
      if (busy) return;
      busy = true;
      b.setAttribute("aria-pressed", "true");
      setTimeout(function () { go(at + 1); }, calm ? 0 : 260);
    }
    function choice(key) {
      title(Q[key].q);
      var box = add("div", "quiz-opts n" + Q[key].o.length);
      Q[key].o.forEach(function (o) {
        option(o, box, function (b) { if (!busy) A[key] = o; chosen(b); });
      });
    }
    /* strong short promise: moves on by itself, a tap skips ahead */
    function hope(o, look, review) {
      card.dataset.look = look;
      add("div", "quiz-burst", o.i).setAttribute("aria-hidden", "true");
      title(o.h);
      if (review) {
        var f = add("figure", "quiz-quote");
        add("blockquote", "", review.q, f);
        add("figcaption", "", review.w, f);
      }
      if (calm) { nextBtn(Q.next); return; }
      var ms = review ? 6000 : 4400;
      var line = add("div", "quiz-timer");
      add("i", "", null, line).style.animationDuration = ms + "ms";
      timer = setTimeout(function () { go(at + 1); }, ms);
    }
    card.addEventListener("click", function () { if (timer) go(at + 1); }, true);
    function message(groupLine) {
      var M = Q.msg, L = [M.hi, groupLine, M.char + A.char.m, M.speak + A.speak.m,
        M.likes + A.likes.map(function (o) { return o.t.toLowerCase(); }).join(", ")];
      if (A.worry.m) L.push(M.worry + A.worry.m);
      return L.map(fill).join("\n");
    }

    var screens = {
      age: function () {
        title(Q.age);
        var box = add("div", "quiz-ages");
        for (var y = 9; y <= 17; y++) (function (y) {
          var b = add("button", "", String(y), box);
          b.type = "button";
          b.addEventListener("click", function () { if (!busy) A.age = y; chosen(b); });
        })(y);
      },
      name: function () {
        title(Q.name).id = "quiz-name-l";
        var f = add("form", "quiz-form"), i = add("input", "", null, f);
        i.type = "text"; i.maxLength = 30; i.autocomplete = "off"; i.placeholder = Q.namePh; i.value = A.name || "";
        i.setAttribute("aria-labelledby", "quiz-name-l");
        var b = add("button", "btn btn-main quiz-next", Q.next, f);
        function clean() { return i.value.replace(/\s+/g, " ").trim(); }
        function check() { b.disabled = !clean(); }
        i.addEventListener("input", check); check();
        f.addEventListener("submit", function (e) {
          e.preventDefault();
          var v = clean();
          if (!v) return;
          A.name = v.charAt(0).toUpperCase() + v.slice(1);
          go(at + 1);
        });
      },
      char: function () { choice("char"); },
      charHope: function () { hope(A.char, "sun", A.char.r && Q.review); },
      speak: function () { choice("speak"); },
      speakHope: function () { hope(A.speak, "lilac"); },
      likes: function () {
        title(Q.likes.q);
        var box = add("div", "quiz-opts many"), b;
        Q.likes.o.forEach(function (o) {
          option(o, box, function (el) {
            var i = A.likes.indexOf(o);
            if (i > -1) A.likes.splice(i, 1); else A.likes.push(o);
            el.setAttribute("aria-pressed", i < 0);
            b.disabled = !A.likes.length;
          }).setAttribute("aria-pressed", A.likes.indexOf(o) > -1);
        });
        b = nextBtn(Q.next);
        b.disabled = !A.likes.length;
      },
      likesHope: function () { hope(Q.fun, "sun", Q.fun); },
      worry: function () { choice("worry"); },
      worryHope: function () { hope(A.worry, "lilac"); },
      promise: function () {
        var P = Q.promise;
        title(P.h);
        add("p", "quiz-p", P.p);
        var f = add("div", "quiz-gift");
        add("strong", "", P.free, f);
        add("p", "", P.why, f);
        var ul = add("ul", "", null, f);
        P.list.forEach(function (x) { add("li", "", x, ul); });
        nextBtn(P.cta);
      },
      result: function () {
        var g = group(), R = Q.result;
        title(R.h);
        add("p", "quiz-sub", R.ages[g] + " · " + R.s);
        fillSlots(add("div", "slots"), g, function (name, days, time) {
          return message(Q.msg.group + name + " (" + days + ", " + time + ")");
        });
        add("p", "quiz-free", "✓ " + R.f);
        if (waUrl) {
          var o = add("a", "quiz-other", R.other);
          o.href = waLink(message(Q.msg.none)); o.target = "_blank"; o.rel = "noopener";
        }
      }
    };

    function go(n, first) {
      clearTimeout(timer); timer = null; busy = false;
      at = n;
      var s = steps[at];
      body.textContent = "";
      body.className = "quiz-body s-" + s + (/Hope$/.test(s) ? " hope" : "");
      card.dataset.look = "";
      card.classList.toggle("long", (A.name || "").length > 9);   /* long names: smaller text, same box */
      void body.offsetWidth;
      screens[s]();
      bar.style.width = Math.max(4, at / (steps.length - 1) * 100) + "%";
      if (first) return;
      var f = $("input", body) || $(".quiz-q", body);
      f.focus({ preventScroll: true });
      var r = card.getBoundingClientRect();
      if (r.top < 70 || (r.bottom > window.innerHeight && r.top > 100)) card.scrollIntoView({ block: "start" });
    }
    go(0, true);
  })();

  /* --- lesson clips: load and play only while on screen; with reduced motion they get normal controls --- */
  var clips = $$("[data-clip]");
  if (clips.length) {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      clips.forEach(function (v) { v.controls = true; });
    } else {
      var vo = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var v = e.target;
          if (!e.isIntersecting) { v.pause(); return; }
          var p = v.play();
          /* a phone in low power mode refuses to autoplay: offer a play button instead */
          if (p) p.catch(function (err) { if (err.name === "NotAllowedError") v.controls = true; });
        });
      }, { threshold: 0.3 });
      clips.forEach(function (v) { v.muted = true; vo.observe(v); });
    }
  }

  /* --- typing bubble --- */
  var phrases = ["Let's speak English!", "How was your day?", "I can do it!", "Nice to meet you!", "What do you think?"];
  var typed = $("#typed"), pi = 0, ci = phrases[0].length, del = true;
  if (typed && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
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

  /* --- links inside the page scroll without changing the address, so a reload starts from the top --- */
  function clean() { if (location.hash) history.replaceState(null, "", location.pathname + location.search); }
  document.addEventListener("click", function (e) {
    var link = e.target.closest && e.target.closest("a");
    if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (onHome && (link.classList.contains("logo") || link.hasAttribute("data-home"))) { e.preventDefault(); window.scrollTo(0, 0); return; }
    var h = link.getAttribute("href") || "";
    if (onHome) h = h.replace(/^\.\//, "");
    var el = /^#[\w-]+$/.test(h) && $(h);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ block: "start" });
    if (link.classList.contains("skip")) { el.tabIndex = -1; el.focus({ preventScroll: true }); }
  });
  var entry = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  var reloaded = !!entry && entry.type === "reload";
  var target = !reloaded && /^#[\w-]+$/.test(location.hash) && $(location.hash);
  if (reloaded) { history.scrollRestoration = "manual"; clean(); }
  /* arriving from another page at #quiz or #groups: the block is hidden until the language is set, so scroll here */
  window.addEventListener("load", function () {
    setTimeout(function () {
      if (target) { target.scrollIntoView({ behavior: "instant", block: "start" }); clean(); }
      if (reloaded) { window.scrollTo({ top: 0, behavior: "instant" }); history.scrollRestoration = "auto"; }
    }, 0);
  });
})();
