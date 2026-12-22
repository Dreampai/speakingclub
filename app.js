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
    $("#hero-pick").href = l === "en" ? "#quiz" : "#groups";
    if (current) pick(l === "en" ? null : current);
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

  /* --- moving sash: repeat the words so one row is wider than any screen and the loop has no gap --- */
  $$(".strip .row").forEach(function (r) { r.innerHTML = new Array(9).join(r.innerHTML); });

  /* --- header shadow, scroll-spy, floating buttons --- */
  var links = $$("#menu a");
  var sections = links.map(function (a) { return $(a.getAttribute("href")); });
  var contacts = $("#contacts"), hero = $(".hero"), quizEl = $("#quiz");
  var floaters = [$("#float"), $("#mbar")];
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle("scrolled", y > 8);
    var active = -1;
    sections.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < 140) active = i; });
    links.forEach(function (a, i) { a.classList.toggle("active", i === active); });
    var c = contacts.getBoundingClientRect().top < window.innerHeight * 0.8;
    var h = hero.getBoundingClientRect().bottom > 80;
    var qr = quizEl.getBoundingClientRect();
    var q = qr.top < window.innerHeight * 0.7 && qr.bottom > window.innerHeight * 0.4;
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
    fillSlots($("#age-slots"), g, function (name, days, time) {
      return t("wa.slot").replace("{a}", age).replace("{g}", name).replace("{d}", days).replace("{t}", time);
    });
  }
  /* one booking card per group; days and times come from the schedule table */
  function fillSlots(box, g, message) {
    box.textContent = "";
    $$('.sched tr[data-g="' + g + '"]').forEach(function (r) {
      var name = r.dataset.name, days = r.children[1].textContent, time = r.children[2].textContent;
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
  (function () {
    var Q = D.en.quiz, body = $("#quiz-body"), bar = $("#quiz-bar"), back = $("#quiz-back"), card = $("#quiz-card");
    var steps = ["age", "name", "char", "charHope", "speak", "speakHope", "likes", "likesHope", "worry", "promise", "result"];
    var at = 0, A = { likes: [] };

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
      if (text != null) n.textContent = fill(text);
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
    function choice(key) {
      title(Q[key].q);
      var box = add("div", "quiz-opts" + (Q[key].o.length > 3 ? " two" : ""));
      Q[key].o.forEach(function (o) {
        option(o, box, function () { A[key] = o; go(at + 1); }).setAttribute("aria-pressed", A[key] === o);
      });
    }
    function quote(r) {
      var f = add("figure", "quiz-quote");
      add("blockquote", "", r.q, f);
      add("figcaption", "", r.w, f);
    }
    function hope(text, review) {
      add("div", "quiz-spark", "✦").setAttribute("aria-hidden", "true");
      title(text);
      if (review) quote(review);
      nextBtn(Q.next);
    }
    function message(groupLine) {
      var M = Q.msg, L = [M.hi, groupLine, M.char + A.char.m, M.speak + A.speak.m,
        M.likes + A.likes.map(function (o) { return o.t.toLowerCase(); }).join(", ")];
      if (A.worry.m) L.push(M.worry + A.worry.m);
      return L.map(fill).join("\n");
    }

    var screens = {
      age: function () {
        title(Q.age);
        var box = add("div", "ages");
        for (var y = 9; y <= 17; y++) (function (y) {
          var b = add("button", "", String(y), box);
          b.type = "button";
          b.setAttribute("aria-pressed", A.age === y);
          b.addEventListener("click", function () { A.age = y; go(at + 1); });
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
      charHope: function () { hope(A.char.h, A.char.r && Q.review); },
      speak: function () { choice("speak"); },
      speakHope: function () { hope(A.speak.h); },
      likes: function () {
        title(Q.likes.q);
        add("p", "quiz-sub", Q.likes.s);
        var box = add("div", "quiz-opts two"), b;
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
      likesHope: function () { hope(Q.fun.h, Q.fun); },
      worry: function () { choice("worry"); },
      promise: function () {
        add("p", "quiz-reply", A.worry.h);
        title(Q.promise.h);
        Q.promise.p.forEach(function (p) { add("p", "quiz-p", p); });
        nextBtn(Q.promise.cta);
      },
      result: function () {
        var g = group(), R = Q.result;
        title(R.h);
        add("p", "quiz-sub", R.ages[g] + " · " + R.s);
        fillSlots(add("div", "slots"), g === "Kids" ? "2" : "3", function (name, days, time) {
          return message(Q.msg.group + name + " (" + days + ", " + time + ")");
        });
        add("p", "quiz-free", "🎁 " + R.f);
        var foot = add("div", "quiz-foot");
        if (waUrl) {
          var o = add("a", "", R.other, foot);
          o.href = waLink(message(Q.msg.none)); o.target = "_blank"; o.rel = "noopener";
        }
        var again = add("button", "", Q.again, foot);
        again.type = "button";
        again.addEventListener("click", function () { A = { likes: [] }; go(0); });
      }
    };

    function go(n, first) {
      at = n;
      var s = steps[at];
      body.textContent = "";
      body.className = "quiz-body" + (/Hope$|promise/.test(s) ? " hope" : "");
      card.classList.toggle("is-hope", /Hope$|promise/.test(s));
      screens[s]();
      back.hidden = !at;
      bar.style.width = Math.max(4, at / (steps.length - 1) * 100) + "%";
      if (first) return;
      var f = $("input", body) || $(".quiz-q", body);
      f.focus({ preventScroll: true });
      var r = card.getBoundingClientRect();
      if (r.top < 70 || (r.bottom > window.innerHeight && r.top > 100)) card.scrollIntoView({ block: "start" });
    }
    back.addEventListener("click", function () { go(at - 1); });
    go(0, true);
  })();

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
