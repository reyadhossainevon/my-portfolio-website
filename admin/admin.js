import { auth, db, ADMIN_EMAIL } from "/js/firebase-config.js";
import {
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import {
    collection,
    getDocs,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

// ==========================================
// Section Schemas (All 6 CRUD Collections)
// ==========================================
const SECTIONS = {
    projects: {
        label: "Projects",
        singular: "Project",
        collection: "projects",
        hasImage: true,
        fields: [
            { name: "title", label: "Project Title", type: "text", required: true, placeholder: "e.g. Green Nest" },
            { name: "description", label: "Short Description", type: "textarea", placeholder: "Brief overview of what this project does..." },
            { name: "image", label: "Project Image (Upload or URL)", type: "image", placeholder: "images/green-nest.png or https://..." },
            { name: "liveUrl", label: "Live Website Link", type: "url", required: true, placeholder: "https://your-project.netlify.app" },
            { name: "githubUrl", label: "GitHub Repository Link (Optional)", type: "url", placeholder: "https://github.com/reyadhossainevon/..." },
            { name: "tags", label: "Tech Stack / Tags (Comma separated)", type: "text", placeholder: "React, Firebase, Tailwind CSS" },
            { name: "featured", label: "Show on Home Page (Featured)", type: "checkbox", defaultValue: true }
        ]
    },
    certificates: {
        label: "Certificates",
        singular: "Certificate",
        collection: "certificates",
        hasImage: true,
        fields: [
            { name: "title", label: "Certificate Title", type: "text", required: true, placeholder: "e.g. AWS Academy Cloud Foundations" },
            { name: "issuer", label: "Issuer / Platform", type: "text", required: true, placeholder: "e.g. AWS Academy, DIU, Go-Edu" },
            { name: "image", label: "Certificate Image (Upload or URL)", type: "image", placeholder: "images/aws.png or https://..." },
            { name: "linkUrl", label: "Certificate / Folder Link", type: "url", required: true, placeholder: "https://drive.google.com/..." },
            { name: "buttonText", label: "Button Label", type: "text", defaultValue: "View Certificate", placeholder: "View Certificate or View Folder" }
        ]
    },
    sites: {
        label: "Sites",
        singular: "Site",
        collection: "sites",
        hasImage: false,
        fields: [
            { name: "title", label: "Site Name", type: "text", required: true, placeholder: "e.g. Farm Xpert" },
            { name: "description", label: "Short Description", type: "textarea", placeholder: "What is this website or tool for?" },
            { name: "url", label: "Website URL", type: "url", required: true, placeholder: "https://..." },
            { name: "category", label: "Category (Optional)", type: "text", placeholder: "e.g. Project, Study, Tool, AI" }
        ]
    },
    links: {
        label: "Important Links",
        singular: "Link",
        collection: "links",
        hasImage: false,
        fields: [
            { name: "title", label: "Link Title", type: "text", required: true, placeholder: "e.g. LinkedIn Profile / Resume PDF" },
            { name: "subtitle", label: "Subtitle / Short Note", type: "text", placeholder: "e.g. linkedin.com/in/reyad-hossain-evon" },
            { name: "url", label: "Target URL", type: "url", required: true, placeholder: "https://..." }
        ]
    },
    contacts: {
        label: "Contact Numbers",
        singular: "Contact",
        collection: "contacts",
        hasImage: false,
        fields: [
            { name: "label", label: "Contact Title", type: "text", required: true, placeholder: "e.g. Primary Phone Number, WhatsApp, Email" },
            { name: "value", label: "Phone / Email / Info", type: "text", required: true, placeholder: "e.g. +88 01883914087" },
            {
                name: "actionType",
                label: "Action Button Type",
                type: "select",
                options: ["Call", "Chat", "Email", "Open Link", "Info Only"],
                defaultValue: "Call"
            },
            { name: "actionUrl", label: "Action Link", type: "text", placeholder: "tel:+8801883914087 or https://wa.me/8801883914087" }
        ]
    },
    personal: {
        label: "Personal Info",
        singular: "Personal Item",
        collection: "personal",
        hasImage: false,
        fields: [
            { name: "title", label: "Heading / Title", type: "text", required: true, placeholder: "e.g. About / Daily Routine / Note" },
            { name: "category", label: "Category / Badge (Optional)", type: "text", placeholder: "e.g. Bio, Education, Hobby, Important" },
            { name: "description", label: "Details / Content", type: "textarea", required: true, placeholder: "Write details here..." },
            { name: "url", label: "Optional Link", type: "url", placeholder: "https://..." }
        ]
    }
};

// ==========================================
// DOM References & App State
// ==========================================
const authLoading = document.getElementById("auth-loading");
const loginView = document.getElementById("login-view");
const dashboardView = document.getElementById("dashboard-view");

const loginForm = document.getElementById("login-form");
const emailInput = document.getElementById("admin-email");
const passwordInput = document.getElementById("admin-password");
const togglePwBtn = document.getElementById("toggle-password");
const loginBtn = document.getElementById("login-btn");
const loginError = document.getElementById("login-error");

const adminEmailBadge = document.getElementById("admin-email-badge");
const logoutBtn = document.getElementById("logout-btn");
const sidebar = document.getElementById("sidebar");
const openSidebarBtn = document.getElementById("open-sidebar");
const closeSidebarBtn = document.getElementById("close-sidebar");
const navButtons = document.querySelectorAll(".nav-item");
const pageTitle = document.getElementById("page-title");
const dashboardContent = document.getElementById("dashboard-content");

const crudModal = document.getElementById("crud-modal");
const modalTitle = document.getElementById("modal-title");
const modalFields = document.getElementById("modal-fields");
const crudForm = document.getElementById("crud-form");
const closeModalBtn = document.getElementById("close-modal");
const cancelModalBtn = document.getElementById("cancel-modal");
const saveModalBtn = document.getElementById("save-modal-btn");
const toastEl = document.getElementById("toast");

let currentSection = "overview";
let editingDocId = null;
let searchQuery = "";
const cache = {
    projects: [],
    certificates: [],
    sites: [],
    links: [],
    contacts: [],
    personal: []
};

// ==========================================
// Helpers
// ==========================================
function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function resolveImgSrc(src) {
    if (!src) return "";
    if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("data:") || src.startsWith("/")) {
        return src;
    }
    return "/" + src.replace(/^\.?\//, "");
}

let toastTimer = null;
function showToast(msg, isError = false) {
    toastEl.textContent = msg;
    toastEl.classList.toggle("error", isError);
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 3200);
}

// Compress uploaded image into lightweight Base64 Data URL (works 100% free in Firestore)
function compressImageFile(file, maxWidth = 850, quality = 0.72) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Could not read image file."));
        reader.onload = (event) => {
            const img = new Image();
            img.onerror = () => reject(new Error("Invalid image file."));
            img.onload = () => {
                const scale = Math.min(1, maxWidth / img.width);
                const width = Math.round(img.width * scale);
                const height = Math.round(img.height * scale);
                const canvas = document.createElement("canvas");
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0, width, height);
                const dataUrl = canvas.toDataURL("image/jpeg", quality);
                if (dataUrl.length > 900000) {
                    resolve(canvas.toDataURL("image/jpeg", 0.5));
                } else {
                    resolve(dataUrl);
                }
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    });
}

// ==========================================
// Auth Controls
// ==========================================
function showError(message) {
    loginError.textContent = message;
    loginError.classList.remove("hidden");
}

function clearError() {
    loginError.textContent = "";
    loginError.classList.add("hidden");
}

togglePwBtn.addEventListener("click", () => {
    const isPassword = passwordInput.type === "password";
    passwordInput.type = isPassword ? "text" : "password";
    togglePwBtn.textContent = isPassword ? "Hide" : "Show";
});

openSidebarBtn.addEventListener("click", () => sidebar.classList.add("open"));
closeSidebarBtn.addEventListener("click", () => sidebar.classList.remove("open"));

onAuthStateChanged(auth, async (user) => {
    authLoading.classList.add("hidden");

    if (user) {
        const isAuthorizedAdmin =
            user.email && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();

        if (!isAuthorizedAdmin) {
            await signOut(auth);
            dashboardView.classList.add("hidden");
            loginView.classList.remove("hidden");
            showError("Unauthorized account. Access denied.");
            return;
        }

        adminEmailBadge.textContent = user.email;
        loginView.classList.add("hidden");
        dashboardView.classList.remove("hidden");
        clearError();
        await loadAllCollections();
        renderCurrentSection();
    } else {
        dashboardView.classList.add("hidden");
        loginView.classList.remove("hidden");
    }
});

loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearError();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (email.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
        showError("Unauthorized email address.");
        return;
    }

    loginBtn.disabled = true;
    loginBtn.textContent = "Signing in...";

    try {
        await signInWithEmailAndPassword(auth, email, password);
        loginForm.reset();
    } catch (err) {
        if (
            err.code === "auth/invalid-credential" ||
            err.code === "auth/wrong-password" ||
            err.code === "auth/user-not-found"
        ) {
            showError("Invalid email or password.");
        } else if (err.code === "auth/too-many-requests") {
            showError("Too many failed attempts. Please wait a moment and try again.");
        } else {
            showError("Login failed: " + err.message);
        }
    } finally {
        loginBtn.disabled = false;
        loginBtn.textContent = "Sign In";
    }
});

logoutBtn.addEventListener("click", async () => {
    await signOut(auth);
});

// ==========================================
// Firestore Read / Load
// ==========================================
async function loadCollection(sectionKey) {
    const colName = SECTIONS[sectionKey].collection;
    const snap = await getDocs(collection(db, colName));
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    items.sort((a, b) => {
        const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return tB - tA;
    });
    cache[sectionKey] = items;
    return items;
}

async function loadAllCollections() {
    try {
        await Promise.all(Object.keys(SECTIONS).map((key) => loadCollection(key)));
    } catch (err) {
        console.error("Failed to load Firestore data:", err);
        showToast("Firestore read error: " + err.message, true);
    }
}

// ==========================================
// Navigation
// ==========================================
function switchSection(sectionKey) {
    currentSection = sectionKey;
    searchQuery = "";
    navButtons.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.section === sectionKey);
    });
    sidebar.classList.remove("open");
    renderCurrentSection();
}

navButtons.forEach((btn) => {
    btn.addEventListener("click", () => switchSection(btn.dataset.section));
});

// ==========================================
// Render Views
// ==========================================
function renderCurrentSection() {
    if (currentSection === "overview") {
        pageTitle.textContent = "Dashboard Overview";
        renderOverview();
    } else {
        const cfg = SECTIONS[currentSection];
        pageTitle.textContent = `Manage ${cfg.label}`;
        renderCrudSection(currentSection);
    }
}

function renderOverview() {
    const cardsHtml = Object.entries(SECTIONS)
        .map(([key, cfg]) => {
            const count = cache[key].length;
            return `
        <div class="stat-card" data-jump="${key}">
          <div class="stat-label">${escapeHtml(cfg.label)}</div>
          <div class="stat-count">${count}</div>
          <div class="stat-action">Manage ${escapeHtml(cfg.label)} &rarr;</div>
        </div>
      `;
        })
        .join("");

    dashboardContent.innerHTML = `
    <div class="welcome-banner">
      <div class="status-pill">Cloud Firestore Connected</div>
      <h3>Welcome back, Reyad</h3>
      <p>Select any section below or from the sidebar to Add, Update, or Delete items in real time. All changes save directly to your Firebase Firestore database.</p>
    </div>
    <div class="stats-grid">${cardsHtml}</div>
  `;

    dashboardContent.querySelectorAll(".stat-card").forEach((card) => {
        card.addEventListener("click", () => switchSection(card.dataset.jump));
    });
}

function renderCrudSection(sectionKey) {
    const cfg = SECTIONS[sectionKey];
    const allItems = cache[sectionKey];
    const q = searchQuery.trim().toLowerCase();

    const filtered = q
        ? allItems.filter((item) =>
            Object.values(item).some((val) =>
                typeof val === "string" && !val.startsWith("data:") && val.toLowerCase().includes(q)
            )
        )
        : allItems;

    const cardsHtml = filtered.length
        ? `<div class="items-grid">${filtered.map((item) => renderItemCard(sectionKey, item)).join("")}</div>`
        : `
      <div class="empty-state">
        <h4>No ${escapeHtml(cfg.label)} found</h4>
        <p>Click "+ Add ${escapeHtml(cfg.singular)}" above to create your first entry.</p>
      </div>
    `;

    dashboardContent.innerHTML = `
    <div class="section-toolbar">
      <input
        type="text"
        id="section-search"
        class="search-input"
        placeholder="Search ${escapeHtml(cfg.label.toLowerCase())}..."
        value="${escapeHtml(searchQuery)}"
      />
      <button type="button" id="add-new-btn" class="btn-primary">
        + Add ${escapeHtml(cfg.singular)}
      </button>
    </div>
    ${cardsHtml}
  `;

    const searchEl = document.getElementById("section-search");
    searchEl.addEventListener("input", (e) => {
        searchQuery = e.target.value;
        renderCrudSection(sectionKey);
        const updatedSearch = document.getElementById("section-search");
        updatedSearch.focus();
        updatedSearch.setSelectionRange(searchQuery.length, searchQuery.length);
    });

    document.getElementById("add-new-btn").addEventListener("click", () => {
        openModal(sectionKey, null);
    });

    dashboardContent.querySelectorAll("[data-edit-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const item = cache[sectionKey].find((x) => x.id === btn.dataset.editId);
            if (item) openModal(sectionKey, item);
        });
    });

    dashboardContent.querySelectorAll("[data-delete-id]").forEach((btn) => {
        btn.addEventListener("click", () => handleDelete(sectionKey, btn.dataset.deleteId));
    });
}

function renderItemCard(sectionKey, item) {
    const cfg = SECTIONS[sectionKey];
    const imgHtml =
        cfg.hasImage && item.image
            ? `<img class="item-thumb" src="${escapeHtml(resolveImgSrc(item.image))}" alt="${escapeHtml(item.title || "")}" />`
            : "";

    const title = item.title || item.label || "Untitled";
    const badge =
        sectionKey === "projects" && item.featured
            ? `<span class="item-badge">Featured</span>`
            : item.category
                ? `<span class="item-badge">${escapeHtml(item.category)}</span>`
                : item.actionType
                    ? `<span class="item-badge">${escapeHtml(item.actionType)}</span>`
                    : "";

    const subtitle = item.issuer || item.subtitle || item.value || item.tags || "";
    const desc = item.description || "";

    const links = [];
    if (item.liveUrl) links.push(`<a class="item-link" href="${escapeHtml(item.liveUrl)}" target="_blank" rel="noopener">Live Site &#8599;</a>`);
    if (item.githubUrl) links.push(`<a class="item-link" href="${escapeHtml(item.githubUrl)}" target="_blank" rel="noopener">GitHub &#8599;</a>`);
    if (item.linkUrl) links.push(`<a class="item-link" href="${escapeHtml(item.linkUrl)}" target="_blank" rel="noopener">${escapeHtml(item.buttonText || "Open")} &#8599;</a>`);
    if (item.url) links.push(`<a class="item-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener">Visit Link &#8599;</a>`);
    if (item.actionUrl) links.push(`<a class="item-link" href="${escapeHtml(item.actionUrl)}" target="_blank" rel="noopener">${escapeHtml(item.actionType || "Action")} &#8599;</a>`);

    return `
    <article class="item-card">
      ${imgHtml}
      <div class="item-body">
        <div class="item-top-row">
          <h4 class="item-title">${escapeHtml(title)}</h4>
          ${badge}
        </div>
        ${subtitle ? `<div class="item-sub">${escapeHtml(subtitle)}</div>` : ""}
        ${desc ? `<p class="item-desc">${escapeHtml(desc)}</p>` : ""}
        ${links.length ? `<div class="item-links">${links.join("")}</div>` : ""}
      </div>
      <div class="item-actions">
        <button type="button" class="btn-secondary btn-sm" data-edit-id="${escapeHtml(item.id)}">Edit</button>
        <button type="button" class="btn-danger btn-sm" data-delete-id="${escapeHtml(item.id)}">Delete</button>
      </div>
    </article>
  `;
}

// ==========================================
// Modal (Create & Update)
// ==========================================
function openModal(sectionKey, existingItem = null) {
    const cfg = SECTIONS[sectionKey];
    editingDocId = existingItem ? existingItem.id : null;
    modalTitle.textContent = existingItem
        ? `Edit ${cfg.singular}`
        : `Add New ${cfg.singular}`;
    saveModalBtn.textContent = existingItem ? "Update" : "Save";

    modalFields.innerHTML = cfg.fields
        .map((field) => {
            const value =
                existingItem && existingItem[field.name] !== undefined
                    ? existingItem[field.name]
                    : field.defaultValue ?? "";
            const reqAttr = field.required ? "required" : "";

            if (field.type === "textarea") {
                return `
          <div class="form-group">
            <label for="field-${field.name}">${escapeHtml(field.label)}</label>
            <textarea id="field-${field.name}" name="${field.name}" placeholder="${escapeHtml(field.placeholder || "")}" ${reqAttr}>${escapeHtml(value)}</textarea>
          </div>
        `;
            }

            if (field.type === "checkbox") {
                return `
          <div class="form-group">
            <label class="checkbox-row">
              <input type="checkbox" id="field-${field.name}" name="${field.name}" ${value ? "checked" : ""} />
              <span>${escapeHtml(field.label)}</span>
            </label>
          </div>
        `;
            }

            if (field.type === "select") {
                const opts = field.options
                    .map(
                        (opt) =>
                            `<option value="${escapeHtml(opt)}" ${value === opt ? "selected" : ""}>${escapeHtml(opt)}</option>`
                    )
                    .join("");
                return `
          <div class="form-group">
            <label for="field-${field.name}">${escapeHtml(field.label)}</label>
            <select id="field-${field.name}" name="${field.name}">${opts}</select>
          </div>
        `;
            }

            if (field.type === "image") {
                const previewSrc = value ? resolveImgSrc(value) : "";
                return `
          <div class="form-group">
            <label for="field-${field.name}">${escapeHtml(field.label)}</label>
            <div class="image-upload-box">
              <input type="file" id="file-${field.name}" accept="image/*" />
              <input
                type="text"
                id="field-${field.name}"
                name="${field.name}"
                value="${escapeHtml(value)}"
                placeholder="${escapeHtml(field.placeholder || "")}"
              />
              <img
                id="preview-${field.name}"
                class="image-preview ${previewSrc ? "" : "hidden"}"
                src="${escapeHtml(previewSrc)}"
                alt="Preview"
              />
              <span class="field-hint">Choose an image from your PC (auto-compressed) OR paste an image URL / path.</span>
            </div>
          </div>
        `;
            }

            return `
        <div class="form-group">
          <label for="field-${field.name}">${escapeHtml(field.label)}</label>
          <input
            type="${field.type}"
            id="field-${field.name}"
            name="${field.name}"
            value="${escapeHtml(value)}"
            placeholder="${escapeHtml(field.placeholder || "")}"
            ${reqAttr}
          />
        </div>
      `;
        })
        .join("");

    // Wire image file pickers & live preview
    cfg.fields
        .filter((f) => f.type === "image")
        .forEach((field) => {
            const fileInput = document.getElementById(`file-${field.name}`);
            const textInput = document.getElementById(`field-${field.name}`);
            const previewImg = document.getElementById(`preview-${field.name}`);

            fileInput.addEventListener("change", async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                    saveModalBtn.disabled = true;
                    saveModalBtn.textContent = "Processing image...";
                    const dataUrl = await compressImageFile(file);
                    textInput.value = dataUrl;
                    previewImg.src = dataUrl;
                    previewImg.classList.remove("hidden");
                    showToast("Image ready to save!");
                } catch (err) {
                    showToast(err.message, true);
                } finally {
                    saveModalBtn.disabled = false;
                    saveModalBtn.textContent = editingDocId ? "Update" : "Save";
                }
            });

            textInput.addEventListener("input", () => {
                const val = textInput.value.trim();
                if (val) {
                    previewImg.src = resolveImgSrc(val);
                    previewImg.classList.remove("hidden");
                } else {
                    previewImg.classList.add("hidden");
                }
            });
        });

    crudModal.classList.remove("hidden");
}

function closeModal() {
    crudModal.classList.add("hidden");
    editingDocId = null;
}

closeModalBtn.addEventListener("click", closeModal);
cancelModalBtn.addEventListener("click", closeModal);
crudModal.addEventListener("click", (e) => {
    if (e.target === crudModal) closeModal();
});

// Save (Create or Update)
crudForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const cfg = SECTIONS[currentSection];
    const payload = {};

    cfg.fields.forEach((field) => {
        const el = document.getElementById(`field-${field.name}`);
        if (!el) return;
        payload[field.name] = field.type === "checkbox" ? el.checked : el.value.trim();
    });

    saveModalBtn.disabled = true;
    saveModalBtn.textContent = editingDocId ? "Updating..." : "Saving...";

    try {
        if (editingDocId) {
            payload.updatedAt = serverTimestamp();
            await updateDoc(doc(db, cfg.collection, editingDocId), payload);
            showToast(`${cfg.singular} updated successfully!`);
        } else {
            payload.createdAt = serverTimestamp();
            await addDoc(collection(db, cfg.collection), payload);
            showToast(`${cfg.singular} added successfully!`);
        }

        await loadCollection(currentSection);
        closeModal();
        renderCurrentSection();
    } catch (err) {
        console.error("Save error:", err);
        showToast("Save failed: " + err.message, true);
    } finally {
        saveModalBtn.disabled = false;
        saveModalBtn.textContent = editingDocId ? "Update" : "Save";
    }
});

// Delete
async function handleDelete(sectionKey, docId) {
    const cfg = SECTIONS[sectionKey];
    const confirmed = window.confirm(`Are you sure you want to delete this ${cfg.singular.toLowerCase()}?`);
    if (!confirmed) return;

    try {
        await deleteDoc(doc(db, cfg.collection, docId));
        showToast(`${cfg.singular} deleted!`);
        await loadCollection(sectionKey);
        renderCurrentSection();
    } catch (err) {
        console.error("Delete error:", err);
        showToast("Delete failed: " + err.message, true);
    }
}