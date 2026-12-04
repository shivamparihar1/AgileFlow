// ==========================================================================
// WorkPilot Team Member Invitation Confirmation Page
// ==========================================================================

function showInviteToast(message, type = "success") {
  const existing = document.querySelector(".toast");
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");

  const textEl = document.createElement("span");
  textEl.textContent = message;
  toast.appendChild(textEl);
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3400);
}

(async function initInvitationPage() {
  const loadingEl = document.getElementById("invite-loading");
  const errorEl = document.getElementById("invite-error");
  const errorTextEl = document.getElementById("invite-error-text");
  const switchBtn = document.getElementById("invite-switch-btn");
  const homeLink = document.getElementById("invite-home-link");

  const detailsEl = document.getElementById("invite-details");
  const projectNameEl = document.getElementById("invite-project-name");
  const managerNameEl = document.getElementById("invite-manager-name");
  const emailTextEl = document.getElementById("invite-email-text");
  const messageEl = document.getElementById("invite-message");
  const acceptBtn = document.getElementById("accept-invite-btn");
  const rejectBtn = document.getElementById("reject-invite-btn");

  const resultEl = document.getElementById("invite-result");
  const resultTitleEl = document.getElementById("invite-result-title");
  const resultBannerEl = document.getElementById("invite-result-banner");
  const resultTextEl = document.getElementById("invite-result-text");

  const params = new URLSearchParams(window.location.search);
  const token = (params.get("token") || "").trim();
  const actionParam = (params.get("action") || "").trim();

  function showError(message, options = {}) {
    if (loadingEl) loadingEl.hidden = true;
    if (detailsEl) detailsEl.hidden = true;
    if (resultEl) resultEl.hidden = true;
    if (errorEl) errorEl.hidden = false;
    if (errorTextEl) errorTextEl.textContent = message;

    if (switchBtn) {
      switchBtn.hidden = !options.allowSwitch;
    }
    if (homeLink && options.homeHref && options.homeLabel) {
      homeLink.href = options.homeHref;
      homeLink.textContent = options.homeLabel;
    }
  }

  function buildLoginRedirectUrl() {
    const relativeTarget = `invitation.html${window.location.search}`;
    return `login.html?redirect=${encodeURIComponent(relativeTarget)}`;
  }

  if (switchBtn) {
    switchBtn.addEventListener("click", async () => {
      switchBtn.disabled = true;
      try {
        await apiRequest("/users/logout", "POST");
      } catch (_) {
        // Proceed to login even if cookie is already cleared
      } finally {
        window.location.href = buildLoginRedirectUrl();
      }
    });
  }

  if (!token) {
    showError("This invitation link is missing a token.", {
      homeHref: "login.html",
      homeLabel: "Go to Login",
    });
    return;
  }

  if (actionParam && actionParam !== "accept" && actionParam !== "reject") {
    showError("This invitation link contains an invalid action.", {
      homeHref: "login.html",
      homeLabel: "Go to Login",
    });
    return;
  }

  // 1. Check authenticated session via backend profile endpoint
  let user = null;
  try {
    const profile = await apiRequest("/users/profile", "GET");
    user = profile && profile.user;
  } catch (error) {
    if (error && error.status === 401) {
      window.location.replace(buildLoginRedirectUrl());
      return;
    }
    showError("Unable to verify your login session. Please try again.");
    return;
  }

  if (!user) {
    window.location.replace(buildLoginRedirectUrl());
    return;
  }

  if (user.role !== "member") {
    showError(
      "Only the invited Team Member account can respond to this invitation. You are currently signed in as a Project Manager.",
      {
        allowSwitch: true,
        homeHref: "manager-dashboard.html",
        homeLabel: "Back to Manager Dashboard",
      }
    );
    return;
  }

  // 2. Preview invitation details for the logged-in Team Member
  let previewData = null;
  try {
    const data = await apiRequest(
      `/invitations/preview?token=${encodeURIComponent(token)}`,
      "GET"
    );
    previewData = data && data.invitation;
  } catch (error) {
    const message =
      error instanceof TypeError
        ? "Unable to connect to the server. Please verify the backend is running."
        : error.message || "Unable to load invitation.";
    showError(message, {
      allowSwitch: error && error.status === 403,
      homeHref: "member-dashboard.html",
      homeLabel: "Go to Dashboard",
    });
    return;
  }

  if (!previewData) {
    showError("Invitation details could not be loaded.", {
      homeHref: "member-dashboard.html",
      homeLabel: "Go to Dashboard",
    });
    return;
  }

  const projectName = previewData.projectName || "WorkPilot Project";
  const managerName = previewData.managerName || "Project Manager";

  if (projectNameEl) projectNameEl.textContent = projectName;
  if (managerNameEl) managerNameEl.textContent = managerName;
  if (emailTextEl) emailTextEl.textContent = previewData.invitedEmail || user.email;
  if (messageEl) {
    messageEl.textContent = `${managerName} has invited you to collaborate on "${projectName}".`;
  }

  if (loadingEl) loadingEl.hidden = true;
  if (detailsEl) detailsEl.hidden = false;

  // 3. Handle Accept / Reject submission
  let isResponding = false;

  async function submitResponse(action) {
    if (isResponding) return;
    isResponding = true;

    const activeBtn = action === "accept" ? acceptBtn : rejectBtn;
    if (acceptBtn) acceptBtn.disabled = true;
    if (rejectBtn) rejectBtn.disabled = true;
    if (activeBtn && action === "accept") activeBtn.classList.add("loading");

    try {
      const result = await apiRequest("/invitations/respond", "POST", {
        token,
        action,
      });

      if (detailsEl) detailsEl.hidden = true;
      if (resultEl) resultEl.hidden = false;

      const isAccepted = action === "accept";
      if (resultTitleEl) {
        resultTitleEl.textContent = isAccepted
          ? "Invitation Accepted"
          : "Invitation Rejected";
      }
      if (resultBannerEl && !isAccepted) {
        resultBannerEl.style.backgroundColor = "var(--panel-right-bg)";
        resultBannerEl.style.borderColor = "var(--border)";
        resultBannerEl.style.color = "var(--charcoal)";
      }
      if (resultTextEl) {
        resultTextEl.textContent = isAccepted
          ? `You have joined "${projectName}".`
          : `You declined the invitation to "${projectName}".`;
      }

      showInviteToast(
        (result && result.message) || "Invitation updated.",
        "success"
      );
    } catch (error) {
      const message =
        error instanceof TypeError
          ? "Unable to connect to the server. Please verify the backend is running."
          : error.message || "Unable to submit response.";
      showInviteToast(message, "error");

      if (error && (error.status === 403 || error.status === 409 || error.status === 410)) {
        showError(message, {
          allowSwitch: error.status === 403,
          homeHref: "member-dashboard.html",
          homeLabel: "Go to Dashboard",
        });
      }
    } finally {
      isResponding = false;
      if (acceptBtn) {
        acceptBtn.disabled = false;
        acceptBtn.classList.remove("loading");
      }
      if (rejectBtn) rejectBtn.disabled = false;
    }
  }

  if (acceptBtn) {
    acceptBtn.addEventListener("click", () => submitResponse("accept"));
  }
  if (rejectBtn) {
    rejectBtn.addEventListener("click", () => submitResponse("reject"));
  }
})();
