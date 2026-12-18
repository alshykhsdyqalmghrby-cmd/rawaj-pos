import { useEffect, useState } from "react";
import { Download, X, Share, PlusSquare } from "lucide-react";
import { canPromptInstall, onInstallChange, promptInstall } from "../utils/installPrompt";

type LangCode = string;

function isIOS(): boolean {
  const ua = navigator.userAgent || "";
  return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && (navigator as any).maxTouchPoints > 1);
}
function isAndroid(): boolean {
  return /android/i.test(navigator.userAgent || "");
}
function isStandaloneDisplay(): boolean {
  try {
    return window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true;
  } catch {
    return false;
  }
}
function isElectronShell(): boolean {
  return /electron/i.test(navigator.userAgent || "");
}
function isCapacitorShell(): boolean {
  return Boolean((window as any).Capacitor);
}

const DISMISS_KEY = "nx_install_banner_dismissed_until";

/**
 * Shows a small "Install the app" banner on an ordinary browser visit (not
 * inside the Electron desktop build or the Capacitor native app, and not once
 * already installed/standalone) so a mobile visitor is nudged to add رواج to
 * their home screen, on both Android and iPhone.
 *
 * Android (Chrome/Edge/Samsung Internet) exposes a real, native
 * "beforeinstallprompt" event we can trigger programmatically. iOS Safari has
 * no such API at all (Apple does not allow a site to trigger "Add to Home
 * Screen" from script) - so on iOS this only ever shows instructions for the
 * manual Share -> "Add to Home Screen" steps.
 */
export function InstallAppBanner({ lang, aboveNav = false }: { lang: LangCode; aboveNav?: boolean }) {
  const ar = lang !== "en";
  // Wait until the first-visit privacy screen is accepted: the bar sat on top of its "Agree" button.
  const [consented, setConsented] = useState(() => { try { return !!localStorage.getItem("barq_privacy_accepted"); } catch { return true; } });
  useEffect(() => {
    if (consented) return;
    const on = () => setConsented(true);
    window.addEventListener("nx-privacy-accepted", on);
    return () => window.removeEventListener("nx-privacy-accepted", on);
  }, [consented]);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [dismissed, setDismissed] = useState(() => {
    try {
      const until = Number(localStorage.getItem(DISMISS_KEY) || "0");
      return until > Date.now();
    } catch {
      return false;
    }
  });
  const [showIosHelp, setShowIosHelp] = useState(false);

  useEffect(() => {
    const sync = () => setDeferredPrompt(canPromptInstall() ? {} : null);
    sync();
    return onInstallChange(sync);
  }, []);

  const snooze = () => {
    setDismissed(true);
    try {
      // Re-offer it again in a week rather than hiding it forever on this device.
      localStorage.setItem(DISMISS_KEY, String(Date.now() + 7 * 24 * 60 * 60 * 1000));
    } catch {
      /* ignore */
    }
  };

  const android = isAndroid();
  const ios = isIOS();

  if (!consented || dismissed || isStandaloneDisplay() || isElectronShell() || isCapacitorShell()) return null;
  if (!android && !ios) return null; // desktop browser visit: no banner

  const handleInstallClick = async () => {
    if (ios || !deferredPrompt) {
      setShowIosHelp(true);
      return;
    }
    const ok = await promptInstall();
    setDeferredPrompt(null);
    if (ok) snooze();
  };

  return (
    <>
      <div
        dir={ar ? "rtl" : "ltr"}
        className={`fixed inset-x-0 z-[45] text-white px-4 py-3 flex items-center gap-3 shadow-[0_-4px_20px_rgba(0,0,0,0.25)] print:hidden ${aboveNav ? "md:!bottom-0" : ""}`}
        // Inside the app it sits just above the phone's bottom tab bar instead of covering it
        // colour set here, not with a bg-* class: the theme forces every button inside those classes to white text
        style={{ background: "var(--color-brand-primary, #c70d0e)", ...(aboveNav
          ? { bottom: "calc(58px + env(safe-area-inset-bottom, 0px))" }
          : { bottom: 0, paddingBottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))" }) }}
      >
        <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
          <Download size={18} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-black leading-tight truncate">
            {ar ? "ثبّت تطبيق رواج على جوالك" : "Install the Rawaj app"}
          </p>
          <p className="text-[10px] font-bold leading-tight truncate" style={{ color: "rgba(255,255,255,0.85)" }}>
            {ar ? "يفتح أسرع ويشتغل من شاشتك الرئيسية مباشرة" : "Opens faster, right from your home screen"}
          </p>
        </div>
        <button
          type="button"
          onClick={handleInstallClick}
          className="px-3 py-2 rounded-xl text-[11px] font-black shrink-0 cursor-pointer"
          style={{ background: "#ffffff", color: "#0f172a" }}
        >
          {ar ? "تثبيت" : "Install"}
        </button>
        <button type="button" onClick={snooze} aria-label={ar ? "إغلاق" : "Close"} className="p-1.5 text-teal-100 hover:text-white cursor-pointer shrink-0">
          <X size={16} />
        </button>
      </div>

      {showIosHelp && (
        <div
          dir={ar ? "rtl" : "ltr"}
          className="fixed inset-0 z-[10000] bg-black/60 flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowIosHelp(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-sm w-full p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mx-auto mb-4">
              <Share size={26} />
            </div>
            <h3 className="text-base font-black text-slate-800 mb-2">
              {ar ? "لتثبيت التطبيق على آيفون" : "To install on iPhone"}
            </h3>
            <p className="text-xs text-slate-500 font-bold leading-relaxed mb-4">
              {ar
                ? "آبل ما بتسمح للمواقع تظهر نافذة التثبيت تلقائياً - الخطوات يدوية وبسيطة:"
                : "Apple doesn't allow websites to trigger the install prompt automatically - just a couple of manual taps:"}
            </p>
            <div className="text-start space-y-3 mb-5">
              <div className="flex items-center gap-3 bg-slate-50 rounded-2xl p-3">
                <span className="w-6 h-6 rounded-full bg-teal-700 text-white text-xs font-black flex items-center justify-center shrink-0">1</span>
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  {ar ? "اضغط على زر المشاركة" : "Tap the Share button"} <Share size={14} className="text-teal-700" />
                </span>
              </div>
              <div className="flex items-center gap-3 bg-slate-50 rounded-2xl p-3">
                <span className="w-6 h-6 rounded-full bg-teal-700 text-white text-xs font-black flex items-center justify-center shrink-0">2</span>
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  {ar ? "اختر \"إضافة إلى الشاشة الرئيسية\"" : 'Choose "Add to Home Screen"'} <PlusSquare size={14} className="text-teal-700" />
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowIosHelp(false);
                snooze();
              }}
              className="w-full py-2.5 bg-teal-700 text-white font-black rounded-xl text-xs cursor-pointer"
            >
              {ar ? "تمام، فهمت" : "Got it"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
