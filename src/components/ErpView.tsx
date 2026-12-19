import React, { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2, Printer, Download, Check, X, Wallet, Search, AlertTriangle, CalendarClock, PackageCheck, LayoutTemplate, BookmarkPlus, Save, FileSignature } from "lucide-react";
import { TRADES, tradeByKey, defaultTradeKey, type QTemplate } from "../utils/quoteTemplates";
import { takeQuotePrefill } from "../utils/quoteToInvoice";
import type { Product, Debt, Supplier, PurchaseOrder, Employee, AttendanceLog, Sale, SaleReturn, StoreCustomer, StockTake, Settings } from "../types";
import { printClassicInvoice, sellerFromSettings, saleLines } from "../utils/classicInvoice";
import type { ErpData, DocLine, CreditInvoice, InstallmentPlan, PurchaseRequest, PurchaseReturn, StockAdjustment, AdjReason, PayrollRun, PayrollRow, LeaveRequest, LeaveType } from "../utils/erpTypes";
import { ADJ_REASON_AR, LEAVE_AR } from "../utils/erpTypes";

export type ErpPage = "credit_invoices" | "installments" | "aging" | "purchase_orders" | "purchase_returns" | "stock_adjust" | "stock_moves" | "stock_valuation" | "payroll" | "leaves";

export interface ErpActions {
  createCreditInvoice: (inv: Omit<CreditInvoice, "id" | "debtId">) => void;
  cancelCreditInvoice: (id: number) => void;
  payDebt: (debtId: number, amount: number, note: string) => void;
  receivePurchaseRequest: (pr: PurchaseRequest, paid: number) => void;
  createPurchaseReturn: (r: Omit<PurchaseReturn, "id">) => void;
  createStockAdjustment: (a: Omit<StockAdjustment, "id">) => void;
  payPayroll: (runId: number) => void;
}

interface Props {
  page: ErpPage;
  erp: ErpData;
  onErp: (fn: (e: ErpData) => ErpData) => void;
  actions: ErpActions;
  products: Product[];
  debts: Debt[];
  suppliers: Supplier[];
  purchases: PurchaseOrder[];
  employees: Employee[];
  attendance: AttendanceLog[];
  sales: Sale[];
  returns: SaleReturn[];
  stockTakes: StockTake[];
  customers: StoreCustomer[];
  currency: string;
  taxRate: number;
  priceIncludesTax: boolean;
  allowNegStock: boolean;
  storeName: string;
  vatNum?: string;
  address?: string;
  logoUrl?: string;
  lang: string;
  settings?: Settings; // seller identity for the classic A4 invoice
  onSettings?: (patch: Partial<Settings>) => void; // saves the trade, saved item wording and invoice forms
  onQuoteInvoiced?: (quoteId: number, invoiceNo: string) => void; // marks the quote an invoice was issued from
}

const fmt = (n: number) => (Number.isFinite(n) ? n : 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const r2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;
const inp = "w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-teal-500";
const btn = "rounded-xl text-xs font-black px-3 py-2 flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";
const primary = `${btn} bg-teal-600 hover:bg-teal-700 text-white`;
const ghost = `${btn} bg-white border border-slate-200 text-slate-700 hover:bg-slate-50`;
const card = "bg-white border border-slate-200 rounded-2xl";
const today = () => new Date().toISOString().slice(0, 10);
const addDays = (d: string, n: number) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const addMonths = (d: string, n: number) => { const x = new Date(d + "T12:00:00"); const day = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + n); const last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); x.setDate(Math.min(day, last)); return x.toISOString().slice(0, 10); };
const daysBetween = (a: string, b: string) => Math.round((new Date(b + "T12:00:00").getTime() - new Date(a + "T12:00:00").getTime()) / 86400000);
const nextNum = (prefix: string, list: { num: string }[]) => { const n = list.reduce((m, x) => { const k = parseInt(String(x.num).replace(/\D/g, "").slice(-6)) || 0; return Math.max(m, k); }, 0) + 1; return `${prefix}-${String(n).padStart(4, "0")}`; };

const csv = (filename: string, header: string[], rows: (string | number)[][]) => {
  const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const blob = new Blob(["﻿" + [header.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const printHtml = (title: string, body: string) => {
  const w = window.open("", "_blank", "width=900,height=750"); if (!w) return;
  w.document.write(`<html dir="rtl"><head><meta charset="utf-8"><title>${title}</title><style>
    @page{size:A4;margin:14mm}body{font-family:Tahoma,Arial;color:#0f172a;font-size:12px}
    table{width:100%;border-collapse:collapse;margin-top:10px}td,th{border:1px solid #cbd5e1;padding:6px 8px;text-align:right}th{background:#f1f5f9}
    .hd{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f766e;padding-bottom:8px;margin-bottom:10px}
    .hd img{max-height:60px}.muted{color:#64748b}.tot td{font-weight:bold}.big{font-size:18px;font-weight:bold;color:#0f766e}
    .slip{page-break-inside:avoid;border:1px solid #cbd5e1;border-radius:8px;padding:10px;margin-bottom:14px}
  </style></head><body>${body}</body></html>`);
  w.document.close(); w.focus(); setTimeout(() => w.print(), 350);
};
const esc = (s: any) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));

/** Product lines editor shared by credit invoices, purchase orders and purchase returns. */
const LinesEditor: React.FC<{ products: Product[]; lines: DocLine[]; onChange: (l: DocLine[]) => void; priceField: "price" | "cost"; ar: boolean; freeText?: boolean; onSaveLine?: (l: DocLine) => void }> = ({ products, lines, onChange, priceField, ar, freeText, onSaveLine }) => {
  const [q, setQ] = useState("");
  const live = products.filter((p) => !p.is_deleted);
  const hits = q.trim() ? live.filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()) || (p.barcode || "").includes(q.trim())).slice(0, 8) : [];
  const add = (p: Product) => {
    const ex = lines.find((l) => l.productId === p.id);
    if (ex) onChange(lines.map((l) => (l.productId === p.id ? { ...l, qty: l.qty + 1 } : l)));
    else onChange([...lines, { productId: p.id, name: p.name, qty: 1, price: priceField === "price" ? p.price : p.cost || 0, cost: p.cost || 0, unit: p.unit }]);
    setQ("");
  };
  // contracting & services: an item that isn't a stocked product ("توريد وتركيب شباك شتر")
  const addFree = (name = q.trim()) => { onChange([...lines, { productId: -(Date.now() + lines.length), name, qty: 1, price: 0, cost: 0, unit: "" }]); setQ(""); };
  const set = (i: number, patch: Partial<DocLine>) => onChange(lines.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={13} className="absolute top-2.5 start-3 text-slate-400" />
          <input className={`${inp} ps-8`} placeholder={freeText ? (ar ? "اكتب البند أو ابحث عن صنف من المخزون" : "Type an item or search stock") : (ar ? "ابحث عن صنف بالاسم أو الباركود لإضافته" : "Search product")} value={q} onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (hits[0]) add(hits[0]); else if (freeText && q.trim()) addFree(); } }} />
          {(hits.length > 0 || (freeText && q.trim())) && (
            <div className="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-64 overflow-y-auto">
              {freeText && q.trim() && <button type="button" onClick={() => addFree()} className="w-full text-start px-3 py-2 text-xs font-black text-teal-700 hover:bg-teal-50 cursor-pointer border-b border-slate-100">+ {ar ? `إضافة «${q.trim()}» كبند` : `Add "${q.trim()}"`}</button>}
              {hits.map((p) => <button key={p.id} type="button" onClick={() => add(p)} className="w-full text-start px-3 py-2 text-xs font-bold hover:bg-teal-50 flex justify-between cursor-pointer"><span>{p.emoji} {p.name}</span><span className="text-slate-400">{ar ? "متوفر" : "qty"} {p.qty} · {fmt(priceField === "price" ? p.price : p.cost || 0)}</span></button>)}
            </div>
          )}
        </div>
        {freeText && <button type="button" onClick={() => addFree("")} className="shrink-0 px-3 rounded-xl border-2 border-dashed border-teal-300 text-teal-700 text-xs font-black cursor-pointer">+ {ar ? "بند" : "Item"}</button>}
      </div>
      {lines.map((l, i) => (
        <div key={l.productId} className="border border-slate-200 rounded-xl p-2.5 space-y-2 bg-slate-50/50" data-doc-line>
          <div className="flex items-start gap-2">
            <span className="w-6 h-6 rounded-lg bg-slate-700 text-white text-[11px] font-black flex items-center justify-center shrink-0 mt-1">{i + 1}</span>
            {l.productId < 0
              ? <textarea rows={2} className={`${inp} flex-1`} placeholder={ar ? "وصف البند، مثلًا: توريد وتركيب شباك شتر" : "Item description"} value={l.name} onChange={(e) => set(i, { name: e.target.value })} />
              : <div className="flex-1 text-xs font-black text-slate-800 pt-1.5">{l.name}</div>}
            {onSaveLine && l.productId < 0 && <button type="button" title={ar ? "حفظ البند في «قوالبي»" : "Save to my templates"} aria-label={ar ? "حفظ كقالب" : "Save as template"} onClick={() => onSaveLine(l)} className="text-slate-500 p-1 cursor-pointer"><BookmarkPlus size={15} /></button>}
            <button type="button" aria-label={ar ? "حذف" : "Remove"} onClick={() => onChange(lines.filter((_, k) => k !== i))} className="text-rose-500 p-1 cursor-pointer"><X size={14} /></button>
          </div>
          {freeText && <input className={inp} placeholder={ar ? "ملاحظة تحت البند (اختياري) — مثلًا: ضمان المحرك 5 سنوات" : "Note under the item (optional)"} value={l.notes || ""} onChange={(e) => set(i, { notes: e.target.value })} />}
          <div className={`grid ${freeText ? "grid-cols-4" : "grid-cols-3"} gap-2 items-end`}>
            <label className="text-[10px] font-black text-slate-500">{ar ? "الكمية" : "Qty"}<input className={`${inp} text-center`} type="number" min="0" step="any" inputMode="decimal" value={l.qty} onChange={(e) => set(i, { qty: parseFloat(e.target.value) || 0 })} /></label>
            {freeText && <label className="text-[10px] font-black text-slate-500">{ar ? "الوحدة" : "Unit"}<input className={`${inp} text-center`} list="erp-units" placeholder={ar ? "حبة" : "pc"} value={l.unit || ""} onChange={(e) => set(i, { unit: e.target.value })} /></label>}
            <label className="text-[10px] font-black text-slate-500">{priceField === "price" ? (ar ? "السعر" : "Price") : (ar ? "التكلفة" : "Cost")}<input className={`${inp} text-center`} type="number" min="0" step="any" inputMode="decimal" value={l.price || ""} onChange={(e) => set(i, { price: parseFloat(e.target.value) || 0 })} /></label>
            <div className="text-[10px] font-black text-slate-500">{ar ? "الإجمالي" : "Total"}<div className="bg-white border border-teal-200 rounded-xl px-2 py-2 text-xs font-black text-teal-700 text-center">{fmt(l.qty * l.price)}</div></div>
          </div>
        </div>
      ))}
      {freeText && <datalist id="erp-units">{["حبة", "شباك", "م2", "م", "مط", "متر طولي", "كجم", "طن", "لتر", "كرتون", "طقم", "رحلة", "يوم", "ساعة", "دفعة", "مقطوعية"].map((u) => <option key={u} value={u} />)}</datalist>}
    </div>
  );
};

const Stat: React.FC<{ label: string; value: string; tone?: string }> = ({ label, value, tone = "text-slate-800" }) => (
  <div className={`${card} px-4 py-3`}><div className="text-[11px] font-bold text-slate-500">{label}</div><div className={`font-black ${tone}`}>{value}</div></div>
);
const Badge: React.FC<{ tone: "green" | "amber" | "red" | "slate" | "blue"; children: React.ReactNode }> = ({ tone, children }) => {
  const c = { green: "bg-emerald-50 text-emerald-700", amber: "bg-amber-50 text-amber-700", red: "bg-rose-50 text-rose-700", slate: "bg-slate-100 text-slate-600", blue: "bg-sky-50 text-sky-700" }[tone];
  return <span className={`text-[10px] font-black rounded-lg px-2 py-0.5 whitespace-nowrap ${c}`}>{children}</span>;
};

const TITLES: Record<ErpPage, [string, string]> = {
  credit_invoices: ["الفواتير الضريبية", "أصدر فاتورة ضريبية لعميلك: مدفوعة نقدًا أو تحويل أو شبكة، أو آجلة تُحصَّل دفعاتها لاحقًا. بتطلع بتصميم فاتورتك وشعارك."],
  installments: ["الأقساط", "قسّط دين العميل على دفعات شهرية أو أسبوعية وتابع المستحق والمتأخر."],
  aging: ["أعمار الديون", "المستحق على العملاء وللموردين موزّعاً حسب مدة التأخير."],
  purchase_orders: ["أوامر الشراء", "اطلب البضاعة من المورد، وعند الاستلام تتحول لفاتورة شراء ويزيد المخزون تلقائياً."],
  purchase_returns: ["مرتجعات المشتريات", "إرجاع بضاعة للمورد: ينقص المخزون، ويُخصم من رصيد المورد أو يُسترد نقداً."],
  stock_adjust: ["تسويات المخزون", "التالف والمنتهي والفقد والزيادة والاستهلاك الداخلي، مع قيمتها."],
  stock_moves: ["حركة الأصناف", "كل ما دخل وخرج من الصنف: مبيعات، مرتجعات، مشتريات، تسويات، وجرد."],
  stock_valuation: ["تقييم المخزون", "قيمة المخزون بالتكلفة وبسعر البيع، والأصناف التي تحتاج إعادة طلب."],
  payroll: ["مسير الرواتب", "رواتب الشهر لكل الموظفين: البدلات والإضافي والخصومات وخصم السلف، ثم الاعتماد والصرف وقسائم الراتب."],
  leaves: ["الإجازات", "طلبات الإجازة والموافقة عليها ورصيد الإجازة السنوية لكل موظف."]
};

export const ErpView: React.FC<Props> = (props) => {
  const { page, erp, onErp, actions, products, debts, suppliers, purchases, employees, attendance, sales, returns, stockTakes, customers, currency, taxRate, priceIncludesTax, allowNegStock, storeName, vatNum, address, logoUrl, lang } = props;
  const ar = lang === "ar";
  const cur = currency;
  const debtOf = (id: number) => debts.find((d) => d.id === id);
  const header = (title: string) => `<div class="hd"><div><div class="big">${esc(storeName)}</div><div class="muted">${esc(address || "")}${vatNum ? ` — الرقم الضريبي: ${esc(vatNum)}` : ""}</div></div>${logoUrl ? `<img src="${logoUrl}"/>` : ""}</div><h2 style="margin:4px 0">${esc(title)}</h2>`;

  /* ======================= credit invoices ======================= */
  const [ci, setCi] = useState({ customer: "", phone: "", vat: "", date: today(), due: addDays(today(), 30), discount: 0, tax: taxRate, notes: "", street: "", building: "", district: "", city: "", postal: "", payment: "cash" as NonNullable<CreditInvoice["payment"]> });
  const [ciLines, setCiLines] = useState<DocLine[]>([]);
  const [ciErr, setCiErr] = useState("");
  const [ciFilter, setCiFilter] = useState<"all" | "open" | "overdue" | "paid">("all");
  const ciCalc = useMemo(() => {
    const gross = Math.max(0, ciLines.reduce((a, l) => a + l.qty * l.price, 0) - (ci.discount || 0));
    const r = (ci.tax || 0) / 100;
    if (priceIncludesTax) { const tax = gross - gross / (1 + r); return { sub: r2(gross - tax), tax: r2(tax), total: r2(gross) }; }
    return { sub: r2(gross), tax: r2(gross * r), total: r2(gross * (1 + r)) };
  }, [ciLines, ci.discount, ci.tax, priceIncludesTax]);
  /* ---- ready wording, saved items and saved invoice forms (same library as the quotes) ---- */
  const st = props.settings;
  const tradeKey = st?.quoteTrade || defaultTradeKey(st?.storeType || "", st?.storeName || "");
  const trade = tradeByKey(tradeKey) || TRADES[TRADES.length - 1];
  const myTpl: QTemplate[] = st?.quoteMyTemplates || [];
  const invForms = st?.invoiceTemplates || [];
  const [tplOpen, setTplOpen] = useState(false);
  const [tplQ, setTplQ] = useState("");
  const freeLine = (name: string, price = 0, extra: Partial<DocLine> = {}): DocLine => ({ productId: -(Date.now() + Math.floor(Math.random() * 1e6)), name, qty: 1, price, cost: 0, unit: "", ...extra });
  const pickTpl = (t: QTemplate) => { setCiLines((ls) => [...ls, freeLine(t.text, priceIncludesTax && t.price ? r2(t.price * (1 + (ci.tax || 0) / 100)) : t.price || 0)]); setTplOpen(false); };
  const saveLineTpl = (l: DocLine) => {
    const text = l.name.trim();
    if (!text) { alert(ar ? "اكتب وصف البند الأول." : "Write the item first."); return; }
    const label = window.prompt(ar ? "اسم مختصر للقالب:" : "Short name:", text.slice(0, 30));
    if (!label || !label.trim() || !props.onSettings) return;
    props.onSettings({ quoteMyTemplates: [{ label: label.trim(), text, price: l.price || undefined }, ...myTpl.filter((t) => t.text !== text)].slice(0, 100) });
  };
  const saveInvoiceForm = () => {
    const ls = ciLines.filter((l) => l.name.trim());
    if (!ls.length) { setCiErr(ar ? "أضف بنود الفاتورة الأول، وبعدين احفظها كنموذج." : "Add items first."); return; }
    const name = window.prompt(ar ? "اسم النموذج (مثلًا: تركيب شباك شتر كامل):" : "Form name:", ls[0].name.slice(0, 30));
    if (!name || !name.trim() || !props.onSettings) return;
    const form = { id: Date.now(), name: name.trim(), notes: ci.notes.trim() || undefined, lines: ls.map((l) => ({ name: l.name.trim(), qty: l.qty, price: l.price, unit: l.unit || undefined, notes: l.notes || undefined })) };
    props.onSettings({ invoiceTemplates: [form, ...invForms.filter((f) => f.name !== form.name)].slice(0, 50) });
    setCiErr("");
  };
  const loadInvoiceForm = (id: number) => {
    const f = invForms.find((x) => x.id === id);
    if (!f) return;
    if (ciLines.length && !window.confirm(ar ? "تستبدل البنود الحالية ببنود النموذج؟" : "Replace the current items?")) return;
    setCiLines(f.lines.map((l) => freeLine(l.name, l.price, { qty: l.qty, unit: l.unit || "", notes: l.notes })));
    if (f.notes) setCi((c) => ({ ...c, notes: c.notes || f.notes! }));
  };
  const deleteInvoiceForm = (id: number) => { if (props.onSettings && window.confirm(ar ? "حذف النموذج؟" : "Delete this form?")) props.onSettings({ invoiceTemplates: invForms.filter((f) => f.id !== id) }); };

  /* ---- arriving from an accepted quote: fill the form, the owner only picks the payment and issues ---- */
  const [fromQuote, setFromQuote] = useState<{ id: number; no: string } | null>(null);
  const ciFormRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (page !== "credit_invoices") return;
    const q = takeQuotePrefill();
    if (!q) return;
    const k = 1 + (taxRate || 0) / 100;
    const inc = (n: number) => (priceIncludesTax ? r2(n * k) : n); // quotes are priced before VAT
    const c = customers.find((x) => x.name === q.customer || (!!q.phone && x.phone === q.phone));
    setCi((p) => ({ ...p, customer: q.customer, phone: q.phone || c?.phone || "", vat: c?.vatNumber || "", street: c?.street || "", building: c?.building || "", district: c?.district || "", city: c?.city || "", postal: c?.postal || "", discount: inc(q.discount || 0), notes: q.notes || "", tax: taxRate, date: today(), due: addDays(today(), 30) }));
    setCiLines(q.lines.map((l) => freeLine(l.name, inc(l.price), { qty: l.qty, unit: l.unit || "", notes: l.notes })));
    setFromQuote({ id: q.quoteId, no: q.quoteNo });
    setCiErr("");
    setTimeout(() => ciFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const saveCreditInvoice = () => {
    if (!ci.customer.trim()) return setCiErr(ar ? "اكتب اسم العميل" : "Customer required");
    const ok = ciLines.filter((l) => l.qty > 0).map((l) => ({ ...l, name: l.name.trim() }));
    if (!ok.length) return setCiErr(ar ? "أضف بندًا واحدًا على الأقل" : "Add an item");
    if (ok.some((l) => !l.name)) return setCiErr(ar ? "اكتب وصف كل بند" : "Describe every item");
    if (ok.some((l) => !(l.price > 0))) return setCiErr(ar ? "اكتب سعر كل بند" : "Price every item");
    if (!allowNegStock) {
      const short = ok.find((l) => { const p = products.find((x) => x.id === l.productId); return p && l.qty > p.qty; });
      if (short) return setCiErr(ar ? `الكمية المطلوبة من «${short.name}» أكبر من المتوفر` : `Not enough stock: ${short.name}`);
    }
    if (ci.due < ci.date) return setCiErr(ar ? "تاريخ الاستحقاق قبل تاريخ الفاتورة" : "Due date before invoice date");
    const invNum = nextNum(ci.payment === "credit" ? "CR" : "INV", erp.creditInvoices);
    actions.createCreditInvoice({ num: invNum, customer: ci.customer.trim(), phone: ci.phone.trim(), vat: ci.vat.trim(), date: ci.date, dueDate: ci.payment === "credit" ? ci.due : ci.date, payment: ci.payment, items: ok, discount: ci.discount || 0, taxRate: ci.tax || 0, ...ciCalc, notes: ci.notes.trim(), buyer: ci.vat ? { street: ci.street.trim(), building: ci.building, district: ci.district.trim(), city: ci.city.trim(), postal: ci.postal } : undefined });
    if (fromQuote) { props.onQuoteInvoiced?.(fromQuote.id, invNum); setFromQuote(null); }
    setCiLines([]); setCi({ ...ci, customer: "", phone: "", vat: "", discount: 0, notes: "" }); setCiErr("");
  };
  const ciStatus = (inv: CreditInvoice) => {
    if (inv.cancelled) return { key: "cancelled", label: ar ? "ملغاة" : "Cancelled", tone: "slate" as const, paid: 0, rem: 0 };
    const d = debtOf(inv.debtId); const paid = d ? d.paid : inv.total; const rem = r2(Math.max(0, inv.total - paid));
    if (rem <= 0.004) return { key: "paid", label: ar ? "مدفوعة" : "Paid", tone: "green" as const, paid, rem };
    if (inv.dueDate < today()) return { key: "overdue", label: ar ? `متأخرة ${daysBetween(inv.dueDate, today())} يوم` : "Overdue", tone: "red" as const, paid, rem };
    return { key: "open", label: paid > 0 ? (ar ? "مدفوعة جزئياً" : "Partial") : (ar ? "غير مدفوعة" : "Unpaid"), tone: paid > 0 ? "amber" as const : "blue" as const, paid, rem };
  };
  const printInvoice = async (inv: CreditInvoice) => {
    const st = ciStatus(inv);
    const lines = saleLines(inv.items.map((l) => ({ name: l.name, qty: l.qty, price: l.price, unit: l.unit })), priceIncludesTax, inv.taxRate).map((x, i) => ({ ...x, unit: inv.items[i].unit || (inv.items[i].productId < 0 ? "" : x.unit), notes: inv.items[i].notes ? [inv.items[i].notes!] : undefined }));
    const grossEx = lines.reduce((a, l) => a + l.qty * l.price, 0);
    const b = (inv as any).buyer as { street?: string; building?: string; district?: string; city?: string } | undefined;
    const seller = props.settings ? sellerFromSettings(props.settings) : { nameAr: storeName, vat: vatNum, address, logo: logoUrl };
    await printClassicInvoice(seller, {
      title: inv.zatca ? (inv.zatca.profile === "simplified" ? "فاتورة ضريبية مبسطة" : "فاتورة ضريبية") : inv.vat ? "فاتورة ضريبية" : "فاتورة ضريبية مبسطة",
      number: inv.zatca?.id || inv.num, date: inv.date, payment: !inv.payment || inv.payment === "credit" ? `آجل — الاستحقاق ${inv.dueDate}` : ({ cash: "نقدي", transfer: "تحويل بنكي", card: "شبكة" } as const)[inv.payment],
      customer: inv.customer, customerVat: inv.vat, customerPhone: inv.phone,
      customerAddress: b ? [b.street, b.building, b.district, b.city].filter(Boolean).join("، ") : "",
      lines, taxRate: inv.taxRate, discount: Math.max(0, r2(grossEx - inv.sub)),
      sub: inv.sub, vat: inv.tax, total: inv.total, paid: st.paid, qr: inv.zatca?.qr,
      ref: inv.notes ? `ملاحظات: ${inv.notes}` : undefined
    }, cur);
  };
  const askPay = (debtId: number, max: number, note: string) => {
    const v = window.prompt(ar ? `المبلغ المحصّل (المتبقي ${fmt(max)})` : `Amount (remaining ${fmt(max)})`, String(r2(max)));
    if (v === null) return null;
    const amt = r2(parseFloat(v.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))) || 0);
    if (amt <= 0) return null;
    if (amt > max + 0.004) { alert(ar ? "المبلغ أكبر من المتبقي" : "More than remaining"); return null; }
    actions.payDebt(debtId, amt, note);
    return amt;
  };

  /* ======================= installments ======================= */
  const openDebts = debts.filter((d) => d.type === "customer" && d.amount - d.paid > 0.004 && !erp.installmentPlans.some((p) => p.debtId === d.id && p.rows.some((r) => r.paid < r.amount - 0.004)));
  const [ip, setIp] = useState({ debtId: 0, down: 0, count: 6, every: "month" as "month" | "week", start: addMonths(today(), 1), notes: "" });
  const ipDebt = debtOf(ip.debtId);
  const ipRemaining = ipDebt ? r2(ipDebt.amount - ipDebt.paid) : 0;
  const ipPreview = useMemo(() => {
    const base = Math.max(0, ipRemaining - (ip.down || 0)); const n = Math.max(1, Math.floor(ip.count || 1));
    const each = Math.floor((base / n) * 100) / 100;
    return Array.from({ length: n }, (_, i) => ({ n: i + 1, due: ip.every === "month" ? addMonths(ip.start, i) : addDays(ip.start, 7 * i), amount: i === n - 1 ? r2(base - each * (n - 1)) : each, paid: 0 }));
  }, [ipRemaining, ip.down, ip.count, ip.every, ip.start]);
  const createPlan = () => {
    if (!ipDebt) return alert(ar ? "اختر دين العميل" : "Choose a debt");
    if ((ip.down || 0) >= ipRemaining) return alert(ar ? "الدفعة المقدمة تغطي الدين كله" : "Down payment covers all");
    if (ip.down > 0) actions.payDebt(ipDebt.id, r2(ip.down), ar ? "دفعة مقدمة لخطة تقسيط" : "Installment down payment");
    const inv = erp.creditInvoices.find((x) => x.debtId === ipDebt.id);
    const plan: InstallmentPlan = { id: Date.now(), debtId: ipDebt.id, customer: ipDebt.debtorName, phone: ipDebt.phone || inv?.phone, ref: inv?.num, total: ipRemaining, down: r2(ip.down || 0), count: ipPreview.length, every: ip.every, start: ip.start, rows: ipPreview, createdAt: new Date().toISOString(), notes: ip.notes.trim() };
    onErp((e) => ({ ...e, installmentPlans: [plan, ...e.installmentPlans] }));
    setIp({ ...ip, debtId: 0, down: 0, notes: "" });
  };
  const payInstallment = (plan: InstallmentPlan, row: number) => {
    const r = plan.rows[row]; const d = debtOf(plan.debtId); if (!d) return alert(ar ? "دين العميل المرتبط محذوف" : "Linked debt missing");
    const max = Math.min(r2(r.amount - r.paid), r2(d.amount - d.paid));
    if (max <= 0) return;
    const amt = askPay(plan.debtId, max, ar ? `القسط ${r.n} من ${plan.count}${plan.ref ? " — " + plan.ref : ""}` : `Installment ${r.n}`);
    if (amt === null) return;
    onErp((e) => ({ ...e, installmentPlans: e.installmentPlans.map((p) => (p.id !== plan.id ? p : { ...p, rows: p.rows.map((x, k) => (k === row ? { ...x, paid: r2(x.paid + amt), paidDate: today() } : x)) })) }));
  };
  const dueSoon = erp.installmentPlans.flatMap((p) => p.rows.filter((r) => r.paid < r.amount - 0.004 && r.due <= addDays(today(), 7)).map((r) => ({ p, r }))).sort((a, b) => (a.r.due < b.r.due ? -1 : 1));

  /* ======================= aging ======================= */
  const bucketOf = (ref: string) => { const late = daysBetween(ref, today()); return late <= 0 ? 0 : late <= 30 ? 1 : late <= 60 ? 2 : late <= 90 ? 3 : 4; };
  const BUCKETS = ar ? ["غير مستحق", "1-30 يوم", "31-60", "61-90", "أكثر من 90"] : ["Not due", "1-30", "31-60", "61-90", "90+"];
  const agingAR = useMemo(() => {
    const m = new Map<string, number[]>();
    for (const d of debts) {
      if (d.type !== "customer") continue; const rem = d.amount - d.paid; if (rem <= 0.004) continue;
      const ref = d.dueDate || (d.date || "").slice(0, 10); const b = bucketOf(ref);
      const row = m.get(d.debtorName) || [0, 0, 0, 0, 0]; row[b] += rem; m.set(d.debtorName, row);
    }
    return [...m.entries()].map(([name, b]) => ({ name, b, total: b.reduce((a, x) => a + x, 0) })).sort((a, b) => b.total - a.total);
  }, [debts]);
  const agingAP = useMemo(() => {
    const m = new Map<string, number[]>();
    for (const p of purchases) {
      if (!(p.balance > 0.004)) continue; const sup = suppliers.find((s) => s.id === p.suppId);
      const ref = addDays(p.date, sup?.payTerms || 0); const b = bucketOf(ref);
      const row = m.get(p.suppName) || [0, 0, 0, 0, 0]; row[b] += p.balance; m.set(p.suppName, row);
    }
    return [...m.entries()].map(([name, b]) => ({ name, b, total: b.reduce((a, x) => a + x, 0) })).sort((a, b) => b.total - a.total);
  }, [purchases, suppliers]);
  const AgingTable = ({ title, rows, file }: { title: string; rows: { name: string; b: number[]; total: number }[]; file: string }) => {
    const tot = [0, 1, 2, 3, 4].map((i) => rows.reduce((a, r) => a + r.b[i], 0)); const all = tot.reduce((a, x) => a + x, 0);
    return (
      <div className={`${card} overflow-hidden`}>
        <div className="px-4 py-2.5 bg-slate-50 flex items-center justify-between"><span className="text-xs font-black text-slate-700">{title}</span>
          <button type="button" className={ghost} onClick={() => csv(file, [ar ? "الاسم" : "Name", ...BUCKETS, ar ? "الإجمالي" : "Total"], rows.map((r) => [r.name, ...r.b.map(r2), r2(r.total)]))}><Download size={12} />Excel</button></div>
        <div className="overflow-x-auto"><table className="w-full text-xs font-bold min-w-[640px]"><thead><tr className="text-slate-500"><th className="text-start px-3 py-2">{ar ? "الاسم" : "Name"}</th>{BUCKETS.map((b) => <th key={b} className="text-end px-2">{b}</th>)}<th className="text-end px-3">{ar ? "الإجمالي" : "Total"}</th></tr></thead>
          <tbody>{rows.length === 0 && <tr><td colSpan={7} className="text-center text-slate-400 py-5">{ar ? "لا توجد مبالغ مستحقة" : "Nothing outstanding"}</td></tr>}
            {rows.map((r) => <tr key={r.name} className="border-t border-slate-100"><td className="px-3 py-1.5">{r.name}</td>{r.b.map((v, i) => <td key={i} className={`text-end px-2 ${v > 0 && i >= 3 ? "text-rose-600" : v > 0 && i >= 1 ? "text-amber-700" : ""}`}>{v ? fmt(v) : "—"}</td>)}<td className="text-end px-3 font-black">{fmt(r.total)}</td></tr>)}</tbody>
          <tfoot><tr className="border-t-2 border-slate-200 bg-slate-50 font-black"><td className="px-3 py-2">{ar ? "الإجمالي" : "Total"}</td>{tot.map((v, i) => <td key={i} className="text-end px-2">{fmt(v)}</td>)}<td className="text-end px-3">{fmt(all)}</td></tr></tfoot></table></div>
      </div>
    );
  };

  /* ======================= purchase orders ======================= */
  const [po, setPo] = useState({ suppId: 0, date: today(), expected: addDays(today(), 7), notes: "" });
  const [poLines, setPoLines] = useState<DocLine[]>([]);
  const savePO = () => {
    const sup = suppliers.find((s) => s.id === po.suppId); if (!sup) return alert(ar ? "اختر المورد" : "Choose supplier");
    const ok = poLines.filter((l) => l.qty > 0); if (!ok.length) return alert(ar ? "أضف صنفاً" : "Add an item");
    const pr: PurchaseRequest = { id: Date.now(), num: nextNum("PO", erp.purchaseRequests), suppId: sup.id, suppName: sup.name, date: po.date, expected: po.expected, items: ok.map((l) => ({ ...l, cost: l.price })), total: r2(ok.reduce((a, l) => a + l.qty * l.price, 0)), status: "draft", notes: po.notes.trim() };
    onErp((e) => ({ ...e, purchaseRequests: [pr, ...e.purchaseRequests] })); setPoLines([]); setPo({ ...po, notes: "" });
  };
  const setPrStatus = (id: number, status: PurchaseRequest["status"]) => onErp((e) => ({ ...e, purchaseRequests: e.purchaseRequests.map((p) => (p.id === id ? { ...p, status } : p)) }));
  const receivePO = (pr: PurchaseRequest) => {
    const v = window.prompt(ar ? `استلام البضاعة وتحويل الأمر لفاتورة شراء بقيمة ${fmt(pr.total)}.\nكم دفعت للمورد الآن؟ (0 = آجل)` : `Amount paid now (total ${fmt(pr.total)})`, "0");
    if (v === null) return; const paid = Math.min(pr.total, Math.max(0, parseFloat(v) || 0));
    actions.receivePurchaseRequest(pr, r2(paid));
  };
  const printPO = (pr: PurchaseRequest) => printHtml(pr.num, `${header(`أمر شراء ${pr.num}`)}<table><tr><td>المورد: <b>${esc(pr.suppName)}</b></td><td>التاريخ: ${pr.date}<br/>التسليم المتوقع: ${pr.expected || "—"}</td></tr></table>
    <table><thead><tr><th>#</th><th>الصنف</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th></tr></thead><tbody>${pr.items.map((l, i) => `<tr><td>${i + 1}</td><td>${esc(l.name)}</td><td>${l.qty}</td><td>${fmt(l.price)}</td><td>${fmt(l.qty * l.price)}</td></tr>`).join("")}</tbody></table>
    <table class="tot"><tr><td>الإجمالي</td><td>${fmt(pr.total)} ${esc(cur)}</td></tr></table>${pr.notes ? `<p>ملاحظات: ${esc(pr.notes)}</p>` : ""}<p class="muted" style="margin-top:30px">اعتماد: ____________________</p>`);

  /* ======================= purchase returns ======================= */
  const [prt, setPrt] = useState({ suppId: 0, purchaseNum: "", date: today(), settle: "credit" as "cash" | "credit", reason: "" });
  const [prtLines, setPrtLines] = useState<DocLine[]>([]);
  const suppPurchases = purchases.filter((p) => p.suppId === prt.suppId);
  const pickPurchase = (num: string) => {
    setPrt({ ...prt, purchaseNum: num });
    const p = purchases.find((x) => x.num === num && x.suppId === prt.suppId);
    if (p?.items?.length) setPrtLines(p.items.map((l) => ({ productId: l.productId, name: l.name, qty: l.qty, price: l.cost, cost: l.cost })));
  };
  const savePRT = () => {
    const sup = suppliers.find((s) => s.id === prt.suppId); if (!sup) return alert(ar ? "اختر المورد" : "Choose supplier");
    const ok = prtLines.filter((l) => l.qty > 0); if (!ok.length) return alert(ar ? "أضف الأصناف المرتجعة" : "Add items");
    const short = ok.find((l) => { const p = products.find((x) => x.id === l.productId); return p && l.qty > p.qty; });
    if (short && !window.confirm(ar ? `الكمية المرتجعة من «${short.name}» أكبر من الموجود بالمخزون. متابعة؟` : "Returned more than in stock. Continue?")) return;
    const total = r2(ok.reduce((a, l) => a + l.qty * l.price, 0));
    if (prt.settle === "credit") {
      const pur = purchases.find((x) => x.num === prt.purchaseNum && x.suppId === sup.id);
      const owed = pur ? pur.balance : purchases.filter((x) => x.suppId === sup.id).reduce((a, x) => a + x.balance, 0);
      if (total > owed + 0.004 && !window.confirm(ar ? `قيمة المرتجع (${fmt(total)}) أكبر من المستحق للمورد (${fmt(owed)}). سيُخصم المتاح فقط من الرصيد. متابعة؟` : "Return exceeds balance. Continue?")) return;
    }
    actions.createPurchaseReturn({ num: nextNum("PR", erp.purchaseReturns), suppId: sup.id, suppName: sup.name, purchaseNum: prt.purchaseNum || undefined, date: prt.date, items: ok.map((l) => ({ ...l, cost: l.price })), total, settle: prt.settle, reason: prt.reason.trim() });
    setPrtLines([]); setPrt({ ...prt, purchaseNum: "", reason: "" });
  };

  /* ======================= stock adjustments ======================= */
  const [adj, setAdj] = useState({ productId: 0, reason: "damaged" as AdjReason, qty: 1, date: today(), note: "" });
  const [adjQ, setAdjQ] = useState("");
  const adjProd = products.find((p) => p.id === adj.productId);
  const saveAdj = () => {
    if (!adjProd) return alert(ar ? "اختر الصنف" : "Choose product");
    if (!(adj.qty > 0)) return alert(ar ? "اكتب الكمية" : "Quantity required");
    const sign = adj.reason === "count_gain" ? 1 : -1;
    if (sign < 0 && adj.qty > adjProd.qty && !window.confirm(ar ? "الكمية أكبر من المتوفر، سيصبح المخزون صفراً. متابعة؟" : "More than stock. Continue?")) return;
    actions.createStockAdjustment({ date: adj.date, productId: adjProd.id, name: adjProd.name, qty: sign * adj.qty, cost: adjProd.cost || 0, reason: adj.reason, note: adj.note.trim() });
    setAdj({ ...adj, productId: 0, qty: 1, note: "" }); setAdjQ("");
  };

  /* ======================= stock moves ======================= */
  const [mvProd, setMvProd] = useState(0); const [mvQ, setMvQ] = useState(""); const [mvFrom, setMvFrom] = useState(""); const [mvTo, setMvTo] = useState("");
  const moves = useMemo(() => {
    if (!mvProd) return [] as { date: string; kind: string; ref: string; inQ: number; outQ: number }[];
    const out: { date: string; kind: string; ref: string; inQ: number; outQ: number }[] = [];
    for (const s of sales) for (const it of s.items || []) if (it.id === mvProd) out.push({ date: s.date.slice(0, 10), kind: ar ? "بيع" : "Sale", ref: s.num, inQ: 0, outQ: it.qty });
    for (const r of returns) for (const it of r.items || []) if (it.id === mvProd) out.push({ date: r.date.slice(0, 10), kind: ar ? "مرتجع مبيعات" : "Sale return", ref: r.saleNum, inQ: it.qty, outQ: 0 });
    for (const inv of erp.creditInvoices) if (!inv.cancelled) for (const it of inv.items) if (it.productId === mvProd) out.push({ date: inv.date, kind: ar ? "بيع آجل" : "Credit sale", ref: inv.num, inQ: 0, outQ: it.qty });
    for (const p of purchases) for (const it of p.items || []) if (it.productId === mvProd) out.push({ date: p.date, kind: ar ? "شراء" : "Purchase", ref: p.num, inQ: it.qty, outQ: 0 });
    for (const r of erp.purchaseReturns) for (const it of r.items) if (it.productId === mvProd) out.push({ date: r.date, kind: ar ? "مرتجع مشتريات" : "Purchase return", ref: r.num, inQ: 0, outQ: it.qty });
    for (const a of erp.stockAdjustments) if (a.productId === mvProd) out.push({ date: a.date, kind: `${ar ? "تسوية" : "Adj"}: ${ADJ_REASON_AR[a.reason]}`, ref: a.note || "", inQ: a.qty > 0 ? a.qty : 0, outQ: a.qty < 0 ? -a.qty : 0 });
    for (const st of stockTakes) for (const row of st.rows || []) if (row.id === mvProd && row.diff) out.push({ date: (st.date || "").slice(0, 10), kind: ar ? "جرد" : "Stocktake", ref: st.note || "", inQ: row.diff > 0 ? row.diff : 0, outQ: row.diff < 0 ? -row.diff : 0 });
    return out.filter((m) => !((mvFrom && m.date < mvFrom) || (mvTo && m.date > mvTo))).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }, [mvProd, sales, returns, erp, purchases, stockTakes, mvFrom, mvTo]);

  /* ======================= valuation ======================= */
  const live = products.filter((p) => !p.is_deleted);
  const valTotals = live.reduce((a, p) => { const q = Math.max(0, p.qty || 0); a.cost += q * (p.cost || 0); a.retail += q * (p.price || 0); a.units += q; return a; }, { cost: 0, retail: 0, units: 0 });
  const reorder = live.filter((p) => (p.minQty || 0) > 0 && p.qty <= (p.minQty || 0));
  const [valQ, setValQ] = useState("");

  /* ======================= payroll ======================= */
  const [month, setMonth] = useState(today().slice(0, 7));
  const run = erp.payrollRuns.find((r) => r.month === month);
  const activeEmps = employees.filter((e) => e.active !== false);
  const empAdvances = (name: string) => r2(debts.filter((d) => d.type === "employee" && d.debtorName === name && d.status !== "paid").reduce((a, d) => a + (d.amount - d.paid), 0));
  const unpaidLeaveDays = (empId: number) => erp.leaves.filter((l) => l.empId === empId && l.status === "approved" && l.type === "unpaid" && l.from.slice(0, 7) <= month && l.to.slice(0, 7) >= month).reduce((a, l) => {
    const s = l.from.slice(0, 7) < month ? `${month}-01` : l.from; const lastDay = new Date(parseInt(month.slice(0, 4)), parseInt(month.slice(5, 7)), 0).getDate(); const e2 = l.to.slice(0, 7) > month ? `${month}-${lastDay}` : l.to;
    return a + daysBetween(s, e2) + 1;
  }, 0);
  const calcNet = (r: PayrollRow) => r2(r.base + r.housing + r.transport + r.overtime + r.bonus - r.absence - r.otherDed - r.advances);
  const buildRun = () => {
    const rows: PayrollRow[] = activeEmps.map((e) => {
      const days = new Set(attendance.filter((a) => a.empId === e.id && a.type === "in" && a.time.slice(0, 7) === month).map((a) => a.time.slice(0, 10))).size;
      const base = e.monthlySalary ? e.monthlySalary : r2((e.dailySalary || 0) * days);
      const unpaid = unpaidLeaveDays(e.id);
      const absence = e.monthlySalary && unpaid ? r2((e.monthlySalary / 30) * unpaid) : 0;
      const row: PayrollRow = { empId: e.id, name: e.name, base, housing: e.housing || 0, transport: e.transport || 0, overtime: 0, bonus: 0, absence, otherDed: 0, advances: 0, net: 0, daysPresent: days };
      const gross = row.base + row.housing + row.transport - row.absence;
      row.advances = Math.min(empAdvances(e.name), Math.max(0, r2(gross)));
      row.net = calcNet(row);
      return row;
    });
    if (!rows.length) return alert(ar ? "لا يوجد موظفون نشطون" : "No active employees");
    onErp((x) => ({ ...x, payrollRuns: [{ id: Date.now(), month, rows, status: "draft", createdAt: new Date().toISOString() }, ...x.payrollRuns.filter((r) => r.month !== month)] }));
  };
  const setRow = (empId: number, patch: Partial<PayrollRow>) => onErp((x) => ({ ...x, payrollRuns: x.payrollRuns.map((r) => (r.month !== month ? r : { ...r, rows: r.rows.map((row) => { if (row.empId !== empId) return row; const n = { ...row, ...patch }; if (patch.advances !== undefined) n.advances = Math.max(0, Math.min(empAdvances(row.name), patch.advances)); n.net = calcNet(n); return n; }) })) }));
  const runTotals = run ? run.rows.reduce((a, r) => { a.gross += r.base + r.housing + r.transport + r.overtime + r.bonus; a.ded += r.absence + r.otherDed + r.advances; a.net += r.net; return a; }, { gross: 0, ded: 0, net: 0 }) : { gross: 0, ded: 0, net: 0 };
  const printSlips = (r: PayrollRun) => printHtml(`payslips-${r.month}`, r.rows.map((row) => `<div class="slip">${header(`قسيمة راتب — ${r.month}`)}<table><tr><td>الموظف: <b>${esc(row.name)}</b></td><td>أيام الحضور: ${row.daysPresent ?? "—"}</td></tr></table>
      <table><thead><tr><th>الاستحقاقات</th><th>المبلغ</th><th>الاستقطاعات</th><th>المبلغ</th></tr></thead><tbody>
      <tr><td>الراتب الأساسي</td><td>${fmt(row.base)}</td><td>غياب / إجازة بدون راتب</td><td>${fmt(row.absence)}</td></tr>
      <tr><td>بدل سكن</td><td>${fmt(row.housing)}</td><td>استقطاعات أخرى</td><td>${fmt(row.otherDed)}</td></tr>
      <tr><td>بدل نقل</td><td>${fmt(row.transport)}</td><td>خصم سلف</td><td>${fmt(row.advances)}</td></tr>
      <tr><td>عمل إضافي</td><td>${fmt(row.overtime)}</td><td></td><td></td></tr><tr><td>مكافأة</td><td>${fmt(row.bonus)}</td><td></td><td></td></tr></tbody></table>
      <table class="tot"><tr><td>صافي الراتب</td><td>${fmt(row.net)} ${esc(cur)}</td></tr></table><p class="muted">توقيع الموظف: ____________________</p></div>`).join(""));
  const printSheet = (r: PayrollRun) => printHtml(`payroll-${r.month}`, `${header(`مسير رواتب ${r.month}`)}<table><thead><tr><th>الموظف</th><th>الأساسي</th><th>سكن</th><th>نقل</th><th>إضافي</th><th>مكافأة</th><th>غياب</th><th>أخرى</th><th>سلف</th><th>الصافي</th><th>التوقيع</th></tr></thead><tbody>${r.rows.map((x) => `<tr><td>${esc(x.name)}</td><td>${fmt(x.base)}</td><td>${fmt(x.housing)}</td><td>${fmt(x.transport)}</td><td>${fmt(x.overtime)}</td><td>${fmt(x.bonus)}</td><td>${fmt(x.absence)}</td><td>${fmt(x.otherDed)}</td><td>${fmt(x.advances)}</td><td><b>${fmt(x.net)}</b></td><td></td></tr>`).join("")}</tbody></table><table class="tot"><tr><td>إجمالي الصافي</td><td>${fmt(r.rows.reduce((a, x) => a + x.net, 0))} ${esc(cur)}</td></tr></table>`);

  /* ======================= leaves ======================= */
  const [lv, setLv] = useState({ empId: 0, type: "annual" as LeaveType, from: today(), to: today(), note: "" });
  const lvDays = lv.to >= lv.from ? daysBetween(lv.from, lv.to) + 1 : 0;
  const year = today().slice(0, 4);
  const usedAnnual = (empId: number) => erp.leaves.filter((l) => l.empId === empId && l.type === "annual" && l.status === "approved" && l.from.slice(0, 4) === year).reduce((a, l) => a + l.days, 0);
  const saveLeave = () => {
    const e = employees.find((x) => x.id === lv.empId); if (!e) return alert(ar ? "اختر الموظف" : "Choose employee");
    if (lvDays <= 0) return alert(ar ? "تاريخ النهاية قبل البداية" : "Invalid dates");
    if (lv.type === "annual" && usedAnnual(e.id) + lvDays > erp.annualLeaveDays && !window.confirm(ar ? "الطلب يتجاوز رصيد الإجازة السنوية. متابعة؟" : "Exceeds balance. Continue?")) return;
    const req: LeaveRequest = { id: Date.now(), empId: e.id, empName: e.name, type: lv.type, from: lv.from, to: lv.to, days: lvDays, status: "pending", note: lv.note.trim(), createdAt: new Date().toISOString() };
    onErp((x) => ({ ...x, leaves: [req, ...x.leaves] })); setLv({ ...lv, note: "" });
  };
  const setLeave = (id: number, status: LeaveRequest["status"]) => onErp((x) => ({ ...x, leaves: x.leaves.map((l) => (l.id === id ? { ...l, status } : l)) }));
  const onLeaveToday = erp.leaves.filter((l) => l.status === "approved" && l.from <= today() && l.to >= today());

  /* ======================= render ======================= */
  const filteredCI = erp.creditInvoices.filter((inv) => { const s = ciStatus(inv).key; return ciFilter === "all" ? true : ciFilter === "open" ? s === "open" || s === "overdue" : s === ciFilter; });
  const ciTotals = erp.creditInvoices.reduce((a, inv) => { const s = ciStatus(inv); if (s.key === "open" || s.key === "overdue") a.open += s.rem; if (s.key === "overdue") a.overdue += s.rem; return a; }, { open: 0, overdue: 0 });

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-4" dir={ar ? "rtl" : "ltr"}>
      <div><h1 className="text-xl font-black text-slate-800">{TITLES[page][0]}</h1><p className="text-xs text-slate-500 mt-1">{TITLES[page][1]}</p></div>

      {page === "credit_invoices" && (<>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
          <Stat label={ar ? "متبقي على العملاء (آجل)" : "Receivable"} value={`${fmt(ciTotals.open)} ${cur}`} tone="text-sky-700" />
          <Stat label={ar ? "متأخر عن الاستحقاق" : "Overdue"} value={`${fmt(ciTotals.overdue)} ${cur}`} tone="text-rose-600" />
          <Stat label={ar ? "عدد الفواتير" : "Invoices"} value={String(erp.creditInvoices.filter((x) => !x.cancelled).length)} />
        </div>
        <div ref={ciFormRef} className={`${card} p-4 space-y-2.5 scroll-mt-4`}>
          <h3 className="font-black text-sm text-slate-800">{ar ? "فاتورة ضريبية جديدة" : "New tax invoice"}</h3>
          {fromQuote && (
            <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-200 rounded-xl px-3 py-2 text-[11px] font-black text-indigo-800" data-from-quote>
              <FileSignature size={14} className="shrink-0" />
              <span className="flex-1">{ar ? `من عرض السعر ${fromQuote.no}: العميل والبنود جاهزين. راجعهم، اختار طريقة الدفع، واضغط «إصدار الفاتورة».` : `From quote ${fromQuote.no}: check, pick the payment and issue.`}</span>
              <button type="button" aria-label={ar ? "إلغاء" : "Clear"} onClick={() => { setFromQuote(null); setCiLines([]); setCi((p) => ({ ...p, customer: "", phone: "", vat: "", discount: 0, notes: "" })); }} className="p-1 cursor-pointer"><X size={13} /></button>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1.5" data-ci-payment>
            <span className="text-[11px] font-black text-slate-500">{ar ? "طريقة الدفع:" : "Payment:"}</span>
            {([["cash", "💵 نقدي", "Cash"], ["transfer", "🏦 تحويل", "Transfer"], ["card", "💳 شبكة", "Card"], ["credit", "🧾 آجل", "Credit"]] as const).map(([k, a, e]) => (
              <button key={k} type="button" onClick={() => setCi({ ...ci, payment: k })} className={`px-3 py-1.5 rounded-xl text-xs font-black border cursor-pointer ${ci.payment === k ? "bg-teal-600 text-white border-teal-600" : "bg-white text-slate-600 border-slate-200"}`}>{ar ? a : e}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
            <input className={inp} list="erp-customers" placeholder={ar ? "اسم العميل" : "Customer"} value={ci.customer} onChange={(e) => { const c = customers.find((x) => x.name === e.target.value); setCi({ ...ci, customer: e.target.value, phone: c?.phone || ci.phone, vat: c?.vatNumber || ci.vat, street: c?.street || ci.street, building: c?.building || ci.building, district: c?.district || ci.district, city: c?.city || ci.city, postal: c?.postal || ci.postal }); }} />
            <datalist id="erp-customers">{customers.map((c) => <option key={c.id} value={c.name} />)}</datalist>
            <input className={inp} placeholder={ar ? "الجوال" : "Phone"} value={ci.phone} onChange={(e) => setCi({ ...ci, phone: e.target.value })} />
            <input className={inp} placeholder={ar ? "الرقم الضريبي للعميل" : "Customer VAT"} value={ci.vat} onChange={(e) => setCi({ ...ci, vat: e.target.value })} />
            <label className="text-[10px] font-black text-slate-500">{ar ? "التاريخ" : "Date"}<input className={inp} type="date" value={ci.date} onChange={(e) => setCi({ ...ci, date: e.target.value })} /></label>
            {ci.payment === "credit" && <label className="text-[10px] font-black text-slate-500">{ar ? "الاستحقاق" : "Due"}<input className={inp} type="date" value={ci.due} onChange={(e) => setCi({ ...ci, due: e.target.value })} /></label>}
          </div>
          {!!ci.vat && (
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 bg-slate-50 rounded-xl p-2">
              <div className="col-span-full text-[10px] font-black text-slate-500">{ar ? "العنوان الوطني للعميل — لازم للفاتورة الضريبية (B2B) عند تفعيل الفوترة الإلكترونية" : "Buyer national address"}</div>
              <input className={inp} placeholder={ar ? "الشارع" : "Street"} value={ci.street} onChange={(e) => setCi({ ...ci, street: e.target.value })} />
              <input className={inp} placeholder={ar ? "رقم المبنى" : "Building"} inputMode="numeric" maxLength={4} value={ci.building} onChange={(e) => setCi({ ...ci, building: e.target.value.replace(/\D/g, "") })} />
              <input className={inp} placeholder={ar ? "الحي" : "District"} value={ci.district} onChange={(e) => setCi({ ...ci, district: e.target.value })} />
              <input className={inp} placeholder={ar ? "المدينة" : "City"} value={ci.city} onChange={(e) => setCi({ ...ci, city: e.target.value })} />
              <input className={inp} placeholder={ar ? "الرمز البريدي" : "Postal"} inputMode="numeric" maxLength={5} value={ci.postal} onChange={(e) => setCi({ ...ci, postal: e.target.value.replace(/\D/g, "") })} />
            </div>
          )}
          {ci.payment === "credit" && <div className="flex flex-wrap gap-1.5">{[0, 15, 30, 60, 90].map((n) => <button key={n} type="button" onClick={() => setCi({ ...ci, due: addDays(ci.date, n) })} className="text-[10px] font-black bg-slate-100 rounded-lg px-2 py-1 cursor-pointer">{n === 0 ? (ar ? "نفس اليوم" : "Same day") : `${n} ${ar ? "يوم" : "days"}`}</button>)}</div>}
          <div className="flex flex-wrap items-center gap-1.5" data-invoice-templates>
            <button type="button" onClick={() => { setTplOpen(true); setTplQ(""); }} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 text-[11px] font-black cursor-pointer"><LayoutTemplate size={13} />{ar ? "قوالب جاهزة" : "Templates"}</button>
            {invForms.length > 0 && (
              <select value="" onChange={(e) => e.target.value && loadInvoiceForm(Number(e.target.value))} className={`${inp} !w-auto !py-1.5 !text-[11px]`} aria-label={ar ? "نماذج فواتيري" : "My invoice forms"}>
                <option value="">{ar ? `📁 نماذج فواتيري (${invForms.length})` : `📁 My forms (${invForms.length})`}</option>
                {invForms.map((f) => <option key={f.id} value={f.id}>{f.name} · {f.lines.length} {ar ? "بند" : "items"}</option>)}
              </select>
            )}
            {props.onSettings && <button type="button" onClick={saveInvoiceForm} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-[11px] font-black cursor-pointer"><Save size={13} />{ar ? "حفظ الفاتورة كنموذج" : "Save as form"}</button>}
          </div>
          <LinesEditor products={products} lines={ciLines} onChange={setCiLines} priceField="price" ar={ar} freeText onSaveLine={props.onSettings ? saveLineTpl : undefined} />
          {tplOpen && (
            <div className="fixed inset-0 z-[90] bg-slate-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setTplOpen(false)}>
              <div className="bg-white w-full sm:max-w-lg max-h-[85vh] rounded-t-3xl sm:rounded-3xl flex flex-col" onClick={(e) => e.stopPropagation()} dir={ar ? "rtl" : "ltr"} data-invoice-template-picker>
                <div className="p-4 border-b border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-black text-slate-800 flex items-center gap-1.5"><LayoutTemplate size={16} className="text-teal-600" />{ar ? "قوالب جاهزة — اضغط على بند يتضاف للفاتورة" : "Templates — tap to add"}</h4>
                    <button type="button" onClick={() => setTplOpen(false)} aria-label={ar ? "إغلاق" : "Close"} className="p-1.5 text-slate-400 cursor-pointer"><X size={18} /></button>
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                    {TRADES.map((t) => (
                      <button key={t.key} type="button" onClick={() => props.onSettings?.({ quoteTrade: t.key })} className={`shrink-0 px-2.5 py-1.5 rounded-full text-[11px] font-black border cursor-pointer ${t.key === trade.key ? "bg-teal-600 text-white border-teal-600" : "bg-white text-slate-600 border-slate-200"}`}>{t.emoji} {t.ar}</button>
                    ))}
                  </div>
                  <div className="relative"><Search size={14} className="absolute top-2.5 start-3 text-slate-400" /><input autoFocus value={tplQ} onChange={(e) => setTplQ(e.target.value)} placeholder={ar ? "ابحث في القوالب…" : "Search…"} className={`${inp} ps-8`} /></div>
                </div>
                <div className="overflow-y-auto p-3 space-y-3">
                  {[{ name: ar ? "⭐ قوالبي المحفوظة" : "⭐ My templates", items: myTpl, mine: true }, ...trade.groups.map((g) => ({ ...g, mine: false }))].map((g) => {
                    const items = g.items.filter((t) => !tplQ || (t.label + t.text).includes(tplQ));
                    if (!items.length) return null;
                    return (
                      <div key={g.name}>
                        <div className="text-[11px] font-black text-slate-400 mb-1.5">{g.name}</div>
                        <div className="space-y-1.5">
                          {items.map((t) => (
                            <div key={t.label + t.text.slice(0, 20)} className="flex items-stretch gap-1">
                              <button type="button" onClick={() => pickTpl(t)} className="flex-1 text-start border border-slate-200 hover:border-teal-400 hover:bg-teal-50/50 rounded-xl p-2.5 cursor-pointer">
                                <div className="text-xs font-black text-slate-800">{t.label}{t.price ? <span className="text-teal-700 ms-1.5">{fmt(t.price)} {cur}</span> : null}</div>
                                <div className="text-[11px] font-bold text-slate-500 mt-0.5 line-clamp-2">{t.text}</div>
                              </button>
                              {g.mine && props.onSettings && <button type="button" onClick={() => props.onSettings!({ quoteMyTemplates: myTpl.filter((x) => x !== t) })} title={ar ? "حذف القالب" : "Delete"} className="px-2 rounded-xl text-rose-500 hover:bg-rose-50 cursor-pointer"><Trash2 size={13} /></button>}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  {invForms.length > 0 && !tplQ && (
                    <div>
                      <div className="text-[11px] font-black text-slate-400 mb-1.5">{ar ? "📁 نماذج فواتيري (فاتورة كاملة)" : "📁 My invoice forms"}</div>
                      <div className="space-y-1.5">{invForms.map((f) => (
                        <div key={f.id} className="flex items-stretch gap-1">
                          <button type="button" onClick={() => { setTplOpen(false); loadInvoiceForm(f.id); }} className="flex-1 text-start border border-slate-200 hover:border-teal-400 rounded-xl p-2.5 cursor-pointer"><div className="text-xs font-black text-slate-800">{f.name}</div><div className="text-[11px] font-bold text-slate-500">{f.lines.length} {ar ? "بند" : "items"} · {fmt(f.lines.reduce((a, l) => a + l.qty * l.price, 0))} {cur}</div></button>
                          {props.onSettings && <button type="button" onClick={() => deleteInvoiceForm(f.id)} title={ar ? "حذف" : "Delete"} className="px-2 rounded-xl text-rose-500 hover:bg-rose-50 cursor-pointer"><Trash2 size={13} /></button>}
                        </div>
                      ))}</div>
                    </div>
                  )}
                  {!myTpl.length && !tplQ && <p className="text-[11px] font-bold text-slate-400 text-center">{ar ? "💡 اكتب بند بطريقتك واضغط 🔖 جنبه علشان يتحفظ في «قوالبي»، أو احفظ الفاتورة كلها بزرار «حفظ الفاتورة كنموذج»." : "Tip: 🔖 saves an item; “Save as form” saves the whole invoice."}</p>}
                </div>
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 items-end">
            <label className="text-[10px] font-black text-slate-500">{ar ? "خصم (مبلغ)" : "Discount"}<input className={inp} type="number" min="0" value={ci.discount || ""} onChange={(e) => setCi({ ...ci, discount: parseFloat(e.target.value) || 0 })} /></label>
            <label className="text-[10px] font-black text-slate-500">{ar ? "الضريبة %" : "VAT %"}<input className={inp} type="number" min="0" value={ci.tax} onChange={(e) => setCi({ ...ci, tax: parseFloat(e.target.value) || 0 })} /></label>
            <input className={`${inp} col-span-2`} placeholder={ar ? "ملاحظات / شروط الدفع" : "Notes"} value={ci.notes} onChange={(e) => setCi({ ...ci, notes: e.target.value })} />
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-black text-slate-700">
            <span>{ar ? "قبل الضريبة" : "Subtotal"} {fmt(ciCalc.sub)}</span><span>{ar ? "الضريبة" : "VAT"} {fmt(ciCalc.tax)}</span><span className="text-teal-700 text-sm">{ar ? "الإجمالي" : "Total"} {fmt(ciCalc.total)} {cur}</span>
            {priceIncludesTax && <span className="text-[10px] text-slate-400">{ar ? "(الأسعار شاملة الضريبة حسب الإعدادات)" : "(prices include VAT)"}</span>}
            <button type="button" onClick={saveCreditInvoice} className={`${primary} ms-auto`}><Plus size={14} />{ar ? (ci.payment === "credit" ? "حفظ الفاتورة الآجلة" : "إصدار الفاتورة") : "Save"}</button>
          </div>
          {ciErr && <div className="text-xs font-bold text-rose-600">{ciErr}</div>}
        </div>
        <div className="flex flex-wrap gap-1.5">{(["open", "overdue", "paid", "all"] as const).map((k) => <button key={k} type="button" onClick={() => setCiFilter(k)} className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer ${ciFilter === k ? "bg-slate-800 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>{{ open: ar ? "المفتوحة" : "Open", overdue: ar ? "المتأخرة" : "Overdue", paid: ar ? "المدفوعة" : "Paid", all: ar ? "الكل" : "All" }[k]}</button>)}</div>
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full text-xs font-bold min-w-[760px]"><thead><tr className="bg-slate-50 text-slate-500"><th className="text-start px-3 py-2">{ar ? "الرقم" : "No."}</th><th className="text-start">{ar ? "العميل" : "Customer"}</th><th>{ar ? "التاريخ" : "Date"}</th><th>{ar ? "الاستحقاق" : "Due"}</th><th className="text-end">{ar ? "الإجمالي" : "Total"}</th><th className="text-end">{ar ? "المتبقي" : "Left"}</th><th>{ar ? "الحالة" : "Status"}</th><th /></tr></thead>
            <tbody>{filteredCI.length === 0 && <tr><td colSpan={8} className="text-center text-slate-400 py-6">{ar ? "لا توجد فواتير" : "No invoices"}</td></tr>}
              {filteredCI.map((inv) => { const s = ciStatus(inv); return (
                <tr key={inv.id} className="border-t border-slate-100"><td className="px-3 py-2 font-mono">{inv.num}</td><td>{inv.customer}</td><td className="text-center">{inv.date}</td><td className="text-center">{inv.dueDate}</td><td className="text-end">{fmt(inv.total)}</td><td className="text-end">{fmt(s.rem)}</td><td className="text-center"><Badge tone={s.tone}>{s.label}</Badge></td>
                  <td className="px-2"><div className="flex gap-1 justify-end">
                    {(s.key === "open" || s.key === "overdue") && <button type="button" title={ar ? "تحصيل دفعة" : "Collect"} onClick={() => askPay(inv.debtId, s.rem, ar ? `دفعة على الفاتورة الآجلة ${inv.num}` : `Payment ${inv.num}`)} className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 cursor-pointer"><Wallet size={13} /></button>}
                    <button type="button" title={ar ? "طباعة" : "Print"} onClick={() => printInvoice(inv)} className="p-1.5 rounded-lg bg-slate-100 text-slate-600 cursor-pointer"><Printer size={13} /></button>
                    {!inv.cancelled && s.paid <= 0 && <button type="button" title={ar ? "إلغاء الفاتورة وإرجاع المخزون" : "Cancel"} onClick={() => { if (window.confirm(ar ? "إلغاء الفاتورة؟ ستعود الكميات للمخزون ويُحذف الدين." : "Cancel invoice?")) actions.cancelCreditInvoice(inv.id); }} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><X size={13} /></button>}
                  </div></td></tr>); })}
            </tbody></table>
        </div>
      </>)}

      {page === "installments" && (<>
        {dueSoon.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 space-y-1">
            <div className="text-xs font-black text-amber-800 flex items-center gap-1"><CalendarClock size={14} />{ar ? "أقساط مستحقة خلال 7 أيام أو متأخرة" : "Due within 7 days or overdue"}</div>
            {dueSoon.slice(0, 12).map(({ p, r }) => <div key={`${p.id}-${r.n}`} className="text-[11px] font-bold text-amber-900 flex gap-2"><span className={r.due < today() ? "text-rose-600" : ""}>{r.due}</span><span>{p.customer}</span><span>{ar ? `القسط ${r.n}` : `#${r.n}`}</span><span className="ms-auto">{fmt(r.amount - r.paid)} {cur}</span></div>)}
          </div>
        )}
        <div className={`${card} p-4 space-y-2.5`}>
          <h3 className="font-black text-sm text-slate-800">{ar ? "خطة تقسيط جديدة" : "New installment plan"}</h3>
          {openDebts.length === 0 ? <div className="text-xs font-bold text-slate-400">{ar ? "لا توجد ديون عملاء مفتوحة بدون خطة. أنشئ فاتورة آجلة أو دين عميل أولاً." : "No open customer debts."}</div> : (<>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 items-end">
              <label className="text-[10px] font-black text-slate-500 col-span-2">{ar ? "دين العميل" : "Customer debt"}
                <select className={inp} value={ip.debtId} onChange={(e) => setIp({ ...ip, debtId: parseInt(e.target.value) })}><option value={0}>{ar ? "اختر" : "Choose"}</option>{openDebts.map((d) => <option key={d.id} value={d.id}>{d.debtorName} — {d.desc || ""} — {ar ? "متبقي" : "left"} {fmt(d.amount - d.paid)}</option>)}</select></label>
              <label className="text-[10px] font-black text-slate-500">{ar ? "دفعة مقدمة الآن" : "Down payment"}<input className={inp} type="number" min="0" value={ip.down || ""} onChange={(e) => setIp({ ...ip, down: parseFloat(e.target.value) || 0 })} /></label>
              <label className="text-[10px] font-black text-slate-500">{ar ? "عدد الأقساط" : "Count"}<input className={inp} type="number" min="1" max="120" value={ip.count} onChange={(e) => setIp({ ...ip, count: parseInt(e.target.value) || 1 })} /></label>
              <label className="text-[10px] font-black text-slate-500">{ar ? "كل" : "Every"}<select className={inp} value={ip.every} onChange={(e) => setIp({ ...ip, every: e.target.value as any })}><option value="month">{ar ? "شهر" : "Month"}</option><option value="week">{ar ? "أسبوع" : "Week"}</option></select></label>
              <label className="text-[10px] font-black text-slate-500">{ar ? "أول قسط" : "First due"}<input className={inp} type="date" value={ip.start} onChange={(e) => setIp({ ...ip, start: e.target.value })} /></label>
              <input className={`${inp} col-span-2 lg:col-span-3`} placeholder={ar ? "ملاحظات (كفيل، شيكات...)" : "Notes"} value={ip.notes} onChange={(e) => setIp({ ...ip, notes: e.target.value })} />
              <button type="button" onClick={createPlan} disabled={!ip.debtId} className={primary}><Plus size={14} />{ar ? "إنشاء الخطة" : "Create"}</button>
            </div>
            {ipDebt && <div className="text-[11px] font-bold text-slate-600">{ar ? `المتبقي ${fmt(ipRemaining)} — بعد المقدم ${fmt(ipRemaining - (ip.down || 0))} على ${ipPreview.length} أقساط، القسط ≈ ${fmt(ipPreview[0]?.amount || 0)} ${cur}` : ""}</div>}
          </>)}
        </div>
        {erp.installmentPlans.length === 0 && <div className="text-xs font-bold text-slate-400 text-center py-6">{ar ? "لا توجد خطط تقسيط" : "No plans"}</div>}
        {erp.installmentPlans.map((p) => {
          const paid = p.rows.reduce((a, r) => a + r.paid, 0); const total = p.rows.reduce((a, r) => a + r.amount, 0);
          const late = p.rows.filter((r) => r.paid < r.amount - 0.004 && r.due < today()).length; const done = paid >= total - 0.004;
          return (
            <details key={p.id} className={`${card} p-3`}>
              <summary className="flex flex-wrap items-center gap-2 text-xs font-black text-slate-700 cursor-pointer">
                <span>{p.customer}</span>{p.ref && <span className="font-mono text-slate-400">{p.ref}</span>}
                <span className="text-slate-500">{p.count} × {p.every === "month" ? (ar ? "شهري" : "monthly") : (ar ? "أسبوعي" : "weekly")}</span>
                {done ? <Badge tone="green">{ar ? "مكتملة" : "Done"}</Badge> : late ? <Badge tone="red">{ar ? `${late} متأخر` : `${late} late`}</Badge> : <Badge tone="blue">{ar ? "جارية" : "Active"}</Badge>}
                <span className="ms-auto">{fmt(paid)} / {fmt(total)} {cur}</span>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-teal-500" style={{ width: `${total ? Math.min(100, (paid / total) * 100) : 0}%` }} /></div>
              </summary>
              <table className="w-full text-xs font-bold mt-2"><tbody>{p.rows.map((r, i) => { const left = r2(r.amount - r.paid); return (
                <tr key={r.n} className="border-t border-slate-100"><td className="py-1.5 w-10">#{r.n}</td><td className={r.due < today() && left > 0 ? "text-rose-600" : ""}>{r.due}</td><td className="text-end">{fmt(r.amount)}</td><td className="text-end text-emerald-700">{r.paid ? fmt(r.paid) : ""}</td>
                  <td className="text-end w-28">{left > 0 ? <button type="button" onClick={() => payInstallment(p, i)} className="text-[11px] font-black bg-emerald-50 text-emerald-700 rounded-lg px-2 py-1 cursor-pointer">{ar ? "تحصيل" : "Collect"}</button> : <Badge tone="green">{r.paidDate || "✓"}</Badge>}</td></tr>); })}</tbody></table>
              <div className="flex gap-2 mt-2">
                <button type="button" className={ghost} onClick={() => printHtml(`plan-${p.id}`, `${header(`جدول أقساط — ${esc(p.customer)}`)}<p>${p.ref ? `الفاتورة: ${esc(p.ref)} — ` : ""}الدفعة المقدمة: ${fmt(p.down)} — المبلغ المقسّط: ${fmt(total)} ${esc(cur)}</p><table><thead><tr><th>#</th><th>تاريخ الاستحقاق</th><th>القسط</th><th>المدفوع</th><th>تاريخ السداد</th></tr></thead><tbody>${p.rows.map((r) => `<tr><td>${r.n}</td><td>${r.due}</td><td>${fmt(r.amount)}</td><td>${fmt(r.paid)}</td><td>${r.paidDate || ""}</td></tr>`).join("")}</tbody></table>${p.notes ? `<p>${esc(p.notes)}</p>` : ""}<p class="muted" style="margin-top:30px">توقيع العميل: ____________________</p>`)}><Printer size={12} />{ar ? "طباعة الجدول" : "Print"}</button>
                {paid <= 0 && <button type="button" className={`${ghost} !text-rose-600`} onClick={() => { if (window.confirm(ar ? "حذف الخطة؟ (الدين نفسه يبقى)" : "Delete plan?")) onErp((e) => ({ ...e, installmentPlans: e.installmentPlans.filter((x) => x.id !== p.id) })); }}><Trash2 size={12} />{ar ? "حذف" : "Delete"}</button>}
              </div>
            </details>);
        })}
      </>)}

      {page === "aging" && (<>
        <div className="grid grid-cols-2 gap-2.5">
          <Stat label={ar ? "إجمالي المستحق على العملاء" : "Receivables"} value={`${fmt(agingAR.reduce((a, r) => a + r.total, 0))} ${cur}`} tone="text-sky-700" />
          <Stat label={ar ? "إجمالي المستحق للموردين" : "Payables"} value={`${fmt(agingAP.reduce((a, r) => a + r.total, 0))} ${cur}`} tone="text-rose-600" />
        </div>
        <AgingTable title={ar ? "ذمم العملاء (حسب تاريخ الاستحقاق أو تاريخ الدين)" : "Customer receivables"} rows={agingAR} file="aging-customers.csv" />
        <AgingTable title={ar ? "مستحقات الموردين (حسب تاريخ الفاتورة + مدة السداد للمورد)" : "Supplier payables"} rows={agingAP} file="aging-suppliers.csv" />
      </>)}

      {page === "purchase_orders" && (<>
        <div className={`${card} p-4 space-y-2.5`}>
          <h3 className="font-black text-sm text-slate-800">{ar ? "أمر شراء جديد" : "New purchase order"}</h3>
          {suppliers.length === 0 ? <div className="text-xs font-bold text-slate-400">{ar ? "أضف مورداً أولاً من صفحة الموردين." : "Add a supplier first."}</div> : (<>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 items-end">
              <select className={inp} value={po.suppId} onChange={(e) => setPo({ ...po, suppId: parseInt(e.target.value) })}><option value={0}>{ar ? "المورد" : "Supplier"}</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
              <label className="text-[10px] font-black text-slate-500">{ar ? "التاريخ" : "Date"}<input className={inp} type="date" value={po.date} onChange={(e) => setPo({ ...po, date: e.target.value })} /></label>
              <label className="text-[10px] font-black text-slate-500">{ar ? "التسليم المتوقع" : "Expected"}<input className={inp} type="date" value={po.expected} onChange={(e) => setPo({ ...po, expected: e.target.value })} /></label>
              <input className={inp} placeholder={ar ? "ملاحظات" : "Notes"} value={po.notes} onChange={(e) => setPo({ ...po, notes: e.target.value })} />
            </div>
            <LinesEditor products={products} lines={poLines} onChange={setPoLines} priceField="cost" ar={ar} />
            {reorder.length > 0 && <button type="button" className="text-[11px] font-black text-teal-700 cursor-pointer" onClick={() => setPoLines(reorder.map((p) => ({ productId: p.id, name: p.name, qty: Math.max(1, (p.minQty || 0) * 2 - p.qty), price: p.cost || 0, cost: p.cost || 0 })))}>+ {ar ? `أضف الأصناف الناقصة (${reorder.length})` : "Add low-stock items"}</button>}
            <div className="flex items-center gap-3"><span className="text-xs font-black text-teal-700">{ar ? "الإجمالي" : "Total"} {fmt(poLines.reduce((a, l) => a + l.qty * l.price, 0))} {cur}</span><button type="button" onClick={savePO} className={`${primary} ms-auto`}><Plus size={14} />{ar ? "حفظ أمر الشراء" : "Save"}</button></div>
          </>)}
        </div>
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full text-xs font-bold min-w-[720px]"><thead><tr className="bg-slate-50 text-slate-500"><th className="text-start px-3 py-2">{ar ? "الرقم" : "No."}</th><th className="text-start">{ar ? "المورد" : "Supplier"}</th><th>{ar ? "التاريخ" : "Date"}</th><th>{ar ? "متوقع" : "Expected"}</th><th className="text-end">{ar ? "الإجمالي" : "Total"}</th><th>{ar ? "الحالة" : "Status"}</th><th /></tr></thead>
            <tbody>{erp.purchaseRequests.length === 0 && <tr><td colSpan={7} className="text-center text-slate-400 py-6">{ar ? "لا توجد أوامر شراء" : "No orders"}</td></tr>}
              {erp.purchaseRequests.map((pr) => (
                <tr key={pr.id} className="border-t border-slate-100"><td className="px-3 py-2 font-mono">{pr.num}</td><td>{pr.suppName}</td><td className="text-center">{pr.date}</td><td className={`text-center ${pr.status !== "received" && pr.status !== "cancelled" && pr.expected && pr.expected < today() ? "text-rose-600" : ""}`}>{pr.expected || "—"}</td><td className="text-end">{fmt(pr.total)}</td>
                  <td className="text-center">{pr.status === "draft" ? <Badge tone="slate">{ar ? "مسودة" : "Draft"}</Badge> : pr.status === "sent" ? <Badge tone="blue">{ar ? "مُرسل للمورد" : "Sent"}</Badge> : pr.status === "received" ? <Badge tone="green">{ar ? `مستلم ← ${pr.purchaseNum || ""}` : "Received"}</Badge> : <Badge tone="red">{ar ? "ملغي" : "Cancelled"}</Badge>}</td>
                  <td className="px-2"><div className="flex gap-1 justify-end">
                    {pr.status === "draft" && <button type="button" onClick={() => setPrStatus(pr.id, "sent")} className="text-[10px] font-black bg-sky-50 text-sky-700 rounded-lg px-2 py-1 cursor-pointer">{ar ? "تم الإرسال" : "Sent"}</button>}
                    {(pr.status === "draft" || pr.status === "sent") && <button type="button" onClick={() => receivePO(pr)} className="text-[10px] font-black bg-emerald-50 text-emerald-700 rounded-lg px-2 py-1 cursor-pointer flex items-center gap-1"><PackageCheck size={12} />{ar ? "استلام" : "Receive"}</button>}
                    <button type="button" onClick={() => printPO(pr)} className="p-1.5 rounded-lg bg-slate-100 text-slate-600 cursor-pointer"><Printer size={13} /></button>
                    {(pr.status === "draft" || pr.status === "sent") && <button type="button" onClick={() => { if (window.confirm(ar ? "إلغاء أمر الشراء؟" : "Cancel?")) setPrStatus(pr.id, "cancelled"); }} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><X size={13} /></button>}
                  </div></td></tr>))}
            </tbody></table>
        </div>
      </>)}

      {page === "purchase_returns" && (<>
        <div className={`${card} p-4 space-y-2.5`}>
          <h3 className="font-black text-sm text-slate-800">{ar ? "مرتجع مشتريات جديد" : "New purchase return"}</h3>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 items-end">
            <select className={inp} value={prt.suppId} onChange={(e) => { setPrt({ ...prt, suppId: parseInt(e.target.value), purchaseNum: "" }); setPrtLines([]); }}><option value={0}>{ar ? "المورد" : "Supplier"}</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
            <select className={inp} value={prt.purchaseNum} onChange={(e) => pickPurchase(e.target.value)} disabled={!prt.suppId}><option value="">{ar ? "فاتورة الشراء (اختياري)" : "Purchase invoice"}</option>{suppPurchases.map((p) => <option key={p.id} value={p.num}>{p.num} — {p.date} — {fmt(p.total)}</option>)}</select>
            <label className="text-[10px] font-black text-slate-500">{ar ? "التاريخ" : "Date"}<input className={inp} type="date" value={prt.date} onChange={(e) => setPrt({ ...prt, date: e.target.value })} /></label>
            <select className={inp} value={prt.settle} onChange={(e) => setPrt({ ...prt, settle: e.target.value as any })}><option value="credit">{ar ? "خصم من رصيد المورد" : "Reduce balance"}</option><option value="cash">{ar ? "استرداد نقدي من المورد" : "Cash refund"}</option></select>
            <input className={inp} placeholder={ar ? "السبب" : "Reason"} value={prt.reason} onChange={(e) => setPrt({ ...prt, reason: e.target.value })} />
          </div>
          <LinesEditor products={products} lines={prtLines} onChange={setPrtLines} priceField="cost" ar={ar} />
          <div className="flex items-center gap-3"><span className="text-xs font-black text-teal-700">{ar ? "قيمة المرتجع" : "Total"} {fmt(prtLines.reduce((a, l) => a + l.qty * l.price, 0))} {cur}</span><button type="button" onClick={savePRT} className={`${primary} ms-auto`}><Plus size={14} />{ar ? "حفظ المرتجع" : "Save"}</button></div>
        </div>
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full text-xs font-bold min-w-[640px]"><thead><tr className="bg-slate-50 text-slate-500"><th className="text-start px-3 py-2">{ar ? "الرقم" : "No."}</th><th className="text-start">{ar ? "المورد" : "Supplier"}</th><th>{ar ? "التاريخ" : "Date"}</th><th>{ar ? "فاتورة الشراء" : "Invoice"}</th><th className="text-end">{ar ? "القيمة" : "Total"}</th><th>{ar ? "التسوية" : "Settled"}</th><th className="text-start">{ar ? "الأصناف" : "Items"}</th></tr></thead>
            <tbody>{erp.purchaseReturns.length === 0 && <tr><td colSpan={7} className="text-center text-slate-400 py-6">{ar ? "لا توجد مرتجعات" : "No returns"}</td></tr>}
              {erp.purchaseReturns.map((r) => <tr key={r.id} className="border-t border-slate-100"><td className="px-3 py-2 font-mono">{r.num}</td><td>{r.suppName}</td><td className="text-center">{r.date}</td><td className="text-center font-mono">{r.purchaseNum || "—"}</td><td className="text-end">{fmt(r.total)}</td><td className="text-center">{r.settle === "cash" ? <Badge tone="green">{ar ? "نقداً" : "Cash"}</Badge> : <Badge tone="blue">{ar ? "من الرصيد" : "Balance"}</Badge>}</td><td className="text-slate-500">{r.items.map((l) => `${l.name}×${l.qty}`).join("، ")}</td></tr>)}
            </tbody></table>
        </div>
      </>)}

      {page === "stock_adjust" && (<>
        <div className={`${card} p-4 space-y-2.5`}>
          <h3 className="font-black text-sm text-slate-800">{ar ? "تسوية جديدة" : "New adjustment"}</h3>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 items-end">
            <div className="col-span-2 relative">
              <input className={inp} placeholder={ar ? "ابحث عن الصنف" : "Search product"} value={adjProd ? `${adjProd.name} (${ar ? "متوفر" : "qty"} ${adjProd.qty})` : adjQ} onChange={(e) => { setAdj({ ...adj, productId: 0 }); setAdjQ(e.target.value); }} />
              {!adjProd && adjQ.trim() && <div className="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto">{live.filter((p) => p.name.toLowerCase().includes(adjQ.trim().toLowerCase()) || (p.barcode || "").includes(adjQ.trim())).slice(0, 8).map((p) => <button key={p.id} type="button" onClick={() => setAdj({ ...adj, productId: p.id })} className="w-full text-start px-3 py-2 text-xs font-bold hover:bg-teal-50 cursor-pointer">{p.emoji} {p.name} — {p.qty}</button>)}</div>}
            </div>
            <select className={inp} value={adj.reason} onChange={(e) => setAdj({ ...adj, reason: e.target.value as AdjReason })}>{(Object.keys(ADJ_REASON_AR) as AdjReason[]).map((k) => <option key={k} value={k}>{ADJ_REASON_AR[k]} {k === "count_gain" ? "(+)" : "(−)"}</option>)}</select>
            <label className="text-[10px] font-black text-slate-500">{ar ? "الكمية" : "Qty"}<input className={inp} type="number" min="0" step="any" value={adj.qty} onChange={(e) => setAdj({ ...adj, qty: parseFloat(e.target.value) || 0 })} /></label>
            <label className="text-[10px] font-black text-slate-500">{ar ? "التاريخ" : "Date"}<input className={inp} type="date" value={adj.date} onChange={(e) => setAdj({ ...adj, date: e.target.value })} /></label>
            <input className={`${inp} col-span-2 lg:col-span-4`} placeholder={ar ? "ملاحظة" : "Note"} value={adj.note} onChange={(e) => setAdj({ ...adj, note: e.target.value })} />
            <button type="button" onClick={saveAdj} className={primary}><Plus size={14} />{ar ? "تسجيل" : "Save"}</button>
          </div>
          {adjProd && <div className="text-[11px] font-bold text-slate-500">{ar ? `القيمة بالتكلفة: ${fmt(adj.qty * (adjProd.cost || 0))} ${cur}` : ""}</div>}
        </div>
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full text-xs font-bold min-w-[600px]"><thead><tr className="bg-slate-50 text-slate-500"><th className="text-start px-3 py-2">{ar ? "التاريخ" : "Date"}</th><th className="text-start">{ar ? "الصنف" : "Item"}</th><th>{ar ? "السبب" : "Reason"}</th><th className="text-end">{ar ? "الكمية" : "Qty"}</th><th className="text-end">{ar ? "القيمة" : "Value"}</th><th className="text-start px-2">{ar ? "ملاحظة" : "Note"}</th></tr></thead>
            <tbody>{erp.stockAdjustments.length === 0 && <tr><td colSpan={6} className="text-center text-slate-400 py-6">{ar ? "لا توجد تسويات" : "None"}</td></tr>}
              {erp.stockAdjustments.map((a) => <tr key={a.id} className="border-t border-slate-100"><td className="px-3 py-2">{a.date}</td><td>{a.name}</td><td className="text-center"><Badge tone={a.qty < 0 ? "red" : "green"}>{ADJ_REASON_AR[a.reason]}</Badge></td><td className={`text-end ${a.qty < 0 ? "text-rose-600" : "text-emerald-700"}`}>{a.qty > 0 ? "+" : ""}{a.qty}</td><td className="text-end">{fmt(Math.abs(a.qty) * a.cost)}</td><td className="px-2 text-slate-500">{a.note}</td></tr>)}
            </tbody>
            {erp.stockAdjustments.length > 0 && <tfoot><tr className="bg-slate-50 font-black border-t-2 border-slate-200"><td colSpan={4} className="px-3 py-2">{ar ? "إجمالي الخسائر" : "Total losses"}</td><td className="text-end text-rose-600">{fmt(erp.stockAdjustments.filter((a) => a.qty < 0).reduce((s, a) => s + -a.qty * a.cost, 0))}</td><td /></tr></tfoot>}
          </table>
        </div>
      </>)}

      {page === "stock_moves" && (<>
        <div className="flex flex-wrap items-end gap-2">
          <div className="relative min-w-[260px]">
            <label className="text-[10px] font-black text-slate-500">{ar ? "الصنف" : "Product"}</label>
            <input className={inp} placeholder={ar ? "ابحث عن الصنف" : "Search"} value={mvProd ? products.find((p) => p.id === mvProd)?.name || "" : mvQ} onChange={(e) => { setMvProd(0); setMvQ(e.target.value); }} />
            {!mvProd && mvQ.trim() && <div className="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto">{live.filter((p) => p.name.toLowerCase().includes(mvQ.trim().toLowerCase()) || (p.barcode || "").includes(mvQ.trim())).slice(0, 8).map((p) => <button key={p.id} type="button" onClick={() => setMvProd(p.id)} className="w-full text-start px-3 py-2 text-xs font-bold hover:bg-teal-50 cursor-pointer">{p.emoji} {p.name}</button>)}</div>}
          </div>
          <label className="text-[10px] font-black text-slate-500">{ar ? "من" : "From"}<input className={inp} type="date" value={mvFrom} onChange={(e) => setMvFrom(e.target.value)} /></label>
          <label className="text-[10px] font-black text-slate-500">{ar ? "إلى" : "To"}<input className={inp} type="date" value={mvTo} onChange={(e) => setMvTo(e.target.value)} /></label>
          {mvProd > 0 && <button type="button" className={ghost} onClick={() => csv("stock-moves.csv", ["التاريخ", "الحركة", "المرجع", "وارد", "صادر"], moves.map((m) => [m.date, m.kind, m.ref, m.inQ, m.outQ]))}><Download size={12} />Excel</button>}
        </div>
        {mvProd > 0 ? (<>
          <div className="grid grid-cols-3 gap-2.5">
            <Stat label={ar ? "الرصيد الحالي" : "On hand"} value={String(products.find((p) => p.id === mvProd)?.qty ?? 0)} />
            <Stat label={ar ? "وارد في الفترة" : "In"} value={String(r2(moves.reduce((a, m) => a + m.inQ, 0)))} tone="text-emerald-700" />
            <Stat label={ar ? "صادر في الفترة" : "Out"} value={String(r2(moves.reduce((a, m) => a + m.outQ, 0)))} tone="text-rose-600" />
          </div>
          <div className={`${card} overflow-x-auto`}>
            <table className="w-full text-xs font-bold min-w-[560px]"><thead><tr className="bg-slate-50 text-slate-500"><th className="text-start px-3 py-2">{ar ? "التاريخ" : "Date"}</th><th className="text-start">{ar ? "الحركة" : "Type"}</th><th className="text-start">{ar ? "المرجع" : "Ref"}</th><th className="text-end">{ar ? "وارد" : "In"}</th><th className="text-end px-3">{ar ? "صادر" : "Out"}</th></tr></thead>
              <tbody>{moves.length === 0 && <tr><td colSpan={5} className="text-center text-slate-400 py-6">{ar ? "لا توجد حركات مسجلة" : "No movements"}</td></tr>}
                {moves.slice(0, 500).map((m, i) => <tr key={i} className="border-t border-slate-100"><td className="px-3 py-1.5">{m.date}</td><td>{m.kind}</td><td className="font-mono text-slate-500">{m.ref}</td><td className="text-end text-emerald-700">{m.inQ || ""}</td><td className="text-end px-3 text-rose-600">{m.outQ || ""}</td></tr>)}</tbody></table>
          </div>
          <p className="text-[11px] font-bold text-slate-400">{ar ? "فواتير الشراء القديمة المسجلة بمبلغ فقط (بدون أصناف) لا تظهر هنا. سجّل المشتريات بطريقة «أصناف» لتظهر في حركة الصنف." : ""}</p>
        </>) : <div className="text-xs font-bold text-slate-400 text-center py-8">{ar ? "اختر صنفاً لعرض حركته" : "Choose a product"}</div>}
      </>)}

      {page === "stock_valuation" && (<>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <Stat label={ar ? "قيمة المخزون بالتكلفة" : "At cost"} value={`${fmt(valTotals.cost)} ${cur}`} tone="text-slate-800" />
          <Stat label={ar ? "قيمة المخزون بسعر البيع" : "At retail"} value={`${fmt(valTotals.retail)} ${cur}`} tone="text-sky-700" />
          <Stat label={ar ? "الربح المتوقع" : "Potential profit"} value={`${fmt(valTotals.retail - valTotals.cost)} ${cur}`} tone="text-emerald-700" />
          <Stat label={ar ? "أصناف تحتاج إعادة طلب" : "To reorder"} value={String(reorder.length)} tone={reorder.length ? "text-rose-600" : "text-slate-800"} />
        </div>
        {reorder.length > 0 && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3">
            <div className="text-xs font-black text-rose-700 flex items-center gap-1 mb-1"><AlertTriangle size={14} />{ar ? "وصلت للحد الأدنى" : "At or below minimum"}</div>
            <div className="flex flex-wrap gap-1.5">{reorder.map((p) => <span key={p.id} className="text-[11px] font-bold bg-white rounded-lg px-2 py-1">{p.name}: {p.qty} / {p.minQty}</span>)}</div>
          </div>
        )}
        <div className="flex gap-2"><input className={`${inp} max-w-xs`} placeholder={ar ? "بحث" : "Search"} value={valQ} onChange={(e) => setValQ(e.target.value)} />
          <button type="button" className={ghost} onClick={() => csv("stock-valuation.csv", ["الصنف", "التصنيف", "الكمية", "التكلفة", "قيمة التكلفة", "سعر البيع", "قيمة البيع"], live.map((p) => [p.name, p.category, p.qty, p.cost || 0, r2(Math.max(0, p.qty) * (p.cost || 0)), p.price, r2(Math.max(0, p.qty) * p.price)]))}><Download size={12} />Excel</button></div>
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full text-xs font-bold min-w-[680px]"><thead><tr className="bg-slate-50 text-slate-500"><th className="text-start px-3 py-2">{ar ? "الصنف" : "Item"}</th><th className="text-start">{ar ? "التصنيف" : "Category"}</th><th className="text-end">{ar ? "الكمية" : "Qty"}</th><th className="text-end">{ar ? "التكلفة" : "Cost"}</th><th className="text-end">{ar ? "قيمة التكلفة" : "Cost value"}</th><th className="text-end px-3">{ar ? "قيمة البيع" : "Retail value"}</th></tr></thead>
            <tbody>{live.filter((p) => !valQ.trim() || p.name.toLowerCase().includes(valQ.trim().toLowerCase())).sort((a, b) => Math.max(0, b.qty) * (b.cost || 0) - Math.max(0, a.qty) * (a.cost || 0)).slice(0, 600).map((p) => (
              <tr key={p.id} className="border-t border-slate-100"><td className="px-3 py-1.5">{p.emoji} {p.name}{!(p.cost > 0) && <span className="text-[10px] text-amber-600 ms-1">{ar ? "(بدون تكلفة)" : "(no cost)"}</span>}</td><td className="text-slate-500">{p.category}</td><td className={`text-end ${p.qty <= (p.minQty || 0) ? "text-rose-600" : ""}`}>{p.qty}</td><td className="text-end">{fmt(p.cost || 0)}</td><td className="text-end">{fmt(Math.max(0, p.qty) * (p.cost || 0))}</td><td className="text-end px-3">{fmt(Math.max(0, p.qty) * p.price)}</td></tr>))}</tbody></table>
        </div>
      </>)}

      {page === "payroll" && (<>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-[10px] font-black text-slate-500">{ar ? "الشهر" : "Month"}<input className={inp} type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></label>
          {!run && <button type="button" onClick={buildRun} className={primary}><Plus size={14} />{ar ? "إنشاء مسير هذا الشهر" : "Create payroll"}</button>}
          {run && run.status === "draft" && <>
            <button type="button" onClick={() => { if (window.confirm(ar ? "إعادة الحساب من بيانات الموظفين؟ ستضيع تعديلاتك اليدوية." : "Rebuild?")) buildRun(); }} className={ghost}>{ar ? "إعادة الحساب" : "Rebuild"}</button>
            <button type="button" onClick={() => { if (run.rows.some((r) => r.net < 0)) { alert(ar ? "لا يمكن الاعتماد: يوجد صافي راتب بالسالب." : "Negative net salary."); return; } if (window.confirm(ar ? "اعتماد المسير؟ لن يمكن تعديل الأرقام بعدها، ويُسجَّل قيد الرواتب المستحقة." : "Approve?")) onErp((x) => ({ ...x, payrollRuns: x.payrollRuns.map((r) => (r.id === run.id ? { ...r, status: "approved", approvedAt: new Date().toISOString() } : r)) })); }} className={primary}><Check size={14} />{ar ? "اعتماد" : "Approve"}</button>
            <button type="button" onClick={() => { if (window.confirm(ar ? "حذف المسودة؟" : "Delete draft?")) onErp((x) => ({ ...x, payrollRuns: x.payrollRuns.filter((r) => r.id !== run.id) })); }} className={`${ghost} !text-rose-600`}><Trash2 size={13} /></button>
          </>}
          {run && run.status === "approved" && <button type="button" onClick={() => { if (window.confirm(ar ? `صرف صافي الرواتب ${fmt(runTotals.net)} ${cur} من الخزينة، وخصم السلف من حسابات الموظفين؟` : "Pay now?")) actions.payPayroll(run.id); }} className={primary}><Wallet size={14} />{ar ? "صرف الرواتب" : "Pay"}</button>}
          {run && <><button type="button" onClick={() => printSheet(run)} className={ghost}><Printer size={13} />{ar ? "طباعة المسير" : "Print sheet"}</button><button type="button" onClick={() => printSlips(run)} className={ghost}><Printer size={13} />{ar ? "قسائم الرواتب" : "Payslips"}</button></>}
          {run && <span className="ms-auto">{run.status === "draft" ? <Badge tone="slate">{ar ? "مسودة" : "Draft"}</Badge> : run.status === "approved" ? <Badge tone="amber">{ar ? "معتمد — لم يُصرف" : "Approved"}</Badge> : <Badge tone="green">{ar ? `مصروف ${run.paidAt?.slice(0, 10) || ""}` : "Paid"}</Badge>}</span>}
        </div>
        {run ? (<>
          <div className="grid grid-cols-3 gap-2.5">
            <Stat label={ar ? "إجمالي الاستحقاقات" : "Gross"} value={`${fmt(runTotals.gross)} ${cur}`} />
            <Stat label={ar ? "إجمالي الاستقطاعات" : "Deductions"} value={`${fmt(runTotals.ded)} ${cur}`} tone="text-rose-600" />
            <Stat label={ar ? "صافي الرواتب" : "Net"} value={`${fmt(runTotals.net)} ${cur}`} tone="text-teal-700" />
          </div>
          <div className={`${card} overflow-x-auto`}>
            <table className="w-full text-xs font-bold min-w-[980px]"><thead><tr className="bg-slate-50 text-slate-500 [&_th]:px-1.5 [&_th]:py-2"><th className="text-start">{ar ? "الموظف" : "Employee"}</th><th>{ar ? "حضور" : "Days"}</th><th>{ar ? "الأساسي" : "Base"}</th><th>{ar ? "سكن" : "Housing"}</th><th>{ar ? "نقل" : "Transport"}</th><th>{ar ? "إضافي" : "Overtime"}</th><th>{ar ? "مكافأة" : "Bonus"}</th><th>{ar ? "غياب" : "Absence"}</th><th>{ar ? "أخرى" : "Other"}</th><th>{ar ? "سلف" : "Advances"}</th><th className="text-end">{ar ? "الصافي" : "Net"}</th></tr></thead>
              <tbody>{run.rows.map((r) => (
                <tr key={r.empId} className="border-t border-slate-100 [&_td]:px-1 [&_td]:py-1"><td className="whitespace-nowrap">{r.name}</td><td className="text-center text-slate-500">{r.daysPresent ?? "—"}</td>
                  {(["base", "housing", "transport", "overtime", "bonus", "absence", "otherDed", "advances"] as const).map((k) => (
                    <td key={k}>{run.status === "draft" ? <input className={`${inp} !py-1 !px-1.5 w-20 ${["absence", "otherDed", "advances"].includes(k) ? "!text-rose-600" : ""}`} type="number" min="0" value={r[k] || ""} onChange={(e) => setRow(r.empId, { [k]: parseFloat(e.target.value) || 0 } as any)} title={k === "advances" ? (ar ? `السلف المفتوحة: ${fmt(empAdvances(r.name))}` : "") : ""} /> : <span className={`block text-center ${["absence", "otherDed", "advances"].includes(k) && r[k] ? "text-rose-600" : ""}`}>{r[k] ? fmt(r[k]) : "—"}</span>}</td>))}
                  <td className={`text-end font-black ${r.net < 0 ? "text-rose-600" : "text-teal-700"}`}>{fmt(r.net)}</td></tr>))}</tbody></table>
          </div>
          {run.rows.some((r) => r.net < 0) && <div className="text-xs font-bold text-rose-600">{ar ? "يوجد صافي راتب بالسالب — خفّض الاستقطاعات أو خصم السلف." : "Negative net salary."}</div>}
          <p className="text-[11px] font-bold text-slate-500">{ar ? "الأساسي للموظف اليومي = الأجر اليومي × أيام الحضور المسجلة. الإجازة بدون راتب المعتمدة تُخصم تلقائياً كغياب. خصم السلف يقفل سلف الموظف بدون حركة نقدية جديدة." : ""}</p>
        </>) : <div className="text-xs font-bold text-slate-400 text-center py-8">{ar ? "لا يوجد مسير لهذا الشهر بعد" : "No payroll for this month"}</div>}
        {erp.payrollRuns.length > 0 && (
          <div className={`${card} p-3`}><div className="text-xs font-black text-slate-600 mb-1">{ar ? "المسيرات السابقة" : "Previous runs"}</div>
            <div className="flex flex-wrap gap-1.5">{erp.payrollRuns.map((r) => <button key={r.id} type="button" onClick={() => setMonth(r.month)} className={`text-[11px] font-black rounded-lg px-2 py-1 cursor-pointer ${r.month === month ? "bg-slate-800 text-white" : "bg-slate-100"}`}>{r.month} · {fmt(r.rows.reduce((a, x) => a + x.net, 0))} {r.status === "paid" ? "✓" : ""}</button>)}</div></div>
        )}
      </>)}

      {page === "leaves" && (<>
        {onLeaveToday.length > 0 && <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3 text-xs font-bold text-sky-800">{ar ? "في إجازة اليوم: " : "On leave today: "}{onLeaveToday.map((l) => `${l.empName} (${LEAVE_AR[l.type]})`).join("، ")}</div>}
        <div className={`${card} p-4 space-y-2.5`}>
          <h3 className="font-black text-sm text-slate-800">{ar ? "طلب إجازة" : "Leave request"}</h3>
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-2 items-end">
            <select className={inp} value={lv.empId} onChange={(e) => setLv({ ...lv, empId: parseInt(e.target.value) })}><option value={0}>{ar ? "الموظف" : "Employee"}</option>{activeEmps.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
            <select className={inp} value={lv.type} onChange={(e) => setLv({ ...lv, type: e.target.value as LeaveType })}>{(Object.keys(LEAVE_AR) as LeaveType[]).map((k) => <option key={k} value={k}>{LEAVE_AR[k]}</option>)}</select>
            <label className="text-[10px] font-black text-slate-500">{ar ? "من" : "From"}<input className={inp} type="date" value={lv.from} onChange={(e) => setLv({ ...lv, from: e.target.value, to: e.target.value > lv.to ? e.target.value : lv.to })} /></label>
            <label className="text-[10px] font-black text-slate-500">{ar ? "إلى" : "To"}<input className={inp} type="date" value={lv.to} onChange={(e) => setLv({ ...lv, to: e.target.value })} /></label>
            <input className={inp} placeholder={ar ? "ملاحظة" : "Note"} value={lv.note} onChange={(e) => setLv({ ...lv, note: e.target.value })} />
            <button type="button" onClick={saveLeave} className={primary}><Plus size={14} />{ar ? `حفظ (${lvDays} يوم)` : `Save (${lvDays}d)`}</button>
          </div>
        </div>
        <div className={`${card} overflow-x-auto`}>
          <div className="px-4 py-2.5 bg-slate-50 flex flex-wrap items-center gap-2 text-xs font-black text-slate-700">{ar ? `رصيد الإجازة السنوية ${year}` : `Annual balance ${year}`}
            <label className="ms-auto flex items-center gap-1 text-[11px]">{ar ? "الاستحقاق السنوي (يوم)" : "Days/year"}<input className={`${inp} !w-16 !py-1`} type="number" min="0" value={erp.annualLeaveDays} onChange={(e) => onErp((x) => ({ ...x, annualLeaveDays: parseInt(e.target.value) || 0 }))} /></label></div>
          <table className="w-full text-xs font-bold"><tbody>{activeEmps.map((e) => { const u = usedAnnual(e.id); return <tr key={e.id} className="border-t border-slate-100"><td className="px-4 py-1.5">{e.name}</td><td className="text-end">{ar ? "مستخدم" : "Used"} {u}</td><td className={`text-end px-4 ${erp.annualLeaveDays - u < 0 ? "text-rose-600" : "text-emerald-700"}`}>{ar ? "متبقي" : "Left"} {erp.annualLeaveDays - u}</td></tr>; })}</tbody></table>
        </div>
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full text-xs font-bold min-w-[640px]"><thead><tr className="bg-slate-50 text-slate-500"><th className="text-start px-3 py-2">{ar ? "الموظف" : "Employee"}</th><th>{ar ? "النوع" : "Type"}</th><th>{ar ? "من" : "From"}</th><th>{ar ? "إلى" : "To"}</th><th>{ar ? "أيام" : "Days"}</th><th>{ar ? "الحالة" : "Status"}</th><th /></tr></thead>
            <tbody>{erp.leaves.length === 0 && <tr><td colSpan={7} className="text-center text-slate-400 py-6">{ar ? "لا توجد طلبات" : "No requests"}</td></tr>}
              {erp.leaves.map((l) => <tr key={l.id} className="border-t border-slate-100"><td className="px-3 py-1.5">{l.empName}{l.note && <div className="text-[10px] text-slate-400">{l.note}</div>}</td><td className="text-center">{LEAVE_AR[l.type]}</td><td className="text-center">{l.from}</td><td className="text-center">{l.to}</td><td className="text-center">{l.days}</td>
                <td className="text-center">{l.status === "pending" ? <Badge tone="amber">{ar ? "بانتظار الموافقة" : "Pending"}</Badge> : l.status === "approved" ? <Badge tone="green">{ar ? "موافق عليها" : "Approved"}</Badge> : <Badge tone="red">{ar ? "مرفوضة" : "Rejected"}</Badge>}</td>
                <td className="px-2"><div className="flex gap-1 justify-end">
                  {l.status === "pending" && <><button type="button" onClick={() => setLeave(l.id, "approved")} className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 cursor-pointer"><Check size={13} /></button><button type="button" onClick={() => setLeave(l.id, "rejected")} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"><X size={13} /></button></>}
                  <button type="button" onClick={() => { if (window.confirm(ar ? "حذف الطلب؟" : "Delete?")) onErp((x) => ({ ...x, leaves: x.leaves.filter((y) => y.id !== l.id) })); }} className="p-1.5 rounded-lg bg-slate-100 text-slate-500 cursor-pointer"><Trash2 size={13} /></button>
                </div></td></tr>)}
            </tbody></table>
        </div>
      </>)}
    </div>
  );
};
