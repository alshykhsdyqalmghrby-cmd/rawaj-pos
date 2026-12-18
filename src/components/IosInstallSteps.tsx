import { useState, type ReactNode } from "react";
import { Share, PlusSquare, Copy, Check, Compass, MoreHorizontal } from "lucide-react";

/** Which browser an iPhone visitor is in. Only Safari, Chrome, Edge and Firefox (iOS 16.4+) can
 *  add a site to the Home Screen; the browsers built into WhatsApp, Instagram, Snapchat, Telegram,
 *  TikTok and the like cannot at all, which is why "it won't install on iPhone" happens. */
export type IosBrowser = "safari" | "chrome" | "edge" | "firefox" | "inapp";

export function iosBrowser(): IosBrowser {
  const ua = navigator.userAgent || "";
  if (/FBAN|FBAV|FB_IAB|Instagram|Snapchat|TikTok|musical_ly|BytedanceWebview|Line\/|Twitter|WhatsApp|Telegram|GSA\//i.test(ua)) return "inapp";
  if (/CriOS/i.test(ua)) return "chrome";
  if (/EdgiOS/i.test(ua)) return "edge";
  if (/FxiOS/i.test(ua)) return "firefox";
  // Real Safari says "Version/x Safari/y"; an app's built-in browser leaves "Safari/" out
  if (/Version\/[\d.]+.*Safari\//i.test(ua)) return "safari";
  return "inapp";
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 bg-slate-50 rounded-2xl p-3">
      <span className="w-6 h-6 rounded-full bg-slate-800 text-white text-xs font-black flex items-center justify-center shrink-0">{n}</span>
      <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 flex-wrap text-start leading-relaxed">{children}</span>
    </div>
  );
}

export function IosInstallSteps({ ar }: { ar: boolean }) {
  const b = iosBrowser();
  const [copied, setCopied] = useState(false);
  const url = window.location.origin + "/";
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); }
    catch {
      const t = document.createElement("textarea"); t.value = url; document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); } catch { /* ignore */ }
      t.remove();
    }
    setCopied(true); setTimeout(() => setCopied(false), 2500);
  };
  const addStep = (n: number) => (
    <Step n={n}>{ar ? "انزل في القائمة واختر «إضافة إلى الشاشة الرئيسية»" : 'Scroll down and choose "Add to Home Screen"'} <PlusSquare size={14} /></Step>
  );
  const lastStep = (n: number) => (
    <Step n={n}>{ar ? "خلي «فتح كتطبيق ويب» مفعّل لو ظهر، واضغط «إضافة»" : 'Keep "Open as Web App" on if shown, then tap "Add"'}</Step>
  );

  if (b === "inapp") {
    return (
      <div className="space-y-3 text-start">
        <div className="text-xs font-black text-amber-800 bg-amber-50 border border-amber-200 rounded-2xl p-3 leading-relaxed">
          {ar
            ? "إنت فاتح الرابط من داخل تطبيق (واتساب أو غيره)، وده ما يقدرش يثبّت المواقع. لازم تفتحه في Safari."
            : "You opened this link inside another app (WhatsApp etc.), which can't install websites. Open it in Safari."}
        </div>
        <Step n={1}>
          {ar ? "اضغط زر القائمة" : "Tap the menu"} <MoreHorizontal size={14} />
          {ar ? "أو زر المشاركة" : "or Share"} <Share size={14} />
          {ar ? "واختر «فتح في Safari»" : 'and choose "Open in Safari"'} <Compass size={14} />
        </Step>
        <Step n={2}>
          {ar ? "أو انسخ الرابط والصقه في Safari:" : "Or copy the link and paste it in Safari:"}
          <button type="button" onClick={copy} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 text-white text-[11px] font-black cursor-pointer">
            {copied ? <Check size={12} /> : <Copy size={12} />}{copied ? (ar ? "اتنسخ" : "Copied") : (ar ? "نسخ الرابط" : "Copy link")}
          </button>
        </Step>
        <Step n={3}>{ar ? "في Safari: زر المشاركة ← «إضافة إلى الشاشة الرئيسية»" : 'In Safari: Share → "Add to Home Screen"'} <PlusSquare size={14} /></Step>
      </div>
    );
  }

  if (b === "safari") {
    return (
      <div className="space-y-3 text-start">
        <Step n={1}>{ar ? "اضغط زر المشاركة تحت في نص الشاشة (أو بجانب العنوان فوق)" : "Tap Share at the bottom (or next to the address bar)"} <Share size={14} /></Step>
        {addStep(2)}
        {lastStep(3)}
      </div>
    );
  }

  // Chrome / Edge / Firefox on iPhone (iOS 16.4 and newer)
  const name = b === "chrome" ? "Chrome" : b === "edge" ? "Edge" : "Firefox";
  return (
    <div className="space-y-3 text-start">
      <Step n={1}>{ar ? `في ${name}: اضغط زر المشاركة بجانب شريط العنوان` : `In ${name}: tap Share next to the address bar`} <Share size={14} /></Step>
      {addStep(2)}
      {lastStep(3)}
      <div className="text-[11px] font-bold text-slate-500 leading-relaxed">
        {ar ? "لو الاختيار مش ظاهر (آيفون قديم)، افتح الرابط في Safari:" : "Not there (older iPhone)? Open the link in Safari:"}{" "}
        <button type="button" onClick={copy} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800 text-white text-[10px] font-black cursor-pointer">
          {copied ? <Check size={11} /> : <Copy size={11} />}{copied ? (ar ? "اتنسخ" : "Copied") : (ar ? "نسخ الرابط" : "Copy link")}
        </button>
      </div>
    </div>
  );
}
