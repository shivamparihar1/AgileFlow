// ==========================================================================
// WorkPilot Shared Dashboard Auth Guard, Logout & Common UI Helpers
// Requires frontend/js/api.js to be loaded first.
// ==========================================================================

/**
 * Displays a toast notification at the top-right corner.
 * @param {string} message - Text to display
 * @param {"success" | "error"} type - Accent colour and icon style
 */
function showToast(message, type = "success") {
  const existing = document.querySelector(".toast");
  if (existing) {
    existing.remove();
  }

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");

  const iconSvg =
    type === "success"
      ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`
      : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;

  const iconWrap = document.createElement("span");
  iconWrap.className = "toast-icon";
  iconWrap.innerHTML = iconSvg;

  const textEl = document.createElement("span");
  textEl.textContent = message;

  toast.appendChild(iconWrap);
  toast.appendChild(textEl);
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3400);
}

/**
 * Escapes dynamic text before inserting into HTML templates.
 */
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text ?? "");
  return div.innerHTML;
}

/**
 * Extracts up to 2 uppercase initials from a full name.
 */
function getInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "WP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Wires mobile sidebar drawer, section navigation links, and upcoming-feature notices.
 */
function initDashboardSidebar() {
  const sidebar = document.getElementById("dash-sidebar");
  const sidebarToggle = document.getElementById("sidebar-toggle");
  const sidebarBackdrop = document.getElementById("sidebar-backdrop");

  function setSidebarOpen(isOpen) {
    if (!sidebar || !sidebarBackdrop || !sidebarToggle) return;
    sidebar.classList.toggle("is-open", isOpen);
    sidebarBackdrop.hidden = !isOpen;
    sidebarToggle.setAttribute("aria-expanded", String(isOpen));
  }

  if (sidebarToggle) {
    sidebarToggle.addEventListener("click", () => {
      const currentlyOpen = sidebar && sidebar.classList.contains("is-open");
      setSidebarOpen(!currentlyOpen);
    });
  }

  if (sidebarBackdrop) {
    sidebarBackdrop.addEventListener("click", () => setSidebarOpen(false));
  }

  document.querySelectorAll(".dash-nav-link").forEach((item) => {
    item.addEventListener("click", () => {
      if (item.dataset.comingSoon) {
        showToast(
          `${item.dataset.comingSoon} is planned for an upcoming milestone and is not active yet.`,
          "success"
        );
        setSidebarOpen(false);
        return;
      }

      if (item.dataset.nav) {
        document
          .querySelectorAll(".dash-nav-link[data-nav]")
          .forEach((link) => link.classList.remove("is-active"));
        item.classList.add("is-active");
        setSidebarOpen(false);
      }
    });
  });

  const notificationBtn = document.getElementById("notification-btn");
  if (notificationBtn) {
    notificationBtn.addEventListener("click", () => {
      showToast("Projects, tasks, and sprints below use presentation demo data.", "success");
    });
  }
}

/**
 * Attaches backend cookie-clearing logout to #logout-link.
 */
function initLogoutButton() {
  const logoutBtn = document.getElementById("logout-link");
  if (!logoutBtn) return;

  let isLoggingOut = false;
  logoutBtn.addEventListener("click", async () => {
    if (isLoggingOut) return;
    isLoggingOut = true;
    logoutBtn.disabled = true;

    try {
      await apiRequest("/users/logout", "POST");
    } catch (_) {
      // Redirect to login even if the session cookie was already cleared/expired
    } finally {
      window.location.replace("login.html");
    }
  });
}

/**
 * Verifies the user's authenticated session and role via GET /api/users/profile.
 * Redirects unauthenticated users to login.html and wrong-role users to their own dashboard.
 * @param {"manager" | "member"} expectedRole
 * @returns {Promise<object | null>}
 */
async function protectDashboard(expectedRole) {
  const dashShell = document.getElementById("dash-shell");

  try {
    const data = await apiRequest("/users/profile", "GET");
    const user = data && data.user;

    if (!user || !user.role) {
      window.location.replace("login.html");
      return null;
    }

    if (user.role !== expectedRole) {
      if (user.role === "manager") {
        window.location.replace("manager-dashboard.html");
      } else if (user.role === "member") {
        window.location.replace("member-dashboard.html");
      } else {
        window.location.replace("login.html");
      }
      return null;
    }

    // Hydrate header user profile & personalized greeting
    const welcomeTitle = document.getElementById("dash-welcome-title");
    const avatarEl = document.getElementById("header-user-avatar");
    const nameEl = document.getElementById("header-user-name");
    const roleEl = document.getElementById("header-user-role");

    const firstName = String(user.name || "").trim().split(/\s+/)[0] || "Team";
    if (welcomeTitle) {
      welcomeTitle.textContent = `Welcome, ${firstName}!`;
    }
    if (avatarEl) {
      avatarEl.textContent = getInitials(user.name);
    }
    if (nameEl) {
      nameEl.textContent = user.name || "WorkPilot User";
    }
    if (roleEl) {
      roleEl.textContent =
        user.role === "manager" ? "Project Manager" : "Team Member";
    }

    if (dashShell) {
      dashShell.hidden = false;
    }

    initDashboardSidebar();
    initLogoutButton();

    return user;
  } catch (_) {
    window.location.replace("login.html");
    return null;
  }
}
