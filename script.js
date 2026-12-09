"use strict";

const page = document.documentElement;
page.classList.add("js");

const themeToggle = document.querySelector("#theme-toggle");
const menuToggle = document.querySelector("#menu-toggle");
const navigation = document.querySelector("#site-nav");
const contactForm = document.querySelector("#contact-form");
const formStatus = document.querySelector("#form-status");

// Keep a visitor's theme choice between visits when browser storage is available.
if (themeToggle) {
  try {
    const savedTheme = window.localStorage.getItem("frank-ceede-theme");
    if (savedTheme === "light" || savedTheme === "dark") {
      page.dataset.theme = savedTheme;
    }
  } catch {
    // The site still works if storage is unavailable.
  }

  const updateThemeLabel = () => {
    const nextTheme = page.dataset.theme === "dark" ? "light" : "dark";
    themeToggle.setAttribute("aria-label", `Switch to ${nextTheme} theme`);
    themeToggle.setAttribute("title", `Switch to ${nextTheme} theme`);
  };

  updateThemeLabel();
  themeToggle.addEventListener("click", () => {
    page.dataset.theme = page.dataset.theme === "dark" ? "light" : "dark";
    updateThemeLabel();
    try {
      window.localStorage.setItem("frank-ceede-theme", page.dataset.theme);
    } catch {
      // Theme switching remains available for the current visit.
    }
  });
}

// Mobile navigation can be operated with touch, keyboard, or screen readers.
if (menuToggle && navigation) {
  const closeMenu = () => {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
    navigation.classList.remove("is-open");
  };

  menuToggle.addEventListener("click", () => {
    const isOpening = menuToggle.getAttribute("aria-expanded") !== "true";
    menuToggle.setAttribute("aria-expanded", String(isOpening));
    menuToggle.setAttribute("aria-label", isOpening ? "Close navigation" : "Open navigation");
    navigation.classList.toggle("is-open", isOpening);
  });

  navigation.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest(".site-header")) closeMenu();
  });
}

// Filter the self-assessed skill list without leaving the page.
const filterButtons = document.querySelectorAll("[data-filter]");
const skillItems = document.querySelectorAll(".skill-item[data-category]");

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const selectedFilter = button.dataset.filter;

    filterButtons.forEach((filterButton) => {
      const isSelected = filterButton === button;
      filterButton.classList.toggle("is-selected", isSelected);
      filterButton.setAttribute("aria-pressed", String(isSelected));
    });

    skillItems.forEach((skill) => {
      skill.hidden = selectedFilter !== "all" && skill.dataset.category !== selectedFilter;
    });
  });
});

// Bring sections into view gently, with all content visible if motion is reduced
// or the browser does not support IntersectionObserver.
const revealItems = document.querySelectorAll("[data-reveal]");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (reducedMotion || !("IntersectionObserver" in window)) {
  revealItems.forEach((item) => item.classList.add("is-visible"));
} else {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  revealItems.forEach((item) => revealObserver.observe(item));
}

// Highlight the navigation link for the section currently in view.
const navLinks = document.querySelectorAll(".nav-link[href^='#']");
const observedSections = [...navLinks]
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

if ("IntersectionObserver" in window && observedSections.length) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => {
        const isActive = link.getAttribute("href") === `#${entry.target.id}`;
        link.classList.toggle("is-active", isActive);
        if (isActive) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    });
  }, { rootMargin: "-25% 0px -60% 0px" });

  observedSections.forEach((section) => sectionObserver.observe(section));
}

// This static site prepares an email draft; the visitor reviews and sends it
// through their own email app, so no message is stored on this website.
if (contactForm && formStatus) {
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!contactForm.reportValidity()) return;

    const formData = new FormData(contactForm);
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const interest = String(formData.get("interest") || "").trim();
    const message = String(formData.get("message") || "").trim();
    const subject = encodeURIComponent(`Project enquiry from ${name}`);
    const body = encodeURIComponent([
      `Name: ${name}`,
      `Email: ${email}`,
      `Interested in: ${interest}`,
      "",
      message,
    ].join("\n"));

    formStatus.textContent = "Your email app should open with a draft ready. If it does not, email frankceede@gmail.com directly.";
    window.location.href = `mailto:frankceede@gmail.com?subject=${subject}&body=${body}`;
  });
}

const currentYear = document.querySelector("#current-year");
if (currentYear) currentYear.textContent = String(new Date().getFullYear());