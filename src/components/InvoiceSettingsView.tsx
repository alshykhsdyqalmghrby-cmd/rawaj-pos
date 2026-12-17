import React, { useEffect, useMemo, useState } from "react";
import { Receipt, Printer, Lock, Plus, X } from "lucide-react";
import type { Settings } from "../types";
import { classicInvoiceHtml, sellerFromSettings, layoutOf, printClassicInvoice, TERMS_BY_ACTIVITY, type CILayout, type CIDoc } from "../utils/classicInvoice";
import { activityKey } from "../utils/activities";

interface Props { settings: Settings; onSettings: (s: Settings) => void; onNavigate: (p: string) => void }

const card = "bg-white border border-slate-200 rounded-2xl p-4";
const inp = "w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-teal-500";
const lbl = "block text-[11px] font-black text-slate-500 mb-1";

const Switch: React.FC<{ on: boolean; onChange: (v: boolean) => void; label: string }> = ({ on, onChange, label }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
    className={`relative w-10 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${on ? "bg-teal-600" : "bg-slate-300"}`}>
    <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${on ? "right-0.5" : "right-[18px]"}`} />
  </button>
);

const PARTS: [keyof CILayout, string, string][] = [
  ["logo", "الشعار", "من «شعار المتجر» في الإعدادات"],
  ["english", "الاسم بالإنجليزي (يسار الصفحة)", ""],
  ["activity", "سطر النشاط تحت الاسم", ""],
  ["cr", "رقم السجل التجاري", ""],
  ["customerLines", "هاتف العميل وعنوانه", ""],
  ["unitCol", "عمود الوحدة في الجدول", "م2، حبة، شباك…"],
  ["summaryCounts", "مجموع الكميات وعدد البنود", ""],
  ["discountExtra", "خانتي الحسم والإضافة", "بتظهر لوحدها لو فيه خصم أو إضافة"],
  ["words", "سطر الدفعة والمبلغ بالحروف والمتبقي", ""],
  ["terms", "صندوق الشروط والضمان", ""],
  ["signature", "سطر توقيع المستلم وختم المؤسسة", ""],
  ["footer", "العنوان والجوال في آخر الصفحة", ""],
  ["fullPage", "الجدول يمتد لآخر الصفحة", "زي الفواتير الورقية؛ اقفله لفاتورة أقصر"]
];
const ACCENTS: [CILayout["accent"], string, string][] = [["classic", "بنفسجي وأزرق", "#5b21b6"], ["navy", "كحلي", "#1e3a5f"], ["black", "أسود", "#111"], ["green", "أخضر", "#065f46"], ["red", "أحمر", "#b91c1c"]];

const SAMPLE: CIDoc = {
  title: "فاتورة ضريبية مبسطة", number: "INV-000154", date: new Date(), payment: "نقدي", customer: "أبو أحمد", customerPhone: "05xxxxxxxx", customerAddress: "الرياض",
  lines: [{ name: "بند تجريبي", notes: ["وصف إضافي للبند"], qty: 1, unit: "حبة", price: 1500 }], taxRate: 15
};

export const InvoiceSettingsView: React.FC<Props> = ({ settings, onSettings, onNavigate }) => {
  const L = layoutOf(settings);
  const setL = (p: Partial<CILayout>) => onSettings({ ...settings, invoiceLayout: { ...(settings.invoiceLayout || {}), ...p } });
  const set = (p: Partial<Settings>) => onSettings({ ...settings, ...p });
  const terms = settings.invoiceTermsAr || [];
  const [newTerm, setNewTerm] = useState("");
  const suggestions = TERMS_BY_ACTIVITY[activityKey(settings.storeType)] || TERMS_BY_ACTIVITY.other;

  // live preview of the real print output
  const [html, setHtml] = useState("");
  const previewKey = useMemo(() => JSON.stringify([settings.storeName, settings.storeNameEn, settings.invoiceActivityAr, settings.invoiceActivityEn, settings.vatNum, settings.crNumber, settings.address, settings.storePhone, settings.logoUrl?.length, terms, L, settings.taxRate, settings.currency]), [settings, terms, L]);
  useEffect(() => {
    let live = true;
    const t = setTimeout(async () => {
      const r = await classicInvoiceHtml(sellerFromSettings(settings), { ...SAMPLE, taxRate: settings.taxRate || 15 }, settings.currency);
      if (live) setHtml(`<!doctype html><html dir="rtl"><head><meta charset="utf-8">${r.head}<style>body{margin:0;padding:10mm 9mm;background:#fff}${r.styles}</style></head><body>${r.body}</body></html>`);
    }, 250);
    return () => { live = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewKey]);

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto" dir="rtl">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-11 h-11 rounded-2xl bg-teal-600 text-white flex items-center justify-center"><Receipt size={20} /></div>
        <div className="flex-1">
          <h1 className="text-lg font-black text-slate-800">ضبط الفاتورة</h1>
          <p className="text-xs font-bold text-slate-500">اختار اللي يظهر في فاتورتك المطبوعة، واكتب الشروط المناسبة لنشاطك. المعاينة بتتغيّر قدامك على طول.</p>
        </div>
        <button type="button" onClick={() => void printClassicInvoice(sellerFromSettings(settings), { ...SAMPLE, taxRate: settings.taxRate || 15 }, settings.currency)} className="px-3 py-2 rounded-xl bg-slate-800 text-white text-xs font-black cursor-pointer flex items-center gap-1.5"><Printer size={14} />طباعة تجريبية</button>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-4 items-start">
        <div className="space-y-3">
          <div className={card}>
            <div className="text-sm font-black text-slate-800 mb-3">بيانات المؤسسة على الفاتورة</div>
            <div className="grid grid-cols-2 gap-2">
              <label><span className={lbl}>الاسم بالعربي</span><input className={inp} value={settings.storeName || ""} onChange={(e) => set({ storeName: e.target.value })} /></label>
              <label><span className={lbl}>الاسم بالإنجليزي</span><input className={inp} dir="ltr" value={settings.storeNameEn || ""} onChange={(e) => set({ storeNameEn: e.target.value })} /></label>
              <label><span className={lbl}>النشاط بالعربي</span><input className={inp} value={settings.invoiceActivityAr ?? settings.businessSpecialty ?? ""} onChange={(e) => set({ invoiceActivityAr: e.target.value })} /></label>
              <label><span className={lbl}>النشاط بالإنجليزي</span><input className={inp} dir="ltr" value={settings.invoiceActivityEn || ""} onChange={(e) => set({ invoiceActivityEn: e.target.value })} /></label>
              <label><span className={lbl}>الرقم الضريبي</span><input className={inp} dir="ltr" value={settings.vatNum || ""} onChange={(e) => set({ vatNum: e.target.value })} /></label>
              <label><span className={lbl}>السجل التجاري</span><input className={inp} dir="ltr" value={settings.crNumber || ""} onChange={(e) => set({ crNumber: e.target.value })} /></label>
              <label><span className={lbl}>العنوان</span><input className={inp} value={settings.address || ""} onChange={(e) => set({ address: e.target.value })} /></label>
              <label><span className={lbl}>الجوال</span><input className={inp} dir="ltr" value={settings.storePhone || ""} onChange={(e) => set({ storePhone: e.target.value })} /></label>
            </div>
            {!settings.logoUrl && <button type="button" onClick={() => onNavigate("settings")} className="mt-2 text-[11px] font-black text-teal-700 cursor-pointer">+ ارفع شعار المؤسسة من الإعدادات</button>}
          </div>

          <div className={card}>
            <div className="text-sm font-black text-slate-800 mb-1">أجزاء الفاتورة</div>
            <div className="text-[11px] font-bold text-slate-400 mb-2 flex items-center gap-1"><Lock size={11} />اسم المؤسسة، والرقم الضريبي، ونوع ورقم وتاريخ الفاتورة، والبنود، والضريبة، والإجماليات، وكود QR بيظهروا دايمًا لأنهم مطلوبين من هيئة الزكاة.</div>
            {PARTS.map(([k, t, h]) => (
              <div key={k} className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 last:border-0">
                <div><div className="text-xs font-black text-slate-700">{t}</div>{h && <div className="text-[10px] font-bold text-slate-400">{h}</div>}</div>
                <Switch on={!!L[k]} onChange={(v) => setL({ [k]: v } as Partial<CILayout>)} label={t} />
              </div>
            ))}
            <div className="grid grid-cols-2 gap-2 pt-3">
              <label><span className={lbl}>عنوان عمود البنود</span>
                <select className={inp} value={L.itemLabel} onChange={(e) => setL({ itemLabel: e.target.value })}>
                  {["اسم المادة", "البيان", "الصنف", "وصف الخدمة", "البند"].map((x) => <option key={x}>{x}</option>)}
                </select></label>
              <div><span className={lbl}>ألوان الاسم</span>
                <div className="flex gap-1.5 flex-wrap">{ACCENTS.map(([k, t, c]) => (
                  <button key={k} type="button" title={t} onClick={() => setL({ accent: k })} className={`w-7 h-7 rounded-full border-2 cursor-pointer ${L.accent === k ? "border-slate-800 scale-110" : "border-white"}`} style={{ background: c }} />
                ))}</div></div>
            </div>
          </div>

          <div className={`${card} ${L.terms ? "" : "opacity-60"}`}>
            <div className="text-sm font-black text-slate-800 mb-1">الشروط والضمان</div>
            <div className="text-[11px] font-bold text-slate-400 mb-2">{L.terms ? "آخر سطر بيتكتب بخط أكبر. لو مفيش شروط، الصندوق مش بيظهر في الفاتورة." : "الصندوق مقفول من «أجزاء الفاتورة»."}</div>
            {terms.map((t, i) => (
              <div key={i} className="flex items-start gap-2 py-1.5 border-b border-slate-100">
                <span className="text-xs font-black text-rose-600 pt-2">{i + 1}-</span>
                <textarea rows={2} className={`${inp} flex-1`} value={t} onChange={(e) => set({ invoiceTermsAr: terms.map((x, j) => (j === i ? e.target.value : x)) })} />
                <button type="button" aria-label="حذف" onClick={() => set({ invoiceTermsAr: terms.filter((_, j) => j !== i) })} className="p-1.5 text-rose-500 cursor-pointer"><X size={14} /></button>
              </div>
            ))}
            <div className="flex gap-2 pt-2">
              <input className={inp} placeholder="اكتب شرط جديد…" value={newTerm} onChange={(e) => setNewTerm(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && newTerm.trim()) { set({ invoiceTermsAr: [...terms, newTerm.trim()] }); setNewTerm(""); } }} />
              <button type="button" disabled={!newTerm.trim()} onClick={() => { set({ invoiceTermsAr: [...terms, newTerm.trim()] }); setNewTerm(""); }} className="px-3 rounded-xl bg-teal-600 disabled:bg-slate-300 text-white text-xs font-black cursor-pointer flex items-center gap-1"><Plus size={13} />إضافة</button>
            </div>
            <div className="pt-3">
              <div className={lbl}>شروط جاهزة لنشاطك (اضغط لإضافتها):</div>
              <div className="flex flex-wrap gap-1.5">
                {suggestions.map((g) => (
                  <button key={g.ar} type="button" onClick={() => set({ invoiceTermsAr: [...terms, ...g.terms.filter((x) => !terms.includes(x))] })} className="px-2.5 py-1.5 rounded-full border border-teal-200 bg-teal-50 text-teal-700 text-[11px] font-black cursor-pointer">+ {g.ar}</button>
                ))}
                {terms.length > 0 && <button type="button" onClick={() => { if (window.confirm("مسح كل الشروط؟")) set({ invoiceTermsAr: [] }); }} className="px-2.5 py-1.5 rounded-full border border-rose-200 text-rose-600 text-[11px] font-black cursor-pointer">مسح الكل</button>}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:sticky lg:top-4">
          <div className="text-xs font-black text-slate-500 mb-1.5">المعاينة (فاتورة تجريبية)</div>
          <div className="bg-slate-200 rounded-2xl p-2 overflow-hidden">
            <div className="bg-white shadow-lg mx-auto" style={{ aspectRatio: "210 / 297", width: "100%", maxWidth: 620, overflow: "hidden", position: "relative" }}>
              <iframe title="معاينة الفاتورة" data-invoice-preview-frame srcDoc={html} style={{ border: 0, width: "210mm", height: "297mm", transformOrigin: "top right", position: "absolute", top: 0, right: 0 }}
                ref={(f) => { if (!f || !f.parentElement) return; const k = f.parentElement.clientWidth / (210 * 3.7795); f.style.transform = `scale(${k})`; }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
