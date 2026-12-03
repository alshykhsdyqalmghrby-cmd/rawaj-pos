import React, { useMemo, useState } from "react";
import { Plus, Trash2, Download, Printer, Zap } from "lucide-react";
import { DEFAULT_ACCOUNTS } from "../utils/bizTypes";
import type { BizData, Account, AccountType, JournalLine, JournalEntry } from "../utils/bizTypes";

export type AccountingPage = "accounts" | "journal" | "ledger" | "trial_balance" | "income_statement" | "balance_sheet";
interface Props { page: AccountingPage; data: BizData; onChange: (d: BizData) => void; currency: string; lang: string; onNavigate: (p: string) => void; autoEntries?: JournalEntry[]; storeName?: string }
const fmt = (n: number) => (Number.isFinite(n) ? n : 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const inp = "w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-teal-500";
const TYPE_AR: Record<AccountType, string> = { asset: "أصول", liability: "خصوم", equity: "حقوق ملكية", revenue: "إيرادات", expense: "مصروفات" };
const TYPE_ORDER: AccountType[] = ["asset", "liability", "equity", "revenue", "expense"];
const today = () => new Date().toISOString().slice(0, 10);
const emptyLines = (): JournalLine[] => [{ accountId: 0, debit: 0, credit: 0 }, { accountId: 0, debit: 0, credit: 0 }];
const debitNature = (t: AccountType) => t === "asset" || t === "expense";

const TITLES: Record<AccountingPage, [string, string]> = {
  accounts: ["دليل الحسابات", "الحسابات التي تُبنى عليها القيود والتقارير."],
  journal: ["قيود اليومية", "القيود اليدوية، والقيود التلقائية التي يولّدها البرنامج من المبيعات والمشتريات والخزينة والرواتب."],
  ledger: ["دفتر الأستاذ", "كل حركات حساب واحد ورصيده بعد كل حركة."],
  trial_balance: ["ميزان المراجعة", "أرصدة كل الحسابات في الفترة، ويجب أن يتساوى المدين والدائن."],
  income_statement: ["قائمة الدخل", "الإيرادات ناقص التكاليف والمصروفات = صافي الربح أو الخسارة للفترة."],
  balance_sheet: ["الميزانية العمومية", "الأصول = الخصوم + حقوق الملكية في تاريخ محدد."]
};

export const AccountingView: React.FC<Props> = ({ page, data, onChange, currency, lang, autoEntries = [], storeName }) => {
  const ar = lang === "ar";
  const [code, setCode] = useState(""); const [name, setName] = useState(""); const [type, setType] = useState<AccountType>("asset");
  const [date, setDate] = useState(today()); const [memo, setMemo] = useState(""); const [lines, setLines] = useState<JournalLine[]>(emptyLines());
  const [err, setErr] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const [withAuto, setWithAuto] = useState(true);
  const [showAutoList, setShowAutoList] = useState(false);
  const [ledgerAcc, setLedgerAcc] = useState<number>(0);
  const [asOf, setAsOf] = useState(today());

  const sorted = useMemo(() => [...data.accounts].sort((a, b) => a.code.localeCompare(b.code)), [data.accounts]);
  const accName = (id: number) => { const a = data.accounts.find((x) => x.id === id); return a ? `${a.code} ${a.name}` : "—"; };

  const allEntries = useMemo(() => (withAuto ? [...data.journal, ...autoEntries] : data.journal), [data.journal, autoEntries, withAuto]);
  const inRange = (d: string) => !((from && d < from) || (to && d > to));

  const seed = () => {
    const have = new Set(data.accounts.map((a) => a.code));
    const add = DEFAULT_ACCOUNTS.filter((a) => !have.has(a.code)).map((a, i) => ({ ...a, id: Date.now() + i }));
    onChange({ ...data, accounts: [...data.accounts, ...add] });
  };
  const addAccount = () => {
    if (!code.trim() || !name.trim()) { setErr(ar ? "اكتب كود الحساب واسمه" : "Code and name required"); return; }
    if (data.accounts.some((a) => a.code === code.trim())) { setErr(ar ? "هذا الكود مستخدم" : "Code already used"); return; }
    onChange({ ...data, accounts: [...data.accounts, { id: Date.now(), code: code.trim(), name: name.trim(), type }] }); setCode(""); setName(""); setErr("");
  };
  const systemCodes = new Set(DEFAULT_ACCOUNTS.map((a) => a.code));
  const used = (id: number) => data.journal.some((j) => j.lines.some((l) => l.accountId === id)) || autoEntries.some((j) => j.lines.some((l) => l.accountId === id));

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

  // balances per account for a filter on dates
  const balances = (filter: (d: string) => boolean) => {
    const m = new Map<number, { d: number; c: number }>();
    for (const j of allEntries) { if (!filter(j.date)) continue; for (const l of j.lines) { const r = m.get(l.accountId) || { d: 0, c: 0 }; r.d += l.debit; r.c += l.credit; m.set(l.accountId, r); } }
    return m;
  };

  const tb = useMemo(() => {
    const m = balances(inRange);
    return sorted.map((a) => ({ a, d: m.get(a.id)?.d || 0, c: m.get(a.id)?.c || 0 })).filter((r) => r.d || r.c);
  }, [sorted, allEntries, from, to]);
  const sumD = tb.reduce((a, r) => a + r.d, 0), sumC = tb.reduce((a, r) => a + r.c, 0);

  const income = useMemo(() => {
    const m = balances(inRange);
    const row = (a: Account) => { const b = m.get(a.id) || { d: 0, c: 0 }; return { a, v: a.type === "revenue" ? b.c - b.d : b.d - b.c }; };
    const rev = sorted.filter((a) => a.type === "revenue").map(row).filter((r) => Math.abs(r.v) > 0.004);
    const cogs = sorted.filter((a) => a.type === "expense" && a.code.startsWith("51")).map(row).filter((r) => Math.abs(r.v) > 0.004);
    const opex = sorted.filter((a) => a.type === "expense" && !a.code.startsWith("51")).map(row).filter((r) => Math.abs(r.v) > 0.004);
    const tRev = rev.reduce((s, r) => s + r.v, 0), tCogs = cogs.reduce((s, r) => s + r.v, 0), tOpex = opex.reduce((s, r) => s + r.v, 0);
    return { rev, cogs, opex, tRev, tCogs, tOpex, gross: tRev - tCogs, net: tRev - tCogs - tOpex };
  }, [sorted, allEntries, from, to]);

  const bs = useMemo(() => {
    const m = balances((d) => d <= asOf);
    const bal = (a: Account) => { const b = m.get(a.id) || { d: 0, c: 0 }; return debitNature(a.type) ? b.d - b.c : b.c - b.d; };
    const pick = (t: AccountType) => sorted.filter((a) => a.type === t).map((a) => ({ a, v: bal(a) })).filter((r) => Math.abs(r.v) > 0.004);
    const assets = pick("asset"), liab = pick("liability"), eq = pick("equity");
    const profit = sorted.filter((a) => a.type === "revenue").reduce((s, a) => s + bal(a), 0) - sorted.filter((a) => a.type === "expense").reduce((s, a) => s + bal(a), 0);
    const tA = assets.reduce((s, r) => s + r.v, 0), tL = liab.reduce((s, r) => s + r.v, 0), tE = eq.reduce((s, r) => s + r.v, 0) + profit;
    return { assets, liab, eq, profit, tA, tL, tE };
  }, [sorted, allEntries, asOf]);

  const ledger = useMemo(() => {
    if (!ledgerAcc) return { rows: [] as { date: string; memo: string; d: number; c: number; bal: number; auto?: boolean }[], open: 0 };
    const acc = data.accounts.find((a) => a.id === ledgerAcc); const dn = acc ? debitNature(acc.type) : true;
    const moves: { date: string; memo: string; d: number; c: number; auto?: boolean }[] = [];
    for (const j of allEntries) for (const l of j.lines) if (l.accountId === ledgerAcc) moves.push({ date: j.date, memo: j.memo, d: l.debit, c: l.credit, auto: j.auto });
    moves.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    let open = 0, bal = 0; const rows: any[] = [];
    for (const mv of moves) {
      const delta = dn ? mv.d - mv.c : mv.c - mv.d;
      if (from && mv.date < from) { open += delta; continue; }
      if (to && mv.date > to) continue;
      bal = (rows.length ? rows[rows.length - 1].bal : open) + delta;
      rows.push({ ...mv, bal });
    }
    return { rows, open };
  }, [ledgerAcc, allEntries, from, to, data.accounts]);

  const download = (filename: string, header: string[], rows: (string | number)[][]) => {
    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const blob = new Blob(["﻿" + [header.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const printArea = (id: string, title: string) => {
    const el = document.getElementById(id); if (!el) return;
    const w = window.open("", "_blank", "width=900,height=700"); if (!w) return;
    w.document.write(`<html dir="rtl"><head><meta charset="utf-8"><title>${title}</title><style>body{font-family:Tahoma,Arial;padding:24px;color:#0f172a}table{width:100%;border-collapse:collapse;font-size:12px}td,th{border:1px solid #cbd5e1;padding:6px 8px;text-align:right}th{background:#f1f5f9}h2{margin:0 0 4px}small{color:#64748b}.no-print{display:none}</style></head><body><h2>${storeName || ""} — ${title}</h2><small>${from || to ? `${from || "…"} → ${to || "…"}` : ""}</small>${el.innerHTML}</body></html>`);
    w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
  };

  const needAccounts = data.accounts.length === 0;
  const missingDefaults = DEFAULT_ACCOUNTS.some((a) => !data.accounts.some((x) => x.code === a.code));
  const Empty = () => (
    <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center space-y-3">
      <div className="text-xs font-bold text-slate-500">{ar ? "لا يوجد دليل حسابات بعد." : "No chart of accounts yet."}</div>
      <button type="button" onClick={seed} className="bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black px-4 py-2 cursor-pointer">{ar ? "إنشاء دليل حسابات جاهز (قابل للتعديل)" : "Create default chart"}</button>
    </div>
  );
  const renderRange = (csv?: () => void, printId?: string) => (
    <div className="flex flex-wrap items-end gap-2">
      <label className="text-[11px] font-black text-slate-500">{ar ? "من" : "From"}<input className={`${inp} mt-1`} type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
      <label className="text-[11px] font-black text-slate-500">{ar ? "إلى" : "To"}<input className={`${inp} mt-1`} type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      {autoToggle}
      {csv && <button type="button" onClick={csv} className="bg-white border border-slate-200 rounded-xl text-xs font-black px-3 py-2 flex items-center gap-1 cursor-pointer"><Download size={13} />Excel</button>}
      {printId && <button type="button" onClick={() => printArea(printId, TITLES[page][0])} className="bg-white border border-slate-200 rounded-xl text-xs font-black px-3 py-2 flex items-center gap-1 cursor-pointer"><Printer size={13} />{ar ? "طباعة" : "Print"}</button>}
    </div>
  );
  const autoToggle = (
    <label className="flex items-center gap-1.5 text-[11px] font-black text-slate-600 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 cursor-pointer">
      <input type="checkbox" checked={withAuto} onChange={(e) => setWithAuto(e.target.checked)} />
      <Zap size={12} className="text-amber-600" />{ar ? `القيود التلقائية (${autoEntries.length})` : `Auto entries (${autoEntries.length})`}
    </label>
  );
  const Section = ({ title, rows, total, tone }: { title: string; rows: { a: Account; v: number }[]; total: number; tone: string }) => (
    <>
      <tr className="bg-slate-50"><td colSpan={2} className="font-black text-slate-600">{title}</td></tr>
      {rows.length === 0 && <tr><td colSpan={2} className="text-slate-400">—</td></tr>}
      {rows.map((r) => <tr key={r.a.id}><td>{r.a.code} {r.a.name}</td><td className="text-end">{fmt(r.v)}</td></tr>)}
      <tr className="font-black"><td>{ar ? "إجمالي " : "Total "}{title}</td><td className={`text-end ${tone}`}>{fmt(total)}</td></tr>
    </>
  );

  const manualCount = data.journal.length;
  const journalList = showAutoList ? [...data.journal, ...autoEntries].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)) : data.journal;

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-4" dir={ar ? "rtl" : "ltr"}>
      <div><h1 className="text-xl font-black text-slate-800">{TITLES[page][0]}</h1><p className="text-xs text-slate-500 mt-1">{TITLES[page][1]}</p></div>

      {!needAccounts && missingDefaults && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex flex-wrap items-center gap-2 text-xs font-bold text-amber-800">
          {ar ? "بعض الحسابات التي تحتاجها القيود التلقائية غير موجودة في الدليل." : "Some accounts used by auto entries are missing."}
          <button type="button" onClick={seed} className="ms-auto bg-amber-600 text-white rounded-xl px-3 py-1.5 font-black cursor-pointer">{ar ? "إضافتها" : "Add them"}</button>
        </div>
      )}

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
                <div key={a.id} className="px-4 py-2 border-t border-slate-100 flex items-center gap-3 text-xs font-bold text-slate-700"><span className="w-14 text-slate-400 font-mono">{a.code}</span>
                  <input className="flex-1 bg-transparent focus:bg-slate-50 rounded px-1 outline-none" value={a.name} onChange={(e) => onChange({ ...data, accounts: data.accounts.map((x) => (x.id === a.id ? { ...x, name: e.target.value } : x)) })} />
                  {systemCodes.has(a.code) && <span className="text-[10px] text-amber-700 bg-amber-50 rounded px-1.5 py-0.5">{ar ? "تلقائي" : "auto"}</span>}
                  <button type="button" onClick={() => { setLedgerAcc(a.id); }} className="text-[10px] font-black text-teal-700 cursor-pointer" title={ar ? "اختره في دفتر الأستاذ" : "Use in ledger"}>{ar ? "أستاذ" : "Ledger"}</button>
                  <button type="button" title={used(a.id) || systemCodes.has(a.code) ? (ar ? "لا يمكن حذف حساب مستخدم أو أساسي" : "In use") : (ar ? "حذف" : "Delete")} disabled={used(a.id) || systemCodes.has(a.code)} onClick={() => onChange({ ...data, accounts: data.accounts.filter((x) => x.id !== a.id) })} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"><Trash2 size={13} /></button></div>
              ))}
            </div>); })}
        </>
      ))}

      {page === "journal" && (needAccounts ? <Empty /> : (
        <>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
            <h3 className="font-black text-sm text-slate-800">{ar ? "قيد يدوي جديد (افتتاحي، تسوية، إهلاك...)" : "New manual entry"}</h3>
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
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setShowAutoList(false)} className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer ${!showAutoList ? "bg-slate-800 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>{ar ? `اليدوية (${manualCount})` : `Manual (${manualCount})`}</button>
            <button type="button" onClick={() => setShowAutoList(true)} className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer ${showAutoList ? "bg-slate-800 text-white" : "bg-white border border-slate-200 text-slate-600"}`}>{ar ? `الكل مع التلقائية (${manualCount + autoEntries.length})` : "All incl. auto"}</button>
          </div>
          <div className="space-y-2">
            {journalList.length === 0 && <div className="text-xs font-bold text-slate-400 text-center py-6">{ar ? "لا توجد قيود" : "No entries"}</div>}
            {journalList.slice(0, 400).map((j) => (
              <div key={j.id} className={`bg-white border rounded-2xl p-3 ${j.auto ? "border-amber-200" : "border-slate-200"}`}>
                <div className="flex items-center justify-between text-xs font-black text-slate-700"><span>{j.auto && <Zap size={11} className="inline text-amber-600 me-1" />}{j.date} {j.memo ? `— ${j.memo}` : ""}</span>
                  {!j.auto && <button type="button" onClick={() => { if (window.confirm(ar ? "حذف هذا القيد؟" : "Delete entry?")) onChange({ ...data, journal: data.journal.filter((x) => x.id !== j.id) }); }} className="text-rose-500 p-1 cursor-pointer"><Trash2 size={13} /></button>}</div>
                {j.lines.map((l, k) => <div key={k} className="flex text-[11px] font-bold text-slate-600 border-t border-slate-50 mt-1 pt-1"><span className={`flex-1 ${l.credit > 0 ? "ps-6" : ""}`}>{accName(l.accountId)}</span><span className="w-24 text-end">{l.debit ? fmt(l.debit) : ""}</span><span className="w-24 text-end">{l.credit ? fmt(l.credit) : ""}</span></div>)}
              </div>
            ))}
            {journalList.length > 400 && <div className="text-center text-[11px] font-bold text-slate-400">{ar ? `يعرض آخر 400 قيد من ${journalList.length}` : "Showing 400"}</div>}
          </div>
        </>
      ))}

      {page === "ledger" && (needAccounts ? <Empty /> : (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-[11px] font-black text-slate-500 min-w-[240px]">{ar ? "الحساب" : "Account"}
              <select className={`${inp} mt-1`} value={ledgerAcc} onChange={(e) => setLedgerAcc(parseInt(e.target.value))}><option value={0}>{ar ? "اختر الحساب" : "Choose"}</option>{sorted.map((a) => <option key={a.id} value={a.id}>{a.code} {a.name}</option>)}</select></label>
          </div>
          {renderRange(ledgerAcc ? () => download("ledger.csv", ["التاريخ", "البيان", "مدين", "دائن", "الرصيد"], ledger.rows.map((r) => [r.date, r.memo, r.d, r.c, r.bal])) : undefined, "acc-ledger")}
          {ledgerAcc ? (
            <div id="acc-ledger" className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-xs font-bold min-w-[620px] [&_td]:px-3 [&_td]:py-1.5 [&_th]:px-3 [&_th]:py-2"><thead><tr className="bg-slate-50 text-slate-500"><th className="text-start">{ar ? "التاريخ" : "Date"}</th><th className="text-start">{ar ? "البيان" : "Memo"}</th><th className="text-end">{ar ? "مدين" : "Dr"}</th><th className="text-end">{ar ? "دائن" : "Cr"}</th><th className="text-end">{ar ? "الرصيد" : "Balance"}</th></tr></thead>
                <tbody>
                  <tr className="bg-slate-50/60 text-slate-500"><td colSpan={4}>{accName(ledgerAcc)} — {ar ? "رصيد أول المدة" : "Opening"}</td><td className="text-end">{fmt(ledger.open)}</td></tr>
                  {ledger.rows.length === 0 && <tr><td colSpan={5} className="text-center text-slate-400 py-5">{ar ? "لا توجد حركات" : "No movements"}</td></tr>}
                  {ledger.rows.map((r, i) => <tr key={i} className="border-t border-slate-100"><td className="whitespace-nowrap">{r.date}</td><td>{r.auto && <Zap size={10} className="inline text-amber-600 me-1" />}{r.memo}</td><td className="text-end">{r.d ? fmt(r.d) : ""}</td><td className="text-end">{r.c ? fmt(r.c) : ""}</td><td className="text-end">{fmt(r.bal)}</td></tr>)}
                </tbody></table>
            </div>
          ) : <div className="text-xs font-bold text-slate-400 text-center py-8">{ar ? "اختر حساباً لعرض حركاته" : "Choose an account"}</div>}
        </>
      ))}

      {page === "trial_balance" && (needAccounts ? <Empty /> : (
        <>
          {renderRange(() => download("trial-balance.csv", ["الكود", "الحساب", "النوع", "مدين", "دائن", "الرصيد"], tb.map((r) => [r.a.code, r.a.name, TYPE_AR[r.a.type], r.d, r.c, r.d - r.c])), "acc-tb")}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3"><div className="text-[11px] font-bold text-slate-500">{ar ? "الإيرادات" : "Revenue"}</div><div className="font-black text-emerald-700">{fmt(income.tRev)} {currency}</div></div>
            <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3"><div className="text-[11px] font-bold text-slate-500">{ar ? "التكاليف والمصروفات" : "Expenses"}</div><div className="font-black text-rose-600">{fmt(income.tCogs + income.tOpex)} {currency}</div></div>
            <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3"><div className="text-[11px] font-bold text-slate-500">{ar ? "صافي الربح" : "Net profit"}</div><div className={`font-black ${income.net >= 0 ? "text-teal-700" : "text-rose-600"}`}>{fmt(income.net)} {currency}</div></div>
          </div>
          <div id="acc-tb" className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-xs font-bold min-w-[520px]"><thead><tr className="bg-slate-50 text-slate-500"><th className="text-start px-3 py-2">{ar ? "الحساب" : "Account"}</th><th className="text-end px-3">{ar ? "مدين" : "Debit"}</th><th className="text-end px-3">{ar ? "دائن" : "Credit"}</th><th className="text-end px-3">{ar ? "الرصيد" : "Balance"}</th></tr></thead>
              <tbody>{tb.length === 0 && <tr><td colSpan={4} className="text-center py-6 text-slate-400">{ar ? "لا توجد قيود في هذه الفترة" : "No entries"}</td></tr>}
                {tb.map((r) => <tr key={r.a.id} className="border-t border-slate-100"><td className="px-3 py-2">{r.a.code} {r.a.name}</td><td className="text-end px-3">{fmt(r.d)}</td><td className="text-end px-3">{fmt(r.c)}</td><td className="text-end px-3">{fmt(r.d - r.c)}</td></tr>)}
              </tbody>
              <tfoot><tr className="border-t-2 border-slate-200 bg-slate-50 font-black"><td className="px-3 py-2">{ar ? "الإجمالي" : "Total"}</td><td className="text-end px-3">{fmt(sumD)}</td><td className="text-end px-3">{fmt(sumC)}</td><td className={`text-end px-3 ${Math.abs(sumD - sumC) < 0.01 ? "text-emerald-700" : "text-rose-600"}`}>{Math.abs(sumD - sumC) < 0.01 ? (ar ? "متوازن ✓" : "Balanced ✓") : fmt(sumD - sumC)}</td></tr></tfoot>
            </table>
          </div>
        </>
      ))}

      {page === "income_statement" && (needAccounts ? <Empty /> : (
        <>
          {renderRange(undefined, "acc-is")}
          <div id="acc-is" className="bg-white border border-slate-200 rounded-2xl overflow-x-auto max-w-3xl">
            <table className="w-full text-xs font-bold [&_td]:px-4 [&_td]:py-1.5"><tbody>
              <Section title={ar ? "الإيرادات" : "Revenue"} rows={income.rev} total={income.tRev} tone="text-emerald-700" />
              <Section title={ar ? "تكلفة المبيعات" : "Cost of sales"} rows={income.cogs} total={income.tCogs} tone="text-rose-600" />
              <tr className="bg-teal-50 font-black"><td>{ar ? "مجمل الربح" : "Gross profit"}</td><td className="text-end">{fmt(income.gross)}</td></tr>
              <Section title={ar ? "المصروفات التشغيلية" : "Operating expenses"} rows={income.opex} total={income.tOpex} tone="text-rose-600" />
              <tr className={`font-black text-sm ${income.net >= 0 ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700"}`}><td className="!py-3">{income.net >= 0 ? (ar ? "صافي الربح" : "Net profit") : (ar ? "صافي الخسارة" : "Net loss")}</td><td className="text-end !py-3">{fmt(income.net)} {currency}</td></tr>
            </tbody></table>
          </div>
        </>
      ))}

      {page === "balance_sheet" && (needAccounts ? <Empty /> : (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-[11px] font-black text-slate-500">{ar ? "في تاريخ" : "As of"}<input className={`${inp} mt-1`} type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} /></label>
            {autoToggle}
            <button type="button" onClick={() => printArea("acc-bs", TITLES.balance_sheet[0])} className="bg-white border border-slate-200 rounded-xl text-xs font-black px-3 py-2 flex items-center gap-1 cursor-pointer"><Printer size={13} />{ar ? "طباعة" : "Print"}</button>
          </div>
          <div id="acc-bs" className="grid lg:grid-cols-2 gap-3">
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden"><table className="w-full text-xs font-bold [&_td]:px-4 [&_td]:py-1.5"><tbody>
              <Section title={ar ? "الأصول" : "Assets"} rows={bs.assets} total={bs.tA} tone="text-slate-800" />
            </tbody></table></div>
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden"><table className="w-full text-xs font-bold [&_td]:px-4 [&_td]:py-1.5"><tbody>
              <Section title={ar ? "الخصوم" : "Liabilities"} rows={bs.liab} total={bs.tL} tone="text-slate-800" />
              <tr className="bg-slate-50"><td colSpan={2} className="font-black text-slate-600">{ar ? "حقوق الملكية" : "Equity"}</td></tr>
              {bs.eq.map((r) => <tr key={r.a.id}><td>{r.a.code} {r.a.name}</td><td className="text-end">{fmt(r.v)}</td></tr>)}
              <tr><td>{ar ? "أرباح (خسائر) الفترة" : "Current profit"}</td><td className="text-end">{fmt(bs.profit)}</td></tr>
              <tr className="font-black"><td>{ar ? "إجمالي حقوق الملكية" : "Total equity"}</td><td className="text-end">{fmt(bs.tE)}</td></tr>
              <tr className="font-black bg-slate-50"><td>{ar ? "الخصوم + حقوق الملكية" : "Liabilities + equity"}</td><td className="text-end">{fmt(bs.tL + bs.tE)}</td></tr>
            </tbody></table></div>
          </div>
          <div className={`text-xs font-black rounded-2xl px-4 py-3 ${Math.abs(bs.tA - bs.tL - bs.tE) < 0.01 ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700"}`}>
            {Math.abs(bs.tA - bs.tL - bs.tE) < 0.01 ? (ar ? "الميزانية متوازنة ✓" : "Balanced ✓") : (ar ? `فرق ${fmt(bs.tA - bs.tL - bs.tE)} — راجع القيود اليدوية أو أدخل الأرصدة الافتتاحية` : "Out of balance")}
          </div>
          <p className="text-[11px] font-bold text-slate-500">{ar ? "لإدخال رأس المال والأرصدة الافتتاحية (نقدية أول المدة، مخزون موجود قبل البرنامج...) سجّل قيداً يدوياً من صفحة قيود اليومية." : "Use a manual journal entry for opening balances."}</p>
        </>
      ))}
    </div>
  );
};
