/**
 * SubscriptionReminderModal.tsx - Periodic (every 24h) promotional nudge.
 *
 * Shown once a day to stores that are either still on the free trial or
 * whose paid subscription is about to expire. Unlike the hard "trial
 * expired" lock in App.tsx, this is dismissible - it's a friendly reminder
 * with a limited-time discount, not a wall. Clicking "Subscribe Now" hands
 * off to the full activation flow (SubscriptionPlansView / pricing_plans
 * page), which has the phone + code form and WhatsApp support contacts.
 */
import React from "react";
import { X, Sparkles, Tag, Zap } from "lucide-react";

interface SubscriptionReminderModalProps {
  currentLang: string;
  isSubscribed: boolean;
  trialDaysLeft: number | null;
  daysUntilExpiry: number | null;
  onSubscribeNow: () => void;
  onClose: () => void;
}

export const SubscriptionReminderModal: React.FC<SubscriptionReminderModalProps> = ({
  currentLang,
  isSubscribed,
  trialDaysLeft,
  daysUntilExpiry,
  onSubscribeNow,
  onClose,
}) => {
  const ar = currentLang === "ar";

  const statusLine = isSubscribed
    ? (ar
        ? `اشتراكك الحالي سينتهي خلال ${daysUntilExpiry ?? 0} يوم`
        : `Your current subscription ends in ${daysUntilExpiry ?? 0} day(s)`)
    : (trialDaysLeft !== null && trialDaysLeft > 0
        ? (ar ? `متبقٍ ${trialDaysLeft} يوم من تجربتك المجانية` : `${trialDaysLeft} day(s) left in your free trial`)
        : (ar ? "أنت في فترة تجربة مجانية" : "You're on a free trial"));

  return (
    <div
      className="fixed inset-0 z-[99980] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      dir={ar ? "rtl" : "ltr"}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-md w-full shadow-2xl relative overflow-hidden animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label={ar ? "إغلاق" : "Close"}
          className="absolute top-3 end-3 z-10 w-8 h-8 rounded-full bg-black/10 hover:bg-black/20 text-slate-700 flex items-center justify-center cursor-pointer"
        >
          <X size={15} />
        </button>

        {/* Header - also clickable: tapping the trial/package status opens the activation form, same as the button below */}
        <button
          onClick={onSubscribeNow}
          className="w-full bg-gradient-to-br from-teal-600 to-teal-800 text-white p-5 pb-6 space-y-2 text-center cursor-pointer hover:brightness-110 transition-all"
        >
          <div className="w-12 h-12 mx-auto rounded-2xl bg-white/15 flex items-center justify-center">
            <Zap size={22} />
          </div>
          <div className="font-black text-sm">{statusLine}</div>
          <p className="text-[11px] text-white/85 font-bold">
            {ar
              ? "فعّل اشتراكك الآن واستمر في العمل بدون انقطاع."
              : "Activate now and keep working without interruption."}
          </p>
        </button>

        {/* Discount offer - clickable too, for the same reason */}
        <div className="p-5 pt-4 space-y-4">
          <button
            onClick={onSubscribeNow}
            className="w-full rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50 hover:bg-amber-100 p-4 text-center space-y-1.5 relative cursor-pointer transition-colors"
          >
            <div className="absolute -top-3 start-1/2 -translate-x-1/2 bg-amber-500 text-white text-[10px] font-black px-3 py-1 rounded-full shadow flex items-center gap-1">
              <Tag size={11} />
              {ar ? "خصم 35% لفترة محدودة" : "35% OFF — limited time"}
            </div>
            <div className="pt-2 text-[11px] font-black text-amber-800">
              {ar ? "الاشتراك السنوي" : "Annual subscription"}
            </div>
            <div className="flex items-center justify-center gap-2">
              <span className="text-sm font-bold text-slate-400 line-through" dir="ltr">$200</span>
              <span className="text-2xl font-black text-amber-700" dir="ltr">$130</span>
              <span className="text-[10px] font-bold text-slate-500">/{ar ? "سنة" : "yr"}</span>
            </div>
            <div className="text-[10px] font-bold text-amber-700 flex items-center justify-center gap-1">
              <Sparkles size={11} />
              {ar ? "وفّر 70 دولار عند الاشتراك الآن" : "Save $70 by subscribing today"}
            </div>
          </button>

          <button
            onClick={onSubscribeNow}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-black text-sm shadow-lg shadow-teal-600/30 cursor-pointer transition-all"
          >
            {ar ? "اشترك الآن" : "Subscribe Now"}
          </button>

          <button
            onClick={onClose}
            className="w-full text-center text-[11px] font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            {ar ? "تذكيري لاحقاً" : "Remind me later"}
          </button>
        </div>
      </div>
    </div>
  );
};
