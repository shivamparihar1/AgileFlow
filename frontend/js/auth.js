/**
 * Displays a small toast notification at the top-right corner.
 * @param {string} message - Text to display
 * @param {"success" | "error"} type - Accent colour and icon style
 */
function showToast(message, type = "success") {
  const existingToast = document.querySelector(".toast");
  if (existingToast) {
    existingToast.remove();
  }

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;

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
  }, 3800);
}

/**
 * Sets or clears an inline validation error message for a form field.
 */
function setFieldError(inputEl, errorId, message) {
  const errorEl = document.getElementById(errorId);
  if (errorEl) {
    errorEl.textContent = message;
  }
  if (inputEl) {
    const hasError = Boolean(message);
    inputEl.classList.toggle("input-error", hasError);
    inputEl.setAttribute("aria-invalid", hasError ? "true" : "false");
  }
}

// Password visibility toggles (works for both Password and Confirm Password)
const toggleButtons = document.querySelectorAll(".toggle-password");

toggleButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const targetId = button.dataset.target;
    const input = document.getElementById(targetId);
    if (!input) {
      return;
    }

    const isHidden = input.type === "password";
    input.type = isHidden ? "text" : "password";

    const eyeIcon = button.querySelector(".icon-eye");
    const eyeOffIcon = button.querySelector(".icon-eye-off");

    if (eyeIcon && eyeOffIcon) {
      eyeIcon.hidden = isHidden;
      eyeOffIcon.hidden = !isHidden;
    }

    button.setAttribute(
      "aria-label",
      isHidden ? "Hide password" : "Show password"
    );
  });
});

// Clear field-level errors immediately as the user updates each input
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirm-password");
const roleSelect = document.getElementById("role");

if (nameInput) {
  nameInput.addEventListener("input", () => setFieldError(nameInput, "name-error", ""));
}
if (emailInput) {
  emailInput.addEventListener("input", () => setFieldError(emailInput, "email-error", ""));
}
if (passwordInput) {
  passwordInput.addEventListener("input", () => setFieldError(passwordInput, "password-error", ""));
}
if (confirmPasswordInput) {
  confirmPasswordInput.addEventListener("input", () =>
    setFieldError(confirmPasswordInput, "confirm-password-error", "")
  );
}
if (roleSelect) {
  roleSelect.addEventListener("change", () => setFieldError(roleSelect, "role-error", ""));
}

// Handle registration form submission and backend API integration
const registerForm = document.getElementById("register-form");
let isRegisterSubmitting = false;

if (registerForm) {
  registerForm.addEventListener("submit", handleRegisterSubmit);
}

/**
 * Validates registration inputs and submits them to POST /api/users/register.
 */
async function handleRegisterSubmit(event) {
  event.preventDefault();

  const submitBtn = document.getElementById("register-btn");
  if (isRegisterSubmitting || (submitBtn && submitBtn.disabled)) {
    return;
  }

  const successBanner = document.getElementById("form-success");
  const successText = document.getElementById("form-success-text");

  const name = nameInput ? nameInput.value.trim() : "";
  const email = emailInput ? emailInput.value.trim() : "";
  const password = passwordInput ? passwordInput.value : "";
  const confirmPassword = confirmPasswordInput ? confirmPasswordInput.value : "";
  const role = roleSelect ? roleSelect.value : "";

  // Reset previous validation states
  if (successBanner) {
    successBanner.hidden = true;
  }
  setFieldError(nameInput, "name-error", "");
  setFieldError(emailInput, "email-error", "");
  setFieldError(passwordInput, "password-error", "");
  setFieldError(confirmPasswordInput, "confirm-password-error", "");
  setFieldError(roleSelect, "role-error", "");

  let isValid = true;

  // Validate full name
  if (!name) {
    setFieldError(nameInput, "name-error", "Please enter your full name.");
    isValid = false;
  }

  // Validate email format
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email)) {
    setFieldError(emailInput, "email-error", "Please enter a valid email address.");
    isValid = false;
  }

  // Validate password length
  if (password.length < 6) {
    setFieldError(
      passwordInput,
      "password-error",
      "Password must be at least 6 characters."
    );
    isValid = false;
  }

  // Validate password confirmation
  if (!confirmPassword || confirmPassword !== password) {
    setFieldError(
      confirmPasswordInput,
      "confirm-password-error",
      "Passwords do not match."
    );
    isValid = false;
  }

  // Validate role selection
  if (role !== "manager" && role !== "member") {
    setFieldError(roleSelect, "role-error", "Please select a role.");
    isValid = false;
  }

  if (!isValid) {
    showToast("Please fix the highlighted fields.", "error");
    return;
  }

  isRegisterSubmitting = true;
  if (submitBtn) {
    submitBtn.classList.add("loading");
    submitBtn.disabled = true;
  }

  try {
    const result = await apiRequest("/users/register", "POST", {
      name,
      email,
      password,
      role,
    });

    registerForm.reset();

    const successMessage =
      (result && result.message) || "User registered successfully";

    if (successBanner && successText) {
      successText.textContent = successMessage;
      successBanner.hidden = false;
    }

    showToast(successMessage, "success");
  } catch (error) {
    let message;
    if (error instanceof TypeError) {
      message =
        "Unable to connect to the server. Please verify the backend is running.";
    } else if (error.status === 409) {
      message = error.message || "Email already exists.";
    } else if (error.status === 400) {
      message = error.message || "Please check your registration details.";
    } else {
      message = error.message || "Registration failed. Please try again.";
    }

    showToast(message, "error");
  } finally {
    isRegisterSubmitting = false;
    if (submitBtn) {
      submitBtn.classList.remove("loading");
      submitBtn.disabled = false;
    }
  }
}

// ==========================================================================
// Login Page Validation & API Integration (Separate from Registration)
// ==========================================================================
const loginForm = document.getElementById("login-form");
const loginEmailInput = document.getElementById("login-email");
const loginPasswordInput = document.getElementById("login-password");
const forgotPasswordLink = document.getElementById("forgot-password-link");
let isLoginSubmitting = false;

if (loginEmailInput) {
  loginEmailInput.addEventListener("input", () =>
    setFieldError(loginEmailInput, "login-email-error", "")
  );
}

if (loginPasswordInput) {
  loginPasswordInput.addEventListener("input", () =>
    setFieldError(loginPasswordInput, "login-password-error", "")
  );
}

// Placeholder behavior for Forgot Password link (recovery flow not built yet)
if (forgotPasswordLink) {
  forgotPasswordLink.addEventListener("click", (event) => {
    event.preventDefault();
    showToast("Password recovery will be available once backend auth is ready.", "success");
  });
}

if (loginForm) {
  loginForm.addEventListener("submit", handleLoginSubmit);
}

/**
 * Returns a validated relative redirect target for member invitations, or null.
 */
function getSafeMemberRedirect() {
  const params = new URLSearchParams(window.location.search);
  const target = params.get("redirect");
  if (!target) return null;
  if (/^invitation\.html\?[a-zA-Z0-9_=&%.-]+$/.test(target)) {
    return target;
  }
  return null;
}

/**
 * Validates login inputs and authenticates against POST /api/users/login.
 */
async function handleLoginSubmit(event) {
  event.preventDefault();

  const submitBtn = document.getElementById("login-btn");
  if (isLoginSubmitting || (submitBtn && submitBtn.disabled)) {
    return;
  }

  const statusBanner = document.getElementById("login-status");

  const email = loginEmailInput ? loginEmailInput.value.trim() : "";
  const password = loginPasswordInput ? loginPasswordInput.value : "";

  if (statusBanner) {
    statusBanner.hidden = true;
  }
  setFieldError(loginEmailInput, "login-email-error", "");
  setFieldError(loginPasswordInput, "login-password-error", "");

  let isValid = true;
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!email) {
    setFieldError(loginEmailInput, "login-email-error", "Please enter your email address.");
    isValid = false;
  } else if (!emailPattern.test(email)) {
    setFieldError(loginEmailInput, "login-email-error", "Please enter a valid email address.");
    isValid = false;
  }

  if (!password) {
    setFieldError(loginPasswordInput, "login-password-error", "Please enter your password.");
    isValid = false;
  }

  if (!isValid) {
    showToast("Please fix the highlighted fields.", "error");
    return;
  }

  isLoginSubmitting = true;
  if (submitBtn) {
    submitBtn.classList.add("loading");
    submitBtn.disabled = true;
  }

  try {
    const result = await apiRequest("/users/login", "POST", {
      email,
      password,
    });

    // Verify authenticated role from the backend profile endpoint (HTTP-only cookie)
    const profileResult = await apiRequest("/users/profile", "GET");
    const userRole =
      profileResult && profileResult.user && profileResult.user.role;

    if (userRole === "manager") {
      showToast(
        (result && result.message) || "Login successful",
        "success"
      );
      window.location.href = "manager-dashboard.html";
      return;
    }

    if (userRole === "member") {
      showToast(
        (result && result.message) || "Login successful",
        "success"
      );
      window.location.href = getSafeMemberRedirect() || "member-dashboard.html";
      return;
    }

    showToast("Unable to verify user role. Please try again.", "error");
  } catch (error) {
    let message;
    if (error instanceof TypeError) {
      message =
        "Unable to connect to the server. Please verify the backend is running.";
    } else if (error.status === 401 || error.status === 400) {
      message = error.message || "Invalid email or password.";
    } else {
      message = error.message || "Unable to sign in right now.";
    }

    showToast(message, "error");
  } finally {
    isLoginSubmitting = false;
    if (submitBtn) {
      submitBtn.classList.remove("loading");
      submitBtn.disabled = false;
    }
  }
}
