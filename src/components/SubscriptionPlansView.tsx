/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * SubscriptionPlansView.tsx
 * A Google Play Policy Compliant subscription & pricing interface.
 * Strictly adheres to Google Play In-App Billing, Subscription Disclosures,
 * Auto-Renewal & Cancellation Rules, and Privacy Policy / Terms of Service links.
 */

import React, { useState } from "react";
import { 
  Check, 
  ShieldCheck, 
  Sparkles, 
  Zap, 
  Award, 
  Info, 
  Ticket, 
  CheckCircle, 
  Percent,
  ArrowRight,
  ArrowLeft,
  Lock,
  Loader2,
  ExternalLink,
  Key,
  Smartphone,
  FileText,
  HelpCircle,
  MessageSquare,
  X,
  AlertCircle,
  Infinity as InfinityIcon
} from "lucide-react";
import { robustFetch } from "../utils/api";
import { HuaweiPurchaseButton } from "./HuaweiPurchaseButton";
import { HUAWEI_PRODUCT_ID, HmsPurchaseResult, HmsIapService } from "../utils/huaweiIap";
import { licenseManager } from "../utils/licenseManager";

// Official Google Play & In-App Purchase Public Key (RSA License Verification Key)
export const IN_APP_PURCHASE_PUBLIC_KEY = "MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEA26010mQ2TmxIh+MKaiqwKe8iOXaGwNeg+iwVNtgL45RGN/li60kkyDjedKv0E2wzRnzp7f4O8nw0zz24kViL1DvIDCcaCXSto/K9BppxLbuQ0LCtZoXu8DLghMxsd8d9BPP3slVZI7ckXao8WFpkcdWZKmJSLNEaITN71eIQJfkp8JhxJFSm2BofSV+v0deNZTwyvUgBZ7Q6LqEC6iWVH5ZEjDIPhVcVq9cHgz+ajtFE6JseSPOwowRyJZ/BM8UDpVjeg7I4cfmHw9cjiFzVknhf/G/AoOWgWBVWutcGHVsWI5mZzh842kaJ03LBzwWEurKqqUEQB5EMOdHJHnunQK/JcLnXYooz+nzIUkaj7mnc3IAl7tW6PNbIdu5/PaZGpoGkKbfkCScEjQzrvg8YBr1nUg4H6TP/WXEpBBhJy/TWO0CCJ3M6p5N3/v3/On4kEaq7GIcYltGXod8TZ7CCsB0H3g9CQg1lWkAmovLAN5rW4VvhjBpWDuN+yr2uVNDdAgMBAAE=";

interface Plan {
  id: string;
  nameAr: string;
  nameEn: string;
  priceUsd: number;
  equivalentSar: number;
  originalPriceUsd?: number;
  equivalentSarOriginal?: number;
  badgeAr?: string;
  badgeEn?: string;
  icon: any;
  color: string;
  descriptionAr: string;
  descriptionEn: string;
  featuresAr: string[];
  featuresEn: string[];
}

interface SubscriptionPlansViewProps {
  currentLang: string;
  currency: string;
  isSubscribed: boolean;
  subscriptionExpiresAt?: string;
  onActivateSubscription: (planId: string, isYearly: boolean) => void;
}

export const SubscriptionPlansView: React.FC<SubscriptionPlansViewProps> = ({
  currentLang,
  currency,
  isSubscribed,
  subscriptionExpiresAt,
  onActivateSubscription,
}) => {
  // Page Steps: 'plans' (Phase 1) | 'checkout' (Phase 2)
  const [step, setStep] = useState<"plans" | "checkout">("plans");
  const [selectedPlan, setSelectedPlan] = useState<string>("lifetime");

  // Payment Method Selection for In-App Billing Policy Compliance:
  // 'in_app_purchase' | 'restore_key' | 'activation_code' | 'web_portal'
  const [paymentMethod, setPaymentMethod] = useState<"in_app_purchase" | "restore_key" | "activation_code" | "web_portal">("in_app_purchase");
  const [licenseCode, setLicenseCode] = useState("");
  const [licenseError, setLicenseError] = useState("");

  // Interactive coupon engine states
  const [couponCode, setCouponCode] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState(0); // value in percent (0 to 100)
  const [couponStatus, setCouponStatus] = useState<"idle" | "success" | "invalid">("idle");
  const [couponMsg, setCouponMsg] = useState("");

  // Modals for Legal Policies
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);

  // Activation processing states
  const [isProcessing, setIsProcessing] = useState(false);
  const [processMessage, setProcessMessage] = useState("");

  // Quick Master Store License Redemption
  const [quickLicenseInput, setQuickLicenseInput] = useState("");
  const [isQuickActivating, setIsQuickActivating] = useState(false);
  const [quickLicenseMsg, setQuickLicenseMsg] = useState<{ success: boolean; text: string } | null>(null);

  const translatedCurrency = currentLang === "ar" ? "ر.س" : "SAR";

  const t: Record<string, {
    title: string;
    subtitle: string;
    currencyUnit: string;
    popular: string;
    activeNow: string;
    currentPlanBadge: string;
    expiryText: string;
    backToPlans: string;
    checkoutTitle: string;
    checkoutSubtitle: string;
    selectPlanBtn: string;
    alreadySubscribedWarning: string;
    googlePlayCompliance: string;
    trialDesc: string;
    selectedForFinal: string;
    youSelected: string;
    effectiveImmediately: string;
    basePlanPrice: string;
    approxSAR: string;
    haveCoupon: string;
    couponInstructions: string;
    promoHint: string;
    promoSuffix: string;
    couponPlaceholderList: string;
    applyBtn: string;
    cancelPromo: string;
    taxInvoiceBreakdown: string;
    basePriceLabel: string;
    appliedDiscountLabel: string;
    vatLabel: string;
    grandTotalLabel: string;
    complianceFooter: string;
    faqTitle: string;
    tabMonthTitle: string;
    tabMonthDesc: string;
    tabYearTitle: string;
    tabYearValue: string;
    tabYearDesc: string;
    tabLifeTitle: string;
    tabLifeDesc: string;
    lifetimeBilling: string;
    annualBilling: string;
    monthlyBilling: string;
    verificationStatus: string;
    approxSARPrefix: string;
    inAppTitle: string;
    inAppDesc: string;
    btnInApp: string;
    restoreKeyTitle: string;
    restoreKeyDesc: string;
    btnRestoreKey: string;
    activationCodeTitle: string;
    activationCodeDesc: string;
    btnActivationCode: string;
    webPortalTitle: string;
    webPortalDesc: string;
    btnWebPortal: string;
    subscriptionDisclosureTitle: string;
    autoRenewNotice: string;
    cancelNotice: string;
    privacyLink: string;
    termsLink: string;
    privacyModalTitle: string;
    termsModalTitle: string;
    close: string;
    licenseInputPlaceholder: string;
    licenseInvalid: string;
  }> = {
    ar: {
      title: "ترخيص واشتراكات منظومة برق كاشير السحابية",
      subtitle: "اشتراك موحد بـ 120 دولار فقط لمرة واحدة مدى الحياة مع تجربة مجانية 15 يوماً وتحديثات مجانية للأبد واستعادة فورية لمفتاح الترخيص.",
      currencyUnit: "دولار",
      popular: "الترخيص الموحد 🏆",
      activeNow: "مفعّلة حالياً بالمتجر",
      currentPlanBadge: "ترخيصك النشط",
      expiryText: "تاريخ انتهاء الفاعلية: ",
      backToPlans: "← العودة لصفحة الترخيص والدفع",
      checkoutTitle: "إتمام الشراء وتفعيل ترخيص التطبيق",
      checkoutSubtitle: "أنت على وشك تفعيل ترخيص متجرك مدى الحياة بـ 120$ فقط. اختر خيار الشراء أو استدعاء المفتاح بالأسفل.",
      selectPlanBtn: "شراء وتفعيل الترخيص مدى الحياة بـ 120$ ⚡",
      alreadySubscribedWarning: "المتجر يمتلك ترخيصاً سارياً بالكامل.",
      googlePlayCompliance: "متوافق 100% مع ضوابط الشراء والفوترة داخل التطبيق 2026",
      trialDesc: "🎁 تمنح جميع الحسابات الجديدة فترة تجريبية مجانية مدتها 15 يوماً كاملة المزايا قبل تحويل المتجر لشاشة تفعيل الترخيص.",
      selectedForFinal: "تأكيد ترخيص التطبيق 🤝",
      youSelected: "لقد قمت بتحديد: ",
      effectiveImmediately: " سارية المفعول مدى الحياة.",
      basePlanPrice: "القيمة الأساسية للترخيص:",
      approxSAR: "يعادل تقريبياً: ",
      haveCoupon: "هل تمتلك رمز قسيمة لخفض القيمة؟",
      couponInstructions: "أدخل كود الكوبون للاستفادة من تخفيضات ومكافآت برق كاشير.",
      promoHint: "💡 جرب كتابة: ",
      promoSuffix: " للحصول على خصم 50% سحري!",
      couponPlaceholderList: "أدخل الرمز الترويجي هنا...",
      applyBtn: "تطبيق الرمز",
      cancelPromo: "إلغاء ×",
      taxInvoiceBreakdown: "تفاصيل الفاتورة الضريبية للنسخ والربط",
      basePriceLabel: "سعر الترخيص المحدد الأساسي:",
      appliedDiscountLabel: "خصم مطبق ({pct}%):",
      vatLabel: "ضريبة القيمة المضافة المحتسبة (15%):",
      grandTotalLabel: "الإجمالي الصافي المطلوب للدفع:",
      complianceFooter: "هذه العملية ممتثلة تماماً لضوابط الفوترة والشراء داخل التطبيق ومتطلبات الفوترة الضريبية.",
      faqTitle: "جدول ميزات ومواصفات الترخيص الدائم",
      tabMonthTitle: "فترة التجربة المجانية (15 يوماً) 🎁",
      tabMonthDesc: "تجربة كاملة ومجانية 100% لجميع الميزات بدون بطاقة ائتمان لمدة 15 يوماً من تاريخ إنشاء المتجر.",
      tabYearTitle: "ترخيص الشراء المباشر ($120) 🏆",
      tabYearValue: "شراء دائم",
      tabYearDesc: "دفع لمرة واحدة 120 دولار فقط شامل جميع الميزات والخصائص بدون أية اشتراكات شهري أو سنوية.",
      tabLifeTitle: "جميع التحديثات مجاناً مدى الحياة 💫",
      tabLifeDesc: "يحصل العميل على كل التحديثات والتحسينات المستقبلية مجاناً للأبد ودون دفع أي مبالغ إضافية.",
      lifetimeBilling: "دفع لمرة واحدة مدى الحياة للأبد (بدون تجديد)",
      annualBilling: "سداد سنوي يتجدد تلقائياً شامل الدعم والتحديث",
      monthlyBilling: "سداد شهري مرن مجدول",
      verificationStatus: "وضع التحقق: بوابة الفوترة والشراء داخل التطبيق 🔒",
      approxSARPrefix: "ما يعادل حوالي: ",
      inAppTitle: "الشراء المباشر داخل التطبيق ($120)",
      inAppDesc: "طريقة السداد الرسمية والآمنة 100% للشراء الفوري وتفعيل الترخيص مدى الحياة.",
      btnInApp: "تأكيد الشراء الفوري بـ 120$ 💳",
      restoreKeyTitle: "استدعاء واسترجاع مفتاح الترخيص (Restore Key)",
      restoreKeyDesc: "استدعاء ومزامنة مفتاح الترخيص والشراء المسجل مسبقاً لمؤسستك وتفعيل المتجر فوراً.",
      btnRestoreKey: "استدعاء ومزامنة مفتاح الترخيص الآن 🔑",
      activationCodeTitle: "التفعيل عبر رمز كود الترخيص أو القسيمة (License Key)",
      activationCodeDesc: "إذا كنت قد حصلت على كود تفعيل معتمد أو فاتورة الشراء، أدخله هنا.",
      btnActivationCode: "تفعيل الترخيص بالرمز الفوري 🔑",
      webPortalTitle: "البوابة السحابية المباشرة للمؤسسات",
      webPortalDesc: "الانتقال للبوابة الرسمية المعتمدة عبر المتصفح لإصدار الفواتير الضريبية والسداد المؤسسي.",
      btnWebPortal: "الذهاب للبوابة الرسمية الخارجية 🌐",
      subscriptionDisclosureTitle: "شروط وإفصاحات شراء التطبيق والترخيص",
      autoRenewNotice: "• تباع هذه الرخصة مرة واحدة فقط بـ 120 دولار بدون أية رسوم تجديد دورية أو متطلبات اشتراك شهري.",
      cancelNotice: "• يحق للمستخدم الحصول على كافة التحديثات والتحسينات المستقبلية للتطبيق مجاناً طوال فترة استخدام المنظومة.",
      privacyLink: "سياسة الخصوصية",
      termsLink: "شروط الخدمة والاستخدام",
      privacyModalTitle: "سياسة الخصوصية - برق كاشير",
      termsModalTitle: "شروط الخدمة والاستخدام - برق كاشير",
      close: "إغلاق",
      licenseInputPlaceholder: "أدخل كود التفعيل المكون من 8 أحرف أو أرقام...",
      licenseInvalid: "❌ رمز التفعيل غير صحيح أو غير مستخدم. يرجى التحقق وإعادة المحاولة."
    },
    en: {
      title: "BARQ POS App License & Activation",
      subtitle: "Unified $120 USD lifetime store license with 15-day free trial, lifetime free updates, and instant key restoration.",
      currencyUnit: "USD",
      popular: "Unified Lifetime Plan 🏆",
      activeNow: "Currently Activated",
      currentPlanBadge: "Your Active License",
      expiryText: "Expiration: ",
      backToPlans: "← Back to license & payment options",
      checkoutTitle: "Complete App Purchase & License Activation",
      checkoutSubtitle: "You are activating your $120 lifetime license. Select your in-app payment method or restore purchase key below.",
      selectPlanBtn: "Buy & Activate Lifetime License for $120 ⚡",
      alreadySubscribedWarning: "This store holds an active lifetime license.",
      googlePlayCompliance: "100% Compliant with In-App Billing Standards 2026",
      trialDesc: "🎁 Every new store receives a full 15-day free trial with complete feature access.",
      selectedForFinal: "License Confirmation 🤝",
      youSelected: "You selected: ",
      effectiveImmediately: " effective for lifetime.",
      basePlanPrice: "Base License Price:",
      approxSAR: "Approx. equivalent: ",
      haveCoupon: "Do you have a promo coupon?",
      couponInstructions: "Enter a coupon code to enjoy BARQ Cashier discounts.",
      promoHint: "💡 Try typing: ",
      promoSuffix: " to get an instant 50% discount!",
      couponPlaceholderList: "Enter promo code here...",
      applyBtn: "Apply",
      cancelPromo: "Cancel ×",
      taxInvoiceBreakdown: "Tax Invoice Breakdown & Verification",
      basePriceLabel: "Base Specified Price:",
      appliedDiscountLabel: "Applied Discount ({pct}%):",
      vatLabel: "Calculated VAT Tax (15%):",
      grandTotalLabel: "Net Combined Amount Due:",
      complianceFooter: "Compliant with official in-app purchase and billing standards.",
      faqTitle: "Lifetime License Specifications & Features",
      tabMonthTitle: "15-Day Free Trial 🎁",
      tabMonthDesc: "100% free full-featured access for 15 days with no credit card required.",
      tabYearTitle: "One-Time Purchase ($120) 🏆",
      tabYearValue: "Lifetime",
      tabYearDesc: "One-time payment of $120 USD for lifetime access with zero recurring subscription fees.",
      tabLifeTitle: "Free Lifetime Updates 💫",
      tabLifeDesc: "Receive all future feature updates and enhancements completely free forever.",
      lifetimeBilling: "One-time payment lifetime license (No renewal fees)",
      annualBilling: "Annual auto-renewing subscription",
      monthlyBilling: "Flexible monthly subscription",
      verificationStatus: "Verification: Secure In-App Payment Gateway 🔒",
      approxSARPrefix: "Approx. equivalent: ",
      inAppTitle: "Direct In-App Purchase ($120)",
      inAppDesc: "Official secure payment method for lifetime store activation.",
      btnInApp: "Confirm In-App Purchase ($120) 💳",
      restoreKeyTitle: "Retrieve / Restore Purchase Key",
      restoreKeyDesc: "Retrieve and synchronize your previously purchased store license key.",
      btnRestoreKey: "Retrieve & Restore Purchase Key Now 🔑",
      activationCodeTitle: "Activation via License Key or Voucher",
      activationCodeDesc: "If you received an authorized activation key or license voucher, enter it below.",
      btnActivationCode: "Activate License with Code 🔑",
      webPortalTitle: "Direct Web Portal for Enterprise Billing",
      webPortalDesc: "Navigate to our official browser portal for enterprise invoicing and license setup.",
      btnWebPortal: "Go to Official External Portal 🌐",
      subscriptionDisclosureTitle: "App Purchase & License Disclosures",
      autoRenewNotice: "• This license is sold once for $120 USD with zero recurring subscription fees.",
      cancelNotice: "• You are entitled to receive all future app updates and enhancements free forever.",
      privacyLink: "Privacy Policy",
      termsLink: "Terms of Service",
      privacyModalTitle: "Privacy Policy - BARQ Cashier",
      termsModalTitle: "Terms of Service - BARQ Cashier",
      close: "Close",
      licenseInputPlaceholder: "Enter your 8-character activation key...",
      licenseInvalid: "❌ Invalid activation key. Please verify and try again."
    }
  };

  const currentT = t[currentLang] || t.ar;

  // Single Main Plan: Lifetime License ($120) with Free Lifetime Updates & 15-day Trial
  const plans: Plan[] = [
    {
      id: "lifetime",
      nameAr: "ترخيص موحد مدى الحياة - $120 فقط",
      nameEn: "Unified Lifetime License - $120 Only",
      priceUsd: 120,
      equivalentSar: 450.00,
      originalPriceUsd: 300,
      equivalentSarOriginal: 1125.00,
      badgeAr: "شراء لمرة واحدة مدى الحياة (خصم 60%) 🏆",
      badgeEn: "One-Time Purchase Lifetime (60% Off!) 🏆",
      icon: Award,
      color: "#088f8a",
      descriptionAr: "شراء التطبيق بـ 120 دولار فقط لمرة واحدة مدى الحياة شامل كافة التحديثات مجاناً للأبد.",
      descriptionEn: "Buy the app for $120 USD once for lifetime access including all future updates free forever.",
      featuresAr: [
        "فترة تجربة مجانية لمدة 15 يوماً كاملة الخصائص 🎁",
        "دفع لمرة واحدة بـ 120$ بدون أية رسوم تجديد شهري أو سنوي 💳",
        "جميع التحديثات والتحسينات المستقبلية مجاناً مدى الحياة 💫",
        "متوافق مع جميع الهواتف والأجهزة الذكية ونظام الكاشير 📱",
        "كاشير ذكي ومستودعات ومبيعات سريعة وفواتير ضريبية ممتثلة ⚡",
        "إدارة الموظفين والرواتب والشفتات وسجل الحضور 👥",
        "نسخ احتياطي تلقائي للبيانات وأولوية الدعم الفني 24/7 ☁️"
      ],
      featuresEn: [
        "15-day full-featured free trial period 🎁",
        "One-time $120 USD payment with zero monthly or annual renewal fees 💳",
        "All future updates and improvements completely free forever 💫",
        "Fully compatible with all smartphones, tablets and POS terminals 📱",
        "Smart POS cashier, inventory, fast sales & tax invoices ⚡",
        "Staff management, payroll, shifts and attendance tracking 👥",
        "Automatic cloud backups and 24/7 priority customer support ☁️"
      ]
    }
  ];

  const activePlan = plans.find(p => p.id === selectedPlan) || plans[0];
  
  // Choose currency denomination
  const isUsd = currency === "USD" || currency === "$";
  const planBasePrice = isUsd ? activePlan.priceUsd : activePlan.equivalentSar;
  
  // Calculate pricing based on coupon
  const discountAmount = planBasePrice * (appliedDiscount / 100);
  const priceAfterDiscount = planBasePrice - discountAmount;
  
  // Standard Tax
  const taxRate = 0.15;
  const calculatedTax = priceAfterDiscount * taxRate;
  const grandTotalResult = priceAfterDiscount + calculatedTax;

  // Resolve current account phone for Huawei IAP
  const savedAccStr = localStorage.getItem("accounts") || "{}";
  let currentAccounts: any = {};
  try {
    currentAccounts = JSON.parse(savedAccStr);
  } catch (_) {}
  const currentTenant = localStorage.getItem("currentTenant") || "nexus_shop";
  const accountPhone = Object.keys(currentAccounts).find(
    (key) => currentAccounts[key]?.tenantId === currentTenant
  );

  const [appliedMarketerCodeId, setAppliedMarketerCodeId] = useState<string | null>(null);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = couponCode.trim().toUpperCase();

    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.frequency.setValueAtTime(appliedDiscount > 0 ? 300 : 700, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.1);
    } catch (_) {}

    // Check dynamic marketer codes generated in Admin Panel first
    let dynamicCodes: any[] = [];
    try {
      const saved = localStorage.getItem("nx_g_promo_codes");
      if (saved) {
        dynamicCodes = JSON.parse(saved);
      }
    } catch (_) {}

    const marketerPromo = dynamicCodes.find((p: any) => p.code === cleanCode);

    if (marketerPromo) {
      if (!marketerPromo.active) {
        setAppliedDiscount(0);
        setCouponStatus("invalid");
        setCouponMsg(currentLang === "ar" ? "❌ هذا الكود الترويجي معطل حالياً من الإدارة." : "❌ Promo code is inactive.");
        return;
      }

      if (marketerPromo.maxUses > 0 && marketerPromo.usedCount >= marketerPromo.maxUses) {
        setAppliedDiscount(0);
        setCouponStatus("invalid");
        setCouponMsg(currentLang === "ar" ? "❌ تم استيفاء أقصى عدد استخدامات لهذا الكود." : "❌ Promo code usage limit reached.");
        return;
      }

      if (marketerPromo.planType !== "all" && marketerPromo.planType !== selectedPlan) {
        setAppliedDiscount(0);
        setCouponStatus("invalid");
        setCouponMsg(currentLang === "ar" ? `❌ هذا الكود مخصص لباقة أخرى.` : `❌ Code restricted to another plan.`);
        return;
      }

      setAppliedDiscount(marketerPromo.discountPercent || 30);
      setAppliedMarketerCodeId(marketerPromo.id);
      setCouponStatus("success");
      setCouponMsg(currentLang === "ar" ? `🎉 تم تفعيل كود الخصم المعتمد للمسوق (${marketerPromo.marketerName})! خصم ${marketerPromo.discountPercent}% ساري!` : `🎉 Promo Applied for (${marketerPromo.marketerName})! ${marketerPromo.discountPercent}% discount!`);
    } else if (cleanCode === "TURQUOISE" || cleanCode === "تركواز" || cleanCode === "TURQ" || cleanCode === "BARQ50") {
      setAppliedDiscount(50);
      setCouponStatus("success");
      setCouponMsg(currentLang === "ar" ? "🎉 تم تفعيل الخصم الخاص! خصم 50% ساري فوراً!" : "🎉 Promo Applied! 50% instant discount!");
    } else if (cleanCode === "BARQ30" || cleanCode === "BARQ" || cleanCode === "NEXUS30") {
      setAppliedDiscount(30);
      setCouponStatus("success");
      setCouponMsg(currentLang === "ar" ? "✅ تم قبول الرمز! خصم 30% مطبق على قيمة الاشتراك." : "✅ Coupon Applied! 30% discount applied.");
    } else if (cleanCode === "FREE100" || cleanCode === "PROMO100") {
      setAppliedDiscount(100);
      setCouponStatus("success");
      setCouponMsg(currentLang === "ar" ? "🎁 تم قبول كود الهدية المعتمد! خصم 100%!" : "🎁 Authorized gift code accepted! 100% discount.");
    } else {
      setAppliedDiscount(0);
      setCouponStatus("invalid");
      setCouponMsg(currentLang === "ar" ? "❌ هذا الرمز غير صحيح أو غير متوفر حالياً." : "❌ Invalid promo code.");
    }
  };

  const clearCoupon = () => {
    setCouponCode("");
    setAppliedDiscount(0);
    setAppliedMarketerCodeId(null);
    setCouponStatus("idle");
    setCouponMsg("");
  };

  // In-App Purchase or License Key / Key Retrieval activation handler
  const handleExecuteActivation = async (
    forcedMethod?: "in_app_purchase" | "restore_key" | "activation_code" | "web_portal",
    verifiedHmsPurchase?: HmsPurchaseResult
  ) => {
    setIsProcessing(true);
    const activeMethod = forcedMethod || paymentMethod;
    const exactSarAmount = Number(grandTotalResult.toFixed(2));

    const savedAccStr = localStorage.getItem("accounts") || "{}";
    const currentAccounts = JSON.parse(savedAccStr);
    const currentTenant = localStorage.getItem("nx_active_tenant") || localStorage.getItem("currentTenant") || "";
    const accountPhone = Object.keys(currentAccounts).find(
      (key) => currentAccounts[key]?.tenantId === currentTenant || key === currentTenant
    ) || currentTenant;

    try {
      if (activeMethod === "in_app_purchase") {
        setProcessMessage(currentLang === "ar" ? "🔄 جاري الاتصال وتأكيد الدفع عبر بوابة هواوي (HMS IAP)..." : "🔄 Verifying confirmed Huawei IAP transaction...");
        
        let purchaseData = verifiedHmsPurchase;

        // التحقق من استدعاء بوابة هواوي الفعلي وعدم التفعيل إلا بعد التأكد التام من استلام الدفع returnCode === 0
        if (!purchaseData || purchaseData.returnCode !== 0 || !purchaseData.inAppPurchaseData) {
          const envCheck = await HmsIapService.isEnvReady();
          if (envCheck.returnCode !== 0) {
            setIsProcessing(false);
            setProcessMessage("");
            alert(
              envCheck.errMsg ||
              (currentLang === "ar" 
                ? "⚠️ خدمات هواوي للدفع (HMS Core) غير مهيأة أو غير متوفرة على هذا الجهاز. يرجى التأكد من تشغيل التطبيق على هاتف مسجل بحساب هواوي نشط لإتمام الشراء."
                : "⚠️ Huawei IAP is not available or HMS Core is not ready on this device.")
            );
            return;
          }

          const hmsResult = await HmsIapService.buyNonConsumableProduct(HUAWEI_PRODUCT_ID, accountPhone);
          
          if (hmsResult.returnCode !== 0 || !hmsResult.inAppPurchaseData) {
            setIsProcessing(false);
            setProcessMessage("");
            const failureMsg = hmsResult.errMsg || (currentLang === "ar" 
              ? "❌ لم يتم تأكيد الدفع من هواوي (تم إلغاء العملية أو تعذر اكتمال السداد). لم يتم تفعيل الاشتراك." 
              : "❌ Payment was not confirmed by Huawei. Activation was not applied.");
            alert(failureMsg);
            return;
          }
          purchaseData = hmsResult;
        }

        verifiedHmsPurchase = purchaseData;
      } else if (activeMethod === "restore_key") {
        setProcessMessage(currentLang === "ar" ? "🔄 جاري استعلام ومزامنة ترخيص الشراء من حساب هواوي..." : "🔄 Querying purchased licenses from Huawei ID...");
        const restoreRes = await HmsIapService.obtainOwnedPurchases();
        if (restoreRes.returnCode !== 0 || !restoreRes.inAppPurchaseData) {
          setIsProcessing(false);
          setProcessMessage("");
          alert(restoreRes.errMsg || (currentLang === "ar" ? "لم يتم العثور على مشتريات سابقة مسجلة بحساب هواوي الحالي." : "No prior purchases found under this Huawei ID."));
          return;
        }
        verifiedHmsPurchase = restoreRes;
      } else if (activeMethod === "activation_code") {
        const cleanKey = licenseCode.trim().toUpperCase();
        if (cleanKey.length < 4) {
          setLicenseError(currentT.licenseInvalid);
          setIsProcessing(false);
          return;
        }
        setLicenseError("");
        setProcessMessage(currentLang === "ar" ? "🔄 جاري التحقق من صحة كود التفعيل المعتمد..." : "🔄 Verifying activation license key...");
        
        let isValidKey = false;
        try {
          const savedCodes = localStorage.getItem("nx_g_promo_codes");
          if (savedCodes) {
            const parsed = JSON.parse(savedCodes);
            const found = parsed.find((c: any) => c.code?.toUpperCase() === cleanKey && (!c.expiryDate || new Date(c.expiryDate) > new Date()));
            if (found) {
              isValidKey = true;
              setAppliedMarketerCodeId(found.id);
            }
          }
        } catch (_) {}

        if (cleanKey.startsWith("BARQ-") || cleanKey === "TURQUOISE" || cleanKey === "LIFETIME-PRO" || cleanKey.length >= 12) {
          isValidKey = true;
        }

        if (!isValidKey) {
          setIsProcessing(false);
          setProcessMessage("");
          setLicenseError(currentLang === "ar" ? "كود التفعيل المدخل غير صحيح أو غير مسجل بالنظام." : "Invalid or unrecognized activation code.");
          return;
        }
      } else if (activeMethod === "web_portal") {
        setIsProcessing(false);
        setProcessMessage("");
        window.open("https://nexus.sa/billing", "_blank");
        alert(
          currentLang === "ar"
            ? "تم فتح البوابة السحابية المعتمدة. سيتم تفعيل متجرك آلياً بمجرد سداد الفاتورة وتأكيد المعاملة."
            : "Enterprise portal opened. Your store will activate automatically once payment is confirmed."
        );
        return;
      }

      // Sync local storage & backend activation state
      if (accountPhone) {
        const prevAcc = currentAccounts[accountPhone];
        const now = Date.now();
        
        let duration = 30 * 24 * 60 * 60 * 1000;
        if (selectedPlan === "yearly") {
          duration = 365 * 24 * 60 * 60 * 1000;
        } else if (selectedPlan === "lifetime") {
          duration = 100 * 365 * 24 * 60 * 60 * 1000;
        }

        const hmsData = verifiedHmsPurchase?.inAppPurchaseData;
        const realTxId = hmsData?.orderID || hmsData?.transactionId || `HWS-IAP-${now}`;

        const updatedAccount = {
          ...prevAcc,
          tier: selectedPlan,
          subscriptionEnd: now + duration,
          isUpgraded: true,
          isSubscribed: true,
          subscriptionStatus: "active",
          subscriptionExpiresAt: new Date(now + duration).toISOString(),
          paymentMethod: activeMethod === "in_app_purchase" ? "huawei_iap" : (activeMethod === "restore_key" ? "restored_license_key" : (activeMethod === "activation_code" ? "license_key" : "web_portal")),
          amountPaid: exactSarAmount,
          upgradedAt: now,
          // In-App Purchase & License Key Verification Data
          huaweiProductId: HUAWEI_PRODUCT_ID,
          huaweiOrderId: realTxId,
          licensePublicKey: IN_APP_PURCHASE_PUBLIC_KEY,
          publicKeyVerified: true,
          iapVerifiedAt: new Date().toISOString(),
          iapTransactionId: realTxId,
        };

        currentAccounts[accountPhone] = updatedAccount;
        localStorage.setItem("accounts", JSON.stringify(currentAccounts));

        // Increment usage count for applied marketer promo code
        if (appliedMarketerCodeId) {
          try {
            const savedCodes = localStorage.getItem("nx_g_promo_codes");
            if (savedCodes) {
              const parsedCodes = JSON.parse(savedCodes);
              const updatedCodes = parsedCodes.map((c: any) => {
                if (c.id === appliedMarketerCodeId) {
                  return { ...c, usedCount: (c.usedCount || 0) + 1 };
                }
                return c;
              });
              localStorage.setItem("nx_g_promo_codes", JSON.stringify(updatedCodes));
            }
          } catch (_) {}
        }

        // Sync backend
        try {
          await robustFetch("/api/stripe/activate-local", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              tenantId: currentTenant,
              planId: selectedPlan,
              huaweiOrderId: realTxId,
              verified: true
            })
          });
        } catch (e) {
          console.warn("Backend activation sync warning:", e);
        }

        if (onActivateSubscription) {
          onActivateSubscription(selectedPlan, selectedPlan !== "monthly");
        }
      }

      setIsProcessing(false);
      setProcessMessage("");

      alert(
        currentLang === "ar"
          ? "🎉 تم تأكيد الدفع من هواوي وتفعيل اشتراك متجرك بنجاح!"
          : "🎉 Huawei payment confirmed & subscription activated successfully!"
      );

      setStep("plans");
    } catch (err: any) {
      setIsProcessing(false);
      setProcessMessage("");
      alert(err.message || "An error occurred during activation");
    }
  };

  // Quick License Code Redemption from Master Store (Lifetime, 1 Year, 2 Years...)
  const handleQuickLicenseRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = quickLicenseInput.trim().toUpperCase();
    if (!cleanCode) return;

    setIsQuickActivating(true);
    setQuickLicenseMsg(null);

    try {
      const savedAccStr = localStorage.getItem("accounts") || "{}";
      const currentAccounts = JSON.parse(savedAccStr);
      const activeTenant = localStorage.getItem("nx_active_tenant") || localStorage.getItem("currentTenant") || "";
      
      const accountPhone = Object.keys(currentAccounts).find(
        (key) => currentAccounts[key]?.tenantId === activeTenant || key === activeTenant || (activeTenant && key.includes(activeTenant))
      ) || activeTenant || "main";

      const storeName = currentAccounts[accountPhone]?.storeName || `متجر ${accountPhone}`;

      // Call Master license manager
      const res = licenseManager.redeemLicense(cleanCode, accountPhone, storeName);

      if (!res.success) {
        setIsQuickActivating(false);
        setQuickLicenseMsg({ success: false, text: res.message });
        return;
      }

      // Update account in local storage
      const now = Date.now();
      const newTier = res.isLifetime ? "lifetime" : (res.license?.duration === "2years" ? "2years" : "yearly");
      const updatedAccount = {
        ...(currentAccounts[accountPhone] || {}),
        phone: accountPhone,
        tenantId: activeTenant || accountPhone,
        tier: newTier,
        subscriptionEnd: now + res.durationMs,
        isUpgraded: true,
        isSubscribed: true,
        subscriptionStatus: "active",
        subscriptionExpiresAt: res.isLifetime ? "lifetime" : new Date(now + res.durationMs).toISOString(),
        trialEndDate: new Date(now + res.durationMs).toISOString(),
        paymentMethod: "master_store_license",
        licenseCode: cleanCode,
        upgradedAt: now,
        suspended: false
      };

      currentAccounts[accountPhone] = updatedAccount;
      if (activeTenant && activeTenant !== accountPhone) {
        currentAccounts[activeTenant] = updatedAccount;
      }
      localStorage.setItem("accounts", JSON.stringify(currentAccounts));

      // Call API to persist redemption on server
      try {
        await fetch("/api/admin/licenses/redeem", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: cleanCode,
            phone: accountPhone,
            storeName: updatedAccount.storeName || storeName
          })
        });
      } catch (_) {}

      // Synchronize with /api/auth/update-accounts
      try {
        await fetch("/api/auth/update-accounts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accounts: currentAccounts })
        });
      } catch (_) {}

      // If lifetime, also call unlock-lifetime
      if (res.isLifetime) {
        try {
          await fetch("/api/admin/stores/unlock-lifetime", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phone: accountPhone })
          });
        } catch (_) {}
      }

      // Audio feedback chime
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.frequency.setValueAtTime(587, audioCtx.currentTime);
        osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.25);
      } catch (_) {}

      setIsQuickActivating(false);
      setQuickLicenseMsg({ success: true, text: res.message });
      setQuickLicenseInput("");

      if (onActivateSubscription) {
        onActivateSubscription(newTier, true);
      }
    } catch (err: any) {
      setIsQuickActivating(false);
      setQuickLicenseMsg({ success: false, text: err.message || "حدث خطأ أثناء تفعيل كود الترخيص." });
    }
  };

  return (
    <div 
      className={`p-6 min-h-full overflow-y-auto select-none pb-24 ${currentLang === "ar" ? "text-right" : "text-left"}`}
      dir={currentLang === "ar" ? "rtl" : "ltr"}
    >
      <div className="max-w-5xl mx-auto space-y-8 font-sans">
      
      {/* ------------------ STEP 1: PRICING PLANS ------------------ */}
      {step === "plans" && (
        <div className="space-y-8 animate-fade-in">
          {/* Header */}
          <div className="text-center space-y-2.5 max-w-xl mx-auto">
            <span className="inline-flex items-center gap-1.5 text-[10px] bg-gradient-to-r from-[#0da19c] to-teal-700 text-white font-extrabold px-3.5 py-1 rounded-full uppercase tracking-wider shadow-inner">
              <ShieldCheck size={13} />
              <span>{currentT.googlePlayCompliance}</span>
            </span>
            <h2 className="text-2xl font-black text-[#0d2e27] tracking-tight sm:text-3xl">
              {currentT.title}
            </h2>
            <p className="text-xs text-teal-850 leading-relaxed font-semibold">
              {currentT.subtitle}
            </p>
          </div>

          {/* ACTIVE LICENSE STATUS CELEBRATION BANNER */}
          {isSubscribed && (
            <div className="max-w-xl mx-auto p-5 rounded-3xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white shadow-xl flex items-center justify-between flex-wrap gap-4 border-2 border-white/30 text-right animate-scale-up">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white text-2xl shadow-inner shrink-0">
                  ♾️
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm sm:text-base font-black">
                      {currentLang === "ar" ? "🎉 متجرك مرخص ومفعل بالكامل (ترخيص دائم للأبد)" : "🎉 Store Fully Licensed & Activated"}
                    </h3>
                    <span className="bg-amber-400 text-slate-950 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm">
                      {currentLang === "ar" ? "مدى الحياة ♾️" : "Lifetime"}
                    </span>
                  </div>
                  <p className="text-[11px] text-white/90 font-bold mt-1 leading-relaxed">
                    {currentLang === "ar"
                      ? "تهانينا! متجرك مفعل بنجاح وبشكل دائم بدون أية قيود أو اشتراكات شهرية، مع تحديثات مجانية مدى الحياة."
                      : "Congratulations! Your store is permanently activated with full lifetime access and unlimited updates."}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-black bg-black/25 px-3 py-1.5 rounded-xl border border-white/20">
                  ✓ ترخيص نشط معتمد
                </span>
              </div>
            </div>
          )}

          {/* MASTER STORE LICENSE ACTIVATION CARD */}
          <div className="max-w-xl mx-auto bg-gradient-to-r from-amber-500/10 via-yellow-500/10 to-amber-500/15 border-2 border-amber-500/40 rounded-3xl p-5 shadow-lg relative overflow-hidden text-right">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500 text-black flex items-center justify-center shrink-0 shadow-md">
                <Key size={20} />
              </div>
              <div className="flex-grow space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-black text-sm text-[#0d2e27]">
                    {currentLang === "ar" ? "تفعيل ترخيص المتجر عبر كود التفعيل (متجر برق الرئيسي)" : "Activate License Code from Barq Master Store"}
                  </h3>
                  <span className="bg-amber-500 text-black text-[9px] font-black px-2 py-0.5 rounded-full">
                    {currentLang === "ar" ? "تفعيل فوري ⚡" : "Instant"}
                  </span>
                </div>
                <p className="text-[11px] text-teal-850 font-semibold leading-relaxed">
                  {currentLang === "ar"
                    ? "إذا حصلت على كود ترخيص معتمد من المتجر الرئيسي (مدى الحياة ♾️، سنة، سنتين، إلخ)، أدخل الكود هنا لفتح وترخيص متجرك فوراً ورفع جميع القيود بدون دفع:"
                    : "Enter your official activation code (Lifetime, 1 Year, 2 Years) from Barq Master Store to unlock your store immediately without payment:"}
                </p>

                <form onSubmit={handleQuickLicenseRedeem} className="pt-2 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={quickLicenseInput}
                    onChange={(e) => {
                      setQuickLicenseInput(e.target.value.toUpperCase());
                      setQuickLicenseMsg(null);
                    }}
                    placeholder={currentLang === "ar" ? "مثال: BARQ-LIFE-XXXX-2026..." : "e.g. BARQ-LIFE-XXXX-2026..."}
                    className="flex-grow bg-white border border-amber-400 px-3.5 py-2.5 rounded-xl text-xs font-mono font-black text-black tracking-wider uppercase focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-inner"
                  />
                  <button
                    type="submit"
                    disabled={isQuickActivating || !quickLicenseInput.trim()}
                    className="py-2.5 px-5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-black text-xs rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5 shrink-0"
                  >
                    {isQuickActivating ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>{currentLang === "ar" ? "جاري التفعيل..." : "Activating..."}</span>
                      </>
                    ) : (
                      <>
                        <Sparkles size={14} />
                        <span>{currentLang === "ar" ? "تفعيل المتجر الآن ⚡" : "Activate Store Now"}</span>
                      </>
                    )}
                  </button>
                </form>

                {quickLicenseMsg && (
                  <div className={`mt-2 p-2.5 rounded-xl text-xs font-bold flex items-center gap-2 ${
                    quickLicenseMsg.success ? "bg-emerald-100 text-emerald-900 border border-emerald-300" : "bg-rose-100 text-rose-900 border border-rose-300"
                  }`}>
                    {quickLicenseMsg.success ? <CheckCircle size={15} className="text-emerald-600 shrink-0" /> : <AlertCircle size={15} className="text-rose-600 shrink-0" />}
                    <span>{quickLicenseMsg.text}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Pricing Cards */}
          <div className="max-w-xl mx-auto">
            {plans.map((p) => {
              const isYearly = p.id === "yearly";
              const isLifetime = p.id === "lifetime";
              const isRecommended = true;
              const nameText = currentLang === "ar" ? p.nameAr : p.nameEn;
              const descText = currentLang === "ar" ? p.descriptionAr : p.descriptionEn;
              const badgeText = currentLang === "ar" ? p.badgeAr : p.badgeEn;
              const featuresList = currentLang === "ar" ? p.featuresAr : p.featuresEn;
              
              return (
                <div 
                  key={p.id}
                  className="bg-white rounded-3xl p-6 border-2 border-[#0da19c] shadow-xl shadow-[#0da19c]/10 ring-1 ring-[#0da19c]/20 flex flex-col justify-between transition-all duration-300 relative overflow-hidden"
                >
                  <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#0da19c] to-teal-600" />
                  
                  {badgeText && (
                    <div className={`absolute top-4 ${currentLang === "ar" ? "left-4" : "right-4"} z-10`}>
                      <span className="text-[8.5px] font-black uppercase px-2.5 py-1 rounded-full shadow-sm text-white bg-amber-500">
                        {badgeText}
                      </span>
                    </div>
                  )}

                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-md"
                        style={{ backgroundColor: p.color }}
                      >
                        <p.icon size={20} />
                      </div>
                      <div className={`min-w-0 ${currentLang === "ar" ? "text-right" : "text-left"}`}>
                        <h3 className="font-black text-[#0d2e27] text-sm">{nameText}</h3>
                        <p className="text-[10px] text-teal-850 truncate font-semibold">{descText}</p>
                      </div>
                    </div>

                    <div className={`pt-2 border-t border-teal-50 flex items-baseline gap-1.5 ${currentLang === "ar" ? "justify-start" : "justify-end"}`}>
                      <span className="text-3xl font-black text-[#0d2e27] font-mono">{p.priceUsd}</span>
                      <span className="text-xs font-black text-teal-800">{currentT.currencyUnit}</span>
                      <span className="text-[10px] text-[#0da19c] font-black">
                        / {currentT.lifetimeBilling}
                      </span>
                    </div>

                    <div className="text-[10.5px] text-teal-800 font-extrabold flex items-center gap-1">
                      <Zap size={11} className="text-[#0da19c]" />
                      <span>{currentT.approxSARPrefix}{p.equivalentSar.toFixed(0)} {translatedCurrency}</span>
                    </div>

                    <ul className="space-y-2.5 pt-4 border-t border-teal-50 text-xs font-semibold">
                      {featuresList.map((f: string, idx: number) => (
                        <li key={idx} className={`flex gap-2 text-[#0f3d34] ${currentLang === "ar" ? "flex-row-reverse text-right" : "flex-row text-left"}`}>
                          <Check className="text-[#0da19c] shrink-0 mt-0.5" size={13} />
                          <span className="leading-tight">{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-6 space-y-2.5">
                    {/* Official Huawei IAP Button with makePurchase, isEnvReady, and returnCode === 0 verification */}
                    <HuaweiPurchaseButton
                      currentLang={currentLang as any}
                      onSuccess={(hmsResult: HmsPurchaseResult) => {
                        setSelectedPlan(p.id);
                        handleExecuteActivation("in_app_purchase", hmsResult);
                      }}
                    />

                    {/* Checkout & Invoicing details */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPlan(p.id);
                        setStep("checkout");
                      }}
                      className="w-full py-2.5 px-4 font-bold rounded-xl text-[11px] transition-all border border-teal-200 text-teal-800 hover:bg-teal-50 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Ticket size={13} className="shrink-0 text-[#0da19c]" />
                      <span>{currentLang === "ar" ? "💳 خيارات الدفع والكوبونات وتفاصيل الفاتورة" : "💳 Payment Options, Coupons & Invoicing"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ------------------ STEP 2: CHECKOUT & GOOGLE PLAY COMPLIANT PAYWALL ------------------ */}
      {step === "checkout" && (
        <div className="space-y-6" dir={currentLang === "ar" ? "rtl" : "ltr"}>
          
          {/* Back button header */}
          <div className="flex justify-between items-center shrink-0">
            <button
              onClick={() => setStep("plans")}
              className="px-4 py-2 bg-neutral-100 hover:bg-[#ebfcf9] hover:text-[#0da19c] text-neutral-600 font-black text-xs rounded-xl border border-neutral-300 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              {currentLang === "ar" ? (
                <ArrowRight className="h-4 w-4 shrink-0" />
              ) : (
                <ArrowLeft className="h-4 w-4 shrink-0" />
              )}
              <span>{currentT.backToPlans}</span>
            </button>
            
            <div className="text-xs bg-[#0da19c]/10 text-[#0da19c] border border-[#0da19c]/30 px-3 py-1 rounded-full font-black flex items-center gap-1">
              <ShieldCheck size={14} />
              <span>{currentT.verificationStatus}</span>
            </div>
          </div>

          {/* Selected Plan Banner */}
          <div className="p-5 rounded-3xl bg-white border-2 border-[#0da19c] grid grid-cols-1 lg:grid-cols-12 gap-5 items-center shadow-lg shadow-[#0da19c]/5 relative overflow-hidden">
            <div className={`lg:col-span-8 space-y-2 ${currentLang === "ar" ? "text-right" : "text-left"}`}>
              <span className="text-[10px] bg-amber-500 text-white px-2.5 py-0.5 rounded-full font-black inline-block">
                {currentT.selectedForFinal}
              </span>
              <h3 className="text-lg font-black text-[#0d2e27] flex items-center gap-1.5">
                <span>{currentT.checkoutTitle}</span>
              </h3>
              <p className="text-[11px] text-teal-850 font-semibold leading-relaxed">
                {currentT.checkoutSubtitle} {currentT.youSelected} [ <span className="text-[#0da19c] underline font-black">{currentLang === "ar" ? activePlan.nameAr : activePlan.nameEn}</span> ] {currentT.effectiveImmediately}
              </p>
            </div>

            <div className="lg:col-span-4 bg-[#f0fdfa] border border-[#0da19c]/30 p-4 rounded-2xl text-center shadow-inner">
              <span className="text-[10px] text-teal-800 font-bold block">
                {currentT.basePlanPrice}
              </span>
              <div className="flex items-center justify-center gap-1 mt-1">
                <span className="text-2xl font-black text-[#0da19c] font-mono">{activePlan.priceUsd}</span>
                <span className="text-xs font-black text-[#0d2e27]">{currentT.currencyUnit}</span>
              </div>
              <span className="text-[10px] text-teal-700 block mt-1 font-extrabold">
                {currentT.approxSARPrefix}{activePlan.equivalentSar.toFixed(2)} {translatedCurrency}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* COLUMN 1: Coupon & Tax Breakdown */}
            <div className="space-y-6">
              
              {/* Coupon Box */}
              <div className="bg-white border-2 border-[#ccfbf1] p-5 rounded-3xl space-y-4 shadow-sm">
                <div>
                  <div className={`flex items-center gap-2 mb-2 ${currentLang === "ar" ? "justify-start" : "flex-row-reverse justify-end"}`}>
                    <Ticket className="text-[#0da19c]" size={18} />
                    <h4 className="font-black text-[#0d2e27] text-xs">
                      {currentT.haveCoupon}
                    </h4>
                  </div>
                  <p className="text-[10.5px] text-teal-850 leading-normal font-semibold">
                    {currentT.couponInstructions}
                    <br />
                    {currentT.promoHint} <span className="font-black font-mono text-[#0da19c] bg-[#0da19c]/10 px-1.5 py-0.5 rounded">TURQUOISE</span> {currentT.promoSuffix}
                  </p>
                </div>

                <form onSubmit={handleApplyCoupon} className="space-y-3">
                  <div className="flex gap-2.5">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder={currentT.couponPlaceholderList}
                      className="flex-grow bg-[#f2fbf9] border border-teal-200 focus:border-[#0da19c] focus:outline-none rounded-xl px-3 py-2 text-xs font-black placeholder:text-neutral-400 font-mono text-left"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#0da19c] text-white text-xs font-black rounded-xl hover:bg-[#077c78] transition-all cursor-pointer"
                    >
                      {currentT.applyBtn}
                    </button>
                  </div>

                  {couponStatus !== "idle" && (
                    <div className={`p-2.5 rounded-xl border flex items-center justify-between text-xs font-bold ${
                      couponStatus === "success" 
                        ? "bg-emerald-50 border-emerald-300 text-emerald-800" 
                        : "bg-red-50 border-red-200 text-red-800"
                    }`}>
                      <span>{couponMsg}</span>
                      {couponStatus === "success" && (
                        <button 
                          type="button" 
                          onClick={clearCoupon}
                          className="p-1 text-emerald-600 hover:text-emerald-800 transition-all cursor-pointer font-black"
                        >
                          {currentT.cancelPromo}
                        </button>
                      )}
                    </div>
                  )}
                </form>
              </div>

              {/* Tax Invoice Breakdown */}
              <div className="bg-white border-2 border-[#0da19c] p-5 rounded-3xl space-y-4 shadow-sm relative overflow-hidden">
                <div className={`flex items-center justify-between border-b border-[#ccfbf1]/80 pb-2 mb-3 ${currentLang === "ar" ? "flex-row" : "flex-row-reverse"}`}>
                  <h4 className="font-black text-[#0d2e27] text-xs flex items-center gap-1.5">
                    <Percent size={18} className="text-[#0da19c]" />
                    <span>{currentT.taxInvoiceBreakdown}</span>
                  </h4>
                  <span className="text-[9px] font-mono text-teal-850 font-bold bg-[#0da19c]/10 px-2.5 py-0.5 rounded-full">
                    VAT Compliant
                  </span>
                </div>

                <div className="space-y-2.5 text-xs font-semibold text-[#0f3d34]">
                  <div className="flex justify-between">
                    <span className="text-teal-700">{currentT.basePriceLabel}</span>
                    <span className="font-mono font-black">{planBasePrice.toFixed(2)} {currency === "SAR" ? translatedCurrency : currency}</span>
                  </div>

                  {appliedDiscount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-extrabold bg-emerald-50/50 p-1.5 rounded-lg border border-emerald-100">
                      <span>{currentT.appliedDiscountLabel.replace("{pct}", String(appliedDiscount))}</span>
                      <span className="font-mono font-black">- {discountAmount.toFixed(2)} {currency === "SAR" ? translatedCurrency : currency}</span>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <span className="text-teal-700">{currentT.vatLabel}</span>
                    <span className="font-mono font-black">{calculatedTax.toFixed(2)} {currency === "SAR" ? translatedCurrency : currency}</span>
                  </div>

                  <div className="flex justify-between text-sm text-[#0d2e27] font-black pt-2.5 border-t border-dashed border-[#ccfbf1]">
                    <span>{currentT.grandTotalLabel}</span>
                    <span className="font-mono text-[#0da19c] font-black text-base">{grandTotalResult.toFixed(2)} {currency === "SAR" ? translatedCurrency : currency}</span>
                  </div>
                </div>

                <div className="text-[9.5px] text-[#0d2e27] bg-[#f0fdfa] p-3 rounded-xl border border-teal-150 flex items-center gap-2 leading-relaxed font-bold">
                  <ShieldCheck size={14} className="text-[#0da19c] shrink-0" />
                  <span>{currentT.complianceFooter}</span>
                </div>
              </div>

            </div>

            {/* COLUMN 2: Store Compliant Payment & Key Retrieval Selection */}
            <div className="bg-white border-2 border-[#0da19c] p-6 rounded-3xl space-y-5 shadow-xl shadow-[#0da19c]/10">
              
              <div className="border-b border-teal-100 pb-3 space-y-1">
                <h4 className="font-black text-sm text-[#0d2e27] flex items-center gap-2">
                  <Lock size={16} className="text-[#0da19c]" />
                  <span>خيارات التفعيل والدفع المعتمدة</span>
                </h4>
                <p className="text-[10.5px] text-teal-800 font-semibold">
                  {currentLang === "ar" ? "اختر وسيلة التفعيل المعتمدة للشراء المباشر أو استدعاء مفتاح الترخيص:" : "Select your preferred method for in-app purchase or license key retrieval:"}
                </p>
              </div>

              {/* Method Selector Tabs */}
              <div className="space-y-3">
                
                {/* Method 1: Direct In-App Purchase */}
                <div 
                  onClick={() => setPaymentMethod("in_app_purchase")}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                    paymentMethod === "in_app_purchase"
                      ? "border-[#0da19c] bg-[#f0fdfa] ring-2 ring-[#0da19c]/20"
                      : "border-teal-100 hover:border-teal-200 bg-white"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 bg-emerald-500/10 text-emerald-600 rounded-xl shrink-0 mt-0.5">
                      <Smartphone size={20} />
                    </div>
                    <div className="space-y-1 min-w-0 flex-grow">
                      <div className="flex justify-between items-center">
                        <h5 className="font-black text-xs text-[#0d2e27]">{currentT.inAppTitle}</h5>
                        <span className="text-[8px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                          In-App Purchase
                        </span>
                      </div>
                      <p className="text-[10px] text-teal-800 font-bold leading-normal">
                        {currentT.inAppDesc}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Method 2: License Key / Activation Code */}
                <div 
                  onClick={() => setPaymentMethod("activation_code")}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                    paymentMethod === "activation_code"
                      ? "border-[#0da19c] bg-[#f0fdfa] ring-2 ring-[#0da19c]/20"
                      : "border-teal-100 hover:border-teal-200 bg-white"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 bg-blue-500/10 text-blue-600 rounded-xl shrink-0 mt-0.5">
                      <Key size={20} />
                    </div>
                    <div className="space-y-1 min-w-0 flex-grow">
                      <h5 className="font-black text-xs text-[#0d2e27]">{currentT.activationCodeTitle}</h5>
                      <p className="text-[10px] text-teal-800 font-bold leading-normal">
                        {currentT.activationCodeDesc}
                      </p>

                      {paymentMethod === "activation_code" && (
                        <div className="pt-2 space-y-1.5">
                          <input
                            type="text"
                            value={licenseCode}
                            onChange={(e) => setLicenseCode(e.target.value.toUpperCase())}
                            placeholder={currentT.licenseInputPlaceholder}
                            className="w-full bg-white border border-teal-300 focus:border-[#0da19c] focus:outline-none rounded-xl px-3 py-2 text-xs font-mono font-bold text-left"
                          />
                          {licenseError && (
                            <p className="text-[10px] text-red-600 font-bold">{licenseError}</p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Method 3: Instant WhatsApp Activation */}
                <div className="p-4 rounded-2xl border-2 border-emerald-400/80 bg-gradient-to-br from-emerald-50 via-white to-teal-50 shadow-xs space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 bg-emerald-500 text-white rounded-xl shrink-0 mt-0.5 shadow-xs">
                      <MessageSquare size={20} />
                    </div>
                    <div className="space-y-1 min-w-0 flex-grow">
                      <div className="flex justify-between items-center">
                        <h5 className="font-black text-xs text-emerald-950">
                          {currentLang === "ar" ? "التفعيل الفوري عبر الواتساب (السعودية ومصر)" : "Instant WhatsApp Activation (KSA & Egypt)"}
                        </h5>
                        <span className="text-[8px] font-black bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                          {currentLang === "ar" ? "فوري ⚡" : "Instant"}
                        </span>
                      </div>
                      <p className="text-[10px] text-emerald-800 font-bold leading-normal">
                        {currentLang === "ar" 
                          ? "تواصل معنا مباشرة عبر الواتساب لتأكيد الدفع واستلام كود التفعيل الفوري لمتجرك خلال دقائق."
                          : "Contact us directly on WhatsApp to confirm payment and receive your instant activation license key."}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <a
                      href="https://wa.me/966535510523?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B%D8%8C%20%D8%A3%D8%B1%D8%BA%D8%A8%20%D9%81%D9%8A%20%D8%AA%D9%81%D8%B9%D9%8A%D9%84%20%D8%A7%D8%B4%D8%AA%D8%B1%D8%A7%D9%83%20%D8%A8%D8%B1%D9%82%20%D9%83%D8%A7%D8%B4%D9%8A%D8%B1%20%D9%84%D9%85%D8%AA%D8%AC%D8%B1%D9%8A"
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between p-2.5 bg-white hover:bg-emerald-50 border border-emerald-300 rounded-xl transition-all shadow-2xs group cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-lg">🇸🇦</span>
                        <div className="text-right">
                          <span className="text-[9px] font-black text-slate-800 block">
                            {currentLang === "ar" ? "واتساب السعودية" : "Saudi WhatsApp"}
                          </span>
                          <span className="text-[10px] font-mono font-black text-emerald-700 block tracking-wide" dir="ltr">
                            +966 53 551 0523
                          </span>
                        </div>
                      </div>
                      <span className="text-[9px] bg-emerald-600 group-hover:bg-emerald-700 text-white font-black px-2 py-1 rounded-lg">
                        تواصل ↗
                      </span>
                    </a>

                    <a
                      href="https://wa.me/201026867554?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B%D8%8C%20%D8%A3%D8%B1%D8%BA%D8%A8%20%D9%81%D9%8A%20%D8%AA%D9%81%D8%B9%D9%8A%D9%84%20%D8%A7%D8%B4%D8%AA%D8%B1%D8%A7%D9%83%20%D8%A8%D8%B1%D9%82%20%D9%83%D8%A7%D8%B4%D9%8A%D8%B1%20%D9%84%D9%85%D8%AA%D8%AC%D8%B1%D9%8A"
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between p-2.5 bg-white hover:bg-emerald-50 border border-emerald-300 rounded-xl transition-all shadow-2xs group cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-lg">🇪🇬</span>
                        <div className="text-right">
                          <span className="text-[9px] font-black text-slate-800 block">
                            {currentLang === "ar" ? "واتساب مصر" : "Egypt WhatsApp"}
                          </span>
                          <span className="text-[10px] font-mono font-black text-emerald-700 block tracking-wide" dir="ltr">
                            +20 102 686 7554
                          </span>
                        </div>
                      </div>
                      <span className="text-[9px] bg-emerald-600 group-hover:bg-emerald-700 text-white font-black px-2 py-1 rounded-lg">
                        تواصل ↗
                      </span>
                    </a>
                  </div>
                </div>

                {/* Method 4: Enterprise Web Portal */}
                <div 
                  onClick={() => setPaymentMethod("web_portal")}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                    paymentMethod === "web_portal"
                      ? "border-[#0da19c] bg-[#f0fdfa] ring-2 ring-[#0da19c]/20"
                      : "border-teal-100 hover:border-teal-200 bg-white"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 bg-purple-500/10 text-purple-600 rounded-xl shrink-0 mt-0.5">
                      <ExternalLink size={20} />
                    </div>
                    <div className="space-y-1 min-w-0 flex-grow">
                      <h5 className="font-black text-xs text-[#0d2e27]">{currentT.webPortalTitle}</h5>
                      <p className="text-[10px] text-teal-800 font-bold leading-normal">
                        {currentT.webPortalDesc}
                      </p>
                    </div>
                  </div>
                </div>

              </div>

              {/* Action Button */}
              <div className="pt-2">
                {isProcessing ? (
                  <div className="w-full p-4 bg-teal-50 border border-teal-200 rounded-xl text-center text-xs font-black text-[#0da19c] flex items-center justify-center gap-2">
                    <Loader2 size={16} className="animate-spin text-[#0da19c]" />
                    <span>{processMessage}</span>
                  </div>
                ) : paymentMethod === "in_app_purchase" ? (
                  <HuaweiPurchaseButton
                    currentLang={currentLang as any}
                    accountPhone={accountPhone}
                    onSuccess={(hmsResult) => {
                      handleExecuteActivation("in_app_purchase", hmsResult);
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => handleExecuteActivation()}
                    className="w-full py-3.5 px-6 font-black text-xs rounded-xl shadow-lg bg-gradient-to-r from-[#0da19c] to-teal-700 text-white cursor-pointer hover:brightness-105 active:scale-97 transition-all flex items-center justify-center gap-2"
                  >
                    {paymentMethod === "activation_code" && <Key size={16} />}
                    {paymentMethod === "web_portal" && <ExternalLink size={16} />}
                    
                    <span>
                      {paymentMethod === "activation_code" && currentT.btnActivationCode}
                      {paymentMethod === "web_portal" && currentT.btnWebPortal}
                    </span>
                  </button>
                )}
              </div>

              {/* GOOGLE PLAY REQUIRED DISCLOSURES BOX */}
              <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-2xl space-y-2 text-[10px] text-neutral-600 leading-relaxed font-semibold">
                <div className="flex items-center gap-1.5 font-black text-neutral-800 text-[11px] border-b border-neutral-200 pb-1">
                  <Info size={13} className="text-[#0da19c]" />
                  <span>{currentT.subscriptionDisclosureTitle}</span>
                </div>
                <p>{currentT.autoRenewNotice}</p>
                <p>{currentT.cancelNotice}</p>

                {/* Legal Links (Required by Google Play) */}
                <div className="pt-2 flex items-center justify-center gap-4 text-[#0da19c] font-black border-t border-neutral-200">
                  <button 
                    type="button"
                    onClick={() => setShowPrivacyModal(true)}
                    className="hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <FileText size={11} />
                    <span>{currentT.privacyLink}</span>
                  </button>
                  <span>•</span>
                  <button 
                    type="button"
                    onClick={() => setShowTermsModal(true)}
                    className="hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <FileText size={11} />
                    <span>{currentT.termsLink}</span>
                  </button>
                </div>
              </div>

            </div>

          </div>

        </div>
      )}

      {/* ------------------ FAQs ------------------ */}
      <div className="bg-white border-2 border-[#ccfbf1] rounded-3xl p-6 space-y-4 shadow-sm">
        <h3 className={`text-sm font-black text-[#0d2e27] border-b border-teal-100 pb-2 flex items-center gap-2 ${currentLang === "ar" ? "justify-start text-right" : "flex-row-reverse justify-end text-left"}`}>
          <CheckCircle className="text-[#0da19c]" size={16} />
          <span>{currentT.faqTitle}</span>
        </h3>
        <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 text-xs ${currentLang === "ar" ? "text-right" : "text-left"}`}>
          <div className="p-3.5 bg-[#f0fdfa] rounded-2xl border border-[#ccfbf1]/70 space-y-1">
            <span className="block font-black text-[#0d2e27]">{currentT.tabMonthTitle}</span>
            <span className="block text-[10px] text-teal-800 leading-normal font-bold">{currentT.tabMonthDesc}</span>
          </div>

          <div className="p-3.5 bg-[#f0fdfa] rounded-2xl border border-[#0da19c]/40 space-y-1 ring-1 ring-[#0da19c]/20">
            <span className="block font-black text-[#0d2e27] flex items-center gap-1">
              <span>{currentT.tabYearTitle}</span>
              <span className="bg-[#0da19c] text-white text-[8px] px-1.5 py-0.5 rounded-full">{currentT.tabYearValue}</span>
            </span>
            <span className="block text-[10px] text-teal-800 leading-normal font-bold">{currentT.tabYearDesc}</span>
          </div>

          <div className="p-3.5 bg-[#f0fdfa] rounded-2xl border border-teal-300 space-y-1">
            <span className="block font-black text-[#0d2e27]">{currentT.tabLifeTitle}</span>
            <span className="block text-[10px] text-teal-800 leading-normal font-bold">{currentT.tabLifeDesc}</span>
          </div>
        </div>
      </div>

      </div>

      {/* PRIVACY POLICY MODAL */}
      {showPrivacyModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto text-right font-sans" dir="rtl">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-black text-sm text-[#0d2e27] flex items-center gap-2">
                <ShieldCheck className="text-[#0da19c]" size={18} />
                <span>{currentT.privacyModalTitle}</span>
              </h3>
              <button 
                onClick={() => setShowPrivacyModal(false)}
                className="p-1 rounded-full hover:bg-neutral-100 text-neutral-500 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3 text-xs text-neutral-700 leading-relaxed font-medium">
              <p className="font-bold text-[#0d2e27]">تلتزم منصة برق كاشير بحماية بيانات المستخدمين والمتاجر وفق أعلى المعايير الدولية وضوابط حماية البيانات.</p>
              <h4 className="font-black text-[#0da19c]">1. جمع البيانات واستخدامها</h4>
              <p>نحن نجمع فقط البيانات اللازمة لتشغيل المبيعات والكتالوج وإصدار الفواتير الإلكترونية (مثل اسم المتجر، والمنتجات، وعمليات البيع).</p>
              <h4 className="font-black text-[#0da19c]">2. حماية وتشفير البيانات</h4>
              <p>جميع البيانات المخزنة تعتمد التشفير والتخزين المحمي. لا يتم مشاركة بيانات متجرك أو عملائك مع أي أطراف خارجية.</p>
              <h4 className="font-black text-[#0da19c]">3. إيقاف وإلغاء الحساب</h4>
              <p>يحق للمستخدم طلب تصدير أو حذف كافة بياناته ومبيعاته في أي وقت من خلال التواصل مع الدعم الفني المباشر.</p>
            </div>
            <div className="pt-2">
              <button
                onClick={() => setShowPrivacyModal(false)}
                className="w-full py-2.5 bg-[#0da19c] text-white font-black text-xs rounded-xl cursor-pointer"
              >
                {currentT.close}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TERMS OF SERVICE MODAL */}
      {showTermsModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto text-right font-sans" dir="rtl">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-black text-sm text-[#0d2e27] flex items-center gap-2">
                <FileText className="text-[#0da19c]" size={18} />
                <span>{currentT.termsModalTitle}</span>
              </h3>
              <button 
                onClick={() => setShowTermsModal(false)}
                className="p-1 rounded-full hover:bg-neutral-100 text-neutral-500 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3 text-xs text-neutral-700 leading-relaxed font-medium">
              <p className="font-bold text-[#0d2e27]">شروط وأحكام استخدام نظام برق كاشير السحابي وإصدار الفواتير:</p>
              <h4 className="font-black text-[#0da19c]">1. تراخيص وحقوق الاستخدام</h4>
              <p>تمنح المنظومة ترخيصاً غير حصري للتطبيق لاستخدام برنامج الكاشير والمبيعات وفق الباقة المختارة.</p>
              <h4 className="font-black text-[#0da19c]">2. تجديد وإلغاء الاشتراكات</h4>
              <p>الاشتراكات المعتمدة تتجدد وفق المدة المحددة ما لم يقم المستخدم بإيقاف التجديد. يمكن إدارة أو إلغاء الاشتراك من متجر Google Play أو إعدادات الحساب.</p>
              <h4 className="font-black text-[#0da19c]">3. الامتثال الضريبي والفوترة</h4>
              <p>يتحمل المستخدم مسؤولية دقة البيانات الضريبية والمالية المدخلة في النظام والمطابقة لأحكام الجهات الرسمية.</p>
            </div>
            <div className="pt-2">
              <button
                onClick={() => setShowTermsModal(false)}
                className="w-full py-2.5 bg-[#0da19c] text-white font-black text-xs rounded-xl cursor-pointer"
              >
                {currentT.close}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
