// ==========================================================================
// WorkPilot Project Manager Dashboard
// Projects (/api/projects), Invitations (/api/invitations), and Tasks
// (/api/tasks/manager) are loaded from MongoDB.
// Team Overview and Deadlines remain demo data until later steps.
// ==========================================================================

let managerProjects = [];
let managerInvitations = [];
let managerTasks = [];

const demoTeamWorkload = [
  { name: "Ananya Kapoor", assigned: 18, completed: 13 },
  { name: "Shivam Parihar", assigned: 16, completed: 11 },
  { name: "Meera Rao", assigned: 19, completed: 10 },
  { name: "Jayant Verma", assigned: 16, completed: 6 },
];

const demoDeadlines = [
  {
    title: "Alert copy & reminder trigger",
    meta: "Mobile Notifications · Meera Rao",
    dateText: "Overdue (Dec 3)",
    state: "is-overdue",
  },
  {
    title: "30% Presentation Demo",
    meta: "Core Platform API · Ananya Kapoor",
    dateText: "Today (Dec 5)",
    state: "is-soon",
  },
  {
    title: "Kanban filter & mobile QA",
    meta: "Kanban Board UI · Shivam Parihar",
    dateText: "Dec 7",
    state: "",
  },
  {
    title: "Sprint 2 backlog review",
    meta: "QA & Release Checklist · Jayant Verma",
    dateText: "Dec 10",
    state: "",
  },
];

function getStatusBadgeClass(status) {
  if (status === "Completed" || status === "Accepted") return "status-completed";
  if (status === "Planning" || status === "Pending") return "status-planning";
  if (status === "Rejected" || status === "Overdue") return "status-rejected";
  if (status === "To Do") return "status-todo";
  return "status-in-progress";
}

function getPriorityBadgeClass(priority) {
  if (priority === "High") return "badge-high";
  if (priority === "Low") return "badge-low";
  return "badge-medium";
}

function formatDeadline(dateValue) {
  if (!dateValue) return "No deadline";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return "Invalid date";
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function setProjectFieldError(inputEl, errorId, message) {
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

function updateManagerStats() {
  const totalProjects = managerProjects.length;
  const totalTasks = managerTasks.length;
  const completedTasks = managerTasks.filter((t) => t.status === "Completed").length;
  const inProgressTasks = managerTasks.filter((t) => t.status === "In Progress").length;
  const todoTasks = managerTasks.filter((t) => t.status === "To Do").length;

  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };

  setText("stat-total-projects", totalProjects);
  setText("stat-total-tasks", totalTasks);
  setText("stat-completed-tasks", completedTasks);
  setText("stat-in-progress-tasks", inProgressTasks);
  setText("stat-todo-tasks", todoTasks);
}

function renderManagerProjects() {
  const searchInput = document.getElementById("manager-search");
  const statusFilter = document.getElementById("manager-status-filter");
  const grid = document.getElementById("manager-projects-grid");
  const emptyState = document.getElementById("manager-projects-empty");
  const emptyTitle = document.getElementById("manager-empty-title");
  const emptyDesc = document.getElementById("manager-empty-desc");
  const resetBtn = document.getElementById("manager-reset-filters-btn");
  const countLabel = document.getElementById("projects-count-label");

  const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
  const selectedStatus = statusFilter ? statusFilter.value : "all";

  const filtered = managerProjects.filter((project) => {
    const projectName = (project.name || "").toLowerCase();
    const projectDesc = (project.description || "").toLowerCase();
    const matchesSearch =
      projectName.includes(query) || projectDesc.includes(query);
    const matchesStatus =
      selectedStatus === "all" || project.status === selectedStatus;
    return matchesSearch && matchesStatus;
  });

  if (countLabel) {
    if (managerProjects.length === 0) {
      countLabel.textContent = "No projects created yet";
    } else {
      const noun = managerProjects.length === 1 ? "project" : "projects";
      countLabel.textContent = `Showing ${filtered.length} of ${managerProjects.length} ${noun}`;
    }
  }

  if (!grid || !emptyState) return;

  if (filtered.length === 0) {
    grid.innerHTML = "";
    emptyState.hidden = false;

    if (managerProjects.length === 0) {
      if (emptyTitle) emptyTitle.textContent = "No projects yet";
      if (emptyDesc) {
        emptyDesc.textContent =
          "Click Create Project to add your first project in WorkPilot.";
      }
      if (resetBtn) resetBtn.hidden = true;
    } else {
      if (emptyTitle) emptyTitle.textContent = "No matching projects found";
      if (emptyDesc) {
        emptyDesc.textContent =
          "Try clearing your search text or selecting another status filter.";
      }
      if (resetBtn) resetBtn.hidden = false;
    }
    return;
  }

  emptyState.hidden = true;
  grid.innerHTML = filtered
    .map((project, index) => {
      const status = project.status || "Planning";
      const statusClass = getStatusBadgeClass(status);
      const descriptionHtml = project.description
        ? `<p class="project-desc">${escapeHtml(project.description)}</p>`
        : "";

      const projectInvites = managerInvitations.filter(
        (inv) => String(inv.project) === String(project._id)
      );
      const invitesHtml =
        projectInvites.length > 0
          ? `
            <div class="project-invitations">
              <div class="project-invitations-label">Team Invitations</div>
              <ul class="invite-list">
                ${projectInvites
                  .map((inv) => {
                    const invStatus = inv.status || "Pending";
                    return `
                      <li class="invite-row">
                        <span class="invite-email" title="${escapeHtml(inv.invitedEmail)}">${escapeHtml(inv.invitedEmail)}</span>
                        <span class="status-badge ${getStatusBadgeClass(invStatus)}">${escapeHtml(invStatus)}</span>
                      </li>
                    `;
                  })
                  .join("")}
              </ul>
            </div>
          `
          : "";

      return `
        <article class="project-card" style="animation-delay: ${Math.min(index * 40, 200)}ms">
          <div class="project-card-head">
            <h3 class="project-title">${escapeHtml(project.name)}</h3>
            <span class="status-badge ${statusClass}">${escapeHtml(status)}</span>
          </div>

          ${descriptionHtml}
          ${invitesHtml}

          <div class="project-card-footer">
            <span class="task-count">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/>
                <line x1="8" y1="2" x2="8" y2="6"/>
                <line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
              <span>Deadline: ${escapeHtml(formatDeadline(project.deadline))}</span>
            </span>

            <button
              type="button"
              class="btn-outline btn-sm"
              data-invite-project-id="${escapeHtml(project._id)}"
              data-invite-project-name="${escapeHtml(project.name)}"
            >
              Add Team Member
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

async function loadManagerInvitations() {
  try {
    const data = await apiRequest("/invitations", "GET");
    managerInvitations = Array.isArray(data && data.invitations)
      ? data.invitations
      : [];
  } catch (_) {
    managerInvitations = [];
  }

  renderManagerProjects();
}

async function loadManagerProjects() {
  try {
    const data = await apiRequest("/projects", "GET");
    managerProjects = Array.isArray(data && data.projects) ? data.projects : [];
  } catch (error) {
    managerProjects = [];
    const message =
      error instanceof TypeError
        ? "Unable to connect to the server to load projects."
        : error.message || "Unable to load projects.";
    showToast(message, "error");
  }

  updateManagerStats();
  renderManagerProjects();
}

async function loadManagerTasks() {
  try {
    const data = await apiRequest("/tasks/manager", "GET");
    managerTasks = Array.isArray(data && data.tasks) ? data.tasks : [];
  } catch (error) {
    managerTasks = [];
    const message =
      error instanceof TypeError
        ? "Unable to connect to the server to load tasks."
        : error.message || "Unable to load tasks.";
    showToast(message, "error");
  }

  updateManagerStats();
  renderManagerTasks();
}

function renderManagerTasks() {
  const searchInput = document.getElementById("manager-search");
  const listEl = document.getElementById("manager-tasks-list");
  const countEl = document.getElementById("manager-tasks-count");
  if (!listEl) return;

  const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
  const filtered = managerTasks.filter((task) => {
    const title = (task.title || "").toLowerCase();
    const projectName = (task.project && task.project.name ? task.project.name : "").toLowerCase();
    const assigneeName = (
      task.assignedTo && task.assignedTo.name ? task.assignedTo.name : ""
    ).toLowerCase();
    const desc = (task.description || "").toLowerCase();
    return (
      title.includes(query) ||
      projectName.includes(query) ||
      assigneeName.includes(query) ||
      desc.includes(query)
    );
  });

  if (countEl) {
    const noun = managerTasks.length === 1 ? "task" : "tasks";
    countEl.textContent =
      managerTasks.length === filtered.length
        ? `${managerTasks.length} ${noun}`
        : `Showing ${filtered.length} of ${managerTasks.length} ${noun}`;
  }

  if (managerTasks.length === 0) {
    listEl.innerHTML = `<li class="kanban-empty">No tasks created yet. Click + Create Task to assign work to a team member.</li>`;
    return;
  }

  if (filtered.length === 0) {
    listEl.innerHTML = `<li class="kanban-empty">No tasks match your search.</li>`;
    return;
  }

  listEl.innerHTML = filtered
    .map((task) => {
      const projectName = task.project && task.project.name ? task.project.name : "Project";
      const assigneeName =
        task.assignedTo && task.assignedTo.name
          ? task.assignedTo.name
          : task.assignedTo && task.assignedTo.email
            ? task.assignedTo.email
            : "Unassigned";
      const descHtml = task.description
        ? `<p class="task-row-desc">${escapeHtml(task.description)}</p>`
        : "";

      return `
      <li class="task-row">
        <div class="task-row-main">
          <div class="task-row-title">${escapeHtml(task.title)}</div>
          ${descHtml}
          <div class="task-row-meta">
            <span>${escapeHtml(projectName)}</span>
            <span>&middot;</span>
            <span>Assigned to ${escapeHtml(assigneeName)}</span>
            <span>&middot;</span>
            <span>Due ${escapeHtml(formatDeadline(task.deadline))}</span>
          </div>
        </div>
        <div class="task-row-badges">
          <span class="${getPriorityBadgeClass(task.priority)}">${escapeHtml(task.priority)}</span>
          <span class="status-badge ${getStatusBadgeClass(task.status)}">${escapeHtml(task.status)}</span>
        </div>
      </li>
    `;
    })
    .join("");
}

function renderTeamWorkload() {
  const container = document.getElementById("manager-team-workload");
  if (!container) return;

  container.innerHTML = demoTeamWorkload
    .map((member) => {
      const pct =
        member.assigned > 0
          ? Math.round((member.completed / member.assigned) * 100)
          : 0;

      return `
        <div class="workload-item">
          <div class="workload-top">
            <span class="workload-name">${escapeHtml(member.name)}</span>
            <span class="workload-stats">${member.assigned} tasks &middot; ${pct}% done</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderDeadlines() {
  const listEl = document.getElementById("manager-deadlines-list");
  if (!listEl) return;

  listEl.innerHTML = demoDeadlines
    .map(
      (item) => `
      <li class="deadline-item">
        <div>
          <div class="deadline-title">${escapeHtml(item.title)}</div>
          <div class="deadline-sub">${escapeHtml(item.meta)}</div>
        </div>
        <span class="deadline-date ${escapeHtml(item.state)}">${escapeHtml(item.dateText)}</span>
      </li>
    `
    )
    .join("");
}

function initManagerFilters() {
  const searchInput = document.getElementById("manager-search");
  const statusFilter = document.getElementById("manager-status-filter");
  const resetBtn = document.getElementById("manager-reset-filters-btn");

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      renderManagerProjects();
      renderManagerTasks();
    });
  }

  if (statusFilter) {
    statusFilter.addEventListener("change", renderManagerProjects);
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      if (searchInput) searchInput.value = "";
      if (statusFilter) statusFilter.value = "all";
      renderManagerProjects();
      renderManagerTasks();
    });
  }
}

function initCreateProjectModal() {
  const modal = document.getElementById("create-project-modal");
  const openModalBtn = document.getElementById("open-create-modal-btn");
  const closeModalBtn = document.getElementById("close-modal-btn");
  const cancelModalBtn = document.getElementById("cancel-modal-btn");
  const createForm = document.getElementById("create-project-form");
  const saveBtn = document.getElementById("save-project-btn");

  const nameInput = document.getElementById("project-name");
  const descInput = document.getElementById("project-desc");
  const deadlineInput = document.getElementById("project-deadline");

  if (!modal || !openModalBtn || !createForm) return;

  let isCreatingProject = false;

  function clearModalErrors() {
    setProjectFieldError(nameInput, "project-name-error", "");
    setProjectFieldError(descInput, "project-desc-error", "");
    setProjectFieldError(deadlineInput, "project-deadline-error", "");
  }

  function openModal() {
    clearModalErrors();
    createForm.reset();
    modal.hidden = false;
    if (nameInput) nameInput.focus();
  }

  function closeModal() {
    modal.hidden = true;
    openModalBtn.focus();
  }

  openModalBtn.addEventListener("click", openModal);
  if (closeModalBtn) closeModalBtn.addEventListener("click", closeModal);
  if (cancelModalBtn) cancelModalBtn.addEventListener("click", closeModal);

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

  if (nameInput) {
    nameInput.addEventListener("input", () =>
      setProjectFieldError(nameInput, "project-name-error", "")
    );
  }
  if (descInput) {
    descInput.addEventListener("input", () =>
      setProjectFieldError(descInput, "project-desc-error", "")
    );
  }
  if (deadlineInput) {
    deadlineInput.addEventListener("input", () =>
      setProjectFieldError(deadlineInput, "project-deadline-error", "")
    );
  }

  createForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (isCreatingProject || (saveBtn && saveBtn.disabled)) {
      return;
    }

    clearModalErrors();

    const name = nameInput ? nameInput.value.trim() : "";
    const description = descInput ? descInput.value.trim() : "";
    const deadline = deadlineInput ? deadlineInput.value.trim() : "";

    let isValid = true;

    if (!name) {
      setProjectFieldError(
        nameInput,
        "project-name-error",
        "Please enter a project name."
      );
      isValid = false;
    }

    if (!deadline) {
      setProjectFieldError(
        deadlineInput,
        "project-deadline-error",
        "Please select a deadline."
      );
      isValid = false;
    } else {
      const parsedDate = new Date(deadline);
      if (Number.isNaN(parsedDate.getTime())) {
        setProjectFieldError(
          deadlineInput,
          "project-deadline-error",
          "Please enter a valid deadline date."
        );
        isValid = false;
      }
    }

    if (!isValid) {
      showToast("Please fix the highlighted fields.", "error");
      return;
    }

    isCreatingProject = true;
    if (saveBtn) {
      saveBtn.classList.add("loading");
      saveBtn.disabled = true;
    }

    try {
      const result = await apiRequest("/projects", "POST", {
        name,
        description,
        deadline,
      });

      createForm.reset();
      closeModal();
      await loadManagerProjects();
      showToast(
        (result && result.message) || "Project created successfully.",
        "success"
      );
    } catch (error) {
      const message =
        error instanceof TypeError
          ? "Unable to connect to the server. Please verify the backend is running."
          : error.message || "Failed to create project.";
      showToast(message, "error");
    } finally {
      isCreatingProject = false;
      if (saveBtn) {
        saveBtn.classList.remove("loading");
        saveBtn.disabled = false;
      }
    }
  });
}

function initInviteMemberModal() {
  const modal = document.getElementById("invite-member-modal");
  const projectsGrid = document.getElementById("manager-projects-grid");
  const closeBtn = document.getElementById("close-invite-modal-btn");
  const cancelBtn = document.getElementById("cancel-invite-modal-btn");
  const inviteForm = document.getElementById("invite-member-form");
  const sendBtn = document.getElementById("send-invite-btn");
  const projectNameEl = document.getElementById("invite-project-name");
  const emailInput = document.getElementById("invite-email");
  const linkBox = document.getElementById("invite-link-box");
  const generatedLinkInput = document.getElementById("invite-generated-link");
  const copyLinkBtn = document.getElementById("copy-invite-link-btn");

  if (!modal || !projectsGrid || !inviteForm) return;

  let selectedProjectId = "";
  let lastTriggerBtn = null;
  let isSendingInvite = false;

  function resetLinkBox() {
    if (linkBox) linkBox.hidden = true;
    if (generatedLinkInput) generatedLinkInput.value = "";
    if (copyLinkBtn) copyLinkBtn.textContent = "Copy Link";
  }

  function openInviteModal(projectId, projectName, triggerEl) {
    selectedProjectId = projectId;
    lastTriggerBtn = triggerEl || null;
    if (projectNameEl) {
      projectNameEl.textContent = projectName || "Selected Project";
    }
    setProjectFieldError(emailInput, "invite-email-error", "");
    inviteForm.reset();
    resetLinkBox();
    modal.hidden = false;
    if (emailInput) emailInput.focus();
  }

  function closeInviteModal() {
    modal.hidden = true;
    selectedProjectId = "";
    resetLinkBox();
    if (lastTriggerBtn && typeof lastTriggerBtn.focus === "function") {
      lastTriggerBtn.focus();
    }
  }

  projectsGrid.addEventListener("click", (event) => {
    const inviteBtn = event.target.closest("[data-invite-project-id]");
    if (!inviteBtn) return;
    openInviteModal(
      inviteBtn.dataset.inviteProjectId,
      inviteBtn.dataset.inviteProjectName,
      inviteBtn
    );
  });

  if (closeBtn) closeBtn.addEventListener("click", closeInviteModal);
  if (cancelBtn) cancelBtn.addEventListener("click", closeInviteModal);

  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeInviteModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) {
      closeInviteModal();
    }
  });

  if (emailInput) {
    emailInput.addEventListener("input", () =>
      setProjectFieldError(emailInput, "invite-email-error", "")
    );
  }

  if (copyLinkBtn && generatedLinkInput) {
    copyLinkBtn.addEventListener("click", async () => {
      const link = generatedLinkInput.value;
      if (!link) return;

      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          await navigator.clipboard.writeText(link);
        } else {
          generatedLinkInput.focus();
          generatedLinkInput.select();
          document.execCommand("copy");
        }
        copyLinkBtn.textContent = "Copied!";
        showToast("Invitation link copied to clipboard.", "success");
      } catch (_) {
        generatedLinkInput.focus();
        generatedLinkInput.select();
        showToast("Please copy the selected invitation link.", "error");
      }
    });
  }

  inviteForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (isSendingInvite || (sendBtn && sendBtn.disabled)) {
      return;
    }

    setProjectFieldError(emailInput, "invite-email-error", "");
    resetLinkBox();

    const email = emailInput ? emailInput.value.trim() : "";
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      setProjectFieldError(
        emailInput,
        "invite-email-error",
        "Please enter a valid team member email."
      );
      showToast("Please enter a valid email address.", "error");
      return;
    }

    isSendingInvite = true;
    if (sendBtn) {
      sendBtn.classList.add("loading");
      sendBtn.disabled = true;
    }

    try {
      const result = await apiRequest("/invitations", "POST", {
        projectId: selectedProjectId,
        email,
      });

      if (generatedLinkInput && result && result.invitationLink) {
        generatedLinkInput.value = result.invitationLink;
      }
      if (linkBox) {
        linkBox.hidden = false;
      }

      inviteForm.reset();
      await loadManagerInvitations();
      showToast(
        (result && result.message) || "Invitation link generated.",
        "success"
      );
    } catch (error) {
      const message =
        error instanceof TypeError
          ? "Unable to connect to the server. Please verify the backend is running."
          : error.message || "Failed to create invitation.";
      setProjectFieldError(emailInput, "invite-email-error", message);
      showToast(message, "error");
    } finally {
      isSendingInvite = false;
      if (sendBtn) {
        sendBtn.classList.remove("loading");
        sendBtn.disabled = false;
      }
    }
  });
}

function initCreateTaskModal() {
  const modal = document.getElementById("create-task-modal");
  const openBtn = document.getElementById("open-create-task-modal-btn");
  const closeBtn = document.getElementById("close-task-modal-btn");
  const cancelBtn = document.getElementById("cancel-task-modal-btn");
  const taskForm = document.getElementById("create-task-form");
  const saveBtn = document.getElementById("save-task-btn");

  const titleInput = document.getElementById("task-title");
  const descInput = document.getElementById("task-desc");
  const projectSelect = document.getElementById("task-project");
  const assigneeSelect = document.getElementById("task-assignee");
  const memberHint = document.getElementById("task-member-hint");
  const prioritySelect = document.getElementById("task-priority");
  const deadlineInput = document.getElementById("task-deadline");

  if (!modal || !openBtn || !taskForm) return;

  let isCreatingTask = false;

  function clearTaskErrors() {
    setProjectFieldError(titleInput, "task-title-error", "");
    setProjectFieldError(descInput, "task-desc-error", "");
    setProjectFieldError(projectSelect, "task-project-error", "");
    setProjectFieldError(assigneeSelect, "task-assignee-error", "");
    setProjectFieldError(prioritySelect, "task-priority-error", "");
    setProjectFieldError(deadlineInput, "task-deadline-error", "");
  }

  function populateAssigneeOptions(projectId) {
    if (!assigneeSelect) return;

    const selectedProject = managerProjects.find((p) => p._id === projectId);
    const members =
      selectedProject && Array.isArray(selectedProject.members)
        ? selectedProject.members
        : [];

    if (!projectId) {
      assigneeSelect.innerHTML = `<option value="">Select a project first</option>`;
      assigneeSelect.disabled = true;
      if (memberHint) memberHint.hidden = true;
      return;
    }

    if (members.length === 0) {
      assigneeSelect.innerHTML = `<option value="">No accepted team members</option>`;
      assigneeSelect.disabled = true;
      if (memberHint) memberHint.hidden = false;
      return;
    }

    assigneeSelect.disabled = false;
    if (memberHint) memberHint.hidden = true;
    assigneeSelect.innerHTML =
      `<option value="">Select team member</option>` +
      members
        .map((member) => {
          const label = member.email
            ? `${member.name} (${member.email})`
            : member.name || "Team Member";
          return `<option value="${escapeHtml(member._id)}">${escapeHtml(label)}</option>`;
        })
        .join("");
  }

  function populateProjectOptions() {
    if (!projectSelect) return;

    if (managerProjects.length === 0) {
      projectSelect.innerHTML = `<option value="">No projects available</option>`;
      projectSelect.disabled = true;
      populateAssigneeOptions("");
      return;
    }

    projectSelect.disabled = false;
    projectSelect.innerHTML =
      `<option value="">Select project</option>` +
      managerProjects
        .map(
          (project) =>
            `<option value="${escapeHtml(project._id)}">${escapeHtml(project.name)}</option>`
        )
        .join("");

    populateAssigneeOptions(projectSelect.value);
  }

  function openTaskModal() {
    clearTaskErrors();
    taskForm.reset();
    if (prioritySelect) prioritySelect.value = "Medium";
    populateProjectOptions();
    modal.hidden = false;
    if (titleInput) titleInput.focus();
  }

  function closeTaskModal() {
    modal.hidden = true;
    openBtn.focus();
  }

  openBtn.addEventListener("click", openTaskModal);
  if (closeBtn) closeBtn.addEventListener("click", closeTaskModal);
  if (cancelBtn) cancelBtn.addEventListener("click", closeTaskModal);

  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeTaskModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) {
      closeTaskModal();
    }
  });

  if (projectSelect) {
    projectSelect.addEventListener("change", () => {
      setProjectFieldError(projectSelect, "task-project-error", "");
      setProjectFieldError(assigneeSelect, "task-assignee-error", "");
      populateAssigneeOptions(projectSelect.value);
    });
  }

  if (titleInput) {
    titleInput.addEventListener("input", () =>
      setProjectFieldError(titleInput, "task-title-error", "")
    );
  }
  if (descInput) {
    descInput.addEventListener("input", () =>
      setProjectFieldError(descInput, "task-desc-error", "")
    );
  }
  if (assigneeSelect) {
    assigneeSelect.addEventListener("change", () =>
      setProjectFieldError(assigneeSelect, "task-assignee-error", "")
    );
  }
  if (deadlineInput) {
    deadlineInput.addEventListener("input", () =>
      setProjectFieldError(deadlineInput, "task-deadline-error", "")
    );
  }

  taskForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (isCreatingTask || (saveBtn && saveBtn.disabled)) {
      return;
    }

    clearTaskErrors();

    const title = titleInput ? titleInput.value.trim() : "";
    const description = descInput ? descInput.value.trim() : "";
    const projectId = projectSelect ? projectSelect.value.trim() : "";
    const assignedTo = assigneeSelect ? assigneeSelect.value.trim() : "";
    const priority = prioritySelect ? prioritySelect.value : "Medium";
    const deadline = deadlineInput ? deadlineInput.value.trim() : "";

    let isValid = true;

    if (!title) {
      setProjectFieldError(titleInput, "task-title-error", "Please enter a task title.");
      isValid = false;
    }

    if (!projectId) {
      setProjectFieldError(
        projectSelect,
        "task-project-error",
        "Please select a project."
      );
      isValid = false;
    } else {
      const selectedProject = managerProjects.find((p) => p._id === projectId);
      const members =
        selectedProject && Array.isArray(selectedProject.members)
          ? selectedProject.members
          : [];
      if (members.length === 0) {
        setProjectFieldError(
          assigneeSelect,
          "task-assignee-error",
          "Add a team member before assigning tasks."
        );
        isValid = false;
      } else if (!assignedTo) {
        setProjectFieldError(
          assigneeSelect,
          "task-assignee-error",
          "Please select a team member."
        );
        isValid = false;
      }
    }

    if (!deadline) {
      setProjectFieldError(
        deadlineInput,
        "task-deadline-error",
        "Please select a deadline."
      );
      isValid = false;
    } else {
      const parsedDate = new Date(deadline);
      if (Number.isNaN(parsedDate.getTime())) {
        setProjectFieldError(
          deadlineInput,
          "task-deadline-error",
          "Please enter a valid deadline date."
        );
        isValid = false;
      }
    }

    if (!isValid) {
      showToast("Please fix the highlighted task fields.", "error");
      return;
    }

    isCreatingTask = true;
    if (saveBtn) {
      saveBtn.classList.add("loading");
      saveBtn.disabled = true;
    }

    try {
      const result = await apiRequest("/tasks", "POST", {
        title,
        description,
        projectId,
        assignedTo,
        priority,
        deadline,
      });

      taskForm.reset();
      closeTaskModal();
      await loadManagerTasks();
      showToast(
        (result && result.message) || "Task created successfully.",
        "success"
      );
    } catch (error) {
      const message =
        error instanceof TypeError
          ? "Unable to connect to the server. Please verify the backend is running."
          : error.message || "Failed to create task.";
      showToast(message, "error");
    } finally {
      isCreatingTask = false;
      if (saveBtn) {
        saveBtn.classList.remove("loading");
        saveBtn.disabled = false;
      }
    }
  });
}

(async function initManagerDashboard() {
  const user = await protectDashboard("manager");
  if (!user) return;

  renderManagerTasks();
  renderTeamWorkload();
  renderDeadlines();
  initManagerFilters();
  initCreateProjectModal();
  initInviteMemberModal();
  initCreateTaskModal();
  await Promise.all([
    loadManagerProjects(),
    loadManagerInvitations(),
    loadManagerTasks(),
  ]);
})();
