import React, { useMemo, useState } from "react";
import { Plus, Trash2, CalendarClock, Check, X, Search, Printer, Download, FileDown, Copy, Star, Scale, ChevronDown, ChevronUp, AlertTriangle, Pencil } from "lucide-react";
import { brandFooterHtml } from "../utils/brand";
import { printHtmlDocument, renderDocTable, docStylesFor, getDocTemplate } from "../utils/printEngine";
import { downloadHtmlAsPdf } from "../utils/pdfExport";
import { useDocTemplate } from "../utils/docTemplateHook";
import type { BizData, LegalCase, LegalSession, CaseStatus } from "../utils/bizTypes";

export interface LegalPerson { id: number; name: string }
interface Props {
  page: "cases" | "sessions"; data: BizData; onChange: (d: BizData) => void; currency: string; lang: string;
  onNavigate: (p: string) => void; lawyers: LegalPerson[]; myId: number | null; clients: { name: string; phone?: string }[]; officeName: string; logoUrl?: string;
}
const fmt = (n: number) => (Number.isFinite(n) ? n : 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
const STATUS: Record<CaseStatus, { ar: string; cls: string }> = {
  open: { ar: "منظورة", cls: "bg-sky-50 text-sky-700 border-sky-200" },
  pending: { ar: "معلّقة", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  won: { ar: "كُسبت", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  lost: { ar: "خُسرت", cls: "bg-rose-50 text-rose-700 border-rose-200" },
  closed: { ar: "مغلقة", cls: "bg-slate-100 text-slate-600 border-slate-200" }
};
const TYPES = ["مدني", "جنائي", "تجاري", "أحوال شخصية", "عمالي", "إداري", "عقاري", "أخرى"];
const STAGES = ["ابتدائية", "استئناف", "نقض / تمييز", "تنفيذ", "صلح / تسوية", "استشارة"];
const inp = "w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-teal-500";
const lbl = "block text-[11px] font-black text-slate-500 mb-1";
const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const today = () => iso(new Date());
const addDays = (n: number) => iso(new Date(Date.now() + n * 864e5));
const dayName = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("ar-SA-u-ca-gregory", { weekday: "long", day: "numeric", month: "long" });
const dueOf = (c: LegalCase) => c.fee + (c.costs || []).reduce((a, x) => a + x.amount, 0) - c.paid;

const emptyForm = () => ({ no: "", title: "", client: "", clientPhone: "", opponent: "", court: "", type: TYPES[0], stage: STAGES[0], priority: "normal" as "normal" | "high", lawyerId: "", fee: "", opened: today(), notes: "" });

export const LegalView: React.FC<Props> = ({ page, data, onChange, currency, lang, onNavigate, lawyers, myId, clients, officeName, logoUrl }) => {
  const ar = lang === "ar";
  const [q, setQ] = useState("");
  const [st, setSt] = useState<"all" | "active" | CaseStatus>("active");
  const [lw, setLw] = useState<string>("all");
  const [form, setForm] = useState<null | { id?: number; v: ReturnType<typeof emptyForm> }>(null);
  const [err, setErr] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);
  const [tab, setTab] = useState<"fees" | "hearings" | "notes">("fees");
  const [pay, setPay] = useState({ amount: "", note: "" });
  const [cost, setCost] = useState({ desc: "", amount: "" });
  const [note, setNote] = useState("");
  const [sf, setSf] = useState<{ caseId: string; date: string; time: string; place: string; note: string } | null>(null);
  const [doneFor, setDoneFor] = useState<number | null>(null);
  const [out, setOut] = useState({ outcome: "", next: "", time: "" });
  const [copied, setCopied] = useState<number | null>(null);

  const lawyerName = (id?: number) => lawyers.find((l) => l.id === id)?.name;
  const caseById = (id: number) => data.cases.find((x) => x.id === id);
  const caseName = (id: number) => { const c = caseById(id); return c ? `${c.no ? c.no + " — " : ""}${c.title}` : "—"; };
  const sessions = useMemo(() => [...data.sessions].sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || ""))), [data.sessions]);
  const t0 = today(), t1 = addDays(1), t7 = addDays(7);
  const lawyerOfSession = (s: LegalSession) => caseById(s.caseId)?.lawyerId;

  const cases = useMemo(() => data.cases.filter((c) => {
    if (st === "active" ? !(c.status === "open" || c.status === "pending") : st !== "all" && c.status !== st) return false;
    if (lw === "mine" ? c.lawyerId !== myId : lw !== "all" && String(c.lawyerId ?? "") !== lw) return false;
    return !q || (c.title + c.client + c.no + (c.opponent || "") + (c.court || "")).includes(q);
  }).sort((a, b) => Number(b.priority === "high") - Number(a.priority === "high") || b.id - a.id), [data.cases, q, st, lw, myId]);

  const activeCases = data.cases.filter((c) => c.status === "open" || c.status === "pending");
  const week = sessions.filter((s) => !s.done && s.date >= t0 && s.date <= t7);
  const overdue = sessions.filter((s) => !s.done && s.date < t0);
  const totalDue = data.cases.reduce((a, c) => a + Math.max(0, dueOf(c)), 0);
  const totalPaid = data.cases.reduce((a, c) => a + c.paid, 0);

  const patchCase = (id: number, p: Partial<LegalCase>) => onChange({ ...data, cases: data.cases.map((c) => (c.id === id ? { ...c, ...p } : c)) });
  const saveCase = () => {
    if (!form) return; const v = form.v;
    if (!v.title.trim() || !v.client.trim()) { setErr(ar ? "اكتب عنوان القضية واسم الموكّل" : "Title and client required"); return; }
    const lid = v.lawyerId ? parseInt(v.lawyerId) : undefined;
    const base = { no: v.no.trim(), title: v.title.trim(), client: v.client.trim(), clientPhone: v.clientPhone.trim(), opponent: v.opponent.trim(), court: v.court.trim(), type: v.type, stage: v.stage, priority: v.priority, lawyerId: lid, lawyerName: lawyerName(lid), fee: parseFloat(v.fee) || 0, opened: v.opened, notes: v.notes.trim() };
    if (form.id) patchCase(form.id, base);
    else onChange({ ...data, cases: [{ id: Date.now(), status: "open", paid: 0, payments: [], costs: [], timeline: [], ...base }, ...data.cases] });
    setForm(null); setErr("");
  };
  const editCase = (c: LegalCase) => setForm({ id: c.id, v: { no: c.no, title: c.title, client: c.client, clientPhone: c.clientPhone || "", opponent: c.opponent || "", court: c.court || "", type: c.type, stage: c.stage || STAGES[0], priority: c.priority || "normal", lawyerId: c.lawyerId ? String(c.lawyerId) : "", fee: String(c.fee || ""), opened: c.opened, notes: c.notes || "" } });
  const delCase = (id: number) => { if (openId === id) setOpenId(null); onChange({ ...data, cases: data.cases.filter((c) => c.id !== id), sessions: data.sessions.filter((s) => s.caseId !== id) }); };
  const [confirmDel, setConfirmDel] = useState<number | null>(null);

  const addPayment = (c: LegalCase) => { const v = parseFloat(pay.amount); if (!(v > 0)) return; patchCase(c.id, { paid: c.paid + v, payments: [...(c.payments || []), { id: Date.now(), date: today(), amount: v, note: pay.note.trim() }] }); setPay({ amount: "", note: "" }); };
  const delPayment = (c: LegalCase, pid: number) => { const p = (c.payments || []).find((x) => x.id === pid); if (p) patchCase(c.id, { paid: c.paid - p.amount, payments: (c.payments || []).filter((x) => x.id !== pid) }); };
  const addCost = (c: LegalCase) => { const v = parseFloat(cost.amount); if (!(v > 0) || !cost.desc.trim()) return; patchCase(c.id, { costs: [...(c.costs || []), { id: Date.now(), date: today(), desc: cost.desc.trim(), amount: v }] }); setCost({ desc: "", amount: "" }); };
  const addNote = (c: LegalCase) => { if (!note.trim()) return; patchCase(c.id, { timeline: [{ id: Date.now(), date: today(), text: note.trim() }, ...(c.timeline || [])] }); setNote(""); };

  const addSession = () => {
    if (!sf) return; const cid = parseInt(sf.caseId); if (!cid || !sf.date) { setErr(ar ? "اختر القضية والتاريخ" : "Pick a case and date"); return; }
    onChange({ ...data, sessions: [...data.sessions, { id: Date.now(), caseId: cid, date: sf.date, time: sf.time, place: sf.place.trim() || caseById(cid)?.court || "", note: sf.note.trim(), done: false }] });
    setSf(null); setErr("");
  };
  const finishSession = (s: LegalSession) => {
    let list = data.sessions.map((x) => (x.id === s.id ? { ...x, done: true, outcome: out.outcome.trim() } : x));
    if (out.next) list = [...list, { id: Date.now() + 1, caseId: s.caseId, date: out.next, time: out.time, place: s.place, note: "", done: false }];
    let cs = data.cases;
    if (out.outcome.trim()) cs = cs.map((c) => (c.id === s.caseId ? { ...c, timeline: [{ id: Date.now() + 2, date: s.date, text: `جلسة ${s.date}: ${out.outcome.trim()}` }, ...(c.timeline || [])] } : c));
    onChange({ ...data, sessions: list, cases: cs }); setDoneFor(null); setOut({ outcome: "", next: "", time: "" });
  };

  const reminder = (s: LegalSession) => { const c = caseById(s.caseId); return `السيد/ة ${c?.client || ""}، نذكّركم بموعد جلسة قضية «${c?.title || ""}»${c?.no ? ` رقم ${c.no}` : ""} يوم ${dayName(s.date)}${s.time ? ` الساعة ${s.time}` : ""}${s.place ? ` في ${s.place}` : ""}.\n${officeName}`; };
  const copyReminder = async (s: LegalSession) => { try { await navigator.clipboard.writeText(reminder(s)); setCopied(s.id); setTimeout(() => setCopied(null), 1500); } catch { /* ignore */ } };

  const exportCsv = () => {
    const head = ["رقم القضية", "العنوان", "الموكل", "الخصم", "المحكمة", "النوع", "المرحلة", "المحامي", "الحالة", "الأتعاب", "المحصل", "المتبقي"];
    const rows = data.cases.map((c) => [c.no, c.title, c.client, c.opponent || "", c.court || "", c.type, c.stage || "", c.lawyerName || "", STATUS[c.status].ar, c.fee, c.paid, dueOf(c)]);
    const csv = "﻿" + [head, ...rows].map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = "cases.csv"; a.click();
  };
  const [templateKey] = useDocTemplate();
  const template = getDocTemplate(templateKey);
  const statementDocHtml = (c: LegalCase) => {
    const columns = [{ label: "التاريخ", flex: 1 }, { label: "البيان", flex: 2.5 }, { label: "مدين (علينا للموكّل)", flex: 1.3, numeric: true }, { label: "دائن (مدفوع)", flex: 1.3, numeric: true }];
    const rows = [
      [c.opened, "الأتعاب المتفق عليها", fmt(c.fee), ""],
      ...(c.payments || []).map((p) => [p.date, `دفعة${p.note ? " — " + p.note : ""}`, "", fmt(p.amount)]),
      ...(c.costs || []).map((x) => [x.date, `مصروف: ${x.desc}`, fmt(x.amount), ""])
    ];
    const footer = [
      [{ text: "الأتعاب", flex: 3.8 }, { text: `${fmt(c.fee)} ${currency}`, flex: 2.6 }],
      [{ text: "المحصّل", flex: 3.8 }, { text: `${fmt(c.paid)} ${currency}`, flex: 2.6 }],
      [{ text: "المتبقي", flex: 3.8, grand: true }, { text: `${fmt(dueOf(c))} ${currency}`, flex: 2.6, grand: true }]
    ];
    const table = renderDocTable(columns, rows, footer, template);
    const body = `<div class="doc-hd"><h1>${officeName}</h1>${logoUrl ? `<div class="doc-hd-logo"><img src="${logoUrl}" /></div>` : ""}</div><p class="doc-meta">كشف حساب الموكّل: <b>${c.client}</b> — قضية: ${c.no ? c.no + " — " : ""}${c.title}</p>${table}${brandFooterHtml(ar)}`;
    const styles = docStylesFor(template) + `body{padding:28px}`;
    return { body, styles };
  };
  const printStatement = (c: LegalCase) => {
    const { body, styles } = statementDocHtml(c);
    printHtmlDocument(body, { title: "كشف حساب", isRtl: true, extraStyles: styles });
  };
  const [pdfBusyId, setPdfBusyId] = useState<number | null>(null);
  const downloadStatementPdf = async (c: LegalCase) => {
    const { body, styles } = statementDocHtml(c);
    setPdfBusyId(c.id);
    await downloadHtmlAsPdf(body, `كشف-حساب-${c.no || c.id}.pdf`, { isRtl: true, extraStyles: styles });
    setPdfBusyId(null);
  };

  const Kpi = ({ label, value, tone = "text-slate-800", onClick, alert }: { label: string; value: string; tone?: string; onClick?: () => void; alert?: boolean }) => (
    <button type="button" disabled={!onClick} onClick={onClick} className={`text-start bg-white border rounded-2xl px-4 py-3 ${onClick ? "cursor-pointer hover:border-slate-300" : "cursor-default"} ${alert ? "border-rose-300" : "border-slate-200"}`}>
      <div className="text-[11px] font-bold text-slate-500">{label}</div><div className={`text-xl font-black ${tone}`}>{value}</div>
    </button>
  );
  const LawyerPick = ({ v, onV }: { v: string; onV: (x: string) => void }) => (
    <select className={inp} value={v} onChange={(e) => onV(e.target.value)}><option value="">{ar ? "بدون محامٍ محدد" : "Unassigned"}</option>{lawyers.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
  );

  const sessionRow = (s: LegalSession) => {
    const late = !s.done && s.date < t0; const ln = lawyerName(lawyerOfSession(s));
    return (
      <div key={s.id} className={`bg-white border rounded-2xl px-4 py-3 space-y-2 ${late ? "border-rose-300" : "border-slate-200"}`}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-28 shrink-0"><div className="text-xs font-black text-slate-800">{s.time || (ar ? "بدون وقت" : "—")}</div><div className="text-[11px] font-bold text-slate-500">{s.date}</div></div>
          <div className="flex-1 min-w-[160px]">
            <div className="text-xs font-black text-slate-800">{caseName(s.caseId)}</div>
            <div className="text-[11px] text-slate-500 font-bold">{caseById(s.caseId)?.client}{s.place ? ` · ${s.place}` : ""}{ln ? ` · ${ln}` : ""}</div>
            {s.outcome && <div className="text-[11px] text-emerald-700 font-bold mt-0.5">النتيجة: {s.outcome}</div>}
          </div>
          {!s.done && <button type="button" onClick={() => copyReminder(s)} className="px-2.5 py-1.5 rounded-lg text-[11px] font-black border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer flex items-center gap-1"><Copy size={12} />{copied === s.id ? (ar ? "تم النسخ" : "Copied") : (ar ? "نسخ تذكير للموكّل" : "Copy reminder")}</button>}
          {!s.done ? (
            <button type="button" onClick={() => { setDoneFor(doneFor === s.id ? null : s.id); setOut({ outcome: "", next: "", time: "" }); }} className="px-3 py-1.5 rounded-lg text-[11px] font-black bg-teal-600 text-white hover:bg-teal-700 cursor-pointer flex items-center gap-1"><Check size={12} />{ar ? "تمّت الجلسة" : "Done"}</button>
          ) : (
            <button type="button" onClick={() => onChange({ ...data, sessions: data.sessions.map((x) => (x.id === s.id ? { ...x, done: false } : x)) })} className="px-2.5 py-1.5 rounded-lg text-[11px] font-black border border-slate-200 text-slate-600 cursor-pointer">{ar ? "تراجع" : "Undo"}</button>
          )}
          <button type="button" title={ar ? "حذف" : "Delete"} onClick={() => onChange({ ...data, sessions: data.sessions.filter((x) => x.id !== s.id) })} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"><Trash2 size={14} /></button>
        </div>
        {doneFor === s.id && (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 bg-slate-50 rounded-xl p-3">
            <input className={`${inp} col-span-2 lg:col-span-3`} placeholder={ar ? "ما الذي حدث في الجلسة؟ (قرار القاضي / التأجيل…)" : "Outcome"} value={out.outcome} onChange={(e) => setOut({ ...out, outcome: e.target.value })} />
            <input className={inp} type="date" title={ar ? "الجلسة القادمة" : "Next date"} value={out.next} onChange={(e) => setOut({ ...out, next: e.target.value })} />
            <input className={inp} type="time" value={out.time} onChange={(e) => setOut({ ...out, time: e.target.value })} />
            <div className="col-span-2 lg:col-span-5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-500">{ar ? "حدّد تاريخ الجلسة القادمة لإضافتها تلقائيًا، وتُسجَّل النتيجة في سجل القضية." : "Next date is added automatically."}</span>
              <button type="button" onClick={() => finishSession(s)} className="px-4 py-2 rounded-xl text-xs font-black bg-teal-600 text-white cursor-pointer">{ar ? "حفظ" : "Save"}</button>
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
          <h1 className="text-xl font-black text-slate-800 flex items-center gap-2"><Scale size={20} className="text-teal-700" />{page === "cases" ? (ar ? "القضايا" : "Cases") : (ar ? "الجلسات والمواعيد" : "Hearings")}</h1>
          <p className="text-xs text-slate-500 mt-1 font-bold">{page === "cases" ? (ar ? "كل قضية بمحاميها وأتعابها وجلساتها وسجل متابعتها في مكان واحد." : "") : (ar ? "جدول يومك: المتأخر أولًا ثم اليوم والأسبوع، وسجّل نتيجة كل جلسة بضغطة." : "")}</p>
        </div>
        <div className="flex gap-2">
          {page === "cases" ? (
            <>
              <button type="button" onClick={exportCsv} className="flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 font-black px-3.5 py-2.5 rounded-xl text-xs cursor-pointer hover:bg-slate-50"><Download size={14} />{ar ? "تصدير" : "Export"}</button>
              <button type="button" onClick={() => setForm({ v: { ...emptyForm(), lawyerId: myId && lawyers.some((l) => l.id === myId) ? String(myId) : "" } })} className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white font-black px-4 py-2.5 rounded-xl text-xs cursor-pointer"><Plus size={15} />{ar ? "قضية جديدة" : "New case"}</button>
            </>
          ) : (
            <button type="button" disabled={data.cases.length === 0} onClick={() => setSf({ caseId: "", date: today(), time: "", place: "", note: "" })} className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white font-black px-4 py-2.5 rounded-xl text-xs cursor-pointer"><Plus size={15} />{ar ? "جلسة جديدة" : "New hearing"}</button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <Kpi label={ar ? "قضايا جارية" : "Active cases"} value={String(activeCases.length)} onClick={page === "cases" ? () => setSt("active") : () => onNavigate("cases")} />
        <Kpi label={ar ? "جلسات خلال 7 أيام" : "Next 7 days"} value={String(week.length)} tone="text-sky-700" onClick={() => onNavigate("sessions")} />
        <Kpi label={ar ? "جلسات تحتاج تسجيل نتيجة" : "Need outcome"} value={String(overdue.length)} tone={overdue.length ? "text-rose-600" : "text-slate-800"} alert={overdue.length > 0} onClick={() => onNavigate("sessions")} />
        <Kpi label={ar ? `أتعاب متبقية (${currency})` : "Outstanding"} value={fmt(totalDue)} tone="text-amber-700" />
      </div>

      {err && !form && !sf && <div className="text-xs font-bold text-rose-600">{err}</div>}

      {page === "cases" ? (
        <>
          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative flex-1 min-w-[200px] max-w-sm"><Search size={14} className="absolute top-1/2 -translate-y-1/2 start-3 text-slate-400" /><input className={`${inp} ps-9`} placeholder={ar ? "ابحث بالعنوان أو الموكّل أو الرقم أو الخصم…" : "Search…"} value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div className="flex gap-1 flex-wrap">
              {([["active", ar ? "الجارية" : "Active"], ["all", ar ? "الكل" : "All"], ["won", STATUS.won.ar], ["lost", STATUS.lost.ar], ["closed", STATUS.closed.ar]] as const).map(([k, l]) => (
                <button key={k} type="button" onClick={() => setSt(k as any)} className={`px-3 py-2 rounded-xl text-[11px] font-black border cursor-pointer ${st === k ? "bg-teal-600 text-white border-teal-600" : "bg-white text-slate-600 border-slate-200"}`}>{l}</button>
              ))}
            </div>
            <select className={`${inp} max-w-[190px]`} value={lw} onChange={(e) => setLw(e.target.value)}>
              <option value="all">{ar ? "كل المحامين" : "All lawyers"}</option>
              {myId && lawyers.some((l) => l.id === myId) && <option value="mine">{ar ? "قضاياي أنا" : "My cases"}</option>}
              {lawyers.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>

          <div className="space-y-2.5">
            {cases.length === 0 && <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-xs font-bold text-slate-400">{data.cases.length === 0 ? (ar ? "لا توجد قضايا بعد — ابدأ بزر «قضية جديدة»." : "No cases") : (ar ? "لا نتائج مطابقة للفلاتر." : "No matches")}</div>}
            {cases.map((c) => {
              const due = dueOf(c); const next = sessions.find((s) => s.caseId === c.id && !s.done && s.date >= t0); const late = sessions.some((s) => s.caseId === c.id && !s.done && s.date < t0);
              const open = openId === c.id; const pct = c.fee > 0 ? Math.min(100, Math.round((c.paid / c.fee) * 100)) : 0;
              return (
                <div key={c.id} className={`bg-white border rounded-2xl ${open ? "border-teal-300" : "border-slate-200"}`}>
                  <div className="p-4 flex flex-wrap items-center gap-3 cursor-pointer" onClick={() => { setOpenId(open ? null : c.id); setTab("fees"); }}>
                    <div className="min-w-0 flex-1 basis-56">
                      <div className="font-black text-sm text-slate-800 flex items-center gap-1.5">{c.priority === "high" && <Star size={13} className="text-amber-500 fill-amber-400" />}{c.no ? `${c.no} — ` : ""}{c.title}</div>
                      <div className="text-[11px] font-bold text-slate-500 mt-0.5">{c.client}{c.opponent ? ` ضد ${c.opponent}` : ""} · {c.type}{c.stage ? ` · ${c.stage}` : ""}{c.court ? ` · ${c.court}` : ""}</div>
                      <div className="text-[11px] font-bold mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                        <span className="text-slate-600">{ar ? "المحامي" : "Lawyer"}: <b className={c.lawyerName ? "text-slate-800" : "text-amber-600"}>{c.lawyerName || (ar ? "غير معيّن" : "Unassigned")}</b></span>
                        {next && <span className="text-sky-700 flex items-center gap-1"><CalendarClock size={12} />{ar ? "الجلسة القادمة" : "Next"}: {next.date}</span>}
                        {late && <span className="text-rose-600 flex items-center gap-1"><AlertTriangle size={12} />{ar ? "جلسة تحتاج نتيجة" : "Outcome needed"}</span>}
                      </div>
                    </div>
                    <div className="w-40 shrink-0">
                      <div className="flex justify-between text-[11px] font-bold"><span className="text-slate-500">{ar ? "المتبقي" : "Left"}</span><span className={due > 0 ? "text-rose-600" : "text-emerald-700"}>{fmt(due)}</span></div>
                      <div className="h-1.5 rounded-full bg-slate-100 mt-1 overflow-hidden"><div className="h-full bg-teal-500" style={{ width: `${pct}%` }} /></div>
                    </div>
                    <span className={`text-[11px] font-black rounded-lg border px-2 py-1 ${STATUS[c.status].cls}`}>{STATUS[c.status].ar}</span>
                    {open ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
                  </div>
                  {open && (
                    <div className="border-t border-slate-100 p-4 space-y-3 bg-slate-50/50 rounded-b-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <select value={c.status} onChange={(e) => patchCase(c.id, { status: e.target.value as CaseStatus })} className={`${inp} !w-auto`}>{(Object.keys(STATUS) as CaseStatus[]).map((k) => <option key={k} value={k}>{STATUS[k].ar}</option>)}</select>
                        <select value={c.lawyerId ?? ""} onChange={(e) => { const id = e.target.value ? parseInt(e.target.value) : undefined; patchCase(c.id, { lawyerId: id, lawyerName: lawyerName(id) }); }} className={`${inp} !w-auto`}><option value="">{ar ? "المحامي: غير معيّن" : "Unassigned"}</option>{lawyers.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
                        <select value={c.stage || ""} onChange={(e) => patchCase(c.id, { stage: e.target.value })} className={`${inp} !w-auto`}>{STAGES.map((x) => <option key={x}>{x}</option>)}</select>
                        <button type="button" onClick={() => patchCase(c.id, { priority: c.priority === "high" ? "normal" : "high" })} className={`px-3 py-2 rounded-xl text-[11px] font-black border cursor-pointer flex items-center gap-1 ${c.priority === "high" ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-white text-slate-600 border-slate-200"}`}><Star size={12} />{ar ? "مهمة" : "Priority"}</button>
                        <div className="ms-auto flex gap-1.5">
                          <button type="button" onClick={() => editCase(c)} className="px-3 py-2 rounded-xl text-[11px] font-black border border-slate-200 bg-white text-slate-700 cursor-pointer flex items-center gap-1"><Pencil size={12} />{ar ? "تعديل" : "Edit"}</button>
                          <button type="button" onClick={() => printStatement(c)} className="px-3 py-2 rounded-xl text-[11px] font-black border border-slate-200 bg-white text-slate-700 cursor-pointer flex items-center gap-1"><Printer size={12} />{ar ? "طباعة" : "Print"}</button>
                          <button type="button" disabled={pdfBusyId === c.id} onClick={() => downloadStatementPdf(c)} className="px-3 py-2 rounded-xl text-[11px] font-black border border-slate-200 bg-white text-slate-700 cursor-pointer flex items-center gap-1 disabled:opacity-50"><FileDown size={12} />{pdfBusyId === c.id ? (ar ? "جاري الإنشاء…" : "Generating…") : (ar ? "تحميل PDF" : "Download PDF")}</button>
                          {confirmDel === c.id ? (
                            <button type="button" onClick={() => { delCase(c.id); setConfirmDel(null); }} className="px-3 py-2 rounded-xl text-[11px] font-black bg-rose-600 text-white cursor-pointer">{ar ? "تأكيد الحذف مع جلساتها" : "Confirm"}</button>
                          ) : (
                            <button type="button" title={ar ? "حذف" : "Delete"} onClick={() => setConfirmDel(c.id)} className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 cursor-pointer"><Trash2 size={14} /></button>
                          )}
                        </div>
                      </div>
                      {c.notes && <div className="text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-xl px-3 py-2">{c.notes}</div>}
                      <div className="flex gap-1 border-b border-slate-200">
                        {([["fees", ar ? "الأتعاب والمصروفات" : "Fees"], ["hearings", ar ? "الجلسات" : "Hearings"], ["notes", ar ? "سجل المتابعة" : "Timeline"]] as const).map(([k, l]) => (
                          <button key={k} type="button" onClick={() => setTab(k)} className={`px-4 py-2 text-xs font-black border-b-2 cursor-pointer ${tab === k ? "border-teal-600 text-teal-700" : "border-transparent text-slate-500"}`}>{l}</button>
                        ))}
                      </div>
                      {tab === "fees" && (
                        <div className="grid lg:grid-cols-2 gap-3">
                          <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
                            <div className="flex justify-between text-xs font-black"><span>{ar ? "الأتعاب المتفق عليها" : "Agreed fee"}</span><span>{fmt(c.fee)} {currency}</span></div>
                            <div className="flex justify-between text-xs font-black text-emerald-700"><span>{ar ? "المحصّل" : "Paid"}</span><span>{fmt(c.paid)}</span></div>
                            {(c.payments || []).map((p) => (
                              <div key={p.id} className="flex items-center justify-between text-[11px] font-bold text-slate-600 border-t border-slate-100 pt-1.5"><span>{p.date}{p.note ? ` — ${p.note}` : ""}</span><span className="flex items-center gap-2">{fmt(p.amount)}<button type="button" onClick={() => delPayment(c, p.id)} className="text-rose-400 cursor-pointer"><X size={12} /></button></span></div>
                            ))}
                            <div className="flex gap-1.5 pt-1"><input className={inp} type="number" placeholder={ar ? "مبلغ الدفعة" : "Amount"} value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /><input className={inp} placeholder={ar ? "ملاحظة (نقدًا / تحويل)" : "Note"} value={pay.note} onChange={(e) => setPay({ ...pay, note: e.target.value })} /><button type="button" onClick={() => addPayment(c)} className="px-3 rounded-xl bg-teal-600 text-white text-xs font-black cursor-pointer shrink-0">{ar ? "تسجيل" : "Add"}</button></div>
                          </div>
                          <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
                            <div className="text-xs font-black">{ar ? "مصروفات القضية (رسوم، خبرة، ترجمة…) — تُضاف على الموكّل" : "Case costs"}</div>
                            {(c.costs || []).map((x) => (
                              <div key={x.id} className="flex items-center justify-between text-[11px] font-bold text-slate-600 border-t border-slate-100 pt-1.5"><span>{x.date} — {x.desc}</span><span className="flex items-center gap-2">{fmt(x.amount)}<button type="button" onClick={() => patchCase(c.id, { costs: (c.costs || []).filter((y) => y.id !== x.id) })} className="text-rose-400 cursor-pointer"><X size={12} /></button></span></div>
                            ))}
                            <div className="flex gap-1.5 pt-1"><input className={inp} placeholder={ar ? "البيان" : "Description"} value={cost.desc} onChange={(e) => setCost({ ...cost, desc: e.target.value })} /><input className={`${inp} max-w-[110px]`} type="number" placeholder={ar ? "المبلغ" : "Amount"} value={cost.amount} onChange={(e) => setCost({ ...cost, amount: e.target.value })} /><button type="button" onClick={() => addCost(c)} className="px-3 rounded-xl bg-slate-700 text-white text-xs font-black cursor-pointer shrink-0">{ar ? "إضافة" : "Add"}</button></div>
                            <div className="flex justify-between text-xs font-black border-t border-slate-200 pt-2"><span>{ar ? "المتبقي على الموكّل" : "Due"}</span><span className={due > 0 ? "text-rose-600" : "text-emerald-700"}>{fmt(due)} {currency}</span></div>
                          </div>
                        </div>
                      )}
                      {tab === "hearings" && (
                        <div className="space-y-2">
                          {sessions.filter((s) => s.caseId === c.id).length === 0 && <div className="text-xs font-bold text-slate-400">{ar ? "لا جلسات لهذه القضية." : "No hearings."}</div>}
                          {sessions.filter((s) => s.caseId === c.id).map((s) => sessionRow(s))}
                          <button type="button" onClick={() => setSf({ caseId: String(c.id), date: today(), time: "", place: c.court || "", note: "" })} className="px-3 py-2 rounded-xl text-xs font-black border border-slate-200 bg-white text-slate-700 cursor-pointer flex items-center gap-1"><Plus size={13} />{ar ? "جلسة جديدة لهذه القضية" : "Add hearing"}</button>
                        </div>
                      )}
                      {tab === "notes" && (
                        <div className="space-y-2">
                          <div className="flex gap-1.5"><input className={inp} placeholder={ar ? "اكتب ملاحظة أو إجراء تم (اتصال بالموكّل، تقديم مذكرة، استلام مستند…)" : "Add note"} value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addNote(c)} /><button type="button" onClick={() => addNote(c)} className="px-4 rounded-xl bg-teal-600 text-white text-xs font-black cursor-pointer shrink-0">{ar ? "إضافة" : "Add"}</button></div>
                          {(c.timeline || []).length === 0 && <div className="text-xs font-bold text-slate-400">{ar ? "لا يوجد سجل بعد." : "Empty"}</div>}
                          {(c.timeline || []).map((n) => (
                            <div key={n.id} className="flex gap-3 text-xs"><div className="w-24 shrink-0 font-black text-slate-500">{n.date}</div><div className="flex-1 font-bold text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-2 flex justify-between gap-2"><span>{n.text}</span><button type="button" onClick={() => patchCase(c.id, { timeline: (c.timeline || []).filter((y) => y.id !== n.id) })} className="text-rose-400 cursor-pointer shrink-0"><X size={12} /></button></div></div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="text-[11px] font-bold text-slate-400">{ar ? `إجمالي المحصّل على كل القضايا: ${fmt(totalPaid)} ${currency}` : ""}</div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <select className={`${inp} max-w-[200px]`} value={lw} onChange={(e) => setLw(e.target.value)}>
              <option value="all">{ar ? "كل المحامين" : "All lawyers"}</option>
              {myId && lawyers.some((l) => l.id === myId) && <option value="mine">{ar ? "جلساتي أنا" : "Mine"}</option>}
              {lawyers.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
          {(() => {
            const mine = (s: LegalSession) => (lw === "all" ? true : lw === "mine" ? lawyerOfSession(s) === myId : String(lawyerOfSession(s) ?? "") === lw);
            const L = sessions.filter(mine);
            const groups: { t: string; tone: string; list: LegalSession[] }[] = [
              { t: ar ? "متأخرة — سجّل نتيجتها" : "Overdue", tone: "text-rose-600", list: L.filter((s) => !s.done && s.date < t0) },
              { t: ar ? "اليوم" : "Today", tone: "text-teal-700", list: L.filter((s) => !s.done && s.date === t0) },
              { t: ar ? "غدًا" : "Tomorrow", tone: "text-sky-700", list: L.filter((s) => !s.done && s.date === t1) },
              { t: ar ? "خلال الأسبوع" : "This week", tone: "text-slate-700", list: L.filter((s) => !s.done && s.date > t1 && s.date <= t7) },
              { t: ar ? "لاحقًا" : "Later", tone: "text-slate-600", list: L.filter((s) => !s.done && s.date > t7) },
              { t: ar ? "المنتهية" : "Done", tone: "text-slate-400", list: L.filter((s) => s.done).reverse().slice(0, 30) }
            ];
            if (!L.length) return <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-xs font-bold text-slate-400">{data.cases.length === 0 ? (<>{ar ? "أضف قضية أولًا" : "Add a case first"} <button type="button" onClick={() => onNavigate("cases")} className="text-teal-700 underline cursor-pointer">{ar ? "اذهب للقضايا" : "Cases"}</button></>) : (ar ? "لا جلسات بعد." : "No hearings")}</div>;
            return groups.filter((g) => g.list.length).map((g) => (
              <div key={g.t} className="space-y-2">
                <h3 className={`font-black text-sm ${g.tone}`}>{g.t} ({g.list.length})</h3>
                {g.list.map((s) => sessionRow(s))}
              </div>
            ));
          })()}
        </>
      )}

      {form && (
        <div className="fixed inset-0 z-[80] bg-slate-900/40 flex items-center justify-center p-3" onClick={() => setForm(null)}>
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-5 space-y-3" onClick={(e) => e.stopPropagation()} dir={ar ? "rtl" : "ltr"}>
            <div className="flex items-center justify-between"><h3 className="font-black text-base text-slate-800">{form.id ? (ar ? "تعديل القضية" : "Edit case") : (ar ? "قضية جديدة" : "New case")}</h3><button type="button" onClick={() => setForm(null)} className="p-1.5 text-slate-400 cursor-pointer"><X size={18} /></button></div>
            <datalist id="legal-clients">{clients.map((c, i) => <option key={i} value={c.name} />)}</datalist>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="col-span-2"><label className={lbl}>{ar ? "عنوان القضية *" : "Title *"}</label><input className={inp} value={form.v.title} onChange={(e) => setForm({ ...form, v: { ...form.v, title: e.target.value } })} /></div>
              <div><label className={lbl}>{ar ? "الموكّل *" : "Client *"}</label><input list="legal-clients" className={inp} value={form.v.client} onChange={(e) => { const nm = e.target.value; const m = clients.find((c) => c.name === nm); setForm({ ...form, v: { ...form.v, client: nm, clientPhone: form.v.clientPhone || m?.phone || "" } }); }} /></div>
              <div><label className={lbl}>{ar ? "جوال الموكّل" : "Client phone"}</label><input className={inp} value={form.v.clientPhone} onChange={(e) => setForm({ ...form, v: { ...form.v, clientPhone: e.target.value } })} /></div>
              <div><label className={lbl}>{ar ? "الخصم" : "Opponent"}</label><input className={inp} value={form.v.opponent} onChange={(e) => setForm({ ...form, v: { ...form.v, opponent: e.target.value } })} /></div>
              <div><label className={lbl}>{ar ? "رقم القضية" : "Case no."}</label><input className={inp} value={form.v.no} onChange={(e) => setForm({ ...form, v: { ...form.v, no: e.target.value } })} /></div>
              <div><label className={lbl}>{ar ? "المحكمة / الجهة" : "Court"}</label><input className={inp} value={form.v.court} onChange={(e) => setForm({ ...form, v: { ...form.v, court: e.target.value } })} /></div>
              <div><label className={lbl}>{ar ? "المحامي المسؤول" : "Lawyer"}</label><LawyerPick v={form.v.lawyerId} onV={(x) => setForm({ ...form, v: { ...form.v, lawyerId: x } })} /></div>
              <div><label className={lbl}>{ar ? "نوع القضية" : "Type"}</label><select className={inp} value={form.v.type} onChange={(e) => setForm({ ...form, v: { ...form.v, type: e.target.value } })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
              <div><label className={lbl}>{ar ? "المرحلة" : "Stage"}</label><select className={inp} value={form.v.stage} onChange={(e) => setForm({ ...form, v: { ...form.v, stage: e.target.value } })}>{STAGES.map((t) => <option key={t}>{t}</option>)}</select></div>
              <div><label className={lbl}>{ar ? `الأتعاب المتفق عليها (${currency})` : "Fee"}</label><input className={inp} type="number" value={form.v.fee} onChange={(e) => setForm({ ...form, v: { ...form.v, fee: e.target.value } })} /></div>
              <div><label className={lbl}>{ar ? "تاريخ فتح القضية" : "Opened"}</label><input className={inp} type="date" value={form.v.opened} onChange={(e) => setForm({ ...form, v: { ...form.v, opened: e.target.value } })} /></div>
              <label className="flex items-center gap-2 text-xs font-black text-slate-700 cursor-pointer self-end pb-2"><input type="checkbox" checked={form.v.priority === "high"} onChange={(e) => setForm({ ...form, v: { ...form.v, priority: e.target.checked ? "high" : "normal" } })} />{ar ? "قضية مهمة (تظهر أولًا)" : "Priority"}</label>
              <div className="col-span-2"><label className={lbl}>{ar ? "ملاحظات" : "Notes"}</label><textarea rows={2} className={inp} value={form.v.notes} onChange={(e) => setForm({ ...form, v: { ...form.v, notes: e.target.value } })} /></div>
            </div>
            {err && <div className="text-xs font-bold text-rose-600">{err}</div>}
            <div className="flex justify-end gap-2 pt-1"><button type="button" onClick={() => setForm(null)} className="px-4 py-2.5 rounded-xl text-xs font-black border border-slate-200 text-slate-600 cursor-pointer">{ar ? "إلغاء" : "Cancel"}</button><button type="button" onClick={saveCase} className="px-5 py-2.5 rounded-xl text-xs font-black bg-teal-600 text-white cursor-pointer">{ar ? "حفظ القضية" : "Save"}</button></div>
          </div>
        </div>
      )}

      {sf && (
        <div className="fixed inset-0 z-[80] bg-slate-900/40 flex items-center justify-center p-3" onClick={() => setSf(null)}>
          <div className="bg-white rounded-2xl w-full max-w-lg p-5 space-y-3" onClick={(e) => e.stopPropagation()} dir={ar ? "rtl" : "ltr"}>
            <div className="flex items-center justify-between"><h3 className="font-black text-base text-slate-800">{ar ? "جلسة جديدة" : "New hearing"}</h3><button type="button" onClick={() => setSf(null)} className="p-1.5 text-slate-400 cursor-pointer"><X size={18} /></button></div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="col-span-2"><label className={lbl}>{ar ? "القضية *" : "Case *"}</label><select className={inp} value={sf.caseId} onChange={(e) => setSf({ ...sf, caseId: e.target.value })}><option value="">—</option>{data.cases.filter((c) => c.status === "open" || c.status === "pending" || String(c.id) === sf.caseId).map((c) => <option key={c.id} value={c.id}>{c.no ? c.no + " — " : ""}{c.title} ({c.client})</option>)}</select></div>
              <div><label className={lbl}>{ar ? "التاريخ *" : "Date *"}</label><input className={inp} type="date" value={sf.date} onChange={(e) => setSf({ ...sf, date: e.target.value })} /></div>
              <div><label className={lbl}>{ar ? "الوقت" : "Time"}</label><input className={inp} type="time" value={sf.time} onChange={(e) => setSf({ ...sf, time: e.target.value })} /></div>
              <div className="col-span-2"><label className={lbl}>{ar ? "القاعة / المحكمة" : "Place"}</label><input className={inp} value={sf.place} onChange={(e) => setSf({ ...sf, place: e.target.value })} /></div>
              <div className="col-span-2"><label className={lbl}>{ar ? "ملاحظة" : "Note"}</label><input className={inp} value={sf.note} onChange={(e) => setSf({ ...sf, note: e.target.value })} /></div>
            </div>
            {err && <div className="text-xs font-bold text-rose-600">{err}</div>}
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setSf(null)} className="px-4 py-2.5 rounded-xl text-xs font-black border border-slate-200 text-slate-600 cursor-pointer">{ar ? "إلغاء" : "Cancel"}</button><button type="button" onClick={addSession} className="px-5 py-2.5 rounded-xl text-xs font-black bg-teal-600 text-white cursor-pointer">{ar ? "حفظ" : "Save"}</button></div>
          </div>
        </div>
      )}
    </div>
  );
};
