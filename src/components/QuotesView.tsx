import React, { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, X, Search, Printer, MessageCircle, FileSignature, ChevronDown, ChevronUp, Pencil, FileDown, Palette, Check, Briefcase, LayoutTemplate, BookmarkPlus, Copy, Receipt } from "lucide-react";
import { QUOTE_TO_INVOICE_KEY, prefillFromQuote } from "../utils/quoteToInvoice";
import { TRADES, tradeByKey, type QTemplate } from "../utils/quoteTemplates";
import { brandFooterHtml } from "../utils/brand";
import { printHtmlDocument, renderDocTable, docStylesFor, DOC_TEMPLATES, getDocTemplate, type DocTemplate } from "../utils/printEngine";
import { downloadHtmlAsPdf, shareOrDownloadPdf, safePdfName } from "../utils/pdfExport";
import { useDocTemplate } from "../utils/docTemplateHook";
import type { BizData, Quote, QuoteItem, QuoteStatus, Project } from "../utils/bizTypes";

interface Props {
  data: BizData; onChange: (d: BizData) => void; currency: string; lang: string;
  columns: string[]; logoUrl?: string; officeName: string;
  officePhone?: string; officeEmail?: string; officeAddress?: string; officeVatNumber?: string;
  taxRate?: number;
  tradeKey: string; onTradeKey: (k: string) => void; // which trade's ready-made wording to offer
  myTemplates: QTemplate[]; onMyTemplates: (t: QTemplate[]) => void; // the owner's own saved item wording
  onNavigate?: (page: string) => void; // used to open the tax-invoice form filled from an accepted quote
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
// Quote total including VAT - matches the printed/PDF "عرض الاسعار" totals
// block exactly: subtotal minus any discount, then the office's VAT rate
// (15% by default) applied on top, so the figure shown in the list, the
// WhatsApp message and the converted project's budget all match what the
// client actually owes on the printed quote.
const quoteNet = (q: Quote) => Math.max(0, q.items.reduce((a, it) => a + it.qty * it.price, 0) - (q.discount || 0));
const quoteTotal = (q: Quote, rate = 15) => quoteNet(q) * (1 + rate / 100);
const waPhone = (p?: string) => (p || "").replace(/[^\d]/g, "").replace(/^0/, "966");

// CSS for the plain "عرض اسعار" layout - a company letterhead (logo + name +
// tax number/address) followed by the quote meta line, a bordered item
// table, and a totals block (subtotal / VAT / grand total). Modeled directly
// on the classic tax-estimate template (wkhtmltopdf-style A4 estimate) so a
// printed/PDF quote looks the same as that reference document, field for
// field - no extra "about us / scope of work" boxes. Kept separate from
// printEngine's shared docStylesFor()/.doc-hd rules so it doesn't affect any
// other document (invoices, statements) that also uses those shared classes
// - only QuotesView opts into this layout.
function quoteExtraStyles(template: DocTemplate): string {
  return `
  .qd-header{display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:16px;padding-bottom:10px;}
  .qd-header-text{text-align:right;flex:1;min-width:0;}
  .qd-company{font-size:19px;font-weight:900;color:${template.accent};line-height:1.35;}
  .qd-header-line{font-size:12px;margin-top:3px;font-weight:700;color:#334155;}
  .qd-logo-wrap{width:90px;height:90px;min-width:90px;max-width:90px;display:flex;align-items:center;justify-content:center;overflow:hidden;}
  .qd-logo-wrap img{display:block;width:auto;height:auto;max-width:90px;max-height:90px;object-fit:contain;}
  .qd-title{margin:0 0 12px;font-size:20px;font-weight:900;color:${template.accent};text-align:center;}
  .qd-rule{height:4px;border-radius:2px;background:${template.accent};margin:4px 0 16px;}
  .qd-meta{display:flex;justify-content:space-between;gap:18px;margin-bottom:16px;font-size:12.5px;font-weight:700;color:#334155;}
  .qd-meta>div{flex:1;min-width:0;text-align:right;}
  .qd-kv{margin:3px 0;}
  .qd-kv b{color:#1e293b;}
  .qd-totals{display:flex;justify-content:flex-end;margin-top:14px;}
  .qd-totals-box{width:280px;max-width:60%;border-radius:10px;overflow:hidden;border:1px solid ${template.border};box-shadow:0 1px 3px rgba(0,0,0,0.06);}
  .qd-totals-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 14px;font-size:12.5px;font-weight:700;background:#fff;border-bottom:1px solid ${template.border};}
  .qd-totals-row:last-child{border-bottom:none;}
  .qd-totals-row.grand{background:${template.accent};color:${template.headerText};font-size:14.5px;font-weight:900;padding:10px 14px;}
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

const emptyForm = (cols: string[], tradeKey?: string) => {
  const d = tradeByKey(tradeKey)?.defaults;
  return {
    client: "", clientPhone: "", clientEmail: "", project: "", location: "", date: today(), items: [newItem(cols)], discount: "", notes: "",
    aboutUs: d?.aboutUs || DEFAULT_ABOUT_US, scopeOfWork: d?.scope || DEFAULT_SCOPE, duration: d?.duration || DEFAULT_DURATION, paymentTerms: d?.payment || DEFAULT_PAYMENT_TERMS, validityDays: DEFAULT_VALIDITY_DAYS
  };
};

export const QuotesView: React.FC<Props> = ({ data, onChange, currency, lang, columns, logoUrl, officeName, officePhone, officeEmail, officeAddress, officeVatNumber, taxRate, tradeKey, onTradeKey, myTemplates, onMyTemplates, onNavigate }) => {
  const ar = lang === "ar";
  const cols = columns.length ? columns : ["البيان"];
  const [q, setQ] = useState("");
  const [st, setSt] = useState<"all" | QuoteStatus>("all");
  const [form, setForm] = useState<null | { id?: number; no?: string; v: ReturnType<typeof emptyForm> }>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [err, setErr] = useState("");
  // the dashboard's "عرض سعر جديد" shortcut lands here with the new-quote form already open
  useEffect(() => {
    try { if (sessionStorage.getItem("nx_new_quote") === "1") { sessionStorage.removeItem("nx_new_quote"); setForm({ v: emptyForm(cols, tradeKey) }); } } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [picker, setPicker] = useState<number | null>(null); // item row whose wording is being picked
  const [pickQ, setPickQ] = useState("");
  const trade = tradeByKey(tradeKey) || TRADES[TRADES.length - 1];
  const descCol = cols.find((c) => /وصف|بيان|شرح|بند|desc/i.test(c)) || cols[0];
  const otherCols = cols.filter((c) => c !== descCol);

  const quotes = useMemo(() => data.quotes.filter((x) => (st === "all" || x.status === st) && (!q || (x.client + x.no + (x.project || "")).includes(q))).sort((a, b) => b.id - a.id), [data.quotes, q, st]);
  const totalAccepted = data.quotes.filter((x) => x.status === "accepted").reduce((a, x) => a + quoteTotal(x, taxRate), 0);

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

  // Remembers every value the owner has ever typed into each free-text item
  // column (e.g. "البند") across all past quotes, so typing a few letters in
  // a cell offers the old values back via the browser's native autocomplete
  // (<datalist>) - makes repeat items ("نوافذ شتر اسباني" etc.) one click
  // instead of retyping the whole description every time.
  const colSuggestions = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const c of cols) {
      const vals = new Set<string>();
      for (const qt of data.quotes) for (const it of qt.items) { const v = it.cells[c]; if (v && v.trim()) vals.add(v.trim()); }
      map[c] = Array.from(vals).slice(0, 80);
    }
    return map;
  }, [data.quotes, cols]);

  const setRow = (i: number, patchFn: (it: QuoteItem) => QuoteItem) => { if (!form) return; const items = form.v.items.slice(); items[i] = patchFn(items[i]); setForm({ ...form, v: { ...form.v, items } }); };
  const addRow = () => { if (!form) return; setForm({ ...form, v: { ...form.v, items: [...form.v.items, newItem(cols)] } }); };
  const dupRow = (i: number) => { if (!form) return; const items = form.v.items.slice(); items.splice(i + 1, 0, { ...items[i], id: Date.now() + Math.random(), cells: { ...items[i].cells } }); setForm({ ...form, v: { ...form.v, items } }); };
  const pickTemplate = (t: QTemplate) => {
    if (picker === null) return;
    setRow(picker, (row) => ({ ...row, cells: { ...row.cells, [descCol]: t.text }, price: row.price || t.price || 0 }));
    setPicker(null); setPickQ("");
  };
  const saveAsTemplate = (i: number) => {
    const text = (form?.v.items[i]?.cells[descCol] || "").trim();
    if (!text) { alert(ar ? "اكتب وصف البند الأول، وبعدين احفظه كقالب." : "Write the item text first."); return; }
    const label = window.prompt(ar ? "اسم مختصر للقالب (بيظهر في القائمة):" : "Short template name:", text.slice(0, 30));
    if (!label || !label.trim()) return;
    onMyTemplates([{ label: label.trim(), text, price: form?.v.items[i]?.price || undefined }, ...myTemplates.filter((t) => t.text !== text)].slice(0, 100));
  };
  const delRow = (i: number) => { if (!form) return; setForm({ ...form, v: { ...form.v, items: form.v.items.filter((_, j) => j !== i) } }); };

  const [pdfBusyId, setPdfBusyId] = useState<number | null>(null);
  const [templateKey, setTemplateKey] = useDocTemplate();
  const template = getDocTemplate(templateKey);
  const [templatesOpen, setTemplatesOpen] = useState(false);

  // Plain "عرض اسعار" (tax estimate) layout matching the classic A4 estimate
  // template field-for-field: letterhead (logo + title + company name),
  // company tax number/address on one side and quote-to/number/date on the
  // other, a bordered item table, then subtotal / VAT (15%, or the office's
  // configured rate) / grand total - exactly like the reference document,
  // no extra "about us / scope of work" sections. The accent color still
  // comes from the template picker above it (teal/navy/burgundy/charcoal/
  // gold), so the design is fixed but the color is not.
  const quoteDocHtml = (x: Quote) => {
    const itemCols: string[] = Array.from(new Set(x.items.flatMap((it: QuoteItem) => Object.keys(it.cells))));
    const colFlex = (c: string, i: number) => (i === 0 || /بيان|وصف|البند/.test(c) ? 4.5 : /\(م\)|طول|عرض|ارتفاع|مقاس/.test(c) ? 1 : 1.6);
    const columns = [...itemCols.map((c, i) => ({ label: c, flex: colFlex(c, i) })), { label: ar ? "الكمية" : "Qty", flex: 1, numeric: true }, { label: ar ? "سعر الوحدة" : "Unit price", flex: 1.3, numeric: true }, { label: ar ? "المجموع" : "Total", flex: 1.3, numeric: true }];
    const rows = x.items.map((it) => [...itemCols.map((c) => it.cells[c] || ""), String(it.qty), fmt(it.price), fmt(it.qty * it.price)]);
    const subtotal = x.items.reduce((a, it) => a + it.qty * it.price, 0);
    const netAfterDiscount = Math.max(0, subtotal - (x.discount || 0));
    const rate = taxRate ?? 15;
    const vatAmount = (netAfterDiscount * rate) / 100;
    const grandTotal = netAfterDiscount + vatAmount;

    const table = renderDocTable(columns, rows, [], template);

    // Totals rendered as their own standalone box BELOW the item table
    // (not as extra grid rows inside it) - matches the classic tax-estimate
    // reference design, where the subtotal/VAT/total sit apart from the
    // item grid in their own compact, boxed block.
    const totalsRows = [
      { label: "المجموع", value: `${fmt(subtotal)} ${currency}` },
      ...(x.discount ? [{ label: "الخصم", value: `${fmt(x.discount)} ${currency}` }] : []),
      { label: `القيمة المضافة (${rate}%)`, value: `${fmt(vatAmount)} ${currency}` }
    ];
    const totals = `<div class="qd-totals"><div class="qd-totals-box">
      ${totalsRows.map((r) => `<div class="qd-totals-row"><span>${r.label}</span><span>${r.value}</span></div>`).join("")}
      <div class="qd-totals-row grand"><span>الإجمالي</span><span>${fmt(grandTotal)} ${currency}</span></div>
    </div></div>`;

    const kv = (label: string, value?: string) => value ? `<div class="qd-kv"><b>${label}:</b> ${value}</div>` : "";

    // Letterhead: company name, VAT number and address on the right, a small logo on
    // their left; the document title sits on its own line under the rule.
    const header = `<div class="qd-header">
      <div class="qd-header-text">
        ${officeName ? `<div class="qd-company">${officeName}</div>` : ""}
        ${officeVatNumber ? `<div class="qd-header-line">الرقم الضريبي: ${officeVatNumber}</div>` : ""}
        ${officeAddress ? `<div class="qd-header-line">${officeAddress}</div>` : ""}
      </div>
      ${logoUrl ? `<div class="qd-logo-wrap"><img src="${logoUrl}"></div>` : ""}
    </div>
    <div class="qd-rule"></div>
    <h1 class="qd-title">عرض الاسعار</h1>`;

    const quoteInfo = [
      kv("عرض سعر الى", [x.client, x.location].filter(Boolean).join(" — ")),
      kv("رقم عرض الاسعار", x.no),
      kv("تاريخ عرض الاسعار", x.date)
    ].join("");
    const meta = `<div class="qd-meta"><div>${quoteInfo}</div></div>`;

    const notes = x.notes ? `<div class="doc-notes"><b>${ar ? "ملاحظات" : "Notes"}:</b> ${x.notes}</div>` : "";

    const body = `${header}
      ${meta}
      ${table}
      ${totals}
      ${notes}
      ${brandFooterHtml(ar)}`;
    const styles = docStylesFor(template) + quoteExtraStyles(template);
    return { body, styles };
  };

  const printQuote = (x: Quote) => {
    const { body, styles } = quoteDocHtml(x);
    // the print title becomes the default file name of "Save as PDF": keep it English so WhatsApp shows it correctly
    printHtmlDocument(body, { title: safePdfName(quoteFileName(x)).replace(/\.pdf$/i, ""), isRtl: true, extraStyles: styles });
  };

  // Named after the CUSTOMER, not the app/store, so when the file lands on
  // WhatsApp (or anywhere else) it reads as "quote for Ahmed", not "Rawaj".
  const quoteFileName = (x: Quote) => `عرض سعر - ${(x.client || "عميل").trim()} - ${x.no}.pdf`;

  const downloadQuotePdf = async (x: Quote) => {
    const { body, styles } = quoteDocHtml(x);
    setPdfBusyId(x.id);
    const ok = await downloadHtmlAsPdf(body, quoteFileName(x), { isRtl: true, extraStyles: styles });
    setPdfBusyId(null);
    if (!ok) setErr(ar ? "تعذّر إنشاء ملف PDF، جرّب الطباعة بدلاً من ذلك" : "Could not generate PDF");
    return ok;
  };

  const sendWhatsapp = async (x: Quote) => {
    const total = quoteTotal(x, taxRate);
    const msg = `السيد/ة ${x.client}، عرض السعر رقم ${x.no}${x.project ? ` لمشروع «${x.project}»` : ""} جاهز بإجمالي ${fmt(total)} ${currency}.\n${officeName}`;
    const { body, styles } = quoteDocHtml(x);
    setPdfBusyId(x.id);
    const result = await shareOrDownloadPdf(body, quoteFileName(x), msg, { isRtl: true, extraStyles: styles });
    setPdfBusyId(null);

    if (result === "failed") { setErr(ar ? "تعذّر إنشاء ملف PDF، جرّب الطباعة بدلاً من ذلك" : "Could not generate PDF"); return; }
    if (result === "cancelled") return;

    if (result === "downloaded") {
      // The device couldn't share the file directly (desktop browser, or an
      // older WebView) - the PDF was saved to Downloads instead, so point
      // the text message to WhatsApp and let the user attach it manually.
      const phone = waPhone(x.clientPhone);
      const msgWithNote = `${msg}\n(تم تنزيل ملف عرض السعر PDF على جهازك، برجاء إرفاقه هنا يدويًا)`;
      window.open(phone ? `https://wa.me/${phone}?text=${encodeURIComponent(msgWithNote)}` : `https://wa.me/?text=${encodeURIComponent(msgWithNote)}`, "_blank");
    }
    if (x.status === "draft") patch(x.id, { status: "sent" });
  };

  // Staged workflow: a quote only becomes billable work once the customer has
  // actually accepted it. Converting creates the real project (with the
  // quote's total as its budget), which is where payments/invoicing against
  // it get tracked from then on - mirroring the accept -> payment -> invoice
  // flow used for retail quotes elsewhere in the app.
  // Accepted quote -> tax invoice: the invoice form opens already filled (customer, every item, discount),
  // the owner only picks how the customer pays and presses "issue". The quote then shows the invoice number.
  const toInvoice = (x: Quote) => {
    if (!onNavigate) return;
    if (x.convertedInvoiceNo && !window.confirm(ar ? `العرض ده اتعمله فاتورة قبل كده (${x.convertedInvoiceNo}). تعمل فاتورة تانية؟` : `Already invoiced (${x.convertedInvoiceNo}). Make another?`)) return;
    try { sessionStorage.setItem(QUOTE_TO_INVOICE_KEY, JSON.stringify(prefillFromQuote(x, cols, descCol))); } catch { /* ignore */ }
    onNavigate("credit_invoices");
  };
  const accept = (x: Quote) => {
    patch(x.id, { status: "accepted" });
    if (onNavigate && window.confirm(ar ? "تم قبول العرض ✓\nتحوّله لفاتورة ضريبية دلوقتي؟" : "Accepted ✓\nTurn it into a tax invoice now?")) toInvoice({ ...x, status: "accepted" });
  };
  const convertToProject = (x: Quote) => {
    if (x.convertedProjectId) return;
    const total = quoteTotal(x, taxRate);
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
          <button type="button" onClick={() => setForm({ v: emptyForm(cols, tradeKey) })} className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white font-black px-4 py-2.5 rounded-xl text-xs cursor-pointer"><Plus size={15} />{ar ? "عرض سعر جديد" : "New quote"}</button>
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
          const open = openId === x.id; const total = quoteTotal(x, taxRate); const itemCols: string[] = Array.from(new Set(x.items.flatMap((it: QuoteItem) => Object.keys(it.cells))));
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
                      {x.status !== "accepted" && !x.convertedProjectId && (
                        <button type="button" onClick={() => accept(x)} className="px-3 py-2 rounded-xl text-[11px] font-black bg-amber-500 text-white cursor-pointer flex items-center gap-1"><Check size={12} />{ar ? "العميل وافق ✓ قبول العرض" : "Customer approved ✓ Accept"}</button>
                      )}
                      {x.status === "accepted" && !x.convertedProjectId && (
                        <button type="button" onClick={() => convertToProject(x)} className="px-3 py-2 rounded-xl text-[11px] font-black bg-teal-700 text-white cursor-pointer flex items-center gap-1"><Briefcase size={12} />{ar ? "تحويل لمشروع" : "Convert to project"}</button>
                      )}
                      {x.convertedProjectId && (
                        <span className="px-3 py-2 rounded-xl text-[11px] font-black bg-teal-50 text-teal-700 border border-teal-200 flex items-center gap-1"><Check size={12} />{ar ? "تم تحويله لمشروع" : "Converted to project"}</span>
                      )}
                      {x.status === "accepted" && onNavigate && !x.convertedInvoiceNo && (
                        <button type="button" onClick={() => toInvoice(x)} data-quote-to-invoice className="px-3 py-2 rounded-xl text-[11px] font-black bg-indigo-600 text-white cursor-pointer flex items-center gap-1"><Receipt size={12} />{ar ? "تحويل لفاتورة ضريبية" : "Make tax invoice"}</button>
                      )}
                      {x.convertedInvoiceNo && (
                        <button type="button" onClick={() => toInvoice(x)} title={ar ? "فاتورة تانية من نفس العرض" : "Another invoice"} className="px-3 py-2 rounded-xl text-[11px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200 cursor-pointer flex items-center gap-1"><Check size={12} />{ar ? `فاتورة ${x.convertedInvoiceNo}` : `Invoice ${x.convertedInvoiceNo}`}</button>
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

            {cols.map((c, ci) => (
              <datalist key={c} id={`qds-${ci}`}>
                {(colSuggestions[c] || []).map((v) => <option key={v} value={v} />)}
              </datalist>
            ))}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="text-sm font-black text-slate-800">{ar ? "بنود العرض" : "Quote items"} <span className="text-slate-400 font-bold text-xs">({form.v.items.length})</span></div>
              <label className="flex items-center gap-1.5 text-[11px] font-black text-slate-500">{ar ? "قوالب نشاط:" : "Templates for:"}
                <select value={trade.key} onChange={(e) => onTradeKey(e.target.value)} className="bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-[11px] font-black text-slate-700">
                  {TRADES.map((t) => <option key={t.key} value={t.key}>{t.emoji} {t.ar}</option>)}
                </select>
              </label>
            </div>
            <div className="space-y-2.5" data-quote-items>
              {form.v.items.map((it, i) => (
                <div key={it.id} className="border border-slate-200 rounded-2xl p-3 bg-slate-50/60 space-y-2.5" data-quote-item>
                  <div className="flex items-center gap-1.5">
                    <span className="w-6 h-6 rounded-lg bg-teal-600 text-white text-[11px] font-black flex items-center justify-center shrink-0">{i + 1}</span>
                    <span className="text-xs font-black text-slate-700 flex-1 truncate">{ar ? "بند" : "Item"} {i + 1}</span>
                    <button type="button" onClick={() => { setPicker(i); setPickQ(""); }} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 text-[11px] font-black cursor-pointer"><LayoutTemplate size={13} />{ar ? "قوالب جاهزة" : "Templates"}</button>
                    <button type="button" onClick={() => saveAsTemplate(i)} title={ar ? "حفظ كقالب" : "Save as template"} className="p-1.5 rounded-lg text-slate-500 hover:bg-white cursor-pointer"><BookmarkPlus size={15} /></button>
                    <button type="button" onClick={() => dupRow(i)} title={ar ? "تكرار البند" : "Duplicate"} className="p-1.5 rounded-lg text-slate-500 hover:bg-white cursor-pointer"><Copy size={14} /></button>
                    {form.v.items.length > 1 && <button type="button" onClick={() => delRow(i)} title={ar ? "حذف البند" : "Delete"} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"><Trash2 size={14} /></button>}
                  </div>
                  <div>
                    <label className={lbl}>{descCol}</label>
                    <textarea rows={3} placeholder={ar ? "اكتب وصف البند أو اختار من «قوالب جاهزة»" : "Describe the item or pick a template"} className={`${inp} leading-relaxed`} value={it.cells[descCol] || ""} onChange={(e) => setRow(i, (row) => ({ ...row, cells: { ...row.cells, [descCol]: e.target.value } }))} />
                  </div>
                  {otherCols.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      {otherCols.map((c) => (
                        <div key={c}><label className={lbl}>{c}</label><input list={`qds-${cols.indexOf(c)}`} className={inp} value={it.cells[c] || ""} onChange={(e) => setRow(i, (row) => ({ ...row, cells: { ...row.cells, [c]: e.target.value } }))} /></div>
                      ))}
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-2 items-end">
                    <div><label className={lbl}>{ar ? "الكمية" : "Qty"}</label><input type="number" inputMode="decimal" className={`${inp} text-center`} value={it.qty || ""} onChange={(e) => setRow(i, (row) => ({ ...row, qty: parseFloat(e.target.value) || 0 }))} /></div>
                    <div><label className={lbl}>{ar ? `السعر (${currency})` : `Price (${currency})`}</label><input type="number" inputMode="decimal" className={`${inp} text-center`} value={it.price || ""} onChange={(e) => setRow(i, (row) => ({ ...row, price: parseFloat(e.target.value) || 0 }))} /></div>
                    <div><label className={lbl}>{ar ? "الإجمالي" : "Total"}</label><div className="bg-white border border-teal-200 rounded-xl px-3 py-2 text-xs font-black text-teal-700 text-center">{fmt(it.qty * it.price)}</div></div>
                  </div>
                </div>
              ))}
            </div>
            <button type="button" onClick={addRow} className="w-full px-3 py-2.5 rounded-xl text-xs font-black border-2 border-dashed border-teal-300 bg-teal-50/40 text-teal-700 cursor-pointer flex items-center justify-center gap-1"><Plus size={14} />{ar ? "إضافة بند" : "Add item"}</button>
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
            {picker !== null && (
              <div className="fixed inset-0 z-[90] bg-slate-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setPicker(null)}>
                <div className="bg-white w-full sm:max-w-lg max-h-[85vh] rounded-t-3xl sm:rounded-3xl flex flex-col" onClick={(e) => e.stopPropagation()} dir={ar ? "rtl" : "ltr"} data-template-picker>
                  <div className="p-4 border-b border-slate-100 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-black text-slate-800 flex items-center gap-1.5"><LayoutTemplate size={16} className="text-teal-600" />{ar ? `قوالب جاهزة — بند ${picker + 1}` : `Templates — item ${picker + 1}`}</h4>
                      <button type="button" onClick={() => setPicker(null)} aria-label={ar ? "إغلاق" : "Close"} className="p-1.5 text-slate-400 cursor-pointer"><X size={18} /></button>
                    </div>
                    <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                      {TRADES.map((t) => (
                        <button key={t.key} type="button" onClick={() => onTradeKey(t.key)} className={`shrink-0 px-2.5 py-1.5 rounded-full text-[11px] font-black border cursor-pointer ${t.key === trade.key ? "bg-teal-600 text-white border-teal-600" : "bg-white text-slate-600 border-slate-200"}`}>{t.emoji} {t.ar}</button>
                      ))}
                    </div>
                    <div className="relative"><Search size={14} className="absolute top-2.5 start-3 text-slate-400" /><input autoFocus value={pickQ} onChange={(e) => setPickQ(e.target.value)} placeholder={ar ? "ابحث في القوالب…" : "Search templates…"} className={`${inp} ps-8`} /></div>
                  </div>
                  <div className="overflow-y-auto p-3 space-y-3">
                    {[{ name: ar ? "⭐ قوالبي المحفوظة" : "⭐ My templates", items: myTemplates, mine: true }, ...trade.groups.map((g) => ({ ...g, mine: false }))].map((g) => {
                      const items = g.items.filter((t) => !pickQ || (t.label + t.text).includes(pickQ));
                      if (!items.length) return null;
                      return (
                        <div key={g.name}>
                          <div className="text-[11px] font-black text-slate-400 mb-1.5">{g.name}</div>
                          <div className="space-y-1.5">
                            {items.map((t) => (
                              <div key={t.label + t.text.slice(0, 20)} className="flex items-stretch gap-1">
                                <button type="button" onClick={() => pickTemplate(t)} className="flex-1 text-start border border-slate-200 hover:border-teal-400 hover:bg-teal-50/50 rounded-xl p-2.5 cursor-pointer">
                                  <div className="text-xs font-black text-slate-800">{t.label}{t.price ? <span className="text-teal-700 ms-1.5">{fmt(t.price)} {currency}</span> : null}</div>
                                  <div className="text-[11px] font-bold text-slate-500 mt-0.5 line-clamp-2">{t.text}</div>
                                </button>
                                {g.mine && <button type="button" onClick={() => onMyTemplates(myTemplates.filter((x) => x !== t))} title={ar ? "حذف القالب" : "Delete"} className="px-2 rounded-xl text-rose-500 hover:bg-rose-50 cursor-pointer"><Trash2 size={13} /></button>}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                    {!myTemplates.length && !pickQ && <p className="text-[11px] font-bold text-slate-400 text-center">{ar ? "💡 اكتب وصف بند بطريقتك واضغط 🔖 علشان تحفظه في «قوالبي» وتستخدمه تاني." : "Tip: save your own wording with 🔖."}</p>}
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1"><button type="button" onClick={() => setForm(null)} className="px-4 py-2.5 rounded-xl text-xs font-black border border-slate-200 text-slate-600 cursor-pointer">{ar ? "إلغاء" : "Cancel"}</button><button type="button" onClick={save} className="px-5 py-2.5 rounded-xl text-xs font-black bg-teal-600 text-white cursor-pointer">{ar ? "حفظ" : "Save"}</button></div>
          </div>
        </div>
      )}
    </div>
  );
};
