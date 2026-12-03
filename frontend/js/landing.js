// Mark document as JS-enabled so CSS scroll-reveal animations only hide elements when JS runs
document.documentElement.classList.add("js-ready");

// 1. Mobile hamburger menu toggle
const navToggle = document.getElementById("nav-toggle");
const navMenu = document.getElementById("nav-menu");

if (navToggle && navMenu) {
  const menuIcon = navToggle.querySelector(".icon-menu");
  const closeIcon = navToggle.querySelector(".icon-close");

  const setMenuOpen = (isOpen) => {
    navMenu.classList.toggle("is-open", isOpen);
    navToggle.setAttribute("aria-expanded", String(isOpen));

    if (menuIcon && closeIcon) {
      menuIcon.hidden = isOpen;
      closeIcon.hidden = !isOpen;
    }
  };

  navToggle.addEventListener("click", () => {
    const isCurrentlyOpen = navMenu.classList.contains("is-open");
    setMenuOpen(!isCurrentlyOpen);
  });

  // Close the mobile menu when a section link is clicked
  navMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      setMenuOpen(false);
    });
  });

  // Reset mobile menu state if the screen is resized to desktop width
  window.addEventListener("resize", () => {
    if (window.innerWidth > 800 && navMenu.classList.contains("is-open")) {
      setMenuOpen(false);
    }
  });
}

// 2. Add border and soft shadow to the sticky navbar after scrolling
const navbar = document.getElementById("landing-navbar");

if (navbar) {
  const updateNavbarOnScroll = () => {
    navbar.classList.toggle("is-scrolled", window.scrollY > 10);
  };

  updateNavbarOnScroll();
  window.addEventListener("scroll", updateNavbarOnScroll, { passive: true });
}

// 3. Gently reveal sections and staggered cards as they scroll into view
const revealElements = document.querySelectorAll(".reveal");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (revealElements.length > 0) {
  // Show everything immediately if reduced motion is preferred or IntersectionObserver is unavailable
  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealElements.forEach((el) => el.classList.add("is-visible"));
  } else {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -30px 0px",
      }
    );

    revealElements.forEach((el) => observer.observe(el));
  }
}
