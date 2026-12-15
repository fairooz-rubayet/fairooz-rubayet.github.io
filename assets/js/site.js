/* Fairooz Rubayet — portfolio interactions (vanilla JS, no deps) */
(function () {
  "use strict";

  /* Footer year */
  var yearEl = document.getElementById("year");
  if (yearEl) { yearEl.textContent = String(new Date().getFullYear()); }

  /* Mobile nav toggle */
  var toggle = document.getElementById("navToggle");
  var nav = document.getElementById("mainNav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* Active nav link on scroll */
  var links = Array.prototype.slice.call(
    document.querySelectorAll(".main-nav a[href^='#']"));
  var sections = links
    .map(function (a) { return document.querySelector(a.getAttribute("href")); })
    .filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          links.forEach(function (a) {
            a.classList.toggle(
              "active",
              a.getAttribute("href") === "#" + entry.target.id);
          });
        }
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    sections.forEach(function (s) { obs.observe(s); });
  }

  /* Back-to-top visibility */
  var toTop = document.getElementById("toTop");
  if (toTop) {
    window.addEventListener("scroll", function () {
      toTop.classList.toggle("show", window.scrollY > 600);
    }, { passive: true });
  }

  /* Contact form -> mailto compose (static site: no backend, no storage) */
  var form = document.getElementById("contactForm");
  var errorBox = document.getElementById("formError");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = document.getElementById("cf-name").value.trim();
      var email = document.getElementById("cf-email").value.trim();
      var message = document.getElementById("cf-message").value.trim();
      var problems = [];
      if (!name) { problems.push("please add your name"); }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        problems.push("please add a valid email address");
      }
      if (!message) { problems.push("please write a short message"); }
      if (problems.length) {
        errorBox.textContent = "Almost there — " + problems.join(", ") + ".";
        errorBox.hidden = false;
        return;
      }
      errorBox.hidden = true;
      var subject = encodeURIComponent(
        "Portfolio enquiry from " + name);
      var body = encodeURIComponent(
        message + "\n\n— " + name + " (" + email + ")");
      window.location.href =
        "mailto:ajmfairoozrubay@gmail.com?subject=" + subject + "&body=" + body;
    });
  }
})();
