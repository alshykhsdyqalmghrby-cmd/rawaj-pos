import React, { useMemo, useState } from "react";
import { Plus, Trash2, CalendarClock, Check, X, Search, Printer, Download, FileDown, Star, HardHat, ChevronDown, ChevronUp, AlertTriangle, Pencil } from "lucide-react";
import { brandFooterHtml } from "../utils/brand";
import { printHtmlDocument, renderDocTable, docStylesFor, getDocTemplate } from "../utils/printEngine";
import { downloadHtmlAsPdf } from "../utils/pdfExport";
import { useDocTemplate } from "../utils/docTemplateHook";
import type { BizData, Project, ProjectStatus, Milestone, ProjectPayment } from "../utils/bizTypes";

export interface TeamPerson { id: number; name: string }
interface Props {
  page: "projects" | "milestones"; data: BizData; onChange: (d: BizData) => void; currency: string; lang: string;
  onNavigate: (p: string) => void; team: TeamPerson[]; myId: number | null; clients: { name: string; phone?: string }[]; officeName: string; isEngineering: boolean; logoUrl?: string;
  onInvoicePayment?: (p: Project, payment: ProjectPayment, n: number) => void; // issue/print the tax invoice of a received payment
}
const fmt = (n: number) => (Number.isFinite(n) ? n : 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
const STATUS: Record<ProjectStatus, { ar: string; cls: string }> = {
  planned: { ar: "مخطّط", cls: "bg-sky-50 text-sky-700 border-sky-200" },
  active: { ar: "جارٍ", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  completed: { ar: "مكتمل", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  cancelled: { ar: "ملغي", cls: "bg-rose-50 text-rose-700 border-rose-200" }
};
const TYPES_C = ["بناء سكني", "فلل", "تشطيبات", "ترميم", "بنية تحتية", "مقاولات عامة", "أخرى"];
const TYPES_E = ["تصميم معماري", "تصميم إنشائي", "استشارات", "إشراف هندسي", "دراسة جدوى", "أخرى"];
const STAGES = ["تصميم", "ترخيص", "تنفيذ", "تشطيب", "تسليم", "متابعة ما بعد التسليم"];
const inp = "w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-teal-500";
const lbl = "block text-[11px] font-black text-slate-500 mb-1";
const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const today = () => iso(new Date());
const addDays = (n: number) => iso(new Date(Date.now() + n * 864e5));
const dueOf = (p: Project) => p.budget + (p.costs || []).reduce((a, x) => a + x.amount, 0) - p.paid;
const emptyForm = () => ({ no: "", title: "", client: "", clientPhone: "", location: "", type: "", stage: STAGES[0], priority: "normal" as "normal" | "high", managerId: "", budget: "", opened: today(), notes: "" });

export const ProjectsView: React.FC<Props> = ({ page, data, onChange, currency, lang, onNavigate, team, myId, clients, officeName, isEngineering, logoUrl, onInvoicePayment }) => {
  const ar = lang === "ar";
  const TYPES = isEngineering ? TYPES_E : TYPES_C;
  const managerLabel = isEngineering ? (ar ? "المهندس المسؤول" : "Engineer") : (ar ? "مشرف المشروع" : "Supervisor");
  const budgetLabel = isEngineering ? (ar ? "الأتعاب المتفق عليها" : "Fee") : (ar ? "قيمة العقد" : "Contract value");
  const [q, setQ] = useState("");
  const [st, setSt] = useState<"all" | "active" | ProjectStatus>("active");
  const [mg, setMg] = useState<string>("all");
  const [form, setForm] = useState<null | { id?: number; v: ReturnType<typeof emptyForm> }>(null);
  const [err, setErr] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);
  const [tab, setTab] = useState<"money" | "milestones" | "notes">("money");
  const [pay, setPay] = useState({ amount: "", note: "" });
  const [cost, setCost] = useState({ desc: "", amount: "" });
  const [note, setNote] = useState("");
  const [mf, setMf] = useState<{ projectId: string; date: string; time: string; title: string; note: string } | null>(null);
  const [doneFor, setDoneFor] = useState<number | null>(null);
  const [out, setOut] = useState({ note: "", next: "", time: "", title: "" });
  const [confirmDel, setConfirmDel] = useState<number | null>(null);

  const managerName = (id?: number) => team.find((l) => l.id === id)?.name;
  const projById = (id: number) => data.projects.find((x) => x.id === id);
  const projName = (id: number) => { const p = projById(id); return p ? `${p.no ? p.no + " — " : ""}${p.title}` : "—"; };
  const milestones = useMemo(() => [...data.milestones].sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || ""))), [data.milestones]);
  const t0 = today(), t1 = addDays(1), t7 = addDays(7);
  const mgOf = (m: Milestone) => projById(m.projectId)?.managerId;

  const projects = useMemo(() => data.projects.filter((p) => {
    if (st === "active" ? !(p.status === "planned" || p.status === "active") : st !== "all" && p.status !== st) return false;
    if (mg === "mine" ? p.managerId !== myId : mg !== "all" && String(p.managerId ?? "") !== mg) return false;
    return !q || (p.title + p.client + p.no + (p.location || "")).includes(q);
  }).sort((a, b) => Number(b.priority === "high") - Number(a.priority === "high") || b.id - a.id), [data.projects, q, st, mg, myId]);

  const activeProjects = data.projects.filter((p) => p.status === "planned" || p.status === "active");
  const week = milestones.filter((m) => !m.done && m.date >= t0 && m.date <= t7);
  const overdue = milestones.filter((m) => !m.done && m.date < t0);
  const totalDue = data.projects.reduce((a, p) => a + Math.max(0, dueOf(p)), 0);

  const patch = (id: number, p: Partial<Project>) => onChange({ ...data, projects: data.projects.map((x) => (x.id === id ? { ...x, ...p } : x)) });
  const save = () => {
    if (!form) return; const v = form.v;
    if (!v.title.trim() || !v.client.trim()) { setErr(ar ? "اكتب اسم المشروع والعميل" : "Title and client required"); return; }
    const mid = v.managerId ? parseInt(v.managerId) : undefined;
    const base = { no: v.no.trim(), title: v.title.trim(), client: v.client.trim(), clientPhone: v.clientPhone.trim(), location: v.location.trim(), type: v.type || TYPES[0], stage: v.stage, priority: v.priority, managerId: mid, managerName: managerName(mid), budget: parseFloat(v.budget) || 0, opened: v.opened, notes: v.notes.trim() };
    if (form.id) patch(form.id, base);
    else onChange({ ...data, projects: [{ id: Date.now(), status: "planned", paid: 0, payments: [], costs: [], timeline: [], ...base }, ...data.projects] });
    setForm(null); setErr("");
  };
  const edit = (p: Project) => setForm({ id: p.id, v: { no: p.no, title: p.title, client: p.client, clientPhone: p.clientPhone || "", location: p.location || "", type: p.type, stage: p.stage || STAGES[0], priority: p.priority || "normal", managerId: p.managerId ? String(p.managerId) : "", budget: String(p.budget || ""), opened: p.opened, notes: p.notes || "" } });
  const del = (id: number) => { if (openId === id) setOpenId(null); onChange({ ...data, projects: data.projects.filter((p) => p.id !== id), milestones: data.milestones.filter((m) => m.projectId !== id) }); };

  const addPayment = (p: Project) => { const v = parseFloat(pay.amount); if (!(v > 0)) return; patch(p.id, { paid: p.paid + v, payments: [...(p.payments || []), { id: Date.now(), date: today(), amount: v, note: pay.note.trim() }] }); setPay({ amount: "", note: "" }); };
  const delPayment = (p: Project, pid: number) => { const x = (p.payments || []).find((y) => y.id === pid); if (x) patch(p.id, { paid: p.paid - x.amount, payments: (p.payments || []).filter((y) => y.id !== pid) }); };
  const addCost = (p: Project) => { const v = parseFloat(cost.amount); if (!(v > 0) || !cost.desc.trim()) return; patch(p.id, { costs: [...(p.costs || []), { id: Date.now(), date: today(), desc: cost.desc.trim(), amount: v }] }); setCost({ desc: "", amount: "" }); };
  const addNote = (p: Project) => { if (!note.trim()) return; patch(p.id, { timeline: [{ id: Date.now(), date: today(), text: note.trim() }, ...(p.timeline || [])] }); setNote(""); };

  const addMilestone = () => {
    if (!mf) return; const pid = parseInt(mf.projectId); if (!pid || !mf.date || !mf.title.trim()) { setErr(ar ? "اختر المشروع والعنوان والتاريخ" : "Required fields missing"); return; }
    onChange({ ...data, milestones: [...data.milestones, { id: Date.now(), projectId: pid, date: mf.date, time: mf.time, title: mf.title.trim(), note: mf.note.trim(), done: false }] });
    setMf(null); setErr("");
  };
  const finishMilestone = (m: Milestone) => {
    let list = data.milestones.map((x) => (x.id === m.id ? { ...x, done: true, note: out.note.trim() || x.note } : x));
    if (out.next) list = [...list, { id: Date.now() + 1, projectId: m.projectId, date: out.next, time: out.time, title: out.title.trim() || m.title, done: false }];
    onChange({ ...data, milestones: list }); setDoneFor(null); setOut({ note: "", next: "", time: "", title: "" });
  };

  const exportCsv = () => {
    const head = ["الرقم", "المشروع", "العميل", "الموقع", "النوع", "المرحلة", managerLabel, "الحالة", budgetLabel, "المحصّل", "المتبقي"];
    const rows = data.projects.map((p) => [p.no, p.title, p.client, p.location || "", p.type, p.stage || "", p.managerName || "", STATUS[p.status].ar, p.budget, p.paid, dueOf(p)]);
    const csv = "﻿" + [head, ...rows].map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = "projects.csv"; a.click();
  };
  const [templateKey] = useDocTemplate();
  const template = getDocTemplate(templateKey);
  const statementDocHtml = (p: Project) => {
    const columns = [{ label: "التاريخ", flex: 1 }, { label: "البيان", flex: 2.5 }, { label: "مدين", flex: 1, numeric: true }, { label: "دائن", flex: 1, numeric: true }];
    const rows = [
      [p.opened, budgetLabel, fmt(p.budget), ""],
      ...(p.payments || []).map((x) => [x.date, `دفعة${x.note ? " — " + x.note : ""}`, "", fmt(x.amount)]),
      ...(p.costs || []).map((x) => [x.date, x.desc, fmt(x.amount), ""])
    ];
    const footer = [
      [{ text: budgetLabel, flex: 3.5 }, { text: `${fmt(p.budget)} ${currency}`, flex: 2 }],
      [{ text: "المحصّل", flex: 3.5 }, { text: `${fmt(p.paid)} ${currency}`, flex: 2 }],
      [{ text: "المتبقي", flex: 3.5, grand: true }, { text: `${fmt(dueOf(p))} ${currency}`, flex: 2, grand: true }]
    ];
    const table = renderDocTable(columns, rows, footer, template);
    const body = `<div class="doc-hd"><h1>${officeName}</h1>${logoUrl ? `<div class="doc-hd-logo"><img src="${logoUrl}" /></div>` : ""}</div><p class="doc-meta">كشف حساب العميل: <b>${p.client}</b> — مشروع: ${p.no ? p.no + " — " : ""}${p.title}</p>${table}${brandFooterHtml(ar)}`;
    const styles = docStylesFor(template) + `body{padding:28px}`;
    return { body, styles };
  };
  const printStatement = (p: Project) => {
    const { body, styles } = statementDocHtml(p);
    printHtmlDocument(body, { title: "كشف حساب", isRtl: true, extraStyles: styles });
  };
  const [pdfBusyId, setPdfBusyId] = useState<number | null>(null);
  const downloadStatementPdf = async (p: Project) => {
    const { body, styles } = statementDocHtml(p);
    setPdfBusyId(p.id);
    await downloadHtmlAsPdf(body, `كشف-حساب-${p.no || p.id}.pdf`, { isRtl: true, extraStyles: styles });
    setPdfBusyId(null);
  };

  const Kpi = ({ label, value, tone = "text-slate-800", onClick, alert }: { label: string; value: string; tone?: string; onClick?: () => void; alert?: boolean }) => (
    <button type="button" disabled={!onClick} onClick={onClick} className={`text-start bg-white border rounded-2xl px-4 py-3 ${onClick ? "cursor-pointer hover:border-slate-300" : "cursor-default"} ${alert ? "border-rose-300" : "border-slate-200"}`}>
      <div className="text-[11px] font-bold text-slate-500">{label}</div><div className={`text-xl font-black ${tone}`}>{value}</div>
    </button>
  );
  const ManagerPick = ({ v, onV }: { v: string; onV: (x: string) => void }) => (
    <select className={inp} value={v} onChange={(e) => onV(e.target.value)}><option value="">{ar ? `بدون ${managerLabel}` : "Unassigned"}</option>{team.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
  );

  const milestoneRow = (m: Milestone) => {
    const late = !m.done && m.date < t0; const mn = managerName(mgOf(m));
    return (
      <div key={m.id} className={`bg-white border rounded-2xl px-4 py-3 space-y-2 ${late ? "border-rose-300" : "border-slate-200"}`}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-28 shrink-0"><div className="text-xs font-black text-slate-800">{m.time || "—"}</div><div className="text-[11px] font-bold text-slate-500">{m.date}</div></div>
          <div className="flex-1 min-w-[160px]">
            <div className="text-xs font-black text-slate-800">{m.title}</div>
            <div className="text-[11px] text-slate-500 font-bold">{projName(m.projectId)}{mn ? ` · ${mn}` : ""}</div>
            {m.done && m.note && <div className="text-[11px] text-emerald-700 font-bold mt-0.5">{m.note}</div>}
          </div>
          {!m.done ? (
            <button type="button" onClick={() => { setDoneFor(doneFor === m.id ? null : m.id); setOut({ note: "", next: "", time: "", title: "" }); }} className="px-3 py-1.5 rounded-lg text-[11px] font-black bg-teal-600 text-white hover:bg-teal-700 cursor-pointer flex items-center gap-1"><Check size={12} />{ar ? "أُنجزت" : "Done"}</button>
          ) : (
            <button type="button" onClick={() => onChange({ ...data, milestones: data.milestones.map((x) => (x.id === m.id ? { ...x, done: false } : x)) })} className="px-2.5 py-1.5 rounded-lg text-[11px] font-black border border-slate-200 text-slate-600 cursor-pointer">{ar ? "تراجع" : "Undo"}</button>
          )}
          <button type="button" title={ar ? "حذف" : "Delete"} onClick={() => onChange({ ...data, milestones: data.milestones.filter((x) => x.id !== m.id) })} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"><Trash2 size={14} /></button>
        </div>
        {doneFor === m.id && (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 bg-slate-50 rounded-xl p-3">
            <input className={`${inp} col-span-2 lg:col-span-3`} placeholder={ar ? "ملاحظة الإنجاز" : "Note"} value={out.note} onChange={(e) => setOut({ ...out, note: e.target.value })} />
            <input className={inp} placeholder={ar ? "عنوان المرحلة القادمة" : "Next title"} value={out.title} onChange={(e) => setOut({ ...out, title: e.target.value })} />
            <input className={inp} type="date" title={ar ? "تاريخ المرحلة القادمة" : "Next date"} value={out.next} onChange={(e) => setOut({ ...out, next: e.target.value })} />
            <div className="col-span-2 lg:col-span-5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-500">{ar ? "حدّد المرحلة القادمة لإضافتها تلقائيًا." : ""}</span>
              <button type="button" onClick={() => finishMilestone(m)} className="px-4 py-2 rounded-xl text-xs font-black bg-teal-600 text-white cursor-pointer">{ar ? "حفظ" : "Save"}</button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-4" dir={ar ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-slate-800 flex items-center gap-2"><HardHat size={20} className="text-teal-700" />{page === "projects" ? (ar ? "المشاريع" : "Projects") : (ar ? "متابعة المشاريع" : "Milestones")}</h1>
          <p className="text-xs text-slate-500 mt-1 font-bold">{page === "projects" ? (ar ? `كل مشروع بـ${managerLabel} ودفعاته ومراحله وسجل متابعته في مكان واحد.` : "") : (ar ? "جدول مراحل التنفيذ القادمة، وسجّل إنجاز كل مرحلة بضغطة." : "")}</p>
        </div>
        <div className="flex gap-2">
          {page === "projects" ? (
            <>
              <button type="button" onClick={exportCsv} className="flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 font-black px-3.5 py-2.5 rounded-xl text-xs cursor-pointer hover:bg-slate-50"><Download size={14} />{ar ? "تصدير" : "Export"}</button>
              <button type="button" onClick={() => setForm({ v: { ...emptyForm(), managerId: myId && team.some((l) => l.id === myId) ? String(myId) : "" } })} className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white font-black px-4 py-2.5 rounded-xl text-xs cursor-pointer"><Plus size={15} />{ar ? "مشروع جديد" : "New project"}</button>
            </>
          ) : (
            <button type="button" disabled={data.projects.length === 0} onClick={() => setMf({ projectId: "", date: today(), time: "", title: "", note: "" })} className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white font-black px-4 py-2.5 rounded-xl text-xs cursor-pointer"><Plus size={15} />{ar ? "مرحلة جديدة" : "New milestone"}</button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <Kpi label={ar ? "مشاريع جارية" : "Active"} value={String(activeProjects.length)} onClick={page === "projects" ? () => setSt("active") : () => onNavigate("projects")} />
        <Kpi label={ar ? "مراحل خلال 7 أيام" : "Next 7 days"} value={String(week.length)} tone="text-sky-700" onClick={() => onNavigate("milestones")} />
        <Kpi label={ar ? "مراحل متأخرة" : "Overdue"} value={String(overdue.length)} tone={overdue.length ? "text-rose-600" : "text-slate-800"} alert={overdue.length > 0} onClick={() => onNavigate("milestones")} />
        <Kpi label={ar ? `مستحقات متبقية (${currency})` : "Outstanding"} value={fmt(totalDue)} tone="text-amber-700" />
      </div>

      {err && !form && !mf && <div className="text-xs font-bold text-rose-600">{err}</div>}

      {page === "projects" ? (
        <>
          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative flex-1 min-w-[200px] max-w-sm"><Search size={14} className="absolute top-1/2 -translate-y-1/2 start-3 text-slate-400" /><input className={`${inp} ps-9`} placeholder={ar ? "ابحث بالاسم أو العميل أو الموقع…" : "Search…"} value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div className="flex gap-1 flex-wrap">
              {([["active", ar ? "الجارية" : "Active"], ["all", ar ? "الكل" : "All"], ["completed", STATUS.completed.ar], ["cancelled", STATUS.cancelled.ar]] as const).map(([k, l]) => (
                <button key={k} type="button" onClick={() => setSt(k as any)} className={`px-3 py-2 rounded-xl text-[11px] font-black border cursor-pointer ${st === k ? "bg-teal-600 text-white border-teal-600" : "bg-white text-slate-600 border-slate-200"}`}>{l}</button>
              ))}
            </div>
            <select className={`${inp} max-w-[190px]`} value={mg} onChange={(e) => setMg(e.target.value)}>
              <option value="all">{ar ? "الكل" : "All"}</option>
              {myId && team.some((l) => l.id === myId) && <option value="mine">{ar ? "مشاريعي أنا" : "Mine"}</option>}
              {team.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>

          <div className="space-y-2.5">
            {projects.length === 0 && <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-xs font-bold text-slate-400">{data.projects.length === 0 ? (ar ? "لا توجد مشاريع بعد — ابدأ بزر «مشروع جديد»." : "No projects") : (ar ? "لا نتائج مطابقة." : "No matches")}</div>}
            {projects.map((p) => {
              const due = dueOf(p); const next = milestones.find((m) => m.projectId === p.id && !m.done && m.date >= t0); const late = milestones.some((m) => m.projectId === p.id && !m.done && m.date < t0);
              const open = openId === p.id; const pct = p.budget > 0 ? Math.min(100, Math.round((p.paid / p.budget) * 100)) : 0;
              return (
                <div key={p.id} className={`bg-white border rounded-2xl ${open ? "border-teal-300" : "border-slate-200"}`}>
                  <div className="p-4 flex flex-wrap items-center gap-3 cursor-pointer" onClick={() => { setOpenId(open ? null : p.id); setTab("money"); }}>
                    <div className="min-w-0 flex-1 basis-56">
                      <div className="font-black text-sm text-slate-800 flex items-center gap-1.5">{p.priority === "high" && <Star size={13} className="text-amber-500 fill-amber-400" />}{p.no ? `${p.no} — ` : ""}{p.title}</div>
                      <div className="text-[11px] font-bold text-slate-500 mt-0.5">{p.client}{p.location ? ` · ${p.location}` : ""} · {p.type}{p.stage ? ` · ${p.stage}` : ""}</div>
                      <div className="text-[11px] font-bold mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                        <span className="text-slate-600">{managerLabel}: <b className={p.managerName ? "text-slate-800" : "text-amber-600"}>{p.managerName || (ar ? "غير معيّن" : "Unassigned")}</b></span>
                        {next && <span className="text-sky-700 flex items-center gap-1"><CalendarClock size={12} />{ar ? "القادمة" : "Next"}: {next.date}</span>}
                        {late && <span className="text-rose-600 flex items-center gap-1"><AlertTriangle size={12} />{ar ? "مرحلة متأخرة" : "Overdue"}</span>}
                      </div>
                    </div>
                    <div className="w-40 shrink-0">
                      <div className="flex justify-between text-[11px] font-bold"><span className="text-slate-500">{ar ? "المتبقي" : "Left"}</span><span className={due > 0 ? "text-rose-600" : "text-emerald-700"}>{fmt(due)}</span></div>
                      <div className="h-1.5 rounded-full bg-slate-100 mt-1 overflow-hidden"><div className="h-full bg-teal-500" style={{ width: `${pct}%` }} /></div>
                    </div>
                    <span className={`text-[11px] font-black rounded-lg border px-2 py-1 ${STATUS[p.status].cls}`}>{STATUS[p.status].ar}</span>
                    {open ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
                  </div>
                  {open && (
                    <div className="border-t border-slate-100 p-4 space-y-3 bg-slate-50/50 rounded-b-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <select value={p.status} onChange={(e) => patch(p.id, { status: e.target.value as ProjectStatus })} className={`${inp} !w-auto`}>{(Object.keys(STATUS) as ProjectStatus[]).map((k) => <option key={k} value={k}>{STATUS[k].ar}</option>)}</select>
                        <select value={p.managerId ?? ""} onChange={(e) => { const id = e.target.value ? parseInt(e.target.value) : undefined; patch(p.id, { managerId: id, managerName: managerName(id) }); }} className={`${inp} !w-auto`}><option value="">{managerLabel}: {ar ? "غير معيّن" : "—"}</option>{team.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
                        <select value={p.stage || ""} onChange={(e) => patch(p.id, { stage: e.target.value })} className={`${inp} !w-auto`}>{STAGES.map((x) => <option key={x}>{x}</option>)}</select>
                        <button type="button" onClick={() => patch(p.id, { priority: p.priority === "high" ? "normal" : "high" })} className={`px-3 py-2 rounded-xl text-[11px] font-black border cursor-pointer flex items-center gap-1 ${p.priority === "high" ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-white text-slate-600 border-slate-200"}`}><Star size={12} />{ar ? "مهم" : "Priority"}</button>
                        <div className="ms-auto flex gap-1.5">
                          <button type="button" onClick={() => edit(p)} className="px-3 py-2 rounded-xl text-[11px] font-black border border-slate-200 bg-white text-slate-700 cursor-pointer flex items-center gap-1"><Pencil size={12} />{ar ? "تعديل" : "Edit"}</button>
                          <button type="button" onClick={() => printStatement(p)} className="px-3 py-2 rounded-xl text-[11px] font-black border border-slate-200 bg-white text-slate-700 cursor-pointer flex items-center gap-1"><Printer size={12} />{ar ? "طباعة" : "Print"}</button>
                          <button type="button" disabled={pdfBusyId === p.id} onClick={() => downloadStatementPdf(p)} className="px-3 py-2 rounded-xl text-[11px] font-black border border-slate-200 bg-white text-slate-700 cursor-pointer flex items-center gap-1 disabled:opacity-50"><FileDown size={12} />{pdfBusyId === p.id ? (ar ? "جاري الإنشاء…" : "Generating…") : (ar ? "تحميل PDF" : "Download PDF")}</button>
                          {confirmDel === p.id ? (
                            <button type="button" onClick={() => { del(p.id); setConfirmDel(null); }} className="px-3 py-2 rounded-xl text-[11px] font-black bg-rose-600 text-white cursor-pointer">{ar ? "تأكيد الحذف" : "Confirm"}</button>
                          ) : (
                            <button type="button" title={ar ? "حذف" : "Delete"} onClick={() => setConfirmDel(p.id)} className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 cursor-pointer"><Trash2 size={14} /></button>
                          )}
                        </div>
                      </div>
                      {p.notes && <div className="text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-xl px-3 py-2">{p.notes}</div>}
                      <div className="flex gap-1 border-b border-slate-200">
                        {([["money", budgetLabel + " / " + (ar ? "المصروفات" : "Costs")], ["milestones", ar ? "المراحل" : "Milestones"], ["notes", ar ? "سجل المتابعة" : "Timeline"]] as const).map(([k, l]) => (
                          <button key={k} type="button" onClick={() => setTab(k)} className={`px-4 py-2 text-xs font-black border-b-2 cursor-pointer ${tab === k ? "border-teal-600 text-teal-700" : "border-transparent text-slate-500"}`}>{l}</button>
                        ))}
                      </div>
                      {tab === "money" && (
                        <div className="grid lg:grid-cols-2 gap-3">
                          <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
                            <div className="flex justify-between text-xs font-black"><span>{budgetLabel}</span><span>{fmt(p.budget)} {currency}</span></div>
                            <div className="flex justify-between text-xs font-black text-emerald-700"><span>{ar ? "المحصّل" : "Paid"}</span><span>{fmt(p.paid)}</span></div>
                            {(p.payments || []).map((x, n) => (
                              <div key={x.id} className="flex items-center justify-between text-[11px] font-bold text-slate-600 border-t border-slate-100 pt-1.5"><span>{x.date}{x.note ? ` — ${x.note}` : ""}{x.invoice && <span className="ms-1.5 text-[10px] text-emerald-700">({x.invoice.id})</span>}</span><span className="flex items-center gap-2">{fmt(x.amount)}
                                {onInvoicePayment && <button type="button" data-pay-invoice onClick={() => onInvoicePayment(p, x, n + 1)} className="px-2 py-0.5 rounded-lg border border-teal-200 bg-teal-50 text-teal-700 text-[10px] font-black cursor-pointer flex items-center gap-1"><Printer size={11} />{x.invoice ? (ar ? "طباعة الفاتورة" : "Print invoice") : (ar ? "فاتورة ضريبية" : "Tax invoice")}</button>}
                                {!x.invoice && <button type="button" onClick={() => delPayment(p, x.id)} className="text-rose-400 cursor-pointer"><X size={12} /></button>}</span></div>
                            ))}
                            <div className="flex gap-1.5 pt-1"><input className={inp} type="number" placeholder={ar ? "مبلغ الدفعة" : "Amount"} value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /><input className={inp} placeholder={ar ? "ملاحظة" : "Note"} value={pay.note} onChange={(e) => setPay({ ...pay, note: e.target.value })} /><button type="button" onClick={() => addPayment(p)} className="px-3 rounded-xl bg-teal-600 text-white text-xs font-black cursor-pointer shrink-0">{ar ? "تسجيل" : "Add"}</button></div>
                          </div>
                          <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
                            <div className="text-xs font-black">{ar ? (isEngineering ? "مصروفات إضافية على المشروع" : "مستخلصات ومصروفات إضافية") : "Costs"}</div>
                            {(p.costs || []).map((x) => (
                              <div key={x.id} className="flex items-center justify-between text-[11px] font-bold text-slate-600 border-t border-slate-100 pt-1.5"><span>{x.date} — {x.desc}</span><span className="flex items-center gap-2">{fmt(x.amount)}<button type="button" onClick={() => patch(p.id, { costs: (p.costs || []).filter((y) => y.id !== x.id) })} className="text-rose-400 cursor-pointer"><X size={12} /></button></span></div>
                            ))}
                            <div className="flex gap-1.5 pt-1"><input className={inp} placeholder={ar ? "البيان" : "Description"} value={cost.desc} onChange={(e) => setCost({ ...cost, desc: e.target.value })} /><input className={`${inp} max-w-[110px]`} type="number" placeholder={ar ? "المبلغ" : "Amount"} value={cost.amount} onChange={(e) => setCost({ ...cost, amount: e.target.value })} /><button type="button" onClick={() => addCost(p)} className="px-3 rounded-xl bg-slate-700 text-white text-xs font-black cursor-pointer shrink-0">{ar ? "إضافة" : "Add"}</button></div>
                            <div className="flex justify-between text-xs font-black border-t border-slate-200 pt-2"><span>{ar ? "المتبقي على العميل" : "Due"}</span><span className={due > 0 ? "text-rose-600" : "text-emerald-700"}>{fmt(due)} {currency}</span></div>
                          </div>
                        </div>
                      )}
                      {tab === "milestones" && (
                        <div className="space-y-2">
                          {milestones.filter((m) => m.projectId === p.id).length === 0 && <div className="text-xs font-bold text-slate-400">{ar ? "لا مراحل بعد." : "None"}</div>}
                          {milestones.filter((m) => m.projectId === p.id).map((m) => milestoneRow(m))}
                          <button type="button" onClick={() => setMf({ projectId: String(p.id), date: today(), time: "", title: "", note: "" })} className="px-3 py-2 rounded-xl text-xs font-black border border-slate-200 bg-white text-slate-700 cursor-pointer flex items-center gap-1"><Plus size={13} />{ar ? "مرحلة جديدة لهذا المشروع" : "Add milestone"}</button>
                        </div>
                      )}
                      {tab === "notes" && (
                        <div className="space-y-2">
                          <div className="flex gap-1.5"><input className={inp} placeholder={ar ? "اكتب ملاحظة أو إجراء تم" : "Add note"} value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addNote(p)} /><button type="button" onClick={() => addNote(p)} className="px-4 rounded-xl bg-teal-600 text-white text-xs font-black cursor-pointer shrink-0">{ar ? "إضافة" : "Add"}</button></div>
                          {(p.timeline || []).length === 0 && <div className="text-xs font-bold text-slate-400">{ar ? "لا يوجد سجل بعد." : "Empty"}</div>}
                          {(p.timeline || []).map((n) => (
                            <div key={n.id} className="flex gap-3 text-xs"><div className="w-24 shrink-0 font-black text-slate-500">{n.date}</div><div className="flex-1 font-bold text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-2 flex justify-between gap-2"><span>{n.text}</span><button type="button" onClick={() => patch(p.id, { timeline: (p.timeline || []).filter((y) => y.id !== n.id) })} className="text-rose-400 cursor-pointer shrink-0"><X size={12} /></button></div></div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <select className={`${inp} max-w-[200px]`} value={mg} onChange={(e) => setMg(e.target.value)}>
              <option value="all">{ar ? "الكل" : "All"}</option>
              {myId && team.some((l) => l.id === myId) && <option value="mine">{ar ? "مشاريعي أنا" : "Mine"}</option>}
              {team.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
          {(() => {
            const mine = (m: Milestone) => (mg === "all" ? true : mg === "mine" ? mgOf(m) === myId : String(mgOf(m) ?? "") === mg);
            const L = milestones.filter(mine);
            const groups: { t: string; tone: string; list: Milestone[] }[] = [
              { t: ar ? "متأخرة" : "Overdue", tone: "text-rose-600", list: L.filter((m) => !m.done && m.date < t0) },
              { t: ar ? "اليوم" : "Today", tone: "text-teal-700", list: L.filter((m) => !m.done && m.date === t0) },
              { t: ar ? "غدًا" : "Tomorrow", tone: "text-sky-700", list: L.filter((m) => !m.done && m.date === t1) },
              { t: ar ? "خلال الأسبوع" : "This week", tone: "text-slate-700", list: L.filter((m) => !m.done && m.date > t1 && m.date <= t7) },
              { t: ar ? "لاحقًا" : "Later", tone: "text-slate-600", list: L.filter((m) => !m.done && m.date > t7) },
              { t: ar ? "منتهية" : "Done", tone: "text-slate-400", list: L.filter((m) => m.done).reverse().slice(0, 30) }
            ];
            if (!L.length) return <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-xs font-bold text-slate-400">{data.projects.length === 0 ? (<>{ar ? "أضف مشروعًا أولًا" : "Add a project first"} <button type="button" onClick={() => onNavigate("projects")} className="text-teal-700 underline cursor-pointer">{ar ? "اذهب للمشاريع" : "Projects"}</button></>) : (ar ? "لا مراحل بعد." : "No milestones")}</div>;
            return groups.filter((g) => g.list.length).map((g) => (
              <div key={g.t} className="space-y-2">
                <h3 className={`font-black text-sm ${g.tone}`}>{g.t} ({g.list.length})</h3>
                {g.list.map((m) => milestoneRow(m))}
              </div>
            ));
          })()}
        </>
      )}

      {form && (
        <div className="fixed inset-0 z-[80] bg-slate-900/40 flex items-center justify-center p-3" onClick={() => setForm(null)}>
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-5 space-y-3" onClick={(e) => e.stopPropagation()} dir={ar ? "rtl" : "ltr"}>
            <div className="flex items-center justify-between"><h3 className="font-black text-base text-slate-800">{form.id ? (ar ? "تعديل المشروع" : "Edit project") : (ar ? "مشروع جديد" : "New project")}</h3><button type="button" onClick={() => setForm(null)} className="p-1.5 text-slate-400 cursor-pointer"><X size={18} /></button></div>
            <datalist id="proj-clients">{clients.map((c, i) => <option key={i} value={c.name} />)}</datalist>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="col-span-2"><label className={lbl}>{ar ? "اسم المشروع *" : "Title *"}</label><input className={inp} value={form.v.title} onChange={(e) => setForm({ ...form, v: { ...form.v, title: e.target.value } })} /></div>
              <div><label className={lbl}>{ar ? "العميل *" : "Client *"}</label><input list="proj-clients" className={inp} value={form.v.client} onChange={(e) => { const nm = e.target.value; const m = clients.find((c) => c.name === nm); setForm({ ...form, v: { ...form.v, client: nm, clientPhone: form.v.clientPhone || m?.phone || "" } }); }} /></div>
              <div><label className={lbl}>{ar ? "جوال العميل" : "Phone"}</label><input className={inp} value={form.v.clientPhone} onChange={(e) => setForm({ ...form, v: { ...form.v, clientPhone: e.target.value } })} /></div>
              <div><label className={lbl}>{ar ? "الموقع / المدينة" : "Location"}</label><input className={inp} value={form.v.location} onChange={(e) => setForm({ ...form, v: { ...form.v, location: e.target.value } })} /></div>
              <div><label className={lbl}>{ar ? "رقم المشروع/العقد" : "Project no."}</label><input className={inp} value={form.v.no} onChange={(e) => setForm({ ...form, v: { ...form.v, no: e.target.value } })} /></div>
              <div><label className={lbl}>{managerLabel}</label><ManagerPick v={form.v.managerId} onV={(x) => setForm({ ...form, v: { ...form.v, managerId: x } })} /></div>
              <div><label className={lbl}>{ar ? "نوع المشروع" : "Type"}</label><select className={inp} value={form.v.type} onChange={(e) => setForm({ ...form, v: { ...form.v, type: e.target.value } })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
              <div><label className={lbl}>{ar ? "المرحلة" : "Stage"}</label><select className={inp} value={form.v.stage} onChange={(e) => setForm({ ...form, v: { ...form.v, stage: e.target.value } })}>{STAGES.map((t) => <option key={t}>{t}</option>)}</select></div>
              <div><label className={lbl}>{`${budgetLabel} (${currency})`}</label><input className={inp} type="number" value={form.v.budget} onChange={(e) => setForm({ ...form, v: { ...form.v, budget: e.target.value } })} /></div>
              <div><label className={lbl}>{ar ? "تاريخ البدء" : "Opened"}</label><input className={inp} type="date" value={form.v.opened} onChange={(e) => setForm({ ...form, v: { ...form.v, opened: e.target.value } })} /></div>
              <label className="flex items-center gap-2 text-xs font-black text-slate-700 cursor-pointer self-end pb-2"><input type="checkbox" checked={form.v.priority === "high"} onChange={(e) => setForm({ ...form, v: { ...form.v, priority: e.target.checked ? "high" : "normal" } })} />{ar ? "مشروع مهم (يظهر أولًا)" : "Priority"}</label>
              <div className="col-span-2"><label className={lbl}>{ar ? "ملاحظات" : "Notes"}</label><textarea rows={2} className={inp} value={form.v.notes} onChange={(e) => setForm({ ...form, v: { ...form.v, notes: e.target.value } })} /></div>
            </div>
            {err && <div className="text-xs font-bold text-rose-600">{err}</div>}
            <div className="flex justify-end gap-2 pt-1"><button type="button" onClick={() => setForm(null)} className="px-4 py-2.5 rounded-xl text-xs font-black border border-slate-200 text-slate-600 cursor-pointer">{ar ? "إلغاء" : "Cancel"}</button><button type="button" onClick={save} className="px-5 py-2.5 rounded-xl text-xs font-black bg-teal-600 text-white cursor-pointer">{ar ? "حفظ" : "Save"}</button></div>
          </div>
        </div>
      )}

      {mf && (
        <div className="fixed inset-0 z-[80] bg-slate-900/40 flex items-center justify-center p-3" onClick={() => setMf(null)}>
          <div className="bg-white rounded-2xl w-full max-w-lg p-5 space-y-3" onClick={(e) => e.stopPropagation()} dir={ar ? "rtl" : "ltr"}>
            <div className="flex items-center justify-between"><h3 className="font-black text-base text-slate-800">{ar ? "مرحلة جديدة" : "New milestone"}</h3><button type="button" onClick={() => setMf(null)} className="p-1.5 text-slate-400 cursor-pointer"><X size={18} /></button></div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="col-span-2"><label className={lbl}>{ar ? "المشروع *" : "Project *"}</label><select className={inp} value={mf.projectId} onChange={(e) => setMf({ ...mf, projectId: e.target.value })}><option value="">—</option>{data.projects.filter((p) => p.status === "planned" || p.status === "active" || String(p.id) === mf.projectId).map((p) => <option key={p.id} value={p.id}>{p.no ? p.no + " — " : ""}{p.title} ({p.client})</option>)}</select></div>
              <div className="col-span-2"><label className={lbl}>{ar ? "عنوان المرحلة *" : "Title *"}</label><input className={inp} value={mf.title} onChange={(e) => setMf({ ...mf, title: e.target.value })} /></div>
              <div><label className={lbl}>{ar ? "التاريخ *" : "Date *"}</label><input className={inp} type="date" value={mf.date} onChange={(e) => setMf({ ...mf, date: e.target.value })} /></div>
              <div><label className={lbl}>{ar ? "الوقت" : "Time"}</label><input className={inp} type="time" value={mf.time} onChange={(e) => setMf({ ...mf, time: e.target.value })} /></div>
              <div className="col-span-2"><label className={lbl}>{ar ? "ملاحظة" : "Note"}</label><input className={inp} value={mf.note} onChange={(e) => setMf({ ...mf, note: e.target.value })} /></div>
            </div>
            {err && <div className="text-xs font-bold text-rose-600">{err}</div>}
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setMf(null)} className="px-4 py-2.5 rounded-xl text-xs font-black border border-slate-200 text-slate-600 cursor-pointer">{ar ? "إلغاء" : "Cancel"}</button><button type="button" onClick={addMilestone} className="px-5 py-2.5 rounded-xl text-xs font-black bg-teal-600 text-white cursor-pointer">{ar ? "حفظ" : "Save"}</button></div>
          </div>
        </div>
      )}
    </div>
  );
};
