"use strict";

/* =========================================
   TYPEDESK ADMIN PANEL
   Secure API: Supabase Edge Function
========================================= */

const CONFIG = window.TYPEDESK_SUPABASE_CONFIG;

const API_URL =
  "https://jagkiixdmuyitqvnpmbp.supabase.co/functions/v1/typedes-admin-api";

let supabaseClient = null;
let currentSession = null;

let usersData = [];
let tasksData = [];
let passagesData = [];
let rewardsData = [];
let withdrawalsData = [];

let modalType = "";
let editingRecord = null;
let loading = false;

const $ = (id) => document.getElementById(id);

const pageInfo = {
  overview: ["Overview", "Manage your TypeDesk platform."],
  users: ["Users", "View registered TypeDesk accounts."],
  tasks: ["Typing Tasks", "Manage typing challenges."],
  passages: ["Research Papers", "Manage company research reading and typing content."],
  rewards: ["Rewards", "Manage the rewards catalogue."],
  withdrawals: ["Withdrawals", "Review user withdrawal requests."]
};

/* =========================================
   SECURITY HELPERS
========================================= */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function showStatus(message, type = "info") {
  const element = $("adminStatus");

  if (!element) return;

  element.textContent = message;
  element.className = "admin-status show " + type;
}

function hideStatus() {
  const element = $("adminStatus");

  if (element) {
    element.className = "admin-status";
    element.textContent = "";
  }
}

function setLoading(elementId, message = "Loading...") {
  const element = $(elementId);

  if (element) {
    element.innerHTML =
      `<tr><td colspan="8" class="admin-empty">${escapeHTML(message)}</td></tr>`;
  }
}

/* =========================================
   SUPABASE INITIALIZATION
========================================= */

function initializeSupabase() {
  if (!CONFIG || !CONFIG.url || !CONFIG.publishableKey) {
    throw new Error("Supabase configuration missing.");
  }

  if (!window.supabase || !window.supabase.createClient) {
    throw new Error("Supabase library failed to load.");
  }

  supabaseClient = window.supabase.createClient(
    CONFIG.url,
    CONFIG.publishableKey,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    }
  );
}

/* =========================================
   AUTHENTICATION
========================================= */

async function checkAuthentication() {
  const { data, error } =
    await supabaseClient.auth.getSession();

  if (error || !data.session) {
    window.location.replace("login.html");
    return false;
  }

  currentSession = data.session;

  $("adminEmail").textContent =
    currentSession.user.email || "Administrator";

  return true;
}

async function logout() {
  const confirmed = window.confirm(
    "Are you sure you want to logout?"
  );

  if (!confirmed) return;

  await supabaseClient.auth.signOut();

  window.location.replace("login.html");
}

/* =========================================
   ADMIN API CONNECTION
========================================= */

async function adminAPI(action, record = {}) {
  if (!currentSession) {
    throw new Error("Your session has expired. Please login again.");
  }

  const response = await fetch(API_URL, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + currentSession.access_token,
      "apikey": CONFIG.publishableKey
    },

    body: JSON.stringify({
      action,
      ...record
    })
  });

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error("Invalid server response.");
  }

  if (response.status === 401) {
    await supabaseClient.auth.signOut();
    window.location.replace("login.html");
    throw new Error("Session expired. Please login again.");
  }

  if (response.status === 403) {
    throw new Error(
      "Admin access denied. Your account is not authorized."
    );
  }

  if (!response.ok) {
    throw new Error(
      result.error || "Admin request failed."
    );
  }

  return result;
}

/* =========================================
   NAVIGATION
========================================= */

function openView(viewName) {
  if (!pageInfo[viewName]) return;

  document.querySelectorAll(".admin-view")
    .forEach((view) => view.classList.remove("active"));

  document.querySelectorAll(".admin-nav button")
    .forEach((button) => button.classList.remove("active"));

  const view = $("view-" + viewName);

  if (view) view.classList.add("active");

  const navButton = document.querySelector(
    `.admin-nav button[data-view="${viewName}"]`
  );

  if (navButton) navButton.classList.add("active");

  $("pageTitle").textContent = pageInfo[viewName][0];
  $("pageSubtitle").textContent = pageInfo[viewName][1];

  hideStatus();

  loadView(viewName);
}

async function loadView(viewName) {
  try {
    if (viewName === "overview") await loadOverview();
    if (viewName === "users") await loadUsers();
    if (viewName === "tasks") await loadTasks();
    if (viewName === "passages") await loadPassages();
    if (viewName === "rewards") await loadRewards();
    if (viewName === "withdrawals") await loadWithdrawals();
  } catch (error) {
    showStatus(error.message, "error");
  }
}

/* =========================================
   OVERVIEW
========================================= */

async function loadOverview() {
  const result = await adminAPI("overview");
  const data = result.overview || {};

  $("totalUsers").textContent =
    data.totalUsers ?? 0;

  $("totalTasks").textContent =
    data.totalTasks ?? 0;

  $("totalPassages").textContent =
    data.totalPassages ?? 0;

  $("totalWithdrawals").textContent =
    data.pendingWithdrawals ?? 0;

  $("overviewContent").innerHTML = `
    <div class="admin-stats">

      <div class="admin-stat">
        <span class="admin-stat-label">Total Typing Results</span>
        <strong class="admin-stat-value">
          ${Number(data.totalResults || 0).toLocaleString("en-IN")}
        </strong>
      </div>

      <div class="admin-stat">
        <span class="admin-stat-label">Active Rewards</span>
        <strong class="admin-stat-value">
          ${Number(data.activeRewards || 0).toLocaleString("en-IN")}
        </strong>
      </div>

      <div class="admin-stat">
        <span class="admin-stat-label">Active Users Today</span>
        <strong class="admin-stat-value">
          ${Number(data.activeUsersToday || 0).toLocaleString("en-IN")}
        </strong>
      </div>

      <div class="admin-stat">
        <span class="admin-stat-label">Results Last 7 Days</span>
        <strong class="admin-stat-value">
          ${Number(data.resultsLast7Days || 0).toLocaleString("en-IN")}
        </strong>
      </div>

    </div>
  `;
}

/* =========================================
   USERS
========================================= */

async function loadUsers() {
  setLoading("usersTable", "Loading users...");

  const result = await adminAPI("users", {
    page: 1,
    perPage: 100
  });

  usersData = result.users || [];

  renderUsers();
}

function renderUsers() {
  const search = ($("userSearch").value || "")
    .toLowerCase()
    .trim();

  const filtered = usersData.filter((user) => {
    const name = user.profile?.full_name || "";
    const email = user.email || "";

    return (
      name.toLowerCase().includes(search) ||
      email.toLowerCase().includes(search) ||
      user.id.toLowerCase().includes(search)
    );
  });

  if (!filtered.length) {
    $("usersTable").innerHTML =
      `<tr><td colspan="3" class="admin-empty">No users found.</td></tr>`;
    return;
  }

  $("usersTable").innerHTML = filtered.map((user) => `
    <tr>
      <td>
        <strong>${escapeHTML(user.profile?.full_name || "Unnamed User")}</strong>
      </td>

      <td>
        ${escapeHTML(user.email || user.id)}
      </td>

      <td>${formatDate(user.created_at)}</td>
    </tr>
  `).join("");
}

/* =========================================
   TYPING TASKS
========================================= */

async function loadTasks() {
  setLoading("tasksTable", "Loading tasks...");

  const result = await adminAPI("tasks");

  tasksData = result.tasks || [];

  renderTasks();
}

function renderTasks() {
  const search = ($("taskSearch").value || "")
    .toLowerCase()
    .trim();

  const filtered = tasksData.filter((task) =>
    String(task.title || "").toLowerCase().includes(search)
  );

  if (!filtered.length) {
    $("tasksTable").innerHTML =
      `<tr><td colspan="7" class="admin-empty">No tasks found.</td></tr>`;
    return;
  }

  $("tasksTable").innerHTML = filtered.map((task) => `
    <tr>
      <td><strong>${escapeHTML(task.title)}</strong></td>
      <td>${escapeHTML(task.category)}</td>
      <td>${escapeHTML(task.pages)}</td>
      <td>${escapeHTML(task.time_limit_minutes)} min</td>
      <td>${escapeHTML(task.points_reward)}</td>

      <td>
        <span class="admin-badge ${task.is_active ? "active" : "inactive"}">
          ${task.is_active ? "Active" : "Inactive"}
        </span>
      </td>

      <td>
        <div class="admin-row-actions">
          <button data-edit="task" data-id="${escapeHTML(task.id)}">
            Edit
          </button>
        </div>
      </td>
    </tr>
  `).join("");
}

/* =========================================
   PASSAGES
========================================= */

async function loadPassages() {
  setLoading("passagesTable", "Loading research papers...");

  const result = await adminAPI("passages");

  passagesData = result.passages || [];

  renderPassages();
}

function renderPassages() {
  const search = ($("passageSearch").value || "")
    .toLowerCase()
    .trim();

  const filtered = passagesData.filter((passage) =>
    String(passage.title || "").toLowerCase().includes(search)
  );

  if (!filtered.length) {
    $("passagesTable").innerHTML =
      `<tr><td colspan="5" class="admin-empty">No research papers found.</td></tr>`;
    return;
  }

  $("passagesTable").innerHTML = filtered.map((passage) => `
    <tr>
      <td><strong>${escapeHTML(passage.title)}</strong></td>
      <td>${escapeHTML(passage.category)}</td>
      <td>${escapeHTML(passage.difficulty)}</td>

      <td>
        <span class="admin-badge ${passage.is_active ? "active" : "inactive"}">
          ${passage.is_active ? "Active" : "Inactive"}
        </span>
      </td>

      <td>
        <div class="admin-row-actions">
          <button data-edit="passage" data-id="${escapeHTML(passage.id)}">
            Edit
          </button>
        </div>
      </td>
    </tr>
  `).join("");
}

/* =========================================
   REWARDS
========================================= */

async function loadRewards() {
  setLoading("rewardsTable", "Loading rewards...");

  const result = await adminAPI("rewards");

  rewardsData = result.rewards || [];

  renderRewards();
}

function renderRewards() {
  const search = ($("rewardSearch").value || "")
    .toLowerCase()
    .trim();

  const filtered = rewardsData.filter((reward) =>
    String(reward.title || "").toLowerCase().includes(search) ||
    String(reward.code || "").toLowerCase().includes(search)
  );

  if (!filtered.length) {
    $("rewardsTable").innerHTML =
      `<tr><td colspan="6" class="admin-empty">No rewards found.</td></tr>`;
    return;
  }

  $("rewardsTable").innerHTML = filtered.map((reward) => `
    <tr>
      <td><strong>${escapeHTML(reward.title)}</strong></td>
      <td>${escapeHTML(reward.code)}</td>
      <td>${escapeHTML(reward.reward_type)}</td>
      <td>${escapeHTML(reward.points_cost)}</td>

      <td>
        <span class="admin-badge ${reward.is_active ? "active" : "inactive"}">
          ${reward.is_active ? "Active" : "Inactive"}
        </span>
      </td>

      <td>
        <div class="admin-row-actions">
          <button data-edit="reward" data-id="${escapeHTML(reward.id)}">
            Edit
          </button>
        </div>
      </td>
    </tr>
  `).join("");
}

/* =========================================
   WITHDRAWALS
========================================= */

async function loadWithdrawals() {
  setLoading("withdrawalsTable", "Loading requests...");

  const result = await adminAPI("withdrawals");

  withdrawalsData = result.withdrawals || [];

  renderWithdrawals();
}

function renderWithdrawals() {
  if (!withdrawalsData.length) {
    $("withdrawalsTable").innerHTML =
      `<tr><td colspan="6" class="admin-empty">No withdrawal requests found.</td></tr>`;
    return;
  }

  $("withdrawalsTable").innerHTML = withdrawalsData.map((item) => {
    const status = String(item.status || "unknown").toLowerCase();
    const amount = Number(item.points_amount || 0).toLocaleString("en-IN");
    const rupees = Number(item.rupee_amount || 0).toLocaleString("en-IN");
    const method = item.method === "bank" ? "Bank transfer" : item.method === "upi" ? "UPI" : "—";
    const canReview = status === "pending";

    return `
      <tr>
        <td><small>${escapeHTML(item.id)}</small></td>
        <td>
          <strong>${escapeHTML(item.user?.full_name || "User")}</strong>
          <br><small>${escapeHTML(item.user?.email || "")}</small>
        </td>
        <td><strong>${amount} points</strong><br><small>₹${rupees} · ${escapeHTML(method)}</small></td>
        <td>
          <span class="admin-badge ${status === "approved" ? "active" : status === "pending" ? "" : "inactive"}">
            ${escapeHTML(status)}
          </span>
        </td>
        <td>${formatDate(item.created_at)}</td>
        <td>
          ${canReview ? `
            <div class="admin-row-actions">
              <button type="button" data-review="approved" data-id="${escapeHTML(item.id)}">Approve</button>
              <button type="button" data-review="rejected" data-id="${escapeHTML(item.id)}">Reject</button>
            </div>
          ` : "Reviewed"}
        </td>
      </tr>
    `;
  }).join("");
}

async function reviewWithdrawal(requestId, nextStatus, button) {
  const actionLabel = nextStatus === "approved" ? "approve" : "reject";
  const message = nextStatus === "rejected"
    ? "Reject this request? The points will be returned to the user's balance."
    : "Approve this request for review? This does not transfer money.";
  if (!window.confirm(message)) return;

  button.disabled = true;
  try {
    await adminAPI("update_withdrawal_status", {
      request_id: requestId,
      status: nextStatus
    });
    showStatus(nextStatus === "rejected"
      ? "Request rejected and points returned."
      : "Request approved for review. No payment was made.", "success");
    await loadWithdrawals();
  } catch (error) {
    showStatus(error.message || "Could not update this request.", "error");
    button.disabled = false;
  }
}

/* =========================================
   MODAL FORM DEFINITIONS
========================================= */

const formDefinitions = {

  task: {
    title: "Typing Task",
    fields: [
      { name: "title", label: "Task Title", type: "text", required: true },
      { name: "category", label: "Category", type: "text" },
      { name: "pages", label: "Pages", type: "number", required: true, min: 1 },
      { name: "time_limit_minutes", label: "Time Limit (Minutes)", type: "number", required: true, min: 1 },
      { name: "points_reward", label: "Points Reward", type: "number", min: 0 },
      { name: "passage_text", label: "Task Text", type: "textarea", full: true },
      { name: "is_active", label: "Active", type: "checkbox" }
    ]
  },

  passage: {
    title: "Company Research Paper",
    fields: [
      { name: "title", label: "Paper Title", type: "text", required: true },
      { name: "category", label: "Company / Category", type: "text", defaultValue: "Company Research" },
      {
        name: "difficulty",
        label: "Difficulty",
        type: "select",
        options: ["Beginner", "Intermediate", "Advanced"]
      },
      {
        name: "passage_text",
        label: "Research Paper Text (Minimum 30 Characters)",
        type: "textarea",
        full: true,
        required: true
      },
      { name: "is_active", label: "Active", type: "checkbox" }
    ]
  },

  reward: {
    title: "Reward",
    fields: [
      { name: "code", label: "Reward Code", type: "text", required: true },
      { name: "title", label: "Reward Title", type: "text", required: true },
      { name: "description", label: "Description", type: "text", required: true },
      {
        name: "reward_type",
        label: "Reward Type",
        type: "select",
        options: ["badge", "theme", "title"]
      },
      { name: "points_cost", label: "Points Cost", type: "number", required: true, min: 1 },
      { name: "icon", label: "Icon / Emoji", type: "text" },
      { name: "sort_order", label: "Sort Order", type: "number", min: 0 },
      { name: "is_active", label: "Active", type: "checkbox" }
    ]
  }

};

/* =========================================
   CREATE / EDIT MODAL
========================================= */

function openModal(type, record = null) {
  const definition = formDefinitions[type];

  if (!definition) return;

  modalType = type;
  editingRecord = record;

  $("modalTitle").textContent =
    (record ? "Edit " : "Add ") + definition.title;

  $("modalFields").innerHTML =
    definition.fields.map((field) => {

      const value = record?.[field.name] ?? field.defaultValue ?? "";

      if (field.type === "checkbox") {
        return `
          <label class="admin-checkbox admin-field full">
            <input
              type="checkbox"
              data-field="${field.name}"
              ${record ? (value ? "checked" : "") : "checked"}
            >
            ${escapeHTML(field.label)}
          </label>
        `;
      }

      let control = "";

      if (field.type === "textarea") {
        control = `
          <textarea
            data-field="${field.name}"
            ${field.required ? "required" : ""}
            placeholder="${escapeHTML(field.label)}"
          >${escapeHTML(value)}</textarea>
        `;
      } else if (field.type === "select") {
        control = `
          <select data-field="${field.name}">
            ${field.options.map((option) => `
              <option value="${escapeHTML(option)}"
                ${value === option ? "selected" : ""}>
                ${escapeHTML(option)}
              </option>
            `).join("")}
          </select>
        `;
      } else {
        control = `
          <input
            type="${field.type}"
            data-field="${field.name}"
            value="${escapeHTML(value)}"
            ${field.required ? "required" : ""}
            ${field.min !== undefined ? `min="${field.min}"` : ""}
            placeholder="${escapeHTML(field.label)}"
          >
        `;
      }

      return `
        <div class="admin-field ${field.full ? "full" : ""}">
          <label>${escapeHTML(field.label)}</label>
          ${control}
        </div>
      `;
    }).join("");

  $("adminModal").classList.add("open");
}

function closeModal() {
  $("adminModal").classList.remove("open");
  $("adminForm").reset();

  modalType = "";
  editingRecord = null;
}

/* =========================================
   SAVE FORM
========================================= */

async function saveForm(event) {
  event.preventDefault();

  if (loading || !modalType) return;

  const definition = formDefinitions[modalType];
  const record = {};

  for (const field of definition.fields) {
    const input = document.querySelector(
      `[data-field="${field.name}"]`
    );

    if (!input) continue;

    if (field.type === "checkbox") {
      record[field.name] = input.checked;
    } else if (field.type === "number") {
      record[field.name] =
        input.value === "" ? undefined : Number(input.value);
    } else {
      record[field.name] = input.value.trim();
    }
  }

  if (editingRecord) {
    record.id = editingRecord.id;
  }

  loading = true;

  const saveButton = $("modalSaveBtn");

  saveButton.disabled = true;
  saveButton.textContent = "Saving...";

  try {
    let action;

    if (modalType === "task") {
      action = editingRecord ? "update_task" : "create_task";
    }

    if (modalType === "passage") {
      action = editingRecord ? "update_passage" : "create_passage";
    }

    if (modalType === "reward") {
      action = editingRecord ? "update_reward" : "create_reward";
    }

    await adminAPI(action, { record });

    closeModal();

    showStatus("Changes saved successfully.", "success");

    const view = modalType || "overview";

    await loadView(
      view === "task" ? "tasks" :
      view === "passage" ? "passages" :
      view === "reward" ? "rewards" : "overview"
    );

  } catch (error) {
    showStatus(error.message, "error");
  } finally {
    loading = false;
    saveButton.disabled = false;
    saveButton.textContent = "Save";
  }
}

/* =========================================
   EVENT LISTENERS
========================================= */

function setupEvents() {

  document.querySelectorAll(".admin-nav button")
    .forEach((button) => {
      button.addEventListener("click", () => {
        openView(button.dataset.view);
      });
    });

  $("logoutBtn").addEventListener("click", logout);

  $("refreshBtn").addEventListener("click", async () => {
    const activeView =
      document.querySelector(".admin-view.active");

    if (!activeView) return;

    const viewName = activeView.id.replace("view-", "");

    $("refreshBtn").disabled = true;

    try {
      await loadView(viewName);
      showStatus("Data refreshed successfully.", "success");
    } catch (error) {
      showStatus(error.message, "error");
    } finally {
      $("refreshBtn").disabled = false;
    }
  });

  $("userSearch").addEventListener("input", renderUsers);
  $("taskSearch").addEventListener("input", renderTasks);
  $("passageSearch").addEventListener("input", renderPassages);
  $("rewardSearch").addEventListener("input", renderRewards);

  $("addTaskBtn").addEventListener("click", () => {
    openModal("task");
  });

  $("addPassageBtn").addEventListener("click", () => {
    openModal("passage");
  });

  $("addRewardBtn").addEventListener("click", () => {
    openModal("reward");
  });

  $("modalCloseBtn").addEventListener("click", closeModal);
  $("modalCancelBtn").addEventListener("click", closeModal);

  $("adminForm").addEventListener("submit", saveForm);

  $("adminModal").addEventListener("click", (event) => {
    if (event.target === $("adminModal")) {
      closeModal();
    }
  });

  document.addEventListener("click", (event) => {
    const reviewButton = event.target.closest("[data-review]");
    if (!reviewButton) return;
    reviewWithdrawal(reviewButton.dataset.id, reviewButton.dataset.review, reviewButton);
  });

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-edit]");

    if (!button) return;

    const type = button.dataset.edit;
    const id = button.dataset.id;

    const collection = {
      task: tasksData,
      passage: passagesData,
      reward: rewardsData
    };

    const record = collection[type]?.find(
      (item) => String(item.id) === String(id)
    );

    if (record) openModal(type, record);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeModal();
  });
}

/* =========================================
   START APPLICATION
========================================= */

async function startAdminPanel() {
  try {
    initializeSupabase();

    setupEvents();

    const authenticated = await checkAuthentication();

    if (!authenticated) return;

    // Server verifies Super Admin authorization.
    await loadOverview();

    // Auth state listener.
    supabaseClient.auth.onAuthStateChange(
      (event, session) => {
        if (event === "SIGNED_OUT" || !session) {
          window.location.replace("login.html");
        } else {
          currentSession = session;
        }
      }
    );

  } catch (error) {
    showStatus(error.message, "error");
  }
}

document.addEventListener("DOMContentLoaded", startAdminPanel);
