import React, { useMemo } from "react";
import { ShoppingCart, FileText, Users, Package, Wallet, TrendingUp, AlertTriangle, ArrowUpRight, ArrowDownRight, Receipt, Truck, BarChart3, Scale, HardHat, Stethoscope, FileSignature, BookOpen } from "lucide-react";
import type { Sale, SaleReturn, Product, CashTransaction, Debt, StoreCustomer } from "../types";
import type { BizData } from "../utils/bizTypes";
import { summarizeReturns, sameDay, isRefundTx } from "../utils/returnsMath";
import { activityOf, ActivityKey } from "../utils/activities";

interface Props {
  sales: Sale[]; returns: SaleReturn[]; products: Product[]; transactions: CashTransaction[];
  debts: Debt[]; customers: StoreCustomer[]; currency: string; lang: string; storeName: string;
  userName: string; storeType: string; biz: BizData; onNavigate: (page: string) => void; onOpenReceipt: (s: Sale) => void;
}

const fmt = (n: number) => (Number.isFinite(n) ? n : 0).toLocaleString("en-US", { maximumFractionDigits: 2 });

/** businesses that sell physical products from a counter/POS (have inventory, weighing, barcodes) */
const HAS_PRODUCTS: ActivityKey[] = ["food", "retail", "factory", "other"];

export const DashboardView: React.FC<Props> = ({ sales, returns, products, transactions, debts, customers, currency, lang, storeName, userName, storeType, biz, onNavigate, onOpenReceipt }) => {
  const ar = lang === "ar";
  const activity = activityOf(storeType).key;
  const hasProducts = HAS_PRODUCTS.includes(activity);
  const data = useMemo(() => {
    const today = new Date();
    const dayRet = (d: Date) => returns.filter((r) => sameDay(r.date, d));
    const days: { label: string; net: number; d: Date }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i);
      const gross = sales.filter((s) => sameDay(s.date, d)).reduce((a, s) => a + s.total, 0);
      const ref = dayRet(d).reduce((a, r) => a + r.refund, 0);
      days.push({ label: d.toLocaleDateString(ar ? "ar-EG" : "en-US", { weekday: "short" }), net: gross - ref, d });
    }
    const todaySales = sales.filter((s) => sameDay(s.date, today));
    const gross = todaySales.reduce((a, s) => a + s.total, 0);
    const retToday = summarizeReturns(dayRet(today), sales, products);
    const costById = new Map<number, number>(products.map((p) => [p.id, p.cost || 0] as [number, number]));
    const cogs = todaySales.reduce((a, s) => a + s.items.reduce((b, it) => b + (costById.get(it.id) || 0) * it.qty, 0), 0) - retToday.cogs;
    const tTx = transactions.filter((t) => new Date(t.date).toDateString() === today.toDateString() && !isRefundTx(t.desc));
    const cashIn = tTx.filter((t) => t.type === "in" || t.type === "debt_collect").reduce((a, t) => a + t.amount, 0);
    const cashOut = tTx.filter((t) => t.type === "out" || t.type === "salary" || t.type === "supplier_pay").reduce((a, t) => a + t.amount, 0);
    const net = gross - retToday.refund;
    const month = sales.filter((s) => { const d = new Date(s.date); return d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear(); }).reduce((a, s) => a + s.total, 0);
    const active = products.filter((p) => !p.is_deleted);
    const low = active.filter((p) => p.qty <= (p.minQty || 5)).sort((a, b) => a.qty - b.qty);
    const stockValue = active.reduce((a, p) => a + Math.max(0, p.qty) * (p.cost || 0), 0);
    const since = Date.now() - 7 * 864e5; const tally = new Map<string, { name: string; qty: number; amt: number }>();
    for (const s of sales) { if (new Date(s.date).getTime() < since) continue; for (const it of s.items) { const t = tally.get(String(it.id)) || { name: it.name, qty: 0, amt: 0 }; t.qty += it.qty; t.amt += it.qty * it.price; tally.set(String(it.id), t); } }
    const top = [...tally.values()].sort((a, b) => b.amt - a.amt).slice(0, 5);
    const owedByCustomers = debts.filter((d) => d.type === "customer").reduce((a, d) => a + Math.max(0, d.amount - d.paid), 0);
    const owedToSuppliers = debts.filter((d) => d.type === "supplier").reduce((a, d) => a + Math.max(0, d.amount - d.paid), 0);
    return { days, count: todaySales.length, net, profit: net - retToday.tax - cogs, cashIn, cashOut, month, low, stockValue, top, owedByCustomers, owedToSuppliers, recent: [...sales].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6) };
  }, [sales, returns, products, transactions, debts, ar]);

  const caseTitle = (id: number) => biz.cases.find((c) => c.id === id)?.client || "";
  const projectTitle = (id: number) => biz.projects.find((p) => p.id === id)?.title || "";
  const patientName = (id: number) => biz.patients.find((p) => p.id === id)?.name || "";

  const { sideA, sideB } = useMemo(() => {
    const today = new Date();
    if (activity === "legal") {
      const upcoming = biz.sessions.filter((s) => !s.done).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
      const due = biz.cases.filter((c) => c.status !== "closed" && c.fee - c.paid > 0).sort((a, b) => (b.fee - b.paid) - (a.fee - a.paid)).slice(0, 6);
      return { sideA: upcoming, sideB: due };
    }
    if (activity === "construction" || activity === "engineering") {
      const upcoming = biz.milestones.filter((m) => !m.done).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
      const due = biz.projects.filter((p) => p.status !== "completed" && p.status !== "cancelled" && p.budget - p.paid > 0).sort((a, b) => (b.budget - b.paid) - (a.budget - a.paid)).slice(0, 6);
      return { sideA: upcoming, sideB: due };
    }
    if (activity === "medical") {
      const todays = biz.appointments.filter((a) => sameDay(a.date, today) && !a.done).sort((a, b) => (a.time || "").localeCompare(b.time || "")).slice(0, 6);
      const recentPatients = [...biz.patients].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || "")).slice(0, 6);
      return { sideA: todays, sideB: recentPatients };
    }
    return { sideA: [] as any[], sideB: [] as any[] };
  }, [activity, biz]);

  const max = Math.max(1, ...data.days.map((d) => d.net));
  const kpi = (label: string, value: string, sub: string, icon: React.ReactNode, tone: string) => (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-start gap-3 min-w-0">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tone}`}>{icon}</div>
      <div className="min-w-0">
        <div className="text-[11px] font-bold text-slate-500">{label}</div>
        <div className="text-base sm:text-xl font-black text-slate-800 break-words">{value}</div>
        <div className="text-[10px] text-slate-400 font-semibold">{sub}</div>
      </div>
    </div>
  );
  const quick: readonly [string, string, React.ReactNode][] = useMemo(() => {
    switch (activity) {
      case "legal":
        return [
          ["cases", ar ? "قضية جديدة" : "New case", <Scale size={18} />],
          ["invoices", ar ? "الفواتير" : "Invoices", <FileText size={18} />],
          ["customers", ar ? "الموكّلون" : "Clients", <Users size={18} />],
          ["expenses", ar ? "مصروف جديد" : "New expense", <Receipt size={18} />],
          ["reports", ar ? "التقارير" : "Reports", <BarChart3 size={18} />]
        ];
      case "accounting":
        return [
          ["accounts", ar ? "دليل الحسابات" : "Chart of accounts", <BookOpen size={18} />],
          ["invoices", ar ? "الفواتير" : "Invoices", <FileText size={18} />],
          ["customers", ar ? "العملاء" : "Customers", <Users size={18} />],
          ["expenses", ar ? "مصروف جديد" : "New expense", <Receipt size={18} />],
          ["reports", ar ? "التقارير" : "Reports", <BarChart3 size={18} />]
        ];
      case "construction":
        return [
          ["credit_invoices", ar ? "فاتورة ضريبية" : "Tax invoice", <FileText size={18} />],
          ["projects", ar ? "مشروع جديد" : "New project", <HardHat size={18} />],
          ["quotes", ar ? "عرض سعر جديد" : "New quote", <FileSignature size={18} />],
          ["suppliers", ar ? "المشتريات" : "Purchases", <Truck size={18} />],
          ["customers", ar ? "العملاء" : "Customers", <Users size={18} />],
          ["expenses", ar ? "مصروف جديد" : "New expense", <Receipt size={18} />],
          ["reports", ar ? "التقارير" : "Reports", <BarChart3 size={18} />]
        ];
      case "engineering":
        return [
          ["projects", ar ? "مشروع جديد" : "New project", <HardHat size={18} />],
          ["invoices", ar ? "الفواتير" : "Invoices", <FileText size={18} />],
          ["customers", ar ? "العملاء" : "Customers", <Users size={18} />],
          ["expenses", ar ? "مصروف جديد" : "New expense", <Receipt size={18} />],
          ["reports", ar ? "التقارير" : "Reports", <BarChart3 size={18} />]
        ];
      case "medical":
        return [
          ["patients", ar ? "مريض جديد" : "New patient", <Stethoscope size={18} />],
          ["appointments", ar ? "حجز موعد" : "Book appointment", <FileText size={18} />],
          ["invoices", ar ? "الفواتير" : "Invoices", <Receipt size={18} />],
          ["expenses", ar ? "مصروف جديد" : "New expense", <Wallet size={18} />],
          ["reports", ar ? "التقارير" : "Reports", <BarChart3 size={18} />]
        ];
      case "factory":
        return [
          ["pos", ar ? "بيع جديد" : "New sale", <ShoppingCart size={18} />],
          ["production", ar ? "أمر إنتاج" : "Production order", <Package size={18} />],
          ["inventory", ar ? "المنتجات" : "Products", <Package size={18} />],
          ["customers", ar ? "العملاء" : "Customers", <Users size={18} />],
          ["expenses", ar ? "مصروف جديد" : "New expense", <Receipt size={18} />],
          ["reports", ar ? "التقارير" : "Reports", <BarChart3 size={18} />]
        ];
      default:
        return [
          ["pos", ar ? "بيع جديد" : "New sale", <ShoppingCart size={18} />],
          ["invoices", ar ? "الفواتير" : "Invoices", <FileText size={18} />],
          ["inventory", ar ? "المنتجات" : "Products", <Package size={18} />],
          ["customers", ar ? "العملاء" : "Customers", <Users size={18} />],
          ["suppliers", ar ? "المشتريات" : "Purchases", <Truck size={18} />],
          ["expenses", ar ? "مصروف جديد" : "New expense", <Receipt size={18} />],
          ["reports", ar ? "التقارير" : "Reports", <BarChart3 size={18} />]
        ];
    }
  }, [activity, ar]);

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-5" dir={ar ? "rtl" : "ltr"}>
      <div>
        <h1 className="text-xl font-black text-slate-800">{ar ? `مرحباً ${userName || ""} 👋` : `Welcome ${userName || ""}`}</h1>
        <p className="text-xs text-slate-500 mt-1">{storeName} · {new Date().toLocaleDateString(ar ? "ar-EG" : "en-US", { weekday: "long", day: "numeric", month: "long" })}</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
        {quick.map(([k, label, icon]) => (
          <button key={k} onClick={() => { if (k === "quotes") { try { sessionStorage.setItem("nx_new_quote", "1"); } catch { /* ignore */ } } onNavigate(k); }} className="flex items-center gap-2.5 bg-white border border-slate-200 hover:border-teal-400 hover:bg-teal-50/50 rounded-xl px-3.5 py-3 text-xs font-black text-slate-700 cursor-pointer transition-colors">
            <span className="text-teal-600">{icon}</span>{label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {kpi(ar ? (hasProducts ? "صافي مبيعات اليوم" : "صافي الفواتير اليوم") : "Net revenue today", `${fmt(data.net)} ${currency}`, `${data.count} ${ar ? "فاتورة" : "invoices"}`, <TrendingUp size={20} />, "bg-teal-50 text-teal-700")}
        {kpi(ar ? "ربح اليوم" : "Profit today", `${fmt(data.profit)} ${currency}`, ar ? (hasProducts ? "بعد الضريبة والتكلفة والمرتجع" : "بعد الضريبة والمرتجع") : "after tax and returns", <Wallet size={20} />, "bg-sky-50 text-sky-700")}
        {kpi(ar ? (hasProducts ? "مبيعات الشهر" : "فواتير الشهر") : "This month", `${fmt(data.month)} ${currency}`, ar ? "إجمالي قبل المرتجعات" : "gross", <BarChart3 size={20} />, "bg-indigo-50 text-indigo-700")}
        {activity === "legal" && kpi(ar ? "القضايا المفتوحة" : "Open cases", String(biz.cases.filter((c) => c.status === "open" || c.status === "pending").length), `${biz.cases.length} ${ar ? "إجمالي القضايا" : "total cases"}`, <Scale size={20} />, "bg-amber-50 text-amber-700")}
        {(activity === "construction" || activity === "engineering") && kpi(ar ? "المشاريع النشطة" : "Active projects", String(biz.projects.filter((p) => p.status === "active" || p.status === "planned").length), `${biz.projects.length} ${ar ? "إجمالي المشاريع" : "total projects"}`, <HardHat size={20} />, "bg-amber-50 text-amber-700")}
        {activity === "medical" && kpi(ar ? "مواعيد اليوم" : "Today's appointments", String(biz.appointments.filter((a) => sameDay(a.date, new Date()) && !a.done).length), `${biz.patients.length} ${ar ? "مريض مسجّل" : "patients"}`, <Stethoscope size={20} />, "bg-amber-50 text-amber-700")}
        {activity === "accounting" && kpi(ar ? "عدد العملاء" : "Customers", String(customers.length), `${biz.journal.length} ${ar ? "قيد محاسبي" : "journal entries"}`, <BookOpen size={20} />, "bg-amber-50 text-amber-700")}
        {hasProducts && kpi(ar ? "قيمة المخزون" : "Stock value", `${fmt(data.stockValue)} ${currency}`, `${products.filter((p) => !p.is_deleted).length} ${ar ? "منتج" : "products"}`, <Package size={20} />, "bg-amber-50 text-amber-700")}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-black text-sm text-slate-800">{ar ? "صافي المبيعات آخر 7 أيام" : "Net sales, last 7 days"}</h3>
            <span className="text-[11px] text-slate-500 font-bold">{ar ? "اليوم" : "Today"}: <b className="text-teal-700">{fmt(data.days[6].net)}</b></span>
          </div>
          <div dir="ltr" className="flex items-end gap-2 h-44">
            {data.days.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center justify-end h-full gap-1 min-w-0">
                <span className="text-[10px] font-bold text-slate-500">{d.net > 0 ? fmt(d.net) : ""}</span>
                <div className={`w-full rounded-t-lg ${i === 6 ? "bg-teal-600" : "bg-teal-200"}`} style={{ height: `${Math.max(3, (d.net / max) * 100)}%` }} />
                <span className="text-[10px] text-slate-500 font-bold">{d.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
          <h3 className="font-black text-sm text-slate-800">{ar ? "الصندوق والذمم" : "Cash & balances"}</h3>
          {[
            [ar ? "داخل اليوم" : "Cash in today", data.cashIn, <ArrowUpRight size={14} className="text-emerald-600" />],
            [ar ? "خارج اليوم" : "Cash out today", data.cashOut, <ArrowDownRight size={14} className="text-rose-600" />],
            [ar ? "مستحق على العملاء" : "Owed by customers", data.owedByCustomers, null],
            [ar ? "مستحق للموردين" : "Owed to suppliers", data.owedToSuppliers, null]
          ].map(([l, v, ic], i) => (
            <div key={i} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-0">
              <span className="flex items-center gap-1.5 text-slate-600 font-bold">{ic as any}{l as string}</span>
              <span className="font-black text-slate-800">{fmt(v as number)} {currency}</span>
            </div>
          ))}
          <div className="text-[11px] text-slate-500 pt-1">{customers.length} {ar ? "عميل مسجّل" : "customers"}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {hasProducts ? (
          <>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <h3 className="font-black text-sm text-slate-800 mb-2">{ar ? "الأكثر مبيعاً (أسبوع)" : "Top sellers (week)"}</h3>
              {data.top.length === 0 ? <p className="text-xs text-slate-400">{ar ? "لا مبيعات بعد." : "No sales yet."}</p> : (
                <ul className="space-y-2">{data.top.map((t, i) => (
                  <li key={i} className="flex justify-between text-xs gap-2"><span className="font-bold text-slate-700 truncate">{t.name}</span><span className="font-black text-teal-700 shrink-0">{fmt(t.amt)}</span></li>
                ))}</ul>
              )}
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <h3 className="font-black text-sm text-slate-800 mb-2 flex items-center gap-1.5"><AlertTriangle size={14} className="text-amber-600" />{ar ? "تنبيهات المخزون" : "Low stock"} <span className="text-slate-400 font-bold">({data.low.length})</span></h3>
              {data.low.length === 0 ? <p className="text-xs text-slate-400">{ar ? "كل شيء متوفر." : "All stocked."}</p> : (
                <ul className="space-y-2">{data.low.slice(0, 6).map((p) => (
                  <li key={p.id} className="flex justify-between text-xs gap-2"><span className="font-bold text-slate-700 truncate">{p.name}</span><span className={`font-black shrink-0 ${p.qty <= 0 ? "text-rose-600" : "text-amber-700"}`}>{fmt(p.qty)}</span></li>
                ))}</ul>
              )}
              {data.low.length > 0 && <button onClick={() => onNavigate("inventory")} className="mt-3 text-[11px] font-black text-teal-700 cursor-pointer">{ar ? "فتح المخزون ←" : "Open inventory →"}</button>}
            </div>
          </>
        ) : activity === "legal" ? (
          <>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <h3 className="font-black text-sm text-slate-800 mb-2">{ar ? "أقرب الجلسات" : "Upcoming sessions"}</h3>
              {sideA.length === 0 ? <p className="text-xs text-slate-400">{ar ? "لا جلسات قادمة." : "No upcoming sessions."}</p> : (
                <ul className="space-y-2">{sideA.map((s: any) => (
                  <li key={s.id} className="flex justify-between text-xs gap-2"><span className="font-bold text-slate-700 truncate">{caseTitle(s.caseId)}</span><span className="font-black text-teal-700 shrink-0">{s.date}{s.time ? " " + s.time : ""}</span></li>
                ))}</ul>
              )}
              {sideA.length > 0 && <button onClick={() => onNavigate("sessions")} className="mt-3 text-[11px] font-black text-teal-700 cursor-pointer">{ar ? "فتح الجلسات ←" : "Open sessions →"}</button>}
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <h3 className="font-black text-sm text-slate-800 mb-2 flex items-center gap-1.5"><AlertTriangle size={14} className="text-amber-600" />{ar ? "قضايا عليها متبقٍّ" : "Cases with a balance due"}</h3>
              {sideB.length === 0 ? <p className="text-xs text-slate-400">{ar ? "لا متبقٍّ على أي قضية." : "No balances due."}</p> : (
                <ul className="space-y-2">{sideB.map((c: any) => (
                  <li key={c.id} className="flex justify-between text-xs gap-2"><span className="font-bold text-slate-700 truncate">{c.client}</span><span className="font-black text-amber-700 shrink-0">{fmt(c.fee - c.paid)} {currency}</span></li>
                ))}</ul>
              )}
              {sideB.length > 0 && <button onClick={() => onNavigate("cases")} className="mt-3 text-[11px] font-black text-teal-700 cursor-pointer">{ar ? "فتح القضايا ←" : "Open cases →"}</button>}
            </div>
          </>
        ) : activity === "construction" || activity === "engineering" ? (
          <>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <h3 className="font-black text-sm text-slate-800 mb-2">{ar ? "أقرب المراحل" : "Upcoming milestones"}</h3>
              {sideA.length === 0 ? <p className="text-xs text-slate-400">{ar ? "لا مراحل قادمة." : "No upcoming milestones."}</p> : (
                <ul className="space-y-2">{sideA.map((m: any) => (
                  <li key={m.id} className="flex justify-between text-xs gap-2"><span className="font-bold text-slate-700 truncate">{m.title} — {projectTitle(m.projectId)}</span><span className="font-black text-teal-700 shrink-0">{m.date}</span></li>
                ))}</ul>
              )}
              {sideA.length > 0 && <button onClick={() => onNavigate("milestones")} className="mt-3 text-[11px] font-black text-teal-700 cursor-pointer">{ar ? "فتح المراحل ←" : "Open milestones →"}</button>}
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <h3 className="font-black text-sm text-slate-800 mb-2 flex items-center gap-1.5"><AlertTriangle size={14} className="text-amber-600" />{ar ? "مشاريع عليها متبقٍّ" : "Projects with a balance due"}</h3>
              {sideB.length === 0 ? <p className="text-xs text-slate-400">{ar ? "لا متبقٍّ على أي مشروع." : "No balances due."}</p> : (
                <ul className="space-y-2">{sideB.map((pr: any) => (
                  <li key={pr.id} className="flex justify-between text-xs gap-2"><span className="font-bold text-slate-700 truncate">{pr.client}</span><span className="font-black text-amber-700 shrink-0">{fmt(pr.budget - pr.paid)} {currency}</span></li>
                ))}</ul>
              )}
              {sideB.length > 0 && <button onClick={() => onNavigate("projects")} className="mt-3 text-[11px] font-black text-teal-700 cursor-pointer">{ar ? "فتح المشاريع ←" : "Open projects →"}</button>}
            </div>
          </>
        ) : activity === "medical" ? (
          <>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <h3 className="font-black text-sm text-slate-800 mb-2">{ar ? "مواعيد اليوم" : "Today's appointments"}</h3>
              {sideA.length === 0 ? <p className="text-xs text-slate-400">{ar ? "لا مواعيد اليوم." : "No appointments today."}</p> : (
                <ul className="space-y-2">{sideA.map((a: any) => (
                  <li key={a.id} className="flex justify-between text-xs gap-2"><span className="font-bold text-slate-700 truncate">{patientName(a.patientId)}</span><span className="font-black text-teal-700 shrink-0">{a.time || ""}</span></li>
                ))}</ul>
              )}
              {sideA.length > 0 && <button onClick={() => onNavigate("appointments")} className="mt-3 text-[11px] font-black text-teal-700 cursor-pointer">{ar ? "فتح المواعيد ←" : "Open appointments →"}</button>}
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <h3 className="font-black text-sm text-slate-800 mb-2">{ar ? "آخر المرضى" : "Recent patients"}</h3>
              {sideB.length === 0 ? <p className="text-xs text-slate-400">{ar ? "لا مرضى بعد." : "No patients yet."}</p> : (
                <ul className="space-y-2">{sideB.map((p: any) => (
                  <li key={p.id} className="flex justify-between text-xs gap-2"><span className="font-bold text-slate-700 truncate">{p.name}</span><span className="text-slate-400 shrink-0">{p.phone || ""}</span></li>
                ))}</ul>
              )}
              {sideB.length > 0 && <button onClick={() => onNavigate("patients")} className="mt-3 text-[11px] font-black text-teal-700 cursor-pointer">{ar ? "فتح المرضى ←" : "Open patients →"}</button>}
            </div>
          </>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <h3 className="font-black text-sm text-slate-800 mb-2">{ar ? "آخر القيود" : "Recent journal entries"}</h3>
            {biz.journal.length === 0 ? <p className="text-xs text-slate-400">{ar ? "لا قيود بعد." : "No entries yet."}</p> : (
              <ul className="space-y-2">{biz.journal.slice(-6).reverse().map((j: any) => (
                <li key={j.id} className="flex justify-between text-xs gap-2"><span className="font-bold text-slate-700 truncate">{j.desc || j.memo || ""}</span></li>
              ))}</ul>
            )}
          </div>
        )}
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2"><h3 className="font-black text-sm text-slate-800">{ar ? "آخر الفواتير" : "Recent invoices"}</h3><button onClick={() => onNavigate("invoices")} className="text-[11px] font-black text-teal-700 cursor-pointer">{ar ? "الكل" : "All"}</button></div>
          {data.recent.length === 0 ? <p className="text-xs text-slate-400">{ar ? "لا فواتير بعد." : "No invoices yet."}</p> : (
            <ul className="space-y-1.5">{data.recent.map((s) => (
              <li key={s.num}><button onClick={() => onOpenReceipt(s)} className="w-full flex justify-between items-center text-xs gap-2 hover:bg-slate-50 rounded-lg px-1.5 py-1 cursor-pointer"><span className="font-bold text-slate-700">#{s.num}</span><span className="text-slate-400 truncate">{s.customer || (ar ? "عميل نقدي" : "Walk-in")}</span><span className="font-black text-slate-800 shrink-0">{fmt(s.total)}</span></button></li>
            ))}</ul>
          )}
        </div>
      </div>
    </div>
  );
};
