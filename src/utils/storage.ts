/**
 * Storage layer for Web, Electron and Android WebViews.
 *
 * - Small settings stay in localStorage (fast, synchronous).
 * - Tenant data (products, sales, customers ... = keys starting with "nx_t")
 *   lives in IndexedDB, which has no 5 MB limit and can hold hundreds of
 *   thousands of records.
 * - The API stays SYNCHRONOUS (reads come from an in-memory mirror that is
 *   filled once by `initStorage()` before React renders). Writes go to memory
 *   immediately and are flushed to IndexedDB in a debounced batch.
 */

const DB_NAME = "barq_pos_db";
const STORE = "kv";
const BIG_PREFIX = "nx_t";

const inMemoryStorage: Record<string, string> = {};
const bigCache = new Map<string, string>();
const dirty = new Map<string, string | null>(); // null = delete
let idb: IDBDatabase | null = null;
let flushTimer: ReturnType<typeof setTimeout> | null = null;

const isBig = (key: string) => key.startsWith(BIG_PREFIX);
const hasLS = () => {
  try { return typeof window !== "undefined" && !!window.localStorage; } catch { return false; }
};

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === "undefined") return resolve(null);
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function flushNow(): Promise<void> {
  if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
  if (!idb || dirty.size === 0) return Promise.resolve();
  const batch = Array.from(dirty.entries());
  dirty.clear();
  return new Promise((resolve) => {
    try {
      const tx = idb!.transaction(STORE, "readwrite");
      const os = tx.objectStore(STORE);
      for (const [k, v] of batch) {
        if (v === null) os.delete(k); else os.put(v, k);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = tx.onabort = () => {
        // keep the data for a retry and fall back to localStorage so nothing is lost
        for (const [k, v] of batch) if (!dirty.has(k)) dirty.set(k, v);
        if (hasLS()) for (const [k, v] of batch) { try { if (v !== null) localStorage.setItem(k, v); } catch {} }
        resolve();
      };
    } catch {
      resolve();
    }
  });
}

function scheduleFlush() {
  if (flushTimer) return;
  flushTimer = setTimeout(() => { flushTimer = null; void flushNow(); }, 400);
}

/**
 * Call once before rendering. Loads IndexedDB into memory and migrates any
 * tenant data that older versions kept in localStorage.
 */
export async function initStorage(): Promise<void> {
  idb = await openDb();
  if (!idb) return; // fall back to plain localStorage behaviour

  await new Promise<void>((resolve) => {
    try {
      const tx = idb!.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).openCursor();
      req.onsuccess = () => {
        const c = req.result;
        if (c) { bigCache.set(String(c.key), String(c.value)); c.continue(); }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = tx.onabort = () => resolve();
    } catch { resolve(); }
  });

  // One-time migration localStorage -> IndexedDB
  if (hasLS()) {
    const moved: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && isBig(k) && !bigCache.has(k)) {
        const v = localStorage.getItem(k);
        if (v !== null) { bigCache.set(k, v); dirty.set(k, v); moved.push(k); }
      }
    }
    if (moved.length) {
      await flushNow();
      if (dirty.size === 0) for (const k of moved) { try { localStorage.removeItem(k); } catch {} }
    }
  }

  const flushOnLeave = () => { void flushNow(); };
  window.addEventListener("pagehide", flushOnLeave);
  window.addEventListener("beforeunload", flushOnLeave);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushOnLeave(); });
}

export const flushStorage = flushNow;

export async function estimateStorage(): Promise<{ usedMB: number; quotaMB: number } | null> {
  try {
    const e = await navigator.storage?.estimate?.();
    if (!e) return null;
    return { usedMB: Math.round((e.usage || 0) / 1048576), quotaMB: Math.round((e.quota || 0) / 1048576) };
  } catch { return null; }
}

export const safeStorage = {
  getItem: (key: string): string | null => {
    if (idb && isBig(key)) {
      return bigCache.has(key) ? bigCache.get(key)! : null;
    }
    try {
      if (hasLS()) {
        const v = window.localStorage.getItem(key);
        if (v !== null) return v;
        if (isBig(key) && !idb) return inMemoryStorage[key] ?? null;
        return null;
      }
    } catch (e) {
      console.warn(`[safeStorage] getItem("${key}") failed:`, e);
    }
    return inMemoryStorage[key] ?? null;
  },

  setItem: (key: string, value: string): void => {
    if (idb && isBig(key)) {
      bigCache.set(key, value);
      dirty.set(key, value);
      scheduleFlush();
      return;
    }
    try {
      inMemoryStorage[key] = value;
      if (hasLS()) window.localStorage.setItem(key, value);
    } catch (e) {
      console.warn(`[safeStorage] setItem("${key}") failed:`, e);
    }
  },

  removeItem: (key: string): void => {
    if (idb && isBig(key)) {
      bigCache.delete(key);
      dirty.set(key, null);
      scheduleFlush();
      return;
    }
    try {
      delete inMemoryStorage[key];
      if (hasLS()) window.localStorage.removeItem(key);
    } catch (e) {
      console.warn(`[safeStorage] removeItem("${key}") failed:`, e);
    }
  },

  clear: (): void => {
    try {
      for (const k of Object.keys(inMemoryStorage)) delete inMemoryStorage[k];
      for (const k of Array.from(bigCache.keys())) { bigCache.delete(k); dirty.set(k, null); }
      scheduleFlush();
      if (hasLS()) window.localStorage.clear();
    } catch (e) {
      console.warn(`[safeStorage] clear() failed:`, e);
    }
  },

  /** All keys (used by backup/export features). */
  keys: (): string[] => {
    const out = new Set<string>(bigCache.keys());
    try { if (hasLS()) for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k) out.add(k); } } catch {}
    return Array.from(out);
  }
};
