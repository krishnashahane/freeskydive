// FreeSkydive site: menu, copy buttons, the live demo and scroll motion.
// No third-party code. Motion is transform/opacity; it is skipped when the
// reader asks for reduced motion, and the Pause animation button freezes
// every loop (WCAG 2.2.2).
(function () {
  "use strict";

  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var hasIO = "IntersectionObserver" in window;
  root.classList.add("js");
  if (!reduce) root.classList.add("anim");
  var onIdle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 200); };
  var paused = false;

  // ── menu ──────────────────────────────────────────────────────────────
  var btn = document.querySelector(".menu-btn");
  var nav = document.getElementById("nav");
  if (btn && nav) {
    var setOpen = function (open) {
      nav.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    };
    btn.addEventListener("click", function () { setOpen(btn.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", function (e) {
      // Escape closes the menu and puts focus back on its button.
      if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") { setOpen(false); btn.focus(); }
    });
  }

  // ── copy buttons ──────────────────────────────────────────────────────
  // One polite live region tells screen readers whether a copy worked.
  var status = document.createElement("p");
  status.className = "sr";
  status.setAttribute("role", "status");
  document.body.appendChild(status);
  document.querySelectorAll("button.copy[data-copy]").forEach(function (b) {
    var reset;
    b.addEventListener("click", function () {
      var src = document.getElementById(b.getAttribute("data-copy"));
      if (!src) return;
      var text = src.textContent.replace(/\s+#.*$/gm, "").trim();
      var box = b.closest(".code");
      var done = function (ok) {
        clearTimeout(reset);
        b.textContent = ok ? "Copied" : "Press ⌘C";
        b.classList.remove("ok");
        if (ok) { void b.offsetWidth; b.classList.add("ok"); if (box) box.classList.add("flash"); }
        status.textContent = ok ? "Copied to the clipboard" : "Copy failed: select the text and press Command C";
        reset = setTimeout(function () {
          b.textContent = "Copy";
          b.classList.remove("ok");
          if (box) box.classList.remove("flash");
        }, 1600);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      } else {
        done(false);
      }
    });
  });

  // ── FAQ: smooth open and close ────────────────────────────────────────
  document.querySelectorAll("details").forEach(function (d) {
    var summary = d.querySelector("summary");
    if (!summary || reduce || !d.animate) return;
    var anim = null;
    summary.addEventListener("click", function (e) {
      e.preventDefault();
      var start = d.getBoundingClientRect().height;
      var opening = anim ? !d.classList.contains("anim-open") : !d.open;
      if (anim) anim.cancel();
      d.classList.toggle("anim-open", opening);
      d.open = true;
      var end = opening ? d.getBoundingClientRect().height : summary.getBoundingClientRect().height + 1;
      d.style.overflow = "hidden";
      var a = d.animate({ height: [start + "px", end + "px"] }, { duration: 340, easing: "cubic-bezier(.2,.7,.2,1)" });
      anim = a;
      a.onfinish = function () { anim = null; d.open = opening; d.style.overflow = ""; };
    });
  });

  // ── the live demo ─────────────────────────────────────────────────────
  // It hears the request, scans the screen, opens Grace's mail, replies,
  // types, highlights Send, counts down, sends, and starts again.
  var demo = document.querySelector(".demo");
  var demoCtl = null;
  var setPaused;
  if (demo && !reduce) {
    var cursor = demo.querySelector(".cursor");
    var ring = demo.querySelector(".ring");
    var typed = demo.querySelector(".typed");
    var said = demo.querySelector(".said");
    var count = demo.querySelector(".count");
    var row = demo.querySelector(".mail-row");
    var replyBtn = demo.querySelector(".reply-btn");
    var sendBtn = demo.querySelector(".send-btn");
    var track = Array.prototype.slice.call(document.querySelectorAll(".track li"));
    var reply = typed.textContent;
    var words = said.textContent.split(" ");
    said.textContent = "";
    var wordEls = words.map(function (w, i) {
      var s = document.createElement("span");
      s.className = "w";
      s.textContent = w;
      said.appendChild(s);
      if (i < words.length - 1) said.appendChild(document.createTextNode(" "));
      return s;
    });
    var timers = [];
    var at = function (ms, fn) { timers.push(setTimeout(fn, ms)); };
    var stopAll = function () { timers.forEach(clearTimeout); timers = []; };
    // Layout offsets inside the demo: unaffected by the stage's 3D tilt.
    var spot = function (el, fx, fy) {
      var x = 0, y = 0, w = el.offsetWidth, h = el.offsetHeight;
      while (el && el !== demo) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
      return { x: x + w * fx, y: y + h * fy, w: w, h: h, l: x, t: y };
    };
    var moveTo = function (el, fx, fy) {
      var p = spot(el, fx, fy);
      cursor.style.transform = "translate3d(" + p.x.toFixed(1) + "px," + p.y.toFixed(1) + "px,0)";
    };
    var click = function () {
      demo.classList.remove("click");
      void demo.offsetWidth;
      demo.classList.add("click");
    };
    var step = function (n) {
      track.forEach(function (li, i) {
        li.classList.toggle("on", i === n);
        li.classList.toggle("done", i < n || n === 99);
      });
    };
    var tick = function (n) {
      count.textContent = String(n);
      if (count.animate) {
        count.animate([{ transform: "translateY(-50%) scale(1.3)", opacity: 0 }, { transform: "none", opacity: 1 }],
          { duration: 320, easing: "cubic-bezier(.34,1.56,.64,1)" });
      }
    };
    var play = function () {
      stopAll();
      demo.className = "demo run reset";
      wordEls.forEach(function (w) { w.classList.remove("on"); });
      typed.textContent = "";
      typed.classList.remove("typing");
      count.textContent = "3";
      step(-1);
      cursor.style.transform = "translate3d(" + (demo.offsetWidth * 0.86).toFixed(0) + "px," + (demo.offsetHeight * 0.7).toFixed(0) + "px,0)";
      void demo.offsetWidth;
      demo.classList.remove("reset");

      at(200, function () { demo.classList.add("s-hud", "listen"); step(0); });
      wordEls.forEach(function (w, i) { at(420 + i * 150, function () { w.classList.add("on"); }); });
      at(2000, function () { demo.classList.remove("listen"); demo.classList.add("scan-on"); step(1); });
      at(3000, function () { step(2); moveTo(row, 0.55, 0.55); });
      at(3850, function () { click(); demo.classList.add("s-open"); });
      at(4600, function () { moveTo(replyBtn, 0.5, 0.6); });
      at(5450, function () { click(); demo.classList.add("s-reply"); typed.classList.add("typing"); });
      for (var c = 1; c <= reply.length; c++) {
        (function (k) { at(5750 + k * 36, function () { typed.textContent = reply.slice(0, k); }); })(c);
      }
      var typedEnd = 5750 + reply.length * 36 + 150;
      at(typedEnd, function () {
        typed.classList.remove("typing");
        var r = spot(sendBtn, 0, 0);
        ring.style.width = (r.w + 14) + "px";
        ring.style.height = (r.h + 14) + "px";
        ring.style.transform = "translate3d(" + (r.l - 7) + "px," + (r.t - 7) + "px,0)";
        moveTo(sendBtn, 0.6, 0.65);
        demo.classList.add("s-ring");
      });
      at(typedEnd + 400, function () { step(3); demo.classList.add("s-confirm"); });
      at(typedEnd + 1400, function () { tick(2); });
      at(typedEnd + 2400, function () { tick(1); });
      at(typedEnd + 3300, function () { click(); demo.classList.remove("s-ring", "s-confirm"); demo.classList.add("s-sent"); step(99); });
      at(typedEnd + 7000, function () { if (!paused) play(); });
    };
    demoCtl = { play: play, stop: stopAll };
    // Start hidden at once, so the finished frame never flashes before the run.
    demo.className = "demo run reset";
    cursor.style.transform = "translate3d(" + (demo.offsetWidth * 0.86).toFixed(0) + "px," + (demo.offsetHeight * 0.7).toFixed(0) + "px,0)";
    var replay = document.querySelector(".replay");
    if (replay) {
      replay.hidden = false;
      replay.addEventListener("click", function () { if (paused) setPaused(false); else play(); });
    }
    // Run only while the demo is on screen.
    if (hasIO) {
      var running = false;
      new IntersectionObserver(function (en) {
        var vis = en[0].isIntersecting;
        if (vis && !running && !paused) { running = true; play(); }
        if (!vis && running) { running = false; stopAll(); }
      }, { threshold: 0.3 }).observe(demo);
    } else {
      play();
    }
  }

  // ── pause every loop (WCAG 2.2.2) ─────────────────────────────────────
  var motionBtn = document.querySelector(".motion");
  setPaused = function (on) {
    paused = on;
    root.classList.toggle("paused", on);
    if (motionBtn) {
      motionBtn.setAttribute("aria-pressed", on ? "true" : "false");
      motionBtn.textContent = on ? "Play animation" : "Pause animation";
    }
    if (demoCtl) { if (on) demoCtl.stop(); else demoCtl.play(); }
  };
  if (motionBtn && !reduce) {
    motionBtn.hidden = false;
    motionBtn.addEventListener("click", function () { setPaused(!paused); });
  }

  // ── providers marquee ─────────────────────────────────────────────────
  var mq = document.querySelector(".marquee");
  if (mq && !reduce) {
    var list = mq.querySelector("ul");
    Array.prototype.slice.call(list.children).forEach(function (li) {
      var c = li.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      list.appendChild(c);
    });
    mq.classList.add("loop");
  }

  // ── scroll: header, progress, parallax, stage tilt ────────────────────
  var header = document.querySelector(".top");
  var bar = null;
  if (header) {
    bar = document.createElement("div");
    bar.className = "progress";
    bar.setAttribute("aria-hidden", "true");
    header.querySelector(".bar").appendChild(bar);
  }
  var hero = document.querySelector(".hero");
  var stage = document.querySelector(".stage");
  var layers = reduce ? [] : [[".aurora", 0.32], [".stars.s1", 0.12], [".stars.s2", 0.06], [".horizon", 0.22]].map(function (l) {
    return [document.querySelector(l[0]), l[1]];
  }).filter(function (l) { return l[0]; });
  var ticking = false;
  var update = function () {
    ticking = false;
    var y = window.scrollY || window.pageYOffset;
    var vh = window.innerHeight;
    var max = document.documentElement.scrollHeight - vh;
    if (header) header.classList.toggle("scrolled", y > 8);
    if (bar) bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, y / max) : 0) + ")";
    if (y < vh * 1.6) {
      for (var i = 0; i < layers.length; i++) {
        layers[i][0].style.transform = y > 0 ? "translate3d(0," + (y * layers[i][1]).toFixed(1) + "px,0)" : "";
      }
      if (stage && !reduce) {
        // The desktop tips up toward you as it scrolls into view.
        var top = stage.parentNode.getBoundingClientRect().top;
        var t = Math.max(0, Math.min(1, (vh - top) / (vh * 0.75)));
        stage.style.transform = t >= 1 ? "" : "rotateX(" + (16 * (1 - t)).toFixed(2) + "deg) scale(" + (0.94 + 0.06 * t).toFixed(3) + ")";
      }
    }
  };
  var onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  update();

  // The nav pill slides to the link for the section in view.
  var pill = nav && nav.querySelector(".nav-pill");
  var current = null;
  var movePill = function () {
    if (!pill) return;
    if (!current) { pill.classList.remove("on"); return; }
    pill.style.width = current.offsetWidth + "px";
    pill.style.transform = "translateX(" + current.offsetLeft + "px)";
    pill.classList.add("on");
  };
  if (hasIO && nav) {
    var links = {};
    nav.querySelectorAll('a[href^="#"]:not(.btn)').forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var a = links[en.target.id];
        if (!a) return;
        if (en.isIntersecting) current = a;
        else if (current === a) current = null;
      });
      Object.keys(links).forEach(function (k) { links[k].classList.toggle("active", links[k] === current); });
      movePill();
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main section[id]").forEach(function (s) { spy.observe(s); });
    window.addEventListener("resize", movePill, { passive: true });
  }

  // Hero loops rest while the hero is off screen.
  if (hasIO && hero && !reduce) {
    new IntersectionObserver(function (en) { hero.classList.toggle("off", !en[0].isIntersecting); }).observe(hero);
  }

  // ── scroll reveals ────────────────────────────────────────────────────
  if (!reduce && hasIO) {
    // [selector, delay offset, step between siblings]: delays count within one list.
    var groups = [
      [".sec .kicker", 0, 0], [".sec h2", 1, 0], ["#safety .split > div > p", 2, 0], [".shield", 3, 0],
      [".steps > li", 0, 4], ["#modes .cards > li", 0, 1], ["#use-cases .cards > li", 0, 1],
      [".checks > li", 0, 1], [".table tbody tr", 0, 1], ["#faq details", 0, 1],
      [".dl-main", 0, 0], ["#install h3", 0, 0], ["#install .small", 0, 0], ["#install .code", 0, 0],
      ["#compare .fine", 0, 0], [".stats > div", 0, 1], [".phases > li", 0, 2], [".trace", 2, 0]
    ];
    var targets = [];
    groups.forEach(function (g) {
      var parents = [], counts = [];
      document.querySelectorAll(g[0]).forEach(function (el) {
        if (el.classList.contains("rv")) return;
        var k = parents.indexOf(el.parentElement);
        if (k < 0) { k = parents.push(el.parentElement) - 1; counts[k] = 0; }
        el.classList.add("rv");
        el.style.setProperty("--i", String(Math.min(g[1] + counts[k]++ * g[2], 14)));
        targets.push(el);
      });
    });
    var show = function (el) {
      el.classList.add("in");
      var line = el.closest(".steps, .phases");
      if (line) line.classList.add("drawn");
      if (el.classList.contains("type")) {
        var code = el.querySelector("code");
        if (code) code.style.setProperty("--n", String(code.textContent.length));
        el.classList.add("typing");
      }
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { show(en.target); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    targets.forEach(function (el) {
      // Anything already scrolled past (a reload mid-page) shows at once.
      if (el.getBoundingClientRect().bottom < 0) { el.style.setProperty("--i", "0"); show(el); }
      else io.observe(el);
    });
  }

  // ── pointer effects (mouse and trackpad only), set up when idle ───────
  if (finePointer && !reduce) {
    onIdle(function () {
      document.querySelectorAll(".cards > li").forEach(function (card) {
        var r = null;
        card.addEventListener("pointerenter", function () { r = card.getBoundingClientRect(); });
        card.addEventListener("pointermove", function (e) {
          if (!r) r = card.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          card.style.setProperty("--ry", ((x - 0.5) * 8).toFixed(2) + "deg");
          card.style.setProperty("--rx", ((0.5 - y) * 8).toFixed(2) + "deg");
          card.style.setProperty("--px", (x * 100).toFixed(1) + "%");
          card.style.setProperty("--py", (y * 100).toFixed(1) + "%");
        });
        card.addEventListener("pointerleave", function () {
          r = null;
          card.style.setProperty("--rx", "0deg");
          card.style.setProperty("--ry", "0deg");
        });
      });

      document.querySelectorAll(".btn-hero, .hero .btn-ghost").forEach(function (b) {
        b.classList.add("magnet");
        var r = null;
        b.addEventListener("pointerenter", function () { r = b.getBoundingClientRect(); b.classList.add("pull"); });
        b.addEventListener("pointermove", function (e) {
          if (!r) r = b.getBoundingClientRect();
          b.style.translate = ((e.clientX - (r.left + r.width / 2)) * 0.25).toFixed(1) + "px " +
            ((e.clientY - (r.top + r.height / 2)) * 0.35).toFixed(1) + "px";
        });
        b.addEventListener("pointerleave", function () { r = null; b.classList.remove("pull"); b.style.translate = ""; });
      });

      // A soft light follows the pointer across the night sky.
      var spotEl = hero && hero.querySelector(".spot");
      if (spotEl) {
        var raf = 0, px = 0, py = 0;
        hero.addEventListener("pointermove", function (e) {
          var r = hero.getBoundingClientRect();
          px = e.clientX - r.left; py = e.clientY - r.top;
          if (!raf) raf = requestAnimationFrame(function () {
            raf = 0;
            spotEl.style.transform = "translate3d(" + px.toFixed(0) + "px," + py.toFixed(0) + "px,0)";
          });
          hero.classList.add("lit");
        });
        hero.addEventListener("pointerleave", function () { hero.classList.remove("lit"); });
      }
    });
  }
})();
