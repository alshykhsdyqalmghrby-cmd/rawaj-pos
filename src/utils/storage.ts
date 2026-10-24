/**
 * Safe LocalStorage Wrapper for Web & Android WebViews (Capacitor / Cordova / TWA)
 * Prevents DOMExceptions, SecurityErrors, or missing DOM storage from crashing the app on startup.
 */

const inMemoryStorage: Record<string, string> = {};

export const safeStorage = {
  getItem: (key: string): string | null => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch (e) {
      console.warn(`[safeStorage] Unable to access localStorage.getItem("${key}"):`, e);
    }
    return inMemoryStorage[key] || null;
  },

  setItem: (key: string, value: string): void => {
    try {
      inMemoryStorage[key] = value;
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch (e) {
      console.warn(`[safeStorage] Unable to access localStorage.setItem("${key}"):`, e);
    }
  },

  removeItem: (key: string): void => {
    try {
      delete inMemoryStorage[key];
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch (e) {
      console.warn(`[safeStorage] Unable to access localStorage.removeItem("${key}"):`, e);
    }
  },

  clear: (): void => {
    try {
      for (const k of Object.keys(inMemoryStorage)) {
        delete inMemoryStorage[k];
      }
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.clear();
      }
    } catch (e) {
      console.warn(`[safeStorage] Unable to access localStorage.clear():`, e);
    }
  }
};
