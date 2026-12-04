// ==========================================================================
// WorkPilot Team Member Dashboard
// Tasks are loaded from MongoDB (/api/tasks/member) and status updates persist
// via PATCH /api/tasks/:id/status.
// ==========================================================================

let memberTasks = [];

const demoMemberProjects = [
  {
    title: "Kanban Board UI",
    status: "In Progress",
    totalTasks: 14,
    completedTasks: 9,
  },
  {
    title: "Core Platform API",
    status: "In Progress",
    totalTasks: 16,
    completedTasks: 11,
  },
  {
    title: "Design System & Auth",
    status: "Completed",
    totalTasks: 12,
    completedTasks: 12,
  },
];

function getMemberStatusClass(status, isOverdue = false) {
  if (isOverdue && status !== "Completed") return "status-overdue";
  if (status === "Completed") return "status-completed";
  if (status === "To Do") return "status-todo";
  if (status === "Planning") return "status-planning";
  return "status-in-progress";
}

function getMemberPriorityClass(priority) {
  if (priority === "High") return "badge-high";
  if (priority === "Low") return "badge-low";
  return "badge-medium";
}

function formatMemberDeadline(dateValue) {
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

function getMemberProjectName(task) {
  if (task && task.project && task.project.name) {
    return task.project.name;
  }
  return "Project";
}

function isMemberTaskOverdue(task) {
  if (!task || !task.deadline || task.status === "Completed") return false;
  const parsed = new Date(task.deadline);
  if (Number.isNaN(parsed.getTime())) return false;
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const dueUtc = Date.UTC(
    parsed.getUTCFullYear(),
    parsed.getUTCMonth(),
    parsed.getUTCDate()
  );
  return dueUtc < todayUtc;
}

function updateMemberStats() {
  const total = memberTasks.length;
  const todo = memberTasks.filter((t) => t.status === "To Do").length;
  const inProgress = memberTasks.filter((t) => t.status === "In Progress").length;
  const completed = memberTasks.filter((t) => t.status === "Completed").length;

  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };

  setText("stat-my-total", total);
  setText("stat-my-todo", todo);
  setText("stat-my-progress", inProgress);
  setText("stat-my-completed", completed);
}

function renderMemberDeadlines() {
  const listEl = document.getElementById("member-deadlines-list");
  if (!listEl) return;

  const openTasks = memberTasks
    .filter((t) => t.status !== "Completed")
    .slice()
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

  if (memberTasks.length === 0) {
    listEl.innerHTML = `<li class="kanban-empty">No assigned tasks yet.</li>`;
    return;
  }

  if (openTasks.length === 0) {
    listEl.innerHTML = `<li class="kanban-empty">All assigned tasks are completed.</li>`;
    return;
  }

  listEl.innerHTML = openTasks
    .slice(0, 4)
    .map((task) => {
      const dueLabel = formatMemberDeadline(task.deadline);
      const overdue = isMemberTaskOverdue(task);
      const dateClass = overdue ? "is-overdue" : "";
      const dateText = overdue ? `Overdue (${dueLabel})` : dueLabel;

      return `
        <li class="deadline-item">
          <div>
            <div class="deadline-title">${escapeHtml(task.title)}</div>
            <div class="deadline-sub">${escapeHtml(getMemberProjectName(task))} &middot; ${escapeHtml(task.priority)} priority</div>
          </div>
          <span class="deadline-date ${dateClass}">${escapeHtml(dateText)}</span>
        </li>
      `;
    })
    .join("");
}

function buildStatusOptions(currentStatus) {
  return ["To Do", "In Progress", "Completed"]
    .map(
      (status) =>
        `<option value="${status}" ${currentStatus === status ? "selected" : ""}>${status}</option>`
    )
    .join("");
}

async function handleMemberStatusChange(selectEl) {
  const taskId = selectEl.dataset.taskId;
  const nextStatus = selectEl.value;
  const target = memberTasks.find((t) => t._id === taskId);
  if (!target) return;

  const previousStatus = target.status;
  if (nextStatus === previousStatus) return;

  const matchingSelects = document.querySelectorAll(
    `[data-task-id="${taskId}"]`
  );
  matchingSelects.forEach((el) => {
    el.disabled = true;
  });

  try {
    const result = await apiRequest(`/tasks/${taskId}/status`, "PATCH", {
      status: nextStatus,
    });
    target.status =
      result && result.task && result.task.status
        ? result.task.status
        : nextStatus;
    refreshMemberDashboard();
    showToast(
      `"${target.title}" moved to ${target.status}.`,
      "success"
    );
  } catch (error) {
    selectEl.value = previousStatus;
    matchingSelects.forEach((el) => {
      el.value = previousStatus;
      el.disabled = false;
    });
    const message =
      error instanceof TypeError
        ? "Unable to connect to the server to update status."
        : error.message || "Failed to update task status.";
    showToast(message, "error");
  }
}

function bindTaskStatusSelects(container, selector) {
  if (!container) return;
  container.querySelectorAll(selector).forEach((select) => {
    select.addEventListener("change", (event) => {
      handleMemberStatusChange(event.target);
    });
  });
}

function renderAssignedTasks() {
  const searchInput = document.getElementById("member-search");
  const statusFilter = document.getElementById("member-status-filter");
  const listEl = document.getElementById("member-tasks-list");
  const countEl = document.getElementById("member-tasks-count");
  if (!listEl) return;

  const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
  const selectedStatus = statusFilter ? statusFilter.value : "all";

  const filtered = memberTasks.filter((task) => {
    const projectName = getMemberProjectName(task).toLowerCase();
    const title = (task.title || "").toLowerCase();
    const desc = (task.description || "").toLowerCase();
    const matchesSearch =
      title.includes(query) ||
      projectName.includes(query) ||
      desc.includes(query);
    const matchesStatus =
      selectedStatus === "all" || task.status === selectedStatus;
    return matchesSearch && matchesStatus;
  });

  if (countEl) {
    if (memberTasks.length === 0) {
      countEl.textContent = "No tasks assigned yet";
    } else {
      const noun = memberTasks.length === 1 ? "task" : "tasks";
      countEl.textContent = `Showing ${filtered.length} of ${memberTasks.length} ${noun}`;
    }
  }

  if (memberTasks.length === 0) {
    listEl.innerHTML = `<li class="kanban-empty">No tasks assigned to you yet. Tasks assigned by your project manager will appear here.</li>`;
    return;
  }

  if (filtered.length === 0) {
    listEl.innerHTML = `<li class="kanban-empty">No assigned tasks match your filter.</li>`;
    return;
  }

  listEl.innerHTML = filtered
    .map((task) => {
      const isOverdueOpen = isMemberTaskOverdue(task);
      const statusText = isOverdueOpen ? `${task.status} (Overdue)` : task.status;
      const projectName = getMemberProjectName(task);
      const dueLabel = formatMemberDeadline(task.deadline);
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
              <span>Due ${escapeHtml(dueLabel)}</span>
            </div>
          </div>
          <div class="task-row-badges">
            <span class="${getMemberPriorityClass(task.priority)}">${escapeHtml(task.priority)}</span>
            <span class="status-badge ${getMemberStatusClass(task.status, isOverdueOpen)}">${escapeHtml(statusText)}</span>
            <select
              class="task-status-select"
              data-task-id="${escapeHtml(task._id)}"
              aria-label="Update status for ${escapeHtml(task.title)}"
            >
              ${buildStatusOptions(task.status)}
            </select>
          </div>
        </li>
      `;
    })
    .join("");

  bindTaskStatusSelects(listEl, ".task-status-select");
}

function renderKanbanBoard() {
  const searchInput = document.getElementById("member-search");
  const query = searchInput ? searchInput.value.trim().toLowerCase() : "";

  const matching = memberTasks.filter(
    (task) =>
      (task.title || "").toLowerCase().includes(query) ||
      getMemberProjectName(task).toLowerCase().includes(query)
  );

  const columns = [
    { status: "To Do", containerId: "kanban-col-todo", countId: "kanban-count-todo" },
    { status: "In Progress", containerId: "kanban-col-progress", countId: "kanban-count-progress" },
    { status: "Completed", containerId: "kanban-col-completed", countId: "kanban-count-completed" },
  ];

  columns.forEach((col) => {
    const colTasks = matching.filter((t) => t.status === col.status);
    const container = document.getElementById(col.containerId);
    const countEl = document.getElementById(col.countId);

    if (countEl) {
      countEl.textContent = colTasks.length;
    }
    if (!container) return;

    if (colTasks.length === 0) {
      container.innerHTML = `<div class="kanban-empty">No tasks in ${escapeHtml(col.status)}</div>`;
      return;
    }

    container.innerHTML = colTasks
      .map((task) => {
        const isOverdueOpen = isMemberTaskOverdue(task);
        const dueClass = isOverdueOpen ? "is-overdue" : "";
        const dueLabel = formatMemberDeadline(task.deadline);
        const dueText = isOverdueOpen
          ? `Overdue (${dueLabel})`
          : `Due ${dueLabel}`;

        return `
          <article class="kanban-card">
            <div class="kanban-card-top">
              <span class="project-tag">${escapeHtml(getMemberProjectName(task))}</span>
              <span class="${getMemberPriorityClass(task.priority)}">${escapeHtml(task.priority)}</span>
            </div>
            <h3 class="kanban-card-title">${escapeHtml(task.title)}</h3>
            <div class="kanban-card-foot">
              <span class="kanban-due ${dueClass}">${escapeHtml(dueText)}</span>
              <select
                class="kanban-status-select"
                data-task-id="${escapeHtml(task._id)}"
                aria-label="Move ${escapeHtml(task.title)} to status"
              >
                ${buildStatusOptions(task.status)}
              </select>
            </div>
          </article>
        `;
      })
      .join("");
  });

  bindTaskStatusSelects(document.getElementById("kanban-section"), ".kanban-status-select");
}

async function loadMemberTasks() {
  try {
    const data = await apiRequest("/tasks/member", "GET");
    memberTasks = Array.isArray(data && data.tasks) ? data.tasks : [];
  } catch (error) {
    memberTasks = [];
    const message =
      error instanceof TypeError
        ? "Unable to connect to the server to load tasks."
        : error.message || "Unable to load assigned tasks.";
    showToast(message, "error");
  }

  refreshMemberDashboard();
}

function renderMemberProjects() {
  const grid = document.getElementById("member-projects-grid");
  if (!grid) return;

  grid.innerHTML = demoMemberProjects
    .map((project, index) => {
      const percent =
        project.totalTasks > 0
          ? Math.round((project.completedTasks / project.totalTasks) * 100)
          : 0;
      const statusClass = getMemberStatusClass(project.status);

      return `
        <article class="project-card" style="animation-delay: ${Math.min(index * 40, 200)}ms">
          <div class="project-card-head">
            <h3 class="project-title">${escapeHtml(project.title)}</h3>
            <span class="status-badge ${statusClass}">${escapeHtml(project.status)}</span>
          </div>
          <div class="project-progress-block">
            <div class="progress-meta">
              <span>${project.completedTasks} / ${project.totalTasks} tasks</span>
              <span class="progress-percent">${percent}%</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width: ${percent}%"></div>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function refreshMemberDashboard() {
  updateMemberStats();
  renderMemberDeadlines();
  renderAssignedTasks();
  renderKanbanBoard();
}

function initMemberFilters() {
  const searchInput = document.getElementById("member-search");
  const statusFilter = document.getElementById("member-status-filter");

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      renderAssignedTasks();
      renderKanbanBoard();
    });
  }

  if (statusFilter) {
    statusFilter.addEventListener("change", renderAssignedTasks);
  }
}

(async function initMemberDashboard() {
  const user = await protectDashboard("member");
  if (!user) return;

  renderMemberProjects();
  initMemberFilters();
  await loadMemberTasks();
})();
