import React, { useMemo } from "react";
import type { Sale, SaleReturn } from "../types";

interface Props {
  sales: Sale[];
  returns?: SaleReturn[];
  currency: string;
  storeName?: string;
  lang: string;
}

const DAY = 86400000;
const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 0 });
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** "نبض المتجر": a living summary on top of the reports page — mood, trend, rhythm of the day. */
export const ReportsHero: React.FC<Props> = ({ sales, returns = [], currency, storeName, lang }) => {
  const ar = lang === "ar";

  const d = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const totals = new Map<string, number>();
    const hours = new Array(24).fill(0);
    const dow = new Array(7).fill(0);
    const prodQty = new Map<string, number>();
    let last30 = 0;

    for (const s of sales) {
      const dt = new Date(s.date);
      if (isNaN(dt.getTime())) continue;
      const k = dayKey(dt);
      totals.set(k, (totals.get(k) || 0) + (s.total || 0));
      if (today.getTime() - dt.getTime() <= 30 * DAY) {
        hours[dt.getHours()] += s.total || 0;
        dow[dt.getDay()] += s.total || 0;
        last30 += s.total || 0;
      }
      if (dt.getTime() >= today.getTime()) {
        for (const it of s.items || []) prodQty.set(it.name, (prodQty.get(it.name) || 0) + (it.qty || 0));
      }
    }

    for (const r of returns) {
      const dt = new Date(r.date);
      if (isNaN(dt.getTime())) continue;
      const k = dayKey(dt);
      totals.set(k, Math.max(0, (totals.get(k) || 0) - (r.refund || 0)));
      if (today.getTime() - dt.getTime() <= 30 * DAY) {
        hours[dt.getHours()] = Math.max(0, hours[dt.getHours()] - (r.refund || 0));
        dow[dt.getDay()] = Math.max(0, dow[dt.getDay()] - (r.refund || 0));
        last30 -= r.refund || 0;
      }
    }

    const series: { label: string; v: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const day = new Date(today.getTime() - i * DAY);
      series.push({ label: day.toLocaleDateString(ar ? "ar-SA" : "en-US", { weekday: "short" }), v: totals.get(dayKey(day)) || 0 });
    }
    const todayV = series[13].v;
    const yesterdayV = series[12].v;
    const lastWeekSame = series[6].v;
    const weekNow = series.slice(7).reduce((a, x) => a + x.v, 0);
    const weekPrev = series.slice(0, 7).reduce((a, x) => a + x.v, 0);
    const peakHour = hours.indexOf(Math.max(...hours));
    const peakDow = dow.indexOf(Math.max(...dow));
    const best = [...prodQty.entries()].sort((a, b) => b[1] - a[1])[0];
    return { series, todayV, yesterdayV, lastWeekSame, weekNow, weekPrev, hours, peakHour, peakDow, best, last30 };
  }, [sales, returns, ar]);

  const hour = new Date().getHours();
  const greet = ar
    ? hour < 5 ? "ليلة موفقة" : hour < 12 ? "صباح الخير" : hour < 17 ? "طاب يومك" : "مساء الخير"
    : hour < 5 ? "Good night" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const weekChange = d.weekPrev > 0 ? ((d.weekNow - d.weekPrev) / d.weekPrev) * 100 : d.weekNow > 0 ? 100 : 0;
  const up = weekChange >= 0;
  const hasData = d.last30 > 0;

  const steady = Math.abs(weekChange) < 1;
  const headline = !hasData
    ? (ar ? "ابدأ أول عملية بيع، وسأرسم لك نبض متجرك هنا." : "Make your first sale and I'll draw your store's pulse here.")
    : steady
      ? (ar ? "إيقاع أسبوعك ثابت مقارنةً بالأسبوع الماضي — جرّب عرضاً جديداً لرفع المبيعات." : "Your week is steady versus last — try a new offer to lift sales.")
      : up
      ? (ar ? `أسبوعك أفضل من السابق بنسبة ${Math.abs(weekChange).toFixed(0)}٪ — استمر على هذا الإيقاع.` : `This week is ${Math.abs(weekChange).toFixed(0)}% ahead of last week — keep the rhythm.`)
      : (ar ? `أسبوعك أقل من السابق بـ ${Math.abs(weekChange).toFixed(0)}٪ — الفرصة قائمة، راجع العروض والأصناف الراكدة.` : `This week is ${Math.abs(weekChange).toFixed(0)}% behind last week — check offers and slow stock.`);

  // sparkline geometry
  const W = 420, H = 90, P = 6;
  const max = Math.max(...d.series.map((x) => x.v), 1);
  const pts = d.series.map((x, i) => [P + (i * (W - 2 * P)) / 13, H - P - (x.v / max) * (H - 2 * P)] as const);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const area = `${line} L${pts[13][0]},${H - P} L${pts[0][0]},${H - P} Z`;
  const hMax = Math.max(...d.hours, 1);
  const fmtHour = (h: number) => (ar ? `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "ص" : "م"}` : `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? "am" : "pm"}`);
  const dayNames = ar ? ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"] : ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  return (
    <section className="relative overflow-hidden rounded-3xl border border-teal-100 bg-gradient-to-br from-white via-teal-50/60 to-white p-5 sm:p-6 shadow-sm" dir={ar ? "rtl" : "ltr"}>
      <div className="absolute -top-16 -left-16 w-56 h-56 rounded-full bg-teal-200/30 blur-3xl pointer-events-none" />
      <div className="relative grid grid-cols-1 lg:grid-cols-5 gap-5 items-center">
        <div className="lg:col-span-2 space-y-3">
          <div className="text-[11px] font-black text-teal-700 tracking-wide">
            {greet}{storeName ? ` · ${storeName}` : ""}
          </div>
          <h3 className="text-lg sm:text-xl font-black text-slate-800 leading-snug">{headline}</h3>
          <div className="flex flex-wrap gap-2 text-[11px] font-bold">
            <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700">
              {ar ? "اليوم" : "Today"}: <b className="text-teal-700">{fmt(d.todayV)}</b> {currency}
            </span>
            {d.yesterdayV > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600">
                {ar ? "أمس" : "Yesterday"}: {fmt(d.yesterdayV)}
              </span>
            )}
            {d.best && (
              <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-100 text-amber-800">
                {ar ? "نجم اليوم" : "Today's star"}: {d.best[0]}
              </span>
            )}
          </div>
          {hasData && (
            <p className="text-[11px] text-slate-500 leading-relaxed">
              {ar
                ? `ذروة بيعك عادةً عند الساعة ${fmtHour(d.peakHour)}، وأقوى أيامك ${dayNames[d.peakDow]}. جهّز الكاشير والمخزون قبلها.`
                : `Your peak is usually around ${fmtHour(d.peakHour)}, and your strongest day is ${dayNames[d.peakDow]}. Staff and stock up ahead of it.`}
            </p>
          )}
        </div>

        <div className="lg:col-span-3 space-y-3">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
            <span>{ar ? "مبيعات آخر 14 يوماً" : "Sales, last 14 days"}</span>
            <span className={`px-2 py-0.5 rounded-full border ${up ? "bg-teal-50 border-teal-100 text-teal-700" : "bg-red-50 border-red-100 text-red-700"}`}>
              {steady ? "●" : up ? "▲" : "▼"} {Math.abs(weekChange).toFixed(0)}% {ar ? "عن الأسبوع الماضي" : "vs last week"}
            </span>
          </div>
          <div dir="ltr"><svg viewBox={`0 0 ${W} ${H}`} className="w-full h-24" preserveAspectRatio="none" role="img" aria-label="sales trend">
            <defs>
              <linearGradient id="rhg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3f9486" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#3f9486" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={area} fill="url(#rhg)" />
            <path d={line} fill="none" stroke="#2f7a6e" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
            <circle cx={pts[13][0]} cy={pts[13][1]} r="4" fill="#2f7a6e" stroke="#fff" strokeWidth="2" />
          </svg></div>

          <div>
            <div className="text-[11px] font-bold text-slate-500 mb-1">{ar ? "إيقاع ساعات اليوم" : "Rhythm of the day"}</div>
            <div dir="ltr" className="flex items-end gap-[3px] h-10" aria-hidden>
              {d.hours.map((v, h) => (
                <div
                  key={h}
                  title={`${fmtHour(h)} — ${fmt(v)} ${currency}`}
                  className={`flex-1 rounded-t ${h === d.peakHour && hasData ? "bg-teal-600" : "bg-teal-200"}`}
                  style={{ height: `${Math.max((v / hMax) * 100, 6)}%` }}
                />
              ))}
            </div>
            <div dir="ltr" className="flex justify-between text-[9px] text-slate-400 mt-0.5 font-mono"><span>12a</span><span>6a</span><span>12p</span><span>6p</span><span>11p</span></div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const ReportsSignature: React.FC<{ lang: string }> = ({ lang }) => {
  const ar = lang === "ar";
  return (
    <footer className="mt-4 pt-4 border-t border-slate-200 text-center text-[11px] text-slate-500">
      <span className="font-black text-teal-700">{ar ? "رواج" : "Rawaj"}</span>
      {" — "}
      {ar ? "صُنع بشغف وهمّة، ليبقى كل رقم في متجرك واضحاً وصادقاً." : "Built with passion and persistence, so every number in your store stays clear and honest."}
      <div className="mt-0.5 text-slate-400">{ar ? "المطوّر" : "Developer"}: SEDIK MAHMOUD</div>
    </footer>
  );
};
