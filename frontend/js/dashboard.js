// Realistic temporary mock project data (frontend preview only; no backend connected)
const mockProjects = [
  {
    id: 1,
    title: "Core Platform API",
    description: "Build authentication endpoints, role guards, and project CRUD services.",
    status: "In Progress",
    totalTasks: 16,
    completedTasks: 11,
    tag: "Backend",
    members: ["AK", "MR"],
  },
  {
    id: 2,
    title: "Kanban Board Experience",
    description: "Design responsive task columns, priority badges, and sprint status filters.",
    status: "In Progress",
    totalTasks: 14,
    completedTasks: 9,
    tag: "Frontend",
    members: ["JL", "SP"],
  },
  {
    id: 3,
    title: "Sprint Summary Assistant",
    description: "Draft prompt templates for AI-assisted sprint recaps and risk alerts.",
    status: "Planning",
    totalTasks: 10,
    completedTasks: 2,
    tag: "AI Module",
    members: ["AK", "JL"],
  },
  {
    id: 4,
    title: "Design System & Auth UI",
    description: "Finalize Warm White and Forest Green tokens across landing, register, and login.",
    status: "Completed",
    totalTasks: 12,
    completedTasks: 12,
    tag: "UI / UX",
    members: ["SP", "MR"],
  },
  {
    id: 5,
    title: "Mobile Notification Flow",
    description: "Implement alert preferences and deadline reminders for assigned sprint tasks.",
    status: "In Progress",
    totalTasks: 8,
    completedTasks: 5,
    tag: "Mobile",
    members: ["MR"],
  },
  {
    id: 6,
    title: "QA & Deployment Checklist",
    description: "Set up smoke tests, accessibility checks, and release verification steps.",
    status: "Planning",
    totalTasks: 9,
    completedTasks: 1,
    tag: "QA",
    members: ["AK", "SP"],
  },
];

// DOM references
const projectsGrid = document.getElementById("projects-grid");
const emptyState = document.getElementById("projects-empty");
const countLabel = document.getElementById("projects-count-label");
const searchInput = document.getElementById("project-search");
const statusFilter = document.getElementById("status-filter");
const resetFiltersBtn = document.getElementById("reset-filters-btn");

const statTotalProjects = document.getElementById("stat-total-projects");
const statTotalTasks = document.getElementById("stat-total-tasks");
const statInProgress = document.getElementById("stat-in-progress");
const statCompletedTasks = document.getElementById("stat-completed-tasks");

// Toast notification helper reusing global.css .toast styles
function showToast(message, type = "success") {
  const existing = document.querySelector(".toast");
  if (existing) {
    existing.remove();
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
  }, 3400);
}

// Map project status to CSS badge class
function getStatusClass(status) {
  if (status === "Completed") return "status-completed";
  if (status === "Planning") return "status-planning";
  return "status-in-progress";
}

// Escape dynamic text before inserting into HTML
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Recompute and update the 4 overview KPI cards
function updateOverviewStats() {
  const totalProjects = mockProjects.length;
  const totalTasks = mockProjects.reduce((sum, p) => sum + p.totalTasks, 0);
  const completedTasks = mockProjects.reduce((sum, p) => sum + p.completedTasks, 0);
  const inProgressTasks = totalTasks - completedTasks;

  statTotalProjects.textContent = totalProjects;
  statTotalTasks.textContent = totalTasks;
  statInProgress.textContent = inProgressTasks;
  statCompletedTasks.textContent = completedTasks;
}

// Render filtered project cards
function renderProjects() {
  const query = searchInput.value.trim().toLowerCase();
  const selectedStatus = statusFilter.value;

  const filtered = mockProjects.filter((project) => {
    const matchesSearch =
      project.title.toLowerCase().includes(query) ||
      project.description.toLowerCase().includes(query) ||
      project.tag.toLowerCase().includes(query);

    const matchesStatus =
      selectedStatus === "all" || project.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

  countLabel.textContent = `Showing ${filtered.length} of ${mockProjects.length} projects`;

  if (filtered.length === 0) {
    projectsGrid.innerHTML = "";
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;
  projectsGrid.innerHTML = filtered
    .map((project, index) => {
      const percent = Math.round((project.completedTasks / project.totalTasks) * 100);
      const statusClass = getStatusClass(project.status);
      const memberPills = project.members
        .map((initials) => `<span class="member-pill">${escapeHtml(initials)}</span>`)
        .join("");

      return `
        <article class="project-card" style="animation-delay: ${Math.min(index * 45, 225)}ms">
          <div class="project-card-top">
            <span class="status-badge ${statusClass}">${escapeHtml(project.status)}</span>
            <span class="project-tag">${escapeHtml(project.tag)}</span>
          </div>

          <div>
            <h3 class="project-title">${escapeHtml(project.title)}</h3>
            <p class="project-desc">${escapeHtml(project.description)}</p>
          </div>

          <div class="project-progress-block">
            <div class="progress-meta">
              <span>Progress</span>
              <span class="progress-percent">${percent}%</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width: ${percent}%"></div>
            </div>
          </div>

          <div class="project-card-footer">
            <span class="task-count">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="9 11 12 14 22 4"/>
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
              </svg>
              <span>${project.completedTasks} / ${project.totalTasks} tasks</span>
            </span>

            <div class="project-members" aria-label="Assigned members">
              ${memberPills}
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

// Live search & status filtering
searchInput.addEventListener("input", renderProjects);
statusFilter.addEventListener("change", renderProjects);

resetFiltersBtn.addEventListener("click", () => {
  searchInput.value = "";
  statusFilter.value = "all";
  renderProjects();
});

// ==========================================================================
// Mobile Sidebar Drawer & Placeholder Navigation Feedback
// ==========================================================================
const sidebar = document.getElementById("dash-sidebar");
const sidebarToggle = document.getElementById("sidebar-toggle");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");

function setSidebarOpen(isOpen) {
  sidebar.classList.toggle("is-open", isOpen);
  sidebarBackdrop.hidden = !isOpen;
  sidebarToggle.setAttribute("aria-expanded", String(isOpen));
}

if (sidebarToggle) {
  sidebarToggle.addEventListener("click", () => {
    const currentlyOpen = sidebar.classList.contains("is-open");
    setSidebarOpen(!currentlyOpen);
  });
}

if (sidebarBackdrop) {
  sidebarBackdrop.addEventListener("click", () => setSidebarOpen(false));
}

// Active state for Overview / Projects links & placeholder toast for future sections
document.querySelectorAll(".dash-nav-link").forEach((item) => {
  item.addEventListener("click", () => {
    if (item.dataset.placeholder) {
      showToast(`${item.dataset.placeholder} view will be added in a future step.`);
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

// Notification button preview feedback
const notificationBtn = document.getElementById("notification-btn");
if (notificationBtn) {
  notificationBtn.addEventListener("click", () => {
    showToast("You are viewing temporary demo project data.");
  });
}

// ==========================================================================
// Create Project Modal & Validation
// ==========================================================================
const modal = document.getElementById("create-project-modal");
const openModalBtn = document.getElementById("open-create-modal-btn");
const closeModalBtn = document.getElementById("close-modal-btn");
const cancelModalBtn = document.getElementById("cancel-modal-btn");
const createForm = document.getElementById("create-project-form");

const titleInput = document.getElementById("project-title");
const descInput = document.getElementById("project-desc");
const statusInput = document.getElementById("project-status");
const totalTasksInput = document.getElementById("project-tasks");
const completedTasksInput = document.getElementById("project-completed");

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

function clearModalErrors() {
  setFieldError(titleInput, "project-title-error", "");
  setFieldError(descInput, "project-desc-error", "");
  setFieldError(statusInput, "project-status-error", "");
  setFieldError(totalTasksInput, "project-tasks-error", "");
  setFieldError(completedTasksInput, "project-completed-error", "");
}

function openModal() {
  clearModalErrors();
  createForm.reset();
  totalTasksInput.value = "8";
  completedTasksInput.value = "0";
  modal.hidden = false;
  titleInput.focus();
}

function closeModal() {
  modal.hidden = true;
  openModalBtn.focus();
}

openModalBtn.addEventListener("click", openModal);
closeModalBtn.addEventListener("click", closeModal);
cancelModalBtn.addEventListener("click", closeModal);

modal.addEventListener("click", (event) => {
  if (event.target === modal) {
    closeModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.hidden) {
    closeModal();
  }
});

// Clear field errors live as user edits
titleInput.addEventListener("input", () => setFieldError(titleInput, "project-title-error", ""));
descInput.addEventListener("input", () => setFieldError(descInput, "project-desc-error", ""));
statusInput.addEventListener("change", () => setFieldError(statusInput, "project-status-error", ""));
totalTasksInput.addEventListener("input", () => setFieldError(totalTasksInput, "project-tasks-error", ""));
completedTasksInput.addEventListener("input", () =>
  setFieldError(completedTasksInput, "project-completed-error", "")
);

createForm.addEventListener("submit", (event) => {
  event.preventDefault();
  clearModalErrors();

  const title = titleInput.value.trim();
  const description = descInput.value.trim();
  const status = statusInput.value;
  const totalTasks = Number.parseInt(totalTasksInput.value, 10);
  const completedTasks = Number.parseInt(completedTasksInput.value, 10);

  let isValid = true;

  if (!title) {
    setFieldError(titleInput, "project-title-error", "Please enter a project title.");
    isValid = false;
  }

  if (!description) {
    setFieldError(descInput, "project-desc-error", "Please enter a short description.");
    isValid = false;
  }

  if (!status) {
    setFieldError(statusInput, "project-status-error", "Please select a project status.");
    isValid = false;
  }

  if (Number.isNaN(totalTasks) || totalTasks < 1) {
    setFieldError(totalTasksInput, "project-tasks-error", "Must be at least 1 task.");
    isValid = false;
  }

  if (Number.isNaN(completedTasks) || completedTasks < 0) {
    setFieldError(completedTasksInput, "project-completed-error", "Cannot be negative.");
    isValid = false;
  } else if (!Number.isNaN(totalTasks) && completedTasks > totalTasks) {
    setFieldError(
      completedTasksInput,
      "project-completed-error",
      "Cannot exceed total tasks."
    );
    isValid = false;
  }

  if (!isValid) {
    return;
  }

  const newProject = {
    id: Date.now(),
    title,
    description,
    status,
    totalTasks,
    completedTasks,
    tag: "New Project",
    members: ["TM"],
  };

  mockProjects.unshift(newProject);
  updateOverviewStats();
  renderProjects();
  closeModal();
  showToast(`"${title}" added to dashboard (temporary demo data).`, "success");
});

// Initial render on page load
updateOverviewStats();
renderProjects();
