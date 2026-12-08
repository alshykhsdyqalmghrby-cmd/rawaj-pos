import React, { useMemo, useState } from "react";
import { RotateCcw, FileText, ClipboardCheck, UserSquare2, ScrollText, ArrowRight, ArrowLeft, Printer, MessageCircle, Trash2, CheckCircle2 } from "lucide-react";
import { buildChain, buildUblXml, downloadText } from "../utils/einvoice";
import { branchStock } from "../utils/branches";
import type { Product, Sale, SaleReturn, Quote, QuoteItem, StockTake, AuditEntry, Debt, StoreCustomer } from "../types";

type Tab = "returns" | "quotes" | "stocktake" | "statement" | "audit" | "einvoice";

interface Props {
  products: Product[];
  sales: Sale[];
  returns: SaleReturn[];
  quotes: Quote[];
  stockTakes: StockTake[];
  audit: AuditEntry[];
  debts: Debt[];
  customers: StoreCustomer[];
  currency: string;
  currentLang: string;
  storeName: string;
  cashierName: string;
  vatNumber?: string;
  address?: string;
  logoUrl?: string;
  activeBranchId?: string;
  initialTab?: Tab;
  onlyTabs?: Tab[];
  onCreateReturn: (r: Omit<SaleReturn, "id" | "date">) => boolean | void;
  onSaveQuote: (q: Omit<Quote, "id" | "num" | "date" | "status">) => void;
  onDeleteQuote: (id: number) => void;
  onAcceptQuote: (q: Quote) => void;
  onConvertQuote: (q: Quote) => void;
  onApplyStockTake: (t: Omit<StockTake, "id" | "date">) => void;
  onNavigate: (page: string) => void;
}

const fmt = (n: number) => (Number.isFinite(n) ? n.toLocaleString("en-US", { maximumFractionDigits: 2 }) : "0");
const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));

function printHtml(title: string, bodyHtml: string, ar: boolean) {
  const w = window.open("", "_blank", "width=820,height=900");
  if (!w) { alert(ar ? "اسمح بالنوافذ المنبثقة للطباعة" : "Allow pop-ups to print"); return; }
  w.document.write(`<!doctype html><html dir="${ar ? "rtl" : "ltr"}"><head><meta charset="utf-8"><title>${esc(title)}</title>
  <style>body{font-family:Tajawal,Arial,sans-serif;color:#1e293b;padding:28px}h1{font-size:20px;margin:0 0 4px}table{width:100%;border-collapse:collapse;margin-top:14px;font-size:13px}
  th,td{border-bottom:1px solid #cbd5e1;padding:7px 6px;text-align:${ar ? "right" : "left"}}th{background:#f1f5f9}.m{color:#64748b;font-size:12px}.t{font-weight:800;font-size:15px;margin-top:14px}</style></head><body>${bodyHtml}</body></html>`);
  w.document.close();
  setTimeout(() => { w.focus(); w.print(); }, 350);
}

export const DocumentsView: React.FC<Props> = (props) => {
  const { vatNumber = "", address = "", logoUrl = "", activeBranchId = "main", products, sales, returns, quotes, stockTakes, audit, debts, customers, currency, currentLang, storeName, cashierName, onNavigate } = props;
  const ar = currentLang === "ar";
  const [tab, setTab] = useState<Tab>(props.initialTab || props.onlyTabs?.[0] || "returns");
  const Arrow = ar ? ArrowRight : ArrowLeft;

  const allTabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "returns", label: ar ? "مرتجعات المبيعات" : "Sales returns", icon: <RotateCcw size={15} /> },
    { id: "quotes", label: ar ? "عروض الأسعار" : "Quotations", icon: <FileText size={15} /> },
    { id: "stocktake", label: ar ? "جرد المخزون" : "Stocktake", icon: <ClipboardCheck size={15} /> },
    { id: "statement", label: ar ? "كشف حساب عميل" : "Customer statement", icon: <UserSquare2 size={15} /> },
    { id: "einvoice", label: ar ? "الفاتورة الإلكترونية" : "E-invoice", icon: <FileText size={15} /> },
    { id: "audit", label: ar ? "سجل العمليات" : "Audit log", icon: <ScrollText size={15} /> }
  ];
  const tabs = props.onlyTabs ? allTabs.filter((t) => props.onlyTabs!.includes(t.id)) : allTabs;

  const inputCls = "w-full bg-bg-input border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-teal-500";
  const btnPrimary = "px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";
  const btnGhost = "px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer";

  /* ------------------------------ Returns ------------------------------ */
  const [invNum, setInvNum] = useState("");
  const [retQty, setRetQty] = useState<Record<number, string>>({});
  const [retReason, setRetReason] = useState("");
  const [retMethod, setRetMethod] = useState("cash");
  const [refundOverride, setRefundOverride] = useState("");

  const foundSale = useMemo(() => (invNum.trim() ? sales.find((s) => String(s.num) === invNum.trim()) : undefined), [invNum, sales]);
  const alreadyReturned = useMemo(() => {
    const m = new Map<number, number>();
    if (!foundSale) return m;
    for (const r of returns) if (r.saleNum === String(foundSale.num)) for (const it of r.items) m.set(it.id, (m.get(it.id) || 0) + it.qty);
    return m;
  }, [foundSale, returns]);

  const retLines: SaleReturn["items"] = useMemo(() => {
    if (!foundSale) return [];
    return foundSale.items
      .map((it) => ({ id: it.id, name: it.name, price: it.price, qty: Math.min(parseFloat(retQty[it.id] || "0") || 0, it.qty - (alreadyReturned.get(it.id) || 0)) }))
      .filter((l) => l.qty > 0);
  }, [foundSale, retQty, alreadyReturned]);

  const suggestedRefund = useMemo(() => {
    if (!foundSale) return 0;
    const lines = retLines.reduce((a, l) => a + l.price * l.qty, 0);
    // what the customer actually paid per 1 of shelf price: covers the invoice discount and tax,
    // whether shelf prices include tax or not (total/sub alone over-refunds tax-inclusive prices by the VAT)
    const raw = foundSale.items.reduce((a, it) => a + it.price * it.qty, 0);
    const goods = (foundSale.total || 0) - (foundSale.extra || 0);
    const ratio = raw > 0 ? goods / raw : 1;
    return Math.round(lines * ratio * 100) / 100;
  }, [foundSale, retLines]);
  const refund = refundOverride !== "" ? parseFloat(refundOverride) || 0 : suggestedRefund;

  const submitReturn = () => {
    if (!foundSale || retLines.length === 0) return;
    if (props.onCreateReturn({ saleNum: String(foundSale.num), items: retLines, refund, method: retMethod, reason: retReason, cashier: cashierName }) === false) return;
    setInvNum(""); setRetQty({}); setRetReason(""); setRefundOverride("");
    alert(ar ? "✅ تم تسجيل المرتجع وإعادة الكميات للمخزون وقيد المبلغ في الصندوق." : "✅ Return recorded: stock restored and refund booked to the cashbox.");
  };

  /* ------------------------------ Quotes ------------------------------ */
  const [qCustomer, setQCustomer] = useState("");
  const [qPhone, setQPhone] = useState("");
  const [qDays, setQDays] = useState("7");
  const [qNotes, setQNotes] = useState("");
  const [qLines, setQLines] = useState<QuoteItem[]>([]);
  const [qSearch, setQSearch] = useState("");
  const activeProducts = useMemo(() => products.filter((p) => !p.is_deleted), [products]);
  const qMatches = useMemo(() => {
    const q = qSearch.trim().toLowerCase();
    if (!q) return [];
    return activeProducts.filter((p) => p.name.toLowerCase().includes(q) || (p.barcode || "").includes(q)).slice(0, 6);
  }, [qSearch, activeProducts]);
  const qTotal = qLines.reduce((a, l) => a + l.price * l.qty, 0);

  const saveQuote = () => {
    if (qLines.length === 0) return;
    const until = new Date(Date.now() + (parseInt(qDays) || 7) * 86400000).toISOString().slice(0, 10);
    props.onSaveQuote({ customer: qCustomer.trim() || (ar ? "عميل" : "Customer"), phone: qPhone.trim(), validUntil: until, items: qLines, notes: qNotes });
    setQLines([]); setQCustomer(""); setQPhone(""); setQNotes(""); setQSearch("");
  };

  const quoteHtml = (q: Quote) => {
    const total = q.items.reduce((a, l) => a + l.price * l.qty, 0);
    return `<div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">${logoUrl ? `<img src="${logoUrl}" style="width:46px;height:46px;object-fit:contain;border-radius:8px">` : ""}<h1 style="margin:0">${esc(storeName)}</h1></div><div class="m">${ar ? "عرض سعر" : "Quotation"} ${esc(q.num)} — ${new Date(q.date).toLocaleDateString()}</div>
    ${vatNumber ? `<div class="m">${ar ? "الرقم الضريبي" : "VAT No."}: ${esc(vatNumber)}</div>` : ""}
    <div style="margin-top:10px"><b>${ar ? "العميل" : "Customer"}:</b> ${esc(q.customer)} ${q.phone ? "— " + esc(q.phone) : ""}</div>
    <div class="m">${ar ? "صالح حتى" : "Valid until"}: ${esc(q.validUntil)}</div>
    <table><tr><th>${ar ? "الصنف" : "Item"}</th><th>${ar ? "الكمية" : "Qty"}</th><th>${ar ? "السعر" : "Price"}</th><th>${ar ? "الإجمالي" : "Total"}</th></tr>
    ${q.items.map((l) => `<tr><td>${esc(l.name)}</td><td>${l.qty}</td><td>${fmt(l.price)}</td><td>${fmt(l.price * l.qty)}</td></tr>`).join("")}</table>
    <div class="t">${ar ? "الإجمالي" : "Total"}: ${fmt(total)} ${esc(currency)}</div>${q.notes ? `<p class="m">${esc(q.notes)}</p>` : ""}`;
  };
  const quoteWa = (q: Quote) => {
    const total = q.items.reduce((a, l) => a + l.price * l.qty, 0);
    const lines = q.items.map((l) => `• ${l.name} × ${l.qty} = ${fmt(l.price * l.qty)}`).join("\n");
    const msg = `${storeName}\n${ar ? "عرض سعر" : "Quotation"} ${q.num}\n${lines}\n${ar ? "الإجمالي" : "Total"}: ${fmt(total)} ${currency}\n${ar ? "صالح حتى" : "Valid until"} ${q.validUntil}`;
    return `https://wa.me/${(q.phone || "").replace(/[^0-9]/g, "")}?text=${encodeURIComponent(msg)}`;
  };

  /* ------------------------------ Stocktake ------------------------------ */
  const [stSearch, setStSearch] = useState("");
  const [counted, setCounted] = useState<Record<number, string>>({});
  const [stLimit, setStLimit] = useState(60);
  const [stNote, setStNote] = useState("");
  const stRows = useMemo(() => {
    const q = stSearch.trim().toLowerCase();
    return q ? activeProducts.filter((p) => p.name.toLowerCase().includes(q) || (p.barcode || "").includes(q)) : activeProducts;
  }, [stSearch, activeProducts]);
  const stDiffs = useMemo(() => {
    const out = [];
    for (const p of activeProducts) {
      const raw = counted[p.id];
      if (raw === undefined || raw === "") continue;
      const c = parseFloat(raw);
      if (!Number.isFinite(c)) continue;
      const sys = branchStock(p, activeBranchId);
      out.push({ id: p.id, name: p.name, system: sys, counted: c, diff: c - sys, costValue: (c - sys) * (p.cost || 0) });
    }
    return out;
  }, [counted, activeProducts]);
  const stChanged = stDiffs.filter((d) => d.diff !== 0);
  const stValue = stChanged.reduce((a, d) => a + d.costValue, 0);

  const applyStock = () => {
    if (stDiffs.length === 0) return;
    if (!confirm(ar ? `سيتم تعديل ${stChanged.length} صنف بحسب الجرد. متابعة؟` : `Adjust ${stChanged.length} items from this count?`)) return;
    props.onApplyStockTake({ by: cashierName, note: stNote, rows: stDiffs });
    setCounted({}); setStNote("");
  };

  /* ------------------------------ Statement ------------------------------ */
  const [stmtName, setStmtName] = useState("");
  const customerNames = useMemo(() => {
    const set = new Set<string>();
    for (const c of customers || []) if (c.name) set.add(c.name);
    for (const d of debts) if (d.type === "customer" && d.debtorName) set.add(d.debtorName);
    for (const s of sales) if (s.customer && !/^(عميل|نقدي|cash)/i.test(s.customer)) set.add(s.customer);
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [customers, debts, sales]);
  const stmt = useMemo(() => {
    if (!stmtName) return null;
    const mySales = sales.filter((s) => s.customer === stmtName);
    const myDebts = debts.filter((d) => d.type === "customer" && d.debtorName === stmtName);
    const debtTotal = myDebts.reduce((a, d) => a + d.amount, 0);
    const debtPaid = myDebts.reduce((a, d) => a + (d.paid || 0), 0);
    return { mySales, myDebts, debtTotal, debtPaid, salesTotal: mySales.reduce((a, s) => a + s.total, 0) };
  }, [stmtName, sales, debts]);

  const printStatement = () => {
    if (!stmt) return;
    const html = `<h1>${esc(storeName)}</h1><div class="m">${ar ? "كشف حساب" : "Statement"} — ${esc(stmtName)} — ${new Date().toLocaleDateString()}</div>
    <table><tr><th>${ar ? "التاريخ" : "Date"}</th><th>${ar ? "فاتورة" : "Invoice"}</th><th>${ar ? "الدفع" : "Method"}</th><th>${ar ? "المبلغ" : "Amount"}</th></tr>
    ${stmt.mySales.map((s) => `<tr><td>${new Date(s.date).toLocaleDateString()}</td><td>${esc(String(s.num))}</td><td>${esc(s.method)}</td><td>${fmt(s.total)}</td></tr>`).join("")}</table>
    <div class="t">${ar ? "إجمالي المشتريات" : "Total purchases"}: ${fmt(stmt.salesTotal)} ${esc(currency)}</div>
    <div class="t">${ar ? "الدين" : "Debt"}: ${fmt(stmt.debtTotal)} — ${ar ? "المسدّد" : "Paid"}: ${fmt(stmt.debtPaid)} — ${ar ? "المتبقي" : "Balance"}: ${fmt(stmt.debtTotal - stmt.debtPaid)} ${esc(currency)}</div>`;
    printHtml(`${ar ? "كشف حساب" : "Statement"} ${stmtName}`, html, ar);
  };

  /* ------------------------------ Audit ------------------------------ */
  const [auditQ, setAuditQ] = useState("");
  const auditRows = useMemo(() => {
    const q = auditQ.trim().toLowerCase();
    const list = [...audit].reverse();
    return (q ? list.filter((a) => (a.action + a.detail + a.user).toLowerCase().includes(q)) : list).slice(0, 200);
  }, [audit, auditQ]);

  const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
    <div className={`bg-white border border-slate-200 rounded-2xl p-4 shadow-sm ${className}`}>{children}</div>
  );

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-4" dir={ar ? "rtl" : "ltr"}>
      {!props.onlyTabs && (
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl font-black text-slate-800">{ar ? "المستندات والجرد" : "Documents & Stocktake"}</h1>
          <p className="text-xs text-slate-500 mt-1">{ar ? "مرتجعات، عروض أسعار، جرد، كشف حساب وسجل عمليات — كلها مربوطة بالمخزون والصندوق." : "Returns, quotations, stocktake, statements and audit — all linked to stock and cashbox."}</p>
        </div>
        <button onClick={() => onNavigate("pos")} className={`${btnGhost} flex items-center gap-1.5`}><Arrow size={14} />{ar ? "الرجوع للكاشير" : "Back to POS"}</button>
      </div>
      )}

      {tabs.length > 1 && (
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap border cursor-pointer transition-all ${tab === t.id ? "bg-teal-600 text-white border-teal-600" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`}>
            {t.icon}{t.label}
          </button>
        ))}
      </div>
      )}

      {tab === "returns" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <Card className="space-y-3">
            <h3 className="font-black text-sm text-slate-800">{ar ? "مرتجع جديد" : "New return"}</h3>
            <input className={inputCls} placeholder={ar ? "رقم الفاتورة الأصلية" : "Original invoice number"} value={invNum} onChange={(e) => { setInvNum(e.target.value); setRetQty({}); setRefundOverride(""); }} />
            {invNum.trim() && !foundSale && <p className="text-xs text-red-700 font-bold">{ar ? "لا توجد فاتورة بهذا الرقم" : "No invoice with this number"}</p>}
            {foundSale && (
              <>
                <div className="text-[11px] text-slate-500">{new Date(foundSale.date).toLocaleString()} · {foundSale.customer} · {fmt(foundSale.total)} {currency}</div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                  {foundSale.items.map((it) => {
                    const left = it.qty - (alreadyReturned.get(it.id) || 0);
                    return (
                      <div key={it.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                        <span className="font-bold text-slate-800 truncate">{it.emoji} {it.name}</span>
                        <span className="text-slate-500 shrink-0">{ar ? "قابل للإرجاع" : "returnable"}: {left}</span>
                        <input type="number" min="0" max={left} step="any" disabled={left <= 0} value={retQty[it.id] || ""} onChange={(e) => setRetQty({ ...retQty, [it.id]: e.target.value })} className="w-20 bg-bg-input border border-slate-300 rounded-lg px-2 py-1 text-xs font-mono" />
                      </div>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500">{ar ? "مبلغ الاسترداد" : "Refund amount"}</label>
                    <input type="number" step="any" className={inputCls} value={refundOverride !== "" ? refundOverride : suggestedRefund || ""} onChange={(e) => setRefundOverride(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-500">{ar ? "طريقة الاسترداد" : "Refund method"}</label>
                    <select className={inputCls} value={retMethod} onChange={(e) => setRetMethod(e.target.value)}>
                      <option value="cash">{ar ? "نقداً من الصندوق" : "Cash"}</option>
                      <option value="card">{ar ? "إلى البطاقة" : "Card"}</option>
                      <option value="credit">{ar ? "رصيد للعميل (بدون صرف)" : "Store credit (no payout)"}</option>
                    </select>
                  </div>
                </div>
                <input className={inputCls} placeholder={ar ? "سبب الإرجاع (اختياري)" : "Reason (optional)"} value={retReason} onChange={(e) => setRetReason(e.target.value)} />
                <button className={btnPrimary} disabled={retLines.length === 0} onClick={submitReturn}>{ar ? "تأكيد المرتجع" : "Confirm return"}</button>
              </>
            )}
          </Card>
          <Card>
            <h3 className="font-black text-sm text-slate-800 mb-2">{ar ? "سجل المرتجعات" : "Returns history"}</h3>
            {returns.length === 0 ? <p className="text-xs text-slate-500 py-6 text-center">{ar ? "لا توجد مرتجعات بعد" : "No returns yet"}</p> : (
              <ul className="divide-y divide-slate-100 text-xs">
                {[...returns].reverse().slice(0, 30).map((r) => (
                  <li key={r.id} className="py-2 flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-800">#{r.saleNum}</span>
                    <span className="text-slate-500 truncate">{r.items.map((i) => `${i.name}×${i.qty}`).join("، ")}</span>
                    <span className="font-black text-red-700 shrink-0">-{fmt(r.refund)} {currency}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {tab === "quotes" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <Card className="space-y-3">
            <h3 className="font-black text-sm text-slate-800">{ar ? "عرض سعر جديد" : "New quotation"}</h3>
            <div className="grid grid-cols-2 gap-2">
              <input className={inputCls} placeholder={ar ? "اسم العميل" : "Customer"} value={qCustomer} onChange={(e) => setQCustomer(e.target.value)} />
              <input className={inputCls} placeholder={ar ? "جوال العميل (واتساب)" : "Phone"} value={qPhone} onChange={(e) => setQPhone(e.target.value)} />
            </div>
            <div className="relative">
              <input className={inputCls} placeholder={ar ? "ابحث عن منتج بالاسم أو الباركود لإضافته" : "Search product to add"} value={qSearch} onChange={(e) => setQSearch(e.target.value)} />
              {qMatches.length > 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
                  {qMatches.map((p) => (
                    <button key={p.id} type="button" onClick={() => { setQLines((prev) => prev.some((l) => l.id === p.id) ? prev.map((l) => l.id === p.id ? { ...l, qty: l.qty + 1 } : l) : [...prev, { id: p.id, name: p.name, emoji: p.emoji, price: p.price, qty: 1 }]); setQSearch(""); }} className="w-full flex justify-between px-3 py-2 text-xs hover:bg-slate-50 cursor-pointer">
                      <span className="font-bold">{p.emoji} {p.name}</span><span className="text-slate-500">{fmt(p.price)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {qLines.length > 0 && (
              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
                {qLines.map((l) => (
                  <div key={l.id} className="flex items-center gap-2 px-3 py-2 text-xs">
                    <span className="font-bold flex-1 truncate">{l.emoji} {l.name}</span>
                    <input type="number" min="0" step="any" placeholder={ar ? "السعر" : "Price"} value={l.price || ""} onChange={(e) => setQLines(qLines.map((x) => x.id === l.id ? { ...x, price: parseFloat(e.target.value) || 0 } : x))} className="w-20 bg-bg-input border border-slate-300 rounded-lg px-2 py-1 font-mono" />
                    <input type="number" min="0" step="any" placeholder={ar ? "الكمية" : "Qty"} value={l.qty || ""} onChange={(e) => setQLines(qLines.map((x) => x.id === l.id ? { ...x, qty: parseFloat(e.target.value) || 0 } : x))} className="w-16 bg-bg-input border border-slate-300 rounded-lg px-2 py-1 font-mono" />
                    <button onClick={() => setQLines(qLines.filter((x) => x.id !== l.id))} className="text-red-600 cursor-pointer"><Trash2 size={14} /></button>
                  </div>
                ))}
                <div className="px-3 py-2 text-xs font-black flex justify-between"><span>{ar ? "الإجمالي" : "Total"}</span><span>{fmt(qTotal)} {currency}</span></div>
              </div>
            )}
            <div className="grid grid-cols-3 gap-2">
              <input type="number" className={inputCls} value={qDays} onChange={(e) => setQDays(e.target.value)} placeholder={ar ? "الصلاحية بالأيام" : "Valid days"} />
              <input className={`${inputCls} col-span-2`} placeholder={ar ? "ملاحظات (اختياري)" : "Notes"} value={qNotes} onChange={(e) => setQNotes(e.target.value)} />
            </div>
            <button className={btnPrimary} disabled={qLines.length === 0} onClick={saveQuote}>{ar ? "حفظ عرض السعر" : "Save quotation"}</button>
          </Card>
          <Card>
            <h3 className="font-black text-sm text-slate-800 mb-2">{ar ? "عروض الأسعار" : "Quotations"}</h3>
            {quotes.length === 0 ? <p className="text-xs text-slate-500 py-6 text-center">{ar ? "لا توجد عروض أسعار" : "No quotations"}</p> : (
              <ul className="divide-y divide-slate-100">
                {[...quotes].reverse().slice(0, 30).map((q) => {
                  const total = q.items.reduce((a, l) => a + l.price * l.qty, 0);
                  const expired = q.status === "open" && q.validUntil < new Date().toISOString().slice(0, 10);
                  return (
                    <li key={q.id} className="py-2.5 text-xs space-y-1.5">
                      <div className="flex justify-between gap-2">
                        <span className="font-black text-slate-800">{q.num} · {q.customer}</span>
                        <span className="font-black text-teal-700">{fmt(total)} {currency}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[11px] ${q.status === "converted" ? "text-teal-700" : q.status === "accepted" ? "text-amber-700" : expired ? "text-red-700" : "text-slate-500"}`}>
                          {q.status === "converted" ? (ar ? "تم تحويله لفاتورة" : "Converted") : q.status === "accepted" ? (ar ? "وافق العميل — بانتظار استلام الدفع" : "Accepted — awaiting payment") : expired ? (ar ? "منتهي" : "Expired") : `${ar ? "صالح حتى" : "Valid until"} ${q.validUntil}`}
                        </span>
                        <div className="flex gap-1.5">
                          <button className={btnGhost} onClick={() => printHtml(q.num, quoteHtml(q), ar)} title="print"><Printer size={13} /></button>
                          <a className={btnGhost} href={quoteWa(q)} target="_blank" rel="noreferrer" title="whatsapp"><MessageCircle size={13} /></a>
                          {q.status === "open" && <button className={`${btnGhost} !bg-amber-50 !text-amber-800`} onClick={() => props.onAcceptQuote(q)}>{ar ? "موافقة العميل" : "Customer accepted"}</button>}
                          {q.status === "accepted" && <button className={`${btnGhost} !bg-teal-50 !text-teal-800`} onClick={() => props.onConvertQuote(q)}>{ar ? "استلام الدفع وتحويل لفاتورة" : "Receive payment & to invoice"}</button>}
                          <button className={`${btnGhost} !text-red-700`} onClick={() => confirm(ar ? "حذف العرض؟" : "Delete quotation?") && props.onDeleteQuote(q.id)}><Trash2 size={13} /></button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      )}

      {tab === "stocktake" && (
        <div className="space-y-3">
          <Card className="space-y-3">
            <div className="flex flex-wrap gap-2 items-center justify-between">
              <input className={`${inputCls} sm:max-w-xs`} placeholder={ar ? "ابحث بالاسم أو الباركود" : "Search name or barcode"} value={stSearch} onChange={(e) => { setStSearch(e.target.value); setStLimit(60); }} />
              <div className="text-xs font-bold text-slate-600">
                {ar ? "تم عدّ" : "Counted"} {stDiffs.length} · {ar ? "فروقات" : "differences"} {stChanged.length} · {ar ? "قيمة الفرق" : "value"}{" "}
                <span className={stValue < 0 ? "text-red-700" : "text-teal-700"}>{fmt(stValue)} {currency}</span>
              </div>
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600"><tr>
                  <th className="p-2.5 text-start">{ar ? "المنتج" : "Product"}</th><th className="p-2.5">{ar ? "بالنظام" : "System"}</th><th className="p-2.5">{ar ? "الفعلي" : "Counted"}</th><th className="p-2.5">{ar ? "الفرق" : "Diff"}</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {stRows.slice(0, stLimit).map((p) => {
                    const raw = counted[p.id];
                    const sysQty = branchStock(p, activeBranchId);
                    const diff = raw !== undefined && raw !== "" ? (parseFloat(raw) || 0) - sysQty : null;
                    return (
                      <tr key={p.id}>
                        <td className="p-2.5 font-bold text-slate-800">{p.emoji} {p.name}</td>
                        <td className="p-2.5 text-center font-mono">{fmt(sysQty)}</td>
                        <td className="p-2.5 text-center"><input type="number" step="any" min="0" value={raw ?? ""} onChange={(e) => setCounted({ ...counted, [p.id]: e.target.value })} className="w-24 text-center bg-bg-input border border-slate-300 rounded-lg px-2 py-1 font-mono" /></td>
                        <td className={`p-2.5 text-center font-black ${diff === null ? "text-slate-300" : diff === 0 ? "text-teal-700" : "text-red-700"}`}>{diff === null ? "—" : diff > 0 ? `+${fmt(diff)}` : fmt(diff)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {stRows.length > stLimit && <button className={btnGhost} onClick={() => setStLimit((n) => n + 100)}>{ar ? `عرض المزيد (${stRows.length - stLimit})` : `Show more (${stRows.length - stLimit})`}</button>}
            <div className="flex flex-wrap gap-2 items-center">
              <input className={`${inputCls} sm:max-w-xs`} placeholder={ar ? "ملاحظة الجرد (اختياري)" : "Note"} value={stNote} onChange={(e) => setStNote(e.target.value)} />
              <button className={btnPrimary} disabled={stDiffs.length === 0} onClick={applyStock}><span className="inline-flex items-center gap-1.5"><CheckCircle2 size={14} />{ar ? "اعتماد الجرد وتعديل المخزون" : "Apply count"}</span></button>
            </div>
          </Card>
          {stockTakes.length > 0 && (
            <Card>
              <h3 className="font-black text-sm text-slate-800 mb-2">{ar ? "عمليات الجرد السابقة" : "Previous counts"}</h3>
              <ul className="divide-y divide-slate-100 text-xs">
                {[...stockTakes].reverse().slice(0, 10).map((t) => (
                  <li key={t.id} className="py-2 flex justify-between gap-2">
                    <span className="font-bold">{new Date(t.date).toLocaleString()}</span>
                    <span className="text-slate-500">{t.rows.length} {ar ? "صنف" : "items"} · {t.rows.filter((r) => r.diff !== 0).length} {ar ? "فرق" : "diffs"}</span>
                    <span className={`font-black ${t.rows.reduce((a, r) => a + r.costValue, 0) < 0 ? "text-red-700" : "text-teal-700"}`}>{fmt(t.rows.reduce((a, r) => a + r.costValue, 0))} {currency}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}

      {tab === "statement" && (
        <Card className="space-y-3">
          <div className="flex flex-wrap gap-2 items-center justify-between">
            <select className={`${inputCls} sm:max-w-xs`} value={stmtName} onChange={(e) => setStmtName(e.target.value)}>
              <option value="">{ar ? "اختر العميل" : "Choose customer"}</option>
              {customerNames.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            {stmt && <button className={`${btnGhost} flex items-center gap-1.5`} onClick={printStatement}><Printer size={14} />{ar ? "طباعة الكشف" : "Print"}</button>}
          </div>
          {!stmt ? <p className="text-xs text-slate-500 py-6 text-center">{ar ? "اختر عميلاً لعرض مشترياته وديونه" : "Pick a customer to see purchases and debts"}</p> : (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                {[
                  [ar ? "إجمالي المشتريات" : "Purchases", stmt.salesTotal],
                  [ar ? "إجمالي الدين" : "Debt", stmt.debtTotal],
                  [ar ? "المسدّد" : "Paid", stmt.debtPaid],
                  [ar ? "المتبقي" : "Balance", stmt.debtTotal - stmt.debtPaid]
                ].map(([l, v]) => (
                  <div key={String(l)} className="rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="text-slate-500 font-bold">{l}</div><div className="text-base font-black text-slate-800 mt-1">{fmt(v as number)} <span className="text-[10px] text-slate-500">{currency}</span></div></div>
                ))}
              </div>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs"><thead className="bg-slate-50 text-slate-600"><tr><th className="p-2.5 text-start">{ar ? "التاريخ" : "Date"}</th><th className="p-2.5">{ar ? "الفاتورة" : "Invoice"}</th><th className="p-2.5">{ar ? "الدفع" : "Method"}</th><th className="p-2.5">{ar ? "المبلغ" : "Amount"}</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">{stmt.mySales.slice(-100).reverse().map((s) => (<tr key={`${s.num}-${s.date}`}><td className="p-2.5">{new Date(s.date).toLocaleDateString()}</td><td className="p-2.5 text-center font-mono">{s.num}</td><td className="p-2.5 text-center">{s.method}</td><td className="p-2.5 text-center font-black">{fmt(s.total)}</td></tr>))}</tbody></table>
              </div>
            </>
          )}
        </Card>
      )}

      {tab === "einvoice" && (
        <Card className="space-y-3">
          <div className="bg-teal-50 border border-teal-200 rounded-2xl p-3 text-xs font-bold text-teal-800">{ar ? "هذا تصدير XML للاطلاع فقط. الربط الرسمي مع هيئة الزكاة (التوقيع والإرسال والاعتماد) من: النظام ← الفوترة الإلكترونية." : "Preview export only. Official ZATCA integration: System → E-invoicing."}</div>
          <p className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-100 rounded-xl p-3 leading-relaxed">{ar ? "تصدير بصيغة UBL 2.1 مع رقم تسلسلي (ICV) وسلسلة تجزئة (PIH) ورمز QR. هذا تصدير جاهز للمراجعة وليس اعتماداً أو إرسالاً فعلياً لهيئة الزكاة (ZATCA)؛ الاعتماد الرسمي يحتاج شهادة تسجيل (CSID) من الهيئة." : "UBL 2.1 export with sequence (ICV), previous-hash chain and QR. This is NOT cleared/reported to ZATCA, which requires an authority-issued CSID certificate."}</p>
          {!vatNumber && <p className="text-xs font-bold text-red-700">{ar ? "الرقم الضريبي للمنشأة غير مضبوط في الإعدادات." : "Seller VAT number is not set."}</p>}
          <div className="flex gap-2">
            <button className={btnPrimary} disabled={sales.length === 0} onClick={async () => { const ch = await buildChain(sales); const xml = ch.map((c) => buildUblXml(c.sale, { name: storeName, vat: vatNumber, address, currency: currency }, c.icv, c.pih)).join("\n"); downloadText("rawaj-invoices.xml", xml); }}>{ar ? "تصدير كل الفواتير (XML)" : "Export all (XML)"}</button>
          </div>
          <EInvList sales={sales} ar={ar} storeName={storeName} vatNumber={vatNumber} address={address} currency={currency} btnGhost={btnGhost} />
        </Card>
      )}

      {tab === "audit" && (
        <Card className="space-y-3">
          <input className={`${inputCls} sm:max-w-xs`} placeholder={ar ? "ابحث في السجل" : "Search log"} value={auditQ} onChange={(e) => setAuditQ(e.target.value)} />
          {auditRows.length === 0 ? <p className="text-xs text-slate-500 py-6 text-center">{ar ? "لا توجد عمليات مسجلة بعد" : "No entries yet"}</p> : (
            <ul className="divide-y divide-slate-100 text-xs">
              {auditRows.map((a) => (
                <li key={a.id} className="py-2 flex items-start gap-3">
                  <span className="font-mono text-slate-400 shrink-0">{new Date(a.at).toLocaleString()}</span>
                  <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 font-black shrink-0">{a.action}</span>
                  <span className="text-slate-700 flex-1">{a.detail}</span>
                  <span className="text-slate-400 shrink-0">{a.user}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  );
};

const EInvList: React.FC<{ sales: Sale[]; ar: boolean; storeName: string; vatNumber: string; address: string; currency: string; btnGhost: string }> = ({ sales, ar, storeName, vatNumber, address, currency, btnGhost }) => {
  const [limit, setLimit] = useState(30);
  const rows = useMemo(() => [...sales].sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit), [sales, limit]);
  const one = async (num: string) => {
    const ch = await buildChain(sales);
    const c = ch.find((x) => x.sale.num === num);
    if (c) downloadText(`${num}.xml`, buildUblXml(c.sale, { name: storeName, vat: vatNumber, address, currency }, c.icv, c.pih));
  };
  return (
    <div>
      <ul className="divide-y divide-slate-100 text-xs">
        {rows.map((x) => (
          <li key={x.num} className="py-2 flex items-center gap-3 justify-between">
            <span className="font-black">{x.num}</span><span className="text-slate-500">{new Date(x.date).toLocaleDateString()}</span>
            <span className="font-bold">{x.total.toFixed(2)}</span>
            <button className={btnGhost} onClick={() => one(x.num)}>XML</button>
          </li>
        ))}
      </ul>
      {sales.length > limit && <button className={`${btnGhost} mt-2`} onClick={() => setLimit(limit + 50)}>{ar ? "عرض المزيد" : "Show more"}</button>}
    </div>
  );
};
