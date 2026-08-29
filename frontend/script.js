/* =========================================================
   ALLIM — Daily Reminder System
   Frontend logic (vanilla JS, no frameworks)
   Talks to the Spring Boot REST API at API_BASE_URL.
   ========================================================= */

const API_BASE_URL = "http://localhost:8080/api";

/* ---------------------------------------------------------
   Small helpers shared by both pages
   --------------------------------------------------------- */

function getToken() {
  return localStorage.getItem("allim_token");
}

function getStoredUser() {
  const raw = localStorage.getItem("allim_user");
  return raw ? JSON.parse(raw) : null;
}

function saveSession(authResponse) {
  // NOTE: localStorage here only persists the *session* (token + basic
  // profile info) across page loads/refreshes. It is NOT the source of
  // truth for authentication — every request is re-validated against the
  // token on the Spring Boot server, which is the real auth system.
  localStorage.setItem("allim_token", authResponse.token);
  localStorage.setItem("allim_user", JSON.stringify({
    id: authResponse.id,
    name: authResponse.name,
    email: authResponse.email
  }));
}

function clearSession() {
  localStorage.removeItem("allim_token");
  localStorage.removeItem("allim_user");
}

async function apiRequest(path, options = {}) {
  const headers = options.headers || {};
  if (options.body) headers["Content-Type"] = "application/json";
  const token = getToken();
  if (token) headers["Authorization"] = token;

  let response, json;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  } catch (networkErr) {
    throw new Error("Could not reach the server. Is the Spring Boot backend running on port 8080?");
  }

  try {
    json = await response.json();
  } catch (parseErr) {
    throw new Error("Unexpected response from server.");
  }

  if (!response.ok || json.success === false) {
    throw new Error(json.message || "Something went wrong. Please try again.");
  }
  return json.data;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/* =========================================================
   INDEX PAGE (index.html) — Login / Signup
   ========================================================= */

if (document.getElementById("loginForm")) {

  // If already logged in, skip straight to dashboard
  if (getToken()) {
    window.location.href = "dashboard.html";
  }

  window.showTab = function (tab) {
    document.getElementById("tabLogin").classList.toggle("active", tab === "login");
    document.getElementById("tabSignup").classList.toggle("active", tab === "signup");
    document.getElementById("loginForm").classList.toggle("active", tab === "login");
    document.getElementById("signupForm").classList.toggle("active", tab === "signup");
    hideBanner();
    clearAllFieldErrors();
  };

  function showBanner(message, type) {
    const banner = document.getElementById("globalBanner");
    banner.textContent = message;
    banner.className = `banner show ${type}`;
  }
  function hideBanner() {
    const banner = document.getElementById("globalBanner");
    banner.className = "banner";
  }

  function setFieldError(id, message) {
    const el = document.getElementById(id + "Error");
    if (el) el.textContent = message || "";
  }
  function clearAllFieldErrors() {
    document.querySelectorAll(".field-error").forEach(el => el.textContent = "");
  }

  /* ---- LOGIN ---- */
  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    hideBanner();
    clearAllFieldErrors();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    let valid = true;
    if (!email) { setFieldError("loginEmail", "Email is required"); valid = false; }
    else if (!isValidEmail(email)) { setFieldError("loginEmail", "Enter a valid email address"); valid = false; }
    if (!password) { setFieldError("loginPassword", "Password is required"); valid = false; }
    if (!valid) return;

    const btn = document.getElementById("loginBtn");
    btn.disabled = true;
    btn.textContent = "Logging in...";

    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      saveSession(data);
      showBanner("Login successful! Redirecting...", "success");
      setTimeout(() => window.location.href = "dashboard.html", 500);
    } catch (err) {
      showBanner(err.message, "error");
      btn.disabled = false;
      btn.textContent = "Login";
    }
  });

  /* ---- SIGNUP ---- */
  document.getElementById("signupForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    hideBanner();
    clearAllFieldErrors();

    const name = document.getElementById("signupName").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;
    const confirmPassword = document.getElementById("signupConfirmPassword").value;

    let valid = true;
    if (!name) { setFieldError("signupName", "Full name is required"); valid = false; }
    if (!email) { setFieldError("signupEmail", "Email is required"); valid = false; }
    else if (!isValidEmail(email)) { setFieldError("signupEmail", "Enter a valid email address"); valid = false; }
    if (!password) { setFieldError("signupPassword", "Password is required"); valid = false; }
    else if (password.length < 6) { setFieldError("signupPassword", "Password must be at least 6 characters"); valid = false; }
    if (!confirmPassword) { setFieldError("signupConfirmPassword", "Please confirm your password"); valid = false; }
    else if (password && confirmPassword !== password) { setFieldError("signupConfirmPassword", "Passwords do not match"); valid = false; }
    if (!valid) return;

    const btn = document.getElementById("signupBtn");
    btn.disabled = true;
    btn.textContent = "Creating account...";

    try {
      const data = await apiRequest("/auth/signup", {
        method: "POST",
        body: JSON.stringify({ name, email, password, confirmPassword })
      });
      saveSession(data);
      showBanner("Account created! Redirecting...", "success");
      setTimeout(() => window.location.href = "dashboard.html", 500);
    } catch (err) {
      showBanner(err.message, "error");
      btn.disabled = false;
      btn.textContent = "Create Account";
    }
  });
}

/* =========================================================
   DASHBOARD PAGE (dashboard.html)
   ========================================================= */

if (document.getElementById("reminderList")) {

  // Guard: must be logged in
  const currentUser = getStoredUser();
  if (!getToken() || !currentUser) {
    window.location.href = "index.html";
  }

  let allReminders = [];
  const notifiedIds = new Set(); // avoid re-notifying for the same reminder

  /* ---- Header / welcome ---- */
  document.getElementById("userName").textContent = currentUser.name;
  document.getElementById("userEmail").textContent = currentUser.email;
  document.getElementById("userAvatar").textContent = currentUser.name.charAt(0).toUpperCase();

  function greeting() {
    const h = new Date().getHours();
    if (h < 12) return "Good Morning";
    if (h < 17) return "Good Afternoon";
    return "Good Evening";
  }
  document.getElementById("welcomeMsg").textContent = `${greeting()}, ${currentUser.name.split(" ")[0]}!`;
  document.getElementById("welcomeDate").textContent = new Date().toLocaleDateString(undefined, {
    weekday: "long", year: "numeric", month: "long", day: "numeric"
  });

  function tickClock() {
    document.getElementById("liveClock").textContent = new Date().toLocaleTimeString();
  }
  tickClock();
  setInterval(tickClock, 1000);

  window.logout = async function () {
    try { await apiRequest("/auth/logout", { method: "POST" }); } catch (e) { /* ignore */ }
    clearSession();
    window.location.href = "index.html";
  };

  /* ---- Toasts ---- */
  function showToast(title, message, type = "success") {
    const wrap = document.getElementById("toastWrap");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.innerHTML = `<strong>${escapeHtml(title)}</strong>${escapeHtml(message)}`;
    wrap.appendChild(toast);
    setTimeout(() => toast.remove(), 4500);
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str ?? "";
    return div.innerHTML;
  }

  /* ---- Load reminders ---- */
  async function loadReminders() {
    document.getElementById("loadingState").style.display = "block";
    document.getElementById("reminderList").style.display = "none";
    document.getElementById("emptyState").style.display = "none";
    try {
      allReminders = await apiRequest("/reminders", { method: "GET" });
      renderReminders();
      updateStats();
    } catch (err) {
      showToast("Couldn't load reminders", err.message, "error");
      document.getElementById("loadingState").style.display = "none";
    }
  }

  function updateStats() {
    const total = allReminders.length;
    const completed = allReminders.filter(r => r.completed).length;
    document.getElementById("statTotal").textContent = total;
    document.getElementById("statCompleted").textContent = completed;
    document.getElementById("statPending").textContent = total - completed;
  }

  function formatDate(dateStr) {
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }
  function formatTime(timeStr) {
    // timeStr like "14:30:00" -> "2:30 PM"
    const [h, m] = timeStr.split(":").map(Number);
    const d = new Date();
    d.setHours(h, m, 0);
    return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  }

  window.renderReminders = function () {
    document.getElementById("loadingState").style.display = "none";
    const filter = document.getElementById("filterSelect").value;
    let list = allReminders;
    if (filter === "pending") list = list.filter(r => !r.completed);
    if (filter === "completed") list = list.filter(r => r.completed);

    const listEl = document.getElementById("reminderList");
    const emptyEl = document.getElementById("emptyState");

    if (list.length === 0) {
      listEl.style.display = "none";
      emptyEl.style.display = "block";
      return;
    }
    emptyEl.style.display = "none";
    listEl.style.display = "flex";

    listEl.innerHTML = list.map(r => `
      <div class="reminder-card ${r.completed ? "completed" : ""}" data-id="${r.id}">
        <div class="check-toggle ${r.completed ? "done" : ""}" onclick="toggleComplete(${r.id})" title="Mark as ${r.completed ? "pending" : "completed"}">
          ${r.completed ? "✓" : ""}
        </div>
        <div class="reminder-body">
          <div class="r-title">${escapeHtml(r.title)}</div>
          ${r.description ? `<div class="r-desc">${escapeHtml(r.description)}</div>` : ""}
          <div class="reminder-meta">
            <span>📅 ${formatDate(r.date)}</span>
            <span>🕐 ${formatTime(r.time)}</span>
            <span class="status-badge ${r.completed ? "completed" : "pending"}">${r.completed ? "Completed" : "Pending"}</span>
          </div>
        </div>
        <div class="reminder-actions">
          <button class="icon-btn" onclick="openEditModal(${r.id})" title="Edit">✏️</button>
          <button class="icon-btn danger" onclick="openConfirmModal(${r.id})" title="Delete">🗑️</button>
        </div>
      </div>
    `).join("");
  };

  /* ---- Add reminder ---- */
  document.getElementById("addForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    ["addTitle", "addDate", "addTime"].forEach(id => document.getElementById(id + "Error").textContent = "");

    const title = document.getElementById("addTitle").value.trim();
    const date = document.getElementById("addDate").value;
    const time = document.getElementById("addTime").value;
    const description = document.getElementById("addDescription").value.trim();

    let valid = true;
    if (!title) { document.getElementById("addTitleError").textContent = "Task title is required"; valid = false; }
    if (!date) { document.getElementById("addDateError").textContent = "Date is required"; valid = false; }
    if (!time) { document.getElementById("addTimeError").textContent = "Time is required"; valid = false; }
    if (!valid) return;

    const btn = document.getElementById("addBtn");
    btn.disabled = true;
    btn.textContent = "Adding...";

    try {
      const timeWithSeconds = time.length === 5 ? time + ":00" : time;
      await apiRequest("/reminders", {
        method: "POST",
        body: JSON.stringify({ title, date, time: timeWithSeconds, description })
      });
      document.getElementById("addForm").reset();
      showToast("Reminder added", title, "success");
      await loadReminders();
    } catch (err) {
      showToast("Couldn't add reminder", err.message, "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "+ Add Reminder";
    }
  });

  /* ---- Complete toggle ---- */
  window.toggleComplete = async function (id) {
    try {
      await apiRequest(`/reminders/${id}/complete`, { method: "PUT" });
      await loadReminders();
    } catch (err) {
      showToast("Couldn't update reminder", err.message, "error");
    }
  };

  /* ---- Edit modal ---- */
  window.openEditModal = function (id) {
    const r = allReminders.find(x => x.id === id);
    if (!r) return;
    document.getElementById("editId").value = r.id;
    document.getElementById("editTitle").value = r.title;
    document.getElementById("editDate").value = r.date;
    document.getElementById("editTime").value = r.time.slice(0, 5);
    document.getElementById("editDescription").value = r.description || "";
    document.getElementById("editTitleError").textContent = "";
    document.getElementById("editModal").classList.add("show");
  };
  window.closeEditModal = function () {
    document.getElementById("editModal").classList.remove("show");
  };

  document.getElementById("editForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("editId").value;
    const title = document.getElementById("editTitle").value.trim();
    const date = document.getElementById("editDate").value;
    const time = document.getElementById("editTime").value;
    const description = document.getElementById("editDescription").value.trim();

    if (!title) { document.getElementById("editTitleError").textContent = "Task title is required"; return; }
    if (!date || !time) { showToast("Missing info", "Date and time are required", "error"); return; }

    try {
      const timeWithSeconds = time.length === 5 ? time + ":00" : time;
      await apiRequest(`/reminders/${id}`, {
        method: "PUT",
        body: JSON.stringify({ title, date, time: timeWithSeconds, description })
      });
      closeEditModal();
      showToast("Reminder updated", title, "success");
      await loadReminders();
    } catch (err) {
      showToast("Couldn't update reminder", err.message, "error");
    }
  });

  /* ---- Delete confirm modal ---- */
  let pendingDeleteId = null;
  window.openConfirmModal = function (id) {
    const r = allReminders.find(x => x.id === id);
    if (!r) return;
    pendingDeleteId = id;
    document.getElementById("confirmTitlePreview").textContent = r.title;
    document.getElementById("confirmModal").classList.add("show");
  };
  window.closeConfirmModal = function () {
    pendingDeleteId = null;
    document.getElementById("confirmModal").classList.remove("show");
  };
  document.getElementById("confirmDeleteBtn").addEventListener("click", async () => {
    if (!pendingDeleteId) return;
    try {
      await apiRequest(`/reminders/${pendingDeleteId}`, { method: "DELETE" });
      showToast("Reminder deleted", "", "success");
      closeConfirmModal();
      await loadReminders();
    } catch (err) {
      showToast("Couldn't delete reminder", err.message, "error");
    }
  });

  /* ---- Notifications ----
     Browser notifications only fire while this tab/page is open in the
     browser (even if minimized or backgrounded). If the browser itself is
     completely closed, no notification can be delivered — that would
     require a separate always-on backend/push-notification service
     (e.g. a scheduled job + Web Push), which is beyond the scope of a
     student project running locally. We check every 20 seconds for any
     reminder whose date/time has just arrived. */
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
  }

  function checkDueReminders() {
    const now = new Date();
    allReminders.forEach(r => {
      if (r.completed || notifiedIds.has(r.id)) return;
      const due = new Date(`${r.date}T${r.time}`);
      const diffMs = now - due;
      // Fire once the due time has passed, within a 60s window
      if (diffMs >= 0 && diffMs < 60000) {
        notifiedIds.add(r.id);
        showToast("⏰ Reminder due", r.title, "reminder");
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("ALLIM Reminder", { body: r.title, icon: "" });
        }
      }
    });
  }
  setInterval(checkDueReminders, 20000);

  /* ---- Init ---- */
  loadReminders();
}
