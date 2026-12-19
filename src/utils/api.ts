import { safeStorage } from "./storage";

/**
 * Utility to determine the base API URL dynamically and perform robust fetches.
 * Helps the Capacitor mobile app connect to the cloud server instead of trying to reach localhost.
 */
// The one shared online server (Render). Every device - Windows app, phones, the website -
// logs in and syncs here, so a store opened on any device shows the same data.
// The server the Windows and phone apps talk to: Cloudflare (VITE_CLOUD_BACKEND can override it at build time).
// The old Render address stays as a fallback only.
const LEGACY_BACKEND = "https://rawaj-pos.onrender.com";
const DEFAULT_BACKEND = "https://rawaj-pos.alshykhsdyqalmghrby.workers.dev";
export const CLOUD_BACKEND: string = ((import.meta as any).env?.VITE_CLOUD_BACKEND || DEFAULT_BACKEND).replace(/\/+$/, "");
const BACKENDS = CLOUD_BACKEND === LEGACY_BACKEND ? [CLOUD_BACKEND] : [CLOUD_BACKEND, LEGACY_BACKEND];
const OLD_BACKENDS = ["a7ua22fp53cmur4aqmqyr4"]; // retired AI Studio preview servers

try {
  const saved = typeof localStorage !== "undefined" ? localStorage.getItem("nx_working_backend") || "" : "";
  if (saved && OLD_BACKENDS.some((x) => saved.includes(x))) localStorage.removeItem("nx_working_backend");
} catch { /* storage unavailable */ }

export const isHybridApp = (): boolean => {
  if (typeof window === "undefined") return false;

  // If Capacitor is explicitly defined on the window object, it is definitely a hybrid app!
  if ((window as any).Capacitor) {
    return true;
  }

  // The Windows (Electron) app serves its screens from a small server on this computer,
  // but accounts and synced data must live on the shared online server.
  if (/Electron/i.test(navigator.userAgent || "")) {
    return true;
  }

  const origin = window.location.origin;
  const protocol = window.location.protocol;
  const hostname = window.location.hostname;

  if (origin.startsWith("capacitor://") || origin.startsWith("file://") || protocol === "file:") {
    return true;
  }

  // Some older Capacitor/WebView builds serve the app from plain
  // "http://localhost" with NO port at all (unlike the Vite/Express dev
  // servers below, which always have one) - that shape still means "native
  // mobile shell", so keep treating it as hybrid.
  if (hostname === "localhost" && window.location.port === "") {
    return true;
  }

  // Every other ordinary http(s) page - local dev (localhost:3000/5173), an
  // old cloud preview, or a real domain the app has been deployed to - is a
  // normal web page, not the native shell: it has its own backend at the
  // same origin, so it should use relative "/api/..." fetches instead of
  // being redirected to the hardcoded fallback cloud backends below.
  return false;
};

export const getBaseApiUrl = (): string => {
  if (typeof window === "undefined") return "";
  
  // If we have a saved working backend, use it
  if (isHybridApp()) {
    const saved = safeStorage.getItem("nx_working_backend");
    if (saved && saved !== LEGACY_BACKEND && BACKENDS.includes(saved)) return saved;
    return BACKENDS[0];
  }
  return "";
};

/**
 * A robust fetch wrapper that handles fallback between multiple backend servers
 * (dev server vs. preview/shared server) if one of them is offline or unreachable.
 */
export const getAuthToken = (): string => {
  try { return localStorage.getItem("nx_auth_token") || ""; } catch { return ""; }
};

export const robustFetch = async (path: string, rawOptions: RequestInit = {}): Promise<Response> => {
  const token = getAuthToken();
  const headers = new Headers(rawOptions.headers || {});
  if (token && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${token}`);
  const options: RequestInit = { ...rawOptions, headers };
  // If not hybrid, try standard relative fetch first
  if (!isHybridApp()) {
    try {
      const response = await fetch(path, options);
      const contentType = response.headers.get("content-type") || "";
      // Any real API answer (JSON, even a 404 such as "account not found") belongs to THIS site's own
      // server. Only an HTML page (no API here, e.g. a static preview) may fall back to the cloud server;
      // otherwise a page could quietly log in on one server and sync on another.
      if (!contentType.includes("text/html")) {
        return response;
      }
      console.warn(`Relative fetch to ${path} returned ${response.status} with content-type "${contentType}". Falling back to absolute URL routing...`);
    } catch (err) {
      console.warn(`Relative fetch to ${path} failed. Falling back to absolute URL routing...`, err);
    }
  }

  // Get list of backends to try
  const saved = safeStorage.getItem("nx_working_backend");
  // the main server always goes first; a remembered relay/old address must not take its place
  const savedBackend = saved && saved !== LEGACY_BACKEND ? saved : null;
  const urlsToTry = savedBackend 
    ? [savedBackend, ...BACKENDS.filter(b => b !== savedBackend)]
    : BACKENDS;

  let lastError: any = null;

  // Render restarts the server on every update and sleeps it when idle: for a short while it answers
  // with an HTML "502/503" page or nothing at all. Login and wake-up calls wait it out instead of
  // failing straight away (which used to show a misleading "wrong password").
  const patient = /^\/api\/(auth\/(login|register|verify-device)|ping)/.test(path);
  const waits = patient ? [0, 3000, 5000, 8000, 12000, 15000] : [0];
  for (let attempt = 0; attempt < waits.length; attempt++) {
    if (waits[attempt]) {
      try { window.dispatchEvent(new CustomEvent("nx-server-waking", { detail: { attempt } })); } catch { /* no window */ }
      await new Promise((r) => setTimeout(r, waits[attempt]));
    }
  for (const baseUrl of urlsToTry) {
    const fullUrl = `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
    try {
      console.log(`Trying fetch: ${fullUrl}`);
      const response = await fetch(fullUrl, options);
      const contentType = response.headers.get("content-type") || "";
      
      // If the response is not a 404 and is not HTML, we found a backend that actually implements this endpoint!
      if (response.status !== 404 && !contentType.includes("text/html") && !(patient && response.status >= 502 && response.status <= 504)) {
        safeStorage.setItem("nx_working_backend", baseUrl);
        return response;
      } else {
        console.warn(`Backend ${baseUrl} returned ${response.status} with content-type "${contentType}" for ${path}. Trying next backend...`);
        lastError = new Error(`Returned ${response.status} with "${contentType}" from ${baseUrl}`);
      }
    } catch (err) {
      console.warn(`Failed to connect to backend ${baseUrl}:`, err);
      lastError = err;
    }
  }
    if (typeof navigator !== "undefined" && navigator.onLine === false) break; // no internet: waiting won't help
  }

  // If all failed, throw a detailed, clear network error with attempted URLs
  const attemptedUrls = urlsToTry.map(baseUrl => `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`).join(", ");
  const customErrorMsg = typeof window !== "undefined" && window.navigator.onLine === false
    ? (navigator.language?.startsWith("ar") || true 
        ? "⚠️ لا يوجد اتصال بالإنترنت! يرجى التأكد من تشغيل الواي فاي أو بيانات الهاتف والمحاولة مجدداً." 
        : "⚠️ No internet connection! Please check your Wi-Fi or mobile data and try again.")
    : (navigator.language?.startsWith("ar") || true
        ? `⚠️ فشل الاتصال بالخادم السحابي! يرجى التأكد من اتصال الهاتف بالإنترنت. العناوين التي تم تجربة الاتصال بها: [ ${attemptedUrls} ]. تفاصيل الخطأ: ${lastError?.message || lastError || "تعذر الاتصال"}`
        : `⚠️ Failed to connect to the cloud server! Please ensure your phone is connected to the internet. Attempted URLs: [ ${attemptedUrls} ]. Error details: ${lastError?.message || lastError || "Connection failed"}`);

  throw new Error(customErrorMsg);
};

/** Stable random id for this browser/device (used for new-device email verification). */
export function getDeviceId(): string {
  try {
    let id = localStorage.getItem("nx_device_id");
    if (!id) {
      id = (crypto.randomUUID ? crypto.randomUUID() : `d${Date.now()}${Math.random().toString(36).slice(2)}`);
      localStorage.setItem("nx_device_id", id);
    }
    return id;
  } catch (_) { return ""; }
}
