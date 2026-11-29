import React, { useState } from "react";
import { X, ShieldCheck, UserCog, Lock } from "lucide-react";
import type { Employee } from "../types";
import { PERMISSION_PAGES, ROLE_PRESETS, AccessRole, employeePages, hashPin } from "../utils/permissions";

interface Props {
  open: boolean;
  onClose: () => void;
  employees: Employee[];
  activeEmpId: number | null;
  ownerPinHash?: string;
  lang: string;
  onSwitch: (empId: number | null) => void;
  onSaveEmployees: (list: Employee[]) => void;
  onSetOwnerPin: (hash: string) => void;
}

export const AccessModal: React.FC<Props> = ({ open, onClose, employees, activeEmpId, ownerPinHash, lang, onSwitch, onSaveEmployees, onSetOwnerPin }) => {
  const ar = lang === "ar";
  const [mode, setMode] = useState<"switch" | "manage">("switch");
  const [target, setTarget] = useState<number | "owner" | null>(null);
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [newOwnerPin, setNewOwnerPin] = useState("");
  const isOwner = activeEmpId === null;

  if (!open) return null;
  const active = employees.filter((e) => e.active !== false);
  const inputCls = "w-full bg-bg-input border border-slate-300 px-3 py-2 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-teal-500";
  const btn = "px-4 py-2 rounded-xl text-xs font-black cursor-pointer";

  const confirmSwitch = async () => {
    setErr("");
    if (target === "owner") {
      if (ownerPinHash && (await hashPin(pin)) !== ownerPinHash) { setErr(ar ? "الرمز غير صحيح" : "Wrong PIN"); return; }
      onSwitch(null); close();
    } else if (typeof target === "number") {
      const emp = employees.find((e) => e.id === target);
      if (!emp || emp.pin !== pin) { setErr(ar ? "الرمز غير صحيح" : "Wrong PIN"); return; }
      onSwitch(emp.id); close();
    }
  };
  const close = () => { setTarget(null); setPin(""); setErr(""); setMode("switch"); onClose(); };

  const updateEmp = (id: number, patch: Partial<Employee>) => onSaveEmployees(employees.map((e) => (e.id === id ? { ...e, ...patch } : e)));

  return (
    <div className="fixed inset-0 z-[9995] flex items-center justify-center bg-slate-900/60 p-3" onClick={close}>
      <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[88vh] overflow-hidden flex flex-col shadow-2xl" dir={ar ? "rtl" : "ltr"} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-slate-200">
          <div className="flex items-center gap-2 font-black text-slate-800"><ShieldCheck className="text-teal-700" size={20} />{ar ? "المستخدمون والصلاحيات" : "Users & permissions"}</div>
          <button onClick={close} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"><X size={18} /></button>
        </div>
        <div className="flex gap-1.5 p-3 border-b border-slate-100">
          <button onClick={() => setMode("switch")} className={`${btn} ${mode === "switch" ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-700"}`}>{ar ? "تبديل المستخدم" : "Switch user"}</button>
          {isOwner && <button onClick={() => setMode("manage")} className={`${btn} ${mode === "manage" ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-700"}`}>{ar ? "إدارة الصلاحيات" : "Manage access"}</button>}
        </div>

        <div className="p-4 overflow-y-auto space-y-3 text-sm">
          {mode === "switch" && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button onClick={() => { setTarget("owner"); setPin(""); setErr(""); }} className={`p-3 rounded-2xl border text-start cursor-pointer ${target === "owner" ? "border-teal-600 bg-teal-50" : "border-slate-200 hover:bg-slate-50"}`}>
                  <div className="font-black text-slate-800">👑 {ar ? "المالك" : "Owner"}</div>
                  <div className="text-[11px] text-slate-500">{ar ? "كل الصلاحيات" : "Full access"}{isOwner ? (ar ? " · الحالي" : " · current") : ""}</div>
                </button>
                {active.map((e) => (
                  <button key={e.id} onClick={() => { setTarget(e.id); setPin(""); setErr(""); }} className={`p-3 rounded-2xl border text-start cursor-pointer ${target === e.id ? "border-teal-600 bg-teal-50" : "border-slate-200 hover:bg-slate-50"}`}>
                    <div className="font-black text-slate-800">{e.name}</div>
                    <div className="text-[11px] text-slate-500">{e.accessRole ? (ar ? ROLE_PRESETS[e.accessRole].ar : ROLE_PRESETS[e.accessRole].en) : (ar ? "بدون دور (وصول كامل)" : "No role (full access)")}{activeEmpId === e.id ? (ar ? " · الحالي" : " · current") : ""}</div>
                  </button>
                ))}
              </div>
              {target !== null && (
                <div className="space-y-2 max-w-xs">
                  {(target !== "owner" || ownerPinHash) ? (
                    <input type="password" inputMode="numeric" autoFocus className={inputCls} placeholder={ar ? "الرمز السري (PIN)" : "PIN"} value={pin} onChange={(e) => setPin(e.target.value)} onKeyDown={(e) => e.key === "Enter" && confirmSwitch()} />
                  ) : <p className="text-[11px] text-slate-500">{ar ? "لم يُحدَّد رمز للمالك بعد — حدّده من «إدارة الصلاحيات» لتأمين الرجوع." : "No owner PIN set yet — set one under Manage access."}</p>}
                  {err && <p className="text-xs font-bold text-red-700">{err}</p>}
                  <button onClick={confirmSwitch} className={`${btn} bg-teal-600 text-white`}>{ar ? "دخول" : "Switch"}</button>
                </div>
              )}
            </>
          )}

          {mode === "manage" && isOwner && (
            <>
              <div className="p-3 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex items-center gap-2 font-black text-slate-800 text-xs"><Lock size={14} />{ar ? "رمز المالك (للرجوع بعد تسليم الجهاز لموظف)" : "Owner PIN"} {ownerPinHash ? <span className="text-teal-700">✓</span> : <span className="text-red-700">{ar ? "غير محدد" : "not set"}</span>}</div>
                <div className="flex gap-2">
                  <input type="password" inputMode="numeric" className={inputCls} placeholder={ar ? "رمز جديد (4 أرقام فأكثر)" : "New PIN (4+ digits)"} value={newOwnerPin} onChange={(e) => setNewOwnerPin(e.target.value)} />
                  <button className={`${btn} bg-teal-600 text-white shrink-0`} disabled={newOwnerPin.length < 4} onClick={async () => { onSetOwnerPin(await hashPin(newOwnerPin)); setNewOwnerPin(""); }}>{ar ? "حفظ" : "Save"}</button>
                </div>
              </div>

              {employees.length === 0 && <p className="text-xs text-slate-500">{ar ? "أضف موظفين من قسم الموظفين أولاً." : "Add employees first."}</p>}
              {employees.map((e) => {
                const pages = employeePages(e);
                return (
                  <div key={e.id} className="p-3 rounded-2xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-black text-slate-800 flex items-center gap-1.5"><UserCog size={15} />{e.name}</div>
                      <select className="bg-bg-input border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-bold" value={e.accessRole || ""} onChange={(ev) => {
                        const r = ev.target.value as AccessRole | "";
                        updateEmp(e.id, { accessRole: r || undefined, perms: r === "custom" ? (e.perms && e.perms.length ? e.perms : ROLE_PRESETS.cashier.pages) : undefined });
                      }}>
                        <option value="">{ar ? "بدون دور (وصول كامل)" : "No role (full)"}</option>
                        {(Object.keys(ROLE_PRESETS) as AccessRole[]).filter((r) => r !== "owner").map((r) => <option key={r} value={r}>{ar ? ROLE_PRESETS[r].ar : ROLE_PRESETS[r].en}</option>)}
                      </select>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {PERMISSION_PAGES.map((pg) => {
                        const on = pages === null || pages.includes(pg.key);
                        const editable = e.accessRole === "custom";
                        return (
                          <button key={pg.key} type="button" disabled={!editable}
                            onClick={() => updateEmp(e.id, { perms: on ? (e.perms || []).filter((k) => k !== pg.key) : [...(e.perms || []), pg.key] })}
                            className={`px-2 py-1 rounded-lg text-[11px] font-bold border ${on ? "bg-teal-50 border-teal-200 text-teal-800" : "bg-white border-slate-200 text-slate-400"} ${editable ? "cursor-pointer" : "cursor-default"}`}>
                            {ar ? pg.ar : pg.en}
                          </button>
                        );
                      })}
                    </div>
                    {!e.pin && <p className="text-[11px] text-red-700 font-bold">{ar ? "هذا الموظف بلا PIN — لا يمكنه الدخول. أضفه من قسم الموظفين." : "No PIN set for this employee."}</p>}
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
