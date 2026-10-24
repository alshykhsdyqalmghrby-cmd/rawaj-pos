/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from "react";
import { Sidebar } from "./components/Sidebar";
import { AuthScreen } from "./components/AuthScreen";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { AdminPanelModal } from "./components/AdminPanelModal";
import { ReceiptModal } from "./components/ReceiptModal";
import { BluetoothPrinterModal } from "./components/BluetoothPrinterModal";
import { PrivacyConsentModal } from "./components/PrivacyConsentModal";
import { BackupModal } from "./components/BackupModal";
import { ExitSummaryModal } from "./components/ExitSummaryModal";

// Modular page views
import { POSView } from "./components/POSView";
import { InventoryView } from "./components/InventoryView";
import { ReportsView } from "./components/ReportsView";
import { EmployeesView } from "./components/EmployeesView";
import { SuppliersView } from "./components/SuppliersView";
import { DebtsView } from "./components/DebtsView";
import { CashboxView } from "./components/CashboxView";
import { SupportView } from "./components/SupportView";
import { SubscriptionPlansView } from "./components/SubscriptionPlansView";
import { UnifiedPaymentsView } from "./components/UnifiedPaymentsView";
import { ActiveShiftView } from "./components/ActiveShiftView";
import { ScaleView } from "./components/ScaleView";

import { 
  PlusCircle, 
  Settings as SettingsIcon, 
  RotateCcw, 
  HelpCircle,
  Clock,
  Expand,
  ShieldCheck,
  Percent,
  Sliders,
  Sparkles,
  Barcode,
  Save,
  CheckCircle2,
  Menu,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ShoppingCart,
  Coins,
  Boxes,
  TrendingUp,
  Bluetooth,
  Scale,
  QrCode,
  Upload,
  Link as LinkIcon,
  Image as ImageIcon,
  Database,
  Download,
  Copy,
  Layers,
  ArrowDownToLine
} from "lucide-react";
import QRCode from "qrcode";
import { Account, Product, Sale, SuspendedInvoice, Debt, Employee, AttendanceLog, Supplier, PurchaseOrder, CashTransaction, Shift, Settings, TaxClass, InvoiceItem, AppNotification, normalizeBarcode, StoreBackupData } from "./types";
import { DEFAULT_TAX_CLASSES } from "./data";
import { TRANSLATIONS, LanguageCode } from "./translations";
import { ARAB_COUNTRIES, GLOBAL_COUNTRIES, CountryConfig, getCountryLanguage } from "./countries";
import { CountrySelectorModal } from "./components/CountrySelectorModal";
import { getBaseApiUrl, robustFetch } from "./utils/api";
import { safeStorage } from "./utils/storage";
import { createStoreBackupPayload, downloadBackupJsonFile } from "./utils/backupManager";
import { GLOBAL_TIMEZONES, formatStoreDateTime, formatStoreDateOnly, formatStoreTimeOnly } from "./utils/dateTimeHelper";
import { STORE_LOGO_PRESETS, getStoreLogoPresetById } from "./utils/storeLogos";

const appLocalT: Record<string, Record<string, string>> = {
  trialRemainingDays: {
    ar: "⏳ التجربة المجانية: تبقت {days} أيام",
    en: "⏳ Free Trial: {days} days remaining",
    fr: "⏳ Essai gratuit: {days} jours restants",
    de: "⏳ Kostenlose Testversion: Noch {days} Tage",
    hi: "⏳ नि:शुल्क परीक्षण: {days} दिन शेष",
    es: "⏳ Prueba gratuita: quedan {days} días"
  },
  activeNexusPlan: {
    ar: "🚀 باقة برق كاشير النشطة ($5)",
    en: "🚀 Active BARQ Plan ($5)",
    fr: "🚀 Forfait BARQ Actif ($5)",
    de: "🚀 VIP BARQ-Paket Aktiv ($5)",
    hi: "🚀 सक्रिय बर्क पैक ($5)",
    es: "🚀 Paquete BARQ Activo ($5)"
  },
  stealthAdminLabel: {
    ar: "🔒 تفعيل وضع الإخفاء التام للوحة المدير العام",
    en: "🔒 Activate Stealth Mode for General Manager",
    fr: "🔒 Activer le mode furtif pour le directeur général",
    de: "🔒 Stealth-Modus für Geschäftsführer aktivieren",
    hi: "🔒 मुख्य प्रबंधक के लिए गुप्त मोड सक्रिय करें",
    es: "🔒 Activar modo furtivo para el gerente general"
  },
  stealthAdminSub: {
    ar: "يقوم بإخفاء أي تلميحات بالواجهة وتعطيل النقرات المكررة أو نقرات الساعة لمنع الكاشير أو العميل من محاولة العبث أو الاختراق. يتم الدخول فقط بإضافة ?admin=true لنهاية رابط التطبيق أو باستخدام اختصار الكيبورد الخاص (Ctrl + Shift + Alt + M).",
    en: "Hides UI tips and disables consecutive repetitive clicks to prevent cashier or customer tampering. Access is only possible by appending ?admin=true to the URL or using the keyboard hotkey (Ctrl + Shift + Alt + M).",
    fr: "Masque les info-bulles et désactive les clics répétitifs pour empêcher toute altération. L'accès n'est possible qu'en ajoutant ?admin=true à l'URL ou via le raccourci (Ctrl + Shift + Alt + M).",
    de: "Blendet UI-Tipps aus und deaktiviert wiederholte schnelle Klicks, um Manipulationen durch Kunden/Kassierer zu verhindern. Zugang nur über ?admin=true an der URL oder mit dem Hotkey (Ctrl + Shift + Alt + M).",
    hi: "यूआई टिप्स को छुपाता है और छेड़छाड़ रोकने के लिए बार-बार होने वाले क्लिक को निष्क्रिय करता है। पहुंच केवल URL के अंत में ?admin=true जोड़कर या शॉर्टकट (Ctrl + Shift + Alt + M) से संभव है।",
    es: "Oculta sugerencias de la interfaz y desactiva clics repetitivos para evitar manipulación. El acceso solo es posible agregando ?admin=true al final de la URL o mediante el atajo (Ctrl + Shift + Alt + M)."
  },
  bankSettingsTitle: {
    ar: "💳 بيانات وإعدادات حساب تحويل العميل (الدفع)",
    en: "💳 Client Bank Transfer Details & Settings",
    fr: "💳 Détails et paramètres du virement vancaire du client",
    de: "💳 Einstellungen für Banküberweisung des Kunden",
    hi: "💳 ग्राहक बैंक ट्रांसफर विवरण और सेटिंग्स",
    es: "💳 Detalles y ajustes de transferencia bancaria del cliente"
  },
  bankSettingsSub: {
    ar: "هنا تحدد الحساب البنكي أو طريقة الدفع التي سيقوم العميل بالتحويل إليها. ستظهر للعميل والكاشير في شاشة الدفع فور اختيار سداد \"تحويل\" أو \"مختلط\" وتُطبع بالفاتورة.",
    en: "Set the bank account or payment method the customer will transfer into. Shown in payment terminal upon choosing 'Transfer' or 'Mixed' and printed on invoices.",
    fr: "Définissez le compte bancaire vers lequel le client effectuera le transfert. Apparaît sur le terminal lors du choix de payement 'Virement' ou 'Mixte' et s'imprime sur le reçu.",
    de: "Geben Sie die Bankverbindung für Überweisungen an. Wird bei Zahlungsart 'Überweisung' oder 'Gemischt' angezeigt und auf dem Bon gedruckt.",
    hi: "वह बैंक खाता सेट करें जिसमें ग्राहक ट्रांसफर करेगा। भुगतान भुगतान विंडो पर 'ट्रांसफर' या 'मिश्रित' चुनने पर प्रदर्शित होगा और बिल में प्रिंट होगा।",
    es: "Configure la cuenta bancaria donde transferirá el cliente. Se muestra en la pantalla de pago al elegir 'Transferencia' o 'Mixto' y se imprime en la factura."
  },
  bankNameLabel: {
    ar: "اسم البنك / جهة الدفع",
    en: "Bank Name / Payment Method",
    fr: "Nom de la banque / Méthode de paiement",
    de: "Name der Bank / Dienst",
    hi: "बैंक का नाम / भुगतान विधि",
    es: "Nombre del banco / Métodos de pago"
  },
  bankNamePlaceholder: {
    ar: "مثال: مصرف الراجحي، STC Pay...",
    en: "e.g., Al Rajhi Bank, STC Pay...",
    fr: "Ex: Banque Populaire, STC Pay...",
    de: "z.B. Deutsche Bank, STC Pay...",
    hi: "उदा: स्टेट बैंक, STC Pay...",
    es: "Ej: Banco Santander, STC Pay..."
  },
  bankAccountLabel: {
    ar: "رقم الحساب أو جوال المحفظة",
    en: "Account Number or Mobile Wallet",
    fr: "Numéro de compte / Portefeuille mobile",
    de: "Kontonummer oder Handy-Nummer",
    hi: "बैंक खाता / मोबाइल वॉलेट नंबर",
    es: "Número de cuenta o billetera móvil"
  },
  bankAccountPlaceholder: {
    ar: "رقم الحساب البنكي...",
    en: "Bank account number...",
    fr: "Numéro de compte bancaire...",
    de: "Kontonummer...",
    hi: "बैंक खाता संख्या...",
    es: "Número de cuenta bancaria..."
  },
  ibanLabel: {
    ar: "رقم الآيبان IBAN",
    en: "IBAN number",
    fr: "Numéro IBAN",
    de: "IBAN-Nummer",
    hi: "आईबीएएन (IBAN) नंबर",
    es: "Número IBAN"
  },
  ibanPlaceholder: {
    ar: "رمز الآيبان الدولي يبدأ بـ SA...",
    en: "International IBAN code starting with SA...",
    fr: "Code IBAN commençant par FR...",
    de: "IBAN beginnend mit DE...",
    hi: "आईबीएएन कोड जो SA से शुरू होता है...",
    es: "Código IBAN que comienza con ES..."
  },
  paymentInstructionsLabel: {
    ar: "تعليقات وإرشادات الدفع للعميل",
    en: "Payment comments and instructions",
    fr: "Commentaires et instructions de paiement",
    de: "Zahlungsanweisungen und Kommentare",
    hi: "भुगतान टिप्पणियाँ और निर्देश",
    es: "Instrucciones y comentarios de pago"
  },
  paymentInstructionsPlaceholder: {
    ar: "تعليمات الدفع...",
    en: "Payment instructions...",
    fr: "Instructions de paiement...",
    de: "Zahlungsanweisungen...",
    hi: "भुगतान निर्देश...",
    es: "Instrucciones de pago..."
  },
  browseMenuTooltip: {
    ar: "تصفح القائمة",
    en: "Browse menu",
    fr: "Parcourir le menu",
    de: "Menü durchsuchen",
    hi: "मेनू ब्राउज़ करें",
    es: "Navegar por el menú"
  },
  otherItems: {
    ar: "أصناف أخرى",
    en: "other items",
    fr: "autres articles",
    de: "weitere Artikel",
    hi: "अन्य आइटम",
    es: "otros artículos"
  }
};

export default function App() {
  const [loading, setLoading] = useState(true);

  // Active multi-language support (English, Arabic, French, German, Hindi, Spanish)
  const [currentLang, setCurrentLang] = useState<LanguageCode>("ar");

  // Global Multi-Tenant accounts
  const [accounts, setAccounts] = useState<Record<string, Account>>({});
  const [currentTenant, setCurrentTenant] = useState<string | null>(null);
  const stateTenantRef = useRef<string | null>(null);

  const activeAccount = useMemo(() => {
    if (!currentTenant) return null;
    const list = Object.values(accounts) as Account[];
    const cleanTenant = String(currentTenant).replace(/\D/g, "");
    return list.find((a) => {
      if (!a) return false;
      const aTenant = String(a.tenantId || "").replace(/\D/g, "");
      const aPhone = String(a.phone || "").replace(/\D/g, "");
      return (
        a.tenantId === currentTenant ||
        a.phone === currentTenant ||
        (cleanTenant && aTenant && (aTenant === cleanTenant || aTenant.endsWith(cleanTenant.slice(-8)) || cleanTenant.endsWith(aTenant.slice(-8)))) ||
        (cleanTenant && aPhone && (aPhone === cleanTenant || aPhone.endsWith(cleanTenant.slice(-8)) || cleanTenant.endsWith(aPhone.slice(-8))))
      );
    }) || accounts[currentTenant] || null;
  }, [accounts, currentTenant]);

  const isStoreSubscribed = Boolean(
    activeAccount?.isSubscribed ||
    activeAccount?.tier === "lifetime" ||
    activeAccount?.tier === "yearly" ||
    activeAccount?.subscriptionExpiresAt === "lifetime" ||
    activeAccount?.subscriptionStatus === "active" ||
    (activeAccount?.trialEndDate && new Date(activeAccount.trialEndDate).getTime() > Date.now())
  );

  const isStoreLifetime = Boolean(
    activeAccount?.tier === "lifetime" ||
    activeAccount?.subscriptionExpiresAt === "lifetime" ||
    (activeAccount?.trialEndDate && (new Date(activeAccount.trialEndDate).getTime() - Date.now() > 5 * 365 * 24 * 60 * 60 * 1000))
  );

  // Active page view
  const [activePage, setActivePage] = useState<string>("pos");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [paymentsInitialTab, setPaymentsInitialTab] = useState<string>("ai_insights");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isCompactHeight, setIsCompactHeight] = useState(false);
  const [forcePrivacyModal, setForcePrivacyModal] = useState(false);

  // Current states (Per Tenant, loaded on login)
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [suspended, setSuspended] = useState<SuspendedInvoice[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendance, setAttendance] = useState<AttendanceLog[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<PurchaseOrder[]>([]);
  const [transactions, setTransactions] = useState<CashTransaction[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [customReports, setCustomReports] = useState<AppNotification[]>([]);
  const [settings, setSettings] = useState<Settings>({
    taxRate: 15,
    storeName: "متجري",
    vatNum: "300000000000003",
    cashierName: "المسؤول",
    address: "المملكة العربية السعودية",
    lowStockAlert: 5,
    storeType: "أخرى",
    allowNegStock: false,
    currency: "ر.س",
    priceIncludesTax: true,
  });

  // Sidebar customizations
  const [customNavLabels, setCustomNavLabels] = useState<Record<string, { icon: string; name: string }>>({});
  const [selectedStickers, setSelectedStickers] = useState<string[]>([]);

  // Active POS cart
  const [invoice, setInvoice] = useState<InvoiceItem[]>([]);

  // Modal displays
  const [isAdminOpen, setIsAdminOpen] = useState(() => {
    try {
      return safeStorage.getItem("nx_active_tenant") === "01003444138";
    } catch {
      return false;
    }
  });
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [activeReceiptSale, setActiveReceiptSale] = useState<Sale | null>(null);
  const [receiptAutoPrint, setReceiptAutoPrint] = useState(false);
  const [isBtPrinterModalOpen, setIsBtPrinterModalOpen] = useState(false);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [backupSuccessToast, setBackupSuccessToast] = useState<string | null>(null);
  const [isExitModalOpen, setIsExitModalOpen] = useState(false);

  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [seenNotificationIds, setSeenNotificationIds] = useState<string[]>(() => {
    try {
      const activeTenant = safeStorage.getItem("nx_active_tenant") || "500000000";
      const saved = safeStorage.getItem(`nx_t${activeTenant}_seen_notifications`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const activeTenant = safeStorage.getItem("nx_active_tenant") || "500000000";
      safeStorage.setItem(`nx_t${activeTenant}_seen_notifications`, JSON.stringify(seenNotificationIds));
    } catch (e) {
      console.warn("Failed to save seen notification IDs:", e);
    }
  }, [seenNotificationIds]);

  // Strict Secure Database Wipe Modal State
  const [showWipeDbModal, setShowWipeDbModal] = useState(false);
  const [wipeConfirmationWord, setWipeConfirmationWord] = useState("");

  // Custom Confirm modal state replacing default browser blocking windows
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    confirmText?: string;
    cancelText?: string;
    isDanger?: boolean;
  } | null>(null);

  const showConfirm = (options: {
    title: string;
    message: string;
    onConfirm: () => void;
    confirmText?: string;
    cancelText?: string;
    isDanger?: boolean;
  }) => {
    setConfirmModal({
      isOpen: true,
      ...options
    });
  };

  // Subscription SaaS secure Stripe connection
  const [isSubscribingSim, setIsSubscribingSim] = useState(false);
  const [upgradeSuccess, setUpgradeSuccess] = useState(false);

  // 170 Global Country Selector Modal State
  const [isCountryModalOpen, setIsCountryModalOpen] = useState(false);

  const handleSelectCountry = (country: CountryConfig) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.frequency.setValueAtTime(700, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.12);
    } catch (_) {}

    const targetLang = getCountryLanguage(country);
    setCurrentLang(targetLang);

    setSettings(prev => ({
      ...prev,
      countryCode: country.code,
      countryNameAr: country.nameAr,
      countryNameEn: country.nameEn,
      currency: country.currency,
      taxRate: country.taxRate,
      address: country.nameAr,
      language: targetLang,
      taxAuthorityNameAr: country.taxAuthorityAr,
      taxAuthorityNameEn: country.taxAuthorityEn,
      paymentGatewayNameAr: country.paymentGatewayAr,
      paymentGatewayNameEn: country.paymentGatewayEn
    }));

    const isAr = targetLang === "ar";
    const notice: AppNotification = {
      id: "loc-" + Date.now(),
      type: "success",
      title: isAr ? `✅ تم توطين النظام لـ ${country.nameAr}` : `✅ System Localized to ${country.nameEn}`,
      message: isAr 
        ? `تم تعديل العملة إلى (${country.currency})، الضريبة إلى (${country.taxRate}%) وتغيير لغة النظام لتناسب الدولة تلقائياً.`
        : `Currency changed to (${country.currencyEn || country.currency}), VAT to (${country.taxRate}%) and system language updated automatically.`,
      timestamp: new Date().toLocaleTimeString(),
      icon: "Sparkles"
    };
    setCustomReports(prev => [notice, ...prev]);
  };

  const handleActivateSubscription = async (planId: string = "smart", isYearly: boolean = false) => {
    if (!currentTenant) return;
    setIsSubscribingSim(true);
    
    try {
      const response = await robustFetch("/api/stripe/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          planId,
          isYearly,
          tenantId: currentTenant
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to create checkout session");
      }

      const data = await response.json();
      if (data.url) {
        // Redirect browser to the secure Stripe Checkout gateway
        window.location.href = data.url;
      } else {
        throw new Error("Activation URL not returned by payment server node");
      }
    } catch (err: any) {
      console.error("Stripe activation error:", err);
      alert(
        currentLang === "ar"
          ? `❌ فشل الاتصال ببوابة الدفع: ${err.message || "خطأ غير متوقع"}. يرجى التحقق من قيم ومفاتيح الربط بملف الإعدادات.`
          : `❌ Failed to connect to Stripe: ${err.message || "Unexpected error"}. Please review integration parameters.`
      );
    } finally {
      setIsSubscribingSim(false);
    }
  };

  const getTrialDaysRemaining = () => {
    const activeAcc = (Object.values(accounts) as Account[]).find((a) => a.tenantId === currentTenant);
    if (!activeAcc) return 0;
    if (activeAcc.isSubscribed) return 0;
    const end = new Date(activeAcc.trialEndDate).getTime();
    const diff = end - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  // Backdoor Secret Activations for general manager panel to prevent tampering
  const [logoClicks, setLogoClicks] = useState(0);

  const handleLogoClick = () => {
    // Only super manager (01003444138) can open admin panel
    if (currentTenant !== "01003444138") return;
    if (settings.stealthAdminMode) return;
    setLogoClicks((prev) => {
      const next = prev + 1;
      if (next >= 5) {
        setIsAdminOpen(true);
        return 0;
      }
      return next;
    });
  };

  // Safe checks for URL parameters to open general manager securely, strictly restricted to manager tenant
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("admin") === "true" || params.get("manager") === "true" || params.has("adminpanel")) {
      const activeTenant = safeStorage.getItem("nx_active_tenant");
      if (activeTenant === "01003444138") {
        setIsAdminOpen(true);
      }
      // Clean query search parameters so clerks cannot see them in URL history
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [currentTenant]);

  // Handling redirection returns from Stripe Checkout
  useEffect(() => {
    const checkStripeSuccess = async () => {
      const params = new URLSearchParams(window.location.search);
      const isSuccess = params.get("stripe_success") === "true";
      const sessionId = params.get("session_id");
      const tenantId = params.get("tenant_id");
      const planId = params.get("plan_id");
      const isYearly = params.get("is_yearly") === "true";

      if (isSuccess && sessionId && tenantId) {
        try {
          console.log(`Verifying checkout session ${sessionId} for tenant ${tenantId}...`);
          const res = await robustFetch(`/api/stripe/verify-session?session_id=${sessionId}&tenant_id=${tenantId}&plan_id=${planId || "monthly"}`);
          
          if (!res.ok) {
            throw new Error(`Verification service returned status ${res.status}`);
          }
          
          const verification = await res.json();

          if (verification.success && verification.status === "paid") {
            // Locate accounts to upgrade
            const savedAccStr = localStorage.getItem("accounts") || "{}";
            const currentAccounts = JSON.parse(savedAccStr);
            
            // Find account key by tenantId
            const accountPhone = Object.keys(currentAccounts).find(
              (key) => currentAccounts[key].tenantId === tenantId
            );

            if (accountPhone) {
              const prevAcc = currentAccounts[accountPhone];
              const now = Date.now();
              
              let duration = 30 * 24 * 60 * 60 * 1000; // default monthly
              if (planId === "yearly") {
                duration = 365 * 24 * 60 * 60 * 1000;
              } else if (planId === "lifetime") {
                duration = 100 * 365 * 24 * 60 * 60 * 1000; // 100 years for lifetime
              } else if (isYearly) {
                duration = 365 * 24 * 60 * 60 * 1000;
              }

              const expirationDate = new Date(now + duration).toISOString();

              const updatedAcc = {
                ...prevAcc,
                isSubscribed: true,
                subscriptionPlanId: planId || "monthly",
                subscriptionExpiresAt: expirationDate
              };

              const newAccounts = {
                ...currentAccounts,
                [accountPhone]: updatedAcc
              };

              // Persist state
              setAccounts(newAccounts);
              localStorage.setItem("accounts", JSON.stringify(newAccounts));

              // Clean URL completely
              window.history.replaceState({}, document.title, window.location.pathname);

              const planNameAr = 
                planId === "lifetime" ? "مدى الحياة للأبد" :
                planId === "yearly" ? "الاشتراك السنوي التوفيري" :
                "الاشتراك الشهري الميسر";

              // Launch celebrating confirmation dialog
              alert(
                currentLang === "ar"
                  ? `🎉 تهانينا! تم تفعيل اشتراكك بنجاح في باقة [${planNameAr}] حتى تاريخ: ${planId === 'lifetime' ? 'صلاحية غير محدودة (مدى الحياة)' : new Date(expirationDate).toLocaleDateString("ar-SA")}. شكراً لثقتك بنا!`
                  : `🎉 Congratulations! Your subscription for package [${planId || "monthly"}] is now active! Thank you for choosing BARQ CASHIER!`
              );
              
              // Direct navigation to home POS workspace
              setActivePage("pos");
            }
          } else {
            console.warn("Stripe verification unsuccessful:", verification.message);
          }
        } catch (error) {
          console.error("Failed to verify Stripe checkout:", error);
        }
      }
    };

    checkStripeSuccess();
  }, [currentLang]);

  // Monitor layout width and viewport heights for complete responsiveness & auto scroll toggles
  useEffect(() => {
    const handleSizing = () => {
      const isCompactW = window.innerWidth < 1024;
      const isCompactH = window.innerHeight < 780;
      setIsCompactHeight(isCompactW || isCompactH);
      
      // Auto-collapse navigation drawer on tablets and mobile screens
      if (isCompactW) {
        setSidebarCollapsed(true);
      }
    };
    handleSizing(); // run on load
    window.addEventListener("resize", handleSizing);
    return () => window.removeEventListener("resize", handleSizing);
  }, []);

  useEffect(() => {
    const handleAdminKeys = (e: KeyboardEvent) => {
      // Strictly restrict shortcuts to the general manager account (01003444138)
      if (currentTenant !== "01003444138") return;

      // If stealth mode is off, allow old backdoor shortcut Ctrl + Shift + A
      if (!settings.stealthAdminMode) {
        if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "a") {
          e.preventDefault();
          setIsAdminOpen(true);
        }
      }

      // Ultimate secure backdoor shortcut (Ctrl + Shift + Alt + M)
      if (e.ctrlKey && e.shiftKey && e.altKey && e.key.toLowerCase() === "m") {
        e.preventDefault();
        setIsAdminOpen(true);
      }
    };
    window.addEventListener("keydown", handleAdminKeys);
    return () => window.removeEventListener("keydown", handleAdminKeys);
  }, [settings.stealthAdminMode, currentTenant]);

  // Running digital clock synchronized with store timezone & date/time preferences
  const [currentTime, setCurrentTime] = useState("");
  const [currentDate, setCurrentDate] = useState("");

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(formatStoreTimeOnly(now, settings, currentLang));
      setCurrentDate(formatStoreDateOnly(now, settings, currentLang));
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, [settings.timezone, settings.timeOffsetHours, settings.dateFormatType, settings.timeFormatType, currentLang]);

  // Unified Dynamic Notifications System
  const notifications = useMemo(() => {
    interface AppNotification {
      id: string;
      type: "warning" | "info" | "success" | "danger";
      title: string;
      message: string;
      timestamp: string;
      icon: string;
    }
    const list: AppNotification[] = [];

    // 1. Low Stock Products
    const lowStockProds = products.filter(p => !p.is_deleted && p.qty <= (p.minQty !== undefined && p.minQty !== null && !isNaN(p.minQty) ? p.minQty : 5));
    lowStockProds.forEach(p => {
      list.push({
        id: `low-stock-${p.id}`,
        type: p.qty === 0 ? "danger" : "warning",
        title: p.qty === 0 ? (currentLang === "ar" ? "نفاد المخزون!" : "Out of stock!") : (currentLang === "ar" ? "تنبيه كمية منخفضة" : "Low Stock Alert"),
        message: p.qty === 0 
          ? (currentLang === "ar" ? `المنتج "${p.name}" نفد تماماً من المخزن.` : `Product "${p.name}" is completely out of stock.`)
          : (currentLang === "ar" ? `المنتج "${p.name}" قارب على النفاد. الكمية الحالية: ${p.qty}` : `Product "${p.name}" is running low. Current Qty: ${p.qty}`),
        timestamp: currentLang === "ar" ? "تحديث مباشر" : "Live update",
        icon: "AlertTriangle"
      });
    });

    // 2. Expiry warning
    const todayStr = new Date().toISOString().split("T")[0];
    const todayTime = new Date(todayStr).getTime();
    products.forEach(p => {
      if (!p.is_deleted && p.expiryDate) {
        const expTime = new Date(p.expiryDate).getTime();
        const diffDays = Math.ceil((expTime - todayTime) / (1000 * 60 * 60 * 24));
        if (diffDays <= 0) {
          list.push({
            id: `expiry-expired-${p.id}`,
            type: "danger",
            title: currentLang === "ar" ? "منتج منتهي الصلاحية!" : "Expired product!",
            message: currentLang === "ar" ? `المنتج "${p.name}" انتهت صلاحيته في تاريخ ${p.expiryDate}.` : `Product "${p.name}" expired on ${p.expiryDate}.`,
            timestamp: currentLang === "ar" ? "تاريخ انتهاء متجاوز" : "Expired date",
            icon: "AlertTriangle"
          });
        } else if (diffDays <= (p.alertBeforeDays || 30)) {
          list.push({
            id: `expiry-warning-${p.id}`,
            type: "warning",
            title: currentLang === "ar" ? "قرب انتهاء الصلاحية" : "Expiry warning",
            message: currentLang === "ar" ? `المنتج "${p.name}" ستنتهي صلاحيته بعد ${diffDays} يوم (${p.expiryDate}).` : `Product "${p.name}" expires in ${diffDays} days (${p.expiryDate}).`,
            timestamp: currentLang === "ar" ? "تنبيه صلاحية" : "Expiry warning",
            icon: "Clock"
          });
        }
      }
    });

    // 3. Debts Overdue
    const activeDebts = debts.filter(d => d.status !== "paid");
    activeDebts.forEach(d => {
      const remaining = d.amount - d.paid;
      list.push({
        id: `debt-${d.id}`,
        type: "warning",
        title: currentLang === "ar" ? "مديونية مستحقة" : "Pending debt",
        message: currentLang === "ar" ? `مستحقات متبقية على ${d.debtorName} بقيمة ${remaining.toFixed(2)} ${settings.currency}` : `Remaining balance on ${d.debtorName}: ${remaining.toFixed(2)} ${settings.currency}`,
        timestamp: d.dueDate ? (currentLang === "ar" ? `تاريخ الاستحقاق: ${d.dueDate}` : `Due: ${d.dueDate}`) : (currentLang === "ar" ? "ذمم معلقة" : "Outstanding"),
        icon: "CircleDollarSign"
      });
    });

    // 4. Suspended Invoices
    suspended.forEach(s => {
      list.push({
        id: `suspended-${s.id}`,
        type: "info",
        title: currentLang === "ar" ? "فاتورة معلقة بانتظار السداد" : "Suspended invoice pending checkout",
        message: currentLang === "ar" ? `فاتورة معلقة للعميل ${s.customer || "عميل عام"} تحتوي على ${s.items.reduce((acc, i) => acc + i.qty, 0)} أصناف.` : `Suspended invoice for ${s.customer || "General"} with ${s.items.reduce((acc, i) => acc + i.qty, 0)} items.`,
        timestamp: currentLang === "ar" ? "مسودة انتظار" : "Pending draft",
        icon: "Clock"
      });
    });

    // 5. Unpaid Supplier Purchases
    const unpaidPurchases = purchases.filter(p => p.balance > 0);
    unpaidPurchases.forEach(p => {
      list.push({
        id: `purchase-${p.id}`,
        type: "warning",
        title: currentLang === "ar" ? "مستحقات توريد متبقية" : "Outstanding supplier balance",
        message: currentLang === "ar" ? `الفاتورة رقم ${p.num} للمورد ${p.suppName} متبقي منها ${p.balance.toFixed(2)} ${settings.currency}.` : `Invoice #${p.num} for supplier ${p.suppName} has remaining balance: ${p.balance.toFixed(2)} ${settings.currency}.`,
        timestamp: currentLang === "ar" ? `تاريخ التوريد: ${p.date}` : `Date: ${p.date}`,
        icon: "CircleDollarSign"
      });
    });

    // 6. Active Shift Handover Reminder (1 hour before expected shift handover or overdue)
    const activeShift = shifts.find(s => s.status === "open" || s.isOpen);
    if (activeShift && activeShift.expectedEndTime) {
      const endTimestamp = new Date(activeShift.expectedEndTime).getTime();
      const nowTimestamp = Date.now();
      const diffMinutes = Math.round((endTimestamp - nowTimestamp) / (1000 * 60));

      if (diffMinutes <= 60 && diffMinutes > 0) {
        list.unshift({
          id: `shift-handover-soon-${activeShift.id}`,
          type: "warning",
          title: currentLang === "ar" ? "⏰ اقتراب موعد تسليم الوردية" : "⏰ Shift Handover Approaching",
          message: currentLang === "ar" 
            ? `متبقي ${diffMinutes} دقيقة على موعد انتهاء وردية (${activeShift.cashierName || settings.cashierName}). يرجى الاستعداد لتسليم العهدة أو تمديد الوردية.`
            : `${diffMinutes} minutes remaining before shift handover for (${activeShift.cashierName || settings.cashierName}). Please prepare to close or extend.`,
          timestamp: currentLang === "ar" ? `الموعد: ${new Date(activeShift.expectedEndTime).toLocaleTimeString("ar-SA", { hour: '2-digit', minute: '2-digit' })}` : `End: ${new Date(activeShift.expectedEndTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
          icon: "Clock"
        });
      } else if (diffMinutes <= 0 && !activeShift.handoverAlertDismissed) {
        list.unshift({
          id: `shift-handover-overdue-${activeShift.id}`,
          type: "danger",
          title: currentLang === "ar" ? "🚨 حان موعد تسليم الوردية المالية" : "🚨 Shift Handover Time Reached",
          message: currentLang === "ar"
            ? `تجاوزت الوردية موعد التسليم المحدد (${new Date(activeShift.expectedEndTime).toLocaleTimeString("ar-SA", { hour: '2-digit', minute: '2-digit' })}). يرجى إغلاق الوردية وجرد النقدية بالدرج أو تمديدها.`
            : `Shift has passed expected handover time. Please reconcile cash drawer or extend shift.`,
          timestamp: currentLang === "ar" ? "حان موعد الإغلاق" : "Closing Time",
          icon: "AlertTriangle"
        });
      }
    }

    // 7. Prepend custom sent reports (End of Day & Comprehensive Month reports)
    return [...customReports, ...list];
  }, [products, debts, suspended, purchases, shifts, settings.currency, currentLang, customReports, currentTime]);

  const unreadNotificationsCount = useMemo(() => {
    return notifications.filter(n => !seenNotificationIds.includes(n.id)).length;
  }, [notifications, seenNotificationIds]);

  useEffect(() => {
    if (isNotificationsOpen) {
      setSeenNotificationIds(prev => {
        const allIds = notifications.map(n => n.id);
        const hasNew = allIds.some(id => !prev.includes(id));
        if (hasNew) {
          return allIds;
        }
        return prev;
      });
    }
  }, [notifications, isNotificationsOpen]);

  // High-fidelity digital chime sound synthesis (Web Audio API)
  const playChime = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(880, ctx.currentTime); // High pleasant A5 bell tone
      
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(1318.51, ctx.currentTime); // E6
      
      gainNode.gain.setValueAtTime(0, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
      
      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      osc1.start();
      osc2.start();
      
      osc1.stop(ctx.currentTime + 1.3);
      osc2.stop(ctx.currentTime + 1.3);
    } catch (err) {
      console.error("Failed to play chime sound", err);
    }
  };

  const prevNotificationsCount = useRef(notifications.length);

  useEffect(() => {
    if (notifications.length > prevNotificationsCount.current) {
      // Auto sound alert on new notifications!
      playChime();
    }
    prevNotificationsCount.current = notifications.length;
  }, [notifications.length]);

  // Helpers to fetch and store tenant segmented keys
  const getTenantKey = (key: string, tenantId: string) => `nx_t${tenantId}_${key}`;

  const loadTenantData = (tenantId: string) => {
    // Prevent any saves during state transition to protect against data corruption
    stateTenantRef.current = null;
    try {
      const get = <T,>(k: string, fb: T): T => {
        const val = safeStorage.getItem(getTenantKey(k, tenantId));
        return val ? JSON.parse(val) : fb;
      };

      setProducts(get("products", []));
      setSales(get("sales", []));
      setSuspended(get("suspended", []));
      setDebts(get("debts", []));
      setEmployees(get("employees", []));
      setAttendance(get("attendance", []));
      setSuppliers(get("suppliers", []));
      setPurchases(get("purchases", []));
      setTransactions(get("transactions", []));
      setShifts(get("shifts", []));
      setCustomReports(get("custom_reports", []));
      
      const savedAccounts = JSON.parse(safeStorage.getItem("accounts") || "{}");
      const accInfo = Object.values(savedAccounts).find((a: any) => a.tenantId === tenantId) as Account | undefined;

      const loadedSettings = get("settings", {
        taxRate: 15,
        storeName: accInfo ? accInfo.storeName : "متجري",
        vatNum: "300000000000003",
        cashierName: "المسؤول",
        address: "المملكة العربية السعودية",
        lowStockAlert: 5,
        storeType: accInfo ? accInfo.storeType : "أخرى",
        allowNegStock: false,
        currency: "ر.س",
        priceIncludesTax: true,
        language: "ar",
        bankName: "مصرف الراجحي",
        bankAccount: "1234567890",
        iban: "SA0000000000000000000000",
        paymentInstructions: "يرجى التحويل للحساب البنكي وإرسال صورة الإيصال للكاشير لتأكيد الطلب."
      });
      loadedSettings.priceIncludesTax = true;
      setSettings(loadedSettings);
      
      if (loadedSettings.language) {
        setCurrentLang(loadedSettings.language as LanguageCode);
      } else {
        setCurrentLang("ar");
      }

      setCustomNavLabels(get("customNavLabels", {}));
      setSelectedStickers(get("selectedStickers", []));

      // Reset active POS workspace
      setInvoice([]);

      // Mark load state complete after state updates flush
      setTimeout(() => {
        stateTenantRef.current = tenantId;
      }, 100);
    } catch (e) {
      console.error("Error loading tenant", e);
    }
  };

  const saveTenantData = (tenantId: string, updatedSettings?: Settings, updatedProds?: Product[]) => {
    try {
      const set = <T,>(k: string, val: T) => {
        safeStorage.setItem(getTenantKey(k, tenantId), JSON.stringify(val));
      };

      set("products", updatedProds || products);
      set("sales", sales);
      set("suspended", suspended);
      set("debts", debts);
      set("employees", employees);
      set("attendance", attendance);
      set("suppliers", suppliers);
      set("purchases", purchases);
      set("transactions", transactions);
      set("shifts", shifts);
      set("custom_reports", customReports);
      set("settings", updatedSettings || settings);
      set("customNavLabels", customNavLabels);
      set("selectedStickers", selectedStickers);
    } catch (e) {
      console.warn("Unable to saveLocal", e);
    }
  };

  // Trigger Local Storage synchronization on state revisions strictly belonging to active tenant
  useEffect(() => {
    if (currentTenant && stateTenantRef.current === currentTenant) {
      saveTenantData(currentTenant);
    }
  }, [sales, suspended, debts, employees, attendance, suppliers, purchases, transactions, shifts, customReports, customNavLabels, selectedStickers, settings, products]);

  // Initial Startup
  useEffect(() => {
    try {
      let savedAcc = safeStorage.getItem("accounts") || "{}";
      const parsed = JSON.parse(savedAcc);
      
      // Actively purge the demo account "500000000" if present on startup
      if (parsed["500000000"]) {
        delete parsed["500000000"];
      }

      // Ensure account 01026867554 with code 394979 is active for 1 full year
      if (!parsed["01026867554"] || parsed["01026867554"].code !== "394979") {
        parsed["01026867554"] = {
          phone: "01026867554",
          code: "394979",
          tenantId: "01026867554",
          storeName: "حساب متجر (01026867554)",
          storeType: "بقالة وتجزئة",
          createdAt: new Date().toISOString(),
          email: "pos01026867554@nexuspos.com",
          trialStartDate: new Date().toISOString(),
          trialEndDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
          isSubscribed: true,
          subscriptionStatus: "active",
          suspended: false
        };
      }

      safeStorage.setItem("accounts", JSON.stringify(parsed));
      savedAcc = JSON.stringify(parsed);

      const normalized: Record<string, Account> = {};
      Object.entries(parsed).forEach(([phone, acc]: [string, any]) => {
        const isLife = acc.tier === "lifetime" || acc.subscriptionExpiresAt === "lifetime";
        normalized[phone] = {
          ...acc,
          email: acc.email || `${acc.tenantId || "shop"}@nexuspos.com`,
          trialStartDate: acc.trialStartDate || acc.createdAt || new Date().toISOString(),
          trialEndDate: isLife 
            ? (acc.trialEndDate || new Date(Date.now() + 100 * 365 * 24 * 60 * 60 * 1000).toISOString())
            : (acc.trialEndDate || new Date(new Date(acc.createdAt || Date.now()).getTime() + 15 * 24 * 60 * 60 * 1000).toISOString()),
          isSubscribed: isLife ? true : (typeof acc.isSubscribed === "boolean" ? acc.isSubscribed : false),
          tier: isLife ? "lifetime" : acc.tier,
          subscriptionExpiresAt: isLife ? "lifetime" : acc.subscriptionExpiresAt,
          suspended: typeof acc.suspended === "boolean" ? acc.suspended : false
        };
      });
      setAccounts(normalized);

      // Immediately pull fresh accounts from server database for all stores
      robustFetch("/api/auth/all-accounts")
        .then(res => res.json())
        .then(data => {
          if (data.success && data.accounts) {
            setAccounts(prev => ({ ...prev, ...data.accounts }));
            safeStorage.setItem("accounts", JSON.stringify({ ...normalized, ...data.accounts }));
          }
        })
        .catch(err => console.warn("Initial accounts sync fallback:", err));

      const activeTenant = safeStorage.getItem("nx_active_tenant");
      if (activeTenant) {
        setCurrentTenant(activeTenant);
        loadTenantData(activeTenant);
        
        // If the tenant is brand new or has no products, launch onboarding/welcome wizard
        const prodKey = `nx_t${activeTenant}_products`;
        const existing = safeStorage.getItem(prodKey);
        if (!existing || JSON.parse(existing).length === 0) {
          setOnboardingOpen(true);
        }
      }
    } catch (e) {
      console.warn("Setup fail", e);
    } finally {
      setLoading(false);
    }

    // Running clock
    const interval = setInterval(() => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
      setCurrentDate(now.toLocaleDateString("ar-SA", { weekday: "long", year: "numeric", month: "short", day: "numeric" }));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Periodic accounts sync from server database
  useEffect(() => {
    const fetchAllAccounts = async () => {
      try {
        const res = await robustFetch("/api/auth/all-accounts");
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.accounts) {
            setAccounts(data.accounts);
            safeStorage.setItem("accounts", JSON.stringify(data.accounts));
          }
        }
      } catch (err) {
        console.warn("Periodic accounts sync offline fallback:", err);
      }
    };

    fetchAllAccounts();
    const interval = setInterval(fetchAllAccounts, 20000);
    return () => clearInterval(interval);
  }, [currentTenant]);

  const handleLoginSuccess = (tenantId: string) => {
    safeStorage.setItem("nx_active_tenant", tenantId);
    location.reload();
  };

  // Synchronize Active Account Status with Server Database dynamically
  useEffect(() => {
    if (currentTenant) {
      const syncAccount = async () => {
        try {
          const res = await robustFetch("/api/auth/sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ tenantId: currentTenant })
          });
          if (res.ok) {
            const data = await res.json();
            if (data.success && data.account) {
              const updatedAccount = data.account;
              
              // Find the phone key of this account in local accounts list
              const savedAccStr = localStorage.getItem("accounts") || "{}";
              const currentAccounts = JSON.parse(savedAccStr);
              
              // Match by tenantId, phone or clean key
              const key = Object.keys(currentAccounts).find(k => 
                currentAccounts[k]?.tenantId === currentTenant ||
                currentAccounts[k]?.phone === currentTenant ||
                k === currentTenant
              ) || currentTenant;

              const merged = {
                ...(currentAccounts[key] || {}),
                ...updatedAccount
              };

              currentAccounts[key] = merged;
              if (updatedAccount.phone) {
                currentAccounts[updatedAccount.phone] = merged;
              }
              if (updatedAccount.tenantId) {
                currentAccounts[updatedAccount.tenantId] = merged;
              }
              localStorage.setItem("accounts", JSON.stringify(currentAccounts));
              setAccounts({ ...currentAccounts });
              console.log(`[SYNC SUCCESS] Synchronized tenant ${currentTenant} with server status: ${updatedAccount.subscriptionStatus} (tier: ${updatedAccount.tier})`);
            }
          }
        } catch (err) {
          console.warn("Could not sync account status with server (offline mode fallback):", err);
        }
      };
      
      syncAccount();
      
      // Setup background interval to poll state updates dynamically
      const syncInterval = setInterval(syncAccount, 20000);
      return () => clearInterval(syncInterval);
    }
  }, [currentTenant]);

  // Global Windows Desktop POS Keyboard Shortcuts Listener (F1, F2, F8, F9, F10, F12)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // F1: Quick switch to POS / New Sale
      if (e.key === "F1") {
        e.preventDefault();
        setActivePage("pos");
      }
      // F2: Focus Search in POS
      else if (e.key === "F2") {
        e.preventDefault();
        setActivePage("pos");
        setTimeout(() => {
          const searchEl = document.querySelector('input[placeholder*="بحث"]') as HTMLInputElement;
          if (searchEl) searchEl.focus();
        }, 100);
      }
      // F8: Debts / Customers
      else if (e.key === "F8") {
        e.preventDefault();
        setActivePage("debts");
      }
      // F9: Toggle Fullscreen
      else if (e.key === "F9") {
        e.preventDefault();
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen().catch(() => {});
        }
      }
      // F10: Shifts
      else if (e.key === "F10") {
        e.preventDefault();
        setActivePage("shifts");
      }
      // F12: Inventory / Products
      else if (e.key === "F12") {
        e.preventDefault();
        setActivePage("inventory");
      }
      // Escape: Close active dialogs/modals
      else if (e.key === "Escape") {
        setIsAdminOpen(false);
        setIsReceiptOpen(false);
        setIsBtPrinterModalOpen(false);
        setIsBackupModalOpen(false);
        setOnboardingOpen(false);
        setIsNotificationsOpen(false);
        setConfirmModal(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleRestoreBackup = (backup: StoreBackupData, mode: "replace" | "merge_products" = "replace") => {
    if (!currentTenant) {
      alert(currentLang === "ar" ? "يرجى تسجيل الدخول أولاً لتطبيق النسخة الاحتياطية." : "Please log in first.");
      return;
    }

    try {
      if (mode === "replace") {
        const nextProducts = backup.products || [];
        const nextSales = backup.sales || [];
        const nextSuspended = backup.suspended || [];
        const nextDebts = backup.debts || [];
        const nextEmployees = backup.employees || [];
        const nextAttendance = backup.attendance || [];
        const nextSuppliers = backup.suppliers || [];
        const nextPurchases = backup.purchases || [];
        const nextTransactions = backup.transactions || [];
        const nextShifts = backup.shifts || [];
        const nextCustomReports = backup.customReports || [];
        const nextSettings = backup.settings || settings;
        const nextCustomNavLabels = backup.customNavLabels || customNavLabels;
        const nextSelectedStickers = backup.selectedStickers || selectedStickers;

        setProducts(nextProducts);
        setSales(nextSales);
        setSuspended(nextSuspended);
        setDebts(nextDebts);
        setEmployees(nextEmployees);
        setAttendance(nextAttendance);
        setSuppliers(nextSuppliers);
        setPurchases(nextPurchases);
        setTransactions(nextTransactions);
        setShifts(nextShifts);
        setCustomReports(nextCustomReports);
        setSettings(nextSettings);
        setCustomNavLabels(nextCustomNavLabels);
        setSelectedStickers(nextSelectedStickers);

        if (nextSettings.language) {
          setCurrentLang(nextSettings.language as LanguageCode);
        }

        // Direct persistent write to storage for active tenant
        const set = <T,>(k: string, val: T) => {
          safeStorage.setItem(getTenantKey(k, currentTenant), JSON.stringify(val));
        };
        set("products", nextProducts);
        set("sales", nextSales);
        set("suspended", nextSuspended);
        set("debts", nextDebts);
        set("employees", nextEmployees);
        set("attendance", nextAttendance);
        set("suppliers", nextSuppliers);
        set("purchases", nextPurchases);
        set("transactions", nextTransactions);
        set("shifts", nextShifts);
        set("custom_reports", nextCustomReports);
        set("settings", nextSettings);
        set("customNavLabels", nextCustomNavLabels);
        set("selectedStickers", nextSelectedStickers);

        setBackupSuccessToast(
          currentLang === "ar"
            ? `✅ تم استرجاع وترحيل كامل البيانات بنجاح (${nextProducts.length} منتج، ${nextSales.length} حركة بيع، ${nextDebts.length} حساب دين/عميل)`
            : `✅ Successfully restored all data (${nextProducts.length} products, ${nextSales.length} sales)`
        );
      } else {
        // Merge products
        const existingBarcodes = new Set(products.map(p => p.barcode).filter(Boolean));
        let nextId = Math.max(0, ...products.map(p => p.id)) + 1;
        const newProductsToAdd = (backup.products || []).filter(p => !p.barcode || !existingBarcodes.has(p.barcode)).map(p => ({
          ...p,
          id: nextId++
        }));
        const mergedProds = [...products, ...newProductsToAdd];
        setProducts(mergedProds);
        safeStorage.setItem(getTenantKey("products", currentTenant), JSON.stringify(mergedProds));

        setBackupSuccessToast(
          currentLang === "ar"
            ? `✅ تم دمج المنتجات بنجاح (تمت إضافة ${newProductsToAdd.length} منتج جديد، الإجمالي: ${mergedProds.length})`
            : `✅ Products merged successfully (${newProductsToAdd.length} added, total: ${mergedProds.length})`
        );
      }

      setTimeout(() => {
        setBackupSuccessToast(null);
      }, 6000);
    } catch (e) {
      console.error("Failed to restore backup:", e);
      alert(currentLang === "ar" ? "حدث خطأ أثناء استعادة البيانات." : "Failed to restore backup.");
    }
  };

  const handleCreateAccount = (phone: string, email: string, code: string, storeName: string, storeType: string) => {
    const doLocalFallbackRegister = () => {
      console.log("Using local offline fallback for registration...");
      const nowStr = new Date().toISOString();
      const isYearly = code.trim().toLowerCase().replace(/[\s.-]/g, "") === "394979ss" || code.trim() === "394979 Ss" || code.trim() === "394979Ss";
      const durationMs = isYearly ? 365 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000;
      const trialEndDate = new Date(new Date().getTime() + durationMs).toISOString();
      
      const localAccount: Account = {
        phone,
        code,
        tenantId: phone,
        storeName,
        storeType: storeType || "نظام نقاط البيع Windows POS",
        createdAt: nowStr,
        email: email.trim().toLowerCase(),
        trialStartDate: nowStr,
        trialEndDate: trialEndDate,
        isSubscribed: isYearly,
        subscriptionStatus: isYearly ? "active" : "trialing",
        suspended: false
      };

      const updated = { ...accounts, [phone]: localAccount };
      localStorage.setItem("accounts", JSON.stringify(updated));
      localStorage.setItem("nx_active_tenant", phone);

      // Explicit initial seed variables setup
      const initialSettings: Settings = {
        taxRate: 15,
        storeName,
        vatNum: "300000000000003",
        cashierName: "المسؤول",
        address: "المنطقة الغربية، بجدة",
        lowStockAlert: 5,
        storeType,
        allowNegStock: false,
        currency: "ر.س",
        priceIncludesTax: true,
        bankName: "مصرف الراجحي",
        bankAccount: "1234567890",
        iban: "SA0000000000000000000000",
        paymentInstructions: "يرجى التحويل للحساب البنكي وإرسال صورة الإيصال للكاشير لتأكيد الطلب."
      };

      setProducts([]);
      setSales([]);
      setSuspended([]);
      setDebts([]);
      setEmployees([]);
      setAttendance([]);
      setSuppliers([]);
      setPurchases([]);
      setTransactions([]);
      setSettings(initialSettings);
      setCustomNavLabels({});
      setSelectedStickers([]);
      setInvoice([]);

      const tenantSet = (k: string, val: any) => {
        localStorage.setItem(getTenantKey(k, phone), JSON.stringify(val));
      };
      tenantSet("products", []);
      tenantSet("sales", []);
      tenantSet("suspended", []);
      tenantSet("debts", []);
      tenantSet("employees", []);
      tenantSet("attendance", []);
      tenantSet("suppliers", []);
      tenantSet("purchases", []);
      tenantSet("transactions", []);
      tenantSet("settings", initialSettings);
      tenantSet("customNavLabels", {});
      tenantSet("selectedStickers", []);

      location.reload();
    };

    robustFetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, email, code, storeName, storeType })
    })
      .then(async res => {
        if (!res.ok) {
          let errorMsg = "";
          try {
            const data = await res.json();
            errorMsg = data.error || data.message;
          } catch (e) {}

          if (res.status === 450) {
            throw new Error(errorMsg || "عذراً، هذا الرقم مسجل مسبقاً في قاعدة البيانات السحابية.");
          } else {
            throw new Error(errorMsg || `فشل الاتصال أو التسجيل بالسيرفر (كود الخطأ: ${res.status})`);
          }
        }
        return res.json();
      })
      .then(data => {
        if (!data.success || !data.account) {
          throw new Error(data.error || "خطأ غير معروف في السيرفر السحابي");
        }
        
        const acc = data.account;
        const tenantId = acc.tenantId;

        const updated = { ...accounts, [phone]: acc };
        localStorage.setItem("accounts", JSON.stringify(updated));

        // Instant switch setting to reload cleanly
        localStorage.setItem("nx_active_tenant", tenantId);
        
        // Explicit initial seed variables setup
        const initialSettings: Settings = {
          taxRate: 15,
          storeName,
          vatNum: "300000000000003",
          cashierName: "المسؤول",
          address: "المنطقة الغربية، بجدة",
          lowStockAlert: 5,
          storeType,
          allowNegStock: false,
          currency: "ر.س",
          priceIncludesTax: true,
          bankName: "مصرف الراجحي",
          bankAccount: "1234567890",
          iban: "SA0000000000000000000000",
          paymentInstructions: "يرجى التحويل للحساب البنكي وإرسال صورة الإيصال للكاشير لتأكيد الطلب."
        };

        setProducts([]);
        setSales([]);
        setSuspended([]);
        setDebts([]);
        setEmployees([]);
        setAttendance([]);
        setSuppliers([]);
        setPurchases([]);
        setTransactions([]);
        setSettings(initialSettings);
        setCustomNavLabels({});
        setSelectedStickers([]);
        setInvoice([]);

        // Directly initialize empty tenant storage securely to avoid React state racing
        const tenantSet = (k: string, val: any) => {
          localStorage.setItem(getTenantKey(k, tenantId), JSON.stringify(val));
        };
        tenantSet("products", []);
        tenantSet("sales", []);
        tenantSet("suspended", []);
        tenantSet("debts", []);
        tenantSet("employees", []);
        tenantSet("attendance", []);
        tenantSet("suppliers", []);
        tenantSet("purchases", []);
        tenantSet("transactions", []);
        tenantSet("settings", initialSettings);
        tenantSet("customNavLabels", {});
        tenantSet("selectedStickers", []);

        location.reload();
      })
      .catch((err: any) => {
        console.warn("Register fetch failed, falling back to local database:", err);
        doLocalFallbackRegister();
      });
  };

  const handleOnboardingComplete = (
    chosenProducts: any[], 
    startInProductionMode: boolean, 
    selectedCountry?: CountryConfig,
    hasWeightedProducts?: boolean
  ) => {
    if (!currentTenant) return;
    
    let updatedSettings: Settings = {
      ...(selectedCountry ? {
        ...settings,
        countryCode: selectedCountry.code,
        countryNameAr: selectedCountry.nameAr,
        countryNameEn: selectedCountry.nameEn,
        currency: selectedCountry.currency,
        taxRate: selectedCountry.taxRate,
        address: selectedCountry.nameAr,
        taxAuthorityNameAr: selectedCountry.taxAuthorityAr,
        taxAuthorityNameEn: selectedCountry.taxAuthorityEn,
        paymentGatewayNameAr: selectedCountry.paymentGatewayAr,
        paymentGatewayNameEn: selectedCountry.paymentGatewayEn
      } : settings),
      hasWeightedProducts: !!hasWeightedProducts
    };

    setSettings(updatedSettings);

    let finalProductsList = [...chosenProducts];
    // If weighted products enabled and user chose empty start, provide starter weighted sample items if desired
    if (hasWeightedProducts && finalProductsList.length === 0) {
      finalProductsList = [
        { name: "طماطم بلدي طازج", category: "خضار وفواكه", emoji: "🍅", price: 6.50, cost: 4.00, qty: 100, isWeighted: true, unit: "kg", barcode: "200001000000" },
        { name: "خيار مزارع طازج", category: "خضار وفواكه", emoji: "🥒", price: 5.00, cost: 3.20, qty: 80, isWeighted: true, unit: "kg", barcode: "200002000000" },
        { name: "تفاح أحمر سكري", category: "خضار وفواكه", emoji: "🍎", price: 9.50, cost: 6.50, qty: 50, isWeighted: true, unit: "kg", barcode: "200003000000" },
        { name: "موز فلبيني درجة أولى", category: "خضار وفواكه", emoji: "🍌", price: 7.00, cost: 4.80, qty: 75, isWeighted: true, unit: "kg", barcode: "200004000000" },
        { name: "برتقال عصير مصري", category: "خضار وفواكه", emoji: "🍊", price: 6.00, cost: 3.80, qty: 60, isWeighted: true, unit: "kg", barcode: "200005000000" },
        { name: "لحم عجل طازج بالعظم", category: "لحوم ودواجن", emoji: "🥩", price: 65.00, cost: 52.00, qty: 30, isWeighted: true, unit: "kg", barcode: "200006000000" },
        { name: "مكسرات مشكلة فاخرة", category: "محامص ومكسرات", emoji: "🥜", price: 48.00, cost: 36.00, qty: 25, isWeighted: true, unit: "kg", barcode: "200007000000" },
        { name: "بن قهوة برازيلي محمص", category: "محامص وبن", emoji: "☕", price: 55.00, cost: 38.00, qty: 20, isWeighted: true, unit: "kg", barcode: "200008000000" },
      ];
    }
    
    const mapped: Product[] = finalProductsList.map((p, idx) => ({
      id: idx + 1,
      name: p.name,
      barcode: p.barcode || String(100000 + idx + 1),
      category: p.category || (p.isWeighted ? "خضار وفواكه" : "عام"),
      emoji: p.emoji || (p.isWeighted ? "⚖️" : "📦"),
      price: p.price,
      cost: p.cost || 0,
      qty: p.qty,
      minQty: 5,
      isWeighted: p.isWeighted || false,
      unit: p.unit || (p.isWeighted ? "kg" : "piece")
    }));

    const set = (k: string, val: any) => {
      localStorage.setItem(getTenantKey(k, currentTenant), JSON.stringify(val));
    };

    setProducts(mapped);

    if (startInProductionMode) {
      setSales([]);
      setSuspended([]);
      setDebts([]);
      setEmployees([]);
      setAttendance([]);
      setSuppliers([]);
      setPurchases([]);
      setTransactions([]);

      // Save arrays empty directly in localStorage to bypass state-updating latency
      set("products", mapped);
      set("sales", []);
      set("suspended", []);
      set("debts", []);
      set("employees", []);
      set("attendance", []);
      set("suppliers", []);
      set("purchases", []);
      set("transactions", []);
      set("settings", updatedSettings);
    } else {
      set("products", mapped);
      set("settings", updatedSettings);
    }

    setOnboardingOpen(false);
  };

  const handleLogout = () => {
    // Open the Exit and Daily Closing summary modal to allow instant backup download
    setIsExitModalOpen(true);
  };

  const handleConfirmFinalExit = () => {
    safeStorage.removeItem("nx_active_tenant");
    setCurrentTenant(null);
    setInvoice([]);
    setIsExitModalOpen(false);
  };

  // Secure controls delete store
  const handleDeleteAccount = async (phone: string) => {
    const acc = accounts[phone];
    if (acc) {
      const updated = { ...accounts };
      delete updated[phone];
      setAccounts(updated);
      localStorage.setItem("accounts", JSON.stringify(updated));

      // Remove specific database storage chunks in the browser
      const prefix = `nx_t${acc.tenantId}_`;
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith(prefix)) localStorage.removeItem(k);
      });

      // Synchronize deletion permanently with the server-side database
      try {
        const res = await robustFetch("/api/auth/delete-account", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone })
        });
        if (res.ok) {
          console.log(`[DELETE AUTO SYNC] Store with phone ${phone} permanently removed from server DB`);
        } else {
          console.error("[DELETE AUTO SYNC ERROR] Failed to delete store from server registry");
        }
      } catch (err) {
        console.error("[DELETE AUTO SYNC ERROR] Server communication failed:", err);
      }
    }
  };

  // Unlock Attempts Lockout
  const handleUnlockAttempts = (phone: string) => {
    const secKey = `nx_sec_${phone}`;
    localStorage.removeItem(secKey);
  };

  const handleUpdateAccounts = async (updated: Record<string, Account>) => {
    setAccounts(updated);
    localStorage.setItem("accounts", JSON.stringify(updated));

    // Synchronize updates (like suspension/freezing, subscriptions, dates) permanently on the server-side database
    try {
      const res = await robustFetch("/api/auth/update-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accounts: updated })
      });
      if (res.ok) {
        console.log("[UPDATE AUTO SYNC] All store configurations and suspension states successfully saved to server DB");
      } else {
        console.error("[UPDATE AUTO SYNC ERROR] Failed to save store configurations to server registry");
      }
    } catch (err) {
      console.error("[UPDATE AUTO SYNC ERROR] Server communication failed:", err);
    }
  };

  // CART ADDITION METRIC PIPELINE - Optimized for instant mobile performance
  const sharedAudioCtxRef = useRef<AudioContext | null>(null);

  const playCashierBeep = () => {
    try {
      if (!sharedAudioCtxRef.current) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
          sharedAudioCtxRef.current = new AudioContextClass();
        }
      }
      const ctx = sharedAudioCtxRef.current;
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(1450, ctx.currentTime); // Crisp cashier scan pitch (1450 Hz)
      
      gain.gain.setValueAtTime(0.01, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.13);
    } catch (err) {
      console.warn("Audio Context beep error:", err);
    }
  };

  const handleAddToInvoice = (pId: number, customQty?: number, customUnit?: string) => {
    const p = products.find((x) => x.id === pId);
    if (!p) return;

    const existIdx = invoice.findIndex((item) => item.id === pId);
    const addedQty = customQty !== undefined ? customQty : 1;
    const currentCartQty = existIdx >= 0 ? invoice[existIdx].qty : 0;
    const targetQty = existIdx >= 0 ? Number((currentCartQty + addedQty).toFixed(3)) : addedQty;

    // Instant local stock validation (0ms latency)
    if (p.qty <= 0 && !settings.allowNegStock) {
      alert(`⚠️ عذراً! لا يمكن إضافة المنتج '${p.name}' إلى السلة بسبب نفاد كمية المخزون بالكامل (المخزون الحالي: 0).`);
      return;
    }
    if (!settings.allowNegStock && targetQty > p.qty) {
      alert(`⚠️ التجاوز ممنوع! الكمية المطلوبة الكلية (${targetQty}) تفوق الكمية المتاحة حالياً بالمستودع (${p.qty}) لـ '${p.name}'.`);
      return;
    }

    // Play crisp cashier barcode scan sound asynchronously
    setTimeout(playCashierBeep, 0);

    const isWeighted = p.isWeighted || false;
    const unit = customUnit || p.unit || (isWeighted ? "kg" : "piece");

    // Instant state update for 60fps mobile responsiveness
    if (existIdx >= 0) {
      setInvoice((prevInvoice) => {
        const updated = [...prevInvoice];
        const newQty = customQty !== undefined ? Number((updated[existIdx].qty + customQty).toFixed(3)) : Number((updated[existIdx].qty + 1).toFixed(3));
        updated[existIdx] = { 
          ...updated[existIdx], 
          qty: newQty,
          isWeighted,
          unit
        };
        return updated;
      });
    } else {
      setInvoice((prevInvoice) => [
        ...prevInvoice,
        {
          id: p.id,
          name: p.name,
          emoji: p.emoji || "📦",
          price: p.price,
          qty: addedQty,
          maxQty: p.qty,
          taxRate: p.taxRate,
          taxClassId: p.taxClassId,
          isWeighted,
          unit
        }
      ]);
    }
  };

  const handleChQty = (index: number, delta: number) => {
    const item = invoice[index];
    if (!item) return;

    const p = products.find((x) => x.id === item.id);
    const rawNext = item.qty + delta;
    const nextQty = Number(rawNext.toFixed(3));
    if (nextQty <= 0) {
      handleRemoveItem(index);
      return;
    }

    if (p && !settings.allowNegStock && nextQty > p.qty) {
      alert(`⚠️ التجاوز ممنوع! الكمية المطلوبة الكلية (${nextQty}) تفوق الكمية المتاحة حالياً بالمستودع (${p.qty}) لـ '${p.name}'.`);
      return;
    }

    setInvoice((prevInvoice) => {
      const updated = [...prevInvoice];
      if (updated[index]) {
        updated[index] = { ...updated[index], qty: nextQty };
      }
      return updated;
    });
  };

  const handleRemoveItem = (index: number) => {
    const updated = [...invoice];
    updated.splice(index, 1);
    setInvoice(updated);
  };

  // FINALIZE CHECKOUT SALE
  const handleCheckoutSubmit = (customer: string, method: string, discPct: number, extraAmt: number, customerVat?: string, customerOrg?: string, paidAmount?: number, changeAmount?: number) => {
    if (!currentTenant) return;

    // Recalculability
    let totTax = 0;
    let totSub = 0; // subtotal excluding tax / before tax
    let rawSub = 0; // subtotal of item prices directly

    invoice.forEach((item) => {
      const lineTotal = item.price * item.qty;
      const lineAfterDisc = lineTotal * (1 - discPct / 100);

      let rate = settings.taxRate;
      if (item.taxRate !== undefined) {
        rate = item.taxRate;
      } else if (item.taxClassId) {
        const tc = DEFAULT_TAX_CLASSES.find((x) => x.id === item.taxClassId);
        if (tc) rate = tc.rate;
      }

      rawSub += lineTotal;
      if (settings.priceIncludesTax) {
        const base = lineAfterDisc / (1 + rate / 100);
        totSub += base;
        totTax += lineAfterDisc - base;
      } else {
        totSub += lineAfterDisc;
        totTax += lineAfterDisc * (rate / 100);
      }
    });

    const discAmt = rawSub * (discPct / 100);
    const finalTotal = settings.priceIncludesTax 
      ? (rawSub - discAmt) + extraAmt 
      : totSub + totTax + extraAmt;

    // Find active shift if any
    const activeShift = shifts.find((s) => s.isOpen && s.status === "open");

    // Calculate sequential invoice number starting from 1 with every shift
    let invoiceSeq = 1;
    if (activeShift) {
      const currentShiftSales = sales.filter((s) => s.shiftId === activeShift.id);
      invoiceSeq = currentShiftSales.length + 1;
    } else {
      invoiceSeq = sales.length + 1;
    }

    const invoiceNum = `${invoiceSeq}`;

    const payout: Sale = {
      num: invoiceNum,
      customer,
      customerVat,
      customerOrg,
      method,
      items: [...invoice],
      sub: totSub,
      disc: discAmt,
      tax: totTax,
      extra: extraAmt,
      total: finalTotal,
      date: new Date().toISOString(),
      cashier: settings.cashierName,
      paidAmount,
      changeAmount,
      shiftId: activeShift?.id
    };

    // Deduct inventory quantities
    const updatedProds = products.map((p) => {
      const item = invoice.find((x) => x.id === p.id);
      if (item) {
        return { ...p, qty: Math.max(0, p.qty - item.qty) };
      }
      return p;
    });

    setProducts(updatedProds);
    const updatedSales = [...sales, payout];
    setSales(updatedSales);
    setInvoice([]);

    // Record cash in ledger
    const isBankPayment = method === "card" || method === "transfer";
    const paymentDesc = method === "card" ? " (شبكة/مدى)" : method === "transfer" ? " (تحويل بنكي سحابي)" : method === "mixed" ? " (مختلط)" : " (نقداً)";

    const updatedTrans = [
      ...transactions,
      {
        id: Date.now(),
        type: "in" as const,
        desc: `مبيعات الفاتورة ${invoiceNum} للعميل ${customer}${paymentDesc}`,
        amount: finalTotal,
        date: new Date().toISOString().slice(0, 10),
        paymentMethod: method as any,
        isBank: isBankPayment,
        cashier: settings.cashierName || "كاشير النظام",
        shiftId: activeShift?.id
      }
    ];
    setTransactions(updatedTrans);

    saveTenantData(currentTenant, settings, updatedProds);

    // Auto open receipt modal for premium hands-free cashier experience
    setActiveReceiptSale(payout);
    setIsReceiptOpen(true);
  };

  const handlePrintPreview = (customer: string, discPct: number, extraAmt: number, customerVat?: string, customerOrg?: string, paidAmount?: number, changeAmount?: number) => {
    let totTax = 0;
    let totSub = 0; // subtotal excluding tax / before tax
    let rawSub = 0; // subtotal of item prices directly

    invoice.forEach((item) => {
      const lineTotal = item.price * item.qty;
      const lineAfterDisc = lineTotal * (1 - discPct / 100);

      let rate = settings.taxRate;
      if (item.taxRate !== undefined) {
        rate = item.taxRate;
      } else if (item.taxClassId) {
        const tc = DEFAULT_TAX_CLASSES.find((x) => x.id === item.taxClassId);
        if (tc) rate = tc.rate;
      }

      rawSub += lineTotal;
      if (settings.priceIncludesTax) {
        const base = lineAfterDisc / (1 + rate / 100);
        totSub += base;
        totTax += lineAfterDisc - base;
      } else {
        totSub += lineAfterDisc;
        totTax += lineAfterDisc * (rate / 100);
      }
    });

    const discAmt = rawSub * (discPct / 100);
    const finalTotal = settings.priceIncludesTax 
      ? (rawSub - discAmt) + extraAmt 
      : totSub + totTax + extraAmt;

    const dummy: Sale = {
      num: "DRAFT-PREVIEW",
      customer,
      customerVat,
      customerOrg,
      method: "معاينة",
      items: [...invoice],
      sub: totSub,
      disc: discAmt,
      tax: totTax,
      extra: extraAmt,
      total: finalTotal,
      date: new Date().toISOString(),
      cashier: settings.cashierName,
      paidAmount,
      changeAmount
    };

    setActiveReceiptSale(dummy);
    setIsReceiptOpen(true);
  };

  const handleSuspendInvoice = (customer: string, discPct: number, extraAmt: number, customerVat?: string, customerOrg?: string) => {
    const draft: SuspendedInvoice = {
      id: Date.now(),
      customer,
      customerVat,
      customerOrg,
      items: [...invoice],
      disc: discPct,
      extra: extraAmt,
      date: new Date().toISOString()
    };

    setSuspended([...suspended, draft]);
    setInvoice([]);
    alert("⏸️ تم تعليق الفاتورة بنجاح في الحافظة المؤقتة.");
  };

  const handleRestoreSuspended = (draft: SuspendedInvoice) => {
    if (invoice.length > 0) {
      showConfirm({
        title: "خلط أو استبدال سلة المشتريات",
        message: "السلة الحالية تحتوي على أصناف نشطة بالفعل. هل تريد دمج محتويات السلة الحالية مع الفاتورة المسترجعة؟",
        confirmText: "نعم، دمج الأصناف",
        cancelText: "إلغاء الأمر",
        onConfirm: () => {
          setInvoice([...invoice, ...draft.items]);
          setSuspended(suspended.filter((x) => x.id !== draft.id));
          setActivePage("pos");
          alert("▶️ تم دمج واستئناف الفاتورة من المعلقات.");
        }
      });
      return;
    }
    setInvoice([...draft.items]);
    setSuspended(suspended.filter((x) => x.id !== draft.id));
    setActivePage("pos");
    alert("▶️ تم استئناف الفاتورة بنجاح في الكاشير.");
  };

  // SAVE PRODUCT INVENTORY
  const handleSaveProduct = (id: number | null, data: Partial<Product>) => {
    const formattedData = {
      ...data,
      barcode: data.barcode !== undefined ? normalizeBarcode(data.barcode) : data.barcode
    };
    if (id) {
      // Editing
      setProducts(products.map((p) => (p.id === id ? { ...p, ...formattedData } as Product : p)));
    } else {
      // Create new
      const nextId = products.length > 0 ? Math.max(...products.map((p) => p.id)) + 1 : 1;
      setProducts([...products, { id: nextId, ...formattedData } as Product]);
    }
  };

  // BULK EXCEL PRODUCTS IMPORT (UP TO 1,000+ PRODUCTS WITH INVENTORY MONEY VALUE)
  const handleBulkImportProducts = (imported: Product[], mode: "merge" | "replace") => {
    let finalProducts: Product[] = [];
    if (mode === "replace") {
      finalProducts = imported;
    } else {
      let nextId = products.length > 0 ? Math.max(...products.map(p => p.id || 0)) + 1 : 1;
      const updatedExisting = [...products];

      imported.forEach(newP => {
        const cleanBarcode = newP.barcode ? newP.barcode.trim() : "";
        const cleanName = newP.name ? newP.name.trim().toLowerCase() : "";

        // Find existing match by barcode OR by exact product name
        const matchIdx = updatedExisting.findIndex(p => {
          if (p.is_deleted) return false;
          const pBarcode = p.barcode ? p.barcode.trim() : "";
          const pName = p.name ? p.name.trim().toLowerCase() : "";
          return (cleanBarcode && pBarcode && cleanBarcode === pBarcode) || (cleanName && pName && cleanName === pName);
        });

        if (matchIdx !== -1) {
          const prev = updatedExisting[matchIdx];
          // If previous quantity was 0, set to new quantity; otherwise add new incoming quantity
          const updatedQty = (prev.qty === 0) ? newP.qty : (prev.qty + newP.qty);
          const isWeighed = newP.isWeighted || prev.isWeighted || false;
          updatedExisting[matchIdx] = {
            ...prev,
            barcode: (newP.barcode && !newP.barcode.startsWith("628") && prev.barcode?.startsWith("628")) 
              ? newP.barcode 
              : (newP.barcode || prev.barcode),
            name: newP.name || prev.name,
            price: newP.price > 0 ? newP.price : prev.price,
            cost: (newP.cost !== undefined && newP.cost > 0) ? newP.cost : (prev.cost || 0),
            qty: updatedQty,
            minQty: newP.minQty !== undefined ? newP.minQty : prev.minQty,
            category: newP.category && newP.category !== "عام" ? newP.category : prev.category,
            emoji: newP.emoji && newP.emoji !== "📦" ? newP.emoji : (isWeighed ? "⚖️" : prev.emoji),
            unit: isWeighed ? (newP.unit || "كجم") : (newP.unit || prev.unit),
            isWeighted: isWeighed
          };
        } else {
          updatedExisting.push({
            ...newP,
            id: nextId++
          });
        }
      });
      finalProducts = updatedExisting;
    }

    setProducts(finalProducts);

    // If imported products include weighed items (بالكيلو), automatically enable hasWeightedProducts in settings
    const hasAnyWeighted = finalProducts.some(p => !p.is_deleted && p.isWeighted);
    let updatedSettings = settings;
    if (hasAnyWeighted && !settings.hasWeightedProducts) {
      updatedSettings = { ...settings, hasWeightedProducts: true };
      setSettings(updatedSettings);
    }

    if (currentTenant) {
      safeStorage.setItem(getTenantKey("products", currentTenant), JSON.stringify(finalProducts));
      safeStorage.setItem(getTenantKey("settings", currentTenant), JSON.stringify(updatedSettings));
      saveTenantData(currentTenant, updatedSettings, finalProducts);
    }

    const totalRetail = finalProducts.reduce((sum, p) => sum + (p.price * p.qty), 0);
    const weighedCount = imported.filter(p => p.isWeighted).length;
    setBackupSuccessToast(
      currentLang === "ar"
        ? `✅ تم بنجاح استيراد وتسجيل (${imported.length.toLocaleString()}) منتج${weighedCount > 0 ? ` (منها ${weighedCount.toLocaleString()} صنف ميزان بالكيلو ⚖️)` : ""} بكافة أسعارها وكمياتها والباركود! إجمالي فلوس المخزون بالمتجر الآن: ${totalRetail.toLocaleString()} ${settings.currency}`
        : `✅ Successfully imported ${imported.length} products${weighedCount > 0 ? ` (${weighedCount} scale/weighted ⚖️)` : ""} with prices, stock and barcodes! Total inventory value: ${totalRetail.toLocaleString()} ${settings.currency}`
    );
    setTimeout(() => setBackupSuccessToast(null), 8000);
  };

  // EDIT EMMPLOYEE RECORDS
  const handleSaveEmployee = (id: number | null, data: Partial<Employee>) => {
    if (id) {
      setEmployees(employees.map((e) => (e.id === id ? { ...e, ...data } as Employee : e)));
    } else {
      const nextId = employees.length > 0 ? Math.max(...employees.map((x) => x.id)) + 1 : 1;
      setEmployees([...employees, { id: nextId, ...data, joinDate: new Date().toISOString(), active: true } as Employee]);
    }
  };

  // ATTENDANCES PUNCH
  const handlePunchAttendance = (pin: string) => {
    const emp = employees.find((e) => e.pin === pin);
    if (!emp) {
      alert("❌ رمز مروري معطل أو خاطئ للموظف!");
      return;
    }
    const todayStr = new Date().toDateString();
    const todayLogs = attendance.filter((a) => a.empId === emp.id && new Date(a.time).toDateString() === todayStr);
    
    // Toggle check in / out sequence
    const type = todayLogs.length > 0 && todayLogs[todayLogs.length - 1].type === "in" ? "out" : "in";
    const log: AttendanceLog = {
      id: Date.now(),
      empId: emp.id,
      empName: emp.name,
      type,
      time: new Date().toISOString()
    };

    setAttendance([...attendance, log]);
    alert(`✅ تم رصد ضربة البصمة لـ ${emp.name} بنجاح: تسجيل ${type === "in" ? "حضور" : "انصراف"}`);
  };

  // DISBURSE NET SALARY FOR STAFF
  const handlePaySalary = (empName: string, amount: number) => {
    if (amount <= 0) {
      alert(currentLang === "ar" ? "⚠️ لم يستحق هذا الموظف أي رواتب لصرِفها حالياً!" : "⚠️ This employee has no earned net salary to disburse!");
      return;
    }
    const activeShift = shifts.find((s) => s.isOpen && s.status === "open");
    const payoutTx: CashTransaction = {
      id: Date.now(),
      type: "salary",
      desc: currentLang === "ar" ? `[صرف رواتب] سداد راتب صافي نقدي للموظف: ${empName}` : `[Salary Pay] Paid net cash salary value to staff: ${empName}`,
      amount: amount,
      date: new Date().toISOString().slice(0, 10),
      paymentMethod: "cash",
      isBank: false,
      cashier: settings.cashierName || "كاشير النظام",
      shiftId: activeShift?.id
    };

    setTransactions((prev) => [...prev, payoutTx]);
    alert(currentLang === "ar"
      ? `✅ تم صرف الراتب الصافي لموظفك ${empName} بقيمة ${amount} ${settings.currency} وقيده في المصروفات بالصندوق.`
      : `✅ Net salary of ${amount} ${settings.currency} paid to ${empName} and logged under dynamic outward transactions.`
    );
  };

  // REGISTRATIONS DIRECT TRANSACTIONS
  const handleSaveTransaction = (data: Omit<CashTransaction, "id">) => {
    const activeShift = shifts.find((s) => s.isOpen && s.status === "open");
    setTransactions([
      ...transactions,
      {
        id: Date.now(),
        ...data,
        cashier: settings.cashierName || "كاشير النظام",
        shiftId: activeShift?.id
      }
    ]);
  };

  const handleSaveSupplier = (id: number | null, data: Partial<Supplier>) => {
    if (id) {
      setSuppliers(suppliers.map((s) => (s.id === id ? { ...s, ...data } as Supplier : s)));
    } else {
      const nextId = suppliers.length > 0 ? Math.max(...suppliers.map((x) => x.id)) + 1 : 1;
      setSuppliers([...suppliers, { id: nextId, ...data, createdAt: new Date().toISOString() } as Supplier]);
    }
  };

  const handleSavePurchaseOrder = (data: Omit<PurchaseOrder, "id" | "status" | "balance">) => {
    const balance = Math.max(0, data.total - data.paid);
    const order: PurchaseOrder = {
      id: Date.now(),
      ...data,
      balance,
      status: balance <= 0 ? "paid" : data.paid > 0 ? "partial" : "pending"
    };

    setPurchases([...purchases, order]);

    // Record dynamic cash transaction if paid amount is larger than 0
    if (data.paid > 0) {
      const activeShift = shifts.find((s) => s.isOpen && s.status === "open");
      const payoutTx: CashTransaction = {
        id: Date.now() + 2,
        type: "supplier_pay",
        desc: currentLang === "ar" 
          ? `[فاتورة شراء] دفعة مقدمة لشراء مواد خام بقيمة ${data.paid} ${settings.currency} للمورد [${data.suppName}] للفاتورة رقم ${data.num}`
          : `[Purchase Order] Paid deposit of ${data.paid} ${settings.currency} to supplier [${data.suppName}] for invoice ${data.num}`,
        amount: data.paid,
        date: new Date().toISOString().slice(0, 10),
        paymentMethod: "cash",
        isBank: false,
        cashier: settings.cashierName || "كاشير النظام",
        shiftId: activeShift?.id
      };
      setTransactions((prev) => [...prev, payoutTx]);
    }

    // If purchase has a remaining balance, generate a debt record automatically against supplier
    if (balance > 0) {
      const debtOrder: Debt = {
        id: Date.now() + 1,
        type: "supplier",
        debtorName: data.suppName,
        amount: balance,
        paid: 0,
        desc: `رصيد آجرة الشراء للمواد الخام ${data.num}`,
        status: "pending",
        date: new Date().toISOString(),
        payments: []
      };
      setDebts([...debts, debtOrder]);
    }
  };

  const handleRecordSupplierPayment = (purchaseId: number, amount: number, date: string, note: string) => {
    const updatedPurchases = purchases.map((p) => {
      if (p.id === purchaseId) {
        const paid = p.paid + amount;
        const balance = Math.max(0, p.total - paid);
        return {
          ...p,
          paid,
          balance,
          status: balance <= 0 ? "paid" : "partial"
        } as PurchaseOrder;
      }
      return p;
    });
    setPurchases(updatedPurchases);

    const order = purchases.find((p) => p.id === purchaseId);
    if (!order) return;

    const formattedDesc = `[${currentLang === "ar" ? "دفعات الموردين" : "Supplier Payment"}] سداد جزء بقيمة ${amount} ${settings.currency} للمورد ${order.suppName} للفاتورة ${order.num} ${note ? `(${note})` : ""}`;
    const paymentTx: CashTransaction = {
      id: Date.now(),
      type: "supplier_pay",
      desc: formattedDesc,
      amount: amount,
      date: date
    };
    setTransactions([...transactions, paymentTx]);

    const matchingDebt = debts.find((d) => d.type === "supplier" && d.debtorName === order.suppName && d.desc?.includes(order.num));
    if (matchingDebt) {
      const updatedDebts = debts.map((d) => {
        if (d.id === matchingDebt.id) {
          const newPaid = d.paid + amount;
          const isFullyPaid = newPaid >= d.amount;
          return {
            ...d,
            paid: newPaid,
            status: isFullyPaid ? "paid" : "partial"
          } as Debt;
        }
        return d;
      });
      setDebts(updatedDebts);
    }
  };

  const handleSaveDebt = (id: number | null, data: Partial<Debt>) => {
    if (id) {
      setDebts(debts.map((d) => (d.id === id ? { ...d, ...data } as Debt : d)));
    } else {
      const nextId = debts.length > 0 ? Math.max(...debts.map((x) => x.id)) + 1 : 1;
      setDebts([...debts, { id: nextId, ...data } as Debt]);
    }
  };

  const handleDeleteDebt = (id: number) => {
    setDebts(debts.filter((d) => d.id !== id));
  };

  const handlePayDebtInstallment = (id: number, amount: number, note: string) => {
    const targetDebt = debts.find((d) => d.id === id);
    if (!targetDebt) return;

    if (targetDebt.type === "supplier") {
      // Find matching Purchase Order of the same supplier
      // Look for the PO that has the same invoice/num inside the debt's description, or has unpaid balance
      const matchPO = purchases.find(
        (p) => p.suppName === targetDebt.debtorName && (targetDebt.desc?.includes(p.num) || p.num === targetDebt.desc)
      ) || purchases.find((p) => p.suppName === targetDebt.debtorName && p.balance > 0);

      if (matchPO) {
        // CALL THE SAME CENTRALIZED SUPPLIER PAYMENT ENDPOINT FOR 100% SYNCHRONOUS MUTUAL ARCHITECTURE!
        handleRecordSupplierPayment(matchPO.id, amount, new Date().toISOString().slice(0, 10), note);
        return;
      }
    }

    setDebts(
      debts.map((d) => {
        if (d.id === id) {
          const nextPaid = Math.min(d.amount, d.paid + amount);
          const pays = d.payments || [];
          return {
            ...d,
            paid: nextPaid,
            status: nextPaid >= d.amount ? "paid" : "partial",
            payments: [...pays, { amount, date: new Date().toISOString(), note }]
          };
        }
        return d;
      })
    );

    // Enter as dynamic cash transaction
    setTransactions([
      ...transactions,
      {
        id: Date.now(),
        type: "debt_collect",
        desc: `قسط سداد ذمة المدين المستلم (${targetDebt.type === "customer" ? "ذمة عميل" : "سلفة موظف"}): ${targetDebt.debtorName}`,
        amount,
        date: new Date().toISOString().slice(0, 10)
      }
    ]);
  };

  const [saveStatus, setSaveStatus] = useState<"idle" | "saved">("idle");

  const handleSaveAllSettings = () => {
    if (currentTenant) {
      saveTenantData(currentTenant, settings);
      setSaveStatus("saved");
      setTimeout(() => {
        setSaveStatus("idle");
      }, 3000);
    }
  };

  const handleSendDailyReport = () => {
    const now = new Date();
    const todayStr = now.toDateString();
    
    const todaySales = sales.filter((s) => {
      const d = new Date(s.date);
      return d.toDateString() === todayStr;
    });

    const totalSales = todaySales.reduce((sum, s) => sum + s.total, 0);
    const totalTax = todaySales.reduce((sum, s) => sum + s.tax, 0);
    const invoiceCount = todaySales.length;

    // COGS calculation
    const cogs = todaySales.reduce((sum, s) => {
      return sum + s.items.reduce((acc, item) => {
        const p = products.find(prod => prod.id === item.id);
        const itemCost = p ? (p.cost || 0) : 0;
        return acc + (itemCost * item.qty);
      }, 0);
    }, 0);

    // Filter today's transactions
    const todayTransactions = transactions.filter((t) => {
      const d = new Date(t.date);
      return d.toDateString() === todayStr;
    });

    // Expenses / cash out
    const totalOutflows = todayTransactions
      .filter((t) => t.type === "out" || t.type === "salary" || t.type === "supplier_pay")
      .reduce((sum, t) => sum + t.amount, 0);

    const salesBeforeTax = Math.max(0, totalSales - totalTax);
    const netProfit = salesBeforeTax - cogs - totalOutflows;

    const formattedDate = now.toLocaleDateString(currentLang === "ar" ? "ar-SA" : "en-US", {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const reportId = `daily-report-${now.toISOString().slice(0, 10)}`;

    const dailyReportNotif: AppNotification = {
      id: reportId,
      type: "success",
      title: currentLang === "ar" 
        ? `📊 تقرير ختام اليومية - ${now.toLocaleDateString("ar-SA")}` 
        : `📊 End of Day Report - ${now.toLocaleDateString("en-US")}`,
      message: currentLang === "ar"
        ? `تاريخ الختام: ${formattedDate} | المبيعات: ${totalSales.toFixed(2)} ${settings.currency} | الضريبة المحصلة: ${totalTax.toFixed(2)} ${settings.currency} | عدد الفواتير: ${invoiceCount} فواتير | صافي الأرباح المقدرة: ${netProfit.toFixed(2)} ${settings.currency} (بعد خصم المصاريف والتكلفة الأساسية).`
        : `Closing Date: ${formattedDate} | Sales: ${totalSales.toFixed(2)} ${settings.currency} | VAT: ${totalTax.toFixed(2)} ${settings.currency} | Invoices: ${invoiceCount} | Net Profit: ${netProfit.toFixed(2)} ${settings.currency} (after expenses & COGS).`,
      timestamp: new Date().toLocaleTimeString(currentLang === "ar" ? "ar-SA" : "en-US"),
      icon: "FileSpreadsheet"
    };

    setCustomReports(prev => {
      const filtered = prev.filter(notif => notif.id !== reportId);
      return [dailyReportNotif, ...filtered];
    });

    alert(
      currentLang === "ar"
        ? "✨ تم توليد وإرسال تقرير ختام اليوم لمركز التنبيهات بنجاح!"
        : "✨ End of Day Report has been generated and sent to notifications successfully!"
    );
  };

  const handleSendMonthlyReport = () => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    const monthSales = sales.filter((s) => {
      const d = new Date(s.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    const totalSales = monthSales.reduce((sum, s) => sum + s.total, 0);
    const totalTax = monthSales.reduce((sum, s) => sum + s.tax, 0);
    const invoiceCount = monthSales.length;

    // COGS calculation
    const cogs = monthSales.reduce((sum, s) => {
      return sum + s.items.reduce((acc, item) => {
        const p = products.find(prod => prod.id === item.id);
        const itemCost = p ? (p.cost || 0) : 0;
        return acc + (itemCost * item.qty);
      }, 0);
    }, 0);

    // Filter month's transactions
    const monthTransactions = transactions.filter((t) => {
      const d = new Date(t.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    // Expenses / cash out
    const totalOutflows = monthTransactions
      .filter((t) => t.type === "out" || t.type === "salary" || t.type === "supplier_pay")
      .reduce((sum, t) => sum + t.amount, 0);

    const salesBeforeTax = Math.max(0, totalSales - totalTax);
    const netProfit = salesBeforeTax - cogs - totalOutflows;

    const formattedMonth = now.toLocaleDateString(currentLang === "ar" ? "ar-SA" : "en-US", {
      year: 'numeric',
      month: 'long'
    });

    const reportId = `monthly-report-${currentYear}-${currentMonth + 1}`;

    const monthlyReportNotif: AppNotification = {
      id: reportId,
      type: "info",
      title: currentLang === "ar"
        ? `📈 التقرير الشامل الشهري - ${formattedMonth}`
        : `📈 Comprehensive Monthly Report - ${formattedMonth}`,
      message: currentLang === "ar"
        ? `تقرير الأداء لشهر: ${formattedMonth} | إجمالي المبيعات الكلي: ${totalSales.toFixed(2)} ${settings.currency} | الضريبة المحصلة: ${totalTax.toFixed(2)} ${settings.currency} | عدد العمليات: ${invoiceCount} عملية مبيعات | مصاريف وتكاليف الموردين: ${totalOutflows.toFixed(2)} ${settings.currency} | صافي أرباح الشهر: ${netProfit.toFixed(2)} ${settings.currency}. أداء مستقر ومؤمن.`
        : `Performance report for: ${formattedMonth} | Total Sales: ${totalSales.toFixed(2)} ${settings.currency} | VAT: ${totalTax.toFixed(2)} ${settings.currency} | Operations: ${invoiceCount} | Expenditures: ${totalOutflows.toFixed(2)} ${settings.currency} | Net Monthly Profit: ${netProfit.toFixed(2)} ${settings.currency}. Healthy store metrics.`,
      timestamp: new Date().toLocaleDateString(currentLang === "ar" ? "ar-SA" : "en-US"),
      icon: "TrendingUp"
    };

    setCustomReports(prev => {
      const filtered = prev.filter(notif => notif.id !== reportId);
      return [monthlyReportNotif, ...filtered];
    });

    alert(
      currentLang === "ar"
        ? "✨ تم توليد وإرسال التقرير الشامل الشهري لمركز التنبيهات بنجاح!"
        : "✨ Comprehensive Monthly Report has been generated and sent to notifications successfully!"
    );
  };

  const handleResetDatabase = () => {
    setWipeConfirmationWord("");
    setShowWipeDbModal(true);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-[#060b14] flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-t-brand-primary border-neutral-900 rounded-full animate-spin mx-auto" />
          <p className="text-xs text-brand-primary font-bold tracking-widest font-mono">BARQ CASHIER INITIALIZING</p>
          <p className="text-[10px] text-teal-400 font-bold mt-1">جاري تهيئة نظام برق كاشير...</p>
        </div>
      </div>
    );
  }

  if (!currentTenant) {
    return (
      <AuthScreen 
        onLoginSuccess={handleLoginSuccess}
        onCreateAccount={handleCreateAccount}
        accounts={accounts}
        currentLang={currentLang}
        onChangeLang={setCurrentLang}
      />
    );
  }

  if (onboardingOpen) {
    return (
      <WelcomeScreen 
        storeName={settings.storeName}
        storeType={settings.storeType}
        onComplete={handleOnboardingComplete}
        onSkip={() => setOnboardingOpen(false)}
        currentLang={currentLang}
      />
    );
  }

  // 1. Suspension block check
  if (activeAccount && activeAccount.suspended) {
    return (
      <div className="fixed inset-0 bg-[#060a12] flex items-center justify-center p-4 z-[9999]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(239,68,68,0.06)_0%,transparent_70%)] pointer-events-none" />
        <div className="bg-[#0c101a] border-2 border-red-950 max-w-md w-full rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">
          <div className="w-16 h-16 rounded-2xl bg-red-600/10 border border-red-500/25 flex items-center justify-center text-red-500 text-3xl mx-auto mb-5 animate-pulse">
            ⚠️
          </div>
          <h2 className="text-lg font-black text-white mb-2">تم تجميد حساب المتجر مؤقتاً</h2>
          <p className="text-xs text-neutral-450 font-bold leading-relaxed mb-6">
            لقد تم إيقاف أو تعليق ترخيص متجر <span className="text-red-400 font-extrabold">"{activeAccount.storeName}"</span> من قبل المطور / إدارة الاشتراك السحابي. يرجى التواصل مع المسؤول برقم الجوال أو البريد المسجل لحل النزاع.
          </p>

          <div className="bg-neutral-950/60 rounded-2xl p-4 mb-6 border border-neutral-900 text-right space-y-2 text-[11px] font-bold text-neutral-400">
            <div>• معرف المتجر: <span className="text-white font-mono">{activeAccount.tenantId}</span></div>
            <div>• الجوال المسجّل: <span className="text-white font-mono">+{activeAccount.phone}</span></div>
            <div>• البريد الإلكتروني: <span className="text-white font-mono">{activeAccount.email}</span></div>
          </div>

          <button
            onClick={() => {
              localStorage.removeItem("nx_active_tenant");
              setCurrentTenant(null);
              setInvoice([]);
            }}
            className="w-full py-2.5 bg-neutral-900 hover:bg-neutral-850 text-neutral-350 border border-neutral-800 font-extrabold rounded-xl text-xs transition-all cursor-pointer"
          >
            ← تسجيل الخروج وتبديل الحساب
          </button>
        </div>
      </div>
    );
  }

  // 2. Windows POS Desktop Mode - Subscriptions paywalls removed for unrestricted desktop usage
  const isTrialExpired = false;

  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.ar;

  return (
    <div className="flex flex-col h-[100dvh] overflow-hidden bg-bg-deep text-neutral-100 select-none">
      
      {/* WINDOWS DESKTOP NATIVE POS TITLEBAR */}
      <div className="h-7 bg-[#131b26] border-b border-[#223142] flex items-center justify-between px-3 text-[11px] font-bold text-neutral-400 shrink-0 select-none z-50">
        {/* Left Windows App Branding */}
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded overflow-hidden flex items-center justify-center shrink-0 bg-white">
            <img src="/icon.png" alt="Icon" className="w-full h-full object-contain" />
          </div>
          <span className="text-neutral-200 font-extrabold tracking-wide">برق كاشير — نظام Windows POS المكتبي</span>
          <span className="hidden sm:inline-block px-2 py-0.2 bg-teal-500/15 border border-teal-500/30 text-teal-300 rounded text-[9px] font-mono">
            v3.2.0 Desktop • ترخيص دائم
          </span>
        </div>

        {/* Center POS Shortcuts Reference */}
        <div className="hidden lg:flex items-center gap-2 text-[10px] text-neutral-400">
          <span className="bg-neutral-800/80 px-1.5 py-0.5 rounded border border-neutral-700 font-mono text-teal-300">F1</span>
          <span>بيع جديد</span>
          <span className="text-neutral-600">|</span>
          <span className="bg-neutral-800/80 px-1.5 py-0.5 rounded border border-neutral-700 font-mono text-teal-300">F2</span>
          <span>بحث</span>
          <span className="text-neutral-600">|</span>
          <span className="bg-neutral-800/80 px-1.5 py-0.5 rounded border border-neutral-700 font-mono text-teal-300">F4</span>
          <span>دفع نقد</span>
          <span className="text-neutral-600">|</span>
          <span className="bg-neutral-800/80 px-1.5 py-0.5 rounded border border-neutral-700 font-mono text-teal-300">F9</span>
          <span>شاشة كاملة</span>
          <span className="text-neutral-600">|</span>
          <span className="bg-neutral-800/80 px-1.5 py-0.5 rounded border border-neutral-700 font-mono text-teal-300">Esc</span>
          <span>إلغاء</span>
        </div>

        {/* Right Window Controls (Minimize, Maximize / Fullscreen, Close / Logout) */}
        <div className="flex items-center gap-1">
          <button 
            title="تصغير النافذة"
            onClick={() => setSidebarCollapsed(prev => !prev)}
            className="w-6 h-5 flex items-center justify-center hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200 rounded transition-colors"
          >
            <span className="text-[14px] leading-none mb-1">─</span>
          </button>
          <button 
            title="ملء الشاشة (F9)"
            onClick={() => {
              if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(() => {});
              } else {
                document.exitFullscreen().catch(() => {});
              }
            }}
            className="w-6 h-5 flex items-center justify-center hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200 rounded transition-colors"
          >
            <span className="text-[10px] leading-none">□</span>
          </button>
          <button 
            title="تسجيل الخروج وإغلاق الجلسة"
            onClick={handleLogout}
            className="w-6 h-5 flex items-center justify-center hover:bg-red-600/80 text-neutral-400 hover:text-white rounded transition-colors"
          >
            <span className="text-[12px] leading-none font-mono">✕</span>
          </button>
        </div>
      </div>

      <div className="flex flex-grow overflow-hidden relative">

      {/* Mobile Drawer Overlay Backdrop */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-neutral-950/70 z-[49] md:hidden transition-opacity cursor-pointer duration-200"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Dynamic Nav sidebar block with responsive absolute styling on mobile */}
      <div 
        className={`fixed inset-y-0 right-0 z-[70] md:relative md:flex shrink-0 transition-transform duration-300 md:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0 flex w-72 max-w-[85vw]" : "translate-x-full md:flex hidden"
        }`}
      >
        <Sidebar 
          activePage={activePage}
          onNavigate={(page) => {
            if (page === "unified_payments") {
              setPaymentsInitialTab("ai_insights");
            }
            setActivePage(page);
            setMobileMenuOpen(false); // Auto close sidebar on mobile navigation
          }}
          storeName={settings.storeName}
          storeType={settings.storeType}
          cashierName={settings.cashierName}
          storeLogo={settings.logoUrl}
          activeStickers={selectedStickers}
          customLabels={customNavLabels}
          onLogout={handleLogout}
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          phone={(Object.values(accounts) as Account[]).find((a) => a.tenantId === currentTenant)?.phone}
          currentLang={currentLang}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onOpenPrivacyModal={() => setForcePrivacyModal(true)}
          onOpenBackupModal={() => setIsBackupModalOpen(true)}
          hasWeightedProducts={settings.hasWeightedProducts || products.some(p => !p.is_deleted && p.isWeighted)}
          isManager={currentTenant === "01003444138"}
          onOpenAdmin={() => setIsAdminOpen(true)}
        />
      </div>

      {/* Primary Workstation */}
      <div className="flex-grow flex flex-col overflow-hidden">
        
        {/* PREMIUM TEAL/CYAN DUAL-LINE HEADER */}
        <header className="h-16 sm:h-20 border-b border-teal-500/20 flex items-center justify-between px-2.5 sm:px-6 shrink-0 select-none relative z-40 bg-gradient-to-r from-[#14b8a6]/15 via-[#0da19c]/10 to-[#0891b2]/15 backdrop-blur-xl shadow-lg">
          {/* RIGHT SIDE: CLOCK & DATE IN ARABIC ACCENTS (Adapts via LTR/RTL layout) */}
          <div className="flex items-center gap-1.5 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-blue-500/10 hidden sm:flex items-center justify-center border border-blue-500/20 text-blue-400 shrink-0">
              <Clock size={16} />
            </div>
            <div className="flex flex-col text-right leading-tight font-sans">
              <span className="text-xs sm:text-[13px] font-black text-white font-mono tracking-wider">{currentTime || "00:00:00"}</span>
              <span className="text-[9px] sm:text-[10px] text-neutral-450 font-bold mt-0.5">{currentDate}</span>
            </div>
          </div>

          {/* CENTER: LARGE CUSTOMIZED ORGANIZATION LOGO & ACTIVE SUBTITLE */}
          <div className="text-center flex flex-col items-center justify-center">
            <div className="flex items-center gap-2">
              {settings.logoUrl && (
                <img 
                  src={settings.logoUrl} 
                  alt={settings.storeName} 
                  className="w-7 h-7 sm:w-8 sm:h-8 object-contain rounded-lg shadow-sm shrink-0" 
                  referrerPolicy="no-referrer" 
                />
              )}
              <h1 className="text-base sm:text-lg font-black text-white tracking-wide drop-shadow-sm mb-0.5">
                {settings.storeName}
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[9px] text-blue-400 bg-blue-400/10 border border-blue-500/20 px-3 py-0.5 rounded-full font-black tracking-wider uppercase">
                {activePage === "pos" ? t.pos : activePage === "inventory" ? t.inventory : activePage === "reports" ? t.reports : t.smartCashierDesc}
              </span>
              {activeAccount && !isStoreSubscribed && (
                <span className="bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-full text-amber-500 text-[9px] font-bold animate-pulse shrink-0">
                  {appLocalT.trialRemainingDays[currentLang].replace("{days}", String(getTrialDaysRemaining()))}
                </span>
              )}
              {activeAccount && isStoreSubscribed && (
                <span className="bg-emerald-500/15 border border-emerald-500/30 px-3 py-0.5 rounded-full text-emerald-300 text-[9px] font-black shrink-0 shadow-sm flex items-center gap-1">
                  <span>{isStoreLifetime ? (currentLang === "ar" ? "ترخيص مدى الحياة للأبد ♾️ (نشط)" : "Lifetime Active License ♾️") : appLocalT.activeNexusPlan[currentLang]}</span>
                </span>
              )}
            </div>
          </div>

          {/* LEFT SIDE: WELCOME USER PROFILE, NOTIFICATION BELL & OPTIONS */}
          <div className="flex items-center gap-1.5 sm:gap-4">
            
             {/* Notification Bell with Badge and Chime */}
             <div className="relative">
               <button
                 onClick={() => {
                   playChime();
                   const nextOpen = !isNotificationsOpen;
                   setIsNotificationsOpen(nextOpen);
                   if (nextOpen) {
                     setSeenNotificationIds(notifications.map(n => n.id));
                   }
                 }}
                 className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all cursor-pointer relative ${
                   isNotificationsOpen 
                     ? "bg-amber-500/20 border-amber-500/30 text-amber-400" 
                     : unreadNotificationsCount > 0
                       ? "bg-red-500/10 border-red-500/20 text-red-400 animate-pulse"
                       : "bg-[#14b8a6]/10 border-[#14b8a6]/25 text-neutral-300 hover:bg-[#14b8a6]/20 hover:text-white"
                 }`}
               >
                 <span className="relative">
                   <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                     <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                     <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                   </svg>
                   {unreadNotificationsCount > 0 && (
                     <span className="absolute -top-3.5 -right-3.5 bg-red-500 text-white font-black text-[9px] w-5 h-5 rounded-full border-2 border-[#0c1a30] flex items-center justify-center shadow-lg">
                       {unreadNotificationsCount}
                     </span>
                   )}
                 </span>
               </button>

              {/* Notification panel dropdown */}
              {isNotificationsOpen && (
                <div 
                  className="absolute left-0 mt-3 w-80 sm:w-96 bg-white border border-neutral-200 rounded-2xl shadow-2xl overflow-hidden z-[99] animate-fade-in text-right"
                  dir={currentLang === "ar" ? "rtl" : "ltr"}
                >
                  <div className="p-4 border-b border-neutral-200 bg-neutral-50 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-neutral-800">
                        {currentLang === "ar" ? "🔔 مركز التنبيهات المباشر" : "🔔 Live Notification Center"}
                      </span>
                      <span className="text-[10px] bg-red-50 text-red-600 px-2.5 py-0.5 rounded-full font-black animate-pulse border border-red-200">
                        {notifications.length}
                      </span>
                    </div>
                    <span className="text-[10px] text-teal-600 font-extrabold select-none">
                      {currentLang === "ar" ? "تحديث تلقائي ✓" : "Auto Sync ✓"}
                    </span>
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-neutral-100 bg-neutral-50/30">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center text-neutral-500 font-bold text-xs">
                        {currentLang === "ar" ? "لا توجد تنبيهات نشطة حالياً" : "No active alerts at the moment"}
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <div key={notif.id} className="p-4 hover:bg-neutral-50 transition-all border-r-4 border-teal-500 flex items-start gap-3">
                          <div className={`p-2.5 rounded-xl shrink-0 ${
                            notif.type === "danger" ? "bg-red-50 text-red-600 border border-red-200" :
                            notif.type === "warning" ? "bg-amber-50 text-amber-700 border border-amber-200" :
                            notif.type === "success" ? "bg-emerald-50 text-emerald-600 border border-emerald-200" :
                            "bg-blue-50 text-blue-600 border border-blue-200"
                          }`}>
                            {notif.type === "warning" || notif.type === "danger" ? (
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                                <line x1="12" y1="9" x2="12" y2="13" />
                                <line x1="12" y1="17" x2="12.01" y2="17" />
                              </svg>
                            ) : (
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="10" />
                                <line x1="12" y1="16" x2="12" y2="12" />
                                <line x1="12" y1="8" x2="12.01" y2="8" />
                              </svg>
                            )}
                          </div>
                          <div className="flex-grow min-w-0 text-right">
                            <h4 className="text-[12px] font-black text-neutral-800 tracking-wide mb-1 flex items-center gap-1">
                              <span>✨</span>
                              <span>{notif.title}</span>
                            </h4>
                            <p className="text-[11px] text-neutral-700 font-bold leading-relaxed bg-white p-2 rounded-lg border border-neutral-200/60 shadow-xs">{notif.message}</p>
                            <span className="text-[8.5px] text-neutral-500 font-extrabold mt-1.5 block">{notif.timestamp}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="p-2.5 border-t border-neutral-200 bg-neutral-50 text-center">
                    <button 
                      onClick={() => setIsNotificationsOpen(false)}
                      className="w-full py-1.5 bg-neutral-900 hover:bg-neutral-800 text-white font-black rounded-lg text-[10px] transition-colors cursor-pointer border border-neutral-200 shadow-sm"
                    >
                      {currentLang === "ar" ? "إغلاق النافذة" : "Close panel"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Custom Welcome Profile Widget */}
            <div className="flex items-center gap-2 bg-transparent sm:bg-[#14b8a6]/10 sm:border border-transparent sm:border-[#14b8a6]/20 p-0 sm:p-1.5 rounded-xl shrink-0">
              <div className="flex flex-col text-right leading-none max-w-[120px] hidden sm:flex">
                <span className="text-[11px] font-black text-white truncate">{settings.cashierName}</span>
                <span className="text-[9px] text-teal-300 font-extrabold mt-1">
                  {currentLang === "ar" ? "مرحباً بك في برق كاشير" : "Welcome to Barq Cashier"}
                </span>
              </div>
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-[#14b8a6] to-[#0891b2] flex items-center justify-center font-extrabold text-xs text-white border border-white/20 shadow-md">
                {settings.cashierName ? settings.cashierName.charAt(0) : "M"}
              </div>
            </div>

            {/* SUPER MANAGER CONTROL PANEL BUTTON - EXCLUSIVE TO 01003444138 */}
            {currentTenant === "01003444138" && (
              <button
                type="button"
                onClick={() => setIsAdminOpen(true)}
                className="flex items-center gap-1.5 p-2 sm:px-3 sm:py-2 bg-gradient-to-r from-amber-500/25 to-emerald-500/25 hover:from-amber-500/35 hover:to-emerald-500/35 border-2 border-amber-400/80 rounded-xl text-amber-200 font-black text-xs cursor-pointer transition-all shrink-0 shadow-md animate-pulse hover:animate-none"
                title={currentLang === "ar" ? "لوحة تحكم المدير العام ومراقبة المتاجر" : "Super Admin Panel"}
              >
                <ShieldCheck size={16} className="text-amber-300" />
                <span className="hidden sm:inline">
                  {currentLang === "ar" ? "لوحة المدير 🛡️" : "Admin Panel 🛡️"}
                </span>
              </button>
            )}

            {/* Backup & Restore quick trigger button */}
            <button
              onClick={() => setIsBackupModalOpen(true)}
              className="flex items-center gap-1.5 p-2 sm:px-3 sm:py-2 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-400/40 rounded-xl text-blue-200 font-extrabold text-xs cursor-pointer transition-all shrink-0 shadow-sm"
              title={currentLang === "ar" ? "النسخ الاحتياطي واستعادة البيانات والترحيل البرمجي" : "Backup & Restore Data Hub"}
            >
              <Database size={15} className="text-blue-300" />
              <span className="hidden lg:inline">
                {currentLang === "ar" ? "نسخ واستعادة 📦" : "Backup 📦"}
              </span>
            </button>

            {/* Bluetooth Printer settings button */}
            <button
              onClick={() => setIsBtPrinterModalOpen(true)}
              className="flex items-center gap-1.5 p-2 sm:px-3 sm:py-2 bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/40 rounded-xl text-teal-200 font-extrabold text-xs cursor-pointer transition-all shrink-0"
              title={currentLang === "ar" ? "طابعة البلوتوث" : "Bluetooth Printer"}
            >
              <Bluetooth size={15} className="text-teal-300 animate-pulse" />
              <span className="hidden lg:inline">
                {currentLang === "ar" ? "طابعة البلوتوث" : "Bluetooth"}
              </span>
            </button>

            {/* Settings & Tax page navigator button */}
            <button
              onClick={() => {
                setActivePage("settings");
              }}
              className="flex items-center gap-1.5 p-2 sm:px-3 sm:py-2 bg-[#14b8a6]/15 hover:bg-[#14b8a6]/25 border border-[#14b8a6]/30 hover:border-[#14b8a6]/50 rounded-xl text-white font-extrabold text-xs cursor-pointer transition-all shrink-0"
              title={currentLang === "ar" ? "الإعدادات والضريبة" : "Settings & Tax"}
            >
              <SettingsIcon size={15} className="text-teal-300" />
              <span className="hidden lg:inline">
                {currentLang === "ar" ? "الإعدادات والضريبة" : "Settings & Tax"}
              </span>
            </button>

            {/* Mobile menu trigger button */}
            <button
              id="mobile-menu-trigger-red"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden flex flex-col items-center justify-center p-1.5 px-2 bg-red-600 hover:bg-red-700 border-2 border-red-500 rounded-xl cursor-pointer shrink-0 shadow-lg shadow-red-600/20 gap-0.5"
              title={currentLang === "ar" ? "الادوات" : "Tools"}
            >
              <Menu size={18} className="text-white" strokeWidth={3} />
              <span className="text-[9px] font-black leading-none text-white whitespace-nowrap">
                {currentLang === "ar" ? "الادوات" : "Tools"}
              </span>
            </button>
          </div>
        </header>

        {/* WORKSTATION DYNAMIC VIEWS */}
        <div className="flex-grow overflow-y-auto bg-bg-deep pb-20 md:pb-0">
          {activePage === "pos" && (
            <POSView 
              isCompactHeight={isCompactHeight}
              products={products}
              invoice={invoice}
              onSaveProduct={handleSaveProduct}
              onAddToInvoice={handleAddToInvoice}
              onRemoveItem={handleRemoveItem}
              onChQty={handleChQty}
              onClearInvoice={() => setInvoice([])}
              onSuspendInvoice={handleSuspendInvoice}
              onPrintPreview={handlePrintPreview}
              onCheckout={handleCheckoutSubmit}
              currency={settings.currency}
              priceIncludesTax={settings.priceIncludesTax}
              defaultTaxRate={settings.taxRate}
              taxClasses={DEFAULT_TAX_CLASSES}
              allowNegStock={settings.allowNegStock}
              storeType={settings.storeType}
              storeName={settings.storeName}
              vatNum={settings.vatNum}
              address={settings.address}
              cashierName={settings.cashierName}
              logoUrl={settings.logoUrl}
              bankName={settings.bankName}
              bankAccount={settings.bankAccount}
              iban={settings.iban}
              paymentInstructions={settings.paymentInstructions}
              hasWeightedProducts={settings.hasWeightedProducts}
              qrCodeType={settings.qrCodeType}
              customQrImage={settings.customQrImage}
              customQrUrl={settings.customQrUrl}
              customQrTitle={settings.customQrTitle}
              currentLang={currentLang}
              onNavigate={(page) => {
                if (page === "unified_payments") {
                  setPaymentsInitialTab("expenses");
                }
                setActivePage(page);
              }}
              shifts={shifts}
              onSaveShift={(newShift) => setShifts([...shifts, newShift])}
              onUpdateShift={(updatedShift) => {
                setShifts(shifts.map((s) => s.id === updatedShift.id ? updatedShift : s));
                if (updatedShift.status === "closed") {
                  setTimeout(() => {
                    handleSendDailyReport();
                  }, 500);
                }
              }}
              transactions={transactions}
              onSaveTransaction={handleSaveTransaction}
              sales={sales}
              onReprintReceipt={(s) => {
                setActiveReceiptSale(s);
                setReceiptAutoPrint(true);
                setIsReceiptOpen(true);
              }}
              onAddCustomItem={(name, price, category) => {
                const customId = -Date.now();
                setInvoice([
                  ...invoice,
                  {
                    id: customId,
                    name: name,
                    emoji: "🏷️",
                    price: price,
                    qty: 1,
                    maxQty: 99999,
                    taxRate: settings.taxRate
                  }
                ]);
              }}
              sidebarCollapsed={sidebarCollapsed}
              onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)}
            />
          )}

          {activePage === "scale" && (
            <ScaleView 
              products={products}
              sales={sales}
              invoice={invoice}
              currency={settings.currency}
              currentLang={currentLang}
              onSaveProduct={handleSaveProduct}
              onAddToInvoice={(productId, customQty, customUnit) => {
                handleAddToInvoice(productId, customQty, customUnit);
              }}
              onRemoveInvoiceItem={handleRemoveItem}
              onChInvoiceQty={handleChQty}
              onClearInvoice={() => setInvoice([])}
              onReprintReceipt={(s) => {
                setActiveReceiptSale(s);
                setReceiptAutoPrint(true);
                setIsReceiptOpen(true);
              }}
              onNavigateToPos={() => setActivePage("pos")}
            />
          )}

          {activePage === "suspended" && (
            <div className="p-6 min-h-full flex flex-col space-y-5 overflow-y-auto select-none pb-24 text-start leading-relaxed" dir={currentLang === "ar" ? "rtl" : "ltr"}>
              <div className="flex justify-between items-center gap-4 shrink-0">
                <h2 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-l from-white to-neutral-250">{t.suspended}</h2>
                <button
                  onClick={() => setActivePage("pos")}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-neutral-900 hover:bg-neutral-850 border border-neutral-850 rounded-xl text-xs text-neutral-350 cursor-pointer transition-all active:scale-95"
                >
                  {currentLang === "ar" ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
                  <span>{currentLang === "ar" ? "الرجوع للرئيسية" : "Back to Home"}</span>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 overflow-y-auto">
                {suspended.map((s) => (
                  <div key={s.id} className="bg-bg-card border border-neutral-900 rounded-2xl p-4 flex flex-col justify-between h-44">
                    <div>
                      <h4 className="font-extrabold text-white text-sm">{s.customer}</h4>
                      <p className="text-[10px] text-neutral-500 mt-0.5">{new Date(s.date).toLocaleString(currentLang === "ar" ? "ar-SA" : "en-US")}</p>
                      
                      <div className="flex flex-wrap gap-1 mt-3">
                        {s.items.slice(0, 3).map((it, idx) => (
                          <span key={idx} className="bg-neutral-950 px-2 py-0.5 rounded text-[10px] text-neutral-400">
                            {it.emoji && (it.emoji.startsWith("http") || it.emoji.startsWith("/") || it.emoji.startsWith("data:") || it.emoji.includes(".") || it.emoji.includes("static/")) ? (
                              <img src={it.emoji} alt={it.name} className="w-3.5 h-3.5 inline-block align-middle rounded-sm mr-1 object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <span className="inline-block mr-1 align-middle">{it.emoji || "📦"}</span>
                            )} {it.name}
                          </span>
                        ))}
                        {s.items.length > 3 && <span className="text-[9px] text-neutral-500 font-bold self-center">+{s.items.length - 3} {appLocalT.otherItems[currentLang]}</span>}
                      </div>
                    </div>

                    <div className="flex justify-between items-center pt-3 border-t border-neutral-900/60 mt-4 text-xs font-bold">
                      <span className="text-brand-primary">{t.total}: {s.items.reduce((sum, x) => sum + x.price * x.qty, 0).toFixed(0)} {settings.currency}</span>
                      <button 
                        onClick={() => handleRestoreSuspended(s)} 
                        className="px-3 py-1.5 bg-brand-primary/10 border border-brand-primary/20 text-brand-primary rounded-xl text-[10px] cursor-pointer hover:bg-brand-primary/15 transition-all"
                      >
                        {t.resumeCart}
                      </button>
                    </div>
                  </div>
                ))}
                {suspended.length === 0 && (
                  <div className="col-span-full py-20 text-center text-neutral-500 text-xs">
                    {currentLang === "ar" ? "لا توجد فواتير معلقة حالياً في الحافظة." : "No suspended invoices in the clipboard currently."}
                  </div>
                )}
              </div>
            </div>
          )}

          {activePage === "active_shift" && (
            <ActiveShiftView
              shifts={shifts}
              onSaveShift={(newShift) => setShifts([...shifts, newShift])}
              onUpdateShift={(updatedShift) => {
                setShifts(shifts.map((s) => s.id === updatedShift.id ? updatedShift : s));
                if (updatedShift.status === "closed") {
                  setTimeout(() => {
                    handleSendDailyReport();
                  }, 500);
                }
              }}
              transactions={transactions}
              onSaveTransaction={handleSaveTransaction}
              sales={sales}
              onReprintReceipt={(s) => {
                setActiveReceiptSale(s);
                setReceiptAutoPrint(true);
                setIsReceiptOpen(true);
              }}
              cashierName={settings.cashierName}
              storeName={settings.storeName}
              storeType={settings.storeType}
              vatNum={settings.vatNum}
              address={settings.address}
              currentLang={currentLang}
              currency={settings.currency}
              onNavigate={(page) => setActivePage(page)}
              products={products}
              onUpdateProduct={handleSaveProduct}
            />
          )}

          {activePage === "inventory" && (
            <InventoryView 
              products={products}
              taxClasses={DEFAULT_TAX_CLASSES}
              currency={settings.currency}
              defaultTaxRate={settings.taxRate}
              lowStockAlertLimit={settings.lowStockAlert}
              onSaveProduct={handleSaveProduct}
              onDeleteProduct={(id) => setProducts(products.map((p) => p.id === id ? { ...p, is_deleted: true } : p))}
              onExportCSV={() => alert(currentLang === "ar" ? "✅ تم تهيئة ملف CSV للتصدير بنجاح!" : "✅ CSV file initialized for export successfully!")}
              onImportSamples={() => handleOnboardingComplete([
                { name: currentLang === "ar" ? "قهوة كولد برو" : "Cold Brew Coffee", price: 18, category: currentLang === "ar" ? "مشروبات الباردة" : "Cold Drinks", emoji: "☕", qty: 40 },
                { name: currentLang === "ar" ? "سويت كورتادو دبل" : "Sweet Cortado Double", price: 14, category: currentLang === "ar" ? "مشروبات ساخنة" : "Hot Drinks", emoji: "☕", qty: 25 },
                { name: currentLang === "ar" ? "كرواسون فرنسي لوز" : "French Almond Croissant", price: 12, category: currentLang === "ar" ? "حلويات فرنسية" : "French Pastries", emoji: "🥐", qty: 15 }
              ], false)}
              currentLang={currentLang}
              onNavigate={(page) => setActivePage(page)}
              onBulkImportProducts={handleBulkImportProducts}
              storeName={settings.storeName}
            />
          )}

          {activePage === "reports" && (
            <ReportsView 
              sales={sales}
              products={products}
              transactions={transactions}
              currency={settings.currency}
              onReprintReceipt={(s) => {
                setActiveReceiptSale(s);
                setReceiptAutoPrint(true);
                setIsReceiptOpen(true);
              }}
              onExportCSV={() => alert(currentLang === "ar" ? "✅ تم تصدير بيانات سجل الفواتير والمجموع مسبقاً بنجاح." : "✅ Invoice log history and matches exported successfully.")}
              currentLang={currentLang}
              onSendDailyReport={handleSendDailyReport}
              onSendMonthlyReport={handleSendMonthlyReport}
              storeName={activeAccount?.storeName || ""}
              defaultPhone={activeAccount?.phone || ""}
              onNavigate={(page) => setActivePage(page)}
            />
          )}

          {activePage === "employees" && (
            <EmployeesView 
              employees={employees}
              attendance={attendance}
              debts={debts}
              currency={settings.currency}
              onSaveEmployee={handleSaveEmployee}
              onDeleteEmployee={(id) => setEmployees(employees.filter((x) => x.id !== id))}
              onPunchAttendance={handlePunchAttendance}
              onAddAdvanceAction={(empName) => {
                const amt = prompt(currentLang === "ar" ? `أدخل قيمة السلفة النقدية المخصصة للموظف ${empName}:` : `Enter advance payment amount for employee ${empName}:`);
                if (!amt) return;
                const val = parseFloat(amt);
                if (isNaN(val) || val <= 0) return;
                
                // Save physical debt entry
                handleSaveDebt(null, {
                  type: "employee",
                  debtorName: empName,
                  amount: val,
                  paid: 0,
                  desc: currentLang === "ar" ? "سلفة نقدية على الراتب" : "Salary Cash Advance",
                  status: "pending",
                  date: new Date().toISOString()
                });

                // Instantly register cashbox transaction layout for integrated outward cash flow tracking
                const activeShift = shifts.find((s) => s.isOpen && s.status === "open");
                const advancePayoutTx: CashTransaction = {
                  id: Date.now() + 5,
                  type: "out",
                  desc: currentLang === "ar" ? `[سلفة رواتب] تسليم دفعة سلفة نقدية للموظف: ${empName}` : `[Salary Advance] Paid cash advance outlay to employee: ${empName}`,
                  amount: val,
                  date: new Date().toISOString().slice(0, 10),
                  paymentMethod: "cash",
                  isBank: false,
                  cashier: settings.cashierName || "كاشير النظام",
                  shiftId: activeShift?.id
                };
                setTransactions((prev) => [...prev, advancePayoutTx]);

                alert(currentLang === "ar" ? `✅ تم قيد سلفة راتب بمقدار ${val} ر.س ومزامنتها بنجاح مع الصندوق.` : `✅ Salary advance of ${val} ${settings.currency} logged and synchronized with the cashbox successfully.`);
              }}
              onPaySalary={handlePaySalary}
              currentLang={currentLang}
              onNavigate={(page) => setActivePage(page)}
            />
          )}

          {activePage === "suppliers" && (
            <SuppliersView 
              suppliers={suppliers}
              purchases={purchases}
              currency={settings.currency}
              products={products}
              onSaveSupplier={handleSaveSupplier}
              onDeleteSupplier={(id) => setSuppliers(suppliers.filter((x) => x.id !== id))}
              onSavePurchaseOrder={handleSavePurchaseOrder}
              onBulkImportProducts={handleBulkImportProducts}
              onNavigate={(page) => {
                if (page === "unified_payments") {
                  setPaymentsInitialTab("supplier_payments");
                }
                setActivePage(page);
              }}
              currentLang={currentLang}
            />
          )}

          {activePage === "debts" && (
            <DebtsView 
              debts={debts}
              currency={settings.currency}
              onSaveDebt={handleSaveDebt}
              onDeleteDebt={handleDeleteDebt}
              onPayDebtInstallment={handlePayDebtInstallment}
              currentLang={currentLang}
              onNavigate={(page) => setActivePage(page)}
            />
          )}

          {activePage === "cashbox" && (
            <CashboxView 
              transactions={transactions}
              currency={settings.currency}
              onSaveTransaction={handleSaveTransaction}
              onDeleteTransaction={(id) => setTransactions(transactions.filter((x) => x.id !== id))}
              onNavigate={(page) => {
                if (page === "unified_payments") {
                  setPaymentsInitialTab("ai_insights");
                }
                setActivePage(page);
              }}
              shifts={shifts}
              onSaveShift={(newShift) => setShifts([...shifts, newShift])}
              onUpdateShift={(updatedShift) => {
                setShifts(shifts.map((s) => s.id === updatedShift.id ? updatedShift : s));
                if (updatedShift.status === "closed") {
                  setTimeout(() => {
                    handleSendDailyReport();
                  }, 500);
                }
              }}
              activeCashier={settings.cashierName}
              currentLang={currentLang}
              products={products}
              onUpdateProduct={handleSaveProduct}
              storeName={settings.storeName}
              storeVat={settings.vatNum}
              storeAddress={settings.address}
              logoUrl={settings.logoUrl}
            />
          )}

          {activePage === "support" && (
            <SupportView 
              settings={settings}
              account={(Object.values(accounts) as Account[]).find((a) => a.tenantId === currentTenant)}
              onClose={() => setActivePage("pos")}
              currentLang={currentLang}
            />
          )}

          {activePage === "pricing_plans" && (
            <SubscriptionPlansView 
              currentLang={currentLang}
              currency={settings.currency}
              isSubscribed={isStoreSubscribed}
              subscriptionExpiresAt={isStoreLifetime ? "lifetime" : (activeAccount?.subscriptionExpiresAt || activeAccount?.trialEndDate)}
              onActivateSubscription={(planId, isYearly) => handleActivateSubscription(planId, isYearly)}
            />
          )}

          {activePage === "unified_payments" && (
            <UnifiedPaymentsView 
              sales={sales}
              suppliers={suppliers}
              purchases={purchases}
              transactions={transactions}
              currency={settings.currency}
              onSaveTransaction={handleSaveTransaction}
              onRecordSupplierPayment={handleRecordSupplierPayment}
              onDeleteTransaction={(id) => setTransactions(transactions.filter((x) => x.id !== id))}
              currentLang={currentLang}
              initialSubTab={paymentsInitialTab}
              onNavigate={(page) => setActivePage(page)}
            />
          )}

          {activePage === "settings" && (
            <div className="p-6 h-full flex flex-col space-y-6 overflow-y-auto text-start select-none text-xs" dir={currentLang === "ar" ? "rtl" : "ltr"}>
              <div>
                <h2 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-l from-white to-neutral-250">{t.settingsTitle}</h2>
                <p className="text-[10px] text-neutral-500 mt-0.5">{t.settingsSub}</p>
              </div>

              {/* 170 Global Countries & Language Configurator Card */}
              <div className="bg-gradient-to-r from-emerald-950/60 via-lime-950/40 to-yellow-950/30 border border-lime-500/40 p-5 rounded-2xl space-y-4 shrink-0 text-right shadow-lg shadow-lime-950/10">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <h4 className="text-sm font-black text-yellow-300 flex items-center gap-2 justify-start">
                      <Sparkles size={16} className="text-lime-400 animate-pulse" />
                      <span>{currentLang === "ar" ? "🌍 تهيئة الدولة واللغة والنظام (170 دولة حول العالم)" : "🌍 Country, Language & System Localization (170 Countries)"}</span>
                    </h4>
                    <p className="text-[10px] text-lime-200/90 mt-1">
                      {currentLang === "ar"
                        ? "اختر دولتك ولغتك المفضلين لتغيير العملة، نسبة الضريبة، الهيئة الضريبية، ولغة الواجهة فورياً."
                        : "Select your country and preferred language to apply official VAT rates, currency, tax authority & UI language instantly."}
                    </p>
                  </div>
                  
                  <button
                    onClick={() => setIsCountryModalOpen(true)}
                    className="px-4 py-2 bg-gradient-to-r from-lime-400 via-emerald-400 to-yellow-300 text-slate-950 font-black rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-lime-500/20 transition-all cursor-pointer border border-yellow-300 shrink-0 hover:scale-102"
                  >
                    <span>{GLOBAL_COUNTRIES.find(c => c.code === settings.countryCode)?.flag || "🇸🇦"}</span>
                    <span>{currentLang === "ar" ? "تحديد الدولة من بين 170 دولة 🌍" : "Select Country (170 Countries) 🌍"}</span>
                  </button>
                </div>

                {/* Quick Country Selector Bar */}
                <div className="flex items-center gap-2 overflow-x-auto pt-2 pb-1 scrollbar-none border-t border-lime-500/20">
                  <span className="text-[10px] text-yellow-300/90 font-bold shrink-0">{currentLang === "ar" ? "الدول الأكثر اختياراً:" : "Popular Countries:"}</span>
                  {GLOBAL_COUNTRIES.slice(0, 10).map((country) => {
                    const isSelected = settings.countryCode === country.code || (!settings.countryCode && country.code === "SA");
                    return (
                      <button
                        key={country.code}
                        onClick={() => handleSelectCountry(country)}
                        className={`px-2.5 py-1 rounded-xl text-[10px] font-bold shrink-0 transition-all cursor-pointer flex items-center gap-1.5 border ${
                          isSelected
                            ? "bg-gradient-to-r from-lime-400 to-yellow-300 text-slate-950 border-yellow-300 font-black shadow-md shadow-lime-500/20"
                            : "bg-emerald-950/60 hover:bg-lime-900/40 text-lime-200 border-lime-500/30"
                        }`}
                      >
                        <span>{country.flag}</span>
                        <span>{currentLang === "ar" ? country.nameAr : country.nameEn}</span>
                        <span className="opacity-75 font-mono text-[9px]">({country.currency})</span>
                      </button>
                    );
                  })}
                  <button
                    onClick={() => setIsCountryModalOpen(true)}
                    className="px-2.5 py-1 rounded-xl text-[10px] font-extrabold bg-yellow-400/20 text-yellow-300 border border-yellow-400/40 hover:bg-yellow-400/30 shrink-0 cursor-pointer"
                  >
                    +{GLOBAL_COUNTRIES.length - 10} {currentLang === "ar" ? "دولة أخرى..." : "more countries..."}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-bg-card border border-neutral-900 p-5 rounded-2xl space-y-4">
                  <span className="font-extrabold text-brand-primary block text-sm border-b border-neutral-900 pb-2">{t.taxIdentitySettings}</span>
                  
                  <div className="space-y-1">
                    <span className="text-[11px] text-neutral-450 block font-bold">{t.storeNameLabel}</span>
                    <input type="text" value={settings.storeName} onChange={(e) => setSettings({ ...settings, storeName: e.target.value })} className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs" />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <span className="text-[11px] text-neutral-450 block font-bold">{t.zatcaVatNum}</span>
                      <input type="text" value={settings.vatNum} onChange={(e) => setSettings({ ...settings, vatNum: e.target.value })} className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs font-mono" />
                    </div>
                    <div className="space-y-1">
                      <span className="text-[11px] text-neutral-450 block font-bold">{t.cashierNameLabel}</span>
                      <input 
                        type="text" 
                        disabled 
                        value={settings.cashierName || "المسؤول (كاشير تلقائي)"} 
                        className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs opacity-60 cursor-not-allowed select-none text-neutral-400 font-bold" 
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] text-neutral-450 block font-bold">{t.addressLabel}</span>
                    <input type="text" value={settings.address} onChange={(e) => setSettings({ ...settings, address: e.target.value })} className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs" />
                  </div>

                  {/* Multi-lingual Selector */}
                  <div className="space-y-1 pt-2 border-t border-neutral-900/40">
                    <span className="text-[11px] text-purple-400 block font-bold">🌐 {t.selectLanguage}</span>
                    <select
                      value={currentLang}
                      onChange={(e) => {
                        const newL = e.target.value as LanguageCode;
                        setCurrentLang(newL);
                        setSettings({ ...settings, language: newL });
                      }}
                      className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs font-bold text-neutral-300 cursor-pointer"
                    >
                      <option value="ar">🇸🇦 العربية (Arabic)</option>
                      <option value="en">🇺🇸 English</option>
                      <option value="fr">🇫🇷 Français (French)</option>
                      <option value="de">🇩🇪 Deutsch (German)</option>
                      <option value="hi">🇮🇳 हिन्दी (Hindi)</option>
                      <option value="es">🇪🇸 Español (Spanish)</option>
                    </select>
                  </div>
                </div>

                <div className="bg-bg-card border border-neutral-900 p-5 rounded-2xl space-y-4 flex flex-col justify-between">
                  <div className="space-y-4">
                    <span className="font-extrabold text-brand-primary block text-sm border-b border-neutral-950 pb-2">{t.invoiceAndInvSettings}</span>
                    
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <span className="text-[11px] text-neutral-450 block font-bold">{t.taxRateLabel}</span>
                        <input type="number" value={settings.taxRate} onChange={(e) => setSettings({ ...settings, taxRate: parseInt(e.target.value) || 15 })} className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-center" />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[11px] text-neutral-450 block font-bold">{t.currencyLabel}</span>
                        <input type="text" value={settings.currency} onChange={(e) => setSettings({ ...settings, currency: e.target.value })} className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-center font-bold text-neutral-350" />
                      </div>
                    </div>

                    <div className="flex justify-between items-center">
                      <div className="text-start">
                        <span className="text-[11px] text-neutral-200 block font-bold">{t.allowNegStockLabel}</span>
                        <span className="text-[10px] text-neutral-500">{t.allowNegStockSub}</span>
                      </div>
                      <input type="checkbox" checked={settings.allowNegStock} onChange={(e) => setSettings({ ...settings, allowNegStock: e.target.checked })} className="w-4 h-4 ml-2" />
                    </div>

                    <div className="flex justify-between items-center">
                      <div className="text-start">
                        <span className="text-[11px] text-neutral-200 block font-bold">{t.priceIncludesTaxLabel}</span>
                        <span className="text-[10px] text-neutral-500">{t.priceIncludesTaxSub}</span>
                      </div>
                      <input type="checkbox" checked={settings.priceIncludesTax} onChange={(e) => setSettings({ ...settings, priceIncludesTax: e.target.checked })} className="w-4 h-4 ml-2" />
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-neutral-900/40">
                      <div className="text-start">
                        <span className="text-[11px] text-emerald-300 block font-bold flex items-center gap-1.5">
                          <Scale size={14} className="text-emerald-400" />
                          <span>{currentLang === "ar" ? "تفعيل البيع بالوزن والميزان الذكي" : "Enable Smart Scale & Weighted Items"}</span>
                        </span>
                        <span className="text-[10px] text-neutral-500">
                          {currentLang === "ar" 
                            ? "إظهار قسم الميزان الذكي، حاسبة الكيلوجرام والجرامات، وباركودات الميزان الإلكترونية" 
                            : "Show dedicated scale section, live KG calculator & electronic scale barcodes"}
                        </span>
                      </div>
                      <input 
                        type="checkbox" 
                        checked={settings.hasWeightedProducts ?? false} 
                        onChange={(e) => setSettings({ ...settings, hasWeightedProducts: e.target.checked })} 
                        className="w-4 h-4 ml-2 accent-emerald-500 cursor-pointer" 
                      />
                    </div>

                    {currentTenant === "01003444138" && (
                      <div className="flex justify-between gap-4 items-center pt-2 border-t border-neutral-900/30">
                        <div className="text-start flex-grow">
                          <span className="text-[11px] text-red-400 block font-bold">{appLocalT.stealthAdminLabel[currentLang]}</span>
                          <span className="text-[9px] text-neutral-500 block">{appLocalT.stealthAdminSub[currentLang]}</span>
                        </div>
                        <input 
                          type="checkbox" 
                          checked={settings.stealthAdminMode || false} 
                          onChange={(e) => setSettings({ ...settings, stealthAdminMode: e.target.checked })} 
                          className="w-4 h-4 ml-2 accent-red-500 shrink-0 cursor-pointer" 
                        />
                      </div>
                    )}
                  </div>

                    {/* Manual trigger for Admin Dashboard - strictly visible ONLY on Manager account (01003444138) */}
                    {currentTenant === "01003444138" && (
                      <button 
                        onClick={() => setIsAdminOpen(true)}
                        className="w-full py-3.5 bg-gradient-to-r from-sky-600 via-teal-600 to-emerald-600 hover:from-sky-500 hover:to-emerald-500 text-white border border-teal-300/40 rounded-2xl text-xs font-black cursor-pointer transition-all text-center flex items-center justify-center gap-2 shadow-lg shadow-teal-600/20 mb-3"
                      >
                        <ShieldCheck size={16} className="text-white" />
                        <span>
                          {currentLang === "ar" ? "🛡️ الدخول إلى لوحة تحكم وإدارة المتاجر المشتركة (صفحة المدير العام)" : "🛡️ Access Admin & Subscriber Management Panel (Manager Only)"}
                        </span>
                      </button>
                    )}

                  <button onClick={handleResetDatabase} className="w-full py-2.5 bg-red-500/10 border border-red-500/30 rounded-xl text-[11px] text-brand-coral font-black cursor-pointer hover:bg-red-500/15 transition-all text-center flex items-center justify-center gap-1.5">
                    <RotateCcw size={12} />
                    <span>{t.resetDbBtn}</span>
                  </button>
                </div>
              </div>

              {/* 🎨 STORE LOGO & VISUAL IDENTITY CUSTOMIZATION */}
              <div className="bg-bg-card border border-neutral-900 p-5 rounded-2xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-900 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                      <Sparkles size={18} />
                    </div>
                    <div>
                      <span className="font-extrabold text-amber-300 block text-sm">
                        {currentLang === "ar" ? "🖼️ شعار المتجر واللوقو والهوية البصرية" : "🖼️ Store Logo & Visual Identity"}
                      </span>
                      <span className="text-[10px] text-neutral-450 block">
                        {currentLang === "ar" 
                          ? "اختيار صورة أو لوقو مخصص لكل متجر ليظهر في رأس النظام، القائمة الجانبية، وعلى الفاتورة المطبوعة"
                          : "Upload or choose a preset logo to display in the header, sidebar, and printed receipts"}
                      </span>
                    </div>
                  </div>
                  {settings.logoUrl && (
                    <span className="text-[10px] bg-emerald-500/15 text-emerald-400 px-2.5 py-1 rounded-full font-bold border border-emerald-500/30 w-fit">
                      {currentLang === "ar" ? "الشعار مفعل ✓" : "Logo Active ✓"}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Left: Upload and Preview */}
                  <div className="md:col-span-1 flex flex-col items-center justify-center p-4 bg-neutral-900/60 border border-neutral-800 rounded-2xl text-center space-y-3">
                    <div className="w-24 h-24 rounded-2xl bg-neutral-800/80 border-2 border-dashed border-amber-400/40 flex items-center justify-center overflow-hidden p-2 relative group shadow-inner">
                      {settings.logoUrl ? (
                        <img 
                          src={settings.logoUrl} 
                          alt="Store Logo" 
                          className="w-full h-full object-contain"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="text-center text-neutral-500">
                          <ImageIcon size={28} className="mx-auto mb-1 opacity-50" />
                          <span className="text-[9px] block font-bold">{currentLang === "ar" ? "بدون شعار" : "No Logo"}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 w-full">
                      <label className="flex-1 px-3 py-2 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-xs font-bold rounded-xl border border-amber-500/30 transition-all cursor-pointer text-center">
                        <span>{currentLang === "ar" ? "رفع لوقو من جهازك" : "Upload File"}</span>
                        <input 
                          type="file" 
                          accept="image/*" 
                          className="hidden" 
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            if (file.size > 2 * 1024 * 1024) {
                              alert(currentLang === "ar" ? "حجم الصورة كبير جداً. يرجى اختيار صورة أقل من 2 ميجابايت." : "Image too large. Max 2MB.");
                              return;
                            }
                            const reader = new FileReader();
                            reader.onload = (ev) => {
                              const res = ev.target?.result as string;
                              if (res) {
                                setSettings({ ...settings, logoUrl: res });
                              }
                            };
                            reader.readAsDataURL(file);
                          }}
                        />
                      </label>
                      {settings.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setSettings({ ...settings, logoUrl: undefined })}
                          className="p-2 bg-red-500/15 hover:bg-red-500/25 text-red-400 rounded-xl border border-red-500/30 transition-all cursor-pointer"
                          title={currentLang === "ar" ? "حذف اللوقو" : "Remove Logo"}
                        >
                          <RotateCcw size={14} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Right: Quick Category Logo Presets */}
                  <div className="md:col-span-2 space-y-2">
                    <span className="text-[11px] text-neutral-300 font-bold block">
                      {currentLang === "ar" ? "أو اختر لوقو وأيقونة معتمدة فورياً حسب نشاط متجرك:" : "Or select an instant category preset logo:"}
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                      {STORE_LOGO_PRESETS.map((preset) => {
                        const isSelected = settings.logoUrl === preset.logoUrl;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setSettings({ ...settings, logoUrl: preset.logoUrl })}
                            className={`p-2.5 rounded-xl border text-right transition-all cursor-pointer flex items-center gap-2 ${
                              isSelected
                                ? "bg-amber-500/20 border-amber-400 text-amber-200 shadow-md font-bold"
                                : "bg-bg-input border-neutral-850 text-neutral-350 hover:border-neutral-700"
                            }`}
                          >
                            <span className="text-base">{preset.icon}</span>
                            <span className="text-[10.5px] truncate">{preset.nameAr}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* 🕒 TIMEZONE, DATE & CALENDAR SYSTEM CONFIGURATION */}
              <div className="bg-bg-card border border-neutral-900 p-5 rounded-2xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-900 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
                      <Clock size={18} />
                    </div>
                    <div>
                      <span className="font-extrabold text-blue-300 block text-sm">
                        {currentLang === "ar" ? "🌍 ضبط الوقت، التاريخ، والمنطقة الزمنية (لجميع البلدان)" : "🌍 Timezone, Date & Calendar Calibration"}
                      </span>
                      <span className="text-[10px] text-neutral-450 block">
                        {currentLang === "ar" 
                          ? "معايرة دقيقة لساعة النظام وتاريخ الفواتير حسب الدولة، مع دعم التقويم الهجري والميلادي"
                          : "Calibrate system time, offset, 12/24 hour display, and Gregorian / Hijri calendar"}
                      </span>
                    </div>
                  </div>

                  {/* Real-time Live Clock Preview Badge */}
                  <div className="bg-blue-950/60 border border-blue-800/40 px-3 py-1.5 rounded-xl flex items-center gap-2 text-blue-300 font-mono text-xs shadow-sm">
                    <Clock size={13} className="text-blue-400 animate-spin" style={{ animationDuration: "12s" }} />
                    <span className="font-bold">{currentTime || "00:00:00"}</span>
                    <span className="text-[10px] text-blue-200/80 font-sans border-r border-blue-800 pr-2 mr-1">{currentDate}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Timezone & Manual Offset */}
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <span className="text-[11px] text-neutral-350 block font-bold">
                        {currentLang === "ar" ? "المنطقة الزمنية للمتجر (Timezone):" : "Store Timezone:"}
                      </span>
                      <select
                        value={settings.timezone || "Asia/Riyadh"}
                        onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                        className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-neutral-200 font-bold cursor-pointer"
                      >
                        {GLOBAL_TIMEZONES.map((tz) => (
                          <option key={tz.value} value={tz.value}>
                            {currentLang === "ar" ? `${tz.flag} ${tz.nameAr} (${tz.offset})` : `${tz.flag} ${tz.nameEn} (${tz.offset})`}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between items-center text-[11px]">
                        <span className="text-neutral-350 font-bold">{currentLang === "ar" ? "تعديل فارق الساعات يدوياً (Offset):" : "Manual Hour Offset:"}</span>
                        <span className="font-mono text-blue-400 font-bold">
                          {(settings.timeOffsetHours || 0) >= 0 ? `+${settings.timeOffsetHours || 0}` : settings.timeOffsetHours} {currentLang === "ar" ? "ساعة" : "hrs"}
                        </span>
                      </div>
                      <input 
                        type="range" 
                        min="-12" 
                        max="14" 
                        step="1"
                        value={settings.timeOffsetHours || 0} 
                        onChange={(e) => setSettings({ ...settings, timeOffsetHours: parseInt(e.target.value) || 0 })} 
                        className="w-full accent-blue-500 cursor-pointer" 
                      />
                    </div>
                  </div>

                  {/* Calendar Format & 12/24 Hours */}
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <span className="text-[11px] text-neutral-350 block font-bold">
                        {currentLang === "ar" ? "نظام التقويم والتاريخ في الفواتير والنظام:" : "Calendar & Date Format:"}
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => setSettings({ ...settings, dateFormatType: "gregorian" })}
                          className={`p-2 rounded-xl border text-center transition-all cursor-pointer text-xs font-bold ${
                            !settings.dateFormatType || settings.dateFormatType === "gregorian"
                              ? "bg-blue-500/20 border-blue-400 text-blue-200 shadow-sm"
                              : "bg-bg-input border-neutral-850 text-neutral-400"
                          }`}
                        >
                          <span>{currentLang === "ar" ? "📅 ميلادي" : "Gregorian"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSettings({ ...settings, dateFormatType: "hijri" })}
                          className={`p-2 rounded-xl border text-center transition-all cursor-pointer text-xs font-bold ${
                            settings.dateFormatType === "hijri"
                              ? "bg-blue-500/20 border-blue-400 text-blue-200 shadow-sm"
                              : "bg-bg-input border-neutral-850 text-neutral-400"
                          }`}
                        >
                          <span>{currentLang === "ar" ? "🌙 هجري" : "Hijri"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSettings({ ...settings, dateFormatType: "both" })}
                          className={`p-2 rounded-xl border text-center transition-all cursor-pointer text-xs font-bold ${
                            settings.dateFormatType === "both"
                              ? "bg-blue-500/20 border-blue-400 text-blue-200 shadow-sm"
                              : "bg-bg-input border-neutral-850 text-neutral-400"
                          }`}
                        >
                          <span>{currentLang === "ar" ? "✨ كلاهما" : "Both"}</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[11px] text-neutral-350 block font-bold">
                        {currentLang === "ar" ? "تنسيق عرض الوقت بالساعات:" : "Time Format:"}
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setSettings({ ...settings, timeFormatType: "12h" })}
                          className={`p-2 rounded-xl border text-center transition-all cursor-pointer text-xs font-bold ${
                            !settings.timeFormatType || settings.timeFormatType === "12h"
                              ? "bg-blue-500/20 border-blue-400 text-blue-200 shadow-sm"
                              : "bg-bg-input border-neutral-850 text-neutral-400"
                          }`}
                        >
                          <span>{currentLang === "ar" ? "12 ساعة (ص / م)" : "12-Hour (AM/PM)"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSettings({ ...settings, timeFormatType: "24h" })}
                          className={`p-2 rounded-xl border text-center transition-all cursor-pointer text-xs font-bold ${
                            settings.timeFormatType === "24h"
                              ? "bg-blue-500/20 border-blue-400 text-blue-200 shadow-sm"
                              : "bg-bg-input border-neutral-850 text-neutral-400"
                          }`}
                        >
                          <span>{currentLang === "ar" ? "24 ساعة (عسكري/دولي)" : "24-Hour"}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Auto Backup on Exit Toggle */}
                <div className="flex justify-between items-center pt-3 border-t border-neutral-900/50 bg-blue-950/20 p-3 rounded-xl border border-blue-900/30">
                  <div className="text-start">
                    <span className="text-xs text-blue-300 block font-black">
                      {currentLang === "ar" ? "🛡️ النسخ الاحتياطي التلقائي عند إغلاق/الخروج من البرنامج" : "🛡️ Automatic Daily Backup on Exit"}
                    </span>
                    <span className="text-[10px] text-neutral-400 block mt-0.5">
                      {currentLang === "ar"
                        ? "تصدير نسخة احتياطية فورية (.json) لجهازك وتلخيص مبيعات اليوم عند تسجيل الخروج لحفظ كافة المعاملات"
                        : "Prompt instant .json backup download and daily Z-Report summary when exiting the app"}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.autoBackupOnExit ?? true}
                    onChange={(e) => setSettings({ ...settings, autoBackupOnExit: e.target.checked })}
                    className="w-5 h-5 accent-blue-500 cursor-pointer shrink-0 ml-3"
                  />
                </div>
              </div>

              {/* Full Data Backup, Restore & Code Migration Section */}
              <div className="bg-gradient-to-br from-[#0c1a2c] via-[#091522] to-[#070e17] border-2 border-blue-500/30 p-5 sm:p-6 rounded-3xl space-y-5 shadow-xl relative overflow-hidden">
                {/* Visual Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-blue-500/20 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-blue-500/20 border border-blue-400/40 text-blue-400 flex items-center justify-center shadow-md shadow-blue-500/10 shrink-0">
                      <Database size={22} />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-white flex items-center gap-2">
                        <span>{currentLang === "ar" ? "📦 مركز النسخ الاحتياطي واستعادة البيانات والترحيل البرمجي" : "📦 Full Backup, Restore & Code Migration Hub"}</span>
                        <span className="text-[10px] bg-blue-500/20 text-blue-300 px-2.5 py-0.5 rounded-full border border-blue-400/30 font-bold">
                          {currentLang === "ar" ? "حماية وتحديث 100%" : "Zero Data Loss"}
                        </span>
                      </h3>
                      <p className="text-xs text-blue-200/70 font-bold mt-0.5">
                        {currentLang === "ar" 
                          ? "حفظ نسخة شاملة من جميع المنتجات، الفواتير، المعاملات، الحسابات، والديون لإرسالها أثناء تحديثات وتطوير البرنامج واسترجاعها بضغطة زر واحدة."
                          : "Export and import your complete database (products, sales, debts, employees) for safe updates and migration."}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsBackupModalOpen(true)}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs rounded-xl transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2 cursor-pointer active:scale-95 shrink-0"
                  >
                    <Layers size={15} />
                    <span>{currentLang === "ar" ? "فتح نافذة النسخ المتقدمة ↗" : "Open Full Backup Hub ↗"}</span>
                  </button>
                </div>

                {/* Live Data Summary Pills */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="bg-blue-950/40 border border-blue-800/30 p-3 rounded-2xl text-center">
                    <span className="text-[10px] text-blue-300/80 font-bold block mb-1">
                      {currentLang === "ar" ? "المنتجات المسجلة" : "Total Products"}
                    </span>
                    <span className="text-lg font-black text-white font-mono">
                      {products.filter(p => !p.is_deleted).length}
                    </span>
                  </div>
                  <div className="bg-emerald-950/40 border border-emerald-800/30 p-3 rounded-2xl text-center">
                    <span className="text-[10px] text-emerald-300/80 font-bold block mb-1">
                      {currentLang === "ar" ? "الفواتير والمبيعات" : "Sales Records"}
                    </span>
                    <span className="text-lg font-black text-emerald-300 font-mono">
                      {sales.length}
                    </span>
                  </div>
                  <div className="bg-purple-950/40 border border-purple-800/30 p-3 rounded-2xl text-center">
                    <span className="text-[10px] text-purple-300/80 font-bold block mb-1">
                      {currentLang === "ar" ? "المعاملات وسجل النقدية" : "Cashbox Logs"}
                    </span>
                    <span className="text-lg font-black text-purple-300 font-mono">
                      {transactions.length}
                    </span>
                  </div>
                  <div className="bg-amber-950/40 border border-amber-800/30 p-3 rounded-2xl text-center">
                    <span className="text-[10px] text-amber-300/80 font-bold block mb-1">
                      {currentLang === "ar" ? "سجلات الديون والعملاء" : "Customer Debts"}
                    </span>
                    <span className="text-lg font-black text-amber-300 font-mono">
                      {debts.length}
                    </span>
                  </div>
                </div>

                {/* Direct Action Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  {/* 1. Download Backup JSON */}
                  <button
                    type="button"
                    onClick={() => {
                      const payload = createStoreBackupPayload({
                        tenantId: currentTenant || "main",
                        products,
                        sales,
                        suspended,
                        debts,
                        employees,
                        attendance,
                        suppliers,
                        purchases,
                        transactions,
                        shifts,
                        customReports,
                        settings,
                        customNavLabels,
                        selectedStickers
                      });
                      downloadBackupJsonFile(payload);
                    }}
                    className="p-3.5 bg-blue-500/15 hover:bg-blue-500/25 border border-blue-400/40 rounded-2xl text-right transition-all cursor-pointer flex items-center justify-between group active:scale-95"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <Download size={16} />
                      </div>
                      <div>
                        <span className="text-xs font-black text-white block">
                          {currentLang === "ar" ? "تحميل ملف النسخة (.json)" : "Download Backup File (.json)"}
                        </span>
                        <span className="text-[9.5px] text-blue-300/70 font-bold block">
                          {currentLang === "ar" ? "تصدير فوري لكامل البيانات لملف بجهازك" : "Instant JSON export to your device"}
                        </span>
                      </div>
                    </div>
                    <ArrowDownToLine size={14} className="text-blue-400 group-hover:translate-y-0.5 transition-transform" />
                  </button>

                  {/* 2. Copy Code for AI / Code Migration */}
                  <button
                    type="button"
                    onClick={() => {
                      const payload = createStoreBackupPayload({
                        tenantId: currentTenant || "main",
                        products,
                        sales,
                        suspended,
                        debts,
                        employees,
                        attendance,
                        suppliers,
                        purchases,
                        transactions,
                        shifts,
                        customReports,
                        settings,
                        customNavLabels,
                        selectedStickers
                      });
                      navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
                      alert(
                        currentLang === "ar" 
                          ? "📋 تم نسخ كود النسخة الاحتياطية بنجاح إلى الحافظة! يمكنك لصقه مباشرة في الشات أو الكود ليتم تسجيل كل شيء من نفسه." 
                          : "📋 Backup JSON code copied to clipboard! You can paste it into the code/chat."
                      );
                    }}
                    className="p-3.5 bg-teal-500/15 hover:bg-teal-500/25 border border-teal-400/40 rounded-2xl text-right transition-all cursor-pointer flex items-center justify-between group active:scale-95"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-teal-500/20 text-teal-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <Copy size={16} />
                      </div>
                      <div>
                        <span className="text-xs font-black text-white block">
                          {currentLang === "ar" ? "نسخ كود الترحيل للبرنامج" : "Copy Code for Migration"}
                        </span>
                        <span className="text-[9.5px] text-teal-300/70 font-bold block">
                          {currentLang === "ar" ? "لصقه في الشات لتسجيل البيانات تلقائياً" : "Copy raw JSON to clipboard"}
                        </span>
                      </div>
                    </div>
                    <Copy size={14} className="text-teal-400 group-hover:scale-110 transition-transform" />
                  </button>

                  {/* 3. Restore / Import Modal */}
                  <button
                    type="button"
                    onClick={() => setIsBackupModalOpen(true)}
                    className="p-3.5 bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/40 rounded-2xl text-right transition-all cursor-pointer flex items-center justify-between group active:scale-95"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <Upload size={16} />
                      </div>
                      <div>
                        <span className="text-xs font-black text-white block">
                          {currentLang === "ar" ? "استيراد واسترجاع نسخة" : "Import & Restore"}
                        </span>
                        <span className="text-[9.5px] text-purple-300/70 font-bold block">
                          {currentLang === "ar" ? "رفع ملف أو لصق كود وتطبيقها فوراً" : "Upload file or paste code"}
                        </span>
                      </div>
                    </div>
                    <Upload size={14} className="text-purple-400 group-hover:-translate-y-0.5 transition-transform" />
                  </button>
                </div>
              </div>

              {/* Custom Store QR Code Settings */}
              <div className="bg-bg-card border border-neutral-900 p-5 rounded-2xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-900 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center">
                      <QrCode size={18} />
                    </div>
                    <div>
                      <span className="font-extrabold text-teal-300 block text-sm">
                        {currentLang === "ar" ? "إعدادات رمز الاستجابة السريعة (QR Code) للفواتير" : "Store Receipt QR Code Configuration"}
                      </span>
                      <span className="text-[10px] text-neutral-450 block">
                        {currentLang === "ar" 
                          ? "تخصيص كود QR المطبوع على الفاتورة لكل متجر (الرمز الضريبي، رابط تقييم/موقع، أو صورة خاصة)"
                          : "Configure store-specific QR code on receipts (Tax e-Invoice, custom link, or uploaded store QR image)"}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] bg-teal-500/10 text-teal-400 px-2.5 py-1 rounded-full font-bold border border-teal-500/20 w-fit">
                    {currentLang === "ar" ? "طباعة واضحة 100% ✓" : "High Contrast Print ✓"}
                  </span>
                </div>

                {/* QR Mode Selector */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, qrCodeType: "zatca_auto" })}
                    className={`p-3 rounded-xl border text-right transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                      !settings.qrCodeType || settings.qrCodeType === "zatca_auto"
                        ? "bg-teal-500/15 border-teal-400/50 text-teal-200 shadow-sm shadow-teal-500/10"
                        : "bg-bg-input border-neutral-850 text-neutral-400 hover:border-neutral-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black">
                        {currentLang === "ar" ? "⚡ الفوترة الإلكترونية (تلقائي)" : "⚡ Auto Tax e-Invoice"}
                      </span>
                      {(!settings.qrCodeType || settings.qrCodeType === "zatca_auto") && (
                        <CheckCircle2 size={14} className="text-teal-400" />
                      )}
                    </div>
                    <span className="text-[9.5px] text-neutral-450 leading-relaxed">
                      {currentLang === "ar" ? "تشفير TLV Base64 القياسي لمتطلبات هيئة الزكاة والضريبة والجمارك" : "Standard TLV Base64 ZATCA/Tax e-Invoice QR"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, qrCodeType: "custom_link" })}
                    className={`p-3 rounded-xl border text-right transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                      settings.qrCodeType === "custom_link"
                        ? "bg-teal-500/15 border-teal-400/50 text-teal-200 shadow-sm shadow-teal-500/10"
                        : "bg-bg-input border-neutral-850 text-neutral-400 hover:border-neutral-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black">
                        {currentLang === "ar" ? "🔗 رابط مخصص (تقييم/موقع)" : "🔗 Custom Store Link"}
                      </span>
                      {settings.qrCodeType === "custom_link" && (
                        <CheckCircle2 size={14} className="text-teal-400" />
                      )}
                    </div>
                    <span className="text-[9.5px] text-neutral-450 leading-relaxed">
                      {currentLang === "ar" ? "رابط تقييم جوجل ماب، موقع المتجر، صفحة انستغرام أو واتساب" : "Google Maps review, website, Instagram or WhatsApp link"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, qrCodeType: "custom_image" })}
                    className={`p-3 rounded-xl border text-right transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                      settings.qrCodeType === "custom_image"
                        ? "bg-teal-500/15 border-teal-400/50 text-teal-200 shadow-sm shadow-teal-500/10"
                        : "bg-bg-input border-neutral-850 text-neutral-400 hover:border-neutral-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black">
                        {currentLang === "ar" ? "🖼️ رفع صورة QR خاصة بالمتجر" : "🖼️ Upload Store QR Image"}
                      </span>
                      {settings.qrCodeType === "custom_image" && (
                        <CheckCircle2 size={14} className="text-teal-400" />
                      )}
                    </div>
                    <span className="text-[9.5px] text-neutral-450 leading-relaxed">
                      {currentLang === "ar" ? "رفع صورة كود QR الجاهز الخاص بمتجرك مباشرة من جهازك" : "Upload your pre-existing store QR code graphic image"}
                    </span>
                  </button>
                </div>

                {/* Conditional Inputs based on QR Type */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                  <div className="md:col-span-2 space-y-3">
                    {settings.qrCodeType === "custom_link" && (
                      <div className="space-y-1.5 animate-fade-in">
                        <span className="text-[11px] text-teal-300 block font-bold flex items-center gap-1.5">
                          <LinkIcon size={13} />
                          <span>{currentLang === "ar" ? "الرابط أو العنوان المخصص (URL / Link):" : "Custom Link / URL:"}</span>
                        </span>
                        <input
                          type="url"
                          value={settings.customQrUrl || ""}
                          placeholder={currentLang === "ar" ? "https://maps.app.goo.gl/... أو https://instagram.com/..." : "https://maps.app.goo.gl/... or https://yourstore.com"}
                          onChange={(e) => setSettings({ ...settings, customQrUrl: e.target.value })}
                          className="w-full bg-bg-input border border-neutral-850 px-3 py-2.5 rounded-xl text-xs font-mono text-teal-200 focus:border-teal-400 transition-colors"
                          dir="ltr"
                        />
                        <span className="text-[9.5px] text-neutral-450 block">
                          {currentLang === "ar" 
                            ? "💡 سيقوم النظام تلقائياً بتوليد كود QR فوري عالي التباين والدقة يطبع بسلاسة على الطابعات الحرارية وطباعة النظام."
                            : "💡 The system automatically generates a crisp, high-contrast QR code optimized for thermal printing."}
                        </span>
                      </div>
                    )}

                    {settings.qrCodeType === "custom_image" && (
                      <div className="space-y-2 animate-fade-in">
                        <span className="text-[11px] text-teal-300 block font-bold flex items-center gap-1.5">
                          <ImageIcon size={13} />
                          <span>{currentLang === "ar" ? "اختيار صورة كود QR للمتجر:" : "Select Store QR Image:"}</span>
                        </span>
                        
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-xl cursor-pointer shadow-md transition-all active:scale-95">
                            <Upload size={14} />
                            <span>{currentLang === "ar" ? "اختيار صورة من الجهاز..." : "Browse Image..."}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const reader = new FileReader();
                                  reader.onload = () => {
                                    if (typeof reader.result === "string") {
                                      setSettings({ ...settings, customQrImage: reader.result });
                                    }
                                  };
                                  reader.readAsDataURL(file);
                                }
                              }}
                            />
                          </label>

                          {settings.customQrImage && (
                            <button
                              type="button"
                              onClick={() => setSettings({ ...settings, customQrImage: "" })}
                              className="px-3 py-2.5 bg-red-500/15 hover:bg-red-500/25 text-red-400 text-xs font-bold rounded-xl border border-red-500/30 transition-all cursor-pointer"
                            >
                              {currentLang === "ar" ? "إزالة الصورة" : "Remove"}
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Custom Title Label on Printed Receipt */}
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[11px] text-neutral-450 block font-bold">
                        {currentLang === "ar" ? "عنوان/تسمية الرمز المطبوع أسفل QR في الفاتورة (اختياري):" : "Custom Label Below QR on Receipt (Optional):"}
                      </span>
                      <input
                        type="text"
                        value={settings.customQrTitle || ""}
                        placeholder={
                          settings.qrCodeType === "custom_link"
                            ? (currentLang === "ar" ? "مثال: قيمنا على خرائط جوجل 🌟" : "e.g. Rate us on Google Maps 🌟")
                            : settings.qrCodeType === "custom_image"
                            ? (currentLang === "ar" ? "مثال: رمز متجرنا المعتمد" : "e.g. Official Store Code")
                            : (currentLang === "ar" ? "افتراضي: رمز التحقق الضريبي المعتمد" : "Default: Approved Tax e-Invoice")
                        }
                        onChange={(e) => setSettings({ ...settings, customQrTitle: e.target.value })}
                        className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-neutral-200"
                      />
                    </div>
                  </div>

                  {/* Live Receipt QR Preview Card */}
                  <div className="bg-neutral-900/60 border border-neutral-800 p-3.5 rounded-xl flex flex-col items-center justify-center text-center">
                    <span className="text-[10px] text-neutral-450 font-bold mb-2">
                      {currentLang === "ar" ? "معاينة الرمز المطبوع على الفاتورة" : "Live Receipt QR Preview"}
                    </span>
                    <div className="p-2.5 bg-white rounded-xl shadow-md border border-neutral-200 inline-block">
                      {settings.qrCodeType === "custom_image" && settings.customQrImage ? (
                        <img 
                          src={settings.customQrImage} 
                          alt="Custom Store QR" 
                          className="w-24 h-24 object-contain mx-auto"
                        />
                      ) : settings.qrCodeType === "custom_link" && settings.customQrUrl ? (
                        <img 
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(settings.customQrUrl)}`} 
                          alt="Custom Store Link QR" 
                          className="w-24 h-24 object-contain mx-auto"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-24 h-24 flex flex-col items-center justify-center text-neutral-800 bg-teal-50 rounded-lg p-1">
                          <QrCode size={36} className="text-teal-700 mb-1" />
                          <span className="text-[8px] font-black text-teal-800">
                            {currentLang === "ar" ? "رمز ضريبي قياسي" : "Standard Tax QR"}
                          </span>
                        </div>
                      )}
                    </div>
                    <span className="text-[9px] text-teal-400 font-bold mt-2 truncate max-w-[170px]">
                      {settings.customQrTitle || (
                        settings.qrCodeType === "custom_link" 
                          ? (currentLang === "ar" ? "✓ رابط المتجر المعتمد" : "✓ Store Custom Link")
                          : settings.qrCodeType === "custom_image"
                          ? (currentLang === "ar" ? "✓ رمز المتجر المعتمد" : "✓ Store Custom QR")
                          : (currentLang === "ar" ? "✓ رمز الفاتورة الضريبية" : "✓ Tax e-Invoice")
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bank Transfer Details settings */}
              <div className="bg-bg-card border border-neutral-900 p-5 rounded-2xl space-y-4">
                <span className="font-extrabold text-purple-400 block text-sm border-b border-neutral-900 pb-2">{appLocalT.bankSettingsTitle[currentLang]}</span>
                <p className="text-[10px] text-neutral-500">{appLocalT.bankSettingsSub[currentLang]}</p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <span className="text-[11px] text-neutral-450 block font-bold">{appLocalT.bankNameLabel[currentLang]}</span>
                    <input 
                      type="text" 
                      value={settings.bankName || ""} 
                      placeholder={appLocalT.bankNamePlaceholder[currentLang]} 
                      onChange={(e) => setSettings({ ...settings, bankName: e.target.value })} 
                      className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs" 
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-neutral-450 block font-bold">{appLocalT.bankAccountLabel[currentLang]}</span>
                    <input 
                      type="text" 
                      value={settings.bankAccount || ""} 
                      placeholder={appLocalT.bankAccountPlaceholder[currentLang]} 
                      onChange={(e) => setSettings({ ...settings, bankAccount: e.target.value })} 
                      className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs font-mono" 
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-neutral-450 block font-bold">{appLocalT.ibanLabel[currentLang]}</span>
                    <input 
                      type="text" 
                      value={settings.iban || ""} 
                      placeholder={appLocalT.ibanPlaceholder[currentLang]} 
                      onChange={(e) => setSettings({ ...settings, iban: e.target.value })} 
                      className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs font-mono" 
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] text-neutral-450 block font-bold">{appLocalT.paymentInstructionsLabel[currentLang]}</span>
                  <textarea 
                    rows={2} 
                    value={settings.paymentInstructions || ""} 
                    placeholder={appLocalT.paymentInstructionsPlaceholder[currentLang]} 
                    onChange={(e) => setSettings({ ...settings, paymentInstructions: e.target.value })} 
                    className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs resize-none" 
                  />
                </div>
              </div>

              {/* Save Settings Bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl shrink-0 mt-2">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                    <CheckCircle2 size={16} />
                  </div>
                  <div className="text-right">
                    <span className="font-extrabold text-[#d2f4ea] block text-xs">
                      {currentLang === "ar" ? "حفظ مستمر وآمن تلقائياً" : "Automatic Continuous Cloud Savings Active"}
                    </span>
                    <span className="text-[10px] text-emerald-400/85 block">
                      {currentLang === "ar" 
                        ? "يتم الحفظ تلقائياً في قاعدة البيانات فور التعديل، ويمكنك التأكيد اليدوي أيضاً." 
                        : "Modified parameters are automatically written; force an immediate synchronization manually here."}
                    </span>
                  </div>
                </div>
                <button
                  onClick={handleSaveAllSettings}
                  className="w-full sm:w-auto px-6 py-2.5 bg-emerald-500 text-neutral-950 font-black text-xs rounded-xl hover:bg-emerald-400 active:scale-95 transition-all text-center flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-500/10 shrink-0"
                >
                  <Save size={14} />
                  <span>
                    {saveStatus === "saved" 
                      ? (currentLang === "ar" ? "تم الحفظ بنجاح! ✓" : "Changes Saved! ✓") 
                      : (currentLang === "ar" ? "حفظ التغييرات الآن" : "Commit Changes Now")}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* MOBILE PERSISTENT BOTTOM NAVIGATION BAR */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#091a24]/95 backdrop-blur-xl border-t border-teal-500/30 px-2 py-1.5 flex items-center justify-around text-white shadow-2xl select-none dir-rtl">
          <button
            type="button"
            onClick={() => setActivePage("pos")}
            className={`flex flex-col items-center justify-center p-1.5 rounded-xl transition-all cursor-pointer min-w-[56px] ${
              activePage === "pos" ? "text-teal-300 font-black bg-teal-500/20 border border-teal-400/40 shadow-sm" : "text-neutral-300 hover:text-white"
            }`}
          >
            <ShoppingCart size={18} />
            <span className="text-[9.5px] font-bold mt-0.5">{t.pos}</span>
          </button>

          <button
            type="button"
            onClick={() => setActivePage("active_shift")}
            className={`flex flex-col items-center justify-center p-1.5 rounded-xl transition-all cursor-pointer min-w-[56px] ${
              activePage === "active_shift" ? "text-teal-300 font-black bg-teal-500/20 border border-teal-400/40 shadow-sm" : "text-neutral-300 hover:text-white"
            }`}
          >
            <Coins size={18} />
            <span className="text-[9.5px] font-bold mt-0.5">{currentLang === "en" ? "Shift" : "الوردية"}</span>
          </button>

          <button
            type="button"
            onClick={() => setActivePage("inventory")}
            className={`flex flex-col items-center justify-center p-1.5 rounded-xl transition-all cursor-pointer min-w-[56px] ${
              activePage === "inventory" ? "text-teal-300 font-black bg-teal-500/20 border border-teal-400/40 shadow-sm" : "text-neutral-300 hover:text-white"
            }`}
          >
            <Boxes size={18} />
            <span className="text-[9.5px] font-bold mt-0.5">{t.inventory}</span>
          </button>

          <button
            type="button"
            onClick={() => setActivePage("reports")}
            className={`flex flex-col items-center justify-center p-1.5 rounded-xl transition-all cursor-pointer min-w-[56px] ${
              activePage === "reports" ? "text-teal-300 font-black bg-teal-500/20 border border-teal-400/40 shadow-sm" : "text-neutral-300 hover:text-white"
            }`}
          >
            <TrendingUp size={18} />
            <span className="text-[9.5px] font-bold mt-0.5">{t.reports}</span>
          </button>

          {/* MAIN TOOLS TRIGGER BUTTON */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center p-1.5 rounded-xl bg-gradient-to-r from-red-600 via-teal-600 to-emerald-600 text-white font-black shadow-lg border border-teal-300/40 cursor-pointer min-w-[62px] active:scale-95 transition-all"
            title={currentLang === "ar" ? "كل الأدوات والأقسام" : "All Tools & Sections"}
          >
            <Menu size={18} strokeWidth={2.5} />
            <span className="text-[9.5px] font-black mt-0.5">{currentLang === "ar" ? "الأدوات ⚡" : "Tools ⚡"}</span>
          </button>
        </div>

      </div>

      {/* CORE MODALS OVERLAYS */}
      <AdminPanelModal 
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        accounts={accounts}
        onDeleteAccount={handleDeleteAccount}
        onUnlockAttempts={handleUnlockAttempts}
        onUpdateAccounts={handleUpdateAccounts}
        currentLang={currentLang}
        currency={settings.currency}
      />

      <ReceiptModal 
        isOpen={isReceiptOpen}
        onClose={() => {
          setIsReceiptOpen(false);
          setActiveReceiptSale(null);
          setReceiptAutoPrint(false);
        }}
        sale={activeReceiptSale}
        storeName={settings.storeName}
        vatNum={settings.vatNum}
        storeType={settings.storeType}
        address={settings.address}
        currency={settings.currency}
        autoPrint={receiptAutoPrint}
        currentLang={currentLang}
        countryCode={settings.countryCode}
        taxAuthorityNameAr={settings.taxAuthorityNameAr}
        taxAuthorityNameEn={settings.taxAuthorityNameEn}
        paymentGatewayNameAr={settings.paymentGatewayNameAr}
        paymentGatewayNameEn={settings.paymentGatewayNameEn}
        qrCodeType={settings.qrCodeType}
        customQrImage={settings.customQrImage}
        customQrUrl={settings.customQrUrl}
        customQrTitle={settings.customQrTitle}
        logoUrl={settings.logoUrl}
        settings={settings}
      />

      {/* Elegantly Crafted Confirm Dialogue */}
      {confirmModal && confirmModal.isOpen && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
          {/* Glass backdrop */}
          <div 
            className="absolute inset-0 bg-neutral-950/80 backdrop-blur-sm"
            onClick={() => setConfirmModal(null)}
          />
          {/* Dialog Container */}
          <div className="bg-[#0b0f19] border-2 border-neutral-850 max-w-sm w-full rounded-2xl p-6 relative z-10 shadow-2xl animate-scale-up text-right">
            <h3 className="text-base font-black text-white mb-2 pb-2 border-b border-neutral-900">
              {confirmModal.title}
            </h3>
            <p className="text-xs text-neutral-400 font-bold leading-relaxed mb-6">
              {confirmModal.message}
            </p>
            <div className="flex justify-start gap-2.5">
              <button
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 bg-neutral-900 hover:bg-neutral-850 text-neutral-400 font-extrabold rounded-xl text-xs transition-all cursor-pointer border border-neutral-800"
              >
                {confirmModal.cancelText || "إلغاء"}
              </button>
              <button
                onClick={() => {
                  confirmModal.onConfirm();
                  setConfirmModal(null);
                }}
                className={`px-5 py-2 text-white font-extrabold rounded-xl text-xs transition-all cursor-pointer ${
                  confirmModal.isDanger 
                    ? "bg-red-600 hover:bg-red-700 shadow-lg shadow-red-900/20 animate-pulse" 
                    : "bg-gradient-to-r from-purple-600 to-cyan-500 hover:brightness-105 shadow-md shadow-purple-900/10"
                }`}
              >
                {confirmModal.confirmText || "نعم، تأكيد"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Strict Secure Database Wipe Modal */}
      {showWipeDbModal && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-neutral-950/90 backdrop-blur-md"
            onClick={() => setShowWipeDbModal(false)}
          />
          <div className="bg-[#0d070a] border-2 border-red-900/35 max-w-md w-full rounded-2xl p-6 relative z-10 shadow-3xl text-right">
            <div className="flex items-center gap-3 border-b border-red-900/30 pb-3 mb-4">
              <span className="p-2 bg-red-950/50 rounded-xl text-red-500">
                <AlertTriangle size={24} className="animate-bounce" />
              </span>
              <div>
                <h3 className="text-base font-black text-red-400">
                  ⚠️ إجراء مصيري: مسح وتطهير النظام بالكامل!
                </h3>
                <p className="text-[10px] text-red-505/60 mt-0.5 font-bold">
                  تأكيد الحذف النهائي لقاعدة البيانات المحلية بـ برق كاشير
                </p>
              </div>
            </div>

            <div className="space-y-3 mb-5 text-xs text-neutral-300 leading-relaxed font-bold">
              <p className="text-red-300 bg-red-950/20 border border-red-900/30 p-3 rounded-xl block text-[11px] font-black">
                ⚠️ تنبيه أمني شديد: إذا قمت بالمسح وأنت تعمل بلا اتصال بالإنترنت (Offline)، فستفقد بالكامل كافة الفواتير وحركات المبيعات والديون الجديدة التي لم تُرحل إلى خوادم Supabase!
              </p>
              <p className="text-neutral-450 block text-[10px]">
                تضمن هذه الآلية عدم تدمير البيانات بالخطأ من الموظفين أثناء نوبات العمل.
              </p>
            </div>

            <div className="flex justify-start gap-3 pt-2">
              <button
                onClick={() => setShowWipeDbModal(false)}
                className="px-5 py-2.5 bg-neutral-900 hover:bg-[#1f171c] text-neutral-405 font-extrabold rounded-xl text-xs transition-all cursor-pointer border border-neutral-800"
              >
                تراجع وإلغاء
              </button>
              <button
                onClick={() => {
                  localStorage.clear();
                  location.reload();
                }}
                className="px-6 py-2.5 font-black rounded-xl text-xs transition-all cursor-pointer bg-red-600 hover:bg-red-700 text-white shadow-xl shadow-red-950/50"
              >
                🔥 نعم، مسح وتهيئة كافة الجداول
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 170 Global Country Selector Modal */}
      <CountrySelectorModal
        isOpen={isCountryModalOpen}
        onClose={() => setIsCountryModalOpen(false)}
        settings={settings}
        onSelectCountry={handleSelectCountry}
        currentLang={currentLang}
      />

      {/* Bluetooth Thermal Printer Settings Modal */}
      <BluetoothPrinterModal
        isOpen={isBtPrinterModalOpen}
        onClose={() => setIsBtPrinterModalOpen(false)}
        storeName={settings.storeName}
        currentLang={currentLang}
      />

      {/* First-Launch & On-Demand Privacy Policy Consent Modal */}
      <PrivacyConsentModal 
        currentLang={currentLang} 
        forceOpen={forcePrivacyModal} 
        onClose={() => setForcePrivacyModal(false)} 
      />

      {/* Trial Expired Lock Modal (After 30 Days) */}
      {activeAccount && !activeAccount.isSubscribed && getTrialDaysRemaining() <= 0 && activePage !== "pricing_plans" && (
        <div className="fixed inset-0 z-[99990] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none" dir={currentLang === "ar" ? "rtl" : "ltr"}>
          <div className="bg-white border-2 border-amber-500 rounded-3xl max-w-lg w-full p-6 text-slate-800 shadow-2xl space-y-4 animate-scale-up text-center relative overflow-hidden">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-amber-500 to-amber-400 text-white flex items-center justify-center text-3xl mx-auto shadow-lg shadow-amber-500/30">
              ⏳
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-black text-slate-900">
                {currentLang === "ar" ? "انتهت الفترة التجريبية المجانية (30 يوماً)" : "Free Trial Period Expired (30 Days)"}
              </h3>
              <p className="text-xs text-slate-600 font-bold leading-relaxed max-w-md mx-auto">
                {currentLang === "ar" 
                  ? "شكراً لاستخدامك برق كاشير! لمتابعة استخدام البرنامج وفتح المبيعات، يرجى تفعيل الاشتراك أو التواصل معنا فوراً عبر الواتساب لتزويدك بكود التفعيل."
                  : "Thank you for using Barq Cashier! To continue issuing invoices and managing your store, please subscribe or contact us on WhatsApp to get your instant activation key."}
              </p>
            </div>

            {/* Direct WhatsApp Contact Buttons (Saudi & Egypt) */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 space-y-2 text-right">
              <div className="text-[11px] font-black text-emerald-900 flex items-center gap-1.5 justify-center">
                <span>💬</span>
                <span>{currentLang === "ar" ? "تواصل معنا مباشرة عبر الواتساب لتفعيل البرنامج:" : "Direct WhatsApp Support for Instant Activation:"}</span>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <a
                  href="https://wa.me/966535510523?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B%D8%8C%20%D8%A7%D9%86%D8%AA%D9%87%D8%AA%20%D8%A7%D9%84%D9%81%D8%AA%D8%B1%D8%A9%20%D8%A7%D9%84%D8%AA%D8%AC%D8%B1%D9%8A%D8%A8%D9%8A%D8%A9%20%D9%88%D8%A3%D8%B1%D8%BA%D8%A8%20%D9%81%D9%8A%20%D8%AA%D9%81%D8%B9%D9%8A%D9%84%20%D8%A7%D8%B4%D8%AA%D8%B1%D8%A7%D9%83%20%D8%A8%D8%B1%D9%82%20%D9%83%D8%A7%D8%B4%D9%8A%D8%B1"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between p-2.5 bg-white hover:bg-emerald-100/50 border border-emerald-300 rounded-xl transition-all shadow-2xs cursor-pointer group"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base">🇸🇦</span>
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
                  href="https://wa.me/201026867554?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B%D8%8C%20%D8%A7%D9%86%D8%AA%D9%87%D8%AA%20%D8%A7%D9%84%D9%81%D8%AA%D8%B1%D8%A9%20%D8%A7%D9%84%D8%AA%D8%AC%D8%B1%D9%8A%D8%A8%D9%8A%D8%A9%20%D9%88%D8%A3%D8%B1%D8%BA%D8%A8%20%D9%81%D9%8A%20%D8%AA%D9%81%D8%B9%D9%8A%D9%84%20%D8%A7%D8%B4%D8%AA%D8%B1%D8%A7%D9%83%20%D8%A8%D8%B1%D9%82%20%D9%83%D8%A7%D8%B4%D9%8A%D8%B1"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between p-2.5 bg-white hover:bg-emerald-100/50 border border-emerald-300 rounded-xl transition-all shadow-2xs cursor-pointer group"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base">🇪🇬</span>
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

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={() => setActivePage("pricing_plans")}
                className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-2xl shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
              >
                <span>⚡</span>
                <span>{currentLang === "ar" ? "اختيار باقة الاشتراك / إدخال كود التفعيل" : "Choose Plan / Enter License Key"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Daily Closing & Local Disk Auto-Backup Modal on Exit */}
      <ExitSummaryModal
        isOpen={isExitModalOpen}
        onClose={() => setIsExitModalOpen(false)}
        onConfirmExit={handleConfirmFinalExit}
        sales={sales}
        transactions={transactions}
        products={products}
        debts={debts}
        settings={settings}
        currentLang={currentLang}
        currentTenant={currentTenant || "main"}
        allStateData={{
          suspended,
          employees,
          attendance,
          suppliers,
          purchases,
          shifts,
          customReports,
          customNavLabels,
          selectedStickers
        }}
        onUpdateSettings={(newS) => setSettings(newS)}
      />

      {/* Comprehensive Store Backup, Restore & Code Migration Modal */}
      <BackupModal
        isOpen={isBackupModalOpen}
        onClose={() => setIsBackupModalOpen(false)}
        currentTenant={currentTenant || "main"}
        products={products}
        sales={sales}
        suspended={suspended}
        debts={debts}
        employees={employees}
        attendance={attendance}
        suppliers={suppliers}
        purchases={purchases}
        transactions={transactions}
        shifts={shifts}
        customReports={customReports}
        settings={settings}
        customNavLabels={customNavLabels}
        selectedStickers={selectedStickers}
        currentLang={currentLang}
        onRestoreBackup={handleRestoreBackup}
      />

      {/* Backup & Restore Floating Success Banner */}
      {backupSuccessToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[999999] bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-6 py-3.5 rounded-2xl shadow-2xl border-2 border-white/20 flex items-center gap-3 animate-fade-in text-xs font-black tracking-wide max-w-lg text-center" dir={currentLang === "ar" ? "rtl" : "ltr"}>
          <span>{backupSuccessToast}</span>
          <button 
            type="button"
            onClick={() => setBackupSuccessToast(null)}
            className="w-5 h-5 rounded-full bg-black/20 hover:bg-black/40 flex items-center justify-center text-white text-[10px] cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      </div>
    </div>
  );
}
