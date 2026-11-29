import React, { useState } from "react";
import { Users, UserPlus, ShieldCheck, KeyRound, ChevronDown, ChevronUp, AlertTriangle } from "lucide-react";
import type { Employee } from "../types";
import { PERMISSION_PAGES, ROLE_PRESETS, AccessRole, employeePages } from "../utils/permissions";
import { activityOf } from "../utils/activities";

interface Props {
  employees: Employee[];
  onSave: (list: Employee[]) => void;
  onAddMember: () => void;
  onOpenUsers: () => void;
  ownerPinSet: boolean;
  storeType: string;
  ar: boolean;
}

const ROLE_HINT: Record<AccessRole, string> = {
  owner: "كل الصلاحيات بما فيها الإعدادات والاشتراك",
  manager: "إدارة كاملة للنشاط والفريق عدا الإعدادات والاشتراك",
  cashier: "البيع والفواتير والعملاء والوردية فقط",
  accountant: "الحسابات والتقارير والمصروفات والديون",
  stock: "المخزون والجرد والموردون",
  lawyer: "القضايا والجلسات والعملاء وكشف الحساب",
  secretary: "متابعة القضايا والجلسات والعملاء بدون مالية",
  engineer: "المشاريع ومتابعتها والفواتير والعملاء",
  siteSupervisor: "المشاريع والمتابعة والمخزون والموردون فقط",
  doctor: "المرضى والمواعيد والفواتير فقط",
  clinicReception: "استقبال المرضى وحجز المواعيد والفواتير",
  custom: "اختر الصفحات يدويًا"
};

const ROLES_BY_ACTIVITY: Record<string, AccessRole[]> = {
  legal: ["manager", "lawyer", "secretary", "accountant", "custom"],
  accounting: ["manager", "accountant", "secretary", "custom"],
  factory: ["manager", "stock", "accountant", "cashier", "custom"],
  food: ["manager", "cashier", "stock", "accountant", "custom"],
  retail: ["manager", "cashier", "stock", "accountant", "custom"],
  construction: ["manager", "engineer", "siteSupervisor", "accountant", "custom"],
  engineering: ["manager", "engineer", "secretary", "accountant", "custom"],
  medical: ["manager", "doctor", "clinicReception", "accountant", "custom"],
  other: ["manager", "cashier", "stock", "accountant", "lawyer", "secretary", "custom"]
};

export const TeamPanel: React.FC<Props> = ({ employees, onSave, onAddMember, onOpenUsers, ownerPinSet, storeType, ar }) => {
  const [open, setOpen] = useState<number | null>(null);
  const act = activityOf(storeType).key;
  const roles = ROLES_BY_ACTIVITY[act] || ROLES_BY_ACTIVITY.other;
  const update = (id: number, patch: Partial<Employee>) => onSave(employees.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  const activeCount = employees.filter((e) => e.active !== false).length;
  const noPin = employees.filter((e) => !e.pin).length;
  const noRole = employees.filter((e) => !e.accessRole).length;
  const pageName = (k: string) => { const p = PERMISSION_PAGES.find((x) => x.key === k); return p ? (ar ? p.ar : p.en) : k; };
  const card = "bg-white border border-slate-200 rounded-2xl";

  return (
    <div className="space-y-4" dir={ar ? "rtl" : "ltr"}>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { l: ar ? "أعضاء الفريق" : "Members", v: employees.length, c: "text-slate-800" },
          { l: ar ? "نشطون" : "Active", v: activeCount, c: "text-teal-700" },
          { l: ar ? "بدون رمز دخول" : "No PIN", v: noPin, c: noPin ? "text-rose-600" : "text-slate-800" },
          { l: ar ? "بدون دور" : "No role", v: noRole, c: noRole ? "text-amber-600" : "text-slate-800" }
        ].map((x, i) => (
          <div key={i} className={`${card} px-4 py-3`}>
            <div className="text-[11px] font-bold text-slate-500">{x.l}</div>
            <div className={`text-2xl font-black ${x.c}`}>{x.v}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onAddMember} className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-black px-4 py-2.5 rounded-xl text-xs cursor-pointer active:scale-95 transition-all"><UserPlus size={15} />{ar ? "إضافة عضو للفريق" : "Add member"}</button>
        <button type="button" onClick={onOpenUsers} className="flex items-center gap-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-black px-4 py-2.5 rounded-xl text-xs cursor-pointer active:scale-95 transition-all"><KeyRound size={15} />{ar ? "تبديل المستخدم / رمز المالك" : "Switch user / owner PIN"}</button>
      </div>

      {!ownerPinSet && employees.length > 0 && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-3.5 text-xs font-bold">
          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
          <span>{ar ? "لم تضع رمزًا للمالك بعد. اضبطه من «تبديل المستخدم» حتى لا يستطيع الموظف العودة لصلاحيات المالك." : "Set an owner PIN so staff cannot return to owner access."}</span>
        </div>
      )}

      <div className={`${card} p-4`}>
        <h4 className="text-sm font-black text-slate-800 flex items-center gap-2"><ShieldCheck size={16} className="text-teal-700" />{ar ? "الأدوار المتاحة لنشاطك" : "Roles for your business"}</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
          {roles.map((r) => (
            <div key={r} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
              <div className="font-black text-xs text-slate-800">{ar ? ROLE_PRESETS[r].ar : ROLE_PRESETS[r].en}</div>
              <div className="text-[11px] text-slate-500 font-bold mt-0.5">{ROLE_HINT[r]}</div>
            </div>
          ))}
        </div>
      </div>

      <div className={`${card} divide-y divide-slate-100`}>
        <div className="p-4 flex items-center gap-2 font-black text-sm text-slate-800"><Users size={16} className="text-teal-700" />{ar ? "الفريق والصلاحيات" : "Team & permissions"}</div>
        {employees.length === 0 && <div className="p-6 text-center text-xs text-slate-500 font-bold">{ar ? "لا يوجد أعضاء بعد. أضف مديرًا أو محاميًا أو موظفًا وحدد دوره." : "No members yet."}</div>}
        {employees.map((e) => {
          const pages = employeePages(e);
          const isOpen = open === e.id;
          const editable = e.accessRole === "custom";
          return (
            <div key={e.id} className="p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-teal-50 text-teal-700 font-black flex items-center justify-center shrink-0">{(e.name || "?").trim().charAt(0)}</div>
                <div className="min-w-0 flex-1">
                  <div className="font-black text-sm text-slate-800 truncate">{e.name}</div>
                  <div className="text-[11px] text-slate-500 font-bold">{e.role || (ar ? "بدون مسمى وظيفي" : "No title")}{e.phone ? ` · ${e.phone}` : ""}</div>
                </div>
                <select value={e.accessRole || ""} onChange={(ev) => {
                  const r = ev.target.value as AccessRole | "";
                  update(e.id, { accessRole: r || undefined, perms: r === "custom" ? (e.perms && e.perms.length ? e.perms : ROLE_PRESETS.cashier.pages) : undefined });
                }} className="bg-white border border-slate-300 rounded-xl ps-3 pe-8 py-2 text-xs font-black text-slate-800 min-w-[9rem]">
                  <option value="">{ar ? "بدون دور (وصول كامل)" : "No role (full)"}</option>
                  {(Object.keys(ROLE_PRESETS) as AccessRole[]).filter((r) => r !== "owner").map((r) => <option key={r} value={r}>{ar ? ROLE_PRESETS[r].ar : ROLE_PRESETS[r].en}</option>)}
                </select>
                <label className="flex items-center gap-1.5 text-xs font-black text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={e.active !== false} onChange={(ev) => update(e.id, { active: ev.target.checked })} />
                  {ar ? "نشط" : "Active"}
                </label>
                <button type="button" onClick={() => setOpen(isOpen ? null : e.id)} className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer text-slate-600" title={ar ? "عرض الصلاحيات" : "Permissions"}>{isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}</button>
              </div>
              {!e.pin && <p className="text-[11px] text-rose-700 font-bold">{ar ? "بلا رمز دخول (PIN) — لا يستطيع الدخول. عدّله من قسم الموظفين." : "No PIN set."}</p>}
              {isOpen && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {PERMISSION_PAGES.map((pg) => {
                    const on = pages === null || pages.includes(pg.key);
                    return (
                      <button key={pg.key} type="button" disabled={!editable}
                        onClick={() => update(e.id, { perms: on ? (e.perms || []).filter((k) => k !== pg.key) : [...(e.perms || []), pg.key] })}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${on ? "bg-teal-50 border-teal-200 text-teal-800" : "bg-white border-slate-200 text-slate-400"} ${editable ? "cursor-pointer" : "cursor-default"}`}>
                        {pageName(pg.key)}
                      </button>
                    );
                  })}
                  {!editable && <p className="w-full text-[11px] text-slate-500 font-bold mt-1">{ar ? "لتعديل الصفحات يدويًا اختر الدور «مخصص»." : "Choose “Custom” to edit pages."}</p>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
