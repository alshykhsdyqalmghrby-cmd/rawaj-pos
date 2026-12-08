import React, { useEffect, useState } from "react";
import { Download, X, Monitor, Smartphone, Apple, Share, PlusSquare, CheckCircle2 } from "lucide-react";
import { robustFetch } from "../utils/api";
import { canPromptInstall, onInstallChange, promptInstall } from "../utils/installPrompt";

type Links = { windows: string; android: string; ios: string };

const isElectron = () => /electron/i.test(navigator.userAgent || "");
const isStandalone = () => { try { return window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true; } catch { return false; } };
const platform = (): "ios" | "android" | "desktop" => {
  const ua = navigator.userAgent || "";
  if (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && (navigator as any).maxTouchPoints > 1)) return "ios";
  if (/android/i.test(ua)) return "android";
  return "desktop";
};

/** "تحميل التطبيق": Windows installer / Android APK links when the owner has set them, plus installing the web app on any device. */
export const AppDownloadButton: React.FC<{ lang: string }> = ({ lang }) => {
  const ar = lang !== "en";
  const [open, setOpen] = useState(false);
  const [links, setLinks] = useState<Links>({ windows: "", android: "", ios: "" });
  const [canInstall, setCanInstall] = useState(canPromptInstall());
  const [done, setDone] = useState(false);
  const [showIos, setShowIos] = useState(false);

  useEffect(() => onInstallChange(() => setCanInstall(canPromptInstall())), []);
  useEffect(() => {
    if (!open) return;
    robustFetch("/api/app-links").then((r) => r.json()).then((d) => setLinks({ windows: d.windows || "", android: d.android || "", ios: d.ios || "" })).catch(() => {});
  }, [open]);

  if (isElectron() || (window as any).Capacitor) return null; // already inside the installed app
  const here = platform();
  const install = async () => {
    if (here === "ios" || !canPromptInstall()) { setShowIos(here === "ios"); if (here !== "ios") alert(ar ? "من قائمة المتصفح (⋮) اختار «تثبيت رواج» أو «إضافة للشاشة الرئيسية». لو مش ظاهرة، افتح الموقع من Chrome أو Edge." : "Use the browser menu (⋮) → Install app / Add to Home screen (Chrome or Edge)."); return; }
    if (await promptInstall()) setDone(true);
  };

  const Card: React.FC<{ icon: React.ReactNode; title: string; sub: string; children: React.ReactNode; mine?: boolean }> = ({ icon, title, sub, children, mine }) => (
    <div className={`rounded-2xl border p-3 ${mine ? "border-teal-300 bg-teal-50/60" : "border-slate-200 bg-white"}`}>
      <div className="flex items-center gap-2 mb-2">
        <div className="w-9 h-9 rounded-xl bg-slate-800 text-white flex items-center justify-center shrink-0">{icon}</div>
        <div className="min-w-0">
          <div className="text-xs font-black text-slate-800">{title}{mine && <span className="ms-1.5 text-[10px] text-teal-700">({ar ? "جهازك" : "this device"})</span>}</div>
          <div className="text-[10px] font-bold text-slate-400">{sub}</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
  const btn = "px-3 py-2 rounded-xl text-[11px] font-black cursor-pointer flex items-center gap-1";

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} data-app-download
        className="w-full py-2 rounded-xl border-2 border-dashed border-teal-300 text-teal-700 bg-teal-50/50 hover:bg-teal-50 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer">
        <Download size={14} />{ar ? "تحميل التطبيق — ويندوز / أندرويد / آيفون" : "Download the app — Windows / Android / iPhone"}
      </button>
      {open && (
        <div className="fixed inset-0 z-[10000] bg-black/60 flex items-end sm:items-center justify-center p-4" dir={ar ? "rtl" : "ltr"} onClick={() => setOpen(false)}>
          <div className="bg-slate-50 rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-800 flex items-center gap-2"><Download size={18} className="text-teal-600" />{ar ? "تحميل تطبيق رواج" : "Get the Rawaj app"}</h3>
              <button type="button" onClick={() => setOpen(false)} aria-label={ar ? "إغلاق" : "Close"} className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"><X size={18} /></button>
            </div>
            {done || isStandalone() ? (
              <div className="text-xs font-black text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center gap-2"><CheckCircle2 size={16} />{ar ? "التطبيق متثبّت على الجهاز ده. افتحه من سطح المكتب أو الشاشة الرئيسية." : "Installed on this device."}</div>
            ) : null}

            <Card icon={<Monitor size={17} />} title={ar ? "ويندوز" : "Windows"} sub={ar ? "نسخة الكمبيوتر — بتشتغل مع الطابعة والميزان وبدون إنترنت" : "Desktop: printer, scale, offline"} mine={here === "desktop"}>
              {links.windows && <a href={links.windows} target="_blank" rel="noopener noreferrer" className={`${btn} bg-slate-800 text-white`}><Download size={12} />{ar ? "تحميل البرنامج (.exe)" : "Download installer (.exe)"}</a>}
              {here === "desktop" && <button type="button" onClick={install} className={`${btn} bg-teal-600 text-white`}><PlusSquare size={12} />{ar ? "تثبيت من المتصفح" : "Install from browser"}</button>}
              {!links.windows && here !== "desktop" && <span className="text-[10px] font-bold text-slate-400">{ar ? "افتح الموقع ده من الكمبيوتر علشان تثبّته" : "Open this site on a computer"}</span>}
            </Card>

            <Card icon={<Smartphone size={17} />} title={ar ? "أندرويد" : "Android"} sub={ar ? "جوال أو تابلت" : "Phone or tablet"} mine={here === "android"}>
              {links.android && <a href={links.android} target="_blank" rel="noopener noreferrer" className={`${btn} bg-slate-800 text-white`}><Download size={12} />{ar ? "تحميل APK" : "Download APK"}</a>}
              {here === "android" && <button type="button" onClick={install} className={`${btn} bg-teal-600 text-white`}><PlusSquare size={12} />{ar ? "تثبيت على الجوال" : "Install"}</button>}
              {!links.android && here !== "android" && <span className="text-[10px] font-bold text-slate-400">{ar ? "افتح الموقع ده من الجوال واضغط «تثبيت»" : "Open this site on the phone"}</span>}
            </Card>

            <Card icon={<Apple size={17} />} title={ar ? "آيفون / آيباد" : "iPhone / iPad"} sub={ar ? "من Safari: مشاركة ← إضافة إلى الشاشة الرئيسية" : "Safari: Share → Add to Home Screen"} mine={here === "ios"}>
              {links.ios && <a href={links.ios} target="_blank" rel="noopener noreferrer" className={`${btn} bg-slate-800 text-white`}><Download size={12} />{ar ? "App Store / TestFlight" : "App Store / TestFlight"}</a>}
              {here === "ios" && <button type="button" onClick={() => setShowIos(true)} className={`${btn} bg-teal-600 text-white`}><Share size={12} />{ar ? "طريقة التثبيت" : "How to install"}</button>}
            </Card>

            {showIos && (
              <div className="text-[11px] font-bold text-slate-700 bg-white border border-slate-200 rounded-xl p-3 space-y-1.5">
                <div>1. {ar ? "افتح الموقع من Safari" : "Open this site in Safari"}</div>
                <div className="flex items-center gap-1">2. {ar ? "اضغط زرار المشاركة" : "Tap Share"} <Share size={12} /></div>
                <div className="flex items-center gap-1">3. {ar ? "اختار «إضافة إلى الشاشة الرئيسية»" : 'Choose "Add to Home Screen"'} <PlusSquare size={12} /></div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
