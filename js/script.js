// ===== Shared helpers =====
function prefersReducedMotion() {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

// ===== Mobile Menu =====
const menuBtn = document.getElementById("menu-btn");
const mobileMenu = document.getElementById("mobile-menu");
const menuOverlay = document.getElementById("menu-overlay");
let lastFocusedElement = null;
let menuIsOpen = false;

function getMenuFocusableElements() {
  if (!mobileMenu) return [];
  return Array.from(
    mobileMenu.querySelectorAll(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((el) => el.offsetParent !== null || el === document.activeElement);
}

function setMenuAccessibility(isOpen) {
  if (!menuBtn || !mobileMenu || !menuOverlay) return;

  menuBtn.setAttribute("aria-expanded", String(isOpen));
  menuBtn.setAttribute("aria-controls", "mobile-menu");
  mobileMenu.setAttribute("aria-hidden", String(!isOpen));
  menuOverlay.setAttribute("aria-hidden", String(!isOpen));

  if (isOpen) {
    mobileMenu.removeAttribute("inert");
    mobileMenu.classList.add("open");
    menuOverlay.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  } else {
    mobileMenu.setAttribute("inert", "");
    mobileMenu.classList.remove("open");
    menuOverlay.classList.add("hidden");
    document.body.style.overflow = "";
  }
}

function openMobileMenu() {
  if (!menuBtn || !mobileMenu || !menuOverlay || menuIsOpen) return;

  lastFocusedElement = document.activeElement;
  menuIsOpen = true;
  setMenuAccessibility(true);

  const focusable = getMenuFocusableElements();
  if (focusable.length > 0) {
    focusable[0].focus();
  }
}

function closeMobileMenu(options = {}) {
  if (!mobileMenu || !menuOverlay || !menuIsOpen) return;

  const focusWasOnMenuLink = Boolean(
    document.activeElement &&
      document.activeElement.matches &&
      document.activeElement.matches("#mobile-menu a[href]"),
  );
  const shouldReturnFocus = options.returnFocus !== false && !focusWasOnMenuLink;
  const target =
    lastFocusedElement && lastFocusedElement !== document.body
      ? lastFocusedElement
      : menuBtn;

  // Move focus out before hiding the menu so aria-hidden/inert are not applied
  // to an element that still contains the focused descendant.
  if (shouldReturnFocus && target && typeof target.focus === "function") {
    target.focus();
  } else if (
    document.activeElement &&
    mobileMenu.contains(document.activeElement) &&
    typeof document.activeElement.blur === "function"
  ) {
    document.activeElement.blur();
  }

  menuIsOpen = false;
  setMenuAccessibility(false);
}

if (menuBtn && mobileMenu && menuOverlay) {
  setMenuAccessibility(false);

  menuBtn.addEventListener("click", () => {
    if (menuIsOpen) {
      closeMobileMenu();
    } else {
      openMobileMenu();
    }
  });

  menuOverlay.addEventListener("click", () => closeMobileMenu());

  mobileMenu.querySelectorAll("a[href]").forEach((link) => {
    link.addEventListener("click", () => {
      closeMobileMenu({ returnFocus: false });
    });
  });

  const menuCloseBtn =
    document.getElementById("menu-close") ||
    mobileMenu.querySelector("button");
  if (menuCloseBtn) {
    menuCloseBtn.addEventListener("click", () => closeMobileMenu());
  }

  document.addEventListener("keydown", (event) => {
    if (!menuIsOpen) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeMobileMenu();
      return;
    }

    if (event.key === "Tab") {
      const focusable = getMenuFocusableElements();
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      } else if (!mobileMenu.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }
  });
}

// ===== Navbar background & Back to Top on Scroll =====
const navbar = document.getElementById("navbar");
const backToTop = document.getElementById("back-to-top");
let navbarScrolled = null;
let backToTopVisible = null;

function updateScrollUI() {
  const scrollY = window.scrollY;

  if (navbar) {
    const scrolled = scrollY > 50;
    if (scrolled !== navbarScrolled) {
      navbar.classList.toggle("glass", scrolled);
      navbar.classList.toggle("navbar-scrolled", scrolled);
      navbarScrolled = scrolled;
    }
  }

  if (backToTop) {
    const visible = scrollY > 500;
    if (visible !== backToTopVisible) {
      backToTop.classList.toggle("opacity-100", visible);
      backToTop.classList.toggle("translate-y-0", visible);
      backToTop.classList.toggle("opacity-0", !visible);
      backToTop.classList.toggle("translate-y-4", !visible);
      backToTop.classList.toggle("pointer-events-none", !visible);
      backToTop.setAttribute("aria-hidden", String(!visible));
      backToTop.tabIndex = visible ? 0 : -1;
      backToTopVisible = visible;
    }
  }
}

let scrollTicking = false;
window.addEventListener(
  "scroll",
  () => {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(() => {
      updateScrollUI();
      scrollTicking = false;
    });
  },
  { passive: true },
);
updateScrollUI();

if (backToTop) {
  backToTop.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  });
}

// ===== FAQ Toggle =====
function setFaqState(item, open) {
  if (!item) return;

  const trigger = item.querySelector(".faq-toggle, [data-faq-toggle]");
  const answer = item.querySelector(".faq-answer");
  const icon = item.querySelector(".faq-icon");

  if (answer) {
    answer.classList.toggle("open", open);
    answer.hidden = !open;
  }

  if (icon) {
    icon.classList.toggle("rotated", open);
  }

  if (trigger) {
    trigger.setAttribute("aria-expanded", String(open));
  }
}

function toggleFaq(element) {
  if (!element) return;

  const isTrigger =
    element.matches &&
    element.matches(".faq-toggle, [data-faq-toggle]");
  const item = isTrigger
    ? element.closest(".faq-item, .glass-card")
    : (element.closest && element.closest(".faq-item, .glass-card")) ||
      element;

  if (!item) return;

  const answer = item.querySelector(".faq-answer");
  if (!answer) return;

  const willOpen = !answer.classList.contains("open");

  document.querySelectorAll(".faq-answer.open").forEach((openAnswer) => {
    if (openAnswer === answer) return;
    const openItem =
      openAnswer.closest(".faq-item, .glass-card") || openAnswer.parentElement;
    setFaqState(openItem, false);
  });

  setFaqState(item, willOpen);
}

document.querySelectorAll(".faq-toggle, [data-faq-toggle]").forEach((trigger) => {
  if (trigger.tagName === "BUTTON") {
    trigger.setAttribute("type", "button");
  }
  trigger.addEventListener("click", () => toggleFaq(trigger));
});

// ===== Scroll Animations =====
const observerOptions = {
  threshold: 0.1,
  rootMargin: "0px 0px -50px 0px",
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
    }
  });
}, observerOptions);

document.querySelectorAll(".fade-in").forEach((el) => {
  observer.observe(el);
});

// ===== Stat Counter Animation =====
function animateCounters() {
  const counters = document.querySelectorAll(".stat-number");

  counters.forEach((counter) => {
    const target = parseInt(counter.getAttribute("data-target"), 10);
    if (!Number.isFinite(target)) return;

    const suffix = target === 100 ? "%" : "+";

    if (prefersReducedMotion()) {
      counter.textContent = target + suffix;
      return;
    }

    const increment = target / 60;
    let current = 0;

    const updateCounter = () => {
      current += increment;
      if (current < target) {
        counter.textContent = Math.ceil(current) + suffix;
        window.requestAnimationFrame(updateCounter);
      } else {
        counter.textContent = target + suffix;
      }
    };

    updateCounter();
  });
}

const heroObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        animateCounters();
        heroObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.5 },
);

const heroSection = document.getElementById("hero");
if (heroSection) {
  heroObserver.observe(heroSection);
}

// ===== Active Nav Link on Scroll (IntersectionObserver) =====
const sections = Array.from(document.querySelectorAll("section[id]"));
const navLinks = Array.from(
  document.querySelectorAll('.nav-link[href^="#"]'),
);
let activeSectionId = null;

function setActiveNav(sectionId) {
  if (sectionId === activeSectionId) return;
  activeSectionId = sectionId;

  navLinks.forEach((link) => {
    const isActive = link.getAttribute("href") === "#" + sectionId;
    link.classList.toggle("active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

if (
  sections.length > 0 &&
  navLinks.length > 0 &&
  "IntersectionObserver" in window
) {
  const visibleSections = new Set();

  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          visibleSections.add(entry.target.id);
        } else {
          visibleSections.delete(entry.target.id);
        }
      });

      const midpoint = window.innerHeight / 2;
      let currentSection = "";

      sections.forEach((section) => {
        if (!visibleSections.has(section.id)) return;
        const rect = section.getBoundingClientRect();
        if (rect.top <= midpoint && rect.bottom >= midpoint) {
          currentSection = section.id;
        } else if (!currentSection) {
          currentSection = section.id;
        }
      });

      setActiveNav(currentSection);
    },
    { rootMargin: "-45% 0px -50% 0px", threshold: 0 },
  );

  sections.forEach((section) => navObserver.observe(section));
}

// ===== Contact Form Handler (Formspree) =====
const formCopyByLang = {
  es: {
    required: "Por favor, completa todos los campos obligatorios.",
    sending: "Enviando mensaje…",
    sendingButton: "Enviando...",
    sentButton: "Mensaje Enviado!",
    success: "¡Mensaje enviado! Le responderemos en menos de 24 horas.",
    sendError: "Error al enviar el mensaje. Intenta de nuevo.",
    errorButton: "Error, intenta de nuevo",
  },
  en: {
    required: "Please complete all required fields.",
    sending: "Sending message…",
    sendingButton: "Sending...",
    sentButton: "Message sent!",
    success: "Message sent! We will get back to you within 24 hours.",
    sendError: "Error sending the message. Please try again.",
    errorButton: "Error, please try again",
  },
  ru: {
    required: "Пожалуйста, заполните все обязательные поля.",
    sending: "Отправка сообщения…",
    sendingButton: "Отправка...",
    sentButton: "Сообщение отправлено!",
    success: "Сообщение отправлено! Мы ответим вам в течение 24 часов.",
    sendError: "Ошибка при отправке сообщения. Попробуйте ещё раз.",
    errorButton: "Ошибка, попробуйте ещё раз",
  },
};
const formLang = (document.documentElement.lang || "es")
  .slice(0, 2)
  .toLowerCase();
const formCopy = formCopyByLang[formLang] || formCopyByLang.es;

const contactForm = document.getElementById("contact-form");

if (contactForm) {
  contactForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const form = this;
    const btn = form.querySelector('button[type="submit"]');
    const statusEl = document.getElementById("form-status");
    if (!btn) return;

    const originalContent = btn.innerHTML;

    const setStatus = (message, tone) => {
      if (!statusEl) return;
      statusEl.textContent = message;
      if (tone) {
        statusEl.dataset.tone = tone;
      } else {
        delete statusEl.dataset.tone;
      }
    };

    // Obtener los valores de los campos
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());

    // Validaciones básicas
    const requiredFields = ["nombre", "apellido", "email", "mensaje"];
    const missingField = requiredFields.find(
      (name) => !String(data[name] || "").trim(),
    );

    if (missingField) {
      setStatus(formCopy.required, "error");
      const field = form.elements.namedItem(missingField);
      if (field && typeof field.focus === "function") {
        field.focus();
      }
      return;
    }

    // Deshabilitar el botón y mostrar estado de "enviando"
    setStatus(formCopy.sending, "pending");
    btn.setAttribute("aria-busy", "true");
    btn.innerHTML = `<span class="inline-flex items-center gap-2"><svg class="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> ${formCopy.sendingButton}</span>`;
    btn.disabled = true;

    // Enviar los datos a Formspree
    fetch("https://formspree.io/f/mykqlyen", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(data),
    })
      .then((response) => {
        if (response.ok) {
          return response.json();
        } else {
          throw new Error(formCopy.sendError);
        }
      })
      .then(() => {
        btn.setAttribute("aria-busy", "false");

        // Éxito: mostrar mensaje de confirmación
        btn.innerHTML = `<span class="inline-flex items-center gap-2"><svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path></svg> ${formCopy.sentButton}</span>`;
        btn.classList.remove("bg-primary", "hover:bg-accent");
        btn.classList.add("bg-green-500");
        setStatus(
          formCopy.success,
          "success",
        );

        // Limpiar el formulario
        form.reset();

        setTimeout(() => {
          btn.innerHTML = originalContent;
          btn.disabled = false;
          btn.removeAttribute("aria-busy");
          btn.classList.remove("bg-green-500");
          btn.classList.add("bg-primary", "hover:bg-accent");
          if (statusEl && statusEl.dataset.tone === "success") {
            setStatus("", "");
          }
        }, 3000);
      })
      .catch((error) => {
        btn.setAttribute("aria-busy", "false");

        // Error: mostrar mensaje de fallo
        btn.innerHTML = `<span class="inline-flex items-center gap-2 text-red-400"><i class="fas fa-exclamation-circle"></i> ${formCopy.errorButton}</span>`;
        btn.classList.add("bg-red-600");
        setStatus(
          error && error.message
            ? error.message
            : formCopy.sendError,
          "error",
        );

        setTimeout(() => {
          btn.innerHTML = originalContent;
          btn.disabled = false;
          btn.removeAttribute("aria-busy");
          btn.classList.remove("bg-red-600");
          btn.classList.add("bg-primary", "hover:bg-accent");
        }, 3000);
      });
  });
}

// ===== Smooth Scroll for all anchor links =====
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", function (e) {
    const href = this.getAttribute("href");
    if (!href || href === "#") return;

    const target = document.getElementById(href.slice(1));
    if (!target) return;

    e.preventDefault();
    target.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start",
    });

    if (target.matches("main, [tabindex]")) {
      target.focus({ preventScroll: true });
    }
  });
});
