import express, { Request, Response, NextFunction } from "express";
import path from "path";
import crypto from "crypto";
// "vite" is a dev-only dependency: it is never imported at the top level, so a
// production build (packaged desktop app included) never needs it on disk.
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import Stripe from "stripe";
import fs from "fs";

// Cloudflare Workers (workerd) has WebSocketPair as a global; Node never does.
export const IS_WORKER = typeof (globalThis as any).WebSocketPair !== "undefined";

// In a packaged desktop build, DATA_DIR is set (by electron/main.cjs) to the
// user's private, writable per-user data folder (e.g. %APPDATA%\<app>\ on
// Windows) rather than to the installed program's own folder, which may be
// reinstalled/overwritten on every update and should never hold secrets. So
// look there first for a ".env" file (SUPER_ADMIN_PHONE/CODE, ADMIN_TOKEN,
// SMTP, Stripe keys, ...); fall back to the normal cwd-based lookup for the
// plain web-server deployment, where this behaves exactly as before.
if (!IS_WORKER) {
  if (process.env.DATA_DIR) dotenv.config({ path: path.join(process.env.DATA_DIR, ".env") });
  dotenv.config();
}

/* =====================================================================
 * Configuration
 * ===================================================================== */

const IS_PROD = process.env.NODE_ENV === "production";
// Sandbox (fake payments) is ON in development and OFF in production unless explicitly enabled.
const SANDBOX_ENABLED = process.env.ALLOW_SANDBOX_PAYMENTS === "true" || !IS_PROD;

const DAY_MS = 24 * 60 * 60 * 1000;
const MONTH_MS = 30 * DAY_MS;
const YEAR_MS = 365 * DAY_MS;
const LIFETIME_MS = 100 * 365 * DAY_MS;
const TRIAL_MS = 15 * DAY_MS;

const DATA_DIR = IS_WORKER ? "" : (process.env.DATA_DIR || process.cwd());
// Storage keys (file names under DATA_DIR on Node, rows in the Durable Object's SQLite on Cloudflare)
const ACCOUNTS_DB_PATH = "db_accounts.json";
const LICENSES_DB_PATH = "db_licenses.json";
const PAYMENTS_DB_PATH = "db_payments.json";
const SUPPORT_DB_PATH = "db_support_requests.json";
const CHALLENGES_DB_PATH = "db_challenges.json";

const DEFAULT_COUNTRY_CODE = (process.env.DEFAULT_COUNTRY_CODE || "966").replace(/\D/g, "");
const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || "";

const hasOwn = (o: any, k: string) => Object.prototype.hasOwnProperty.call(o, k);

/* =====================================================================
 * Secrets: session signing, admin token, master license codes
 * ===================================================================== */

// Workers forbid random values at module load, so the fallbacks are made in initSecrets()
let SESSION_SECRET = process.env.SESSION_SECRET || "";
if (!process.env.SESSION_SECRET) {
  console.warn("[SECURITY] SESSION_SECRET is not set: a random one was generated, logins will be invalidated on every restart.");
}

let ADMIN_TOKEN = process.env.ADMIN_TOKEN || "";
function initSecrets() {
  if (!SESSION_SECRET) SESSION_SECRET = crypto.randomBytes(32).toString("hex");
  if (!ADMIN_TOKEN) {
    ADMIN_TOKEN = crypto.randomBytes(24).toString("hex");
    console.warn("[SECURITY] ADMIN_TOKEN is not set. A temporary admin token was generated for this run.");
    if (!IS_WORKER) console.warn(`           ${ADMIN_TOKEN}`);
  }
}

function normalizeCode(s: string): string {
  return String(s || "").trim().toLowerCase().replace(/[\s.-]/g, "");
}

function parseCodeList(envValue: string | undefined): Set<string> {
  return new Set(
    (envValue || "")
      .split(",")
      .map((s) => normalizeCode(s))
      .filter((s) => s.length > 0)
  );
}

// Master activation codes now come from .env (never from source code)
const MASTER_LIFETIME = parseCodeList(process.env.MASTER_CODES_LIFETIME);
const MASTER_YEARLY = parseCodeList(process.env.MASTER_CODES_YEARLY);
const MASTER_TRIAL = parseCodeList(process.env.MASTER_CODES_TRIAL);

type MasterTier = "lifetime" | "yearly" | "trial" | null;

function detectMasterTier(pwd: unknown): MasterTier {
  if (typeof pwd !== "string" || !pwd) return null;
  const n = normalizeCode(pwd);
  if (MASTER_LIFETIME.has(n)) return "lifetime";
  if (MASTER_YEARLY.has(n)) return "yearly";
  if (MASTER_TRIAL.has(n)) return "trial";
  return null;
}

/* =====================================================================
 * Crypto helpers (passwords + signed session tokens)
 * ===================================================================== */

function hashSecret(secret: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(secret, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

function verifySecret(secret: string, stored: unknown): boolean {
  if (typeof secret !== "string" || typeof stored !== "string") return false;
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  try {
    const salt = Buffer.from(parts[1], "hex");
    const expected = Buffer.from(parts[2], "hex");
    const actual = crypto.scryptSync(secret, salt, expected.length);
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function checkPassword(password: unknown, stored: unknown): boolean {
  if (typeof password !== "string") return false;
  return verifySecret(password, stored) || verifySecret(password.trim(), stored);
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function signToken(payload: { sub: string; role: "merchant" | "admin" }, ttlMs = 30 * DAY_MS): string {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + ttlMs })).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function verifyToken(token: string): { sub: string; role: string; exp: number } | null {
  if (!token || typeof token !== "string") return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(body).digest("base64url");
  if (!safeEqual(sig, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload || typeof payload.exp !== "number" || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function getBearer(req: Request): string {
  const h = req.headers.authorization;
  if (typeof h === "string" && h.startsWith("Bearer ")) return h.slice(7).trim();
  const x = req.headers["x-admin-token"];
  return typeof x === "string" ? x.trim() : "";
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = getBearer(req);
  if (token) {
    if (safeEqual(token, ADMIN_TOKEN)) return next();
    const payload = verifyToken(token);
    if (payload && payload.role === "admin") return next();
  }
  res.status(401).json({ error: "Unauthorized" });
}

function isAdminRequest(req: Request): boolean {
  const token = getBearer(req);
  if (!token) return false;
  if (safeEqual(token, ADMIN_TOKEN)) return true;
  const payload = verifyToken(token);
  return !!payload && payload.role === "admin";
}

/* =====================================================================
 * Tiny in-memory rate limiter
 * ===================================================================== */

const rateHits = new Map<string, { count: number; reset: number }>();
let ratePrunedAt = 0;
function pruneRateHits(now: number) {
  if (now - ratePrunedAt < 60 * 1000) return;
  ratePrunedAt = now;
  for (const [k, v] of rateHits) if (v.reset < now) rateHits.delete(k);
}

// The caller's address. On Cloudflare it comes from CF-Connecting-IP (set by Cloudflare itself).
// A request relayed by the old Render server carries the real caller in X-Rawaj-Client-Ip,
// trusted only when it also carries the shared PROXY_SECRET.
function clientIp(req: Request): string {
  if (IS_WORKER) {
    const relayed = req.headers["x-rawaj-client-ip"];
    const key = req.headers["x-rawaj-proxy-key"];
    if (typeof relayed === "string" && typeof key === "string" && process.env.PROXY_SECRET && safeEqual(key, process.env.PROXY_SECRET)) return relayed.slice(0, 64);
    const cf = req.headers["cf-connecting-ip"];
    if (typeof cf === "string" && cf) return cf;
  }
  return req.ip || "unknown";
}

function rateLimit(name: string, max: number, windowMs: number, keyFn?: (req: Request) => string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${name}:${keyFn ? keyFn(req) : clientIp(req)}`;
    const now = Date.now();
    pruneRateHits(now);
    const hit = rateHits.get(key);
    if (!hit || hit.reset < now) {
      rateHits.set(key, { count: 1, reset: now + windowMs });
      return next();
    }
    hit.count++;
    if (hit.count > max) {
      res.setHeader("Retry-After", String(Math.ceil((hit.reset - now) / 1000)));
      res.status(429).json({ error: "محاولات كثيرة جداً، يرجى المحاولة لاحقاً." });
      return;
    }
    next();
  };
}

/* =====================================================================
 * Safe JSON file storage (atomic writes, never overwrites a corrupted file)
 * ===================================================================== */

/** Where the server keeps its JSON documents. Synchronous on purpose (the handlers are). */
export interface DocStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
  backup?(key: string, raw: string): void;
}

const fileStore = (): DocStore => ({
  get(key) {
    const file = path.join(DATA_DIR, key);
    return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
  },
  set(key, value) {
    const file = path.join(DATA_DIR, key);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, value, "utf8");
    fs.renameSync(tmp, file);
  },
  backup(key, raw) {
    try { fs.writeFileSync(path.join(DATA_DIR, `${key}.corrupt-${Date.now()}`), raw, "utf8"); } catch (_) {}
  }
});

let STORE: DocStore | null = null;
const store = (): DocStore => (STORE ||= fileStore());
export function setDocStore(s: DocStore) { STORE = s; }

function readJsonFile<T>(key: string, fallback: T): T {
  const raw = store().get(key);
  if (raw == null || raw.trim() === "") return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch (err) {
    store().backup?.(key, raw);
    console.error(`[DB] ${key} is corrupted. A copy was kept. NOT overwriting it.`);
    throw new Error("Database file is corrupted");
  }
}

function writeJsonAtomic(key: string, data: unknown) {
  store().set(key, JSON.stringify(data, null, IS_WORKER ? 0 : 2));
}

function loadServerAccounts(): Record<string, any> {
  const db = readJsonFile<Record<string, any>>(ACCOUNTS_DB_PATH, {});
  const res = db && typeof db === "object" && !Array.isArray(db) ? db : {};
  if (res["01003444138"] && res["01003444138"].tier !== "lifetime") {
    res["01003444138"].tier = "lifetime";
    res["01003444138"].subscriptionExpiresAt = "lifetime";
    res["01003444138"].isSubscribed = true;
    res["01003444138"].subscriptionStatus = "active";
    res["01003444138"].suspended = false;
  }
  return res;
}

function saveServerAccounts(accounts: Record<string, any>) {
  try {
    writeJsonAtomic(ACCOUNTS_DB_PATH, accounts);
  } catch (err) {
    console.error("Error saving accounts DB file on disk", err);
    throw err;
  }
}

function loadServerLicenses(): any[] {
  const v = readJsonFile<any[]>(LICENSES_DB_PATH, []);
  return Array.isArray(v) ? v : [];
}

function saveServerLicenses(licenses: any[]) {
  writeJsonAtomic(LICENSES_DB_PATH, licenses);
}

/** Idempotency: remember processed payment references so one payment can't be applied twice */
function markPaymentProcessed(refId: string): boolean {
  const data = readJsonFile<{ processed: string[] }>(PAYMENTS_DB_PATH, { processed: [] });
  const processed = Array.isArray(data.processed) ? data.processed : [];
  if (processed.includes(refId)) return false;
  processed.push(refId);
  writeJsonAtomic(PAYMENTS_DB_PATH, { processed: processed.slice(-5000) });
  return true;
}

/* =====================================================================
 * Phone helpers
 * ===================================================================== */

function normalizePhone(phone: unknown): string {
  if (typeof phone !== "string" && typeof phone !== "number") return "";
  // Convert Eastern Arabic numerals (٠-٩) to ASCII (0-9)
  const normalized = String(phone).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d).toString());
  // Strip everything except ASCII 0-9 digits
  return normalized.replace(/[^0-9]/g, "");
}

/** Canonical comparison key: ignores country code and leading zeros (exact match, not "last 8 digits") */
function phoneKey(phone: string): string {
  let d = normalizePhone(phone);
  d = d.replace(/^00/, "");
  d = d.replace(/^(20|966)(?=\d{9,10}$)/, "");
  d = d.replace(/^0+/, "");
  return d;
}

function findAccountKey(db: Record<string, any>, identifier: unknown): string | null {
  const raw = String(identifier ?? "").trim().toLowerCase();
  if (!raw) return null;
  if (hasOwn(db, raw)) return raw;

  const digits = normalizePhone(raw);
  if (digits && hasOwn(db, digits)) return digits;

  const looksLikePhone = /^[+\d\s()\-٠-٩]+$/.test(raw);
  const pk = looksLikePhone ? phoneKey(raw) : "";

  for (const k of Object.keys(db)) {
    const acc = db[k];
    if (acc && acc.email && String(acc.email).toLowerCase() === raw) return k;
    if (pk.length >= 8 && phoneKey(String(acc?.phone || k)) === pk) return k;
  }
  return null;
}

function toInternationalPhone(input: string): string {
  let d = normalizePhone(input);
  if (d.startsWith("00")) d = d.slice(2);
  if (/^01\d{9}$/.test(d)) return "20" + d.slice(1); // Egypt mobile
  if (d.startsWith("0")) d = d.slice(1);
  if (d.length === 9) return DEFAULT_COUNTRY_CODE + d;
  return d;
}

/* =====================================================================
 * Account / subscription logic
 * ===================================================================== */

function computeSubscription(acc: any, now = Date.now()) {
  const trialEnd = Number.isFinite(Date.parse(acc?.trialEndDate)) ? Date.parse(acc.trialEndDate) : 0;
  const lifetime = acc?.tier === "lifetime" || acc?.subscriptionExpiresAt === "lifetime";
  if (lifetime) return { isSubscribed: true, status: "active", tier: "lifetime" };

  const subEndParsed = acc?.subscriptionExpiresAt ? Date.parse(acc.subscriptionExpiresAt) : NaN;
  const subEnd = Number.isFinite(subEndParsed) ? subEndParsed : trialEnd;
  const paidFlag = Boolean(acc?.isSubscribed) || acc?.subscriptionStatus === "active";

  if (paidFlag && subEnd > now) {
    return { isSubscribed: true, status: "active", tier: acc.tier && acc.tier !== "free" ? acc.tier : "active" };
  }
  if (!paidFlag && trialEnd > now) {
    return { isSubscribed: false, status: "trialing", tier: "free" };
  }
  return { isSubscribed: false, status: "expired", tier: acc?.tier && acc.tier !== "lifetime" ? acc.tier : "free" };
}

function publicAccount(acc: any, extra: Record<string, any> = {}) {
  const { code, codeHash, envCodeMark, trustedDevices, ...rest } = acc || {};
  const sub = computeSubscription(acc);
  return { ...rest, isSubscribed: sub.isSubscribed, subscriptionStatus: sub.status, tier: sub.tier, ...extra };
}

/** Limited view for unauthenticated sync calls (no email / no private fields) */
function minimalAccount(acc: any) {
  const sub = computeSubscription(acc);
  return {
    tenantId: acc.tenantId,
    phone: acc.phone,
    storeName: acc.storeName,
    storeType: acc.storeType,
    createdAt: acc.createdAt,
    trialStartDate: acc.trialStartDate,
    trialEndDate: acc.trialEndDate,
    subscriptionExpiresAt: acc.subscriptionExpiresAt,
    suspended: Boolean(acc.suspended),
    isTrialExpired: sub.status === "expired",
    isSubscribed: sub.isSubscribed,
    subscriptionStatus: sub.status,
    tier: sub.tier
  };
}

function applyLifetime(acc: any) {
  acc.isSubscribed = true;
  acc.subscriptionStatus = "active";
  acc.tier = "lifetime";
  acc.subscriptionExpiresAt = "lifetime";
  acc.trialEndDate = new Date(Date.now() + LIFETIME_MS).toISOString();
  acc.isTrialExpired = false;
}

function applyYearly(acc: any) {
  const cur = computeSubscription(acc);
  if (cur.tier === "lifetime") return; // never downgrade
  if (cur.status === "active" && acc.tier === "yearly") return; // already active: don't re-extend on every login
  const end = new Date(Date.now() + YEAR_MS).toISOString();
  acc.isSubscribed = true;
  acc.subscriptionStatus = "active";
  acc.tier = "yearly";
  acc.subscriptionExpiresAt = end;
  acc.trialEndDate = end;
  acc.isTrialExpired = false;
}

function applyMonthly(acc: any) {
  if (computeSubscription(acc).tier === "lifetime") return;
  acc.isSubscribed = true;
  acc.subscriptionStatus = "active";
  acc.tier = "monthly";
  acc.subscriptionExpiresAt = new Date(Date.now() + MONTH_MS).toISOString();
  acc.isTrialExpired = false;
}

function applyPlanDuration(acc: any, duration: string, durationDays?: number) {
  if (duration === "lifetime" || durationDays === 0) {
    applyLifetime(acc);
    return;
  }

  let days = 30;
  if (durationDays && durationDays > 0) {
    days = durationDays;
  } else if (duration === "1month" || duration === "monthly") {
    days = 30;
  } else if (duration === "3months") {
    days = 90;
  } else if (duration === "6months") {
    days = 180;
  } else if (duration === "1year" || duration === "yearly") {
    days = 365;
  } else if (duration === "2years") {
    days = 730;
  } else if (duration === "3years") {
    days = 1095;
  }

  const ms = days * DAY_MS;
  const now = Date.now();
  const curEnd = acc?.subscriptionExpiresAt && acc.subscriptionExpiresAt !== "lifetime" && Number.isFinite(Date.parse(acc.subscriptionExpiresAt))
    ? Math.max(Date.parse(acc.subscriptionExpiresAt), now)
    : now;
  const end = new Date(curEnd + ms).toISOString();

  acc.isSubscribed = true;
  acc.subscriptionStatus = "active";
  acc.tier = duration;
  acc.subscriptionExpiresAt = end;
  acc.trialEndDate = end;
  acc.isTrialExpired = false;
  acc.suspended = false;
}

function activatePlan(acc: any, planId: string) {
  if (planId === "lifetime") applyLifetime(acc);
  else if (planId === "yearly") applyYearly(acc);
  else applyMonthly(acc);
}

function activateTenant(tenantId: string, planId: string): any | null {
  const db = loadServerAccounts();
  const key = Object.keys(db).find((k) => db[k].tenantId === String(tenantId));
  if (!key) return null;
  activatePlan(db[key], hasOwn(PLANS, planId) ? planId : "monthly");
  saveServerAccounts(db);
  return db[key];
}

function createAccount(cleanPhone: string, opts: { password: string; email?: string; storeName?: string; storeType?: string }) {
  const now = new Date();
  const trialEnd = new Date(now.getTime() + TRIAL_MS).toISOString();
  return {
    phone: cleanPhone,
    codeHash: hashSecret(opts.password.trim()),
    tenantId: cleanPhone,
    storeName: opts.storeName || `متجر ${cleanPhone}`,
    storeType: opts.storeType || "نظام نقاط البيع Windows POS",
    createdAt: now.toISOString(),
    email: (opts.email || `${cleanPhone}@nexuspos.com`).trim().toLowerCase(),
    trialStartDate: now.toISOString(),
    trialEndDate: trialEnd,
    isSubscribed: false,
    subscriptionStatus: "trialing",
    tier: "free",
    subscriptionExpiresAt: trialEnd,
    isTrialExpired: false,
    suspended: false
  } as any;
}


/* ---------- New-device verification (email code) ---------- */
const sha256 = (v: string) => crypto.createHash("sha256").update(String(v)).digest("hex");
const isRealEmail = (e: unknown) => typeof e === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && !/@nexuspos\.com$/i.test(e);
const maskEmail = (e: string) => { const [u, d] = e.split("@"); return `${u.slice(0, 2)}${"*".repeat(Math.max(1, u.length - 2))}@${d}`; };
/* Mail: Resend's HTTP API when RESEND_API_KEY is set (works everywhere, Cloudflare included),
 * otherwise SMTP through nodemailer (Node only; loaded on demand so the Worker never bundles it). */
type Mail = { from?: string; to: string; subject: string; text: string };
type Mailer = { sendMail(m: Mail): Promise<unknown> };
const SMTP_READY = !IS_WORKER && !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
const RESEND_READY = !!process.env.RESEND_API_KEY;
const mailer: Mailer | null = RESEND_READY
  ? {
      async sendMail(m) {
        const r = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({ from: process.env.MAIL_FROM || process.env.SMTP_FROM || "Rawaj <onboarding@resend.dev>", to: [m.to], subject: m.subject, text: m.text })
        });
        if (!r.ok) throw new Error(`Resend ${r.status}: ${(await r.text()).slice(0, 200)}`);
        return r.json();
      }
    }
  : SMTP_READY
    ? {
        async sendMail(m) {
          const mod: any = await import(/* @vite-ignore */ ["node", "mailer"].join(""));
          const nodemailer = mod.default || mod;
          const t = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT) || 465, secure: (Number(process.env.SMTP_PORT) || 465) === 465, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
          return t.sendMail(m);
        }
      }
    : null;
type Challenge = { key: string; devHash: string; codeHash: string; exp: number; tries: number; sentAt: number };
// Kept in the store (not only in memory) so a restart between "send code" and "verify" loses nothing.
const challenges = {
  all(): Record<string, Challenge> {
    const n = Date.now();
    const db = readJsonFile<Record<string, Challenge>>(CHALLENGES_DB_PATH, {});
    for (const k of Object.keys(db)) if (!db[k] || db[k].exp < n) delete db[k];
    return db;
  },
  get(id: string): Challenge | undefined { return this.all()[id]; },
  set(id: string, c: Challenge) { const db = this.all(); db[id] = c; writeJsonAtomic(CHALLENGES_DB_PATH, db); },
  delete(id: string) { const db = this.all(); delete db[id]; writeJsonAtomic(CHALLENGES_DB_PATH, db); }
};
const isTrustedDevice = (acc: any, deviceId: string) => !!deviceId && Array.isArray(acc.trustedDevices) && acc.trustedDevices.includes(sha256(deviceId));
function trustDevice(acc: any, deviceId: string) {
  if (!deviceId) return;
  const h = sha256(deviceId);
  const list: string[] = Array.isArray(acc.trustedDevices) ? acc.trustedDevices : [];
  if (!list.includes(h)) list.push(h);
  acc.trustedDevices = list.slice(-20);
}

function sessionFor(acc: any) {
  const role = acc.role === "admin" ? "admin" : "merchant";
  return signToken({ sub: String(acc.tenantId || acc.phone), role });
}

/** Startup: hash any legacy plaintext passwords and make sure the super admin exists (from .env) */
function migrateLegacyAccounts() {
  try {
    const db = loadServerAccounts();
    let changed = false;
    for (const k of Object.keys(db)) {
      const acc = db[k];
      if (!acc || typeof acc !== "object") continue;
      if (typeof acc.code === "string" && !acc.codeHash) {
        acc.codeHash = hashSecret(acc.code);
        delete acc.code;
        changed = true;
      } else if (acc.code !== undefined) {
        delete acc.code;
        changed = true;
      }
    }
    if (changed) {
      saveServerAccounts(db);
      console.log("[SECURITY] Legacy plaintext passwords were converted to hashes.");
    }
  } catch (err) {
    console.error("[SECURITY] Legacy account migration failed:", err);
  }
}

// Default manager login so the owner doesn't have to configure a .env file just to get
// in: phone 01003444138 with a temporary PIN, which the manager can change afterwards
// from inside the app (لوحة المدير العام → تغيير الرمز السري للمدير العام). Setting
// SUPER_ADMIN_PHONE/SUPER_ADMIN_CODE in .env still overrides these defaults, and once
// the manager changes the PIN from the app, that change is saved to the accounts file
// and takes precedence over this default on every future startup (see below).
const DEFAULT_SUPER_ADMIN_PHONE = "01003444138";
const DEFAULT_SUPER_ADMIN_CODE = "394979";

function ensureSuperAdmin() {
  const phone = normalizePhone(process.env.SUPER_ADMIN_PHONE || "") || DEFAULT_SUPER_ADMIN_PHONE;
  const code = process.env.SUPER_ADMIN_CODE || DEFAULT_SUPER_ADMIN_CODE;
  try {
    const db = loadServerAccounts();
    const key = findAccountKey(db, phone) || phone;
    const acc = db[key] || createAccount(phone, { password: code, storeName: "لوحة التحكم الرئيسية", storeType: "إداري" });
    // Only seed/overwrite the password with the default/env code when the account has no
    // password of its own yet (brand-new account). Once the manager has set or changed
    // their own PIN - whether via .env or via the in-app "change PIN" screen - that PIN is
    // left alone on every later startup, so a manual password change is never reset back
    // to the default on the next launch.
    // SUPER_ADMIN_CODE (Render → Environment) is applied once per distinct value: a PIN the
    // manager later changes inside the app is kept across restarts and redeploys. Before this,
    // every deploy reset the PIN back to the env value, so the in-app PIN stopped working.
    if (!acc.codeHash) {
      acc.codeHash = hashSecret(code);
      if (process.env.SUPER_ADMIN_CODE) acc.envCodeMark = hashSecret(code);
    } else if (process.env.SUPER_ADMIN_CODE && (!acc.envCodeMark || !verifySecret(code, acc.envCodeMark))) {
      acc.codeHash = hashSecret(code);
      acc.envCodeMark = hashSecret(code);
      console.log("[SECURITY] Super admin PIN set from SUPER_ADMIN_CODE (new value).");
    }
    if (process.env.SUPER_ADMIN_EMAIL) acc.email = process.env.SUPER_ADMIN_EMAIL.trim().toLowerCase();
    acc.role = "admin";
    acc.suspended = false;
    applyLifetime(acc);
    db[key] = acc;
    saveServerAccounts(db);
  } catch (err) {
    console.error("[SECURITY] Failed to ensure super admin account:", err);
  }
}

/* =====================================================================
 * Plans / Stripe
 * ===================================================================== */

const PLAN_BASE: Record<string, { name: string; priceUsd: number; billingPeriod: string }> = {
  monthly: { name: "الاشتراك الشهري الميسر", priceUsd: 4, billingPeriod: "شهري" },
  yearly: { name: "الاشتراك السنوي التوفيري", priceUsd: 30, billingPeriod: "سنوي" },
  lifetime: { name: "اشتراك مدى الحياة للأبد", priceUsd: 250, billingPeriod: "مدى الحياة للأبد" }
};

// SAR price is calculated on the SERVER (USD * 3.75) unless overridden by PRICE_SAR_MONTHLY / _YEARLY / _LIFETIME
const PLANS: Record<string, { name: string; priceUsd: number; priceSar: number; billingPeriod: string }> = {};
for (const id of Object.keys(PLAN_BASE)) {
  const override = Number(process.env[`PRICE_SAR_${id.toUpperCase()}`]);
  PLANS[id] = {
    ...PLAN_BASE[id],
    priceSar: Number.isFinite(override) && override > 0 ? override : Math.round(PLAN_BASE[id].priceUsd * 3.75 * 100) / 100
  };
}

let stripeClient: Stripe | null = null;
function getStripeClient(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || !/^(sk|rk)_/.test(key)) return null;
  if (!stripeClient) stripeClient = new Stripe(key);
  return stripeClient;
}

/* =====================================================================
 * Local smart-support fallback (offline / no API key)
 * ===================================================================== */

const getSmartArabicFallbackAnswer = (userMsg: string): string => {
  const msg = userMsg.toLowerCase();

  if (msg.includes("منتج") || msg.includes("ضيف") || msg.includes("أضيف") || msg.includes("اضيف") || msg.includes("مخزن") || msg.includes("مخزون") || msg.includes("سلع") || msg.includes("أصناف") || msg.includes("اصناف")) {
    return "إليك طريقة إضافة منتج جديد يدوياً بالتفصيل:\n\n" +
      "1. توجه إلى صفحة **📦 المخازن والمنتجات** من القائمة الرئيسية.\n" +
      "2. اضغط على الزر الأخضر **(إضافة منتج جديد +)** المتواجد بأعلى الصفحة.\n" +
      "3. قم بتعبئة بيانات المنتج:\n" +
      "   - **اسم المنتج:** مثل (قهوة دبل إسبريسو).\n" +
      "   - **الباركود:** يمكنك كتابته يدوياً، أو الضغط على رمز الكاميرا 📷 الملاصق للحقل لقراءته تلقائياً.\n" +
      "   - **سعر الشراء وسعر البيع:** لتحديد هامش الربح.\n" +
      "   - **النسبة الضريبية:** حدد القيمة المضافة (مثل 15%).\n" +
      "   - **الكمية المتوفرة:** لتتبع المخزون.\n" +
      "4. انقر فوق **حفظ وإضافة للمخزن** ليظهر المنتج فوراً بشاشة الكاشير والمبيعات السريعة.";
  }

  if (msg.includes("باركود") || msg.includes("الكاميرا") || msg.includes("كاميرا") || msg.includes("كاميره") || msg.includes("قارئ")) {
    return "نعم! قارئ الباركود عبر الكاميرا مدمج ومدعوم بالكامل بالمنظومة:\n\n" +
      "- **على شاشة الكاشير ( POS ):** ستجد حقل البحث وعن يمينه أيقونة كاميرا صغيرة 📷. بمجرد النقر عليها، سيطلب المتصفح إذن تشغيل الكاميرا. وجه باركود المنتج أمام الكاميرا وسيتم مسحه وتنزيله للفاتورة تلقائياً.\n" +
      "- **عند إضافة منتج بالمستودع:** يمكنك أيضاً استخدام نفس أيقونة الكاميرا بجوار حقل الباركود لملء رمز المنتج أوتوماتيكياً دون كتابته يدوياً.\n\n" +
      "⚠️ *تنبيه:* تأكد دائماً من السماح للمتصفح بالوصول لـ 'الكاميرا' من خلال نافذة الأذونات المنسدلة عند أول استخدام.";
  }

  if (msg.includes("تقرير") || msg.includes("أرباح") || msg.includes("ارباح") || msg.includes("مبيعات") || msg.includes("المبيعات") || msg.includes("فاتورة") || msg.includes("فواتير") || msg.includes("فاتوره")) {
    return "تعتبر شاشة التقارير والمبيعات لوحة القيادة لنجاح منشأتك المالي:\n\n" +
      "1. ادخل لقسم **📊 التقارير والإيرادات** من القائمة الجانبية للكاشير.\n" +
      "2. الميزات الفورية المتاحة:\n" +
      "   - **رصد الدخل الإجمالي والصافي:** يحسب النظام أرباحك الحقيقية بعد استقطاع تكاليف الشراء والضريبة المضافة.\n" +
      "   - **ساعات الذروة:** ستجد رسماً بيانياً تفاعلياً يوضح أكثر الساعات طلباً لتوزيع موظفيك بذكاء.\n" +
      "   - **الفواتير المصدرة:** جدول كامل بجميع المبيعات السابقة مع إمكانية استرجاع أي فاتورة، أو إعادة طباعتها متضمنة رمز QR الضريبي بالكامل.\n" +
      "   - **تحليل الأصناف:** لمعرفة أكثر المقادير والمنتجات بيعاً وتدفقاً بالمحل.";
  }

  if (msg.includes("موظف") || msg.includes("رواتب") || msg.includes("راتب") || msg.includes("بصمة") || msg.includes("موظفين") || msg.includes("حضور")) {
    return "إدارة شؤون الموظفين والرواتب وحضورهم مسهّلة بالكامل:\n\n" +
      "1. افتح صفحة **👥 الموظفين والرواتب** من القائمة الجانبية.\n" +
      "2. **إضافة موظف:** أدرج اسمه، ورقم جواله، وقيمة راتبه الأساسي لكل ساعة أو لكل شهر.\n" +
      "3. **نظام البصمة والحضور الرقمي:** يستطيع كل موظف تسجيل حضوره (بصمة دخول) وانصرافه (بصمة خروج) بضغطة زر واحدة عند الحضور للمحل.\n" +
      "4. **حساب الراتب التلقائي:** يقوم النظام تلقائياً بضرب ساعات العمل الفعلية في أجر الساعة لاحتساب الراتب الشهري المستحق وتصدير كشف الرواتب مع خيار تعديل الدفعات.";
  }

  if (msg.includes("ديون") || msg.includes("دين") || msg.includes("عملاء") || msg.includes("العملاء") || msg.includes("آجل") || msg.includes("اجل") || msg.includes("دفعة")) {
    return "يتيح لك نظام نيكسوس كاشير تتبع حساب الديون والبيع الآجل بكفاءة متناهية:\n\n" +
      "1. اذهب لتبويب **💸 الديون والآجل** من القائمة.\n" +
      "2. **إضافة دين جديد:** سجل اسم العميل (أو المنشأة) والمبلغ المستحق الأساسي.\n" +
      "3. **تحصيل الديون:** عند قيام العميل بسداد جزء من الدين، اضغط زر **(جدولة / تسديد دفعة)** وسجل المبلغ المستلم ليرتبط بملفه ويقيد في الخزينة تلقائياً.\n" +
      "4. **إجمالي الديون المعلقة:** مؤشر سريع في الرأس يوضح لك مجموع الديون المستحقة لتسهيل المتابعة الفورية.";
  }

  if (msg.includes("مرحبا") || msg.includes("سلام") || msg.includes("هلا") || msg.includes("اهلان") || msg.includes("أهلاً") || msg.includes("كيف") || msg.includes("مين") || msg.includes("انت") || msg.includes("أنت") || msg.includes("مسئول") || msg.includes("دعم")) {
    return "أهلاً بك! أنا **روبوت الدعم الفني والذكي** لنظام برق كاشير (BARQ CASHIER). 🤖\n\n" +
      "مهمتي تفهم متطلباتك الفنية والمساعدة الفورية في تشغيل الكاشير والمحاسبة بمتجرك.\n\n" +
      "سأجيبك بكل سرور عن مواضيع مثل:\n" +
      "- **إضافة المنتجات للمخازن** وتحديد الأسعار 📋\n" +
      "- **تفعيل قارئ الباركود** باستخدام كاميرا الجوال أو الكمبيوتر 📷\n" +
      "- **تصدير ومراجعة التقارير** المالية المبسطة والفاتورة الضريبية 📊\n" +
      "- **إدارة الموظفين والرواتب** ونوافذ الحضور الرقمية 👥\n" +
      "- **تتبع ديون العملاء والبيع الآجل** وتحصيل الدفعات 💸\n\n" +
      "كيف يمكنني دعمك اليوم وبم تبدأ تساؤلاتك الموقرة؟";
  }

  return "أهلاً بك! أنا **روبوت الدعم الفني والذكي** لنظام برق كاشير. 🤖\n\n" +
    "سؤالك مهم جداً ومحل اهتمامنا. لإرساله مباشرة إلى المهندسين ومراجعة طلبك يدويّاً، يرجى ملء نموذج **(إرسال المتطلبات بالبريد الإلكتروني)** جهة اليمين، وسنقوم بمتابعة طلبك مراجعة دقيقة وتطبيقه بمتجرك فوراً.\n\n" +
    "أو يمكنك الاستفسار مني عن الخطوات التشغيلية للنظام مثل:\n" +
    "- كيفية إضافة صنف جديد للمخازن والباركود\n" +
    "- تفعيل كاميرا الباركود بمحل الكاشير\n" +
    "- قراءة التقارير، السحبيات والآجل والديون\n" +
    "- تفعيل حسابات وجزئيات الموظفين والرواتب والعمل.";
};

/* =====================================================================
 * Server
 * ===================================================================== */

/** Builds the whole API. Node (Render, the Windows app) and Cloudflare (Durable Object) both use it. */
export async function buildApp(opts: { mountStatic?: (app: express.Express) => Promise<void> } = {}) {
  initSecrets();
  const app = express();

  if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);

  /* ---------- Relay mode (old Render server after the move to Cloudflare) ----------
   * With UPSTREAM_URL set, every /api call is passed on unchanged to the new server, so
   * installed apps and open pages that still point here keep working. Pages stay served here. */
  const UPSTREAM = (process.env.UPSTREAM_URL || "").replace(/\/+$/, "");
  if (!IS_WORKER && UPSTREAM) {
    app.use("/api", express.raw({ type: () => true, limit: "60mb" }), async (req: Request, res: Response) => {
      try {
        const headers: Record<string, string> = {};
        for (const [k, v] of Object.entries(req.headers)) {
          if (typeof v !== "string") continue;
          if (/^(host|connection|content-length|accept-encoding|x-forwarded-.*|x-rawaj-.*|cf-.*)$/i.test(k)) continue;
          headers[k] = v;
        }
        headers["x-rawaj-client-ip"] = req.ip || "";
        if (process.env.PROXY_SECRET) headers["x-rawaj-proxy-key"] = process.env.PROXY_SECRET;
        const hasBody = !["GET", "HEAD"].includes(req.method) && Buffer.isBuffer(req.body) && req.body.length > 0;
        const r = await fetch(UPSTREAM + req.originalUrl, { method: req.method, headers, body: hasBody ? req.body : undefined, redirect: "manual" });
        res.status(r.status);
        r.headers.forEach((v, k) => { if (!/^(content-encoding|content-length|transfer-encoding|connection)$/i.test(k)) res.setHeader(k, v); });
        res.send(Buffer.from(await r.arrayBuffer()));
      } catch (err: any) {
        console.error("[RELAY] upstream failed:", err?.message || err);
        res.status(502).json({ error: "تعذر الوصول للخادم الجديد، حاول بعد قليل" });
      }
    });
  }

  /* ---------- Stripe webhook (needs the RAW body, so it is registered BEFORE express.json) ---------- */
  app.post("/api/stripe/webhook", express.raw({ type: "application/json" }), (req: Request, res: Response) => {
    try {
      const stripe = getStripeClient();
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
      let event: any;

      if (stripe && webhookSecret) {
        const sig = req.headers["stripe-signature"];
        if (typeof sig !== "string") {
          res.status(400).json({ error: "Missing stripe-signature" });
          return;
        }
        event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
      } else if (SANDBOX_ENABLED) {
        console.warn("[STRIPE WEBHOOK] Unsigned event accepted (sandbox only).");
        event = JSON.parse(Buffer.isBuffer(req.body) ? req.body.toString("utf8") : JSON.stringify(req.body || {}));
      } else {
        res.status(503).json({ error: "Webhook not configured" });
        return;
      }

      console.log(`[STRIPE WEBHOOK] Received event type: ${event?.type}`);

      let tenantId: string | null = null;
      let planId = "monthly";
      let refId: string | null = null;

      if (event?.type === "checkout.session.completed") {
        const obj = event.data?.object;
        if (obj?.payment_status && obj.payment_status !== "paid") {
          res.json({ received: true, ignored: "not paid" });
          return;
        }
        tenantId = obj?.metadata?.tenantId || obj?.metadata?.tenant_id || null;
        planId = obj?.metadata?.planId || obj?.metadata?.plan_id || "monthly";
        refId = obj?.id || null;
      } else if (event?.type === "payment_intent.succeeded") {
        const obj = event.data?.object;
        tenantId = obj?.metadata?.tenantId || obj?.metadata?.tenant_id || null;
        planId = obj?.metadata?.planId || obj?.metadata?.plan_id || "monthly";
        refId = obj?.id || null;
      }

      if (tenantId && refId) {
        if (!markPaymentProcessed(refId)) {
          res.json({ received: true, duplicate: true });
          return;
        }
        const acc = activateTenant(tenantId, planId);
        if (acc) {
          console.log(`[WEBHOOK SUCCESS] Tenant ${tenantId} activated (${planId}).`);
          res.json({ success: true, message: `TenantId ${tenantId} activated successfully via Webhook.` });
          return;
        }
        console.warn(`[WEBHOOK WARNING] Tenant ${tenantId} not found in database!`);
      }

      res.json({ received: true });
    } catch (err: any) {
      console.error("[WEBHOOK ERROR] Stripe Event Processor Failed:", err?.message || err);
      res.status(400).json({ error: "Invalid webhook" });
    }
  });

  /* ---------- Cloud sync: one JSON snapshot per store, protected by the store's own session token ---------- */
  const syncFile = (tenant: string) => `sync/${tenant.replace(/[^0-9A-Za-z_-]/g, "_").slice(0, 64)}.json`;
  const syncAuth = (req: Request, res: Response): string | null => {
    const payload = verifyToken(getBearer(req));
    if (!payload || !payload.sub) {
      res.status(401).json({ error: "Unauthorized" });
      return null;
    }
    return String(payload.sub);
  };

  app.get("/api/sync/status", rateLimit("sync-status", 120, 10 * 60 * 1000), (req: Request, res: Response) => {
    const tenant = syncAuth(req, res);
    if (!tenant) return;
    const rec = readJsonFile<any>(syncFile(tenant), null);
    res.json({ success: true, rev: rec?.rev || 0, updatedAt: rec?.updatedAt || null, deviceId: rec?.deviceId || null });
  });

  /* ---------- ZATCA (Fatoora) relay ----------
   * Browsers cannot call ZATCA directly (no CORS), so signed invoices and onboarding requests
   * are relayed here. Nothing is signed or stored on this server: the private key never leaves
   * the device that is registered as the EGS unit. Only ZATCA's documented endpoints pass. */
  const ZATCA_HOSTS: Record<string, string> = {
    sandbox: "https://gw-fatoora.zatca.gov.sa/e-invoicing/developer-portal",
    simulation: "https://gw-fatoora.zatca.gov.sa/e-invoicing/simulation",
    production: "https://gw-fatoora.zatca.gov.sa/e-invoicing/core"
  };
  if (process.env.ZATCA_TEST_BASE) {
    // local test double only (never set on Render): every environment goes to it
    for (const k of Object.keys(ZATCA_HOSTS)) ZATCA_HOSTS[k] = `${process.env.ZATCA_TEST_BASE}/${k}`;
  }
  const ZATCA_PATHS = new Set(["compliance", "compliance/invoices", "production/csids", "invoices/reporting/single", "invoices/clearance/single"]);
  app.post(/^\/api\/zatca\/(sandbox|simulation|production)\/([a-z/]+)$/, rateLimit("zatca", 600, 10 * 60 * 1000), express.json({ limit: "5mb" }), async (req: Request, res: Response) => {
    const tenant = syncAuth(req, res);
    if (!tenant) return;
    const env = String((req.params as any)[0]);
    const path = String((req.params as any)[1]);
    if (!ZATCA_PATHS.has(path)) return void res.status(404).json({ success: false, error: "Unknown ZATCA endpoint" });
    const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json", "Accept-Version": "V2", "Accept-Language": "en" };
    const pick = (h: string) => { const v = req.headers[h.toLowerCase()]; return typeof v === "string" ? v : undefined; };
    const otp = pick("x-zatca-otp"); if (otp) headers.OTP = otp.replace(/\D/g, "").slice(0, 10);
    const auth = pick("x-zatca-auth"); if (auth) headers.Authorization = auth.startsWith("Basic ") ? auth : `Basic ${auth}`;
    const cs = pick("x-zatca-clearance"); if (cs === "0" || cs === "1") headers["Clearance-Status"] = cs;
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 45000);
    try {
      const r = await fetch(`${ZATCA_HOSTS[env]}/${path}`, { method: "POST", headers, body: JSON.stringify(req.body || {}), signal: ac.signal });
      const text = await r.text();
      let body: any = text;
      try { body = JSON.parse(text); } catch { /* ZATCA sometimes answers in plain text */ }
      res.status(200).json({ success: r.ok, status: r.status, body });
    } catch (err: any) {
      res.status(200).json({ success: false, status: 0, body: { error: err?.name === "AbortError" ? "ZATCA did not answer in time" : String(err?.message || err) } });
    } finally {
      clearTimeout(timer);
    }
  });

  app.get("/api/sync/pull", rateLimit("sync-pull", 30, 10 * 60 * 1000), (req: Request, res: Response) => {
    const tenant = syncAuth(req, res);
    if (!tenant) return;
    const rec = readJsonFile<any>(syncFile(tenant), null);
    if (!rec) return void res.json({ success: true, rev: 0, data: null });
    res.json({ success: true, rev: rec.rev, updatedAt: rec.updatedAt, deviceId: rec.deviceId, data: rec.data });
  });

  app.post("/api/sync/push", rateLimit("sync-push", 60, 10 * 60 * 1000), express.json({ limit: "60mb" }), (req: Request, res: Response) => {
    const tenant = syncAuth(req, res);
    if (!tenant) return;
    try {
      const { baseRev, deviceId, data, force } = req.body || {};
      if (!data || typeof data !== "object" || !Array.isArray(data.products)) {
        res.status(400).json({ error: "invalid snapshot" });
        return;
      }
      const file = syncFile(tenant);
      const cur = readJsonFile<any>(file, null);
      const curRev = cur?.rev || 0;
      const base = Number(baseRev || 0);
      // No copy here at all (new server, or the old one lost its disk): the device's copy is the only one, so take it.
      if (!force && cur && base !== curRev) {
        res.status(409).json({ error: "conflict", rev: curRev, updatedAt: cur?.updatedAt, deviceId: cur?.deviceId });
        return;
      }
      const rev = Math.max(curRev, cur ? 0 : base) + 1;
      if (cur) writeJsonAtomic(file.replace(/\.json$/, ".prev.json"), cur); // keep one previous version
      writeJsonAtomic(file, { rev, updatedAt: new Date().toISOString(), deviceId: String(deviceId || "").slice(0, 64), data });
      res.json({ success: true, rev });
    } catch (err) {
      console.error("Sync push error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /* ---------- Moving servers (master only): copy store accounts and licences from the old server ----------
   * export gives everything the server keeps about accounts; import adds the ones this server does not
   * have yet and never overwrites an account or licence that is already here. Store data itself is not
   * copied: every device pushes its own copy again by itself once it sees an empty server. */
  app.get("/api/admin/export-data", requireAdmin, (_req: Request, res: Response) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({ success: true, exportedAt: new Date().toISOString(), accounts: loadServerAccounts(), licenses: loadServerLicenses() });
  });
  app.post("/api/admin/import-data", requireAdmin, express.json({ limit: "25mb" }), (req: Request, res: Response) => {
    const { accounts, licenses } = req.body || {};
    if (!accounts || typeof accounts !== "object" || Array.isArray(accounts)) return void res.status(400).json({ error: "accounts missing" });
    const db = loadServerAccounts();
    const added: string[] = [], skipped: string[] = [];
    for (const [key, acc] of Object.entries<any>(accounts)) {
      if (!acc || typeof acc !== "object" || !/^[0-9A-Za-z_-]{3,64}$/.test(key)) continue;
      if (db[key]) { skipped.push(key); continue; }
      db[key] = acc; added.push(key);
    }
    saveServerAccounts(db);
    let licAdded = 0;
    if (Array.isArray(licenses)) {
      const cur = loadServerLicenses();
      const have = new Set(cur.map((l: any) => String(l?.code || l?.id || "")));
      for (const l of licenses) {
        const k = String(l?.code || l?.id || "");
        if (k && !have.has(k)) { cur.push(l); have.add(k); licAdded++; }
      }
      saveServerLicenses(cur);
    }
    console.log(`[MIGRATE] imported ${added.length} accounts (${skipped.length} already here), ${licAdded} licences`);
    res.json({ success: true, added, skipped, licensesAdded: licAdded });
  });

  // Middleware to parse JSON
  app.use(express.json({ limit: "1mb" }));

  // Basic hardening headers
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  // CORS (to support Capacitor / Windows desktop / Web origins).
  // Auth uses Authorization headers (no cookies). Set ALLOWED_ORIGINS=a,b,c to restrict origins.
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (allowedOrigins.length === 0) {
      res.setHeader("Access-Control-Allow-Origin", "*");
    } else if (origin && allowedOrigins.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
    }
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, x-tenant-id, x-admin-token");
    if (req.method === "OPTIONS") {
      res.sendStatus(200);
      return;
    }
    next();
  });

  // Initialize Gemini via GoogleGenAI SDK
  const geminiApiKey = process.env.GEMINI_API_KEY;
  let ai: GoogleGenAI | null = null;
  if (geminiApiKey && geminiApiKey !== "MY_GEMINI_API_KEY" && geminiApiKey.trim() !== "") {
    ai = new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
  }

  /* ---------- 1. AI help-center chatbot ---------- */
  app.post("/api/chat", rateLimit("chat", 30, 10 * 60 * 1000), async (req: Request, res: Response) => {
    const { message, history } = req.body || {};
    try {
      if (typeof message !== "string" || !message.trim()) {
        res.status(400).json({ error: "Message is required" });
        return;
      }
      if (message.length > 2000) {
        res.status(400).json({ error: "Message is too long" });
        return;
      }

      if (!ai) {
        res.json({ text: getSmartArabicFallbackAnswer(message) });
        return;
      }

      const systemInstruction =
        "أنت مساعد الدعم الفني الذكي ورقيب الأعمال ونقاط البيع الرسمي لنظام برق كاشير (Barq Cashier الذكي). " +
        "هدفك مساعدة الكاشير وأصحاب المتاجر في كيفية استخدام البرنامج لحل أي مشكلة تتعلق بالمبيعات، إضافة المنتجات، إدارة الموظفين، البصمة، تسجيل الحسابات، أو إدارة الديون. " +
        "أجب بلباقة ولطف باللغة العربية المناسبة والمفهومة، وحافظ على الحيوية والتشجيع المستمر. يمكنك الرجوع إلى مميزات البرنامج: الفواتير، التقارير المالية الذكية، الباركود بالكاميرا، تجميد المتاجر، الحسابات والرواتب، وفاتورة الضريبة.";

      // Keep the last few turns of the conversation (if the client sends them)
      const contents: any[] = [];
      if (Array.isArray(history)) {
        for (const h of history.slice(-10)) {
          const text = String(h?.text ?? h?.content ?? h?.message ?? "").slice(0, 2000);
          if (!text.trim()) continue;
          contents.push({ role: h?.role === "user" ? "user" : "model", parts: [{ text }] });
        }
      }
      contents.push({ role: "user", parts: [{ text: message }] });

      const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-3.5-flash",
        contents,
        config: {
          systemInstruction,
          temperature: 0.7
        }
      });

      res.json({ text: response.text });
    } catch (error: any) {
      console.warn("Gemini call failed, routing to local support engine:", error?.message || error);
      const localResponseText = getSmartArabicFallbackAnswer(typeof message === "string" ? message : "");
      res.json({
        text: localResponseText + "\n\n*(ملاحظة: تم تقديم هذه الإجابة الإرشادية فورياً من الدعم الفني المحلي المدمج)*"
      });
    }
  });

  /* ---------- 2. Support requests (stored for the admin; email is NOT sent from here) ---------- */
  app.post("/api/send-email", rateLimit("support", 5, 60 * 60 * 1000), (req: Request, res: Response) => {
    try {
      const { customerEmail, customerPhone, message, storeName } = req.body || {};
      if (typeof message !== "string" || !message.trim() || message.length > 4000) {
        res.status(400).json({ error: "Message is required (max 4000 characters)" });
        return;
      }

      const list = readJsonFile<any[]>(SUPPORT_DB_PATH, []);
      const entry = {
        id: crypto.randomUUID(),
        at: new Date().toISOString(),
        customerEmail: String(customerEmail || "").slice(0, 200),
        customerPhone: String(customerPhone || "").slice(0, 40),
        storeName: String(storeName || "").slice(0, 200),
        message: message.trim()
      };
      list.unshift(entry);
      writeJsonAtomic(SUPPORT_DB_PATH, list.slice(0, 500));

      console.log(`[SUPPORT] New request ${entry.id} from store "${entry.storeName}"`);
      res.json({
        success: true,
        message: "تم استلام طلب الدعم والمتطلبات وتسجيله لدى الإدارة، وسيتم التواصل معك قريباً.",
        details: {
          to: SUPPORT_EMAIL || "support-inbox",
          from: entry.customerEmail || "support@nexuspos.com",
          subject: `متطلبات الدعم الفني لمتجر Nexus: ${entry.storeName}`,
          body: entry.message
        }
      });
    } catch (error: any) {
      console.error("Error saving support request:", error);
      res.status(500).json({ error: "Failed to register request" });
    }
  });

  app.get("/api/admin/support-requests", requireAdmin, (req: Request, res: Response) => {
    try {
      res.json({ success: true, requests: readJsonFile<any[]>(SUPPORT_DB_PATH, []) });
    } catch (err: any) {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /* ---------- 3. SMS verification gateway (Taqnyat, Unifonic, Twilio) ---------- */
  app.post(
    "/api/send-sms",
    rateLimit("sms-ip", 10, 10 * 60 * 1000),
    rateLimit("sms-phone", 3, 10 * 60 * 1000, (req) => normalizePhone(req.body?.phone) || clientIp(req)),
    async (req: Request, res: Response) => {
      try {
        const { phone, code, isRegistration } = req.body || {};
        if (!phone || !code) {
          res.status(400).json({ error: "Phone number and Code are required" });
          return;
        }
        if (!/^\d{4,8}$/.test(String(code))) {
          res.status(400).json({ error: "Invalid code format" });
          return;
        }

        const formattedPhone = toInternationalPhone(String(phone));
        if (formattedPhone.length < 9 || formattedPhone.length > 15) {
          res.status(400).json({ error: "Invalid phone number" });
          return;
        }

        const taqnyatKey = process.env.TAQNYAT_API_KEY;
        const taqnyatSender = process.env.TAQNYAT_SENDER;
        const unifonicSid = process.env.UNIFONIC_APP_SID;
        const unifonicSender = process.env.UNIFONIC_SENDER;
        const twilioSid = process.env.TWILIO_ACCOUNT_SID;
        const twilioToken = process.env.TWILIO_AUTH_TOKEN;
        const twilioSender = process.env.TWILIO_SENDER_OR_NUMBER;

        const messageText = isRegistration
          ? `رمز التفعيل لمتجرك الجديد هو: ${code} \nشكراً لانضمامك إلى برق كاشير BARQ_CASHIER.`
          : `رمز الدخول السريع لنظام برق كاشير BARQ_CASHIER هو: ${code}`;

        let gatewayUsed = "simulated";
        let gatewayResponse: any = null;
        let gatewayOk = true;

        const parseBody = async (r: any) => {
          try {
            return await r.json();
          } catch {
            return null;
          }
        };

        if (taqnyatKey && taqnyatSender) {
          gatewayUsed = "taqnyat";
          const response = await fetch("https://api.taqnyat.sa/v1/messages", {
            method: "POST",
            headers: { Authorization: `Bearer ${taqnyatKey}`, "Content-Type": "application/json" },
            body: JSON.stringify({ recipients: [formattedPhone], sender: taqnyatSender, body: messageText })
          });
          gatewayOk = response.ok;
          gatewayResponse = await parseBody(response);
        } else if (unifonicSid && unifonicSender) {
          gatewayUsed = "unifonic";
          const response = await fetch("https://api.unifonic.com/rest/SMS/messages", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ AppSid: unifonicSid, SenderID: unifonicSender, Recipient: formattedPhone, Body: messageText })
          });
          gatewayOk = response.ok;
          gatewayResponse = await parseBody(response);
        } else if (twilioSid && twilioToken && twilioSender) {
          gatewayUsed = "twilio";
          const authHeader = "Basic " + Buffer.from(`${twilioSid}:${twilioToken}`).toString("base64");
          const twilioTo = formattedPhone.startsWith("+") ? formattedPhone : "+" + formattedPhone;
          const twilioBody = new URLSearchParams();
          twilioBody.append("To", twilioTo);
          twilioBody.append("From", twilioSender);
          twilioBody.append("Body", messageText);

          const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
            method: "POST",
            headers: { Authorization: authHeader, "Content-Type": "application/x-www-form-urlencoded" },
            body: twilioBody.toString()
          });
          gatewayOk = response.ok;
          gatewayResponse = await parseBody(response);
        }

        // The OTP itself is never logged
        console.log(`SMS OTP request processed. Gateway: ${gatewayUsed}, To: ${formattedPhone}, ok: ${gatewayOk}`);

        if (!gatewayOk) {
          res.status(502).json({ success: false, error: "فشل إرسال الرسالة من بوابة الـ SMS", gateway: gatewayUsed });
          return;
        }

        res.json({
          success: true,
          gateway: gatewayUsed,
          phone: formattedPhone,
          // The code is echoed back ONLY in development simulation (never in production)
          ...(gatewayUsed === "simulated" && !IS_PROD ? { code } : {}),
          message:
            gatewayUsed === "simulated"
              ? "تمت المحاكاة بنجاح لعدم وجود مفاتيح ربط بملف .env. لربطه حقيقياً يرجى إعداد مفاتيح Taqnyat أو Unifonic أو Twilio."
              : `تم إرسال كود التحقق بنجاح لعنوان الجوال ${formattedPhone} عبر بوابة ${gatewayUsed}!`
        });
      } catch (error: any) {
        console.error("SMS Dispatch API Error:", error?.message || error);
        res.status(500).json({ error: "Internal gateway delivery failed" });
      }
    }
  );

  /* ---------- 3.5 Authentication & multi-tenant sync ---------- */

  app.post("/api/auth/register", rateLimit("register", 10, 60 * 60 * 1000), (req: Request, res: Response) => {
    try {
      const { phone, email, code, storeName, storeType, deviceId } = req.body || {};
      const devId = typeof deviceId === "string" ? deviceId.slice(0, 100) : "";
      const cleanPhone = normalizePhone(phone);

      if (cleanPhone.length < 8 || cleanPhone.length > 15) {
        res.status(400).json({ error: "رقم الجوال المدخل غير صالح أو فارغ" });
        return;
      }
      if (typeof code !== "string" || code.trim().length < 4 || code.length > 100) {
        res.status(400).json({ error: "Missing required registration parameters" });
        return;
      }

      const db = loadServerAccounts();
      const masterTier = detectMasterTier(code);
      const key = findAccountKey(db, cleanPhone);

      if (key) {
        // Existing store: only its owner (password) or a valid license code may touch it
        const acc = db[key];
        const passwordOk = checkPassword(code, acc.codeHash);
        const licenseOk = masterTier === "lifetime" || masterTier === "yearly";

        if (!passwordOk && !licenseOk) {
          res.status(409).json({ error: "هذا الرقم مسجل مسبقاً. سجّل الدخول بكلمة المرور الخاصة بك." });
          return;
        }

        if (passwordOk) {
          if (storeName) acc.storeName = String(storeName).slice(0, 200);
          if (storeType) acc.storeType = String(storeType).slice(0, 200);
          if (email) acc.email = String(email).trim().toLowerCase().slice(0, 200);
        }
        if (masterTier === "lifetime") applyLifetime(acc);
        else if (masterTier === "yearly") applyYearly(acc);

        if (passwordOk && (isTrustedDevice(acc, devId) || !isRealEmail(acc.email) || !Array.isArray(acc.trustedDevices))) trustDevice(acc, devId);
        db[key] = acc;
        saveServerAccounts(db);
        console.log(`[DB] Updated merchant tenant ${key}.`);
        res.json({ success: true, account: publicAccount(acc, { token: sessionFor(acc) }), token: sessionFor(acc) });
        return;
      }

      const newAccount = createAccount(cleanPhone, {
        password: code,
        email,
        storeName: storeName ? String(storeName).slice(0, 200) : undefined,
        storeType: storeType ? String(storeType).slice(0, 200) : undefined
      });
      // ONLY the official Super Admin phone gets lifetime automatically; all other stores get a 15-day Free Trial
      if (cleanPhone === "01003444138") {
        applyLifetime(newAccount);
      }

      trustDevice(newAccount, devId);
      db[cleanPhone] = newAccount;
      saveServerAccounts(db);

      console.log(`[DB] Registered new merchant ${cleanPhone}. Status: ${computeSubscription(newAccount).status}`);
      const token = sessionFor(newAccount);
      res.json({ success: true, account: publicAccount(newAccount, { token }), token });
    } catch (err: any) {
      console.error("Register Router Error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post(
    "/api/auth/login",
    rateLimit("login-ip", 30, 15 * 60 * 1000),
    rateLimit("login-id", 8, 15 * 60 * 1000, (req) => `${clientIp(req)}:${String(req.body?.identifier || "").toLowerCase().slice(0, 80)}`),
    (req: Request, res: Response) => {
      try {
        const { identifier, password, deviceId } = req.body || {};
        const devId = typeof deviceId === "string" ? deviceId.slice(0, 100) : "";
        if (typeof identifier !== "string" || typeof password !== "string" || !identifier.trim() || !password) {
          res.status(400).json({ error: "identifier and password are required" });
          return;
        }

        const db = loadServerAccounts();
        const masterTier = detectMasterTier(password);
        const key = findAccountKey(db, identifier);

        if (key) {
          const acc = db[key];
          const passwordOk = checkPassword(password, acc.codeHash);
          const licenseOk = masterTier === "lifetime" || masterTier === "yearly";

          if (!passwordOk && !licenseOk) {
            res.status(401).json({ error: "كلمة المرور خاطئة" });
            return;
          }

          if (masterTier === "lifetime") {
            applyLifetime(acc);
            db[key] = acc;
            saveServerAccounts(db);
            console.log(`[LICENSE] Tenant ${key} activated LIFETIME via master code.`);
          } else if (masterTier === "yearly") {
            applyYearly(acc);
            db[key] = acc;
            saveServerAccounts(db);
            console.log(`[LICENSE] Tenant ${key} activated YEARLY via master code.`);
          }

          // New-device check (password was right, but is this a device we know?)
          if (passwordOk && !licenseOk && acc.role !== "admin") {
            if (!Array.isArray(acc.trustedDevices)) {
              // Legacy account from before this feature: trust the first device that logs in
              trustDevice(acc, devId); db[key] = acc; saveServerAccounts(db);
            } else if (!isTrustedDevice(acc, devId)) {
              if (!isRealEmail(acc.email) || !mailer) {
                // No way to send a code (no real email on file, or no mail service on this server yet):
                // the correct password is the check, like before this feature. Once RESEND_API_KEY / SMTP_*
                // is set, new devices of accounts with a real email get the emailed code again.
                if (!mailer && isRealEmail(acc.email)) console.warn(`[SECURITY] New device for ${key} trusted on password only: no mail service configured.`);
                trustDevice(acc, devId); db[key] = acc; saveServerAccounts(db);
              } else {
                const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
                const challengeId = crypto.randomBytes(18).toString("base64url");
                challenges.set(challengeId, { key, devHash: sha256(devId), codeHash: sha256(`${challengeId}:${code}`), exp: Date.now() + 10 * 60 * 1000, tries: 0, sentAt: Date.now() });
                mailer.sendMail({
                  from: process.env.SMTP_FROM || process.env.SMTP_USER,
                  to: acc.email,
                  subject: "رمز التحقق لجهاز جديد - برق كاشير",
                  text: `رمز التحقق: ${code}\nصالح 10 دقائق.\nإذا لم تحاول تسجيل الدخول فتجاهل هذه الرسالة وغيّر كلمة المرور.\n\nVerification code: ${code} (valid 10 minutes).`
                }).catch((e) => console.error("[MAIL] send failed:", e?.message));
                res.json({ success: false, needsVerification: true, challengeId, maskedEmail: maskEmail(acc.email) });
                return;
              }
            }
          }

          const token = sessionFor(acc);
          res.json({ success: true, account: publicAccount(acc, { token }), token });
          return;
        }

        // Unknown phone + a valid master/trial code => create the store once
        const cleanPhone = normalizePhone(identifier);
        if (masterTier && cleanPhone.length >= 8 && cleanPhone.length <= 15) {
          const acc = createAccount(cleanPhone, { password });
          if (masterTier === "lifetime") applyLifetime(acc);
          else if (masterTier === "yearly") applyYearly(acc);
          db[cleanPhone] = acc;
          saveServerAccounts(db);
          console.log(`[LICENSE] Auto-registered ${cleanPhone} with ${masterTier} code.`);
          const token = sessionFor(acc);
          res.json({ success: true, account: publicAccount(acc, { token }), token });
          return;
        }

        res.status(400).json({ error: "الحساب غير مسجل أو كلمة المرور غير صحيحة" });
      } catch (err: any) {
        console.error("Login Router Error:", err);
        res.status(500).json({ error: "Internal server error" });
      }
    }
  );

  app.post("/api/auth/verify-device", rateLimit("verify-device", 20, 15 * 60 * 1000), (req: Request, res: Response) => {
    const { challengeId, code, deviceId } = req.body || {};
    const c = typeof challengeId === "string" ? challenges.get(challengeId) : undefined;
    const devId = typeof deviceId === "string" ? deviceId.slice(0, 100) : "";
    if (!c || c.exp < Date.now() || c.devHash !== sha256(devId)) {
      res.status(400).json({ error: "انتهت صلاحية الرمز أو الطلب غير صالح. سجّل الدخول من جديد." });
      return;
    }
    if (++c.tries > 5) { challenges.delete(challengeId); res.status(429).json({ error: "محاولات كثيرة. سجّل الدخول من جديد لطلب رمز جديد." }); return; }
    challenges.set(challengeId, c);
    if (!safeEqual(sha256(`${challengeId}:${String(code || "").trim()}`), c.codeHash)) {
      res.status(401).json({ error: "الرمز غير صحيح" });
      return;
    }
    challenges.delete(challengeId);
    const db = loadServerAccounts();
    const acc = db[c.key];
    if (!acc) { res.status(404).json({ error: "الحساب غير موجود" }); return; }
    trustDevice(acc, devId); db[c.key] = acc; saveServerAccounts(db);
    const token = sessionFor(acc);
    res.json({ success: true, account: publicAccount(acc, { token }), token });
  });

  // cheap endpoint the login screen calls to wake the server (Render sleeps / restarts on deploy)
  // download links shown on the login screen's "تحميل التطبيق" window (set on Render → Environment)
  app.get("/api/app-links", (_req: Request, res: Response) => {
    const ok = (u?: string) => (u && /^https:\/\//i.test(u.trim()) ? u.trim() : "");
    res.json({ windows: ok(process.env.DOWNLOAD_WINDOWS_URL), android: ok(process.env.DOWNLOAD_ANDROID_URL), ios: ok(process.env.DOWNLOAD_IOS_URL) });
  });

  app.get("/api/ping", (_req: Request, res: Response) => { res.json({ ok: true, t: Date.now() }); });

  app.post("/api/auth/sync", rateLimit("sync", 120, 10 * 60 * 1000), (req: Request, res: Response) => {
    try {
      const { tenantId } = req.body || {};
      if (!tenantId) {
        res.status(400).json({ error: "tenantId is required" });
        return;
      }

      const db = loadServerAccounts();
      const key = findAccountKey(db, String(tenantId));
      if (!key) {
        res.status(400).json({ error: "Tenant not found" });
        return;
      }

      const acc = db[key];
      // Full data only for the owner (valid token) or an admin; everyone else gets the minimal subscription view
      const payload = verifyToken(getBearer(req));
      const isOwner = !!payload && (payload.role === "admin" || payload.sub === String(acc.tenantId || acc.phone));

      res.json({ success: true, account: isOwner ? publicAccount(acc) : minimalAccount(acc) });
    } catch (err: any) {
      console.error("Sync Router Error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /* ---------- Admin: accounts ---------- */

  const listAccountsHandler = (req: Request, res: Response) => {
    try {
      const db = loadServerAccounts();
      const out: Record<string, any> = {};
      for (const k of Object.keys(db)) out[k] = publicAccount(db[k]);
      res.json({ success: true, accounts: out });
    } catch (err: any) {
      console.error("Fetch All Accounts Error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  };
  app.get("/api/auth/all-accounts", requireAdmin, listAccountsHandler);
  app.post("/api/auth/all-accounts", requireAdmin, listAccountsHandler);

  const BLOCKED_ACCOUNT_FIELDS = new Set(["envCodeMark", "__proto__", "constructor", "prototype", "code", "codeHash", "role", "trustedDevices"]);

  app.post("/api/auth/update-accounts", requireAdmin, (req: Request, res: Response) => {
    try {
      const { accounts } = req.body || {};
      if (!accounts || typeof accounts !== "object" || Array.isArray(accounts)) {
        res.status(400).json({ error: "accounts object is required" });
        return;
      }

      const db = loadServerAccounts();
      for (const [phone, patch] of Object.entries<any>(accounts)) {
        const k = normalizePhone(phone);
        if (!/^\d{4,15}$/.test(k) || !patch || typeof patch !== "object") continue;

        const clean: Record<string, any> = {};
        for (const [field, value] of Object.entries(patch)) {
          if (BLOCKED_ACCOUNT_FIELDS.has(field)) continue;
          clean[field] = value;
        }

        const target = hasOwn(db, k) ? k : findAccountKey(db, k) || k;
        db[target] = { ...(db[target] || { phone: k, tenantId: k }), ...clean };
        if (typeof patch.code === "string" && patch.code.trim().length >= 4) {
          db[target].codeHash = hashSecret(patch.code.trim());
        }
      }

      saveServerAccounts(db);
      console.log("[ADMIN] Server accounts synchronized.");
      const out: Record<string, any> = {};
      for (const k of Object.keys(db)) out[k] = publicAccount(db[k]);
      res.json({ success: true, accounts: out });
    } catch (err: any) {
      console.error("Update Accounts Server Error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/auth/delete-account", requireAdmin, (req: Request, res: Response) => {
    try {
      const { phone } = req.body || {};
      if (!phone) {
        res.status(400).json({ error: "phone in request is required" });
        return;
      }

      const db = loadServerAccounts();
      const key = findAccountKey(db, phone);
      if (!key) {
        res.status(400).json({ error: "Merchant registry not found on server" });
        return;
      }
      if (db[key].role === "admin") {
        res.status(400).json({ error: "The admin account cannot be deleted" });
        return;
      }

      console.log(`[ADMIN] Removing merchant ${key}`);
      delete db[key];
      saveServerAccounts(db);
      res.json({ success: true, message: "Account deleted from server registry" });
    } catch (err: any) {
      console.error("Delete Account Server Error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /* ---------- 3.9 Admin: licenses ---------- */

  app.get("/api/admin/licenses", requireAdmin, (req: Request, res: Response) => {
    try {
      res.json({ success: true, licenses: loadServerLicenses() });
    } catch (err: any) {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/admin/licenses/create", requireAdmin, (req: Request, res: Response) => {
    try {
      const lic = req.body;
      if (!lic || typeof lic.code !== "string" || !lic.code.trim()) {
        res.status(400).json({ error: "License object with code is required" });
        return;
      }
      lic.code = lic.code.trim().toUpperCase();

      const list = loadServerLicenses();
      const idx = list.findIndex((x) => String(x.code).trim().toUpperCase() === lic.code);
      if (idx >= 0) list[idx] = { ...list[idx], ...lic };
      else list.unshift(lic);

      saveServerLicenses(list);
      console.log(`[LICENSE] Created license ${lic.code} (${lic.duration})`);
      res.json({ success: true, license: lic });
    } catch (err: any) {
      res.status(500).json({ error: "Internal server error" });
    }
  });


  const LICENSE_DURATIONS: Record<string, { days: number; ar: string; en: string; tag: string }> = {
    "1month": { days: 30, ar: "شهر واحد", en: "1 Month", tag: "1MO" },
    "3months": { days: 90, ar: "3 أشهر", en: "3 Months", tag: "3MO" },
    "6months": { days: 180, ar: "6 أشهر", en: "6 Months", tag: "6MO" },
    "1year": { days: 365, ar: "سنة واحدة", en: "1 Year", tag: "1YR" },
    "2years": { days: 730, ar: "سنتان", en: "2 Years", tag: "2YR" },
    "3years": { days: 1095, ar: "3 سنوات", en: "3 Years", tag: "3YR" },
    lifetime: { days: 0, ar: "مدى الحياة", en: "Lifetime", tag: "LIFE" }
  };

  // Generate N cryptographically random license codes (admin only)
  app.post("/api/admin/licenses/generate", requireAdmin, (req: Request, res: Response) => {
    try {
      const { duration, count, assignedPhone, note } = req.body || {};
      const d = LICENSE_DURATIONS[String(duration)];
      if (!d) {
        res.status(400).json({ error: "duration غير صالحة" });
        return;
      }
      const n = Math.min(Math.max(parseInt(count, 10) || 1, 1), 100);
      const list = loadServerLicenses();
      const taken = new Set(list.map((x) => String(x.code).toUpperCase()));
      const created: any[] = [];
      while (created.length < n) {
        const r = crypto.randomBytes(8).toString("hex").toUpperCase();
        const code = `BARQ-${d.tag}-${r.slice(0, 4)}-${r.slice(4, 8)}-${r.slice(8, 12)}`;
        if (taken.has(code)) continue;
        taken.add(code);
        created.push({
          code,
          duration: String(duration),
          durationLabelAr: d.ar,
          durationLabelEn: d.en,
          durationDays: d.days,
          createdAt: new Date().toISOString(),
          createdBy: "admin",
          assignedPhone: assignedPhone ? normalizePhone(String(assignedPhone)) : undefined,
          note: typeof note === "string" ? note.slice(0, 200) : undefined,
          status: "active"
        });
      }
      saveServerLicenses([...created, ...list]);
      console.log(`[LICENSE] Generated ${n} x ${duration}`);
      res.json({ success: true, licenses: created });
    } catch (err: any) {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/admin/licenses/revoke", requireAdmin, (req: Request, res: Response) => {
    const code = String(req.body?.code || "").trim().toUpperCase();
    const list = loadServerLicenses();
    const lic = list.find((x) => String(x.code).toUpperCase() === code);
    if (!lic) return void res.status(404).json({ error: "not found" });
    lic.status = "revoked";
    saveServerLicenses(list);
    res.json({ success: true });
  });

  app.post("/api/admin/licenses/delete", requireAdmin, (req: Request, res: Response) => {
    const code = String(req.body?.code || "").trim().toUpperCase();
    const list = loadServerLicenses().filter((x) => String(x.code).toUpperCase() !== code);
    saveServerLicenses(list);
    res.json({ success: true });
  });

  // Redeem a license code from a store (the code MUST exist and be unused)
  app.post("/api/admin/licenses/redeem", rateLimit("redeem", 10, 15 * 60 * 1000), (req: Request, res: Response) => {
    try {
      const { code, phone, storeName } = req.body || {};
      if (typeof code !== "string" || !code.trim()) {
        res.status(400).json({ error: "code is required" });
        return;
      }
      if (!phone) {
        res.status(400).json({ error: "phone is required" });
        return;
      }

      const cleanCode = code.trim().toUpperCase();
      const list = loadServerLicenses();
      let lic = list.find((x) => String(x.code).trim().toUpperCase() === cleanCode);

      if (!lic) {
        res.status(404).json({ error: "كود الترخيص غير صحيح" });
        return;
      }
      if (lic.status === "revoked") {
        res.status(410).json({ error: "تم إلغاء كود الترخيص هذا" });
        return;
      }
      if (lic.status === "redeemed") {
        res.status(409).json({ error: "تم استخدام كود الترخيص هذا مسبقاً" });
        return;
      }

      const db = loadServerAccounts();
      const key = findAccountKey(db, phone);
      if (!key) {
        res.status(404).json({ error: "المتجر غير مسجل" });
        return;
      }

      const cleanPhone = normalizePhone(phone);
      if (lic.assignedPhone && cleanPhone && phoneKey(lic.assignedPhone) !== phoneKey(cleanPhone)) {
        res.status(403).json({ error: `هذا الكود مخصص حصرياً للمتجر المسجل برقم: ${lic.assignedPhone}` });
        return;
      }

      applyPlanDuration(db[key], lic.duration || "yearly", lic.durationDays);

      lic.status = "redeemed";
      lic.redeemedAt = new Date().toISOString();
      lic.redeemedByPhone = String(phone);
      lic.redeemedByStoreName = storeName || db[key].storeName || `متجر ${phone}`;

      saveServerAccounts(db);
      saveServerLicenses(list);

      const isLifetime = lic.duration === "lifetime" || lic.durationDays === 0;
      const durationLabel = lic.durationLabelAr || (isLifetime ? "مدى الحياة للأبد ♾️" : `${lic.duration}`);

      console.log(`[LICENSE REDEEMED] Code ${cleanCode} redeemed by ${key} (${lic.duration}).`);
      res.json({
        success: true,
        isLifetime,
        tier: db[key].tier,
        expiresAt: db[key].subscriptionExpiresAt,
        message: `🎉 تم تفعيل باقة (${durationLabel}) بنجاح بموجب كود التفعيل المعتمد!`
      });
    } catch (err: any) {
      console.error("Redeem error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // One-click lifetime unlock from the master store
  app.post("/api/admin/stores/unlock-lifetime", requireAdmin, (req: Request, res: Response) => {
    try {
      const { phone, newCode } = req.body || {};
      const cleanPhone = normalizePhone(phone);
      if (cleanPhone.length < 4 || cleanPhone.length > 15) {
        res.status(400).json({ error: "phone is required" });
        return;
      }

      const db = loadServerAccounts();
      const key = findAccountKey(db, cleanPhone) || cleanPhone;

      if (!db[key]) {
        db[key] = createAccount(cleanPhone, {
          password: typeof newCode === "string" && newCode.trim().length >= 4 ? newCode : crypto.randomBytes(6).toString("hex")
        });
      } else if (typeof newCode === "string" && newCode.trim().length >= 4) {
        db[key].codeHash = hashSecret(newCode.trim());
      }

      applyLifetime(db[key]);
      db[key].suspended = false;

      saveServerAccounts(db);
      console.log(`[ADMIN] Store ${key} unlocked for LIFETIME.`);
      res.json({ success: true, account: publicAccount(db[key]) });
    } catch (err: any) {
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /* ---------- Stripe payments ---------- */

  // PaymentIntent: the amount is ALWAYS computed here from the plan, never trusted from the client
  app.post(
    ["/api/stripe/create-payment-intent", "/api/stripe/create-payment-intent/"],
    rateLimit("pay-intent", 20, 10 * 60 * 1000),
    async (req: Request, res: Response) => {
      try {
        const { amountSar, planId, tenantId } = req.body || {};
        if (!tenantId || !planId) {
          res.status(400).json({ error: "planId and tenantId are required" });
          return;
        }

        const plan = hasOwn(PLANS, String(planId)) ? PLANS[String(planId)] : null;
        if (!plan) {
          res.status(400).json({ error: "Plan not found" });
          return;
        }

        const db = loadServerAccounts();
        const exists = Object.keys(db).some((k) => db[k].tenantId === String(tenantId));
        if (!exists) {
          res.status(404).json({ error: "Tenant not found" });
          return;
        }

        const serverAmountSar = plan.priceSar;
        if (amountSar !== undefined && Math.abs(Number(amountSar) - serverAmountSar) > serverAmountSar * 0.01) {
          console.warn(`[PAYMENT] Client amount ${amountSar} SAR differs from server price ${serverAmountSar} SAR for plan ${planId}. Using the server price.`);
        }
        const amountInCents = Math.round(serverAmountSar * 100);

        const stripe = getStripeClient();
        if (!stripe && !SANDBOX_ENABLED) {
          res.status(503).json({ error: "Payment gateway is not configured" });
          return;
        }

        let clientSecret = `pi_mock_${crypto.randomBytes(5).toString("hex")}_secret_${crypto.randomBytes(8).toString("hex")}`;
        let intentId = `pi_mock_${crypto.randomBytes(5).toString("hex")}`;

        if (stripe) {
          const paymentIntent = await stripe.paymentIntents.create({
            amount: amountInCents,
            currency: "sar",
            metadata: { planId: String(planId), tenantId: String(tenantId), originalAmountSar: String(serverAmountSar) },
            payment_method_types: ["card"]
          });
          clientSecret = paymentIntent.client_secret || clientSecret;
          intentId = paymentIntent.id;
          console.log(`Generated Stripe PaymentIntent: ${intentId}`);
        } else {
          console.log("Using mock PaymentIntent (sandbox, no Stripe key).");
        }

        res.json({
          success: true,
          clientSecret,
          paymentIntentId: intentId,
          amountInCents,
          currency: "sar",
          gatewayMode: stripe ? "live" : "sandbox-emulated"
        });
      } catch (error: any) {
        console.error("PaymentIntent Creation Error:", error?.message || error);
        res.status(500).json({ error: "Failed to create PaymentIntent" });
      }
    }
  );

  // Hosted Stripe Checkout
  app.post("/api/stripe/create-checkout-session", rateLimit("pay-checkout", 20, 10 * 60 * 1000), async (req: Request, res: Response) => {
    try {
      const { planId, tenantId } = req.body || {};
      if (!planId || !tenantId) {
        res.status(400).json({ error: "planId and tenantId are required" });
        return;
      }

      const planConfig = hasOwn(PLANS, String(planId)) ? PLANS[String(planId)] : null;
      if (!planConfig) {
        res.status(400).json({ error: "Plan not found" });
        return;
      }

      const appUrl =
        process.env.APP_URL && process.env.APP_URL !== "MY_APP_URL"
          ? process.env.APP_URL
          : req.headers.origin || req.headers.referer || "http://localhost:3000";

      const stripe = getStripeClient();

      if (!stripe) {
        if (!SANDBOX_ENABLED) {
          res.status(503).json({ error: "Payment gateway is not configured" });
          return;
        }
        console.log("[SANDBOX] Generating local success redirect for sandbox activation");
        res.json({
          url: `${appUrl}/?stripe_success=true&session_id=mock_session_sandbox&tenant_id=${encodeURIComponent(String(tenantId))}&plan_id=${encodeURIComponent(String(planId))}&is_yearly=${planId === "yearly"}`
        });
        return;
      }

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        metadata: { tenantId: String(tenantId), planId: String(planId) },
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: `نظام نيكسوس كاشير - ${planConfig.name}`,
                description: `باقة الاشتراك (${planConfig.billingPeriod}) لمتجر ${tenantId}. تمنحك إمكانية الوصول الكامل لكل ميزات المنظومة المتوافقة مع متطلبات هيئة الزكاة والضريبة والجمارك (ZATCA).`
              },
              unit_amount: Math.round(planConfig.priceUsd * 100)
            },
            quantity: 1
          }
        ],
        mode: "payment",
        success_url: `${appUrl}/?stripe_success=true&session_id={CHECKOUT_SESSION_ID}&tenant_id=${encodeURIComponent(String(tenantId))}&plan_id=${encodeURIComponent(String(planId))}&is_yearly=${planId === "yearly"}`,
        cancel_url: `${appUrl}/?stripe_cancel=true`
      });

      res.json({ url: session.url });
    } catch (error: any) {
      console.error("Stripe Checkout Session Creation Failed:", error?.message || error);
      res.status(500).json({ error: "Failed to initialize checkout gateway" });
    }
  });

  // Verify checkout completion
  app.get("/api/stripe/verify-session", rateLimit("pay-verify", 60, 10 * 60 * 1000), async (req: Request, res: Response) => {
    try {
      const sessionId = req.query.session_id as string;
      const queryTenantId = req.query.tenant_id as string;
      const queryPlanId = (req.query.plan_id as string) || "monthly";

      if (!sessionId) {
        res.status(400).json({ error: "session_id query parameter is required" });
        return;
      }

      // Fake sessions are accepted ONLY in sandbox/dev mode
      if (sessionId === "mock_session_sandbox") {
        if (!SANDBOX_ENABLED) {
          res.status(403).json({ error: "Sandbox payments are disabled" });
          return;
        }
        const tenantId = queryTenantId || "nexus_shop";
        const acc = activateTenant(tenantId, queryPlanId);
        console.log(`[SANDBOX VERIFY] Tenant ${tenantId} ${acc ? "activated" : "not found"}.`);
        res.json({ success: true, status: "paid", message: "Payment successfully validated!" });
        return;
      }

      const stripe = getStripeClient();
      if (!stripe) {
        res.status(503).json({ error: "Payment gateway is not configured" });
        return;
      }

      const session = await stripe.checkout.sessions.retrieve(sessionId);

      if (session.payment_status === "paid") {
        // Tenant / plan are taken ONLY from the verified Stripe session (never from the URL)
        const tenantId = session.metadata?.tenantId || session.metadata?.tenant_id;
        const planId = session.metadata?.planId || session.metadata?.plan_id || "monthly";

        if (tenantId && markPaymentProcessed(session.id)) {
          const acc = activateTenant(tenantId, planId);
          console.log(`[VERIFY] Tenant ${tenantId} ${acc ? "promoted to active" : "not found"} (${planId}).`);
        }

        res.json({ success: true, status: "paid", message: "Payment successfully validated!" });
      } else {
        res.json({
          success: false,
          status: session.payment_status,
          message: "This payment checkout session hasn't been completed or paid yet."
        });
      }
    } catch (error: any) {
      console.error("Stripe Payment Verification Failed:", error?.message || error);
      res.status(500).json({ error: "Gateway retrieval rejected" });
    }
  });

  // Manual / sandbox activation.
  //  - Admin: always allowed.
  //  - With a real succeeded PaymentIntent id: verified against Stripe.
  //  - Without any of these: only in sandbox/dev mode.
  app.post(["/api/stripe/activate-local", "/api/stripe/activate-local/"], rateLimit("activate", 20, 10 * 60 * 1000), async (req: Request, res: Response) => {
    try {
      const { tenantId, planId, paymentIntentId } = req.body || {};
      if (!tenantId) {
        res.status(400).json({ error: "tenantId is required" });
        return;
      }

      let allowed = false;
      let plan = hasOwn(PLANS, String(planId)) ? String(planId) : "monthly";

      if (isAdminRequest(req)) {
        allowed = true;
      } else if (typeof paymentIntentId === "string" && paymentIntentId.startsWith("pi_") && !paymentIntentId.startsWith("pi_mock_")) {
        const stripe = getStripeClient();
        if (stripe) {
          const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
          if (pi.status === "succeeded" && pi.metadata?.tenantId === String(tenantId)) {
            plan = hasOwn(PLANS, String(pi.metadata?.planId)) ? String(pi.metadata.planId) : plan;
            if (!markPaymentProcessed(pi.id)) {
              const db = loadServerAccounts();
              const key = Object.keys(db).find((k) => db[k].tenantId === String(tenantId));
              res.json({ success: true, account: key ? publicAccount(db[key]) : null, duplicate: true });
              return;
            }
            allowed = true;
          }
        }
      } else if (SANDBOX_ENABLED) {
        allowed = true;
      }

      if (!allowed) {
        res.status(403).json({ error: "Activation not permitted" });
        return;
      }

      const acc = activateTenant(String(tenantId), plan);
      if (!acc) {
        res.status(400).json({ error: "Tenant not matching server files" });
        return;
      }
      console.log(`[ACTIVATION] Tenant ${tenantId} activated (${plan}).`);
      res.json({ success: true, account: publicAccount(acc) });
    } catch (err: any) {
      console.error("[ACTIVATION ERROR]", err?.message || err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  /* ---------- 5. Over-selling prevention / stock gate ---------- */
  app.post("/api/cart/add", (req: Request, res: Response) => {
    try {
      const { productName, stockQty, requestedQty, allowNegStock } = req.body || {};

      const stock = Number(stockQty || 0);
      const reqQty = Number(requestedQty || 1);

      if (!allowNegStock && stock <= 0) {
        res.status(400).json({
          allowed: false,
          messageAr: `⚠️ عذراً! لا يمكن إضافة المنتج '${productName}' إلى السلة بسبب نفاد كمية المخزون بالكامل (المخزون الحالي: 0).`,
          messageEn: `Sorry, product '${productName}' cannot be added with 0 stock.`
        });
        return;
      }

      if (!allowNegStock && reqQty > stock) {
        res.status(400).json({
          allowed: false,
          messageAr: `⚠️ التجاوز ممنوع! الكمية المطلوبة الكلية (${reqQty}) تفوق الكمية المتاحة حالياً بالمستودع (${stock}) لـ '${productName}'.`,
          messageEn: `Requested quantity exceeds available warehouse shelf stock for '${productName}'.`
        });
        return;
      }

      res.json({
        allowed: true,
        messageAr: "تم التحقق الأمني من توفر المخزون بنجاح",
        messageEn: "Stock clearance validation successful"
      });
    } catch (error: any) {
      console.error("Cart addition stock check endpoint error:", error);
      res.status(500).json({ error: "Failed to validate stock" });
    }
  });

  // Unknown /api routes must return JSON 404 (not the SPA page)
  app.use("/api", (req: Request, res: Response) => {
    res.status(404).json({ error: "Not found" });
  });

  // JSON body parse errors etc.
  app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    if (err && (err.type === "entity.parse.failed" || err.status === 400)) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }
    if (err && err.type === "entity.too.large") {
      res.status(413).json({ error: "Request body too large" });
      return;
    }
    console.error("Unhandled server error:", err);
    res.status(500).json({ error: "Internal server error" });
  });

  await opts.mountStatic?.(app);

  migrateLegacyAccounts();
  ensureSuperAdmin();

  if (MASTER_LIFETIME.size + MASTER_YEARLY.size + MASTER_TRIAL.size === 0) {
    console.warn("[SECURITY] No MASTER_CODES_* are set: license/trial master codes are disabled.");
  }
  if (IS_PROD && !getStripeClient()) {
    console.warn("[PAYMENTS] STRIPE_SECRET_KEY is missing: online payments are disabled in production.");
  }
  return app;
}

/* ---------- Node entry: Vite in development, the built pages in production ---------- */
async function mountNodeStatic(app: express.Express) {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import(/* @vite-ignore */ ["vi", "te"].join(""));
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    // APP_ROOT (set by the Electron main process) points at the packaged app's
    // real root, which is inside app.asar once the app ships with asar packaging
    // enabled - that is not the same as this process's OS working directory, so
    // it must be read from the env var rather than process.cwd().
    const distPath = path.join(process.env.APP_ROOT || process.cwd(), "dist");
    app.use(express.static(distPath));
    // Works on both Express 4 and 5 (no "*" route pattern)
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== "GET") return next();
      res.sendFile(path.join(distPath, "index.html"));
    });
  }
}

async function startServer() {
  const portArgIdx = process.argv.indexOf("--port");
  const portArg = portArgIdx !== -1 && portArgIdx + 1 < process.argv.length ? Number(process.argv[portArgIdx + 1]) : NaN;
  const PORT = (!isNaN(portArg) && portArg > 0) ? portArg : (Number(process.env.PORT) || 3000);
  const app = await buildApp({ mountStatic: mountNodeStatic });
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

if (!IS_WORKER && !(globalThis as any).__RAWAJ_NO_AUTOSTART__) {
  startServer().catch((err) => {
    console.error("FATAL: Failed to start server:", err);
    process.exit(1);
  });
}
