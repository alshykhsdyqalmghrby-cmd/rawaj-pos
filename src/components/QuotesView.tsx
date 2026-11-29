import React, { useMemo, useState } from "react";
import { Plus, Trash2, X, Search, Printer, MessageCircle, FileSignature, ChevronDown, ChevronUp, Pencil, FileDown, Palette, Check, Briefcase } from "lucide-react";
import { brandFooterHtml } from "../utils/brand";
import { printHtmlDocument, renderDocTable, docStylesFor, DOC_TEMPLATES, getDocTemplate, type DocTemplate } from "../utils/printEngine";
import { downloadHtmlAsPdf } from "../utils/pdfExport";
import { useDocTemplate } from "../utils/docTemplateHook";
import type { BizData, Quote, QuoteItem, QuoteStatus, Project } from "../utils/bizTypes";

interface Props {
  data: BizData; onChange: (d: BizData) => void; currency: string; lang: string;
  columns: string[]; logoUrl?: string; officeName: string;
  officePhone?: string; officeEmail?: string; officeAddress?: string; officeVatNumber?: string;
}
const fmt = (n: number) => (Number.isFinite(n) ? n : 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
const STATUS: Record<QuoteStatus, { ar: string; cls: string }> = {
  draft: { ar: "مسوّدة", cls: "bg-slate-100 text-slate-600 border-slate-200" },
  sent: { ar: "أُرسل للعميل", cls: "bg-sky-50 text-sky-700 border-sky-200" },
  accepted: { ar: "مقبول", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  rejected: { ar: "مرفوض", cls: "bg-rose-50 text-rose-700 border-rose-200" }
};
const inp = "w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-teal-500";
const lbl = "block text-[11px] font-black text-slate-500 mb-1";
const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const today = () => iso(new Date());
const newItem = (cols: string[]): QuoteItem => ({ id: Date.now() + Math.random(), cells: Object.fromEntries(cols.map((c) => [c, ""])), qty: 1, price: 0 });
const quoteTotal = (q: Quote) => Math.max(0, q.items.reduce((a, it) => a + it.qty * it.price, 0) - (q.discount || 0));
const waPhone = (p?: string) => (p || "").replace(/[^\d]/g, "").replace(/^0/, "966");

// CSS for the rich boxed quote layout (header bar, info boxes, totals, footer
// bar). Kept separate from printEngine's shared docStylesFor()/.doc-hd rules
// so it doesn't affect any other document (invoices, statements) that also
// uses those shared classes - only QuotesView opts into this layout.
function quoteExtraStyles(template: DocTemplate): string {
  return `
  .qd-header{display:flex;align-items:center;gap:16px;background:${template.accent};color:${template.headerText};padding:18px 22px;border-radius:12px 12px 0 0;}
  .qd-logo-wrap{background:#fff;border-radius:10px;padding:6px;width:56px;height:56px;min-width:56px;display:flex;align-items:center;justify-content:center;}
  .qd-logo-wrap img{max-width:100%;max-height:100%;object-fit:contain;}
  .qd-header h1{margin:0;font-size:23px;font-weight:900;}
  .qd-header-sub{font-size:12px;margin-top:5px;opacity:.92;font-weight:700;}
  .qd-row2{display:flex;gap:14px;margin-top:14px;}
  .qd-row2.qd-row2-top{margin-top:18px;}
  .qd-row2>.qd-box{flex:1;min-width:0;}
  .qd-box{border:1.5px solid ${template.border}40;border-radius:10px;padding:12px 14px;background:#fff;}
  .qd-box-full{margin-top:14px;}
  .qd-box-label{display:inline-block;background:${template.accent};color:${template.headerText};font-size:11px;font-weight:900;padding:3px 11px;border-radius:7px;margin-bottom:9px;}
  .qd-kv{font-size:12px;margin:3px 0;font-weight:700;color:#334155;}
  .qd-text{font-size:12px;line-height:1.75;color:#334155;font-weight:700;}
  .qd-footer{display:flex;flex-wrap:wrap;gap:18px;justify-content:center;background:${template.accent};color:${template.headerText};padding:10px 16px;border-radius:0 0 12px 12px;margin-top:16px;font-size:11px;font-weight:700;}
`;
}

// Sensible Arabic defaults for the professional quote layout's extra sections,
// matching the office-quote template this is modeled after - prefilled so the
// owner only has to tweak them, not write them from scratch every time.
const DEFAULT_ABOUT_US = "نقدم حلولاً احترافية بجودة عالية وتسليم في الوقت المحدد";
const DEFAULT_SCOPE = "يشمل العرض الخدمات المتفق عليها وفق متطلبات المشروع";
const DEFAULT_DURATION = "تبدأ الأعمال خلال من 7 إلى 14 يوم عمل حسب نطاق المشروع";
const DEFAULT_PAYMENT_TERMS = "دفعة مقدمة حسب الاتفاق، والرصيد عند إتمام العمل";
const DEFAULT_VALIDITY_DAYS = "30";

const emptyForm = (cols: string[]) => ({
  client: "", clientPhone: "", clientEmail: "", project: "", location: "", date: today(), items: [newItem(cols)], discount: "", notes: "",
  aboutUs: DEFAULT_ABOUT_US, scopeOfWork: DEFAULT_SCOPE, duration: DEFAULT_DURATION, paymentTerms: DEFAULT_PAYMENT_TERMS, validityDays: DEFAULT_VALIDITY_DAYS
});

export const QuotesView: React.FC<Props> = ({ data, onChange, currency, lang, columns, logoUrl, officeName, officePhone, officeEmail, officeAddress, officeVatNumber }) => {
  const ar = lang === "ar";
  const cols = columns.length ? columns : ["البيان"];
  const [q, setQ] = useState("");
  const [st, setSt] = useState<"all" | QuoteStatus>("all");
  const [form, setForm] = useState<null | { id?: number; no?: string; v: ReturnType<typeof emptyForm> }>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [err, setErr] = useState("");

  const quotes = useMemo(() => data.quotes.filter((x) => (st === "all" || x.status === st) && (!q || (x.client + x.no + (x.project || "")).includes(q))).sort((a, b) => b.id - a.id), [data.quotes, q, st]);
  const totalAccepted = data.quotes.filter((x) => x.status === "accepted").reduce((a, x) => a + quoteTotal(x), 0);

  const patch = (id: number, p: Partial<Quote>) => onChange({ ...data, quotes: data.quotes.map((x) => (x.id === id ? { ...x, ...p } : x)) });
  const del = (id: number) => { if (openId === id) setOpenId(null); onChange({ ...data, quotes: data.quotes.filter((x) => x.id !== id) }); };

  const save = () => {
    if (!form) return; const v = form.v;
    if (!v.client.trim()) { setErr(ar ? "اكتب اسم العميل" : "Client required"); return; }
    const items = v.items.filter((it: QuoteItem) => Object.values<string>(it.cells).some((c) => c.trim()) || it.qty || it.price);
    if (!items.length) { setErr(ar ? "أضف بندًا واحدًا على الأقل" : "Add at least one item"); return; }
    const base = {
      client: v.client.trim(), clientPhone: v.clientPhone.trim(), clientEmail: v.clientEmail.trim(), project: v.project.trim(), location: v.location.trim(), date: v.date, items, discount: parseFloat(v.discount) || 0, notes: v.notes.trim(),
      aboutUs: v.aboutUs.trim(), scopeOfWork: v.scopeOfWork.trim(), duration: v.duration.trim(), paymentTerms: v.paymentTerms.trim(), validityDays: parseInt(v.validityDays, 10) || 30
    };
    if (form.id) patch(form.id, base);
    else onChange({ ...data, quotes: [{ id: Date.now(), no: `Q-${(data.quotes.length + 1).toString().padStart(4, "0")}`, status: "draft", ...base }, ...data.quotes] });
    setForm(null); setErr("");
  };
  const edit = (x: Quote) => setForm({
    id: x.id, v: {
      client: x.client, clientPhone: x.clientPhone || "", clientEmail: x.clientEmail || "", project: x.project || "", location: x.location || "", date: x.date, items: x.items.map((it) => ({ ...it, cells: { ...it.cells } })), discount: String(x.discount || ""), notes: x.notes || "",
      aboutUs: x.aboutUs ?? DEFAULT_ABOUT_US, scopeOfWork: x.scopeOfWork ?? DEFAULT_SCOPE, duration: x.duration ?? DEFAULT_DURATION, paymentTerms: x.paymentTerms ?? DEFAULT_PAYMENT_TERMS, validityDays: String(x.validityDays ?? DEFAULT_VALIDITY_DAYS)
    }
  });

  const setRow = (i: number, patchFn: (it: QuoteItem) => QuoteItem) => { if (!form) return; const items = form.v.items.slice(); items[i] = patchFn(items[i]); setForm({ ...form, v: { ...form.v, items } }); };
  const addRow = () => { if (!form) return; setForm({ ...form, v: { ...form.v, items: [...form.v.items, newItem(cols)] } }); };
  const delRow = (i: number) => { if (!form) return; setForm({ ...form, v: { ...form.v, items: form.v.items.filter((_, j) => j !== i) } }); };

  const [pdfBusyId, setPdfBusyId] = useState<number | null>(null);
  const [templateKey, setTemplateKey] = useDocTemplate();
  const template = getDocTemplate(templateKey);
  const [templatesOpen, setTemplatesOpen] = useState(false);

  // Rich, boxed "professional" quote layout (header bar + بيانات العميل / نبذة
  // عنا / نطاق العمل / مدة التنفيذ / صلاحية العرض / شروط الدفع / ملاحظات boxes),
  // modeled on the printed quote template used by engineering & contracting
  // offices. The accent color comes from the same template picker above it
  // (teal/navy/burgundy/charcoal/gold), so the design is fixed but the color
  // is not.
  const quoteDocHtml = (x: Quote) => {
    const itemCols: string[] = Array.from(new Set(x.items.flatMap((it: QuoteItem) => Object.keys(it.cells))));
    const columns = [...itemCols.map((c) => ({ label: c, flex: 2 })), { label: ar ? "الكمية" : "Qty", flex: 1, numeric: true }, { label: ar ? "سعر الوحدة" : "Unit price", flex: 1.3, numeric: true }, { label: ar ? "الإجمالي" : "Total", flex: 1.3, numeric: true }];
    const rows = x.items.map((it) => [...itemCols.map((c) => it.cells[c] || ""), String(it.qty), fmt(it.price), fmt(it.qty * it.price)]);
    const labelFlex = columns.slice(0, -1).reduce((a, c) => a + (c.flex ?? 1), 0);
    const subtotal = x.items.reduce((a, it) => a + it.qty * it.price, 0);
    const total = quoteTotal(x);
    const footerRows = [
      ...(x.discount ? [
        [{ text: "الإجمالي الفرعي", flex: labelFlex }, { text: `${fmt(subtotal)} ${currency}`, flex: columns[columns.length - 1].flex }],
        [{ text: "الخصم", flex: labelFlex }, { text: `${fmt(x.discount)} ${currency}`, flex: columns[columns.length - 1].flex }]
      ] : []),
      [{ text: "الإجمالي النهائي", flex: labelFlex, grand: true }, { text: `${fmt(total)} ${currency}`, flex: columns[columns.length - 1].flex, grand: true }]
    ];
    const table = renderDocTable(columns, rows, footerRows, template);

    const box = (label: string, inner: string, extraClass = "") => `<div class="qd-box ${extraClass}"><div class="qd-box-label">${label}</div>${inner}</div>`;
    const kv = (label: string, value?: string) => value ? `<div class="qd-kv"><b>${label}:</b> ${value}</div>` : "";

    const clientBox = box("بيانات العميل", [
      kv("اسم العميل", x.client),
      kv("رقم الهاتف", x.clientPhone),
      kv("البريد الإلكتروني", x.clientEmail),
      kv("رقم عرض السعر", x.no)
    ].join(""));
    const aboutBox = box("نبذة عنا", `<div class="qd-text">${x.aboutUs || DEFAULT_ABOUT_US}</div>`);
    const scopeBox = x.scopeOfWork ? box("نطاق العمل", `<div class="qd-text">${x.scopeOfWork}${x.project ? `<br><b>المشروع:</b> ${x.project}${x.location ? " — " + x.location : ""}` : ""}</div>`, "qd-box-full") : "";
    const durationBox = box("مدة التنفيذ", `<div class="qd-text">${x.duration || DEFAULT_DURATION}</div>`);
    const validityBox = box("صلاحية العرض", `<div class="qd-text">صالح لمدة ${x.validityDays || 30} يومًا من تاريخ الإصدار (${x.date})</div>`);
    const paymentBox = box("شروط الدفع", `<div class="qd-text">${x.paymentTerms || DEFAULT_PAYMENT_TERMS}</div>`);
    const notesBox = box("ملاحظات", `<div class="qd-text">${x.notes || "لأي استفسار، يسعدنا خدمتكم"}</div>`);

    const header = `<div class="qd-header">${logoUrl ? `<div class="qd-logo-wrap"><img src="${logoUrl}"></div>` : ""}<div class="qd-header-text"><h1>عرض سعر</h1><div class="qd-header-sub">رقم العرض: ${x.no} &nbsp;&nbsp;&nbsp; التاريخ: ${x.date}</div></div></div>`;
    const contactParts = [officePhone ? `هاتف: ${officePhone}` : "", officeEmail ? `بريد: ${officeEmail}` : "", officeAddress ? `العنوان: ${officeAddress}` : "", officeVatNumber ? `الرقم الضريبي: ${officeVatNumber}` : ""].filter(Boolean);
    const footerBar = contactParts.length ? `<div class="qd-footer">${contactParts.map((p) => `<span>${p}</span>`).join("")}</div>` : "";

    const body = `${header}
      <div class="qd-row2">${clientBox}${aboutBox}</div>
      ${scopeBox}
      ${table}
      <div class="qd-row2 qd-row2-top">${durationBox}${validityBox}</div>
      <div class="qd-row2">${paymentBox}${notesBox}</div>
      ${footerBar}
      ${brandFooterHtml(ar)}`;
    const styles = docStylesFor(template) + quoteExtraStyles(template);
    return { body, styles };
  };

  const printQuote = (x: Quote) => {
    const { body, styles } = quoteDocHtml(x);
    printHtmlDocument(body, { title: `عرض سعر ${x.no}`, isRtl: true, extraStyles: styles });
  };

  const downloadQuotePdf = async (x: Quote) => {
    const { body, styles } = quoteDocHtml(x);
    setPdfBusyId(x.id);
    const ok = await downloadHtmlAsPdf(body, `عرض-سعر-${x.no}.pdf`, { isRtl: true, extraStyles: styles });
    setPdfBusyId(null);
    if (!ok) setErr(ar ? "تعذّر إنشاء ملف PDF، جرّب الطباعة بدلاً من ذلك" : "Could not generate PDF");
    return ok;
  };

  const sendWhatsapp = async (x: Quote) => {
    const total = quoteTotal(x);
    const msg = `السيد/ة ${x.client}، عرض السعر رقم ${x.no}${x.project ? ` لمشروع «${x.project}»` : ""} جاهز بإجمالي ${fmt(total)} ${currency}.\n${officeName}\n(مرفق لكم ملف العرض PDF)`;
    const phone = waPhone(x.clientPhone);
    await downloadQuotePdf(x);
    window.open(phone ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
    if (x.status === "draft") patch(x.id, { status: "sent" });
  };

  // Staged workflow: a quote only becomes billable work once the customer has
  // actually accepted it. Converting creates the real project (with the
  // quote's total as its budget), which is where payments/invoicing against
  // it get tracked from then on - mirroring the accept -> payment -> invoice
  // flow used for retail quotes elsewhere in the app.
  const convertToProject = (x: Quote) => {
    if (x.convertedProjectId) return;
    const total = quoteTotal(x);
    const newProject: Project = {
      id: Date.now(),
      no: `P-${(data.projects.length + 1).toString().padStart(4, "0")}`,
      title: x.project?.trim() || `مشروع ${x.client}`,
      client: x.client,
      clientPhone: x.clientPhone,
      location: x.location,
      type: "",
      status: "planned",
      budget: total,
      paid: 0,
      opened: today(),
      notes: x.notes
    };
    onChange({
      ...data,
      projects: [newProject, ...data.projects],
      quotes: data.quotes.map((q2) => (q2.id === x.id ? { ...q2, convertedProjectId: newProject.id } : q2))
    });
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-4" dir={ar ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-slate-800 flex items-center gap-2"><FileSignature size={20} className="text-teal-700" />{ar ? "عروض الأسعار" : "Quotes"}</h1>
          <p className="text-xs text-slate-500 mt-1 font-bold">{ar ? "اعمل العرض بأعمدتك الخاصة، اطبعه PDF، وابعته للعميل على الواتساب." : ""}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <button type="button" onClick={() => setTemplatesOpen((v) => !v)} className="flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 font-black px-3.5 py-2.5 rounded-xl text-xs cursor-pointer">
              <Palette size={14} style={{ color: template.accent }} />{ar ? `تصميم: ${template.name}` : `Design: ${template.name}`}<ChevronDown size={13} className="text-slate-400" />
            </button>
            {templatesOpen && (
              <>
                <div className="fixed inset-0 z-[70]" onClick={() => setTemplatesOpen(false)} />
                <div className="absolute z-[80] mt-1.5 end-0 bg-white border border-slate-200 rounded-xl shadow-lg p-1.5 w-52">
                  <div className="px-2 py-1.5 text-[10px] font-black text-slate-400">{ar ? "تصميم الطباعة وملف PDF" : "Print & PDF design"}</div>
                  {DOC_TEMPLATES.map((t) => (
                    <button key={t.key} type="button" onClick={() => { setTemplateKey(t.key); setTemplatesOpen(false); }} className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">
                      <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ background: t.accent }} />
                      <span className="flex-1 text-start">{t.name}</span>
                      {t.key === templateKey && <Check size={14} className="text-teal-600" />}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          <button type="button" onClick={() => setForm({ v: emptyForm(cols) })} className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white font-black px-4 py-2.5 rounded-xl text-xs cursor-pointer"><Plus size={15} />{ar ? "عرض سعر جديد" : "New quote"}</button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3"><div className="text-[11px] font-bold text-slate-500">{ar ? "عدد العروض" : "Quotes"}</div><div className="text-xl font-black text-slate-800">{data.quotes.length}</div></div>
        <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3"><div className="text-[11px] font-bold text-slate-500">{ar ? "مُرسلة" : "Sent"}</div><div className="text-xl font-black text-sky-700">{data.quotes.filter((x) => x.status === "sent").length}</div></div>
        <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3"><div className="text-[11px] font-bold text-slate-500">{ar ? "مقبولة" : "Accepted"}</div><div className="text-xl font-black text-emerald-700">{data.quotes.filter((x) => x.status === "accepted").length}</div></div>
        <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3"><div className="text-[11px] font-bold text-slate-500">{ar ? `قيمة المقبول (${currency})` : "Accepted value"}</div><div className="text-xl font-black text-teal-700">{fmt(totalAccepted)}</div></div>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px] max-w-sm"><Search size={14} className="absolute top-1/2 -translate-y-1/2 start-3 text-slate-400" /><input className={`${inp} ps-9`} placeholder={ar ? "ابحث بالعميل أو رقم العرض…" : "Search…"} value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="flex gap-1 flex-wrap">
          {(["all", "draft", "sent", "accepted", "rejected"] as const).map((k) => (
            <button key={k} type="button" onClick={() => setSt(k)} className={`px-3 py-2 rounded-xl text-[11px] font-black border cursor-pointer ${st === k ? "bg-teal-600 text-white border-teal-600" : "bg-white text-slate-600 border-slate-200"}`}>{k === "all" ? (ar ? "الكل" : "All") : STATUS[k].ar}</button>
          ))}
        </div>
      </div>

      {err && !form && <div className="text-xs font-bold text-rose-600">{err}</div>}

      <div className="space-y-2.5">
        {quotes.length === 0 && <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-xs font-bold text-slate-400">{ar ? "لا توجد عروض أسعار بعد." : "No quotes yet."}</div>}
        {quotes.map((x) => {
          const open = openId === x.id; const total = quoteTotal(x); const itemCols: string[] = Array.from(new Set(x.items.flatMap((it: QuoteItem) => Object.keys(it.cells))));
          return (
            <div key={x.id} className={`bg-white border rounded-2xl ${open ? "border-teal-300" : "border-slate-200"}`}>
              <div className="p-4 flex flex-wrap items-center gap-3 cursor-pointer" onClick={() => setOpenId(open ? null : x.id)}>
                <div className="min-w-0 flex-1">
                  <div className="font-black text-sm text-slate-800">{x.no} — {x.client}</div>
                  <div className="text-[11px] font-bold text-slate-500 mt-0.5">{x.project ? `${x.project} · ` : ""}{x.date} · {fmt(total)} {currency}</div>
                </div>
                <span className={`text-[11px] font-black rounded-lg border px-2 py-1 ${STATUS[x.status].cls}`}>{STATUS[x.status].ar}</span>
                {open ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
              </div>
              {open && (
                <div className="border-t border-slate-100 p-4 space-y-3 bg-slate-50/50 rounded-b-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <select value={x.status} onChange={(e) => patch(x.id, { status: e.target.value as QuoteStatus })} className={`${inp} !w-auto`}>{(Object.keys(STATUS) as QuoteStatus[]).map((k) => <option key={k} value={k}>{STATUS[k].ar}</option>)}</select>
                    <div className="ms-auto flex gap-1.5 flex-wrap">
                      <button type="button" onClick={() => edit(x)} className="px-3 py-2 rounded-xl text-[11px] font-black border border-slate-200 bg-white text-slate-700 cursor-pointer flex items-center gap-1"><Pencil size={12} />{ar ? "تعديل" : "Edit"}</button>
                      <button type="button" onClick={() => printQuote(x)} className="px-3 py-2 rounded-xl text-[11px] font-black border border-slate-200 bg-white text-slate-700 cursor-pointer flex items-center gap-1"><Printer size={12} />{ar ? "طباعة" : "Print"}</button>
                      <button type="button" disabled={pdfBusyId === x.id} onClick={() => downloadQuotePdf(x)} className="px-3 py-2 rounded-xl text-[11px] font-black border border-slate-200 bg-white text-slate-700 cursor-pointer flex items-center gap-1 disabled:opacity-50"><FileDown size={12} />{pdfBusyId === x.id ? (ar ? "جاري الإنشاء…" : "Generating…") : (ar ? "تحميل PDF" : "Download PDF")}</button>
                      <button type="button" disabled={pdfBusyId === x.id} onClick={() => sendWhatsapp(x)} className="px-3 py-2 rounded-xl text-[11px] font-black bg-emerald-600 text-white cursor-pointer flex items-center gap-1 disabled:opacity-50"><MessageCircle size={12} />{ar ? "إرسال واتساب" : "WhatsApp"}</button>
                      {x.status === "accepted" && !x.convertedProjectId && (
                        <button type="button" onClick={() => convertToProject(x)} className="px-3 py-2 rounded-xl text-[11px] font-black bg-teal-700 text-white cursor-pointer flex items-center gap-1"><Briefcase size={12} />{ar ? "تحويل لمشروع" : "Convert to project"}</button>
                      )}
                      {x.convertedProjectId && (
                        <span className="px-3 py-2 rounded-xl text-[11px] font-black bg-teal-50 text-teal-700 border border-teal-200 flex items-center gap-1"><Check size={12} />{ar ? "تم تحويله لمشروع" : "Converted to project"}</span>
                      )}
                      <button type="button" onClick={() => del(x.id)} className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 cursor-pointer"><Trash2 size={14} /></button>
                    </div>
                  </div>
                  <div className="overflow-x-auto"><table className="w-full text-[11px] border-collapse">
                    <thead><tr className="bg-white">{itemCols.map((c) => <th key={c} className="border border-slate-200 px-2 py-1.5 font-black text-slate-600">{c}</th>)}<th className="border border-slate-200 px-2 py-1.5 font-black text-slate-600">{ar ? "كمية" : "Qty"}</th><th className="border border-slate-200 px-2 py-1.5 font-black text-slate-600">{ar ? "السعر" : "Price"}</th><th className="border border-slate-200 px-2 py-1.5 font-black text-slate-600">{ar ? "الإجمالي" : "Total"}</th></tr></thead>
                    <tbody>{x.items.map((it) => <tr key={it.id} className="bg-white">{itemCols.map((c) => <td key={c} className="border border-slate-200 px-2 py-1.5 font-bold text-slate-700">{it.cells[c] || ""}</td>)}<td className="border border-slate-200 px-2 py-1.5 font-bold text-slate-700">{it.qty}</td><td className="border border-slate-200 px-2 py-1.5 font-bold text-slate-700">{fmt(it.price)}</td><td className="border border-slate-200 px-2 py-1.5 font-black text-slate-800">{fmt(it.qty * it.price)}</td></tr>)}</tbody>
                  </table></div>
                  <div className="flex justify-end gap-6 text-xs font-black text-slate-700">{x.discount ? <span>{ar ? "الخصم" : "Discount"}: {fmt(x.discount)}</span> : null}<span>{ar ? "الإجمالي" : "Total"}: <span className="text-teal-700">{fmt(total)} {currency}</span></span></div>
                  {x.notes && <div className="text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-xl px-3 py-2">{x.notes}</div>}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {form && (
        <div className="fixed inset-0 z-[80] bg-slate-900/40 flex items-center justify-center p-3" onClick={() => setForm(null)}>
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto p-5 space-y-3" onClick={(e) => e.stopPropagation()} dir={ar ? "rtl" : "ltr"}>
            <div className="flex items-center justify-between"><h3 className="font-black text-base text-slate-800">{form.id ? (ar ? "تعديل عرض السعر" : "Edit quote") : (ar ? "عرض سعر جديد" : "New quote")}</h3><button type="button" onClick={() => setForm(null)} className="p-1.5 text-slate-400 cursor-pointer"><X size={18} /></button></div>
            <div className="grid grid-cols-2 gap-2.5">
              <div><label className={lbl}>{ar ? "العميل *" : "Client *"}</label><input className={inp} value={form.v.client} onChange={(e) => setForm({ ...form, v: { ...form.v, client: e.target.value } })} /></div>
              <div><label className={lbl}>{ar ? "جوال العميل" : "Phone"}</label><input className={inp} value={form.v.clientPhone} onChange={(e) => setForm({ ...form, v: { ...form.v, clientPhone: e.target.value } })} /></div>
              <div><label className={lbl}>{ar ? "بريد العميل الإلكتروني" : "Client email"}</label><input className={inp} value={form.v.clientEmail} onChange={(e) => setForm({ ...form, v: { ...form.v, clientEmail: e.target.value } })} /></div>
              <div><label className={lbl}>{ar ? "اسم المشروع" : "Project"}</label><input className={inp} value={form.v.project} onChange={(e) => setForm({ ...form, v: { ...form.v, project: e.target.value } })} /></div>
              <div><label className={lbl}>{ar ? "الموقع" : "Location"}</label><input className={inp} value={form.v.location} onChange={(e) => setForm({ ...form, v: { ...form.v, location: e.target.value } })} /></div>
              <div><label className={lbl}>{ar ? "التاريخ" : "Date"}</label><input className={inp} type="date" value={form.v.date} onChange={(e) => setForm({ ...form, v: { ...form.v, date: e.target.value } })} /></div>
              <div><label className={lbl}>{ar ? `الخصم (${currency})` : "Discount"}</label><input className={inp} type="number" value={form.v.discount} onChange={(e) => setForm({ ...form, v: { ...form.v, discount: e.target.value } })} /></div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-[11px] border-collapse min-w-[560px]">
                <thead><tr className="bg-slate-50">{cols.map((c) => <th key={c} className="px-2 py-2 font-black text-slate-600 border-b border-slate-200">{c}</th>)}<th className="px-2 py-2 font-black text-slate-600 border-b border-slate-200">{ar ? "كمية" : "Qty"}</th><th className="px-2 py-2 font-black text-slate-600 border-b border-slate-200">{ar ? "السعر" : "Price"}</th><th className="px-2 py-2 border-b border-slate-200"></th></tr></thead>
                <tbody>
                  {form.v.items.map((it, i) => (
                    <tr key={it.id}>
                      {cols.map((c) => <td key={c} className="p-1 border-b border-slate-100"><input className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-bold" value={it.cells[c] || ""} onChange={(e) => setRow(i, (row) => ({ ...row, cells: { ...row.cells, [c]: e.target.value } }))} /></td>)}
                      <td className="p-1 border-b border-slate-100"><input type="number" className="w-16 bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-bold" value={it.qty} onChange={(e) => setRow(i, (row) => ({ ...row, qty: parseFloat(e.target.value) || 0 }))} /></td>
                      <td className="p-1 border-b border-slate-100"><input type="number" className="w-20 bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-bold" value={it.price} onChange={(e) => setRow(i, (row) => ({ ...row, price: parseFloat(e.target.value) || 0 }))} /></td>
                      <td className="p-1 border-b border-slate-100"><button type="button" onClick={() => delRow(i)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"><Trash2 size={13} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button type="button" onClick={addRow} className="px-3 py-2 rounded-xl text-xs font-black border border-slate-200 bg-white text-slate-700 cursor-pointer flex items-center gap-1"><Plus size={13} />{ar ? "إضافة بند" : "Add row"}</button>
            <div className="text-end text-sm font-black text-slate-700">{ar ? "الإجمالي التقديري" : "Estimated total"}: <span className="text-teal-700">{fmt(Math.max(0, form.v.items.reduce((a, it) => a + it.qty * it.price, 0) - (parseFloat(form.v.discount) || 0)))} {currency}</span></div>

            <div className="border border-slate-200 rounded-xl p-3 space-y-2.5 bg-slate-50/60">
              <div className="text-[11px] font-black text-slate-500">{ar ? "تفاصيل العرض الاحترافي (تظهر في PDF/الطباعة)" : "Professional quote details (shown in PDF/print)"}</div>
              <div><label className={lbl}>{ar ? "نبذة عنا" : "About us"}</label><textarea rows={2} className={inp} value={form.v.aboutUs} onChange={(e) => setForm({ ...form, v: { ...form.v, aboutUs: e.target.value } })} /></div>
              <div><label className={lbl}>{ar ? "نطاق العمل" : "Scope of work"}</label><textarea rows={2} className={inp} value={form.v.scopeOfWork} onChange={(e) => setForm({ ...form, v: { ...form.v, scopeOfWork: e.target.value } })} /></div>
              <div className="grid grid-cols-2 gap-2.5">
                <div><label className={lbl}>{ar ? "مدة التنفيذ" : "Execution duration"}</label><input className={inp} value={form.v.duration} onChange={(e) => setForm({ ...form, v: { ...form.v, duration: e.target.value } })} /></div>
                <div><label className={lbl}>{ar ? "صلاحية العرض (أيام)" : "Validity (days)"}</label><input type="number" className={inp} value={form.v.validityDays} onChange={(e) => setForm({ ...form, v: { ...form.v, validityDays: e.target.value } })} /></div>
              </div>
              <div><label className={lbl}>{ar ? "شروط الدفع" : "Payment terms"}</label><textarea rows={2} className={inp} value={form.v.paymentTerms} onChange={(e) => setForm({ ...form, v: { ...form.v, paymentTerms: e.target.value } })} /></div>
            </div>

            <div><label className={lbl}>{ar ? "ملاحظات" : "Notes"}</label><textarea rows={2} className={inp} value={form.v.notes} onChange={(e) => setForm({ ...form, v: { ...form.v, notes: e.target.value } })} /></div>
            {err && <div className="text-xs font-bold text-rose-600">{err}</div>}
            <div className="flex justify-end gap-2 pt-1"><button type="button" onClick={() => setForm(null)} className="px-4 py-2.5 rounded-xl text-xs font-black border border-slate-200 text-slate-600 cursor-pointer">{ar ? "إلغاء" : "Cancel"}</button><button type="button" onClick={save} className="px-5 py-2.5 rounded-xl text-xs font-black bg-teal-600 text-white cursor-pointer">{ar ? "حفظ" : "Save"}</button></div>
          </div>
        </div>
      )}
    </div>
  );
};
