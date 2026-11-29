import React, { useMemo, useState } from "react";
import { Search, Download, Printer, Undo2, Eye } from "lucide-react";
import type { Sale, SaleReturn } from "../types";

interface Props {
  sales: Sale[]; returns: SaleReturn[]; currency: string; lang: string;
  onOpenReceipt: (s: Sale, print: boolean) => void; onNavigate: (page: string) => void;
}
const fmt = (n: number) => (Number.isFinite(n) ? n : 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
const PAGE = 50;

export const InvoicesView: React.FC<Props> = ({ sales, returns, currency, lang, onOpenReceipt, onNavigate }) => {
  const ar = lang === "ar";
  const [q, setQ] = useState("");
  const [method, setMethod] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const retBySale = useMemo(() => { const m = new Map<string, number>(); for (const r of returns) m.set(String(r.saleNum), (m.get(String(r.saleNum)) || 0) + r.refund); return m; }, [returns]);
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    const f = from ? new Date(from + "T00:00:00").getTime() : 0;
    const e = to ? new Date(to + "T23:59:59").getTime() : Infinity;
    return [...sales].filter((s) => {
      const ts = new Date(s.date).getTime();
      if (ts < f || ts > e) return false;
      if (method !== "all" && s.method !== method) return false;
      const ref = retBySale.get(String(s.num)) || 0;
      if (status === "returned" && ref <= 0) return false;
      if (status === "clean" && ref > 0) return false;
      if (t && !(String(s.num).includes(t) || (s.customer || "").toLowerCase().includes(t) || (s.cashier || "").toLowerCase().includes(t))) return false;
      return true;
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [sales, q, method, from, to, status, retBySale]);

  const total = rows.reduce((a, s) => a + s.total, 0);
  const tax = rows.reduce((a, s) => a + s.tax, 0);
  const refunds = rows.reduce((a, s) => a + (retBySale.get(String(s.num)) || 0), 0);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const cur = Math.min(page, pages);
  const shown = rows.slice((cur - 1) * PAGE, cur * PAGE);
  const mLabel: Record<string, string> = { cash: ar ? "نقداً" : "Cash", card: ar ? "بطاقة" : "Card", transfer: ar ? "تحويل" : "Transfer", mixed: ar ? "مختلط" : "Mixed" };

  const exportCsv = () => {
    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const head = ["رقم الفاتورة", "التاريخ", "العميل", "الكاشير", "الدفع", "الإجمالي قبل الضريبة", "الضريبة", "الخصم", "الإجمالي", "المرتجع"];
    const lines = rows.map((s) => [s.num, new Date(s.date).toLocaleString(), s.customer, s.cashier, mLabel[s.method] || s.method, (s.total - s.tax).toFixed(2), s.tax.toFixed(2), s.disc, s.total.toFixed(2), (retBySale.get(String(s.num)) || 0).toFixed(2)].map(esc).join(","));
    const blob = new Blob(["﻿" + [head.map(esc).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `invoices-${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const inp = "bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-teal-500";

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-4" dir={ar ? "rtl" : "ltr"}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div><h1 className="text-xl font-black text-slate-800">{ar ? "الفواتير" : "Invoices"}</h1><p className="text-xs text-slate-500 mt-1">{ar ? "كل فواتير البيع، ابحث وافلتر واطبع وصدّر." : "Every sales invoice: search, filter, print, export."}</p></div>
        <div className="flex gap-2">
          <button onClick={exportCsv} disabled={!rows.length} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-black text-slate-700 cursor-pointer disabled:opacity-40"><Download size={14} />{ar ? "تصدير Excel/CSV" : "Export CSV"}</button>
          <button onClick={() => onNavigate("pos")} className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black cursor-pointer">{ar ? "+ فاتورة جديدة" : "+ New invoice"}</button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {[[ar ? "عدد الفواتير" : "Invoices", String(rows.length)], [ar ? "إجمالي المبيعات" : "Total", `${fmt(total)} ${currency}`], [ar ? "الضريبة" : "VAT", `${fmt(tax)} ${currency}`], [ar ? "المرتجعات" : "Refunds", `${fmt(refunds)} ${currency}`]].map(([l, v]) => (
          <div key={l} className="bg-white border border-slate-200 rounded-2xl px-4 py-3"><div className="text-[11px] font-bold text-slate-500">{l}</div><div className="text-lg font-black text-slate-800">{v}</div></div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-3 flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[180px]"><Search size={14} className="absolute top-1/2 -translate-y-1/2 right-3 text-slate-400" /><input className={`${inp} w-full pr-9`} placeholder={ar ? "رقم الفاتورة أو العميل أو الكاشير" : "Number, customer or cashier"} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
        <select className={inp} value={method} onChange={(e) => { setMethod(e.target.value); setPage(1); }}><option value="all">{ar ? "كل طرق الدفع" : "All payments"}</option>{Object.entries(mLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select className={inp} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="all">{ar ? "كل الحالات" : "All"}</option><option value="returned">{ar ? "بها مرتجع" : "With returns"}</option><option value="clean">{ar ? "بدون مرتجع" : "No returns"}</option></select>
        <input type="date" className={inp} value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
        <input type="date" className={inp} value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-xs min-w-[760px]">
          <thead className="bg-slate-50 text-slate-500"><tr>{[ar ? "رقم" : "#", ar ? "التاريخ" : "Date", ar ? "العميل" : "Customer", ar ? "الكاشير" : "Cashier", ar ? "الدفع" : "Payment", ar ? "الضريبة" : "VAT", ar ? "الإجمالي" : "Total", ar ? "الحالة" : "Status", ""].map((h, i) => <th key={i} className="p-3 text-start font-black">{h}</th>)}</tr></thead>
          <tbody>
            {shown.length === 0 && <tr><td colSpan={9} className="p-8 text-center text-slate-400">{ar ? "لا توجد فواتير مطابقة." : "No matching invoices."}</td></tr>}
            {shown.map((s) => { const ref = retBySale.get(String(s.num)) || 0; return (
              <tr key={s.num} className="border-t border-slate-100 hover:bg-slate-50/70">
                <td className="p-3 font-black text-slate-800">#{s.num}</td>
                <td className="p-3 text-slate-600">{new Date(s.date).toLocaleString(ar ? "ar-EG" : "en-US", { dateStyle: "short", timeStyle: "short" })}</td>
                <td className="p-3 text-slate-700 font-bold">{s.customer || (ar ? "عميل نقدي" : "Walk-in")}</td>
                <td className="p-3 text-slate-500">{s.cashier}</td>
                <td className="p-3"><span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold">{mLabel[s.method] || s.method}</span></td>
                <td className="p-3 text-slate-500">{fmt(s.tax)}</td>
                <td className="p-3 font-black text-slate-800">{fmt(s.total)} {currency}</td>
                <td className="p-3">{ref > 0 ? <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold">{ar ? `مرتجع ${fmt(ref)}` : `Refund ${fmt(ref)}`}</span> : <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-bold">{ar ? "مكتملة" : "Paid"}</span>}</td>
                <td className="p-3"><div className="flex gap-1.5 justify-end">
                  <button title={ar ? "عرض" : "View"} onClick={() => onOpenReceipt(s, false)} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"><Eye size={14} /></button>
                  <button title={ar ? "طباعة" : "Print"} onClick={() => onOpenReceipt(s, true)} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"><Printer size={14} /></button>
                  <button title={ar ? "إنشاء مرتجع" : "Return"} onClick={() => onNavigate("sales_docs")} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"><Undo2 size={14} /></button>
                </div></td>
              </tr>); })}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-xs font-bold text-slate-600">
          <button disabled={cur <= 1} onClick={() => setPage(cur - 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white cursor-pointer disabled:opacity-40">{ar ? "السابق" : "Prev"}</button>
          <span>{cur} / {pages}</span>
          <button disabled={cur >= pages} onClick={() => setPage(cur + 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white cursor-pointer disabled:opacity-40">{ar ? "التالي" : "Next"}</button>
        </div>
      )}
    </div>
  );
};
