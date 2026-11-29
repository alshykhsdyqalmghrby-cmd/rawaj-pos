import React, { useMemo, useState } from "react";
import { Plus, Trash2, Download, TrendingUp, TrendingDown } from "lucide-react";
import type { CashTransaction } from "../types";
import { isRefundTx } from "../utils/returnsMath";

interface Props {
  transactions: CashTransaction[]; currency: string; lang: string;
  onSave: (t: Omit<CashTransaction, "id">) => void; onDelete: (id: number) => void;
}
const fmt = (n: number) => (Number.isFinite(n) ? n : 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
const EXP_CATS = ["إيجار", "رواتب", "كهرباء وماء", "اتصالات وإنترنت", "نقل وشحن", "صيانة", "تسويق", "مستلزمات", "ضرائب ورسوم", "أخرى"];
const INC_CATS = ["مبيعات خارج الكاشير", "خدمات", "عمولات", "إيجارات مقبوضة", "أخرى"];
const isOut = (t: CashTransaction) => t.type === "out" || t.type === "salary" || t.type === "supplier_pay";
const isIn = (t: CashTransaction) => t.type === "in" || t.type === "debt_collect";

export const ExpensesView: React.FC<Props> = ({ transactions, currency, lang, onSave, onDelete }) => {
  const ar = lang === "ar";
  const [kind, setKind] = useState<"out" | "in">("out");
  const [cat, setCat] = useState(EXP_CATS[0]);
  const [amount, setAmount] = useState("");
  const [desc, setDesc] = useState("");
  const [method, setMethod] = useState<"cash" | "card" | "transfer">("cash");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [filter, setFilter] = useState<"all" | "out" | "in">("all");
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [err, setErr] = useState("");

  const rows = useMemo(() => transactions.filter((t) => !isRefundTx(t.desc) && (month === "" || (t.date || "").startsWith(month)) && (filter === "all" || (filter === "out" ? isOut(t) : isIn(t)))).sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id)), [transactions, month, filter]);
  const out = rows.filter(isOut).reduce((a, t) => a + t.amount, 0);
  const inc = rows.filter(isIn).reduce((a, t) => a + t.amount, 0);
  const byCat = useMemo(() => { const m = new Map<string, number>(); for (const t of rows.filter(isOut)) { const k = (t.desc.match(/^\[(.+?)\]/)?.[1]) || (t.type === "salary" ? "رواتب" : t.type === "supplier_pay" ? "موردون" : "أخرى"); m.set(k, (m.get(k) || 0) + t.amount); } return [...m.entries()].sort((a, b) => b[1] - a[1]); }, [rows]);

  const submit = () => {
    const v = parseFloat(amount);
    if (!(v > 0)) { setErr(ar ? "أدخل مبلغاً صحيحاً" : "Enter a valid amount"); return; }
    onSave({ type: kind, desc: `[${cat}] ${desc.trim()}`.trim(), amount: v, date, paymentMethod: method, isBank: method !== "cash" });
    setAmount(""); setDesc(""); setErr("");
  };
  const exportCsv = () => {
    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = rows.map((t) => [t.date, isOut(t) ? "مصروف" : "إيراد", t.desc, t.amount, t.paymentMethod || "", t.cashier || ""].map(esc).join(","));
    const blob = new Blob(["﻿" + [["التاريخ", "النوع", "البيان", "المبلغ", "الدفع", "المستخدم"].map(esc).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `cashflow-${month || "all"}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const inp = "bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-teal-500";
  const maxCat = Math.max(1, ...byCat.map((c) => c[1]));

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-4" dir={ar ? "rtl" : "ltr"}>
      <div><h1 className="text-xl font-black text-slate-800">{ar ? "المصروفات والإيرادات" : "Expenses & income"}</h1><p className="text-xs text-slate-500 mt-1">{ar ? "سجّل كل مصروف وإيراد خارج المبيعات؛ يُحتسب تلقائياً في الخزينة والتقارير." : "Record non-sales money in and out; it flows into the cashbox and reports."}</p></div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 flex items-center gap-3"><TrendingDown className="text-rose-600" size={20} /><div><div className="text-[11px] font-bold text-slate-500">{ar ? "المصروفات" : "Expenses"}</div><div className="text-lg font-black">{fmt(out)} {currency}</div></div></div>
        <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 flex items-center gap-3"><TrendingUp className="text-emerald-600" size={20} /><div><div className="text-[11px] font-bold text-slate-500">{ar ? "الإيرادات" : "Income"}</div><div className="text-lg font-black">{fmt(inc)} {currency}</div></div></div>
        <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3"><div className="text-[11px] font-bold text-slate-500">{ar ? "الصافي" : "Net"}</div><div className={`text-lg font-black ${inc - out >= 0 ? "text-teal-700" : "text-rose-600"}`}>{fmt(inc - out)} {currency}</div></div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5 xl:col-span-1">
          <h3 className="font-black text-sm text-slate-800">{ar ? "تسجيل حركة" : "New entry"}</h3>
          <div className="grid grid-cols-2 gap-1.5">
            {([["out", ar ? "مصروف" : "Expense"], ["in", ar ? "إيراد" : "Income"]] as const).map(([k, l]) => (
              <button key={k} onClick={() => { setKind(k); setCat((k === "out" ? EXP_CATS : INC_CATS)[0]); }} className={`py-2 rounded-xl text-xs font-black border cursor-pointer ${kind === k ? (k === "out" ? "bg-rose-50 border-rose-300 text-rose-800" : "bg-emerald-50 border-emerald-300 text-emerald-800") : "bg-white border-slate-200 text-slate-600"}`}>{l}</button>
            ))}
          </div>
          <select className={`${inp} w-full`} value={cat} onChange={(e) => setCat(e.target.value)}>{(kind === "out" ? EXP_CATS : INC_CATS).map((c) => <option key={c}>{c}</option>)}</select>
          <input className={`${inp} w-full`} type="number" min="0" step="any" placeholder={ar ? "المبلغ" : "Amount"} value={amount} onChange={(e) => setAmount(e.target.value)} />
          <input className={`${inp} w-full`} placeholder={ar ? "البيان (اختياري)" : "Description"} value={desc} onChange={(e) => setDesc(e.target.value)} />
          <div className="grid grid-cols-2 gap-2"><input type="date" className={inp} value={date} onChange={(e) => setDate(e.target.value)} /><select className={inp} value={method} onChange={(e) => setMethod(e.target.value as any)}><option value="cash">{ar ? "نقداً" : "Cash"}</option><option value="card">{ar ? "بطاقة" : "Card"}</option><option value="transfer">{ar ? "تحويل" : "Transfer"}</option></select></div>
          {err && <p className="text-xs font-bold text-rose-700">{err}</p>}
          <button onClick={submit} className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black cursor-pointer"><Plus size={14} />{ar ? "حفظ الحركة" : "Save entry"}</button>
        </div>

        <div className="xl:col-span-2 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <h3 className="font-black text-sm text-slate-800 mb-3">{ar ? "المصروفات حسب البند" : "Expenses by category"}</h3>
            {byCat.length === 0 ? <p className="text-xs text-slate-400">{ar ? "لا مصروفات في هذه الفترة." : "No expenses in this period."}</p> : (
              <ul className="space-y-2">{byCat.map(([k, v]) => (
                <li key={k} className="text-xs"><div className="flex justify-between mb-1"><span className="font-bold text-slate-700">{k}</span><span className="font-black">{fmt(v)} {currency}</span></div><div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-teal-500" style={{ width: `${(v / maxCat) * 100}%` }} /></div></li>
              ))}</ul>
            )}
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl">
            <div className="p-3 flex flex-wrap gap-2 items-center border-b border-slate-100">
              <input type="month" className={inp} value={month} onChange={(e) => setMonth(e.target.value)} />
              <select className={inp} value={filter} onChange={(e) => setFilter(e.target.value as any)}><option value="all">{ar ? "الكل" : "All"}</option><option value="out">{ar ? "مصروفات" : "Expenses"}</option><option value="in">{ar ? "إيرادات" : "Income"}</option></select>
              <button onClick={() => setMonth("")} className="text-[11px] font-bold text-slate-500 cursor-pointer">{ar ? "كل الشهور" : "All months"}</button>
              <button onClick={exportCsv} disabled={!rows.length} className="ms-auto flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-black text-slate-700 cursor-pointer disabled:opacity-40"><Download size={13} />CSV</button>
            </div>
            <div className="overflow-x-auto"><table className="w-full text-xs min-w-[560px]"><thead className="bg-slate-50 text-slate-500"><tr>{[ar ? "التاريخ" : "Date", ar ? "النوع" : "Type", ar ? "البيان" : "Description", ar ? "المبلغ" : "Amount", ""].map((h, i) => <th key={i} className="p-3 text-start font-black">{h}</th>)}</tr></thead>
              <tbody>
                {rows.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate-400">{ar ? "لا حركات." : "No entries."}</td></tr>}
                {rows.slice(0, 200).map((t) => (
                  <tr key={t.id} className="border-t border-slate-100"><td className="p-3 text-slate-600">{t.date}</td><td className="p-3"><span className={`px-2 py-0.5 rounded-full font-bold ${isOut(t) ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{isOut(t) ? (ar ? "مصروف" : "Expense") : (ar ? "إيراد" : "Income")}</span></td><td className="p-3 text-slate-700 font-bold">{t.desc}</td><td className="p-3 font-black">{fmt(t.amount)} {currency}</td><td className="p-3"><button title={ar ? "حذف" : "Delete"} onClick={() => { if (confirm(ar ? "حذف هذه الحركة؟" : "Delete this entry?")) onDelete(t.id); }} className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-rose-600 cursor-pointer"><Trash2 size={13} /></button></td></tr>
                ))}
              </tbody></table></div>
          </div>
        </div>
      </div>
    </div>
  );
};
