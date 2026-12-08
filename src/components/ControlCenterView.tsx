import React, { useMemo, useState } from "react";
import { SlidersHorizontal, LayoutGrid, Gauge, Stethoscope, CheckCircle2, AlertTriangle, Info, XCircle, Wrench, ArrowLeft, Lock } from "lucide-react";
import type { Settings } from "../types";
import type { Hub } from "../utils/hubs";
import { PAGE_LABEL } from "../utils/hubs";
import { controlsOf, ControlSettings, LOCKED_PAGES, r2 } from "../utils/controls";
import { runHealthCheck, HealthData, Issue, SECTION_AR, Section } from "../utils/healthCheck";
import * as EGS from "../zatca/egs";

interface Props {
  tenant: string;
  settings: Settings;
  onSettings: (s: Settings) => void;
  hubs: Hub[];
  data: HealthData;
  extra: { suspended: number; lastBackupAt: string | null; storageBytes: number; lastSyncAt?: string | null };
  onApplyFix: (patch: Partial<HealthData>, label: string) => void;
  onRetryZatca: () => void;
  onBackup: () => void;
  onNavigate: (page: string) => void;
  currency: string;
}

type Tab = "pages" | "rules" | "counters" | "health";
const card = "bg-white border border-slate-200 rounded-2xl";
const inp = "w-24 bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-black text-slate-800 text-center focus:outline-none focus:border-teal-500";

const Switch: React.FC<{ on: boolean; onChange: (v: boolean) => void; disabled?: boolean; label?: string }> = ({ on, onChange, disabled, label }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
    className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"} ${on ? "bg-teal-600" : "bg-slate-300"}`}>
    <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${on ? "right-0.5" : "right-[18px]"}`} />
  </button>
);

const Row: React.FC<{ title: string; hint?: string; children: React.ReactNode }> = ({ title, hint, children }) => (
  <div className="flex items-center justify-between gap-3 py-3 border-b border-slate-100 last:border-0">
    <div className="min-w-0">
      <div className="text-xs font-black text-slate-800">{title}</div>
      {hint && <div className="text-[11px] font-bold text-slate-400 mt-0.5">{hint}</div>}
    </div>
    {children}
  </div>
);

export const ControlCenterView: React.FC<Props> = ({ tenant, settings, onSettings, hubs, data, extra, onApplyFix, onRetryZatca, onBackup, onNavigate, currency }) => {
  const [tab, setTab] = useState<Tab>("pages");
  const [secFilter, setSecFilter] = useState<"all" | Section>("all");
  const [done, setDone] = useState<string[]>([]);
  const c = controlsOf(settings);
  const save = (next: ControlSettings) => onSettings({ ...settings, controls: next, lowStockAlert: next.stock.lowStockDefault });
  const patch = <K extends keyof ControlSettings>(k: K, v: Partial<ControlSettings[K]>) => save({ ...c, [k]: { ...(c[k] as object), ...v } } as ControlSettings);
  const num = (v: string, min = 0, max = 1e9) => Math.min(max, Math.max(min, parseFloat(v) || 0));

  const togglePage = (page: string, on: boolean) => {
    const set = new Set(c.disabledPages);
    on ? set.delete(page) : set.add(page);
    save({ ...c, disabledPages: [...set] });
  };
  const toggleHub = (h: Hub, on: boolean) => {
    const set = new Set(c.disabledPages);
    h.pages.filter((p) => !LOCKED_PAGES.includes(p)).forEach((p) => (on ? set.delete(p) : set.add(p)));
    save({ ...c, disabledPages: [...set] });
  };

  const issues = useMemo(() => runHealthCheck(data, { lastBackupAt: extra.lastBackupAt }), [data, extra.lastBackupAt]);
  const shown = issues.filter((i) => secFilter === "all" || i.section === secFilter);
  const runFix = (i: Issue) => {
    if (i.action === "retry_zatca") onRetryZatca();
    else if (i.action === "backup") onBackup();
    else if (i.fix) {
      if (!window.confirm(`${i.fixLabel}؟\n${i.title} (${i.count})\n\nهيتم حفظ نقطة استرجاع قبل التعديل.`)) return;
      onApplyFix(i.fix(data), i.title);
    }
    setDone((d) => [...d, i.id]);
  };
  const fixAll = () => {
    const safe = issues.filter((i) => i.fix && !i.action);
    if (!safe.length) return;
    if (!window.confirm(`إصلاح ${safe.length} مشكلة تلقائيًا؟\n${safe.map((i) => "• " + i.title).join("\n")}\n\nهيتم حفظ نقطة استرجاع قبل التعديل.`)) return;
    let cur: HealthData = data;
    safe.forEach((i) => { cur = { ...cur, ...i.fix!(cur) }; });
    const out: Partial<HealthData> = {};
    (["products", "sales", "customers", "debts", "transactions"] as const).forEach((k) => { if (cur[k] !== data[k]) (out as any)[k] = cur[k]; });
    onApplyFix(out, "إصلاح شامل");
    setDone((d) => [...d, ...safe.map((i) => i.id)]);
  };

  // ------------------------------------------------------------- counters
  const counters = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10), month = today.slice(0, 7);
    const live = data.products.filter((p) => !p.is_deleted);
    const lowOf = (p: { minQty?: number }) => (typeof p.minQty === "number" && isFinite(p.minQty) ? p.minQty : c.stock.lowStockDefault);
    const sum = (l: number[]) => r2(l.reduce((a, b) => a + (Number(b) || 0), 0));
    const salesToday = data.sales.filter((s) => s.date?.slice(0, 10) === today);
    const salesMonth = data.sales.filter((s) => s.date?.slice(0, 7) === month);
    const openDebts = data.debts.filter((d) => d.status !== "paid");
    const txMonth = data.transactions.filter((t) => (t.date || "").slice(0, 7) === month);
    const dev = settings.zatca?.env ? EGS.loadDevice(tenant, settings.zatca.env) : null;
    const lastNum = data.sales.length ? data.sales[data.sales.length - 1].num : "—";
    return [
      { sec: "المبيعات", page: "invoices", items: [
        ["فواتير اليوم", salesToday.length], ["مبيعات اليوم", `${sum(salesToday.map((s) => s.total))} ${currency}`], ["فواتير الشهر", salesMonth.length],
        ["مبيعات الشهر", `${sum(salesMonth.map((s) => s.total))} ${currency}`], ["كل الفواتير", data.sales.length], ["آخر رقم فاتورة", lastNum],
        ["المرتجعات", data.returns.length], ["المعلّقة", extra.suspended], ["ورديات مفتوحة", data.shifts.filter((s) => s.status === "open").length]
      ] },
      { sec: "العملاء", page: "customers", items: [
        ["عدد العملاء", data.customers.length], ["عملاء بأرقام ضريبية", data.customers.filter((x) => x.vatNumber).length],
        ["رصيد نقاط الولاء", data.customers.reduce((a, x) => a + (x.points || 0), 0)], ["عملاء عليهم آجل", new Set(openDebts.filter((d) => d.type === "customer").map((d) => d.debtorName)).size]
      ] },
      { sec: "المخزون", page: "inventory", items: [
        ["الأصناف", live.length], ["منخفضة", live.filter((p) => p.qty > 0 && p.qty <= lowOf(p)).length], ["نافدة", live.filter((p) => p.qty <= 0).length],
        ["منتهية الصلاحية", live.filter((p) => p.expiryDate && p.expiryDate < today).length], ["قيمة المخزون بالتكلفة", `${sum(live.map((p) => Math.max(0, p.qty) * (p.cost || 0)))} ${currency}`],
        ["قيمة المخزون بسعر البيع", `${sum(live.map((p) => Math.max(0, p.qty) * (p.price || 0)))} ${currency}`]
      ] },
      { sec: "المالية", page: "debts", items: [
        ["ديون مفتوحة", openDebts.length], ["المبلغ المتبقي", `${sum(openDebts.map((d) => d.amount - d.paid))} ${currency}`],
        ["داخل الخزينة هذا الشهر", `${sum(txMonth.filter((t) => t.type === "in" || t.type === "debt_collect").map((t) => t.amount))} ${currency}`],
        ["خارج الخزينة هذا الشهر", `${sum(txMonth.filter((t) => t.type !== "in" && t.type !== "debt_collect").map((t) => t.amount))} ${currency}`]
      ] },
      { sec: "الموظفون", page: "employees", items: [["موظفين نشطين", data.employees.filter((e) => e.active !== false).length], ["كل الموظفين", data.employees.length]] },
      { sec: "الفوترة الإلكترونية", page: "zatca", items: [
        ["حالة الربط", dev?.production ? "مربوط" : "غير مربوط"], ["عدّاد الفواتير (ICV)", dev?.icv ?? 0],
        ["بانتظار الإرسال", data.einvoices.filter((e) => e.status === "pending").length], ["مقبولة", data.einvoices.filter((e) => ["reported", "cleared", "warning"].includes(e.status)).length],
        ["مرفوضة", data.einvoices.filter((e) => e.status === "rejected").length]
      ] },
      { sec: "النظام", page: "settings", items: [
        ["آخر نسخة احتياطية", extra.lastBackupAt ? extra.lastBackupAt.slice(0, 16).replace("T", " ") : "لا يوجد"],
        ["آخر مزامنة سحابية", extra.lastSyncAt ? extra.lastSyncAt.slice(0, 16).replace("T", " ") : "—"],
        ["حجم بيانات المتجر", `${(extra.storageBytes / 1048576).toFixed(2)} MB`], ["صفحات مقفولة", c.disabledPages.length]
      ] }
    ] as { sec: string; page: string; items: [string, string | number][] }[];
  }, [data, extra, c, currency, settings.zatca, tenant]);

  const lvl = { danger: { ic: XCircle, cl: "text-red-600 bg-red-50 border-red-200", ar: "خطأ" }, warning: { ic: AlertTriangle, cl: "text-amber-600 bg-amber-50 border-amber-200", ar: "تنبيه" }, info: { ic: Info, cl: "text-sky-600 bg-sky-50 border-sky-200", ar: "ملاحظة" } };
  const tabs: [Tab, string, React.ElementType, string?][] = [
    ["pages", "الأقسام والصفحات", LayoutGrid], ["rules", "إعدادات الأقسام", SlidersHorizontal], ["counters", "العدادات", Gauge],
    ["health", "الفحص والإصلاح", Stethoscope, issues.filter((i) => !done.includes(i.id)).length ? String(issues.filter((i) => !done.includes(i.id)).length) : undefined]
  ];

  return (
    <div className="p-4 sm:p-6 space-y-4 max-w-6xl mx-auto" dir="rtl">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-teal-600 text-white flex items-center justify-center"><SlidersHorizontal size={20} /></div>
        <div>
          <h1 className="text-lg font-black text-slate-800">مركز التحكم</h1>
          <p className="text-xs font-bold text-slate-500">شغّل أو اقفل أي قسم، اضبط قواعد كل قسم، تابع العدادات، واكشف الأخطاء وصلّحها.</p>
        </div>
      </div>

      <div className="flex gap-1 bg-slate-100 p-1 rounded-2xl overflow-x-auto no-scrollbar">
        {tabs.map(([k, label, Ic, badge]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`flex-1 min-w-fit flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-black cursor-pointer transition-colors ${tab === k ? "bg-white text-teal-700 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
            <Ic size={14} />{label}{badge && <span className="bg-red-500 text-white text-[10px] rounded-full px-1.5">{badge}</span>}
          </button>
        ))}
      </div>

      {tab === "pages" && (
        <div className="grid md:grid-cols-2 gap-3">
          {hubs.map((h) => {
            const switchable = h.pages.filter((p) => !LOCKED_PAGES.includes(p));
            const allOn = switchable.every((p) => !c.disabledPages.includes(p));
            return (
              <div key={h.key} className={`${card} p-4`}>
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="text-sm font-black text-slate-800">{h.ar}</div>
                  {switchable.length > 0 && <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400">القسم كله<Switch on={allOn} onChange={(v) => toggleHub(h, v)} label={h.ar} /></div>}
                </div>
                {h.pages.map((p) => {
                  const locked = LOCKED_PAGES.includes(p);
                  const on = locked || !c.disabledPages.includes(p);
                  return (
                    <div key={p} className="flex items-center justify-between py-2 text-xs font-bold text-slate-600">
                      <span className="flex items-center gap-1.5">{PAGE_LABEL[p]?.ar || p}{locked && <Lock size={11} className="text-slate-300" />}</span>
                      <Switch on={on} disabled={locked} onChange={(v) => togglePage(p, v)} label={PAGE_LABEL[p]?.ar || p} />
                    </div>
                  );
                })}
              </div>
            );
          })}
          <p className="md:col-span-2 text-[11px] font-bold text-slate-400">الصفحة المقفولة بتختفي من القائمة عند كل المستخدمين، ومحدش يقدر يفتحها حتى بالاختصارات. البيانات اللي فيها مش بتتمسح. لوحة التحكم والإعدادات ومركز التحكم مش بيتقفلوا، علشان تقدر ترجع تفتح أي حاجة.</p>
        </div>
      )}

      {tab === "rules" && (
        <div className="grid md:grid-cols-2 gap-3">
          <div className={`${card} p-4`}>
            <div className="text-sm font-black text-slate-800 mb-1">المبيعات والكاشير</div>
            <Row title="أقصى خصم يدوي للموظف (%)" hint="المالك مش بيتقيّد. 100 = بدون حد"><input type="number" min={0} max={100} className={inp} value={c.sales.maxEmpDiscount} onChange={(e) => patch("sales", { maxEmpDiscount: num(e.target.value, 0, 100) })} /></Row>
            <Row title="البيع الآجل من الكاشير" hint="بيظهر زرار «آجل» وبيتسجّل دين على العميل"><Switch on={c.sales.allowCredit} onChange={(v) => patch("sales", { allowCredit: v })} /></Row>
            <Row title="حد الائتمان الافتراضي للعميل" hint={`أقصى رصيد آجل مفتوح. 0 = بدون حد. تقدر تحدد حد مختلف لكل عميل من صفحة العملاء`}><input type="number" min={0} className={inp} value={c.sales.defaultCreditLimit} onChange={(e) => patch("sales", { defaultCreditLimit: num(e.target.value) })} /></Row>
            <Row title="مدة السماح بالمرتجع (يوم)" hint="0 = في أي وقت"><input type="number" min={0} className={inp} value={c.sales.returnDays} onChange={(e) => patch("sales", { returnDays: num(e.target.value, 0, 3650) })} /></Row>
            <Row title="السماح للموظفين بعمل مرتجع"><Switch on={c.sales.empReturns} onChange={(v) => patch("sales", { empReturns: v })} /></Row>
            <Row title="منع بيع المنتجات المنتهية الصلاحية"><Switch on={c.sales.blockExpired} onChange={(v) => patch("sales", { blockExpired: v })} /></Row>
            <Row title="السماح بالبيع بمخزون سالب"><Switch on={!!settings.allowNegStock} onChange={(v) => onSettings({ ...settings, allowNegStock: v })} /></Row>
            <Row title="الأسعار شاملة الضريبة"><Switch on={!!settings.priceIncludesTax} onChange={(v) => onSettings({ ...settings, priceIncludesTax: v })} /></Row>
            <Row title="نسبة الضريبة (%)"><input type="number" min={0} max={100} className={inp} value={settings.taxRate} onChange={(e) => onSettings({ ...settings, taxRate: num(e.target.value, 0, 100) })} /></Row>
          </div>

          <div className={`${card} p-4`}>
            <div className="text-sm font-black text-slate-800 mb-1">العملاء ونقاط الولاء</div>
            <Row title="تشغيل نقاط الولاء" hint="العميل اللي بيتسجّل برقم جواله بيكسب نقاط مع كل فاتورة"><Switch on={c.loyalty.enabled} onChange={(v) => patch("loyalty", { enabled: v })} /></Row>
            <Row title={`نقاط لكل 1 ${currency}`}><input type="number" min={0} step="0.1" className={inp} value={c.loyalty.pointsPerUnit} onChange={(e) => patch("loyalty", { pointsPerUnit: num(e.target.value, 0, 1000) })} /></Row>
            <Row title={`قيمة النقطة عند الاستبدال (${currency})`}><input type="number" min={0} step="0.01" className={inp} value={c.loyalty.pointValue} onChange={(e) => patch("loyalty", { pointValue: num(e.target.value, 0, 1000) })} /></Row>
            <Row title="أقل عدد نقاط للاستبدال"><input type="number" min={0} className={inp} value={c.loyalty.minRedeem} onChange={(e) => patch("loyalty", { minRedeem: num(e.target.value) })} /></Row>
            {c.loyalty.enabled && <p className="text-[11px] font-bold text-teal-700 bg-teal-50 rounded-xl p-2 mt-2">مثال: فاتورة 100 {currency} بتدي {r2(100 * c.loyalty.pointsPerUnit)} نقطة، وقيمتها عند الاستبدال {r2(100 * c.loyalty.pointsPerUnit * c.loyalty.pointValue)} {currency}.</p>}
          </div>

          <div className={`${card} p-4`}>
            <div className="text-sm font-black text-slate-800 mb-1">المخزون</div>
            <Row title="حد التنبيه الافتراضي للكمية" hint="بيُستخدم للمنتج اللي مالوش حد أدنى خاص بيه"><input type="number" min={0} className={inp} value={c.stock.lowStockDefault} onChange={(e) => patch("stock", { lowStockDefault: num(e.target.value) })} /></Row>
            <Row title="التنبيه قبل انتهاء الصلاحية (يوم)" hint="للمنتج اللي مالوش مدة تنبيه خاصة بيه"><input type="number" min={0} className={inp} value={c.stock.expiryDays} onChange={(e) => patch("stock", { expiryDays: num(e.target.value, 0, 3650) })} /></Row>
          </div>

          <div className={`${card} p-4`}>
            <div className="text-sm font-black text-slate-800 mb-1">الإشعارات (الجرس)</div>
            <Row title="نقص المخزون"><Switch on={c.notify.lowStock} onChange={(v) => patch("notify", { lowStock: v })} /></Row>
            <Row title="انتهاء الصلاحية"><Switch on={c.notify.expiry} onChange={(v) => patch("notify", { expiry: v })} /></Row>
            <Row title="الديون والأقساط المستحقة"><Switch on={c.notify.debts} onChange={(v) => patch("notify", { debts: v })} /></Row>
            <Row title="الفواتير المعلّقة"><Switch on={c.notify.suspended} onChange={(v) => patch("notify", { suspended: v })} /></Row>
          </div>
        </div>
      )}

      {tab === "counters" && (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
          {counters.map((g) => (
            <div key={g.sec} className={`${card} p-4`}>
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm font-black text-slate-800">{g.sec}</div>
                <button type="button" onClick={() => onNavigate(g.page)} className="text-[11px] font-black text-teal-700 flex items-center gap-1 cursor-pointer">فتح<ArrowLeft size={12} /></button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {g.items.map(([k, v]) => (
                  <div key={k} className="bg-slate-50 rounded-xl p-2.5">
                    <div className="text-[10px] font-bold text-slate-400">{k}</div>
                    <div className="text-sm font-black text-slate-800 truncate" dir="auto">{v}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "health" && (
        <div className="space-y-3">
          <div className={`${card} p-4 flex flex-wrap items-center gap-3 justify-between`}>
            <div className="flex items-center gap-2">
              {issues.length === 0 ? <CheckCircle2 className="text-emerald-600" size={22} /> : <Stethoscope className="text-teal-600" size={22} />}
              <div>
                <div className="text-sm font-black text-slate-800">{issues.length === 0 ? "كل الأقسام سليمة" : `${issues.length} ملاحظة في ${new Set(issues.map((i) => i.section)).size} قسم`}</div>
                <div className="text-[11px] font-bold text-slate-400">الفحص بيشتغل تلقائيًا على بياناتك الحالية. قبل أي إصلاح بيتحفظ نسخة تقدر ترجع لها من النسخ الاحتياطي.</div>
              </div>
            </div>
            {issues.some((i) => i.fix && !i.action) && (
              <button type="button" onClick={fixAll} className="bg-teal-600 hover:bg-teal-700 text-white text-xs font-black px-4 py-2.5 rounded-xl flex items-center gap-1.5 cursor-pointer"><Wrench size={14} />إصلاح كل اللي يتصلّح تلقائيًا</button>
            )}
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {(["all", ...Object.keys(SECTION_AR)] as ("all" | Section)[]).map((s) => {
              const n = s === "all" ? issues.length : issues.filter((i) => i.section === s).length;
              return (
                <button key={s} type="button" onClick={() => setSecFilter(s)} className={`px-3 py-1.5 rounded-full text-[11px] font-black border cursor-pointer ${secFilter === s ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200"}`}>
                  {s === "all" ? "الكل" : SECTION_AR[s]} {n > 0 && <span className="opacity-60">({n})</span>}
                </button>
              );
            })}
          </div>
          {shown.length === 0 && <div className={`${card} p-8 text-center text-sm font-black text-emerald-700`}><CheckCircle2 className="mx-auto mb-2" />مفيش مشاكل في القسم ده</div>}
          {shown.map((i) => {
            const L = lvl[i.level];
            const fixed = done.includes(i.id);
            return (
              <div key={i.id} className={`${card} p-4 flex gap-3 ${fixed ? "opacity-60" : ""}`} data-issue={i.id}>
                <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${L.cl}`}><L.ic size={16} /></div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black text-slate-800">{i.title}</span>
                    <span className="text-[10px] font-black bg-slate-100 text-slate-500 rounded-full px-2 py-0.5">{SECTION_AR[i.section]}</span>
                    {i.count > 1 && <span className="text-[10px] font-black text-slate-400">({i.count})</span>}
                  </div>
                  {i.detail && <div className="text-[11px] font-bold text-slate-500 mt-1">{i.detail}</div>}
                  {i.examples.length > 0 && <div className="text-[11px] font-bold text-slate-400 mt-1 truncate">{i.examples.join(" ، ")}{i.count > i.examples.length ? " …" : ""}</div>}
                </div>
                <div className="flex flex-col gap-1.5 shrink-0">
                  {(i.fix || i.action) && (
                    <button type="button" disabled={fixed} onClick={() => runFix(i)} className="bg-teal-600 disabled:bg-slate-300 hover:bg-teal-700 text-white text-[11px] font-black px-3 py-2 rounded-xl cursor-pointer flex items-center gap-1"><Wrench size={12} />{fixed ? "تم" : i.fixLabel}</button>
                  )}
                  {i.page && <button type="button" onClick={() => onNavigate(i.page!)} className="bg-white border border-slate-200 text-slate-600 text-[11px] font-black px-3 py-2 rounded-xl cursor-pointer">فتح الصفحة</button>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
