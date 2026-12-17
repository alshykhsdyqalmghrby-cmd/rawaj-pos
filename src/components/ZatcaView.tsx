import React, { useMemo, useState } from "react";
import { ShieldCheck, Link2, RefreshCw, Download, AlertTriangle, CheckCircle2, Clock, XCircle } from "lucide-react";
import * as EGS from "../zatca/egs";
import type { ZatcaEnv } from "../zatca/einvoice";
import type { Settings } from "../types";
import { printEInvoice } from "../utils/classicInvoice";

interface Props {
  tenant: string;
  settings: Settings;
  onSettings: (s: Settings) => void;
  einvoices: EGS.EInvoice[];
  onRetry: () => void;
  onRequeue: (id: string) => void;
  onDebitNote?: (e: EGS.EInvoice, amount: number, reason: string) => void;
  lang: string;
}

const inp = "w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-teal-500";
const card = "bg-white border border-slate-200 rounded-2xl";
const ENV_AR: Record<ZatcaEnv, string> = { sandbox: "بيئة المطورين (تجربة فقط)", simulation: "بوابة المحاكاة (تجربة رسمية)", production: "الإنتاج (فواتير حقيقية)" };

export const ZatcaView: React.FC<Props> = ({ tenant, settings, onSettings, einvoices, onRetry, onRequeue, onDebitNote }) => {
  const printEDoc = (e: EGS.EInvoice) => { void printEInvoice(settings, e); };
  const z: EGS.ZatcaSettings = { ...EGS.EMPTY_ZATCA, legalName: settings.storeName || "", vat: settings.vatNum || "", crn: settings.crNumber || "", ...(settings.zatca || {}) };
  const set = (patch: Partial<EGS.ZatcaSettings>) => {
    const nz = { ...z, ...patch };
    // receipts print the store's VAT/CR numbers: keep them identical to what the e-invoice carries
    const addr = [nz.building && nz.street ? `${nz.building} ${nz.street}` : nz.street, nz.district, nz.city].filter(Boolean).join("، ");
    const defaultAddr = !settings.address || settings.address === "المنطقة الغربية، بجدة";
    onSettings({ ...settings, zatca: nz, vatNum: nz.vat || settings.vatNum, crNumber: nz.crn || settings.crNumber, address: defaultAddr && addr ? addr : settings.address });
  };
  const [otp, setOtp] = useState("");
  const [steps, setSteps] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState<"all" | EGS.EStatus>("all");
  const [, force] = useState(0);
  const device = EGS.loadDevice(tenant, z.env);
  const problems = EGS.sellerProblems(z);
  const ready = !!device?.production;

  const startOnboarding = async () => {
    setErr(""); setSteps([]); setBusy(true);
    try {
      await EGS.onboard(tenant, z, otp, (m) => setSteps((s) => [...s, m]));
      if (!z.enabled) set({ enabled: true });
      setOtp("");
      force((x) => x + 1);
    } catch (e: any) {
      setErr(String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  const list = useMemo(() => [...einvoices].filter((e) => filter === "all" || e.status === filter).sort((a, b) => (a.issuedAt < b.issuedAt ? 1 : -1)), [einvoices, filter]);
  const counts = useMemo(() => einvoices.reduce((m, e) => { m[e.status] = (m[e.status] || 0) + 1; return m; }, {} as Record<string, number>), [einvoices]);
  const overdue = einvoices.filter((e) => e.status === "pending" && e.profile === "simplified" && Date.now() - new Date(e.issuedAt).getTime() > 20 * 3600 * 1000).length;

  const downloadXml = (e: EGS.EInvoice) => {
    const xml = EGS.getXml(tenant, e.id);
    if (!xml) return alert("ملف XML موجود على الجهاز الذي أصدر الفاتورة فقط.");
    const url = URL.createObjectURL(new Blob([xml], { type: "application/xml" }));
    const a = document.createElement("a"); a.href = url; a.download = `${e.id}.xml`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const field = (label: string, key: keyof EGS.ZatcaSettings, ph = "", extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="text-[10px] font-black text-slate-500">{label}
      <input className={`${inp} mt-1`} placeholder={ph} value={String(z[key] ?? "")} disabled={ready} onChange={(e) => set({ [key]: e.target.value } as any)} {...extra} />
    </label>
  );

  const Icon = ({ s }: { s: EGS.EStatus }) => s === "cleared" || s === "reported" ? <CheckCircle2 size={13} className="text-emerald-600" /> : s === "warning" ? <AlertTriangle size={13} className="text-amber-600" /> : s === "rejected" ? <XCircle size={13} className="text-rose-600" /> : <Clock size={13} className="text-slate-400" />;

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-4" dir="rtl">
      <div>
        <h1 className="text-xl font-black text-slate-800 flex items-center gap-2"><ShieldCheck size={20} className="text-teal-600" />الفوترة الإلكترونية — هيئة الزكاة (فاتورة)</h1>
        <p className="text-xs text-slate-500 mt-1">المرحلة الثانية: كل فاتورة تُوقَّع رقمياً على هذا الجهاز وتُرسل للهيئة تلقائياً. المبسطة تُبلَّغ خلال 24 ساعة، والضريبية (B2B) تُعتمد من الهيئة قبل تسليمها للعميل.</p>
      </div>

      <div className={`${card} p-4 space-y-3`}>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-black text-sm text-slate-800">1. بيانات المنشأة (كما في السجل التجاري والعنوان الوطني)</h3>
          {ready && <span className="text-[10px] font-black text-slate-500 bg-slate-100 rounded-lg px-2 py-1">مقفولة بعد الربط — لتعديلها أعد ربط الجهاز</span>}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {field("الاسم القانوني", "legalName", "مؤسسة ...")}
          {field("الرقم الضريبي", "vat", "3xxxxxxxxxxxxx3", { inputMode: "numeric", maxLength: 15 })}
          {field("رقم السجل التجاري", "crn", "10 أرقام", { inputMode: "numeric", maxLength: 10 })}
          {field("النشاط (بالإنجليزي)", "industry", "Contracting / Retail")}
          {field("الشارع", "street")}
          {field("رقم المبنى", "building", "4 أرقام", { inputMode: "numeric", maxLength: 4 })}
          {field("الحي", "district")}
          {field("المدينة", "city")}
          {field("الرمز البريدي", "postal", "5 أرقام", { inputMode: "numeric", maxLength: 5 })}
          {field("الرقم الإضافي (اختياري)", "plot", "4 أرقام", { inputMode: "numeric", maxLength: 4 })}
          {field("اسم الفرع", "branch", "الفرع الرئيسي")}
        </div>
        <label className="block text-[10px] font-black text-slate-500">سبب نسبة الصفر للأصناف المعفاة (0%) — بيتكتب على الفاتورة الإلكترونية
          <select className={`${inp} mt-1`} value={z.zeroRateCode || "VATEX-SA-35"} onChange={(e) => { const c = EGS.ZERO_RATE_CODES.find((x) => x.code === e.target.value)!; set({ zeroRateCode: c.code, zeroRateReason: c.en }); }}>
            {EGS.ZERO_RATE_CODES.map((c) => <option key={c.code} value={c.code}>{c.ar} ({c.code})</option>)}
          </select>
        </label>
        {problems.length > 0 && <div className="text-[11px] font-bold text-amber-700 bg-amber-50 rounded-xl px-3 py-2">ناقص: {problems.join("، ")}</div>}
      </div>

      <div className={`${card} p-4 space-y-3`}>
        <h3 className="font-black text-sm text-slate-800">2. ربط هذا الجهاز بالهيئة</h3>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2 items-end">
          <label className="text-[10px] font-black text-slate-500">البيئة
            <select className={`${inp} mt-1`} value={z.env} disabled={busy} onChange={(e) => set({ env: e.target.value as ZatcaEnv })}>
              {(Object.keys(ENV_AR) as ZatcaEnv[]).map((k) => <option key={k} value={k}>{ENV_AR[k]}</option>)}
            </select>
          </label>
          {!ready && (
            <label className="text-[10px] font-black text-slate-500">رمز OTP من بوابة فاتورة {z.env === "sandbox" ? "(في بيئة المطورين: 123345)" : ""}
              <input className={`${inp} mt-1 tracking-widest text-center`} inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="______" />
            </label>
          )}
          {!ready ? (
            <button type="button" disabled={busy || problems.length > 0 || otp.length < 6} onClick={startOnboarding} className="bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black px-4 py-2.5 flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"><Link2 size={14} />{busy ? "جاري الربط..." : "ربط الجهاز"}</button>
          ) : (
            <div className="text-xs font-black text-emerald-700 bg-emerald-50 rounded-xl px-3 py-2.5 flex items-center gap-1"><CheckCircle2 size={14} />مربوط منذ {device?.onboardedAt?.slice(0, 10)} — رمز الجهاز {device?.code} — آخر عداد {device?.icv}</div>
          )}
        </div>
        {!ready && (
          <ol className="text-[11px] font-bold text-slate-600 list-decimal pr-5 space-y-0.5">
            <li>ادخل على <b>fatoora.zatca.gov.sa</b> بحساب المنشأة (أو بوابة المحاكاة للتجربة).</li>
            <li>اختر «إضافة وحدة / Onboard new solution unit» واطلب رمز OTP (صالح ساعة واحدة).</li>
            <li>اكتب الرمز هنا واضغط «ربط الجهاز». البرنامج ينشئ الشهادة ويجتاز اختبارات المطابقة الستة ويطلب شهادة الإنتاج.</li>
            <li>كرر ذلك على كل جهاز يُصدر فواتير (كل جهاز وحدة مستقلة عند الهيئة).</li>
          </ol>
        )}
        {steps.length > 0 && <div className="bg-slate-50 rounded-xl p-3 space-y-0.5">{steps.map((s, i) => <div key={i} className="text-[11px] font-bold text-slate-600">• {s}</div>)}</div>}
        {err && <div className="text-[11px] font-bold text-rose-700 bg-rose-50 rounded-xl px-3 py-2 break-words">{err}</div>}
        <div className="flex flex-wrap gap-2 items-center">
          <label className="flex items-center gap-2 text-xs font-black text-slate-700 cursor-pointer">
            <input type="checkbox" checked={z.enabled} onChange={(e) => set({ enabled: e.target.checked })} />
            تفعيل إصدار الفواتير الإلكترونية على هذا الحساب
          </label>
          {ready && <button type="button" onClick={() => { if (window.confirm("إعادة ربط الجهاز؟ ستحتاج رمز OTP جديد. العداد وسلسلة الفواتير يستمران.")) { EGS.unlinkDevice(tenant, z.env); force((x) => x + 1); } }} className="ms-auto text-[11px] font-black text-slate-500 underline cursor-pointer">إعادة ربط الجهاز</button>}
        </div>
        {z.env === "production" && !ready && <div className="text-[11px] font-bold text-amber-800 bg-amber-50 rounded-xl px-3 py-2">بيئة الإنتاج تُرسل فواتير حقيقية للهيئة. جرّب أولاً على بوابة المحاكاة.</div>}
      </div>

      <div className={`${card} p-4 space-y-3`}>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-black text-sm text-slate-800">3. الفواتير المرسلة</h3>
          <button type="button" onClick={onRetry} className="ms-auto bg-white border border-slate-200 rounded-xl text-xs font-black px-3 py-1.5 flex items-center gap-1 cursor-pointer"><RefreshCw size={13} />إرسال المعلّق الآن</button>
        </div>
        {overdue > 0 && <div className="text-[11px] font-bold text-rose-700 bg-rose-50 rounded-xl px-3 py-2">{overdue} فاتورة مبسطة قاربت مهلة الـ 24 ساعة ولم تُرسل. تأكد من اتصال الجهاز بالإنترنت.</div>}
        <div className="flex flex-wrap gap-1.5">
          {(["all", "pending", "reported", "cleared", "warning", "rejected"] as const).map((k) => (
            <button key={k} type="button" onClick={() => setFilter(k)} className={`px-3 py-1.5 rounded-xl text-[11px] font-black cursor-pointer ${filter === k ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-600"}`}>
              {k === "all" ? `الكل (${einvoices.length})` : `${EGS.STATUS_AR[k]} (${counts[k] || 0})`}
            </button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-bold min-w-[720px]">
            <thead><tr className="bg-slate-50 text-slate-500"><th className="text-start px-3 py-2">الرقم</th><th>النوع</th><th>التاريخ</th><th className="text-end">الإجمالي</th><th>الحالة</th><th className="text-start">ملاحظات الهيئة</th><th /></tr></thead>
            <tbody>
              {list.length === 0 && <tr><td colSpan={7} className="text-center text-slate-400 py-6">لا توجد فواتير إلكترونية بعد</td></tr>}
              {list.slice(0, 300).map((e) => (
                <tr key={e.id} className="border-t border-slate-100 align-top">
                  <td className="px-3 py-1.5 font-mono whitespace-nowrap">{e.id}</td>
                  <td className="text-center whitespace-nowrap">{e.kind === "invoice" ? "فاتورة" : e.kind === "credit" ? "إشعار دائن" : "إشعار مدين"} {e.profile === "standard" ? "ضريبية" : "مبسطة"}</td>
                  <td className="text-center whitespace-nowrap">{e.issuedAt.slice(0, 16).replace("T", " ")}</td>
                  <td className="text-end">{e.total.toFixed(2)}</td>
                  <td className="text-center whitespace-nowrap"><span className="inline-flex items-center gap-1"><Icon s={e.status} />{EGS.STATUS_AR[e.status]}</span></td>
                  <td className="text-[10px] text-slate-500 max-w-[280px] break-words">{(e.messages || []).slice(0, 3).join(" — ")}</td>
                  <td className="px-2 whitespace-nowrap">
                    <button type="button" title="تحميل XML" onClick={() => downloadXml(e)} className="p-1.5 rounded-lg bg-slate-100 text-slate-600 cursor-pointer"><Download size={12} /></button>
                    {e.status === "rejected" && <button type="button" onClick={() => onRequeue(e.id)} className="ms-1 text-[10px] font-black text-teal-700 cursor-pointer">إعادة المحاولة</button>}
                    {onDebitNote && ready && e.kind === "invoice" && e.status !== "rejected" && (
                      <button type="button" onClick={() => {
                        const a = window.prompt(`إشعار مدين على الفاتورة ${e.id}\nالمبلغ الإضافي ${settings.priceIncludesTax ? "شامل" : "قبل"} الضريبة:`);
                        const amount = parseFloat(String(a || "").replace(",", "."));
                        if (!a || !(amount > 0)) return;
                        const reason = window.prompt("سبب الإشعار (مثال: فرق سعر، رسوم توصيل إضافية):", "تعديل سعر") || "";
                        if (!reason.trim()) return;
                        onDebitNote(e, amount, reason.trim());
                      }} className="ms-1 text-[10px] font-black text-amber-700 cursor-pointer">إشعار مدين</button>
                    )}
                    <button type="button" onClick={() => printEDoc(e)} className="ms-1 text-[10px] font-black text-slate-600 cursor-pointer">طباعة</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[10px] font-bold text-slate-400">الفاتورة المرفوضة لا تُعدَّل: صحّح البيانات ثم أصدر إشعاراً دائناً لها وفاتورة جديدة. ملفات XML تُحفظ على الجهاز الذي أصدرها؛ احتفظ بنسخة احتياطية منها لمدة 6 سنوات.</p>
      </div>
    </div>
  );
};
