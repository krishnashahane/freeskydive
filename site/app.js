// FreeSkydive site: menu, copy buttons, the hero demo and scroll motion.
// No third-party code. Motion is transform/opacity only and is skipped
// entirely when the reader asks for reduced motion.
(function () {
  "use strict";

  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  root.classList.add("js");
  if (!reduce) root.classList.add("anim");

  var onIdle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 200); };

  // ── menu ──────────────────────────────────────────────────────────────
  var btn = document.querySelector(".menu-btn");
  var nav = document.getElementById("nav");
  if (btn && nav) {
    var setOpen = function (open) {
      nav.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    };
    btn.addEventListener("click", function () {
      setOpen(btn.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      // Escape closes the menu and puts focus back on its button.
      if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        btn.focus();
      }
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
        if (ok) {
          void b.offsetWidth; // restart the pop when copied twice in a row
          b.classList.add("ok");
          if (box) box.classList.add("flash");
        }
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
      var a = d.animate({ height: [start + "px", end + "px"] }, { duration: 320, easing: "cubic-bezier(.2,.7,.2,1)" });
      anim = a;
      a.onfinish = function () {
        anim = null;
        d.open = opening;
        d.style.overflow = "";
      };
    });
  });

  // ── hero demo: listen, glide, click, count down, send ─────────────────
  var demo = document.querySelector(".demo");
  var count = demo && demo.querySelector(".count");
  var replay = demo && demo.querySelector(".replay");
  if (demo && count && !reduce) {
    var timers = [];
    var later = function (ms, fn) { timers.push(setTimeout(fn, ms)); };
    var tick = function (n) {
      count.textContent = String(n);
      if (count.animate) {
        count.animate(
          [{ transform: "translateY(-45%)", opacity: 0 }, { transform: "none", opacity: 1 }],
          { duration: 260, easing: "cubic-bezier(.2,.7,.2,1)" }
        );
      }
    };
    // The whole run is under five seconds, so no motion outlasts WCAG 2.2.2.
    var play = function () {
      timers.forEach(clearTimeout);
      timers = [];
      demo.className = "demo stage reset";
      count.textContent = "3";
      void demo.offsetWidth;
      demo.classList.remove("reset");
      later(120, function () { demo.classList.add("shown", "listen"); });
      later(1250, function () { demo.classList.remove("listen"); demo.classList.add("moved"); });
      later(2150, function () { demo.classList.add("clicked"); });
      later(2400, function () { demo.classList.add("counting"); });
      later(3200, function () { tick(2); });
      later(4000, function () { tick(1); });
      later(4700, function () { demo.classList.add("sent"); });
    };
    // Hide the finished frame at once, so it never flashes before the run.
    demo.classList.add("stage", "reset");
    if (replay) {
      replay.hidden = false;
      replay.addEventListener("click", play);
    }
    if ("IntersectionObserver" in window) {
      var seen = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { seen.disconnect(); play(); }
      }, { threshold: 0.35 });
      seen.observe(demo);
    } else {
      play();
    }
  }

  // ── scroll: header state, progress bar, active nav link, parallax ─────
  var header = document.querySelector(".top");
  var bar = null;
  if (header) {
    bar = document.createElement("div");
    bar.className = "progress";
    bar.setAttribute("aria-hidden", "true");
    header.appendChild(bar);
  }
  var hero = document.querySelector(".hero");
  var blobs = reduce ? [] : Array.prototype.slice.call(document.querySelectorAll(".hero-bg span"));
  var speeds = [0.28, 0.16, 0.38];
  var heroH = hero ? hero.offsetHeight : 0;
  var ticking = false;
  var update = function () {
    ticking = false;
    var y = window.scrollY || window.pageYOffset;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (header) header.classList.toggle("scrolled", y > 8);
    if (bar) bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, y / max) : 0) + ")";
    if (y < heroH + 200) {
      for (var i = 0; i < blobs.length; i++) {
        // At the top the layers stay unpromoted, which keeps first paint cheap.
        blobs[i].style.transform = y > 0 ? "translate3d(0," + (y * speeds[i]).toFixed(1) + "px,0)" : "";
      }
    }
  };
  var onScroll = function () {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () { heroH = hero ? hero.offsetHeight : 0; onScroll(); }, { passive: true });
  update();

  if ("IntersectionObserver" in window && nav) {
    var links = {};
    nav.querySelectorAll('a[href^="#"]').forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var a = links[en.target.id];
        if (!a) return;
        if (en.isIntersecting) {
          Object.keys(links).forEach(function (k) { links[k].classList.remove("active"); });
          a.classList.add("active");
        } else {
          a.classList.remove("active");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main section[id]").forEach(function (s) { spy.observe(s); });
  }

  // ── scroll reveals ────────────────────────────────────────────────────
  if (!reduce && "IntersectionObserver" in window) {
    // [selector, delay offset, step between siblings]: delays count within
    // one list, so a late section never waits on an earlier one.
    var groups = [
      [".sec .kicker", 0, 0], [".sec h2", 1, 0], ["#safety .split > div > p", 2, 0],
      [".steps > li", 0, 4], ["#modes .cards > li", 0, 1], ["#use-cases .cards > li", 0, 1],
      [".checks > li", 0, 1], [".table tbody tr", 0, 1], ["#faq details", 0, 1],
      [".dl-main", 0, 0], ["#install h3", 0, 0], ["#install .small", 0, 0], ["#install .code", 0, 0], ["#compare .fine", 0, 0]
    ];
    var targets = [];
    groups.forEach(function (g) {
      var seenIn = [];
      var counts = [];
      document.querySelectorAll(g[0]).forEach(function (el) {
        if (el.classList.contains("rv")) return;
        var k = seenIn.indexOf(el.parentElement);
        if (k < 0) { k = seenIn.push(el.parentElement) - 1; counts[k] = 0; }
        var i = g[1] + counts[k]++ * g[2];
        el.classList.add("rv");
        el.style.setProperty("--i", String(Math.min(i, 14)));
        targets.push(el);
      });
    });
    var show = function (el) {
      el.classList.add("in");
      var steps = el.closest(".steps");
      if (steps) steps.classList.add("drawn");
      if (el.classList.contains("type")) {
        var code = el.querySelector("code");
        if (code) code.style.setProperty("--n", String(code.textContent.length));
        el.classList.add("typing");
      }
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { show(en.target); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    targets.forEach(function (el) {
      // Anything already scrolled past (a reload mid-page) shows at once.
      if (el.getBoundingClientRect().bottom < 0) { el.style.setProperty("--i", "0"); show(el); }
      else io.observe(el);
    });
  }

  // ── pointer effects, set up when the page is idle (mouse and trackpad only) ─
  if (finePointer && !reduce) {
    onIdle(function () {
      document.querySelectorAll(".cards > li").forEach(function (card) {
        var r = null;
        card.addEventListener("pointerenter", function () { r = card.getBoundingClientRect(); });
        card.addEventListener("pointermove", function (e) {
          if (!r) r = card.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width;
          var y = (e.clientY - r.top) / r.height;
          card.style.setProperty("--ry", ((x - 0.5) * 7).toFixed(2) + "deg");
          card.style.setProperty("--rx", ((0.5 - y) * 7).toFixed(2) + "deg");
          card.style.setProperty("--px", (x * 100).toFixed(1) + "%");
          card.style.setProperty("--py", (y * 100).toFixed(1) + "%");
        });
        card.addEventListener("pointerleave", function () {
          r = null;
          card.style.setProperty("--rx", "0deg");
          card.style.setProperty("--ry", "0deg");
        });
      });

      document.querySelectorAll(".hero .cta-row .btn:not(.btn-ghost)").forEach(function (b) {
        b.classList.add("magnet");
        var r = null;
        b.addEventListener("pointerenter", function () { r = b.getBoundingClientRect(); b.classList.add("pull"); });
        b.addEventListener("pointermove", function (e) {
          if (!r) r = b.getBoundingClientRect();
          var dx = (e.clientX - (r.left + r.width / 2)) * 0.22;
          var dy = (e.clientY - (r.top + r.height / 2)) * 0.32;
          b.style.translate = dx.toFixed(1) + "px " + dy.toFixed(1) + "px";
        });
        b.addEventListener("pointerleave", function () {
          r = null;
          b.classList.remove("pull");
          b.style.translate = "";
        });
      });
    });
  }
})();
