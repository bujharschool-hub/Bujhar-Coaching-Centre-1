// Bujhar Coaching Centre v5 - Pre-configured Firebase Multi-Device Cloud Sync Engine
const FB_CFG_KEY = "BUJHAR_FIREBASE_CFG_V3";
const SYNC_QUEUE_KEY = "BUJHAR_FIREBASE_QUEUE_V3";
const DEFAULT_FIREBASE_URL = "https://bujhar-coaching-center-4e495-default-rtdb.asia-southeast1.firebasedatabase.app";

async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const opts = controller ? { ...options, signal: controller.signal } : options;
    return await fetch(url, opts);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

window.BujharFirebase = {
  DEFAULT_URL: DEFAULT_FIREBASE_URL,

  getConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(FB_CFG_KEY) || "{}");
      const url = (saved.databaseURL && saved.databaseURL.startsWith("https://"))
        ? saved.databaseURL.trim().replace(/\/$/, "")
        : DEFAULT_FIREBASE_URL;
      return {
        databaseURL: url,
        apiKey: (saved.apiKey || "").trim()
      };
    } catch (e) {
      return { databaseURL: DEFAULT_FIREBASE_URL, apiKey: "" };
    }
  },

  saveConfig(databaseURL, apiKey) {
    const cleanUrl = (databaseURL || "").trim().replace(/\/$/, "") || DEFAULT_FIREBASE_URL;
    localStorage.setItem(FB_CFG_KEY, JSON.stringify({
      databaseURL: cleanUrl,
      apiKey: (apiKey || "").trim()
    }));
  },

  isConfigured() {
    const cfg = this.getConfig();
    return Boolean(cfg.databaseURL && cfg.databaseURL.startsWith("https://"));
  },

  getQueue() {
    try {
      return JSON.parse(localStorage.getItem(SYNC_QUEUE_KEY) || "[]");
    } catch (e) {
      return [];
    }
  },

  setQueue(queue) {
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
    if (typeof window.updateQueueBadge === "function") {
      window.updateQueueBadge();
    }
  },

  _buildUrl(path) {
    const cfg = this.getConfig();
    const authParam = cfg.apiKey ? `?auth=${encodeURIComponent(cfg.apiKey)}` : "";
    const cleanPath = String(path || "").replace(/^\/+|\/+$/g, "");
    return `${cfg.databaseURL}/bujhar_coaching_centre/${cleanPath}.json${authParam}`;
  },

  // Overwrite a canonical state node (PUT) — keeps deletions, password resets & edits exact across all phones
  async setNode(path, payload) {
    const entry = { op: "PUT", path, payload, ts: Date.now() };
    if (!navigator.onLine || !this.isConfigured()) {
      const q = this.getQueue().filter(item => !(item.op === "PUT" && item.path === path));
      q.push(entry);
      this.setQueue(q);
      return { synced: false, mode: navigator.onLine ? "LOCAL_ONLY" : "OFFLINE_QUEUE" };
    }
    try {
      const res = await fetchWithTimeout(this._buildUrl(path), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return { synced: true, mode: "FIREBASE_ONLINE" };
    } catch (err) {
      const q = this.getQueue().filter(item => !(item.op === "PUT" && item.path === path));
      q.push(entry);
      this.setQueue(q);
      return { synced: false, mode: "OFFLINE_QUEUE", error: err.message };
    }
  },

  // Read any node directly (GET)
  async getNode(path) {
    if (!navigator.onLine || !this.isConfigured()) return null;
    try {
      const res = await fetchWithTimeout(this._buildUrl(path), { method: "GET" }, 8000);
      if (!res.ok) return null;
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  // Append a record to a collection (POST)
  async push(collection, payload) {
    const entry = { op: "POST", collection, payload, ts: Date.now() };
    if (!navigator.onLine || !this.isConfigured()) {
      const q = this.getQueue();
      q.push(entry);
      this.setQueue(q);
      return { synced: false, mode: navigator.onLine ? "LOCAL_ONLY" : "OFFLINE_QUEUE" };
    }
    try {
      const res = await fetchWithTimeout(this._buildUrl(collection), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return { synced: true, mode: "FIREBASE_ONLINE" };
    } catch (err) {
      const q = this.getQueue();
      q.push(entry);
      this.setQueue(q);
      return { synced: false, mode: "OFFLINE_QUEUE", error: err.message };
    }
  },

  // Pull a collection as an array
  async pull(collection) {
    if (!navigator.onLine || !this.isConfigured()) return null;
    try {
      const res = await fetchWithTimeout(this._buildUrl(collection), { method: "GET" }, 8000);
      if (!res.ok) return null;
      const data = await res.json();
      if (!data) return [];
      return Array.isArray(data) ? data.filter(Boolean) : Object.values(data).filter(Boolean);
    } catch (e) {
      return null;
    }
  },

  async syncNow() {
    if (!navigator.onLine) {
      return { ok: false, message: "Offline mode active. Data is safely queued on this device." };
    }
    const q = this.getQueue();
    if (!q.length) {
      return { ok: true, message: "Synced with Firebase Cloud! All devices are up to date." };
    }
    const remaining = [];
    for (const item of q) {
      try {
        const isPut = item.op === "PUT";
        const url = this._buildUrl(isPut ? item.path : item.collection);
        const res = await fetchWithTimeout(url, {
          method: isPut ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(item.payload)
        });
        if (!res.ok) remaining.push(item);
      } catch (e) {
        remaining.push(item);
      }
    }
    this.setQueue(remaining);
    return {
      ok: remaining.length === 0,
      message: remaining.length === 0
        ? "All offline records successfully synced to Firebase Cloud!"
        : `${remaining.length} item(s) still queued for retry.`
    };
  }
};
