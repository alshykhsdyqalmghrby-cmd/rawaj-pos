import React, { useMemo, useState } from "react";
import { Lightbulb, TrendingUp, PackageX, CalendarClock, MessageCircle, ShoppingBasket, Wallet, Boxes, ArrowRight, ArrowLeft } from "lucide-react";
import type { Product, Sale, Debt, SaleReturn } from "../types";

interface Props {
  products: Product[];
  sales: Sale[];
  returns?: SaleReturn[];
  debts: Debt[];
  currency: string;
  currentLang: string;
  onNavigate: (page: string) => void;
}

const DAY = 86400000;
const WINDOW_DAYS = 30;

const fmt = (n: number) => (Number.isFinite(n) ? n.toLocaleString("en-US", { maximumFractionDigits: 2 }) : "0");

export const InsightsView: React.FC<Props> = ({ products, sales, returns = [], debts, currency, currentLang, onNavigate }) => {
  const ar = currentLang === "ar";
  const [showAllReorder, setShowAllReorder] = useState(false);

  const data = useMemo(() => {
    const now = Date.now();
    const since = now - WINDOW_DAYS * DAY;
    const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);

    const active = products.filter((p) => !p.is_deleted);
    const byId = new Map<number, Product>(active.map((p) => [p.id, p]));

    const soldQty = new Map<number, number>();
    const revenue = new Map<number, number>();
    const profit = new Map<number, number>();
    const lastSold = new Map<number, number>();
    let todayTotal = 0;
    let profit30 = 0;
    let revenue30 = 0;

    for (const s of sales) {
      const t = Date.parse(s.date);
      if (!Number.isFinite(t)) continue;
      if (t >= startOfDay.getTime()) todayTotal += s.total || 0;
      for (const it of s.items || []) {
        if (t > (lastSold.get(it.id) || 0)) lastSold.set(it.id, t);
        if (t < since) continue;
        const p = byId.get(it.id);
        const lineRev = (it.price || 0) * (it.qty || 0);
        const lineProfit = lineRev - (p?.cost || 0) * (it.qty || 0);
        soldQty.set(it.id, (soldQty.get(it.id) || 0) + (it.qty || 0));
        revenue.set(it.id, (revenue.get(it.id) || 0) + lineRev);
        profit.set(it.id, (profit.get(it.id) || 0) + lineProfit);
        revenue30 += lineRev;
        profit30 += lineProfit;
      }
    }

    // Returns: reduce sold quantity, revenue, profit and today's total
    for (const r of returns) {
      const t = Date.parse(r.date);
      if (!Number.isFinite(t)) continue;
      if (t >= startOfDay.getTime()) todayTotal -= r.refund || 0;
      if (t < since) continue;
      for (const it of r.items) {
        const p = byId.get(it.id);
        const lineRev = (it.price || 0) * (it.qty || 0);
        const lineProfit = lineRev - (p?.cost || 0) * (it.qty || 0);
        soldQty.set(it.id, Math.max(0, (soldQty.get(it.id) || 0) - it.qty));
        revenue.set(it.id, Math.max(0, (revenue.get(it.id) || 0) - lineRev));
        profit.set(it.id, (profit.get(it.id) || 0) - lineProfit);
        revenue30 -= lineRev;
        profit30 -= lineProfit;
      }
    }
    todayTotal = Math.max(0, todayTotal);

    // Reorder suggestions
    const reorder = active
      .map((p) => {
        const sold = soldQty.get(p.id) || 0;
        const perDay = sold / WINDOW_DAYS;
        const daysLeft = perDay > 0 ? p.qty / perDay : Infinity;
        const low = p.qty <= (p.minQty || 0);
        const suggest = Math.max(Math.ceil(perDay * 14 - p.qty), low ? Math.max(p.minQty * 2 - p.qty, 1) : 0);
        return { p, perDay, daysLeft, low, suggest };
      })
      .filter((r) => (r.daysLeft <= 7 || r.low) && r.suggest > 0)
      .sort((a, b) => a.daysLeft - b.daysLeft);

    // Dead stock: in stock but nothing sold in the window
    const dead = active
      .filter((p) => p.qty > 0 && !(soldQty.get(p.id) || 0))
      .map((p) => ({ p, value: p.qty * (p.cost || 0), last: lastSold.get(p.id) || 0 }))
      .sort((a, b) => b.value - a.value);

    // Profitability
    const ranked = active
      .filter((p) => (revenue.get(p.id) || 0) > 0)
      .map((p) => {
        const rev = revenue.get(p.id) || 0;
        const pr = profit.get(p.id) || 0;
        return { p, rev, pr, margin: rev > 0 ? (pr / rev) * 100 : 0 };
      });
    const topProfit = [...ranked].sort((a, b) => b.pr - a.pr).slice(0, 6);
    const lowMargin = ranked.filter((r) => r.margin < 10).sort((a, b) => a.margin - b.margin).slice(0, 6);

    // Expiry
    const expiring = active
      .filter((p) => p.expiryDate && p.qty > 0)
      .map((p) => ({ p, days: Math.ceil((Date.parse(p.expiryDate as string) - now) / DAY) }))
      .filter((x) => Number.isFinite(x.days) && x.days <= (x.p.alertBeforeDays ?? 30))
      .sort((a, b) => a.days - b.days);

    // Overdue customer debts
    const overdue = debts
      .filter((d) => d.type === "customer" && d.status !== "paid" && d.amount - (d.paid || 0) > 0)
      .map((d) => ({ d, left: d.amount - (d.paid || 0), late: d.dueDate ? Math.floor((now - Date.parse(d.dueDate)) / DAY) : null }))
      .filter((x) => x.late === null || x.late >= 0)
      .sort((a, b) => b.left - a.left);

    const stockValue = active.reduce((a, p) => a + (p.qty || 0) * (p.cost || 0), 0);
    const receivable = debts.filter((d) => d.type === "customer").reduce((a, d) => a + Math.max(d.amount - (d.paid || 0), 0), 0);

    return { reorder, dead, topProfit, lowMargin, expiring, overdue, todayTotal, profit30, revenue30, stockValue, receivable };
  }, [products, sales, returns, debts]);

  const Card: React.FC<{ title: string; icon: React.ReactNode; hint?: string; children: React.ReactNode }> = ({ title, icon, hint, children }) => (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
      <header className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="font-black text-sm text-slate-800">{title}</h3>
          {hint && <p className="text-[11px] text-slate-500 mt-0.5">{hint}</p>}
        </div>
        <span className="p-2 rounded-xl bg-teal-50 text-teal-700 border border-teal-100">{icon}</span>
      </header>
      {children}
    </section>
  );

  const Empty = ({ text }: { text: string }) => <p className="text-xs text-slate-500 py-4 text-center">{text}</p>;

  const waLink = (phone: string | undefined, name: string, left: number) => {
    const clean = (phone || "").replace(/[^0-9]/g, "");
    const msg = ar
      ? `السلام عليكم ${name}، نذكّركم بوجود مبلغ مستحق قدره ${fmt(left)} ${currency}. شاكرين تعاونكم.`
      : `Hello ${name}, a friendly reminder of your outstanding balance of ${fmt(left)} ${currency}. Thank you.`;
    return `https://wa.me/${clean}?text=${encodeURIComponent(msg)}`;
  };

  const kpis = [
    { label: ar ? "مبيعات اليوم" : "Today's sales", value: data.todayTotal, icon: <TrendingUp size={18} /> },
    { label: ar ? "ربح آخر 30 يوماً (تقديري)" : "30-day profit (est.)", value: data.profit30, icon: <Wallet size={18} /> },
    { label: ar ? "قيمة المخزون بالتكلفة" : "Stock value at cost", value: data.stockValue, icon: <Boxes size={18} /> },
    { label: ar ? "مستحق على العملاء" : "Customer receivables", value: data.receivable, icon: <MessageCircle size={18} /> }
  ];

  const reorderShown = showAllReorder ? data.reorder : data.reorder.slice(0, 8);
  const Arrow = ar ? ArrowRight : ArrowLeft;

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-5" dir={ar ? "rtl" : "ltr"}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl font-black text-slate-800 flex items-center gap-2">
            <Lightbulb className="text-amber-600" size={22} />
            {ar ? "مركز الذكاء التجاري" : "Business Insights"}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {ar ? "تحليلات تلقائية من مبيعاتك ومخزونك: ماذا تشتري، ما الذي لا يُباع، وأين تضيع أرباحك." : "Automatic analysis of your sales and stock: what to buy, what doesn't sell, and where margin leaks."}
          </p>
        </div>
        <button onClick={() => onNavigate("pos")} className="px-3.5 py-2 text-xs font-bold bg-white border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-100 cursor-pointer flex items-center gap-1.5">
          <Arrow size={14} /> {ar ? "الرجوع للكاشير" : "Back to POS"}
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-slate-500 font-bold">{k.label}</div>
              <div className="text-lg font-black text-slate-800 mt-1">{fmt(k.value)} <span className="text-[11px] text-slate-500">{currency}</span></div>
            </div>
            <span className="text-teal-700">{k.icon}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Card
          title={ar ? "اقتراحات إعادة الطلب" : "Reorder suggestions"}
          hint={ar ? "أصناف ستنفد خلال 7 أيام أو أقل من حد التنبيه، بحسب سرعة بيعها" : "Items running out within 7 days or below minimum"}
          icon={<ShoppingBasket size={18} />}
        >
          {data.reorder.length === 0 ? <Empty text={ar ? "المخزون سليم، لا شيء ناقص الآن ✅" : "Stock looks healthy ✅"} /> : (
            <>
              <ul className="divide-y divide-slate-100">
                {reorderShown.map((r) => (
                  <li key={r.p.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-800 truncate">{r.p.emoji} {r.p.name}</span>
                    <span className="text-slate-500 shrink-0">
                      {ar ? "متبقٍ" : "left"} {fmt(r.p.qty)}
                      {Number.isFinite(r.daysLeft) && <> · {ar ? "يكفي" : "lasts"} {Math.max(Math.floor(r.daysLeft), 0)} {ar ? "يوم" : "d"}</>}
                    </span>
                    <span className="px-2 py-1 rounded-lg bg-teal-50 border border-teal-100 text-teal-800 font-black shrink-0">+{r.suggest}</span>
                  </li>
                ))}
              </ul>
              <div className="flex gap-2 mt-3">
                {data.reorder.length > 8 && (
                  <button onClick={() => setShowAllReorder((v) => !v)} className="px-3 py-1.5 text-xs font-bold border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer">
                    {showAllReorder ? (ar ? "عرض أقل" : "Show less") : (ar ? `عرض الكل (${data.reorder.length})` : `Show all (${data.reorder.length})`)}
                  </button>
                )}
                <button onClick={() => onNavigate("suppliers")} className="px-3 py-1.5 text-xs font-black bg-teal-600 text-white rounded-lg cursor-pointer">
                  {ar ? "سجّل فاتورة شراء" : "Record a purchase"}
                </button>
              </div>
            </>
          )}
        </Card>

        <Card
          title={ar ? "مخزون راكد" : "Dead stock"}
          hint={ar ? `موجود في المخزون ولم يُبع خلال ${WINDOW_DAYS} يوماً — مال مجمّد` : `In stock, no sales in ${WINDOW_DAYS} days — tied-up cash`}
          icon={<PackageX size={18} />}
        >
          {data.dead.length === 0 ? <Empty text={ar ? "لا يوجد مخزون راكد 👏" : "No dead stock 👏"} /> : (
            <>
              <div className="text-xs font-black text-amber-700 mb-2">
                {ar ? "إجمالي المال المجمّد: " : "Cash tied up: "}{fmt(data.dead.reduce((a, d) => a + d.value, 0))} {currency}
              </div>
              <ul className="divide-y divide-slate-100">
                {data.dead.slice(0, 8).map(({ p, value }) => (
                  <li key={p.id} className="py-2 flex items-center justify-between text-xs gap-2">
                    <span className="font-bold text-slate-800 truncate">{p.emoji} {p.name}</span>
                    <span className="text-slate-500">{fmt(p.qty)} {ar ? "قطعة" : "pcs"}</span>
                    <span className="font-black text-slate-700">{fmt(value)} {currency}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>

        <Card title={ar ? "الأكثر ربحاً" : "Top profit makers"} hint={ar ? "حسب (سعر البيع − التكلفة) في آخر 30 يوماً" : "Sale price minus cost, last 30 days"} icon={<TrendingUp size={18} />}>
          {data.topProfit.length === 0 ? <Empty text={ar ? "لا توجد مبيعات كافية بعد" : "Not enough sales yet"} /> : (
            <ul className="divide-y divide-slate-100">
              {data.topProfit.map(({ p, pr, margin }) => (
                <li key={p.id} className="py-2 flex items-center justify-between text-xs gap-2">
                  <span className="font-bold text-slate-800 truncate">{p.emoji} {p.name}</span>
                  <span className="text-slate-500">{margin.toFixed(0)}%</span>
                  <span className="font-black text-teal-700">{fmt(pr)} {currency}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title={ar ? "هامش ربح ضعيف" : "Thin margins"} hint={ar ? "أصناف تُباع بهامش أقل من 10% — راجع سعرها أو تكلفتها" : "Selling under 10% margin — review price or cost"} icon={<Wallet size={18} />}>
          {data.lowMargin.length === 0 ? <Empty text={ar ? "كل الأصناف بهامش جيد ✅" : "All margins are healthy ✅"} /> : (
            <ul className="divide-y divide-slate-100">
              {data.lowMargin.map(({ p, margin }) => (
                <li key={p.id} className="py-2 flex items-center justify-between text-xs gap-2">
                  <span className="font-bold text-slate-800 truncate">{p.emoji} {p.name}</span>
                  <span className="text-slate-500">{ar ? "تكلفة" : "cost"} {fmt(p.cost)} / {ar ? "بيع" : "price"} {fmt(p.price)}</span>
                  <span className={`font-black ${margin < 0 ? "text-red-700" : "text-amber-700"}`}>{margin.toFixed(1)}%</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title={ar ? "قرب انتهاء الصلاحية" : "Expiring soon"} hint={ar ? "بحسب مدة التنبيه المضبوطة لكل منتج (افتراضياً 30 يوماً)" : "Per-product alert window (default 30 days)"} icon={<CalendarClock size={18} />}>
          {data.expiring.length === 0 ? <Empty text={ar ? "لا توجد أصناف قاربت على الانتهاء ✅" : "Nothing expiring ✅"} /> : (
            <ul className="divide-y divide-slate-100">
              {data.expiring.slice(0, 8).map(({ p, days }) => (
                <li key={p.id} className="py-2 flex items-center justify-between text-xs gap-2">
                  <span className="font-bold text-slate-800 truncate">{p.emoji} {p.name}</span>
                  <span className="text-slate-500">{fmt(p.qty)} {ar ? "قطعة" : "pcs"}</span>
                  <span className={`font-black ${days < 0 ? "text-red-700" : "text-amber-700"}`}>{days < 0 ? (ar ? "منتهي" : "expired") : `${days} ${ar ? "يوم" : "d"}`}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title={ar ? "تذكير العملاء بالمستحقات" : "Collect receivables"} hint={ar ? "اضغط لإرسال رسالة واتساب جاهزة للعميل" : "One tap WhatsApp reminder"} icon={<MessageCircle size={18} />}>
          {data.overdue.length === 0 ? <Empty text={ar ? "لا توجد ديون مستحقة على العملاء ✅" : "No customer debts due ✅"} /> : (
            <ul className="divide-y divide-slate-100">
              {data.overdue.slice(0, 8).map(({ d, left, late }) => (
                <li key={d.id} className="py-2 flex items-center justify-between text-xs gap-2">
                  <span className="font-bold text-slate-800 truncate">{d.debtorName}</span>
                  <span className="text-slate-500">{late !== null && late > 0 ? (ar ? `متأخر ${late} يوم` : `${late}d late`) : (ar ? "مستحق" : "due")}</span>
                  <span className="font-black text-red-700">{fmt(left)} {currency}</span>
                  {d.phone ? (
                    <a href={waLink(d.phone, d.debtorName, left)} target="_blank" rel="noreferrer" className="px-2 py-1 rounded-lg bg-teal-600 text-white font-black">{ar ? "واتساب" : "WhatsApp"}</a>
                  ) : (
                    <span className="text-[10px] text-slate-400">{ar ? "لا رقم" : "no phone"}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
};
