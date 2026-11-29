import React, { useMemo, useState } from "react";
import { Plus, Trash2, Download } from "lucide-react";
import { DEFAULT_ACCOUNTS } from "../utils/bizTypes";
import type { BizData, Account, AccountType, JournalLine } from "../utils/bizTypes";

interface Props { page: "accounts" | "journal" | "trial_balance"; data: BizData; onChange: (d: BizData) => void; currency: string; lang: string; onNavigate: (p: string) => void }
const fmt = (n: number) => (Number.isFinite(n) ? n : 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const inp = "w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-teal-500";
const TYPE_AR: Record<AccountType, string> = { asset: "أصول", liability: "خصوم", equity: "حقوق ملكية", revenue: "إيرادات", expense: "مصروفات" };
const TYPE_ORDER: AccountType[] = ["asset", "liability", "equity", "revenue", "expense"];
const today = () => new Date().toISOString().slice(0, 10);
const emptyLines = (): JournalLine[] => [{ accountId: 0, debit: 0, credit: 0 }, { accountId: 0, debit: 0, credit: 0 }];

export const AccountingView: React.FC<Props> = ({ page, data, onChange, currency, lang, onNavigate }) => {
  const ar = lang === "ar";
  const [code, setCode] = useState(""); const [name, setName] = useState(""); const [type, setType] = useState<AccountType>("asset");
  const [date, setDate] = useState(today()); const [memo, setMemo] = useState(""); const [lines, setLines] = useState<JournalLine[]>(emptyLines());
  const [err, setErr] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState("");

  const sorted = useMemo(() => [...data.accounts].sort((a, b) => a.code.localeCompare(b.code)), [data.accounts]);
  const accName = (id: number) => { const a = data.accounts.find((x) => x.id === id); return a ? `${a.code} ${a.name}` : "—"; };

  const seed = () => onChange({ ...data, accounts: DEFAULT_ACCOUNTS.map((a, i) => ({ ...a, id: Date.now() + i })) });
  const addAccount = () => {
    if (!code.trim() || !name.trim()) { setErr(ar ? "اكتب كود الحساب واسمه" : "Code and name required"); return; }
    if (data.accounts.some((a) => a.code === code.trim())) { setErr(ar ? "هذا الكود مستخدم" : "Code already used"); return; }
    onChange({ ...data, accounts: [...data.accounts, { id: Date.now(), code: code.trim(), name: name.trim(), type }] }); setCode(""); setName(""); setErr("");
  };
  const used = (id: number) => data.journal.some((j) => j.lines.some((l) => l.accountId === id));

  const totalD = lines.reduce((a, l) => a + (l.debit || 0), 0), totalC = lines.reduce((a, l) => a + (l.credit || 0), 0);
  const setLine = (i: number, p: Partial<JournalLine>) => setLines(lines.map((l, k) => (k === i ? { ...l, ...p } : l)));
  const saveEntry = () => {
    const ok = lines.filter((l) => l.accountId && (l.debit > 0 || l.credit > 0));
    if (ok.length < 2) { setErr(ar ? "القيد يحتاج سطرين على الأقل" : "At least two lines"); return; }
    if (ok.some((l) => l.debit > 0 && l.credit > 0)) { setErr(ar ? "السطر الواحد إما مدين أو دائن" : "A line is debit or credit, not both"); return; }
    const d = ok.reduce((a, l) => a + l.debit, 0), c = ok.reduce((a, l) => a + l.credit, 0);
    if (Math.abs(d - c) > 0.005) { setErr(ar ? "القيد غير متوازن: المدين يجب أن يساوي الدائن" : "Entry not balanced"); return; }
    onChange({ ...data, journal: [{ id: Date.now(), date, memo: memo.trim(), lines: ok }, ...data.journal] }); setLines(emptyLines()); setMemo(""); setErr("");
  };

  const tb = useMemo(() => {
    const rows = sorted.map((a) => {
      let d = 0, c = 0;
      for (const j of data.journal) { if ((from && j.date < from) || (to && j.date > to)) continue; for (const l of j.lines) if (l.accountId === a.id) { d += l.debit; c += l.credit; } }
      return { a, d, c };
    }).filter((r) => r.d || r.c);
    return rows;
  }, [sorted, data.journal, from, to]);
  const sumD = tb.reduce((a, r) => a + r.d, 0), sumC = tb.reduce((a, r) => a + r.c, 0);
  const rev = tb.filter((r) => r.a.type === "revenue").reduce((a, r) => a + (r.c - r.d), 0);
  const exp = tb.filter((r) => r.a.type === "expense").reduce((a, r) => a + (r.d - r.c), 0);
  const exportCsv = () => {
    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rowsCsv = tb.map((r) => [r.a.code, r.a.name, TYPE_AR[r.a.type], r.d, r.c, r.d - r.c].map(esc).join(","));
    const blob = new Blob(["﻿" + [["الكود", "الحساب", "النوع", "مدين", "دائن", "الرصيد"].map(esc).join(","), ...rowsCsv].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "trial-balance.csv"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const needAccounts = data.accounts.length === 0;
  const Empty = () => (
    <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center space-y-3">
      <div className="text-xs font-bold text-slate-500">{ar ? "لا يوجد دليل حسابات بعد." : "No chart of accounts yet."}</div>
      <button type="button" onClick={seed} className="bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black px-4 py-2 cursor-pointer">{ar ? "إنشاء دليل حسابات جاهز (قابل للتعديل)" : "Create default chart"}</button>
    </div>
  );

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-4" dir={ar ? "rtl" : "ltr"}>
      <div><h1 className="text-xl font-black text-slate-800">{page === "accounts" ? (ar ? "دليل الحسابات" : "Chart of accounts") : page === "journal" ? (ar ? "قيود اليومية" : "Journal entries") : (ar ? "ميزان المراجعة" : "Trial balance")}</h1>
        <p className="text-xs text-slate-500 mt-1">{page === "accounts" ? (ar ? "الحسابات التي تُبنى عليها القيود والتقارير." : "Accounts used for entries and reports.") : page === "journal" ? (ar ? "قيد مزدوج: مجموع المدين يساوي مجموع الدائن." : "Double entry: debits equal credits.") : (ar ? "أرصدة كل الحسابات وصافي الربح من القيود المسجّلة." : "Balances per account and profit from recorded entries.")}</p></div>

      {page === "accounts" && (needAccounts ? <Empty /> : (
        <>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-2 lg:grid-cols-4 gap-2">
            <input className={inp} placeholder={ar ? "كود الحساب" : "Code"} value={code} onChange={(e) => setCode(e.target.value)} />
            <input className={inp} placeholder={ar ? "اسم الحساب" : "Name"} value={name} onChange={(e) => setName(e.target.value)} />
            <select className={inp} value={type} onChange={(e) => setType(e.target.value as AccountType)}>{TYPE_ORDER.map((t) => <option key={t} value={t}>{TYPE_AR[t]}</option>)}</select>
            <button type="button" onClick={addAccount} className="bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black px-3 py-2 flex items-center justify-center gap-1 cursor-pointer"><Plus size={14} />{ar ? "إضافة حساب" : "Add"}</button>
            {err && <div className="col-span-full text-xs font-bold text-rose-600">{err}</div>}
          </div>
          {TYPE_ORDER.map((t) => { const list = sorted.filter((a) => a.type === t); if (!list.length) return null; return (
            <div key={t} className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-4 py-2 bg-slate-50 text-xs font-black text-slate-600">{TYPE_AR[t]}</div>
              {list.map((a: Account) => (
                <div key={a.id} className="px-4 py-2 border-t border-slate-100 flex items-center gap-3 text-xs font-bold text-slate-700"><span className="w-14 text-slate-400 font-mono">{a.code}</span><span className="flex-1">{a.name}</span>
                  <button type="button" title={used(a.id) ? (ar ? "الحساب مستخدم في قيود" : "Used in entries") : (ar ? "حذف" : "Delete")} disabled={used(a.id)} onClick={() => onChange({ ...data, accounts: data.accounts.filter((x) => x.id !== a.id) })} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"><Trash2 size={13} /></button></div>
              ))}
            </div>); })}
        </>
      ))}

      {page === "journal" && (needAccounts ? <Empty /> : (
        <>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
            <h3 className="font-black text-sm text-slate-800">{ar ? "قيد جديد" : "New entry"}</h3>
            <div className="grid grid-cols-2 gap-2"><input className={inp} type="date" value={date} onChange={(e) => setDate(e.target.value)} /><input className={inp} placeholder={ar ? "البيان" : "Memo"} value={memo} onChange={(e) => setMemo(e.target.value)} /></div>
            <div className="space-y-1.5">
              {lines.map((l, i) => (
                <div key={i} className="grid grid-cols-12 gap-1.5 items-center">
                  <select className={`${inp} col-span-6`} value={l.accountId} onChange={(e) => setLine(i, { accountId: parseInt(e.target.value) })}><option value={0}>{ar ? "اختر الحساب" : "Account"}</option>{sorted.map((a) => <option key={a.id} value={a.id}>{a.code} {a.name}</option>)}</select>
                  <input className={`${inp} col-span-2`} type="number" min="0" placeholder={ar ? "مدين" : "Debit"} value={l.debit || ""} onChange={(e) => setLine(i, { debit: parseFloat(e.target.value) || 0 })} />
                  <input className={`${inp} col-span-2`} type="number" min="0" placeholder={ar ? "دائن" : "Credit"} value={l.credit || ""} onChange={(e) => setLine(i, { credit: parseFloat(e.target.value) || 0 })} />
                  <button type="button" onClick={() => setLines(lines.length > 2 ? lines.filter((_, k) => k !== i) : lines)} className="col-span-2 text-rose-500 text-xs font-black cursor-pointer">×</button>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => setLines([...lines, { accountId: 0, debit: 0, credit: 0 }])} className="text-xs font-black text-teal-700 cursor-pointer">+ {ar ? "سطر" : "line"}</button>
              <span className={`text-xs font-black ${Math.abs(totalD - totalC) < 0.005 && totalD > 0 ? "text-emerald-700" : "text-amber-700"}`}>{ar ? "مدين" : "Dr"} {fmt(totalD)} · {ar ? "دائن" : "Cr"} {fmt(totalC)}</span>
              <button type="button" onClick={saveEntry} className="ms-auto bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black px-4 py-2 cursor-pointer">{ar ? "حفظ القيد" : "Save"}</button>
            </div>
            {err && <div className="text-xs font-bold text-rose-600">{err}</div>}
          </div>
          <div className="space-y-2">
            {data.journal.length === 0 && <div className="text-xs font-bold text-slate-400 text-center py-6">{ar ? "لا توجد قيود" : "No entries"}</div>}
            {data.journal.map((j, idx) => (
              <div key={j.id} className="bg-white border border-slate-200 rounded-2xl p-3">
                <div className="flex items-center justify-between text-xs font-black text-slate-700"><span>#{data.journal.length - idx} · {j.date} {j.memo ? `— ${j.memo}` : ""}</span><button type="button" onClick={() => onChange({ ...data, journal: data.journal.filter((x) => x.id !== j.id) })} className="text-rose-500 p-1 cursor-pointer"><Trash2 size={13} /></button></div>
                {j.lines.map((l, k) => <div key={k} className="flex text-[11px] font-bold text-slate-600 border-t border-slate-50 mt-1 pt-1"><span className={`flex-1 ${l.credit > 0 ? "ps-6" : ""}`}>{accName(l.accountId)}</span><span className="w-24 text-end">{l.debit ? fmt(l.debit) : ""}</span><span className="w-24 text-end">{l.credit ? fmt(l.credit) : ""}</span></div>)}
              </div>
            ))}
          </div>
        </>
      ))}

      {page === "trial_balance" && (needAccounts ? <Empty /> : (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-[11px] font-black text-slate-500">{ar ? "من" : "From"}<input className={`${inp} mt-1`} type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
            <label className="text-[11px] font-black text-slate-500">{ar ? "إلى" : "To"}<input className={`${inp} mt-1`} type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
            <button type="button" onClick={exportCsv} className="bg-white border border-slate-200 rounded-xl text-xs font-black px-3 py-2 flex items-center gap-1 cursor-pointer"><Download size={13} />CSV</button>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3"><div className="text-[11px] font-bold text-slate-500">{ar ? "الإيرادات" : "Revenue"}</div><div className="font-black text-emerald-700">{fmt(rev)} {currency}</div></div>
            <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3"><div className="text-[11px] font-bold text-slate-500">{ar ? "المصروفات" : "Expenses"}</div><div className="font-black text-rose-600">{fmt(exp)} {currency}</div></div>
            <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3"><div className="text-[11px] font-bold text-slate-500">{ar ? "صافي الربح" : "Net profit"}</div><div className={`font-black ${rev - exp >= 0 ? "text-teal-700" : "text-rose-600"}`}>{fmt(rev - exp)} {currency}</div></div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-xs font-bold min-w-[520px]"><thead><tr className="bg-slate-50 text-slate-500"><th className="text-start px-3 py-2">{ar ? "الحساب" : "Account"}</th><th className="text-end px-3">{ar ? "مدين" : "Debit"}</th><th className="text-end px-3">{ar ? "دائن" : "Credit"}</th><th className="text-end px-3">{ar ? "الرصيد" : "Balance"}</th></tr></thead>
              <tbody>{tb.length === 0 && <tr><td colSpan={4} className="text-center py-6 text-slate-400">{ar ? "لا توجد قيود في هذه الفترة" : "No entries"}</td></tr>}
                {tb.map((r) => <tr key={r.a.id} className="border-t border-slate-100"><td className="px-3 py-2">{r.a.code} {r.a.name}</td><td className="text-end px-3">{fmt(r.d)}</td><td className="text-end px-3">{fmt(r.c)}</td><td className="text-end px-3">{fmt(r.d - r.c)}</td></tr>)}
              </tbody>
              <tfoot><tr className="border-t-2 border-slate-200 bg-slate-50 font-black"><td className="px-3 py-2">{ar ? "الإجمالي" : "Total"}</td><td className="text-end px-3">{fmt(sumD)}</td><td className="text-end px-3">{fmt(sumC)}</td><td className={`text-end px-3 ${Math.abs(sumD - sumC) < 0.005 ? "text-emerald-700" : "text-rose-600"}`}>{Math.abs(sumD - sumC) < 0.005 ? (ar ? "متوازن ✓" : "Balanced ✓") : fmt(sumD - sumC)}</td></tr></tfoot>
            </table>
          </div>
        </>
      ))}
    </div>
  );
};
