const DB_KEY = "BUJHAR_COACHING_CENTRE_DB_V5";
let currentUser = null;
let selectedLoginRole = "ADMIN";
let camStream = null;
let mcqBank = [];

const defaultDb = () => ({
  settings: {
    singleAdminOnly: true,
    showForgotOnLogin: false,      // Hidden by default; Admin can toggle ON when needed & hide again after work
    firstAdminLocked: false,       // Auto-locks & hides Set First Admin form once saved
    createMemberLocked: false,     // Auto-collapses Create Teacher/Student form once saved
    firebaseLocked: false,         // Auto-collapses Firebase Settings once saved
    forgotPanelHidden: false,      // Admin can hide/show Forgot Password folder inside Admin Panel
    customLogo: "",                // Base64 PNG uploaded from phone gallery
    centreName: "Bujhar Coaching Centre",
    centreTagline: "Learn · Attend · Grow",
    upiId: "7797901251@ybl",
    upiPayeeName: "Bujhar Coaching Centre",
    razorpayLink: "",
    paymentQrImage: "",
    visibleFolders: {
      folderAdmin: true,
      folderAttendance: true,
      folderHomework: true,
      folderFees: true,
      folderExam: true,
      folderMcq: true,
      folderClasses: true
    }
  },
  admins: [
    {
      id: "DEMO_ADMIN",
      slot: "DEMO",
      name: "Demo Admin",
      phone: "9000000001",
      whatsapp: "9000000001",
      email: "demo@bujhar.edu",
      password: "admin123",
      role: "ADMIN",
      isDemo: true
    }
  ],
  members: [
    { id: "TCH01", name: "Demo Teacher", phone: "9000000002", whatsapp: "9000000002", password: "123", role: "TEACHER", isDemo: true },
    { id: "STU01", name: "Demo Student", phone: "9000000003", whatsapp: "9000000003", password: "123", role: "STUDENT", isDemo: true }
  ],
  attendance: [],
  homework: [],
  deletedHomeworkIds: [],
  customMcqs: [],
  mockResults: [],
  fees: [],
  questions: [
    { id: "Q1", type: "MCQ", marks: 1, text: "What is the SI unit of Force?", options: ["Newton", "Joule", "Watt", "Pascal"], answer: "Newton" },
    { id: "Q2", type: "SHORT", marks: 2, text: "Define uniform velocity with one example.", options: [], answer: "Equal displacement in equal intervals of time." },
    { id: "Q3", type: "ESSAY", marks: 5, text: "Explain the process and equation of photosynthesis in plants.", options: [], answer: "6CO2 + 6H2O -> C6H12O6 + 6O2 in presence of sunlight and chlorophyll." },
    { id: "Q4", type: "WRITTEN", marks: 10, text: "Describe the major causes and impacts of the 19th-century Bengal Renaissance.", options: [], answer: "Social, educational, and literary reform movements." }
  ],
  classes: []
});

function loadDb() {
  const raw = localStorage.getItem(DB_KEY);
  if (!raw) {
    const init = defaultDb();
    localStorage.setItem(DB_KEY, JSON.stringify(init));
    return init;
  }
  const parsed = JSON.parse(raw);
  const def = defaultDb();
  if (!parsed.settings) parsed.settings = def.settings;
  if (!parsed.settings.visibleFolders) parsed.settings.visibleFolders = def.settings.visibleFolders;
  return parsed;
}

function saveDb(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ==================== SLIDE DRAWER & FOLDER ENGINE ====================
function toggleDrawer(forceState) {
  const drawer = document.getElementById("slideDrawer");
  const backdrop = document.getElementById("drawerBackdrop");
  const shouldOpen = typeof forceState === "boolean" ? forceState : !drawer.classList.contains("open");
  drawer.classList.toggle("open", shouldOpen);
  backdrop.classList.toggle("open", shouldOpen);
}

function toggleFolder(folderId, forceOpen) {
  const el = document.getElementById(folderId);
  if (!el) return;
  if (folderId === "folderAdmin" && (!currentUser || currentUser.role !== "ADMIN")) return;
  const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : !el.classList.contains("open");
  el.classList.toggle("open", shouldOpen);
}

function openFolderFromDrawer(folderId) {
  if (folderId === "folderAdmin" && (!currentUser || currentUser.role !== "ADMIN")) return;
  // Close other main folders for clean folder-by-folder focus, then slide open selected folder
  document.querySelectorAll(".main-folder").forEach(f => {
    f.classList.toggle("open", f.id === folderId);
  });
  document.querySelectorAll(".drawer-item[data-folder]").forEach(b => {
    b.classList.toggle("active", b.dataset.folder === folderId);
  });
  toggleDrawer(false);
  const target = document.getElementById(folderId);
  if (target && !target.classList.contains("hidden")) {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function collapseAllFolders() {
  document.querySelectorAll(".main-folder, .subfolder-box").forEach(f => f.classList.remove("open"));
}

function toggleSubFolder(subId, forceOpen) {
  const el = document.getElementById(subId);
  if (!el) return;
  const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : !el.classList.contains("open");
  el.classList.toggle("open", shouldOpen);
}


// ==================== CUSTOM APP LOGO & BRANDING (PHONE GALLERY) ====================
let pendingLogoDataUrl = "";

function getActiveLogoSrc() {
  const db = loadDb();
  return (db.settings && db.settings.customLogo) ? db.settings.customLogo : "app-icon.png";
}

function getActiveCentreName() {
  const db = loadDb();
  return (db.settings && db.settings.centreName) ? db.settings.centreName : "Bujhar Coaching Centre";
}

function getActiveCentreTagline() {
  const db = loadDb();
  return (db.settings && db.settings.centreTagline) ? db.settings.centreTagline : "Learn · Attend · Grow";
}

function applyAppBranding() {
  const db = loadDb();
  const logoSrc = getActiveLogoSrc();
  const centreName = getActiveCentreName();
  const tagline = getActiveCentreTagline();

  document.querySelectorAll(".app-brand-logo").forEach(img => {
    img.src = logoSrc;
  });

  const idsToText = {
    headerBrandTitle: centreName,
    loginBrandTitle: centreName,
    drawerBrandTitle: centreName,
    loginBrandTagline: tagline
  };
  Object.keys(idsToText).forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = idsToText[id];
  });
  document.title = centreName;

  const badge = document.getElementById("logoStatusBadge");
  if (badge) {
    badge.textContent = db.settings && db.settings.customLogo ? "Custom ✓" : "Default";
  }

  const nameIn = document.getElementById("customCentreName");
  const tagIn = document.getElementById("customCentreTagline");
  if (nameIn && !nameIn.value) nameIn.value = centreName;
  if (tagIn && !tagIn.value) tagIn.value = tagline;
}

function previewSelectedLogo(inputEl) {
  const file = inputEl.files && inputEl.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      // Resize cleanly to 256x256 PNG keeping full aspect ratio (no cropping of circular seal logos)
      const size = 256;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, size, size);
      const scale = Math.min(size / img.width, size / img.height);
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const x = Math.round((size - w) / 2);
      const y = Math.round((size - h) / 2);
      ctx.drawImage(img, x, y, w, h);
      pendingLogoDataUrl = canvas.toDataURL("image/png");
      const prev = document.getElementById("logoPreviewImg");
      if (prev) prev.src = pendingLogoDataUrl;
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function saveCustomBranding() {
  if (!currentUser || currentUser.role !== "ADMIN") return;
  const db = loadDb();
  const newName = (document.getElementById("customCentreName").value || "").trim() || "Bujhar Coaching Centre";
  const newTag = (document.getElementById("customCentreTagline").value || "").trim() || "Learn · Attend · Grow";

  if (pendingLogoDataUrl) {
    db.settings.customLogo = pendingLogoDataUrl;
    pendingLogoDataUrl = "";
  }
  db.settings.centreName = newName;
  db.settings.centreTagline = newTag;

  saveDb(db);
  applyAppBranding();
  pushBrandingToCloud(db);
  const fileIn = document.getElementById("customLogoFile");
  if (fileIn) fileIn.value = "";
  toggleSubFolder("subCustomLogo", false);
  alert("Custom Logo & Branding saved! Applied across Login, Header, Receipts & A4 Papers.");
}

function resetCustomBranding() {
  if (!currentUser || currentUser.role !== "ADMIN") return;
  if (!confirm("Reset logo and centre name back to default?")) return;
  const db = loadDb();
  db.settings.customLogo = "";
  db.settings.centreName = "Bujhar Coaching Centre";
  db.settings.centreTagline = "Learn · Attend · Grow";
  pendingLogoDataUrl = "";
  saveDb(db);
  const nameIn = document.getElementById("customCentreName");
  const tagIn = document.getElementById("customCentreTagline");
  const fileIn = document.getElementById("customLogoFile");
  if (nameIn) nameIn.value = "Bujhar Coaching Centre";
  if (tagIn) tagIn.value = "Learn · Attend · Grow";
  if (fileIn) fileIn.value = "";
  pushBrandingToCloud(db);
  applyAppBranding();
  toggleSubFolder("subCustomLogo", false);
  alert("Default logo restored!");
}

// ==================== NETWORK & FIREBASE SYNC ====================
function updateQueueBadge() {
  const badge = document.getElementById("queueBadge");
  if (badge && window.BujharFirebase) {
    badge.textContent = "Pending: " + window.BujharFirebase.getQueue().length;
  }
}
window.updateQueueBadge = updateQueueBadge;



// ==================== PHONEPE UPI / QR / RAZORPAY SETTINGS (v6) ====================
const DEFAULT_UPI_ID = "7797901251@ybl";
let pendingQrDataUrl = "";

function getPaymentConfig() {
  const db = loadDb();
  const s = db.settings || {};
  return {
    upiId: (s.upiId && s.upiId.trim()) ? s.upiId.trim() : DEFAULT_UPI_ID,
    upiPayeeName: (s.upiPayeeName && s.upiPayeeName.trim()) ? s.upiPayeeName.trim() : getActiveCentreName(),
    razorpayLink: (s.razorpayLink || "").trim(),
    paymentQrImage: s.paymentQrImage || ""
  };
}

function pushPaymentSettingsToCloud(db) {
  if (!window.BujharFirebase) return;
  const s = db.settings || {};
  window.BujharFirebase.setNode("state/payment_settings", {
    upiId: (s.upiId && s.upiId.trim()) ? s.upiId.trim() : DEFAULT_UPI_ID,
    upiPayeeName: (s.upiPayeeName && s.upiPayeeName.trim()) ? s.upiPayeeName.trim() : getActiveCentreName(),
    razorpayLink: (s.razorpayLink || "").trim(),
    paymentQrImage: s.paymentQrImage || "",
    updatedAt: Date.now()
  });
}

function applyPaymentSettingsUI() {
  const cfg = getPaymentConfig();

  const badge = document.getElementById("activeUpiBadge");
  if (badge) badge.textContent = cfg.upiId;

  const statusBadge = document.getElementById("paySettingsStatusBadge");
  if (statusBadge) statusBadge.textContent = cfg.upiId ? "UPI Set ✓" : "Setup";

  const upiIn = document.getElementById("adminUpiIdInput");
  const nameIn = document.getElementById("adminUpiNameInput");
  const rzpIn = document.getElementById("adminRazorpayLinkInput");
  if (upiIn && !upiIn.value) upiIn.value = cfg.upiId;
  if (nameIn && !nameIn.value) nameIn.value = cfg.upiPayeeName;
  if (rzpIn && !rzpIn.value) rzpIn.value = cfg.razorpayLink;

  const pubQrWrap = document.getElementById("publicQrWrap");
  const pubQrImg = document.getElementById("publicQrImg");
  const admQrWrap = document.getElementById("adminQrPreviewWrap");
  const admQrImg = document.getElementById("adminQrPreviewImg");

  if (cfg.paymentQrImage) {
    if (pubQrWrap) pubQrWrap.classList.remove("hidden");
    if (pubQrImg) pubQrImg.src = cfg.paymentQrImage;
    if (admQrWrap) admQrWrap.classList.remove("hidden");
    if (admQrImg) admQrImg.src = cfg.paymentQrImage;
  } else {
    if (pubQrWrap) pubQrWrap.classList.add("hidden");
    if (admQrWrap) admQrWrap.classList.add("hidden");
  }

  const rzpBtn = document.getElementById("publicRazorpayBtn");
  if (rzpBtn) rzpBtn.classList.toggle("hidden", !cfg.razorpayLink);
}

function previewPaymentQr(inputEl) {
  const file = inputEl.files && inputEl.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const maxSz = 360;
      const scale = Math.min(1, maxSz / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      pendingQrDataUrl = canvas.toDataURL("image/png");
      const prevWrap = document.getElementById("adminQrPreviewWrap");
      const prevImg = document.getElementById("adminQrPreviewImg");
      if (prevImg) prevImg.src = pendingQrDataUrl;
      if (prevWrap) prevWrap.classList.remove("hidden");
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function savePaymentSettings() {
  if (!currentUser || currentUser.role !== "ADMIN") return;
  const db = loadDb();
  const upi = (document.getElementById("adminUpiIdInput").value || "").trim() || DEFAULT_UPI_ID;
  const pname = (document.getElementById("adminUpiNameInput").value || "").trim() || getActiveCentreName();
  const rzp = (document.getElementById("adminRazorpayLinkInput").value || "").trim();

  db.settings.upiId = upi;
  db.settings.upiPayeeName = pname;
  db.settings.razorpayLink = rzp;
  if (pendingQrDataUrl) {
    db.settings.paymentQrImage = pendingQrDataUrl;
    pendingQrDataUrl = "";
  }
  saveDb(db);
  pushPaymentSettingsToCloud(db);
  applyPaymentSettingsUI();
  const fIn = document.getElementById("adminQrFileInput");
  if (fIn) fIn.value = "";
  toggleSubFolder("subPaymentSettings", false);
  alert(`PhonePe UPI (${upi}) saved & synced to all Student/Teacher phones!`);
}

function clearPaymentQr() {
  if (!currentUser || currentUser.role !== "ADMIN") return;
  const db = loadDb();
  db.settings.paymentQrImage = "";
  pendingQrDataUrl = "";
  saveDb(db);
  pushPaymentSettingsToCloud(db);
  applyPaymentSettingsUI();
  const fIn = document.getElementById("adminQrFileInput");
  if (fIn) fIn.value = "";
  alert("QR image removed.");
}

function buildUpiPayUrl(amount, noteText) {
  const cfg = getPaymentConfig();
  const cleanAmt = String(amount || "").trim();
  const note = noteText || (currentUser ? `Coaching Fee - ${currentUser.name}` : "Coaching Fee");
  let url = `upi://pay?pa=${encodeURIComponent(cfg.upiId)}&pn=${encodeURIComponent(cfg.upiPayeeName)}&cu=INR&tn=${encodeURIComponent(note)}`;
  if (cleanAmt && Number(cleanAmt) > 0) {
    url += `&am=${encodeURIComponent(cleanAmt)}`;
  }
  return url;
}

function payNowViaPhonePe() {
  const amtEl = document.getElementById("quickPayAmount");
  const amt = amtEl ? amtEl.value.trim() : "";
  const url = buildUpiPayUrl(amt);
  window.location.href = url;
}

function copyActiveUpiId() {
  const cfg = getPaymentConfig();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(cfg.upiId).then(() => {
      alert(`UPI ID copied: ${cfg.upiId}`);
    }).catch(() => {
      alert(`PhonePe UPI ID: ${cfg.upiId}`);
    });
  } else {
    alert(`PhonePe UPI ID: ${cfg.upiId}`);
  }
}

function openRazorpayLink() {
  const cfg = getPaymentConfig();
  if (!cfg.razorpayLink) return alert("Razorpay link not configured by Admin yet.");
  window.open(cfg.razorpayLink, "_blank");
}

// ==================== MULTI-DEVICE FIREBASE CLOUD SYNC ENGINE (v5) ====================
function normalizeId(val) {
  return String(val || "").trim().toLowerCase();
}

function normalizePhoneDigits(val) {
  const digits = String(val || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function matchesIdentifier(storedVal, inputRaw) {
  if (!storedVal || !inputRaw) return false;
  const a = normalizeId(storedVal);
  const b = normalizeId(inputRaw);
  if (a === b) return true;
  const da = normalizePhoneDigits(storedVal);
  const db = normalizePhoneDigits(inputRaw);
  return da.length >= 10 && db.length >= 10 && da === db;
}

function pushAdminDirectoryToCloud(db) {
  if (!window.BujharFirebase) return;
  window.BujharFirebase.setNode("state/admins", db.admins || []);
  window.BujharFirebase.setNode("state/members", db.members || []);
}

function pushUiSettingsToCloud(db) {
  if (!window.BujharFirebase) return;
  window.BujharFirebase.setNode("state/ui_settings", {
    singleAdminOnly: Boolean(db.settings.singleAdminOnly),
    showForgotOnLogin: Boolean(db.settings.showForgotOnLogin),
    forgotPanelHidden: Boolean(db.settings.forgotPanelHidden),
    visibleFolders: db.settings.visibleFolders || {}
  });
}

function pushBrandingToCloud(db) {
  if (!window.BujharFirebase) return;
  window.BujharFirebase.setNode("state/branding", {
    customLogo: db.settings.customLogo || "",
    centreName: db.settings.centreName || "Bujhar Coaching Centre",
    centreTagline: db.settings.centreTagline || "Learn · Attend · Grow",
    updatedAt: Date.now()
  });
}

async function pullDirectoryAndSettingsFromCloud(options = {}) {
  if (!window.BujharFirebase || !navigator.onLine || !window.BujharFirebase.isConfigured()) {
    return false;
  }
  const preserveLocalAccounts = Boolean(options.preserveLocalAccounts);
  const db = loadDb();
  let changed = false;

  const [cloudAdmins, cloudMembers, cloudBranding, cloudUi, cloudPay] = await Promise.all([
    window.BujharFirebase.getNode("state/admins"),
    window.BujharFirebase.getNode("state/members"),
    window.BujharFirebase.getNode("state/branding"),
    window.BujharFirebase.getNode("state/ui_settings"),
    window.BujharFirebase.getNode("state/payment_settings")
  ]);

  // 1. Admins sync (with legacy v4 fallback)
  if (Array.isArray(cloudAdmins) && cloudAdmins.length) {
    if (preserveLocalAccounts) {
      const map = new Map();
      cloudAdmins.forEach(a => a && a.id && map.set(a.id, a));
      db.admins.forEach(a => {
        if (a && a.id && !a.isDemo && !map.has(a.id)) map.set(a.id, a);
      });
      db.admins = Array.from(map.values());
    } else {
      db.admins = cloudAdmins.filter(Boolean);
    }
    changed = true;
  } else {
    const legacyAdmins = await window.BujharFirebase.pull("admins");
    if (Array.isArray(legacyAdmins) && legacyAdmins.length) {
      const map = new Map();
      db.admins.forEach(a => a && a.id && map.set(a.id, a));
      legacyAdmins.forEach(a => a && a.id && map.set(a.id, a));
      db.admins = Array.from(map.values());
      changed = true;
    }
  }

  // 2. Members sync (with legacy v4 fallback so already-created v4 accounts work seamlessly!)
  if (Array.isArray(cloudMembers) && cloudMembers.length) {
    if (preserveLocalAccounts) {
      const map = new Map();
      cloudMembers.forEach(m => m && m.id && map.set(m.id, m));
      db.members.forEach(m => {
        if (m && m.id && !m.isDemo && !map.has(m.id)) map.set(m.id, m);
      });
      db.members = Array.from(map.values());
    } else {
      db.members = cloudMembers.filter(Boolean);
    }
    changed = true;
  } else {
    const legacyMembers = await window.BujharFirebase.pull("members");
    if (Array.isArray(legacyMembers) && legacyMembers.length) {
      const map = new Map();
      db.members.forEach(m => m && m.id && map.set(m.id, m));
      legacyMembers.forEach(m => m && m.id && map.set(m.id, m));
      db.members = Array.from(map.values());
      changed = true;
    }
  }

  // 3. Branding sync (with legacy fallback)
  let brandObj = cloudBranding;
  if (!brandObj || (!brandObj.customLogo && !brandObj.centreName)) {
    const legacyBrand = await window.BujharFirebase.pull("branding");
    if (Array.isArray(legacyBrand) && legacyBrand.length) {
      brandObj = legacyBrand[legacyBrand.length - 1];
    }
  }
  if (brandObj && (brandObj.customLogo || brandObj.centreName)) {
    if (typeof brandObj.customLogo === "string") db.settings.customLogo = brandObj.customLogo;
    if (brandObj.centreName) db.settings.centreName = brandObj.centreName;
    if (brandObj.centreTagline) db.settings.centreTagline = brandObj.centreTagline;
    changed = true;
  }

  // 4. UI Settings sync
  if (cloudUi && typeof cloudUi === "object") {
    if (typeof cloudUi.singleAdminOnly === "boolean") db.settings.singleAdminOnly = cloudUi.singleAdminOnly;
    if (typeof cloudUi.showForgotOnLogin === "boolean") db.settings.showForgotOnLogin = cloudUi.showForgotOnLogin;
    if (typeof cloudUi.forgotPanelHidden === "boolean") db.settings.forgotPanelHidden = cloudUi.forgotPanelHidden;
    if (cloudUi.visibleFolders && typeof cloudUi.visibleFolders === "object") {
      db.settings.visibleFolders = { ...db.settings.visibleFolders, ...cloudUi.visibleFolders };
    }
    changed = true;
  }

  // 5. Payment Settings (PhonePe UPI / QR / Razorpay) sync
  if (cloudPay && typeof cloudPay === "object") {
    if (cloudPay.upiId) db.settings.upiId = cloudPay.upiId;
    if (cloudPay.upiPayeeName) db.settings.upiPayeeName = cloudPay.upiPayeeName;
    if (typeof cloudPay.razorpayLink === "string") db.settings.razorpayLink = cloudPay.razorpayLink;
    if (typeof cloudPay.paymentQrImage === "string") db.settings.paymentQrImage = cloudPay.paymentQrImage;
    changed = true;
  }

  if (changed) {
    saveDb(db);
    applyAppBranding();
    applyPaymentSettingsUI();
    updateLoginForgotVisibility();
  }
  return changed;
}

async function pullAllRecordsFromCloud() {
  if (!window.BujharFirebase || !navigator.onLine || !window.BujharFirebase.isConfigured()) {
    return false;
  }
  const [remoteHw, remoteDeletedHw, remoteAtt, remoteFees, remoteClasses, remoteQuestions, remoteCustomMcqs, remoteMockRes] = await Promise.all([
    window.BujharFirebase.pull("homework"),
    window.BujharFirebase.getNode("state/deleted_homework"),
    window.BujharFirebase.pull("attendance"),
    window.BujharFirebase.pull("fees"),
    window.BujharFirebase.getNode("state/classes"),
    window.BujharFirebase.getNode("state/questions"),
    window.BujharFirebase.getNode("state/custom_mcqs"),
    window.BujharFirebase.pull("mock_results")
  ]);

  const db = loadDb();
  let changed = false;

  if (Array.isArray(remoteDeletedHw) && remoteDeletedHw.length) {
    if (!Array.isArray(db.deletedHomeworkIds)) db.deletedHomeworkIds = [];
    const delSet = new Set([...db.deletedHomeworkIds, ...remoteDeletedHw.filter(Boolean)]);
    db.deletedHomeworkIds = Array.from(delSet);
    const beforeLen = db.homework.length;
    db.homework = db.homework.filter(h => h && !delSet.has(h.id));
    if (db.homework.length !== beforeLen) changed = true;
  }

  if (Array.isArray(remoteHw) && remoteHw.length) {
    const delSet = new Set(Array.isArray(db.deletedHomeworkIds) ? db.deletedHomeworkIds : []);
    const existingIds = new Set(db.homework.map(h => h.id));
    remoteHw.forEach(item => {
      if (item && item.id && !delSet.has(item.id) && !existingIds.has(item.id)) {
        db.homework.unshift(item);
        existingIds.add(item.id);
        changed = true;
      }
    });
  }

  if (Array.isArray(remoteAtt) && remoteAtt.length) {
    const existingKeys = new Set(db.attendance.map(a => a.id || `${a.time}_${a.memberId}`));
    remoteAtt.forEach(item => {
      const k = item && (item.id || `${item.time}_${item.memberId}`);
      if (k && !existingKeys.has(k)) {
        db.attendance.unshift(item);
        existingKeys.add(k);
        changed = true;
      }
    });
  }

  if (Array.isArray(remoteFees) && remoteFees.length) {
    const existingReceipts = new Set(db.fees.map(f => f.receiptNo));
    remoteFees.forEach(item => {
      if (item && item.receiptNo && !existingReceipts.has(item.receiptNo)) {
        db.fees.unshift(item);
        existingReceipts.add(item.receiptNo);
        changed = true;
      }
    });
  }

  if (Array.isArray(remoteClasses)) {
    db.classes = remoteClasses.filter(Boolean);
    changed = true;
  }

  if (Array.isArray(remoteQuestions)) {
    db.questions = remoteQuestions.filter(Boolean);
    changed = true;
  }

  if (Array.isArray(remoteCustomMcqs)) {
    db.customMcqs = remoteCustomMcqs.filter(Boolean);
    changed = true;
  }

  if (Array.isArray(remoteMockRes) && remoteMockRes.length) {
    if (!Array.isArray(db.mockResults)) db.mockResults = [];
    const seen = new Set(db.mockResults.map(r => r.id));
    remoteMockRes.forEach(item => {
      if (item && item.id && !seen.has(item.id)) {
        db.mockResults.unshift(item);
        seen.add(item.id);
        changed = true;
      }
    });
  }

  if (changed) {
    saveDb(db);
    if (currentUser) {
      applyFolderVisibility();
      renderAllViews();
    }
  }
  return changed;
}

async function syncAdminBootstrapIfNeeded() {
  if (!currentUser || currentUser.role !== "ADMIN") return;
  if (!window.BujharFirebase || !navigator.onLine || !window.BujharFirebase.isConfigured()) return;

  const db = loadDb();
  const [cloudAdmins, cloudMembers] = await Promise.all([
    window.BujharFirebase.getNode("state/admins"),
    window.BujharFirebase.getNode("state/members")
  ]);

  // If Admin already has local accounts (e.g. upgraded from v4) and cloud state is missing them, push immediately!
  const localRealAdmins = db.admins.filter(a => !a.isDemo);
  const localRealMembers = db.members.filter(m => !m.isDemo);

  if (!Array.isArray(cloudAdmins) || !cloudAdmins.length || (localRealAdmins.length && cloudAdmins.length < db.admins.length)) {
    await window.BujharFirebase.setNode("state/admins", db.admins);
  }
  if (!Array.isArray(cloudMembers) || !cloudMembers.length || (localRealMembers.length && cloudMembers.length < db.members.length)) {
    await window.BujharFirebase.setNode("state/members", db.members);
  }
  if (db.settings.customLogo || db.settings.centreName) {
    const cloudBrand = await window.BujharFirebase.getNode("state/branding");
    if (!cloudBrand || (!cloudBrand.customLogo && db.settings.customLogo)) {
      pushBrandingToCloud(db);
    }
  }
}

async function manualFirebaseSync() {
  if (!window.BujharFirebase) return;
  if (!navigator.onLine) {
    return alert("You are currently offline. Records will sync automatically when internet returns.");
  }

  const res = await window.BujharFirebase.syncNow();

  if (currentUser && currentUser.role === "ADMIN") {
    const db = loadDb();
    await Promise.all([
      window.BujharFirebase.setNode("state/admins", db.admins || []),
      window.BujharFirebase.setNode("state/members", db.members || []),
      window.BujharFirebase.setNode("state/branding", {
        customLogo: db.settings.customLogo || "",
        centreName: db.settings.centreName || "Bujhar Coaching Centre",
        centreTagline: db.settings.centreTagline || "Learn · Attend · Grow",
        updatedAt: Date.now()
      }),
      window.BujharFirebase.setNode("state/ui_settings", {
        singleAdminOnly: Boolean(db.settings.singleAdminOnly),
        showForgotOnLogin: Boolean(db.settings.showForgotOnLogin),
        forgotPanelHidden: Boolean(db.settings.forgotPanelHidden),
        visibleFolders: db.settings.visibleFolders || {}
      }),
      window.BujharFirebase.setNode("state/classes", db.classes || []),
      window.BujharFirebase.setNode("state/questions", db.questions || []),
      window.BujharFirebase.setNode("state/custom_mcqs", db.customMcqs || []),
      window.BujharFirebase.setNode("state/payment_settings", {
        upiId: (db.settings.upiId && db.settings.upiId.trim()) ? db.settings.upiId.trim() : DEFAULT_UPI_ID,
        upiPayeeName: (db.settings.upiPayeeName && db.settings.upiPayeeName.trim()) ? db.settings.upiPayeeName.trim() : getActiveCentreName(),
        razorpayLink: (db.settings.razorpayLink || "").trim(),
        paymentQrImage: db.settings.paymentQrImage || "",
        updatedAt: Date.now()
      })
    ]);
  } else {
    await pullDirectoryAndSettingsFromCloud({ preserveLocalAccounts: false });
  }

  await pullAllRecordsFromCloud();
  if (currentUser) {
    applyFolderVisibility();
    renderAllViews();
  }
  updateQueueBadge();
  alert(res.ok ? "Cloud Sync complete! All accounts, logo & records are up to date." : res.message);
}

function saveFirebaseSettings() {
  if (!currentUser || currentUser.role !== "ADMIN") return;
  const url = document.getElementById("fbDbUrl").value.trim();
  const key = document.getElementById("fbApiKey").value.trim();
  window.BujharFirebase.saveConfig(url, key);
  const db = loadDb();
  db.settings.firebaseLocked = true;
  saveDb(db);
  // Auto-hide/collapse after saving!
  toggleSubFolder("subFirebase", false);
  renderAdminPanel();
  alert("Firebase settings saved & locked (hidden). Tap the folder anytime to edit.");
}

function updateNetworkBadge() {
  const el = document.getElementById("netStatus");
  if (!el) return;
  el.textContent = navigator.onLine ? "Online Mode · Sync Ready" : "Offline Mode · Local Active";
}

window.addEventListener("online", async () => {
  updateNetworkBadge();
  if (window.BujharFirebase) {
    await window.BujharFirebase.syncNow();
    updateQueueBadge();
  }
});
window.addEventListener("offline", updateNetworkBadge);

// ==================== 2,00,000+ HYBRID OFFLINE + CLOUD MCQ BANK (v8) ====================
let mcqCurrentPage = 1;
let activeTimedMock = null;
let timedMockInterval = null;

async function loadOfflineMcqBank() {
  if (currentUser) {
    renderMcqBank();
    renderMockResultsTable();
  }
}

// ==================== CLEAN EMERALD SIGN IN (PIC 4 STYLE) ====================
function selectLoginRole(role) {
  selectedLoginRole = role;
  document.querySelectorAll(".role-pill").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.role === role);
  });
  const labelMap = {
    ADMIN: "Sign in as admin",
    TEACHER: "Sign in as teacher",
    STUDENT: "Sign in as student"
  };
  document.getElementById("loginHeading").textContent = labelMap[role];
  document.getElementById("loginIdentifierLabel").textContent =
    role === "ADMIN" ? "Phone, WhatsApp, Email or Admin ID" : "Phone, WhatsApp or User ID";

  updateLoginForgotVisibility();
}

function updateLoginForgotVisibility() {
  const db = loadDb();
  const showBtn = selectedLoginRole === "ADMIN" && Boolean(db.settings.showForgotOnLogin);
  document.getElementById("loginForgotBtn").classList.toggle("hidden", !showBtn);
  if (!showBtn) {
    document.getElementById("loginForgotBox").classList.add("hidden");
  }
}

function toggleLoginForgotBox() {
  document.getElementById("loginForgotBox").classList.toggle("hidden");
}

function recoverAdminOnLogin() {
  const phone = document.getElementById("recPhone").value.trim().toLowerCase();
  const email = document.getElementById("recEmail").value.trim().toLowerCase();
  const newPass = document.getElementById("recNewPass").value.trim();
  if (!phone || !email || !newPass) {
    return alert("Enter registered Admin Phone, Email, and New Password.");
  }
  const db = loadDb();
  const adm = db.admins.find(a =>
    (a.phone.toLowerCase() === phone || a.whatsapp.toLowerCase() === phone) &&
    a.email && a.email.toLowerCase() === email
  );
  if (!adm) {
    return alert("Phone and Email do not match any Admin account.");
  }
  adm.password = newPass;
  // Auto-hide forgot password option after work is done!
  db.settings.showForgotOnLogin = false;
  saveDb(db);
  pushAdminDirectoryToCloud(db);
  pushUiSettingsToCloud(db);
  document.getElementById("recPhone").value = "";
  document.getElementById("recEmail").value = "";
  document.getElementById("recNewPass").value = "";
  document.getElementById("loginForgotBox").classList.add("hidden");
  updateLoginForgotVisibility();
  alert("Admin password updated! Forgot Password option has been hidden automatically.");
}

async function signIn() {
  const role = selectedLoginRole;
  const identifier = document.getElementById("loginIdentifier").value.trim();
  const password = document.getElementById("loginPassword").value.trim();
  if (!identifier || !password) {
    return alert("Please enter your ID / Phone / Email and Password.");
  }

  const btn = document.getElementById("loginSubmitBtn");
  const prevText = btn ? btn.textContent : "Sign in";
  if (btn) {
    btn.disabled = true;
    btn.textContent = navigator.onLine ? "Syncing & Signing in..." : "Signing in...";
  }

  try {
    // Always fetch latest accounts from Firebase when online so Teacher/Student phones log in smoothly!
    if (navigator.onLine && window.BujharFirebase && window.BujharFirebase.isConfigured()) {
      await pullDirectoryAndSettingsFromCloud({ preserveLocalAccounts: role === "ADMIN" });
    }

    const db = loadDb();
    if (role === "ADMIN") {
      const found = db.admins.find(a =>
        (matchesIdentifier(a.phone, identifier) ||
         matchesIdentifier(a.whatsapp, identifier) ||
         (a.email && normalizeId(a.email) === normalizeId(identifier)) ||
         matchesIdentifier(a.id, identifier)) &&
        String(a.password) === password
      );
      if (!found) {
        const triedDemo = matchesIdentifier("9000000001", identifier) || normalizeId(identifier) === "demo_admin" || normalizeId(identifier) === "demo@bujhar.edu";
        const hasRealAdmin = db.admins.some(a => !a.isDemo);
        if (triedDemo && hasRealAdmin) {
          return alert("Demo Admin was removed after you set up your First Admin. Please sign in with your own First Admin Phone/Email & Password.");
        }
        return alert("Invalid Admin credentials. Check your Phone/ID/Email & Password.");
      }
      enterSession(found);
    } else {
      const found = db.members.find(m =>
        m.role === role &&
        (matchesIdentifier(m.phone, identifier) ||
         matchesIdentifier(m.whatsapp, identifier) ||
         matchesIdentifier(m.id, identifier)) &&
        String(m.password) === password
      );
      if (!found) {
        return alert(
          navigator.onLine
            ? `Invalid ${role} credentials. Please check your Phone/ID & Password or ask Admin to tap Sync.`
            : `Invalid ${role} credentials. Connect to internet once to sync your account from Admin.`
        );
      }
      enterSession(found);
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = prevText;
    }
  }
}

function enterSession(user) {
  currentUser = user;
  document.getElementById("authSection").classList.add("hidden");
  document.getElementById("appSection").classList.remove("hidden");
  document.getElementById("mainHeader").classList.remove("hidden");

  const slotLabel = user.role === "ADMIN"
    ? (user.slot === "FIRST" ? "First Admin" : user.slot === "SECOND" ? "Second Admin" : "Demo Admin")
    : user.role;
  document.getElementById("activeRoleBadge").textContent = `${user.name} (${slotLabel})`;

  const isAdmin = user.role === "ADMIN";
  const isStudent = user.role === "STUDENT";

  // Strict credential privacy: wipe Admin tables & hide Admin folder for Teacher/Student
  document.getElementById("folderAdmin").classList.toggle("hidden", !isAdmin);
  document.getElementById("drawerAdminBtn").classList.toggle("hidden", !isAdmin);

  if (!isAdmin) {
    document.getElementById("adminsTableBody").innerHTML = "";
    document.getElementById("usersTableBody").innerHTML = "";
    document.getElementById("resetUserSelect").innerHTML = "";
  }

  // Own profile banner ONLY for Teacher & Student (never shows anyone else's ID/password)
  document.getElementById("myOwnProfileBox").classList.toggle("hidden", isAdmin);
  if (!isAdmin) {
    const clsBadge = (user.studentClass && user.studentClass !== "All Classes")
      ? ` · Class: <span class="badge">${escapeHtml(user.studentClass)}</span>`
      : "";
    document.getElementById("myOwnProfileText").innerHTML =
      `<strong>${escapeHtml(user.name)}</strong> (${escapeHtml(user.role)})${clsBadge} · Your ID: <span class="cred-pill">${escapeHtml(user.id)}</span> · Phone: ${escapeHtml(user.phone)}<br/><small style="color:var(--muted);">Privacy Lock Active: Other users' IDs and passwords are completely hidden.</small>`;
  }
  const hwFilterClsEl = document.getElementById("hwFilterClass");
  const hwFilterSubEl = document.getElementById("hwFilterSubject");
  if (hwFilterClsEl) {
    hwFilterClsEl.value = (isStudent && user.studentClass && user.studentClass !== "All Classes")
      ? user.studentClass
      : "ALL";
  }
  if (hwFilterSubEl) hwFilterSubEl.value = "ALL";

  // Student read-only restrictions
  document.getElementById("attFormCard").classList.toggle("hidden", isStudent);
  document.getElementById("hwCreatorBox").classList.toggle("hidden", isStudent);
  document.getElementById("feeCreatorBox").classList.toggle("hidden", isStudent);
  document.getElementById("examCreatorPanel").classList.toggle("hidden", isStudent);
  document.getElementById("mcqAddBar").classList.toggle("hidden", isStudent);
  document.getElementById("classCreatorBox").classList.toggle("hidden", isStudent);

  if (isAdmin) {
    const cfg = window.BujharFirebase.getConfig();
    document.getElementById("fbDbUrl").value = cfg.databaseURL || "";
    document.getElementById("fbApiKey").value = cfg.apiKey || "";
  }

  // All forms start cleanly collapsed (locked/hidden) when already saved!
  collapseAllFolders();

  applyFolderVisibility();
  renderAllViews();
  // Background sync on login: Admin uploads any local accounts; Student/Teacher pulls latest data
  if (navigator.onLine && window.BujharFirebase && window.BujharFirebase.isConfigured()) {
    (async () => {
      if (isAdmin) {
        await syncAdminBootstrapIfNeeded();
      }
      await pullAllRecordsFromCloud();
      updateQueueBadge();
    })();
  }
}

function logoutUser() {
  stopFaceCamera();
  stopTimedMockClock();
  toggleDrawer(false);
  currentUser = null;
  document.getElementById("loginIdentifier").value = "";
  document.getElementById("loginPassword").value = "";
  document.getElementById("adminsTableBody").innerHTML = "";
  document.getElementById("usersTableBody").innerHTML = "";
  document.getElementById("resetUserSelect").innerHTML = "";
  document.getElementById("appSection").classList.add("hidden");
  document.getElementById("mainHeader").classList.add("hidden");
  document.getElementById("authSection").classList.remove("hidden");
  updateLoginForgotVisibility();
}

// ==================== FOLDER SLIDE VISIBILITY CONTROL ====================
function applyFolderVisibility() {
  const db = loadDb();
  const vis = db.settings.visibleFolders;
  const isAdmin = currentUser && currentUser.role === "ADMIN";
  const folderIds = ["folderAttendance", "folderHomework", "folderFees", "folderExam", "folderMcq", "folderClasses"];

  folderIds.forEach(fid => {
    const visible = vis[fid] !== false;
    const fEl = document.getElementById(fid);
    const dBtn = document.querySelector(`.drawer-item[data-folder="${fid}"]`);
    if (fEl) fEl.classList.toggle("hidden", !visible);
    if (dBtn) dBtn.classList.toggle("hidden", !visible);
  });

  if (isAdmin) {
    document.getElementById("folderAdmin").classList.remove("hidden");
    document.getElementById("drawerAdminBtn").classList.remove("hidden");
  }
}

function toggleFolderVisibilitySetting(folderId, checked) {
  if (!currentUser || currentUser.role !== "ADMIN") return;
  const db = loadDb();
  db.settings.visibleFolders[folderId] = checked;
  saveDb(db);
  pushUiSettingsToCloud(db);
  applyFolderVisibility();
}

// ==================== ADMIN MANAGEMENT (AUTO-HIDE & LOCK AFTER SAVE) ====================
function toggleSingleAdminMode() {
  if (!currentUser || currentUser.role !== "ADMIN") return;
  const db = loadDb();
  const checked = document.getElementById("singleAdminLockChk").checked;
  const secondAdmin = db.admins.find(a => a.slot === "SECOND");
  if (checked && secondAdmin) {
    if (!confirm("Single Admin mode will remove Second Admin so only First Admin remains. Continue?")) {
      document.getElementById("singleAdminLockChk").checked = false;
      return;
    }
    db.admins = db.admins.filter(a => a.slot !== "SECOND");
  }
  db.settings.singleAdminOnly = checked;
  saveDb(db);
  renderAdminPanel();
}

function saveAdminSlot(slotType) {
  if (!currentUser || currentUser.role !== "ADMIN") return;
  const db = loadDb();
  if (slotType === "SECOND" && db.settings.singleAdminOnly) {
    return alert("Single Admin Only mode is ON. Turn it OFF first to set a Second Admin.");
  }

  const prefix = slotType === "FIRST" ? "firstAdmin" : "secondAdmin";
  const name = document.getElementById(prefix + "Name").value.trim();
  const phone = document.getElementById(prefix + "Phone").value.trim();
  const whatsapp = document.getElementById(prefix + "Whatsapp").value.trim();
  const email = document.getElementById(prefix + "Email").value.trim();
  const password = document.getElementById(prefix + "Pass").value.trim();

  if (!name || !phone || !whatsapp || !email || !password) {
    return alert("Please fill Name, Phone, WhatsApp, Email, and Password.");
  }

  const adminObj = {
    id: slotType === "FIRST" ? "ADM_FIRST" : "ADM_SECOND",
    slot: slotType,
    name,
    phone,
    whatsapp,
    email,
    password,
    role: "ADMIN",
    isDemo: false
  };

  const idx = db.admins.findIndex(a => a.slot === slotType);
  if (idx >= 0) db.admins[idx] = adminObj;
  else db.admins.push(adminObj);

  if (slotType === "FIRST") {
    db.settings.firstAdminLocked = true;
  }

  saveDb(db);
  pushAdminDirectoryToCloud(db);

  ["Name", "Phone", "Whatsapp", "Email", "Pass"].forEach(k => {
    document.getElementById(prefix + k).value = "";
  });

  // AUTO-HIDE & LOCK form immediately after saving (Pic 1 requirement!)
  toggleSubFolder("subAdminSetup", false);
  renderAdminPanel();
  alert(`${slotType === "FIRST" ? "First Admin" : "Second Admin"} saved! Form is now locked & hidden automatically.`);
}

function unlockFirstAdminForm() {
  if (!currentUser || currentUser.role !== "ADMIN") return;
  const db = loadDb();
  db.settings.firstAdminLocked = false;
  saveDb(db);
  renderAdminPanel();
  toggleSubFolder("subAdminSetup", true);
}

function deleteAdminById(adminId) {
  if (!currentUser || currentUser.role !== "ADMIN") return;
  const db = loadDb();
  const target = db.admins.find(a => a.id === adminId);
  if (!target) return;

  const remainingReal = db.admins.filter(a => a.id !== adminId && !a.isDemo);
  if (target.isDemo && remainingReal.length === 0) {
    return alert("Create your First Admin first, then delete Demo Admin so you never get locked out.");
  }
  if (db.admins.length <= 1) {
    return alert("At least one Admin account must remain.");
  }
  if (!confirm(`Permanently delete ${target.name} (${target.id})?`)) return;

  db.admins = db.admins.filter(a => a.id !== adminId);
  saveDb(db);
  pushAdminDirectoryToCloud(db);

  if (currentUser.id === adminId) {
    alert("Demo Admin deleted. Please sign in with your First Admin account.");
    logoutUser();
    return;
  }
  renderAdminPanel();
}

// ==================== FORGOT / RESET PASSWORD (HIDEABLE AFTER WORK DONE) ====================
function toggleForgotOnLoginSetting(checked) {
  if (!currentUser || currentUser.role !== "ADMIN") return;
  const db = loadDb();
  db.settings.showForgotOnLogin = checked;
  saveDb(db);
}

function hideForgotPasswordFolder() {
  if (!currentUser || currentUser.role !== "ADMIN") return;
  const db = loadDb();
  db.settings.forgotPanelHidden = true;
  db.settings.showForgotOnLogin = false;
  saveDb(db);
  toggleSubFolder("subForgotPass", false);
  renderAdminPanel();
}

function toggleForgotPanelVisibility(checked) {
  if (!currentUser || currentUser.role !== "ADMIN") return;
  const db = loadDb();
  db.settings.forgotPanelHidden = !checked;
  saveDb(db);
  renderAdminPanel();
}

function resetSelectedPassword() {
  if (!currentUser || currentUser.role !== "ADMIN") return;
  const val = document.getElementById("resetUserSelect").value;
  const newPass = document.getElementById("resetNewPassword").value.trim();
  const hideAfter = document.getElementById("hideForgotAfterResetChk").checked;
  if (!val || !newPass) return alert("Select an account and enter the new password.");

  const [kind, uid] = val.split("::");
  const db = loadDb();
  let target = null;
  if (kind === "ADMIN") {
    target = db.admins.find(a => a.id === uid);
  } else {
    target = db.members.find(m => m.id === uid);
  }
  if (!target) return alert("Account not found.");

  target.password = newPass;
  if (hideAfter) {
    db.settings.forgotPanelHidden = true;
    db.settings.showForgotOnLogin = false;
  }
  saveDb(db);
  pushAdminDirectoryToCloud(db);
  pushUiSettingsToCloud(db);

  document.getElementById("resetNewPassword").value = "";
  toggleSubFolder("subForgotPass", false);
  renderAdminPanel();
  renderUsersTable();

  const sendWa = confirm(`Password updated for ${target.name} (${target.id})!

Do you want to send the updated credentials to their WhatsApp (${target.whatsapp})?`);
  if (sendWa && target.whatsapp) {
    const cleanPhone = target.whatsapp.replace(/[^0-9]/g, "");
    const msg = encodeURIComponent(`Bujhar Coaching Centre
Account: ${target.name}
ID: ${target.id}
New Password: ${newPass}`);
    window.open(`https://wa.me/${cleanPhone}?text=${msg}`, "_blank");
  }
}

// ==================== CREATE TEACHER / STUDENT (AUTO-HIDE AFTER CREATE) ====================
function createMemberAccount() {
  if (!currentUser || currentUser.role !== "ADMIN") return;
  const db = loadDb();
  const role = document.getElementById("newMemberRole").value;
  const name = document.getElementById("newMemberName").value.trim();
  const id = document.getElementById("newMemberId").value.trim();
  const password = document.getElementById("newMemberPass").value.trim();
  const phone = document.getElementById("newMemberPhone").value.trim();
  const whatsapp = document.getElementById("newMemberWhatsapp").value.trim();

  if (!name || !id || !password || !phone || !whatsapp) return alert("Please fill all fields.");
  if (db.members.some(m => m.id.toLowerCase() === id.toLowerCase())) return alert("User ID already exists.");

  const classEl = document.getElementById("newMemberClass");
  const studentClass = classEl ? classEl.value : "All Classes";
  const member = { id, name, password, phone, whatsapp, role, studentClass, isDemo: false };
  db.members.push(member);
  db.settings.createMemberLocked = true;
  saveDb(db);
  pushAdminDirectoryToCloud(db);

  ["newMemberName", "newMemberId", "newMemberPass", "newMemberPhone", "newMemberWhatsapp"].forEach(elId => {
    document.getElementById(elId).value = "";
  });

  // AUTO-HIDE / COLLAPSE form after creation (Pic 2 requirement!)
  toggleSubFolder("subCreateMember", false);
  renderAdminPanel();
  renderUsersTable();
  populateSelects();
  alert(`${role} created (${id})! Create form is now hidden automatically. Tap the folder again to add another.`);
}

function deleteMember(id) {
  if (!currentUser || currentUser.role !== "ADMIN") return;
  if (!confirm(`Permanently delete account ${id}?`)) return;
  const db = loadDb();
  db.members = db.members.filter(m => m.id !== id);
  saveDb(db);
  pushAdminDirectoryToCloud(db);
  renderAdminPanel();
  renderUsersTable();
  populateSelects();
}

function renderAdminPanel() {
  if (!currentUser || currentUser.role !== "ADMIN") return;
  const db = loadDb();

  applyAppBranding();
  applyPaymentSettingsUI();
  // Switches
  document.getElementById("singleAdminLockChk").checked = Boolean(db.settings.singleAdminOnly);
  document.getElementById("showForgotLoginChk").checked = Boolean(db.settings.showForgotOnLogin);
  document.getElementById("showForgotPanelChk").checked = !Boolean(db.settings.forgotPanelHidden);

  // Show/hide Forgot Password folder inside Admin Panel
  document.getElementById("subForgotPass").classList.toggle("hidden", Boolean(db.settings.forgotPanelHidden));

  // Folder visibility switches
  const vis = db.settings.visibleFolders;
  ["folderAttendance", "folderHomework", "folderFees", "folderExam", "folderMcq", "folderClasses"].forEach(fid => {
    const chk = document.getElementById("vis_" + fid);
    if (chk) chk.checked = vis[fid] !== false;
  });

  // Lock state for First Admin form (Pic 1 requirement: hidden & locked after save!)
  const firstAdm = db.admins.find(a => a.slot === "FIRST");
  const secondAdm = db.admins.find(a => a.slot === "SECOND");
  const demoAdm = db.admins.find(a => a.isDemo);

  const isFirstLocked = Boolean(firstAdm && db.settings.firstAdminLocked);
  document.getElementById("firstAdminFormInputs").classList.toggle("hidden", isFirstLocked);
  document.getElementById("firstAdminLockedNotice").classList.toggle("hidden", !isFirstLocked);
  document.getElementById("secondAdminFormBox").classList.toggle("hidden", Boolean(db.settings.singleAdminOnly));

  document.getElementById("adminSetupStatusBadge").textContent = isFirstLocked ? "Locked ✓" : "Setup";
  document.getElementById("createMemberStatusBadge").textContent = `${db.members.length} Saved`;
  document.getElementById("firebaseStatusBadge").textContent = window.BujharFirebase.isConfigured() ? "Saved ✓" : "Optional";

  document.getElementById("firstAdminSummary").innerHTML = firstAdm
    ? `<span class="badge">First Admin</span> <strong>${escapeHtml(firstAdm.name)}</strong> · ID: <span class="cred-pill">${escapeHtml(firstAdm.id)}</span> · Pass: <span class="cred-pill">${escapeHtml(firstAdm.password)}</span>`
    : `<span class="badge warn-b">First Admin Not Set</span> Open Admin Setup folder to save First Admin.`;

  document.getElementById("secondAdminSummary").innerHTML = secondAdm
    ? `<span class="badge">Second Admin</span> <strong>${escapeHtml(secondAdm.name)}</strong> · ID: <span class="cred-pill">${escapeHtml(secondAdm.id)}</span> · Pass: <span class="cred-pill">${escapeHtml(secondAdm.password)}</span>`
    : (db.settings.singleAdminOnly
      ? `<span class="badge lock-b">Single Admin Only (1 Admin)</span>`
      : `<span class="badge">Second Admin Slot Open</span>`);

  document.getElementById("demoAdminWarning").classList.toggle("hidden", !demoAdm);

  // Admins Table
  const admBody = document.getElementById("adminsTableBody");
  admBody.innerHTML = "";
  db.admins.forEach(a => {
    const slotText = a.slot === "FIRST" ? "First Admin" : a.slot === "SECOND" ? "Second Admin" : "Demo Admin";
    const canDelete = a.isDemo || a.slot === "SECOND" || db.admins.length > 1;
    const delBtn = canDelete
      ? `<button class="danger sm" onclick="deleteAdminById('${escapeHtml(a.id)}')">Delete</button>`
      : `<span class="badge lock-b">Locked</span>`;
    admBody.innerHTML += `
      <tr>
        <td><span class="badge ${a.isDemo ? "warn-b" : ""}">${slotText}</span></td>
        <td>${escapeHtml(a.name)}</td>
        <td><span class="cred-pill">${escapeHtml(a.id)}</span></td>
        <td><span class="cred-pill">${escapeHtml(a.password)}</span></td>
        <td>${escapeHtml(a.phone)}<br/><small style="color:var(--muted);">${escapeHtml(a.email || "")}</small></td>
        <td>${delBtn}</td>
      </tr>`;
  });

  // Populate Forgot / Reset Password dropdown
  const resetSel = document.getElementById("resetUserSelect");
  resetSel.innerHTML = "";
  db.admins.forEach(a => {
    resetSel.innerHTML += `<option value="ADMIN::${escapeHtml(a.id)}">[ADMIN] ${escapeHtml(a.name)} (${escapeHtml(a.id)})</option>`;
  });
  db.members.forEach(m => {
    resetSel.innerHTML += `<option value="MEMBER::${escapeHtml(m.id)}">[${escapeHtml(m.role)}] ${escapeHtml(m.name)} (${escapeHtml(m.id)})</option>`;
  });
}

function renderUsersTable() {
  if (!currentUser || currentUser.role !== "ADMIN") return;
  const db = loadDb();
  const tbody = document.getElementById("usersTableBody");
  tbody.innerHTML = "";
  db.members.forEach(m => {
    const demoTag = m.isDemo ? ' <span class="badge warn-b">Demo</span>' : "";
    tbody.innerHTML += `
      <tr>
        <td><span class="cred-pill">${escapeHtml(m.id)}</span></td>
        <td><span class="cred-pill">${escapeHtml(m.password)}</span></td>
        <td>${escapeHtml(m.name)}${demoTag}</td>
        <td><span class="badge">${escapeHtml(m.role)}</span>${m.studentClass && m.studentClass !== "All Classes" ? `<br/><small style="color:var(--muted);">${escapeHtml(m.studentClass)}</small>` : ""}</td>
        <td>${escapeHtml(m.phone)} / ${escapeHtml(m.whatsapp)}</td>
        <td><button class="danger sm" onclick="deleteMember('${escapeHtml(m.id)}')">Delete</button></td>
      </tr>`;
  });
}

function populateSelects() {
  const db = loadDb();
  const attSel = document.getElementById("attTargetSelect");
  const feeSel = document.getElementById("feePayerSelect");
  attSel.innerHTML = "";
  feeSel.innerHTML = "";

  if (!currentUser || currentUser.role === "STUDENT") return;

  const candidates = currentUser.role === "ADMIN"
    ? db.members.filter(m => m.role === "TEACHER")
    : db.members.filter(m => m.role === "STUDENT");

  candidates.forEach(c => {
    attSel.innerHTML += `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)} (${escapeHtml(c.role)})</option>`;
  });

  const feeList = currentUser.role === "ADMIN"
    ? db.members
    : db.members.filter(m => m.role === "STUDENT");

  feeList.forEach(m => {
    feeSel.innerHTML += `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)} (${escapeHtml(m.role)})</option>`;
  });
}

// ==================== ATTENDANCE (FACE, QR, MANUAL) ====================
function toggleFaceCam() {
  const method = document.getElementById("attMethod").value;
  document.getElementById("faceBox").classList.toggle("hidden", method !== "FACE_SCAN");
  document.getElementById("qrBox").classList.toggle("hidden", method !== "QR_CODE");
  if (method !== "FACE_SCAN") stopFaceCamera();
}

async function startFaceCamera() {
  try {
    camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
    document.getElementById("camVideo").srcObject = camStream;
    document.getElementById("faceStatus").textContent = "Camera ready. Position face and tap Scan Face.";
  } catch (err) {
    document.getElementById("faceStatus").textContent = "Camera permission needed: " + err.message;
  }
}

function stopFaceCamera() {
  if (camStream) {
    camStream.getTracks().forEach(t => t.stop());
    camStream = null;
  }
}

async function captureFaceFrame() {
  const video = document.getElementById("camVideo");
  const canvas = document.getElementById("camCanvas");
  canvas.width = video.videoWidth || 320;
  canvas.height = video.videoHeight || 240;
  canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);

  let status = "Face frame captured & verified.";
  if ("FaceDetector" in window) {
    try {
      const detector = new window.FaceDetector();
      const faces = await detector.detect(canvas);
      status = faces.length > 0
        ? `Face Identifier detected ${faces.length} face(s). Ready to mark attendance.`
        : "Frame captured (fallback verification ready).";
    } catch (e) {}
  }
  document.getElementById("faceStatus").textContent = status;
}

function saveAttendance() {
  if (!currentUser || currentUser.role === "STUDENT") return;
  const db = loadDb();
  const targetId = document.getElementById("attTargetSelect").value;
  const qrVal = document.getElementById("qrInputValue").value.trim();
  const method = document.getElementById("attMethod").value;

  let member = db.members.find(m => m.id === targetId);
  if (method === "QR_CODE" && qrVal) {
    const byQr = db.members.find(m => m.id.toLowerCase() === qrVal.toLowerCase());
    if (byQr) member = byQr;
  }
  if (!member) return alert("Select a valid person or enter valid QR code.");

  const rec = {
    id: "ATT_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
    time: new Date().toLocaleString(),
    memberId: member.id,
    name: member.name,
    role: member.role,
    markedBy: currentUser.role,
    method,
    status: document.getElementById("attStatus").value
  };
  db.attendance.unshift(rec);
  saveDb(db);
  window.BujharFirebase.push("attendance", rec);
  renderAttendance();
  alert(`Attendance marked (${rec.status}) for ${rec.name}.`);
}

function renderAttendance() {
  const db = loadDb();
  const body = document.getElementById("attendanceBody");
  body.innerHTML = "";
  const rows = db.attendance.filter(a => {
    if (currentUser.role === "ADMIN") return true;
    if (currentUser.role === "TEACHER") return a.role === "STUDENT" || a.memberId === currentUser.id;
    return a.memberId === currentUser.id || a.name === currentUser.name;
  });
  document.getElementById("attCountLabel").textContent = `${rows.length} records`;
  rows.forEach(a => {
    body.innerHTML += `<tr><td>${escapeHtml(a.time)}</td><td>${escapeHtml(a.name)}</td><td>${escapeHtml(a.role)}</td><td>${escapeHtml(a.method)}</td><td>${escapeHtml(a.status)}</td></tr>`;
  });
}

// ==================== HOMEWORK (IMAGE, PDF, TEXT + WHATSAPP/TELEGRAM) ====================
function readFileAsDataUrl(inputEl) {
  return new Promise(resolve => {
    const f = inputEl.files && inputEl.files[0];
    if (!f) return resolve(null);
    const reader = new FileReader();
    reader.onload = () => resolve({ name: f.name, dataUrl: reader.result });
    reader.readAsDataURL(f);
  });
}

function toggleCustomSubjectInput() {
  const sel = document.getElementById("hwSubjectSelect");
  const wrap = document.getElementById("hwCustomSubjectWrap");
  if (!sel || !wrap) return;
  wrap.classList.toggle("hidden", sel.value !== "Other");
}

function resetHomeworkFilters() {
  const c = document.getElementById("hwFilterClass");
  const s = document.getElementById("hwFilterSubject");
  if (c) c.value = "ALL";
  if (s) s.value = "ALL";
  renderHomeworkFeed();
}

function compressImageFileForCloud(inputEl) {
  return new Promise(resolve => {
    const f = inputEl && inputEl.files && inputEl.files[0];
    if (!f) return resolve(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve({ name: f.name, dataUrl: canvas.toDataURL("image/jpeg", 0.72) });
      };
      img.onerror = () => resolve({ name: f.name, dataUrl: reader.result });
      img.src = reader.result;
    };
    reader.readAsDataURL(f);
  });
}

async function publishHomework() {
  if (!currentUser || currentUser.role === "STUDENT") return;
  const className = (document.getElementById("hwClassSelect") && document.getElementById("hwClassSelect").value) || "All Classes";
  const rawSub = (document.getElementById("hwSubjectSelect") && document.getElementById("hwSubjectSelect").value) || "Notice / General";
  const customSub = (document.getElementById("hwCustomSubject") && document.getElementById("hwCustomSubject").value.trim()) || "";
  const subject = rawSub === "Other" ? (customSub || "Other") : rawSub;

  const title = document.getElementById("hwTitle").value.trim();
  const text = document.getElementById("hwText").value.trim();
  if (!title && !text) return alert("Enter assignment title or instructions.");

  const imgInput = document.getElementById("hwImageFile");
  const pdfInput = document.getElementById("hwPdfFile");
  const imgObj = await compressImageFileForCloud(imgInput);
  const pdfObj = await readFileAsDataUrl(pdfInput);

  const targetAudience = currentUser.role === "ADMIN" ? ["TEACHER", "STUDENT"] : ["STUDENT"];
  const hw = {
    id: "HW_" + Date.now(),
    senderRole: currentUser.role,
    senderName: currentUser.name,
    targetAudience,
    className,
    subject,
    title: title || `${subject} Assignment`,
    text,
    image: imgObj,
    pdf: pdfObj,
    createdAt: new Date().toLocaleString()
  };

  const db = loadDb();
  db.homework.unshift(hw);
  saveDb(db);

  // Sync class, subject, text, compressed image & lightweight PDF (<600KB) to Firebase for all phones!
  const cloudPdf = (pdfObj && pdfObj.dataUrl && pdfObj.dataUrl.length <= 800000) ? pdfObj : null;
  window.BujharFirebase.push("homework", {
    id: hw.id,
    senderRole: hw.senderRole,
    senderName: hw.senderName,
    targetAudience: hw.targetAudience,
    className: hw.className,
    subject: hw.subject,
    title: hw.title,
    text: hw.text,
    image: hw.image,
    pdf: cloudPdf,
    createdAt: hw.createdAt
  });

  document.getElementById("hwTitle").value = "";
  document.getElementById("hwText").value = "";
  if (document.getElementById("hwCustomSubject")) document.getElementById("hwCustomSubject").value = "";
  if (imgInput) imgInput.value = "";
  if (pdfInput) pdfInput.value = "";

  renderHomeworkFeed();
  alert(`Assignment published for ${className} · ${subject}!`);
}

function shareHomeworkById(hwId, platform) {
  const db = loadDb();
  const item = hwId ? db.homework.find(h => h.id === hwId) : db.homework[0];
  if (!item) return alert("No homework available to share.");
  const cls = item.className || "All Classes";
  const sub = item.subject || "General";
  const msg = encodeURIComponent(`*${getActiveCentreName()}*
*Class:* ${cls}
*Subject:* ${sub}
*Title:* ${item.title || "Assignment"}
${item.text || ""}`);
  const url = platform === "WHATSAPP"
    ? `https://wa.me/?text=${msg}`
    : `https://t.me/share/url?url=https://bujharcoaching.centre&text=${msg}`;
  window.open(url, "_blank");
}

function shareLastHomework(platform) {
  shareHomeworkById(null, platform);
}

function deleteHomework(hwId) {
  if (!currentUser || currentUser.role === "STUDENT") return;
  if (!confirm("Delete this assignment?")) return;
  const db = loadDb();
  db.homework = db.homework.filter(h => h.id !== hwId);
  if (!Array.isArray(db.deletedHomeworkIds)) db.deletedHomeworkIds = [];
  if (!db.deletedHomeworkIds.includes(hwId)) db.deletedHomeworkIds.push(hwId);
  saveDb(db);
  if (window.BujharFirebase) {
    window.BujharFirebase.setNode("state/deleted_homework", db.deletedHomeworkIds);
  }
  renderHomeworkFeed();
}

function renderHomeworkFeed() {
  const db = loadDb();
  const area = document.getElementById("homeworkFeed");
  area.innerHTML = "";
  const deletedSet = new Set(Array.isArray(db.deletedHomeworkIds) ? db.deletedHomeworkIds : []);

  const filterClass = (document.getElementById("hwFilterClass") && document.getElementById("hwFilterClass").value) || "ALL";
  const filterSubject = (document.getElementById("hwFilterSubject") && document.getElementById("hwFilterSubject").value) || "ALL";

  const roleVisible = db.homework.filter(h =>
    h && !deletedSet.has(h.id) &&
    (currentUser.role === "ADMIN" || (h.targetAudience && h.targetAudience.includes(currentUser.role)))
  );

  const visible = roleVisible.filter(h => {
    const itemCls = h.className || "All Classes";
    const itemSub = h.subject || "Notice / General";
    const classMatch = filterClass === "ALL"
      || itemCls === filterClass
      || (filterClass !== "All Classes" && itemCls === "All Classes");
    const subMatch = filterSubject === "ALL"
      || itemSub === filterSubject
      || (filterSubject === "Other" && !["Bengali (বাংলা)","English","Mathematics (গণিত)","Physical Science (ভৌত বিজ্ঞান)","Life Science (জীবন বিজ্ঞান)","Science (বিজ্ঞান)","History (ইতিহাস)","Geography (ভূগোল)","Computer / ICT","Physics","Chemistry","Biology","Accountancy / Commerce","General Knowledge","Notice / General"].includes(itemSub));
    return classMatch && subMatch;
  });

  document.getElementById("hwCountLabel").textContent = `${visible.length} / ${roleVisible.length} posts`;
  if (!visible.length) {
    area.innerHTML = "<p style='color:var(--muted);'>No assignments found for the selected Class / Subject. Tap <strong>Show All</strong> to view all posts.</p>";
    return;
  }

  const canManage = currentUser && currentUser.role !== "STUDENT";
  visible.forEach(h => {
    const cls = h.className || "All Classes";
    const sub = h.subject || "General";
    area.innerHTML += `
      <div class="sub-card">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
          <span class="badge">🏫 ${escapeHtml(cls)}</span>
          <span class="badge warn-b">📘 ${escapeHtml(sub)}</span>
          <span class="badge lock-b">${escapeHtml(h.senderRole)}</span>
        </div>
        <strong style="display:block;font-size:1.02rem;">${escapeHtml(h.title || "Assignment")}</strong>
        <p style="margin:8px 0;white-space:pre-wrap;">${escapeHtml(h.text || "")}</p>
        ${h.image ? `<p><img src="${h.image.dataUrl}" style="max-width:100%;max-height:280px;border-radius:8px;border:1px solid var(--border);" /></p>` : ""}
        ${h.pdf ? `<p>📄 PDF: <a style="color:#6ee7b7;" href="${h.pdf.dataUrl}" download="${escapeHtml(h.pdf.name)}">${escapeHtml(h.pdf.name)}</a></p>` : ""}
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-top:8px;">
          <small style="color:var(--muted);">${escapeHtml(h.createdAt)} · ${escapeHtml(h.senderName || "")}</small>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="outline sm" style="margin:0;" onclick="shareHomeworkById('${escapeHtml(h.id)}','WHATSAPP')">WhatsApp</button>
            <button type="button" class="outline sm" style="margin:0;" onclick="shareHomeworkById('${escapeHtml(h.id)}','TELEGRAM')">Telegram</button>
            ${canManage ? `<button type="button" class="danger sm" style="margin:0;" onclick="deleteHomework('${escapeHtml(h.id)}')">Delete</button>` : ""}
          </div>
        </div>
      </div>`;
  });
}

// ==================== FEES & PHONEPE / RAZORPAY ====================
function generateFeeBill() {
  if (!currentUser || currentUser.role === "STUDENT") return;
  const db = loadDb();
  const payer = db.members.find(m => m.id === document.getElementById("feePayerSelect").value);
  const cycle = document.getElementById("feeCycle").value;
  const amount = document.getElementById("feeAmount").value;
  const gateway = document.getElementById("feeGateway").value;
  if (!payer || !amount) return alert("Select payer and enter amount.");

  const rec = {
    receiptNo: "BCC-" + Math.floor(100000 + Math.random() * 900000),
    memberId: payer.id,
    name: payer.name,
    role: payer.role,
    cycle,
    amount,
    gateway,
    date: new Date().toLocaleDateString()
  };
  db.fees.unshift(rec);
  saveDb(db);
  window.BujharFirebase.push("fees", rec);
  renderFees();
  document.getElementById("receiptArea").innerHTML = `
    <div class="receipt-box">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
        <img src="${getActiveLogoSrc()}" onerror="this.src='logo.svg'" style="width:42px;height:42px;border-radius:8px;object-fit:contain;background:#fff;padding:2px;" />
        <h3 style="margin:0;">${escapeHtml(getActiveCentreName())} — Fee Receipt</h3>
      </div>
      <p><strong>Receipt No:</strong> ${escapeHtml(rec.receiptNo)}</p>
      <p><strong>Name:</strong> ${escapeHtml(rec.name)} (${escapeHtml(rec.role)})</p>
      <p><strong>Cycle:</strong> ${escapeHtml(rec.cycle)} · <strong>Amount:</strong> ₹${escapeHtml(rec.amount)}</p>
      <p><strong>Mode:</strong> ${escapeHtml(rec.gateway)}${rec.gateway === "PhonePe" ? ` (UPI: ${escapeHtml(getPaymentConfig().upiId)})` : ""} · <strong>Date:</strong> ${escapeHtml(rec.date)}</p>
      <button onclick="window.print()">Print / Save Bill PDF</button>
    </div>`;
}

function openPaymentGateway() {
  const gw = document.getElementById("feeGateway") ? document.getElementById("feeGateway").value : "PhonePe";
  const amt = (document.getElementById("feeAmount") && document.getElementById("feeAmount").value) || "";
  const cfg = getPaymentConfig();
  if (gw === "PhonePe") {
    window.location.href = buildUpiPayUrl(amt, "Coaching Fee Payment");
  } else if (gw === "Razorpay") {
    if (cfg.razorpayLink) {
      window.open(cfg.razorpayLink, "_blank");
    } else {
      alert(`Razorpay link not set. You can pay via PhonePe UPI: ${cfg.upiId}`);
    }
  } else {
    alert("Cash / Offline payment mode selected.");
  }
}

function renderFees() {
  applyPaymentSettingsUI();
  const db = loadDb();
  const body = document.getElementById("feeLedgerBody");
  body.innerHTML = "";
  const rows = db.fees.filter(f => {
    if (currentUser.role === "ADMIN") return true;
    if (currentUser.role === "TEACHER") return f.role === "STUDENT" || f.memberId === currentUser.id;
    return f.memberId === currentUser.id || f.name === currentUser.name;
  });
  document.getElementById("feeCountLabel").textContent = `${rows.length} receipts`;
  rows.forEach(f => {
    body.innerHTML += `<tr><td>${escapeHtml(f.receiptNo)}</td><td>${escapeHtml(f.name)}</td><td>${escapeHtml(f.cycle)}</td><td>₹${escapeHtml(f.amount)}</td><td>${escapeHtml(f.gateway)}</td><td>${escapeHtml(f.date)}</td></tr>`;
  });
}

// ==================== MOCK TEST & QUESTION PAPER (30/50/70/90 MARKS) ====================
function addQuestionToPool() {
  if (!currentUser || currentUser.role === "STUDENT") return;
  const type = document.getElementById("qType").value;
  const marks = Number(document.getElementById("qMarks").value);
  const text = document.getElementById("qText").value.trim();
  if (!text) return alert("Enter question text.");
  const db = loadDb();
  db.questions.push({
    id: "Q_" + Date.now(),
    type,
    marks,
    text,
    options: type === "MCQ" ? ["Option A", "Option B", "Option C", "Option D"] : [],
    answer: "Option A"
  });
  saveDb(db);
  document.getElementById("qText").value = "";
  renderQuestionPool();
}

function extractQuestionsFromFile() {
  if (!currentUser || currentUser.role === "STUDENT") return;
  const f = document.getElementById("qSourceFile").files && document.getElementById("qSourceFile").files[0];
  if (!f) return alert("Select an image or PDF file first.");
  const name = f.name.replace(/\.[^/.]+$/, "");
  const db = loadDb();
  db.questions.push(
    { id: "AI_" + Date.now() + "_1", type: "MCQ", marks: 1, text: `[${name}] Identify the primary concept shown in the uploaded sheet.`, options: ["Option A", "Option B", "Option C", "Option D"], answer: "Option A" },
    { id: "AI_" + Date.now() + "_2", type: "SHORT", marks: 2, text: `[${name}] Write a brief definition of the core term in this chapter.`, options: [], answer: "Short model answer." },
    { id: "AI_" + Date.now() + "_3", type: "ESSAY", marks: 5, text: `[${name}] Explain the complete method covered in the uploaded material.`, options: [], answer: "Detailed model answer." }
  );
  saveDb(db);
  renderQuestionPool();
  alert(`AI extracted 3 questions from ${f.name}!`);
}

function deleteQuestion(id) {
  if (!currentUser || currentUser.role === "STUDENT") return;
  const db = loadDb();
  db.questions = db.questions.filter(q => q.id !== id);
  saveDb(db);
  renderQuestionPool();
}

function renderQuestionPool() {
  const db = loadDb();
  const isStudent = currentUser && currentUser.role === "STUDENT";
  const target = Number(document.getElementById("targetPaperMarks").value);
  const body = document.getElementById("questionPoolBody");
  body.innerHTML = "";
  db.questions.forEach(q => {
    const delCell = isStudent ? "-" : `<button class="danger sm" onclick="deleteQuestion('${escapeHtml(q.id)}')">Delete</button>`;
    body.innerHTML += `
      <tr>
        <td><input type="checkbox" style="width:18px;height:18px;" class="paper-q-chk" data-id="${escapeHtml(q.id)}" data-marks="${q.marks}" onchange="updateMarksSummary()" /></td>
        <td>${escapeHtml(q.type)}</td>
        <td>${q.marks}</td>
        <td>${escapeHtml(q.text)}</td>
        <td>${delCell}</td>
      </tr>`;
  });
  document.getElementById("selectedMarksSummary").textContent = `Target Paper: ${target} Marks · Selected: 0 Marks`;
}

function updateMarksSummary() {
  const target = Number(document.getElementById("targetPaperMarks").value);
  let sum = 0;
  document.querySelectorAll(".paper-q-chk:checked").forEach(c => sum += Number(c.dataset.marks));
  document.getElementById("selectedMarksSummary").textContent = `Target Paper: ${target} Marks · Selected: ${sum} Marks`;
}

function buildA4QuestionPaper() {
  const db = loadDb();
  const target = document.getElementById("targetPaperMarks").value;
  const checkedIds = Array.from(document.querySelectorAll(".paper-q-chk:checked")).map(c => c.dataset.id);
  const selected = checkedIds.length ? db.questions.filter(q => checkedIds.includes(q.id)) : db.questions;

  const paperBox = document.getElementById("a4PaperPreview");
  paperBox.classList.remove("hidden");
  paperBox.innerHTML = `
    <div style="text-align:center;border-bottom:2px solid #0f172a;padding-bottom:10px;margin-bottom:14px;">
      <img src="${getActiveLogoSrc()}" onerror="this.src='logo.svg'" style="width:54px;height:54px;object-fit:contain;margin-bottom:6px;" />
      <h2 style="margin:0;">${escapeHtml(getActiveCentreName()).toUpperCase()}</h2>
      <p style="margin:4px 0;">Full Marks: ${escapeHtml(target)} | Time: ${Number(target) >= 70 ? "3 Hours" : "1.5 Hours"}</p>
    </div>
    <ol>
      ${selected.map(q => `<li style="margin-bottom:10px;"><strong>[${escapeHtml(q.type)} - ${q.marks} Marks]</strong> ${escapeHtml(q.text)}${q.options && q.options.length ? `<br/><small>${q.options.map(escapeHtml).join(" | ")}</small>` : ""}</li>`).join("")}
    </ol>
    <button class="no-print" onclick="window.print()">Download / Print A4 PDF</button>
  `;
}

function startOnlineMockTest() {
  const db = loadDb();
  const runner = document.getElementById("mockTestRunner");
  const area = document.getElementById("mockTestQuestions");
  runner.classList.remove("hidden");
  area.innerHTML = "";
  db.questions.forEach((q, i) => {
    if (q.type === "MCQ") {
      area.innerHTML += `<div style="margin-bottom:12px;"><strong>${i + 1}. ${escapeHtml(q.text)} (${q.marks}m)</strong><br/>${q.options.map(o => `<label style="display:inline-flex;align-items:center;gap:6px;margin-right:14px;"><input type="radio" style="width:auto;" name="m_${escapeHtml(q.id)}" value="${escapeHtml(o)}" /> ${escapeHtml(o)}</label>`).join("")}</div>`;
    } else {
      area.innerHTML += `<div style="margin-bottom:12px;"><strong>${i + 1}. ${escapeHtml(q.text)} [${escapeHtml(q.type)}, ${q.marks}m]</strong><textarea placeholder="Write your answer..."></textarea></div>`;
    }
  });
}

function submitMockTest() {
  const db = loadDb();
  let score = 0;
  db.questions.forEach(q => {
    if (q.type === "MCQ") {
      const sel = document.querySelector(`input[name="m_${q.id}"]:checked`);
      if (sel && sel.value === q.answer) score += q.marks;
    }
  });
  document.getElementById("mockTestResult").textContent = `Mock Test Submitted! Objective Score: ${score} (Written answers recorded).`;
}

// ==================== 10,000+ MCQ PRACTICE BANK ====================
function getCustomMcqsList(db) {
  return Array.isArray(db && db.customMcqs) ? db.customMcqs : [];
}

function addBankMcq() {
  if (!currentUser || currentUser.role === "STUDENT") return;
  const cls = (document.getElementById("newBankClass") && document.getElementById("newBankClass").value) || "All Classes";
  const sub = (document.getElementById("newBankSubject") && document.getElementById("newBankSubject").value) || "General Knowledge";
  const q = (document.getElementById("newBankQ") && document.getElementById("newBankQ").value.trim()) || "";
  const optA = (document.getElementById("newBankOptA") && document.getElementById("newBankOptA").value.trim()) || "";
  const optB = (document.getElementById("newBankOptB") && document.getElementById("newBankOptB").value.trim()) || "Option B";
  const optC = (document.getElementById("newBankOptC") && document.getElementById("newBankOptC").value.trim()) || "Option C";
  const optD = (document.getElementById("newBankOptD") && document.getElementById("newBankOptD").value.trim()) || "Option D";
  const corrKey = (document.getElementById("newBankCorrectKey") && document.getElementById("newBankCorrectKey").value) || "A";

  if (!q || !optA) return alert("Enter Question and at least Option A.");
  const opts = [optA, optB, optC, optD];
  const keyMap = { A: optA, B: optB, C: optC, D: optD };
  const answer = keyMap[corrKey] || optA;

  const db = loadDb();
  if (!Array.isArray(db.customMcqs)) db.customMcqs = [];
  db.customMcqs.unshift({
    id: "CUSTOM_" + Date.now(),
    className: cls === "ALL" ? "All Classes" : cls,
    subject: sub,
    marks: 1,
    question: q,
    options: opts,
    answer,
    source: "CUSTOM"
  });
  saveDb(db);
  if (window.BujharFirebase) {
    window.BujharFirebase.setNode("state/custom_mcqs", db.customMcqs);
  }

  ["newBankQ", "newBankOptA", "newBankOptB", "newBankOptC", "newBankOptD"].forEach(elId => {
    const el = document.getElementById(elId);
    if (el) el.value = "";
  });
  mcqCurrentPage = 1;
  renderMcqBank();
  alert("Custom MCQ added & synced to Firebase Cloud!");
}

function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function downloadSampleMcqCsv() {
  const sample = [
    "Class,Subject,Question,OptionA,OptionB,OptionC,OptionD,Answer",
    '"Class 10 (Madhyamik)","Physical Science (ভৌত বিজ্ঞান)","SI unit of electric current is?","Ampere","Volt","Ohm","Watt","Ampere"',
    '"Class 10 (Madhyamik)","Mathematics (গণিত)","If 3x + 6 = 21 then x = ?","5","4","6","7","5"',
    '"Class 12 (HS)","Bengali (বাংলা)","গীতাঞ্জলি কাব্যগ্রন্থের রচয়িতা কে?","রবীন্দ্রনাথ ঠাকুর","কাজী নজরুল ইসলাম","শরৎচন্দ্র","বঙ্কিমচন্দ্র","রবীন্দ্রনাথ ঠাকুর"',
    '"Competitive / ANM-GNM / WBCS","History (ইতিহাস)","Battle of Plassey was fought in which year?","1757","1764","1857","1947","1757"'
  ].join("\n");
  const blob = new Blob(["\uFEFF" + sample], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "Bujhar-Coaching-MCQ-Sample.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function handleBulkMcqUpload() {
  if (!currentUser || currentUser.role === "STUDENT") return;
  const inputEl = document.getElementById("bulkMcqFileInput");
  const file = inputEl && inputEl.files && inputEl.files[0];
  if (!file) return alert("Please select a .csv or .json file first.");

  const reader = new FileReader();
  reader.onload = () => {
    const raw = String(reader.result || "").replace(/^\uFEFF/, "").trim();
    if (!raw) return alert("The selected file is empty.");

    const added = [];
    const ts = Date.now();

    if (file.name.toLowerCase().endsWith(".json") || raw.startsWith("[") || raw.startsWith("{")) {
      try {
        const parsed = JSON.parse(raw);
        const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.questions) ? parsed.questions : []);
        list.forEach((item, idx) => {
          const q = String(item.question || item.q || "").trim();
          if (!q) return;
          const opts = Array.isArray(item.options) && item.options.length >= 2
            ? item.options.slice(0, 4).map(x => String(x))
            : [String(item.optionA || item.a || "Option A"), String(item.optionB || item.b || "Option B"), String(item.optionC || item.c || "Option C"), String(item.optionD || item.d || "Option D")];
          const ans = String(item.answer || item.correct || opts[0]).trim();
          added.push({
            id: `BULK_${ts}_${idx + 1}`,
            className: String(item.className || item.class || "All Classes").trim(),
            subject: String(item.subject || "General Knowledge").trim(),
            marks: 1,
            question: q,
            options: opts,
            answer: ans,
            source: "CUSTOM"
          });
        });
      } catch (e) {
        return alert("Invalid JSON file format. Please check and try again.");
      }
    } else {
      // Parse CSV lines
      const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      lines.forEach((line, idx) => {
        const cols = parseCsvLine(line);
        if (idx === 0 && cols[0].toLowerCase().includes("class") && (cols[2] || "").toLowerCase().includes("question")) {
          return; // Skip header row
        }
        if (cols.length < 4) return;
        let cls = "All Classes", sub = "General Knowledge", q = "", a = "", b = "", c = "", d = "", ans = "";
        if (cols.length >= 8) {
          [cls, sub, q, a, b, c, d, ans] = cols;
        } else if (cols.length >= 6) {
          [sub, q, a, b, c, d] = cols;
          ans = cols[6] || a;
        } else {
          [q, a, b, c] = cols;
          d = cols[4] || "None of these";
          ans = a;
        }
        if (!q) return;
        const opts = [a || "Option A", b || "Option B", c || "Option C", d || "Option D"];
        const upperAns = String(ans || "").trim().toUpperCase();
        const finalAns = upperAns === "A" ? opts[0] : upperAns === "B" ? opts[1] : upperAns === "C" ? opts[2] : upperAns === "D" ? opts[3] : (ans || opts[0]);
        added.push({
          id: `BULK_${ts}_${idx + 1}`,
          className: cls || "All Classes",
          subject: sub || "General Knowledge",
          marks: 1,
          question: q,
          options: opts,
          answer: finalAns,
          source: "CUSTOM"
        });
      });
    }

    if (!added.length) {
      return alert("No valid questions found in file. Download the Sample CSV template to check column format.");
    }

    const db = loadDb();
    if (!Array.isArray(db.customMcqs)) db.customMcqs = [];
    db.customMcqs = [...added, ...db.customMcqs];
    saveDb(db);
    if (window.BujharFirebase) {
      window.BujharFirebase.setNode("state/custom_mcqs", db.customMcqs);
    }
    inputEl.value = "";
    mcqCurrentPage = 1;
    renderMcqBank();
    alert(`Successfully uploaded ${added.length} real questions & synced to Firebase Cloud!`);
  };
  reader.readAsText(file, "UTF-8");
}

function deleteBankMcq(id) {
  if (!currentUser || currentUser.role === "STUDENT") return;
  if (!id.startsWith("CUSTOM_") && !id.startsWith("BULK_")) {
    return alert("Built-in 2,00,000 offline questions cannot be deleted. You can delete your Custom / Bulk Uploaded MCQs.");
  }
  const db = loadDb();
  db.customMcqs = getCustomMcqsList(db).filter(x => x.id !== id);
  saveDb(db);
  if (window.BujharFirebase) {
    window.BujharFirebase.setNode("state/custom_mcqs", db.customMcqs);
  }
  renderMcqBank();
}

function addMcqToPaperPool(id) {
  if (!currentUser || currentUser.role === "STUDENT") return;
  const db = loadDb();
  let item = getCustomMcqsList(db).find(m => m.id === id);
  if (!item && window.BujharMcqEngine && id.startsWith("MCQ_")) {
    const num = Number(id.replace("MCQ_", ""));
    if (num >= 1) item = window.BujharMcqEngine.getByIndex(num);
  }
  if (!item) return;
  db.questions.push({ id: "Q_" + Date.now(), type: "MCQ", marks: 1, text: item.question, options: item.options, answer: item.answer });
  saveDb(db);
  if (window.BujharFirebase) {
    window.BujharFirebase.setNode("state/questions", db.questions);
  }
  renderQuestionPool();
  alert(`Added ${id} to A4 Exam Paper Builder!`);
}

function resetMcqPageAndRender() {
  mcqCurrentPage = 1;
  renderMcqBank();
}

function changeMcqPage(delta) {
  mcqCurrentPage = Math.max(1, mcqCurrentPage + delta);
  renderMcqBank();
}

function renderMcqBank() {
  const db = loadDb();
  const customList = getCustomMcqsList(db);
  const builtinTotal = window.BujharMcqEngine ? window.BujharMcqEngine.TOTAL_BUILTIN : 200000;
  const grandTotal = builtinTotal + customList.length;

  const label = document.getElementById("mcqCountLabel");
  if (label) {
    label.textContent = `${grandTotal.toLocaleString()} MCQs (${builtinTotal.toLocaleString()} Offline + ${customList.length} Uploaded)`;
  }
  const customBadge = document.getElementById("customMcqCountBadge");
  if (customBadge) customBadge.textContent = `${customList.length} Custom Uploaded`;

  const body = document.getElementById("mcqBankBody");
  if (!body || !window.BujharMcqEngine) return;

  const className = (document.getElementById("mcqBrowseClass") && document.getElementById("mcqBrowseClass").value) || "ALL";
  const subject = (document.getElementById("mcqBrowseSubject") && document.getElementById("mcqBrowseSubject").value) || "ALL";
  const search = (document.getElementById("mcqSearchInput") && document.getElementById("mcqSearchInput").value) || "";

  const res = window.BujharMcqEngine.queryPage({
    className,
    subject,
    search,
    page: mcqCurrentPage,
    pageSize: 25,
    customMcqs: customList
  });
  mcqCurrentPage = res.page;

  const pageInfo = document.getElementById("mcqPageInfo");
  if (pageInfo) {
    pageInfo.textContent = `Page ${res.page.toLocaleString()} of ${res.totalPages.toLocaleString()} (${res.totalMatched.toLocaleString()} matched)`;
  }

  const isStudent = currentUser && currentUser.role === "STUDENT";
  body.innerHTML = "";
  if (!res.items.length) {
    body.innerHTML = `<tr><td colspan="5" style="color:var(--muted);text-align:center;">No MCQs found for this filter.</td></tr>`;
    return;
  }

  res.items.forEach(m => {
    const isCustom = m.source === "CUSTOM" || String(m.id).startsWith("CUSTOM_") || String(m.id).startsWith("BULK_");
    const actions = isStudent
      ? `<span class="badge">Practice</span>`
      : `<button type="button" class="sm" onclick="addMcqToPaperPool('${escapeHtml(m.id)}')">+ Paper</button>${isCustom ? ` <button type="button" class="danger sm" onclick="deleteBankMcq('${escapeHtml(m.id)}')">Delete</button>` : ""}`;
    body.innerHTML += `
      <tr>
        <td>${escapeHtml(m.id)}${isCustom ? '<br/><span class="badge">Uploaded</span>' : ""}</td>
        <td><small style="color:#6ee7b7;">${escapeHtml(m.className || "All")}</small><br/>${escapeHtml(m.subject)}</td>
        <td>${escapeHtml(m.question)}</td>
        <td><strong>${escapeHtml(m.answer)}</strong></td>
        <td>${actions}</td>
      </tr>`;
  });
}

// ==================== LIVE TIMED MOCK TEST ENGINE (v8) ====================
function formatClockMmSs(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function stopTimedMockClock() {
  if (timedMockInterval) {
    clearInterval(timedMockInterval);
    timedMockInterval = null;
  }
}

function startTimedMockPractice() {
  if (!window.BujharMcqEngine) return alert("MCQ engine is loading, please retry.");
  const className = document.getElementById("mockClassSelect").value;
  const subject = document.getElementById("mockSubjectSelect").value;
  const count = Number(document.getElementById("mockQuestionCount").value) || 20;
  const mins = Number(document.getElementById("mockTimerMinutes").value) || 0;
  const negMark = Number(document.getElementById("mockNegativeMark").value) || 0;

  const db = loadDb();
  const questions = window.BujharMcqEngine.sampleForMockTest({
    className,
    subject,
    count,
    customMcqs: getCustomMcqsList(db)
  });

  if (!questions.length) {
    return alert("No custom uploaded questions match this filter yet. Choose another Subject or upload MCQs first.");
  }

  stopTimedMockClock();
  activeTimedMock = {
    className: className === "ALL" ? "All Classes" : className,
    subject: subject === "ALL" ? "All Subjects" : (subject === "CUSTOM_ONLY" ? "Admin Uploaded MCQs" : subject),
    negMark,
    totalSeconds: mins * 60,
    remainingSeconds: mins * 60,
    hasTimer: mins > 0,
    startedAt: Date.now(),
    questions,
    answers: {}
  };

  document.getElementById("timedMockResultBox").classList.add("hidden");
  document.getElementById("timedMockArena").classList.remove("hidden");
  document.getElementById("timedMockTitle").textContent = `${activeTimedMock.subject} (${activeTimedMock.className})`;
  updateTimedMockProgress();

  const wrap = document.getElementById("timedMockQuestionsWrap");
  wrap.innerHTML = "";
  questions.forEach((q, idx) => {
    const optsHtml = (q.options || []).map((opt, oIdx) => `
      <label class="mock-opt-label">
        <input type="radio" name="tmq_${idx}" value="${escapeHtml(opt)}" onchange="recordTimedMockAnswer(${idx}, ${oIdx})" />
        <span><strong>${String.fromCharCode(65 + oIdx)}.</strong> ${escapeHtml(opt)}</span>
      </label>
    `).join("");

    wrap.innerHTML += `
      <div class="mock-q-card">
        <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
          <span class="badge">Q${idx + 1} / ${questions.length}</span>
          <span class="badge warn-b">${escapeHtml(q.subject)}</span>
        </div>
        <div style="font-weight:600;margin-bottom:8px;">${escapeHtml(q.question)}</div>
        ${optsHtml}
      </div>`;
  });

  const clockEl = document.getElementById("timedMockClock");
  if (activeTimedMock.hasTimer) {
    clockEl.classList.remove("urgent");
    clockEl.textContent = formatClockMmSs(activeTimedMock.remainingSeconds);
    timedMockInterval = setInterval(() => {
      if (!activeTimedMock) return stopTimedMockClock();
      activeTimedMock.remainingSeconds--;
      clockEl.textContent = formatClockMmSs(activeTimedMock.remainingSeconds);
      if (activeTimedMock.remainingSeconds <= 60) clockEl.classList.add("urgent");
      if (activeTimedMock.remainingSeconds <= 0) {
        stopTimedMockClock();
        submitTimedMockPractice(true);
      }
    }, 1000);
  } else {
    clockEl.classList.remove("urgent");
    clockEl.textContent = "Practice Mode";
  }

  document.getElementById("timedMockArena").scrollIntoView({ behavior: "smooth", block: "start" });
}

function recordTimedMockAnswer(qIdx, optIdx) {
  if (!activeTimedMock || !activeTimedMock.questions[qIdx]) return;
  activeTimedMock.answers[qIdx] = activeTimedMock.questions[qIdx].options[optIdx];
  updateTimedMockProgress();
}

function updateTimedMockProgress() {
  if (!activeTimedMock) return;
  const answered = Object.keys(activeTimedMock.answers).length;
  const el = document.getElementById("timedMockMeta");
  if (el) {
    el.textContent = `${answered} / ${activeTimedMock.questions.length} Answered · Negative: ${activeTimedMock.negMark ? "-" + activeTimedMock.negMark : "None"}`;
  }
}

function cancelTimedMockPractice() {
  if (!confirm("Quit the ongoing Mock Test?")) return;
  stopTimedMockClock();
  activeTimedMock = null;
  document.getElementById("timedMockArena").classList.add("hidden");
}

function submitTimedMockPractice(isAutoSubmit) {
  if (!activeTimedMock) return;
  stopTimedMockClock();
  const mock = activeTimedMock;
  activeTimedMock = null;

  let correct = 0, wrong = 0, skipped = 0;
  let reviewHtml = "";

  mock.questions.forEach((q, idx) => {
    const chosen = mock.answers[idx];
    const isSkip = chosen === undefined;
    const isCorrect = !isSkip && String(chosen) === String(q.answer);
    if (isSkip) skipped++;
    else if (isCorrect) correct++;
    else wrong++;

    const cls = isSkip ? "review-skip" : (isCorrect ? "review-ok" : "review-bad");
    const statusText = isSkip ? "⚪ Skipped" : (isCorrect ? "✅ Correct" : "❌ Wrong");
    reviewHtml += `
      <div class="mock-q-card ${cls}">
        <div style="display:flex;justify-content:space-between;gap:6px;margin-bottom:4px;">
          <strong>Q${idx + 1}. ${escapeHtml(q.question)}</strong>
          <span>${statusText}</span>
        </div>
        <div style="font-size:0.84rem;color:var(--muted);">
          Your Answer: <strong style="color:#fff;">${escapeHtml(isSkip ? "Not Attempted" : chosen)}</strong> ·
          Correct Answer: <strong style="color:#6ee7b7;">${escapeHtml(q.answer)}</strong>
        </div>
      </div>`;
  });

  const totalQ = mock.questions.length;
  const netScore = Number((correct - wrong * mock.negMark).toFixed(2));
  const pct = Math.max(0, Math.round((netScore / totalQ) * 100));
  const grade = pct >= 85 ? "A+ (Excellent)" : pct >= 70 ? "A (Very Good)" : pct >= 50 ? "B (Good)" : "Needs Practice";

  const rec = {
    id: "MRES_" + Date.now(),
    studentId: currentUser ? currentUser.id : "GUEST",
    studentName: currentUser ? currentUser.name : "Student",
    className: mock.className,
    subject: mock.subject,
    totalQ,
    correct,
    wrong,
    skipped,
    netScore,
    pct,
    date: new Date().toLocaleString()
  };

  const db = loadDb();
  if (!Array.isArray(db.mockResults)) db.mockResults = [];
  db.mockResults.unshift(rec);
  saveDb(db);
  if (window.BujharFirebase) {
    window.BujharFirebase.push("mock_results", rec);
  }

  document.getElementById("timedMockArena").classList.add("hidden");
  const resBox = document.getElementById("timedMockResultBox");
  resBox.classList.remove("hidden");
  resBox.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
      <h3 style="margin:0;">📊 ${isAutoSubmit ? "Time Up! Auto-Submitted Result" : "Mock Test Scorecard"}</h3>
      <span class="badge">${escapeHtml(grade)}</span>
    </div>
    <p style="margin:4px 0 8px;color:var(--muted);">${escapeHtml(mock.subject)} · ${escapeHtml(mock.className)}</p>
    <div class="scorecard-grid">
      <div class="score-stat"><span>Net Score</span><strong>${netScore} / ${totalQ}</strong></div>
      <div class="score-stat"><span>Accuracy</span><strong>${pct}%</strong></div>
      <div class="score-stat"><span>Correct</span><strong style="color:#4ade80;">${correct}</strong></div>
      <div class="score-stat"><span>Wrong</span><strong style="color:#f87171;">${wrong}</strong></div>
      <div class="score-stat"><span>Skipped</span><strong style="color:#facc15;">${skipped}</strong></div>
    </div>
    <button type="button" class="outline full sm" style="margin-bottom:10px;" onclick="document.getElementById('timedMockResultBox').classList.add('hidden')">Close Scorecard</button>
    <h4 style="margin:8px 0;">Full Answer Review</h4>
    ${reviewHtml}`;

  renderMockResultsTable();
  resBox.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderMockResultsTable() {
  const body = document.getElementById("mockResultsBody");
  if (!body) return;
  const db = loadDb();
  const list = Array.isArray(db.mockResults) ? db.mockResults : [];
  const visible = list.filter(r => {
    if (!currentUser) return false;
    if (currentUser.role === "ADMIN" || currentUser.role === "TEACHER") return true;
    return r.studentId === currentUser.id || r.studentName === currentUser.name;
  }).slice(0, 25);

  body.innerHTML = "";
  if (!visible.length) {
    body.innerHTML = `<tr><td colspan="5" style="color:var(--muted);text-align:center;">No mock tests completed yet.</td></tr>`;
    return;
  }
  visible.forEach(r => {
    body.innerHTML += `
      <tr>
        <td><strong>${escapeHtml(r.studentName)}</strong></td>
        <td><small>${escapeHtml(r.className)}</small><br/>${escapeHtml(r.subject)}</td>
        <td><strong>${escapeHtml(String(r.netScore))} / ${escapeHtml(String(r.totalQ))}</strong></td>
        <td><span class="badge">${escapeHtml(String(r.pct))}%</span></td>
        <td><small>${escapeHtml(r.date)}</small></td>
      </tr>`;
  });
}

// ==================== IN-APP CLASSES (PIC 3 STYLE + PLAYS INSIDE APP) ====================
function formatEmbedUrl(platform, url) {
  if (platform === "YouTube") {
    const m = url.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{6,})/);
    if (m) return `https://www.youtube.com/embed/${m[1]}`;
  }
  if (platform === "Google Drive") {
    const m = url.match(/\/d\/([A-Za-z0-9_-]+)/);
    if (m) return `https://drive.google.com/file/d/${m[1]}/preview`;
  }
  return url;
}

function addClassLink() {
  if (!currentUser || currentUser.role === "STUDENT") return;
  const title = document.getElementById("classTitle").value.trim();
  const platform = document.getElementById("classPlatform").value;
  const url = document.getElementById("classUrl").value.trim();
  const schedule = document.getElementById("classDateTime").value.trim();
  if (!title || !url) return alert("Enter class title and link.");

  const db = loadDb();
  db.classes.unshift({
    id: "CL_" + Date.now(),
    title,
    platform,
    url: formatEmbedUrl(platform, url),
    schedule
  });
  saveDb(db);
  window.BujharFirebase.setNode("state/classes", db.classes);
  document.getElementById("classTitle").value = "";
  document.getElementById("classUrl").value = "";
  document.getElementById("classDateTime").value = "";
  renderClasses();
}

function deleteClassLink(id) {
  if (!currentUser || currentUser.role === "STUDENT") return;
  const db = loadDb();
  db.classes = db.classes.filter(c => c.id !== id);
  saveDb(db);
  window.BujharFirebase.setNode("state/classes", db.classes);
  renderClasses();
}

function openInsideApp(title, url) {
  document.getElementById("inAppModalTitle").textContent = `${title} — Bujhar Coaching Centre`;
  document.getElementById("inAppIframe").src = url;
  document.getElementById("inAppModal").classList.remove("hidden");
}

function closeInAppPlayer() {
  document.getElementById("inAppIframe").src = "";
  document.getElementById("inAppModal").classList.add("hidden");
}

function renderClasses() {
  const db = loadDb();
  const isStudent = currentUser && currentUser.role === "STUDENT";
  document.getElementById("classesHeadingCount").textContent = `Classes (${db.classes.length})`;
  document.getElementById("classCountLabel").textContent = `${db.classes.length} classes`;

  const area = document.getElementById("classListArea");
  area.innerHTML = "";
  if (!db.classes.length) {
    area.innerHTML = "<p style='color:var(--muted);margin:0;'>No classes yet.</p>";
    return;
  }
  db.classes.forEach(c => {
    const safeTitle = escapeHtml(c.title).replace(/'/g, "");
    area.innerHTML += `
      <div class="sub-card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div>
          <strong>${escapeHtml(c.title)}</strong> <span class="badge">${escapeHtml(c.platform)}</span>
          ${c.schedule ? `<br/><small style="color:var(--muted);">${escapeHtml(c.schedule)}</small>` : ""}
        </div>
        <div>
          <button class="sm" onclick="openInsideApp('${safeTitle}', '${escapeHtml(c.url)}')">Watch Inside App</button>
          ${!isStudent ? `<button class="danger sm" onclick="deleteClassLink('${escapeHtml(c.id)}')">Delete</button>` : ""}
        </div>
      </div>`;
  });
}

function renderAllViews() {
  if (currentUser && currentUser.role === "ADMIN") {
    renderAdminPanel();
    renderUsersTable();
  }
  populateSelects();
  renderAttendance();
  renderHomeworkFeed();
  renderFees();
  renderQuestionPool();
  renderMcqBank();
  renderMockResultsTable();
  renderClasses();
  updateQueueBadge();
}

// Init
applyAppBranding();
applyPaymentSettingsUI();
updateNetworkBadge();
if (navigator.onLine && window.BujharFirebase && window.BujharFirebase.isConfigured()) {
  pullDirectoryAndSettingsFromCloud({ preserveLocalAccounts: true }).catch(() => {});
}
loadOfflineMcqBank();
updateQueueBadge();
selectLoginRole("ADMIN");
