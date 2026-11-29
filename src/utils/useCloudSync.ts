import { useCallback, useEffect, useRef, useState } from "react";
import { robustFetch, getAuthToken } from "./api";
import { safeStorage } from "./storage";
import type { StoreBackupData } from "../types";

export type SyncState = "off" | "idle" | "syncing" | "ok" | "conflict" | "error";

const deviceId = (): string => {
  let id = safeStorage.getItem("nx_device_id");
  if (!id) { id = `dev-${Math.random().toString(36).slice(2, 10)}`; safeStorage.setItem("nx_device_id", id); }
  return id;
};

export interface CloudSync {
  state: SyncState;
  message: string;
  localRev: number;
  remoteRev: number;
  lastSync: string | null;
  auto: boolean;
  hasSession: boolean;
  setAuto: (v: boolean) => void;
  pushNow: (force?: boolean) => Promise<void>;
  pullNow: () => Promise<void>;
  check: () => Promise<void>;
}

export function useCloudSync(tenant: string | null, build: () => StoreBackupData, apply: (d: StoreBackupData) => void, dataVersion: unknown[]): CloudSync {
  const kRev = `nx_sync_rev_${tenant}`;
  const kAuto = `nx_sync_auto_${tenant}`;
  const kLast = `nx_sync_last_${tenant}`;
  const [state, setState] = useState<SyncState>("idle");
  const [message, setMessage] = useState("");
  const [localRev, setLocalRev] = useState(0);
  const [remoteRev, setRemoteRev] = useState(0);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [auto, setAutoState] = useState(false);
  const buildRef = useRef(build); buildRef.current = build;
  const applyRef = useRef(apply); applyRef.current = apply;
  const suppressUntil = useRef(0);
  const busy = useRef(false);

  useEffect(() => {
    if (!tenant) return;
    setLocalRev(parseInt(safeStorage.getItem(kRev) || "0", 10) || 0);
    setAutoState(safeStorage.getItem(kAuto) === "1");
    setLastSync(safeStorage.getItem(kLast));
    setState("idle"); setMessage("");
  }, [tenant]);

  const hasSession = !!getAuthToken();

  const check = useCallback(async () => {
    if (!tenant || !getAuthToken()) return;
    try {
      const r = await robustFetch("/api/sync/status");
      if (!r.ok) return;
      const d = await r.json();
      setRemoteRev(d.rev || 0);
    } catch { /* offline: ignore */ }
  }, [tenant]);

  const pushNow = useCallback(async (force = false) => {
    if (!tenant || busy.current) return;
    if (!getAuthToken()) { setState("error"); setMessage("سجّل الدخول من الإنترنت أولاً لتفعيل المزامنة"); return; }
    busy.current = true; setState("syncing"); setMessage("");
    try {
      const baseRev = parseInt(safeStorage.getItem(kRev) || "0", 10) || 0;
      const r = await robustFetch("/api/sync/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ baseRev, force, deviceId: deviceId(), data: buildRef.current() })
      });
      const d = await r.json().catch(() => ({}));
      if (r.status === 409) { setRemoteRev(d.rev || 0); setState("conflict"); setMessage("توجد نسخة أحدث على السحابة من جهاز آخر"); return; }
      if (!r.ok || !d.success) { setState("error"); setMessage(d.error === "Unauthorized" ? "انتهت الجلسة، أعد تسجيل الدخول" : (d.error || "تعذر الرفع")); return; }
      safeStorage.setItem(kRev, String(d.rev)); setLocalRev(d.rev); setRemoteRev(d.rev);
      const now = new Date().toISOString(); safeStorage.setItem(kLast, now); setLastSync(now);
      setState("ok"); setMessage("");
    } catch (e: any) {
      setState("error"); setMessage(e?.message || "تعذر الاتصال بالسيرفر");
    } finally { busy.current = false; }
  }, [tenant]);

  const pullNow = useCallback(async () => {
    if (!tenant || busy.current) return;
    if (!getAuthToken()) { setState("error"); setMessage("سجّل الدخول من الإنترنت أولاً"); return; }
    busy.current = true; setState("syncing"); setMessage("");
    try {
      const r = await robustFetch("/api/sync/pull");
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.success) { setState("error"); setMessage(d.error || "تعذر السحب"); return; }
      if (!d.data) { setState("idle"); setMessage("لا توجد نسخة على السحابة بعد"); return; }
      suppressUntil.current = Date.now() + 8000;
      applyRef.current(d.data as StoreBackupData);
      safeStorage.setItem(kRev, String(d.rev)); setLocalRev(d.rev); setRemoteRev(d.rev);
      const now = new Date().toISOString(); safeStorage.setItem(kLast, now); setLastSync(now);
      setState("ok");
    } catch (e: any) {
      setState("error"); setMessage(e?.message || "تعذر الاتصال بالسيرفر");
    } finally { busy.current = false; }
  }, [tenant]);

  const setAuto = (v: boolean) => { setAutoState(v); safeStorage.setItem(kAuto, v ? "1" : "0"); };

  // Auto push 30 s after the last change
  useEffect(() => {
    if (!tenant || !auto || state === "conflict" || !getAuthToken()) return;
    if (Date.now() < suppressUntil.current) return;
    const t = setTimeout(() => { void pushNow(false); }, 30000);
    return () => clearTimeout(t);
  }, [...dataVersion, auto, tenant]);

  // Watch for newer data from other devices
  useEffect(() => {
    if (!tenant) return;
    void check();
    const iv = setInterval(() => { void check(); }, 90000);
    const onFocus = () => { void check(); };
    window.addEventListener("focus", onFocus);
    return () => { clearInterval(iv); window.removeEventListener("focus", onFocus); };
  }, [tenant, check]);

  return { state, message, localRev, remoteRev, lastSync, auto, hasSession, setAuto, pushNow, pullNow, check };
}
