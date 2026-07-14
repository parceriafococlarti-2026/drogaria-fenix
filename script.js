"use strict";

const WHATSAPP_NUMBER = "5522998083396";
const DEFAULT_MESSAGE =
  "Olá! Vim pelo site da Drogaria Fênix e gostaria de consultar a disponibilidade de um produto.";

const whatsappUrl = (message = DEFAULT_MESSAGE) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

const menuButton = document.querySelector(".menu-toggle");
const mainMenu = document.querySelector(".main-nav");

function closeMenu({ returnFocus = false } = {}) {
  if (!menuButton || !mainMenu) return;

  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Abrir menu");
  mainMenu.classList.remove("is-open");
  document.body.classList.remove("menu-open");

  if (returnFocus) menuButton.focus();
}

if (menuButton && mainMenu) {
  menuButton.addEventListener("click", () => {
    const willOpen = menuButton.getAttribute("aria-expanded") !== "true";
    menuButton.setAttribute("aria-expanded", String(willOpen));
    menuButton.setAttribute("aria-label", willOpen ? "Fechar menu" : "Abrir menu");
    mainMenu.classList.toggle("is-open", willOpen);
    document.body.classList.toggle("menu-open", willOpen);
  });

  mainMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => closeMenu());
  });

  document.addEventListener("click", (event) => {
    if (
      mainMenu.classList.contains("is-open") &&
      !mainMenu.contains(event.target) &&
      !menuButton.contains(event.target)
    ) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && mainMenu.classList.contains("is-open")) {
      closeMenu({ returnFocus: true });
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth >= 1024) closeMenu();
  });
}

// Keep every contact button consistent while allowing context-specific messages.
document.querySelectorAll("[data-whatsapp]").forEach((link) => {
  const context = link.dataset.context;
  const message =
    context === "delivery"
      ? "Olá! Vim pelo site da Drogaria Fênix e gostaria de fazer um pedido para delivery."
      : DEFAULT_MESSAGE;

  link.href = whatsappUrl(message);
});

document.querySelectorAll("[data-product]").forEach((link) => {
  const category = link.dataset.product;
  link.href = whatsappUrl(
    `Olá! Vim pelo site da Drogaria Fênix e gostaria de consultar produtos da categoria: ${category}.`,
  );
});

// Exposes a simple, analytics-ready event without depending on an analytics library.
window.dataLayer = window.dataLayer || [];

document.querySelectorAll("[data-whatsapp], [data-product]").forEach((link) => {
  link.addEventListener("click", () => {
    const eventDetail = {
      event: "whatsapp_click",
      context: link.dataset.product || link.dataset.context || link.textContent.trim(),
      page_section: link.closest("section, header, footer")?.id || "global",
    };

    window.dataLayer.push(eventDetail);
    window.dispatchEvent(new CustomEvent("fenix:whatsapp-click", { detail: eventDetail }));
  });
});

// Live store status calculated in the store's local timezone.
const storeStatus = document.getElementById("store-status");
const weekdayMap = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

function updateStoreStatus() {
  if (!storeStatus) return;

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const partValue = (type) => parts.find((part) => part.type === type)?.value;
  const day = weekdayMap[partValue("weekday")];
  const hour = Number(partValue("hour"));
  const minute = Number(partValue("minute"));
  const time = hour * 60 + minute;
  const opensAt = 7 * 60;
  const closesAt = day === 0 ? 13 * 60 : 21 * 60;
  const isOpen = time >= opensAt && time < closesAt;

  storeStatus.classList.toggle("is-closed", !isOpen);
  storeStatus.lastChild.textContent = isOpen
    ? ` Aberto agora • até ${day === 0 ? "13h" : "21h"}`
    : time < opensAt
      ? " Fechado • abre às 7h"
      : " Fechado agora";
}

updateStoreStatus();
window.setInterval(updateStoreStatus, 60_000);

// Sticky header feedback.
const siteHeader = document.querySelector(".site-header");

function updateHeader() {
  siteHeader?.classList.toggle("is-scrolled", window.scrollY > 12);
}

updateHeader();
window.addEventListener("scroll", updateHeader, { passive: true });

// Accessible FAQ accordion: one item open at a time.
document.querySelectorAll(".faq-item button").forEach((button) => {
  button.addEventListener("click", () => {
    const wasExpanded = button.getAttribute("aria-expanded") === "true";

    document.querySelectorAll(".faq-item button").forEach((otherButton) => {
      const answerId = otherButton.getAttribute("aria-controls");
      const answer = document.getElementById(answerId);
      otherButton.setAttribute("aria-expanded", "false");
      if (answer) answer.hidden = true;
    });

    if (!wasExpanded) {
      const answer = document.getElementById(button.getAttribute("aria-controls"));
      button.setAttribute("aria-expanded", "true");
      if (answer) answer.hidden = false;
    }
  });
});

// Legal content remains on the same static page.
document.querySelectorAll("[data-dialog]").forEach((trigger) => {
  trigger.addEventListener("click", () => {
    const dialog = document.getElementById(trigger.dataset.dialog);
    dialog?.showModal();
  });
});

document.querySelectorAll(".legal-dialog").forEach((dialog) => {
  dialog.querySelector("[data-close-dialog]")?.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
});

// Reveal content only when motion is welcome.
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const revealElements = document.querySelectorAll(".reveal");

if (reducedMotion || !("IntersectionObserver" in window)) {
  revealElements.forEach((element) => element.classList.add("is-visible"));
} else {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px" },
  );

  revealElements.forEach((element) => revealObserver.observe(element));
}

// Keep the navigation state useful on long pages.
const navLinks = [...document.querySelectorAll('.main-nav a[href^="#"]')];
const sections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

if ("IntersectionObserver" in window && sections.length) {
  const navObserver = new IntersectionObserver(
    (entries) => {
      const visibleEntry = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

      if (!visibleEntry) return;

      navLinks.forEach((link) => {
        const isCurrent = link.getAttribute("href") === `#${visibleEntry.target.id}`;
        link.classList.toggle("is-active", isCurrent);
        if (isCurrent) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    },
    { threshold: [0.1, 0.35, 0.6], rootMargin: "-20% 0px -65%" },
  );

  sections.forEach((section) => navObserver.observe(section));
}

const currentYear = document.getElementById("current-year");
if (currentYear) currentYear.textContent = new Date().getFullYear();
