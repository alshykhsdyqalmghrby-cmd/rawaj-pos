import React, { useState } from "react";
import { 
  ShieldCheck, 
  Zap, 
  Loader2, 
  AlertCircle, 
  CheckCircle2, 
  Sparkles,
  ExternalLink
} from "lucide-react";
import { 
  HmsIapService, 
  HUAWEI_PRODUCT_ID, 
  HUAWEI_IAP_RSA_PUBLIC_KEY, 
  HmsPurchaseResult 
} from "../utils/huaweiIap";

interface HuaweiPurchaseButtonProps {
  currentLang?: "ar" | "en";
  accountPhone?: string;
  onSuccess: (purchaseData: HmsPurchaseResult) => void;
  onError?: (errorMessage: string) => void;
  className?: string;
}

export const HuaweiPurchaseButton: React.FC<HuaweiPurchaseButtonProps> = ({
  currentLang = "ar",
  accountPhone,
  onSuccess,
  onError,
  className = "",
}) => {
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<HmsPurchaseResult | null>(null);

  const isAr = currentLang === "ar";

  /**
   * دالة الشراء الرسمية المتوافقة مع متطلبات هواوي:
   * 1. التحقق من جاهزية البيئة isEnvReady
   * 2. إنشاء طلب الشراء PurchaseIntentReq لمنتج "borq_kashir" (IN_APP_NONCONSUMABLE)
   * 3. استدعاء نافذة الشراء الرسمية createPurchaseIntent
   * 4. عدم إظهار التفعيل إلا بعد التأكد التام من returnCode === 0
   */
  const makePurchase = async () => {
    setLoading(true);
    setErrorMessage(null);
    setSuccessData(null);
    setStatusMessage(isAr ? "🔄 جاري الاتصال بخدمات هواوي IAP..." : "🔄 Connecting to Huawei IAP...");

    try {
      // 1. التحقق من جاهزية البيئة
      setStatusMessage(isAr ? "🔍 التحقق من بيئة متجر هواوي (isEnvReady)..." : "🔍 Verifying Huawei environment...");
      const envCheck = await HmsIapService.isEnvReady();

      if (envCheck.returnCode !== 0) {
        throw new Error(
          envCheck.errMsg || 
          (isAr 
            ? `خدمات هواوي غير مهيأة (رمز الخطأ: ${envCheck.returnCode}). يرجى التأكد من تسجيل الدخول بحساب هواوي.` 
            : `Huawei IAP not ready (Code: ${envCheck.returnCode}). Please ensure Huawei ID is logged in.`)
        );
      }

      // 2 & 3. إنشاء طلب الشراء وفتح نافذة الدفع الرسمية لمنتج borq_kashir
      setStatusMessage(isAr ? "💳 جاري فتح نافذة الدفع الرسمية لهواوي..." : "💳 Launching official Huawei Payment window...");
      
      const purchaseResult = await HmsIapService.buyNonConsumableProduct(
        HUAWEI_PRODUCT_ID, 
        accountPhone || "anonymous_store"
      );

      // 4. التحقق الصارم من استلام استجابة نجاح عملية الدفع (returnCode == 0)
      if (purchaseResult.returnCode === 0 && purchaseResult.inAppPurchaseData) {
        setStatusMessage(null);
        setSuccessData(purchaseResult);
        
        // إبلاغ المكون الرئيسي بنجاح الشراء الموثق
        onSuccess(purchaseResult);
      } else {
        // إذا كان رمز الاستجابة ليس 0 (مثل إلغاء المستخدم أو فشل البطاقة)
        const failureReason = purchaseResult.errMsg || (isAr ? "تم إلغاء عملية الشراء أو تعذر إكمال الدفع من قبل المستخدم." : "Payment was cancelled or failed.");
        setErrorMessage(failureReason);
        if (onError) onError(failureReason);
      }
    } catch (err: any) {
      console.warn("[Huawei IAP Notice]", err);
      const errText = err.message || (isAr ? "تعذر إكمال عملية الشراء عبر متجر هواوي على هذا الجهاز." : "Unable to complete purchase via Huawei AppGallery on this device.");
      setErrorMessage(errText);
      if (onError) onError(errText);
    } finally {
      setLoading(false);
      setStatusMessage(null);
    }
  };

  return (
    <div className="w-full space-y-2">
      {/* الزر الرئيسي: اشترك الآن بـ 15$ */}
      <button
        type="button"
        id="btn-huawei-purchase-15usd"
        disabled={loading}
        onClick={makePurchase}
        className={`w-full py-4 px-5 font-black rounded-2xl text-sm transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer bg-gradient-to-r from-[#0da19c] via-teal-600 to-emerald-700 text-white hover:brightness-105 active:scale-98 disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
      >
        {loading ? (
          <>
            <Loader2 size={18} className="animate-spin text-white shrink-0" />
            <span>{statusMessage || (isAr ? "جاري معالجة الشراء عبر هواوي..." : "Processing Huawei IAP...")}</span>
          </>
        ) : (
          <>
            <Zap size={18} className="fill-current text-amber-300 shrink-0" />
            <span>{isAr ? "اشترك الآن بـ 15$ (شراء ترخيص مدى الحياة)" : "Subscribe Now for $15 (Lifetime License)"}</span>
          </>
        )}
      </button>

      {/* رسالة الخطأ الآمنة عند إلغاء العملية أو فشلها */}
      {errorMessage && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2 animate-in fade-in">
          <AlertCircle size={16} className="text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <strong className="block font-black text-red-800">
              {isAr ? "تنبيه الدفع من هواوي:" : "Huawei IAP Notice:"}
            </strong>
            <p className="text-[11px] mt-0.5 leading-relaxed">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* رسالة النجاح التام عند returnCode === 0 فقط */}
      {successData && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-start gap-2.5 animate-in fade-in shadow-sm">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1 space-y-1">
            <div className="flex items-center justify-between">
              <strong className="font-black text-emerald-900">
                {isAr ? "🎉 تم استلام تأكيد الدفع بنجاح (Code: 0)" : "🎉 Payment Confirmed Successfully (Code: 0)"}
              </strong>
              <span className="text-[10px] bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-full font-bold">
                {isAr ? "موثق" : "Verified"}
              </span>
            </div>
            <p className="text-[11px] text-emerald-700 leading-normal">
              {isAr 
                ? `تم ترخيص متجرك مدى الحياة لمنتج (${HUAWEI_PRODUCT_ID}) برقم المعاملة: ${successData.inAppPurchaseData.orderID || successData.inAppPurchaseData.transactionId}`
                : `Your lifetime license for (${HUAWEI_PRODUCT_ID}) is now active with Order ID: ${successData.inAppPurchaseData.orderID || successData.inAppPurchaseData.transactionId}`}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
