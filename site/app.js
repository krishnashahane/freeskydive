// FreeSkydive site: mobile menu, copy buttons, demo countdown. No third-party code.
(function () {
  "use strict";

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

  // One polite live region tells screen readers whether a copy worked.
  var status = document.createElement("p");
  status.className = "sr";
  status.setAttribute("role", "status");
  document.body.appendChild(status);

  document.querySelectorAll("button.copy[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var src = document.getElementById(b.getAttribute("data-copy"));
      if (!src) return;
      var text = src.textContent.replace(/\s+#.*$/gm, "").trim();
      var done = function (ok) {
        b.textContent = ok ? "Copied" : "Press ⌘C";
        status.textContent = ok ? "Copied to the clipboard" : "Copy failed: select the text and press Command C";
        setTimeout(function () { b.textContent = "Copy"; }, 1600);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      } else {
        done(false);
      }
    });
  });

  var count = document.querySelector(".count");
  // The demo counts down once (3, 2, 1) and stops: no motion past 5 seconds.
  if (count && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var n = 3;
    var timer = setInterval(function () {
      n -= 1;
      count.textContent = String(n);
      if (n <= 1) clearInterval(timer);
    }, 1000);
  }
})();
