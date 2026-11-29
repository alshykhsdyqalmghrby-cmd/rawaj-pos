/**
 * SubscriptionPlansView.tsx - License / activation screen.
 *
 * Rawaj POS stores are activated with a code generated from the admin panel
 * (see AdminPanelModal.tsx + utils/licenseManager.ts, the real, server-
 * verified activation mechanism) - not an in-app store purchase. This screen
 * reflects that directly: one clear status card, one activation-code field,
 * and a way to reach support for a code. During and after the free trial it
 * doubles as a friendly, professional nudge toward activating, instead of a
 * bare paywall.
 */
import React, { useMemo, useState } from "react";
import { ShieldCheck, Sparkles, Loader2, CheckCircle, AlertCircle, KeyRound, MessageCircle, Infinity as InfinityIcon, Zap, Users, CloudUpload } from "lucide-react";
import { licenseManager } from "../utils/licenseManager";

interface SubscriptionPlansViewProps {
  currentLang: string;
  currency: string;
  isSubscribed: boolean;
  subscriptionExpiresAt?: string;
  onActivateSubscription: (planId: string, isYearly: boolean) => void;
  isTrialExpired?: boolean;
  onRedeemSuccess?: () => void;
}

const SUPPORT_CHANNELS = [
  { flag: "🇸🇦", label: "واتساب السعودية", labelEn: "Saudi WhatsApp", phone: "966535510523", display: "+966 53 551 0523" },
  { flag: "🇪🇬", label: "واتساب مصر", labelEn: "Egypt WhatsApp", phone: "201026867554", display: "+20 102 686 7554" }
];

export const SubscriptionPlansView: React.FC<SubscriptionPlansViewProps> = ({
  currentLang,
  isSubscribed,
  subscriptionExpiresAt,
  onActivateSubscription,
  isTrialExpired,
  onRedeemSuccess,
}) => {
  const ar = currentLang === "ar";
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const detectedPhone = useMemo(() => {
    try {
      const savedAccStr = localStorage.getItem("accounts") || "{}";
      const currentAccounts = JSON.parse(savedAccStr);
      const activeTenant = localStorage.getItem("nx_active_tenant") || localStorage.getItem("currentTenant") || "";
      const key = Object.keys(currentAccounts).find(
        (k) => currentAccounts[k]?.tenantId === activeTenant || k === activeTenant
      ) || activeTenant || "";
      return currentAccounts[key]?.phone || key || "";
    } catch {
      return "";
    }
  }, []);
  const [phone, setPhone] = useState(detectedPhone);

  const daysLeft = useMemo(() => {
    if (!subscriptionExpiresAt || subscriptionExpiresAt === "lifetime") return null;
    const ms = new Date(subscriptionExpiresAt).getTime() - Date.now();
    return Math.max(0, Math.ceil(ms / 86400000));
  }, [subscriptionExpiresAt]);

  const waText = encodeURIComponent(ar ? "مرحباً، أرغب في تفعيل اشتراك رواج لمتجري" : "Hello, I'd like to activate my Rawaj subscription");

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    const typedPhone = phone.trim();
    if (!typedPhone) {
      setMsg({ ok: false, text: ar ? "يرجى إدخال رقم هاتف المتجر." : "Please enter the store's phone number." });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const savedAccStr = localStorage.getItem("accounts") || "{}";
      const currentAccounts = JSON.parse(savedAccStr);
      const activeTenant = localStorage.getItem("nx_active_tenant") || localStorage.getItem("currentTenant") || "";
      const accountPhone = typedPhone || Object.keys(currentAccounts).find(
        (key) => currentAccounts[key]?.tenantId === activeTenant || key === activeTenant
      ) || activeTenant || "main";
      const storeName = currentAccounts[accountPhone]?.storeName || (ar ? `متجر ${accountPhone}` : `Store ${accountPhone}`);

      const res = await licenseManager.redeem(clean, accountPhone, storeName);
      if (!res.success) {
        setBusy(false);
        setMsg({ ok: false, text: res.message });
        return;
      }

      const now = Date.now();
      const newTier = res.isLifetime ? "lifetime" : (res.tier || "yearly");
      const durationMs = res.isLifetime ? 100 * 365 * 24 * 60 * 60 * 1000 : Math.max((res.expiresAt ? Date.parse(res.expiresAt) : now) - now, 0);
      const updatedAccount = {
        ...(currentAccounts[accountPhone] || {}),
        phone: accountPhone,
        tenantId: activeTenant || accountPhone,
        tier: newTier,
        subscriptionEnd: now + durationMs,
        isUpgraded: true,
        isSubscribed: true,
        subscriptionStatus: "active",
        subscriptionExpiresAt: res.isLifetime ? "lifetime" : (res.expiresAt || new Date(now + durationMs).toISOString()),
        paymentMethod: "master_store_license",
        licenseCode: clean,
        upgradedAt: now,
        suspended: false
      };
      currentAccounts[accountPhone] = updatedAccount;
      if (activeTenant && activeTenant !== accountPhone) currentAccounts[activeTenant] = updatedAccount;
      localStorage.setItem("accounts", JSON.stringify(currentAccounts));

      try {
        await fetch("/api/auth/update-accounts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accounts: currentAccounts })
        });
      } catch { /* best-effort sync */ }
      if (res.isLifetime) {
        try {
          await fetch("/api/admin/stores/unlock-lifetime", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phone: accountPhone })
          });
        } catch { /* best-effort sync */ }
      }

      setBusy(false);
      setMsg({ ok: true, text: res.message });
      setCode("");
      onActivateSubscription(newTier, true);
      if (onRedeemSuccess) setTimeout(onRedeemSuccess, 1000);
    } catch (err: any) {
      setBusy(false);
      setMsg({ ok: false, text: err?.message || (ar ? "حدث خطأ أثناء تفعيل كود الترخيص." : "Something went wrong activating this code.") });
    }
  };

  const FEATURES = ar
    ? ["كاشير ومبيعات وفواتير ضريبية ممتثلة", "إدارة الموظفين والشفتات والحضور", "نسخ احتياطي سحابي تلقائي لبياناتك"]
    : ["Smart POS, sales & compliant tax invoices", "Staff, shifts & attendance management", "Automatic cloud backup for your data"];

  return (
    <div className={`p-5 sm:p-8 min-h-full overflow-y-auto ${ar ? "text-right" : "text-left"}`} dir={ar ? "rtl" : "ltr"}>
      <div className="max-w-lg mx-auto space-y-5">
        <div className="text-center space-y-1.5">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-teal-600 text-white flex items-center justify-center shadow-md"><ShieldCheck size={22} /></div>
          <h2 className="text-xl font-black text-slate-800">{ar ? "ترخيص وتفعيل رواج" : "Rawaj License"}</h2>
          <p className="text-xs text-slate-500 font-bold">{ar ? "يُفعَّل المتجر بكود تفعيل واحد تحصل عليه منا، ويبقى سارياً حسب مدته." : "Your store is activated with a single code from us, valid for its term."}</p>
        </div>

        {isSubscribed ? (
          <div className="rounded-3xl p-5 bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-lg flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center shrink-0"><InfinityIcon size={20} /></div>
            <div>
              <div className="font-black text-sm">{ar ? "متجرك مُفعّل ✓" : "Your store is activated ✓"}</div>
              <div className="text-[11px] text-white/85 font-bold mt-0.5">
                {subscriptionExpiresAt === "lifetime" || !subscriptionExpiresAt
                  ? (ar ? "ترخيص دائم — بدون أي انتهاء." : "Lifetime license — never expires.")
                  : (ar ? `ساري حتى ${new Date(subscriptionExpiresAt).toLocaleDateString("ar-SA")}` : `Valid until ${new Date(subscriptionExpiresAt).toLocaleDateString()}`)}
              </div>
            </div>
          </div>
        ) : isTrialExpired ? (
          <div className="rounded-3xl p-5 bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center shrink-0"><Sparkles size={20} /></div>
              <div>
                <div className="font-black text-sm">{ar ? "انتهت فترتك التجريبية المجانية" : "Your free trial has ended"}</div>
                <div className="text-[11px] text-white/90 font-bold mt-0.5">{ar ? "بياناتك محفوظة بالكامل وجاهزة — فعّل متجرك وتابع العمل من حيث توقفت." : "Your data is safe and waiting — activate to pick up right where you left off."}</div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl p-5 bg-gradient-to-br from-teal-600 to-teal-800 text-white shadow-lg">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center shrink-0"><Zap size={20} /></div>
              <div>
                <div className="font-black text-sm">{daysLeft !== null ? (ar ? `متبقٍ ${daysLeft} يوم من تجربتك المجانية` : `${daysLeft} days left in your free trial`) : (ar ? "أنت في فترة تجربة مجانية" : "You're on a free trial")}</div>
                <div className="text-[11px] text-white/85 font-bold mt-0.5">{ar ? "استمتع بكل الميزات، وفعّل في أي وقت بكود تفعيل." : "Enjoy full access, and activate anytime with a code."}</div>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {FEATURES.map((f, i) => {
            const Icon = [Zap, Users, CloudUpload][i];
            return (
              <div key={i} className="bg-white border border-slate-200 rounded-2xl p-3 flex items-start gap-2">
                <Icon size={15} className="text-teal-600 shrink-0 mt-0.5" />
                <span className="text-[11px] font-bold text-slate-600 leading-snug">{f}</span>
              </div>
            );
          })}
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <KeyRound size={16} className="text-teal-600" />
            <h3 className="font-black text-sm text-slate-800">{ar ? "لديك كود تفعيل؟" : "Have an activation code?"}</h3>
          </div>
          <p className="text-[11px] font-bold text-slate-500 leading-relaxed">
            {ar
              ? "كود التفعيل يصلك من المدير (صاحب الترخيص الرئيسي)، أو يمكنك التواصل معنا مباشرة عبر واتساب أدناه للحصول عليه فوراً."
              : "Your activation code comes from the admin (main license holder), or you can reach us directly on WhatsApp below to get one right away."}
          </p>
          <form onSubmit={handleRedeem} className="space-y-2">
            <input
              type="tel"
              value={phone}
              onChange={(e) => { setPhone(e.target.value); setMsg(null); }}
              placeholder={ar ? "رقم هاتف المتجر" : "Store phone number"}
              dir="ltr"
              className="w-full bg-slate-50 border border-slate-200 px-3.5 py-2.5 rounded-xl text-xs font-mono font-black tracking-wide focus:outline-none focus:border-teal-500"
            />
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={code}
                onChange={(e) => { setCode(e.target.value.toUpperCase()); setMsg(null); }}
                placeholder={ar ? "أدخل الكود هنا…" : "Enter your code…"}
                className="flex-1 bg-slate-50 border border-slate-200 px-3.5 py-2.5 rounded-xl text-xs font-mono font-black tracking-wider uppercase focus:outline-none focus:border-teal-500"
              />
              <button type="submit" disabled={busy || !code.trim() || !phone.trim()} className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-black text-xs rounded-xl shadow cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5 shrink-0">
                {busy ? <><Loader2 size={14} className="animate-spin" />{ar ? "جاري التفعيل…" : "Activating…"}</> : <>{ar ? "تفعيل" : "Activate"}</>}
              </button>
            </div>
          </form>
          {msg && (
            <div className={`p-2.5 rounded-xl text-xs font-bold flex items-center gap-2 ${msg.ok ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-rose-50 text-rose-800 border border-rose-200"}`}>
              {msg.ok ? <CheckCircle size={14} className="shrink-0" /> : <AlertCircle size={14} className="shrink-0" />}
              <span>{msg.text}</span>
            </div>
          )}
        </div>

        {!isSubscribed && (
          <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-2.5">
            <p className="text-xs font-black text-slate-700">{ar ? "ليس لديك كود؟ تواصل معنا وسنرسله لك فوراً:" : "Don't have a code? Reach out and we'll send one right away:"}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SUPPORT_CHANNELS.map((c) => (
                <a key={c.phone} href={`https://wa.me/${c.phone}?text=${waText}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-2.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl cursor-pointer transition-colors">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{c.flag}</span>
                    <div>
                      <div className="text-[10px] font-black text-slate-700">{ar ? c.label : c.labelEn}</div>
                      <div className="text-[10px] font-mono font-black text-emerald-700" dir="ltr">{c.display}</div>
                    </div>
                  </div>
                  <MessageCircle size={14} className="text-emerald-600 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
