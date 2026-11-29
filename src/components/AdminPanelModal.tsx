/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  ShieldAlert, 
  X, 
  Unlock, 
  Key, 
  Trash2, 
  ShieldCheck, 
  Database, 
  Calendar,
  Tag,
  Users,
  Copy,
  Plus,
  Check,
  ToggleLeft,
  ToggleRight,
  DollarSign,
  Smartphone,
  RefreshCw,
  Sparkles,
  Ticket,
  Infinity as InfinityIcon,
  Award,
  CheckCircle2,
  Edit,
  ExternalLink,
  Eye,
  EyeOff
} from "lucide-react";
import { Account, MarketerPromoCode } from "../types";
import { LanguageCode, getTranslatedCurrency } from "../translations";
import { safeStorage } from "../utils/storage";
import { getAuthToken } from "../utils/api";
import { licenseManager, BarqLicense, LicenseDuration } from "../utils/licenseManager";
import { robustFetch } from "../utils/api";

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: Record<string, Account>;
  onDeleteAccount: (phone: string) => void;
  onUnlockAttempts: (phone: string) => void;
  onUpdateAccounts: (updated: Record<string, Account>) => void;
  currentLang?: LanguageCode;
  currency?: string;
  // Robust (digit-normalized) check computed in App.tsx, instead of a raw string
  // compare against "01003444138" here - avoids this modal disagreeing with the
  // buttons that open it over minor phone-format differences (country code,
  // leading zeros, etc).
  isSuperAdmin?: boolean;
}

const DEFAULT_STARTER_CODES: MarketerPromoCode[] = [
  {
    id: "mkt-admin-1",
    code: "ADMIN50",
    marketerName: "المدير الرئيسي (01003444138)",
    marketerPhone: "01003444138",
    discountPercent: 50,
    commissionPercent: 20,
    maxUses: 500,
    usedCount: 5,
    planType: "all",
    createdAt: new Date().toISOString(),
    active: true
  },
  {
    id: "mkt-admin-2",
    code: "TURQUOISE",
    marketerName: "فريق مسوقي تركواز",
    marketerPhone: "01000000000",
    discountPercent: 50,
    commissionPercent: 15,
    maxUses: 200,
    usedCount: 14,
    planType: "all",
    createdAt: new Date().toISOString(),
    active: true
  }
];

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  onClose,
  accounts,
  onDeleteAccount,
  onUnlockAttempts,
  onUpdateAccounts,
  currentLang = "ar",
  currency = "ر.س",
  isSuperAdmin = false
}) => {
  const translatedCurrency = getTranslatedCurrency(currency, currentLang);
  const [verified, setVerified] = useState<boolean>(() => !!getAuthToken());
  const [adminPin, setAdminPin] = useState("");
  const [newPin, setNewPin] = useState("");

  // Tab navigation inside Admin Panel
  const [activeTab, setActiveTab] = useState<"stores" | "licenses" | "marketers" | "google_play">("stores");
  const [storeSearch, setStoreSearch] = useState("");
  const [storeFilterStatus, setStoreFilterStatus] = useState<"all" | "pending" | "lifetime" | "yearly" | "suspended">("all");
  const [copiedPinPhone, setCopiedPinPhone] = useState<string | null>(null);
  const [revealedStorePins, setRevealedStorePins] = useState<Record<string, boolean>>({});

  const toggleStorePinVisibility = (phone: string) => {
    setRevealedStorePins(prev => ({ ...prev, [phone]: !prev[phone] }));
  };

  // Master Store Official License Generator State
  const [licensesList, setLicensesList] = useState<BarqLicense[]>([]);
  const [licError, setLicError] = useState("");
  useEffect(() => {
    licenseManager.refresh().then(setLicensesList).catch((e) => setLicError(e?.message || "تعذر تحميل الأكواد"));
  }, []);
  const [licDuration, setLicDuration] = useState<LicenseDuration>("lifetime");
  const [licAssignedPhone, setLicAssignedPhone] = useState("");
  const [licNote, setLicNote] = useState("");
  const [recentlyGeneratedLic, setRecentlyGeneratedLic] = useState<BarqLicense | null>(null);
  const [copiedLicCode, setCopiedLicCode] = useState<string | null>(null);

  // Store Edit Credentials Modal State
  const [editingStorePhone, setEditingStorePhone] = useState<string | null>(null);
  const [editingStoreNewPin, setEditingStoreNewPin] = useState("");
  const [editingStoreNewName, setEditingStoreNewName] = useState("");

  // Marketer Promo Codes State
  const [promoCodes, setPromoCodes] = useState<MarketerPromoCode[]>(() => {
    try {
      const saved = safeStorage.getItem("nx_g_promo_codes");
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (_) {}
    return DEFAULT_STARTER_CODES;
  });

  // New Code Form state
  const [newCodeName, setNewCodeName] = useState("");
  const [newMarketerName, setNewMarketerName] = useState("");
  const [newMarketerPhone, setNewMarketerPhone] = useState("");
  const [newDiscountPercent, setNewDiscountPercent] = useState<number>(30);
  const [newCommissionPercent, setNewCommissionPercent] = useState<number>(15);
  const [newMaxUses, setNewMaxUses] = useState<number>(100);
  const [newPlanType, setNewPlanType] = useState<"all" | "monthly" | "yearly" | "lifetime">("all");
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  // Google Play & In-App Purchase Integration Key State
  const [gplayKey, setGplayKey] = useState<string>(() => {
    return safeStorage.getItem("nx_g_google_play_key") || "MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEA26010mQ2TmxIh+MKaiqwKe8iOXaGwNeg+iwVNtgL45RGN/li60kkyDjedKv0E2wzRnzp7f4O8nw0zz24kViL1DvIDCcaCXSto/K9BppxLbuQ0LCtZoXu8DLghMxsd8d9BPP3slVZI7ckXao8WFpkcdWZKmJSLNEaITN71eIQJfkp8JhxJFSm2BofSV+v0deNZTwyvUgBZ7Q6LqEC6iWVH5ZEjDIPhVcVq9cHgz+ajtFE6JseSPOwowRyJZ/BM8UDpVjeg7I4cfmHw9cjiFzVknhf/G/AoOWgWBVWutcGHVsWI5mZzh842kaJ03LBzwWEurKqqUEQB5EMOdHJHnunQK/JcLnXYooz+nzIUkaj7mnc3IAl7tW6PNbIdu5/PaZGpoGkKbfkCScEjQzrvg8YBr1nUg4H6TP/WXEpBBhJy/TWO0CCJ3M6p5N3/v3/On4kEaq7GIcYltGXod8TZ7CCsB0H3g9CQg1lWkAmovLAN5rW4VvhjBpWDuN+yr2uVNDdAgMBAAE=";
  });
  const [gplayPackageName, setGplayPackageName] = useState<string>(() => {
    return safeStorage.getItem("nx_g_google_play_pkg") || "com.rawajpos.app.v2";
  });
  const [savedGPlayStatus, setSavedGPlayStatus] = useState(false);

  // Auto-verify if the logged-in user is the super-manager
  useEffect(() => {
    const activeTenant = safeStorage.getItem("nx_active_tenant");
    if (isSuperAdmin || activeTenant === "01003444138") {
      setVerified(true);
    }
  }, [isOpen, isSuperAdmin]);

  // Persist promo codes whenever changed
  useEffect(() => {
    try {
      safeStorage.setItem("nx_g_promo_codes", JSON.stringify(promoCodes));
    } catch (_) {}
  }, [promoCodes]);

  const accountsList = Object.values(accounts) as Account[];

  // Random promo code generator button helper
  const handleGenerateRandomCode = () => {
    const prefixes = ["RAWAJ", "MKT", "VIP", "POS", "SALE"];
    const randPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const randNum = Math.floor(1000 + Math.random() * 9000);
    setNewCodeName(`${randPrefix}-${randNum}`);
  };

  // Add new marketer code handler
  const handleAddPromoCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = newCodeName.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (!cleanCode) {
      alert("⚠️ يرجى إدخال كود ترويجي صحيح");
      return;
    }

    if (!newMarketerName.trim()) {
      alert("⚠️ يرجى إدخال اسم المسوق");
      return;
    }

    // Check duplicate
    if (promoCodes.some(p => p.code === cleanCode)) {
      alert("❌ هذا الكود الترويجي موجود بالفعل! يرجى اختيار رمز آخر.");
      return;
    }

    const newEntry: MarketerPromoCode = {
      id: "mkt-" + Date.now(),
      code: cleanCode,
      marketerName: newMarketerName.trim(),
      marketerPhone: newMarketerPhone.trim() || "غير مسجل",
      discountPercent: Number(newDiscountPercent) || 30,
      commissionPercent: Number(newCommissionPercent) || 15,
      maxUses: Number(newMaxUses) || 0,
      usedCount: 0,
      planType: newPlanType,
      createdAt: new Date().toISOString(),
      active: true
    };

    setPromoCodes(prev => [newEntry, ...prev]);

    // Reset Form
    setNewCodeName("");
    setNewMarketerName("");
    setNewMarketerPhone("");
    setNewDiscountPercent(30);
    setNewCommissionPercent(15);
    setNewMaxUses(100);

    alert(`🎉 تم توليد الكود الترويجي للمسوق "${newEntry.marketerName}" بنجاح!\nرمز الكود: ${newEntry.code}`);
  };

  const handleToggleCodeActive = (id: string) => {
    setPromoCodes(prev => prev.map(p => p.id === id ? { ...p, active: !p.active } : p));
  };

  const handleDeleteCode = (id: string) => {
    if (confirm("هل أنت أصلًا متأكد من حذف هذا الكود الترويجي للمسوق؟")) {
      setPromoCodes(prev => prev.filter(p => p.id !== id));
    }
  };

  const handleCopyCode = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2000);
  };

  const handleSaveGooglePlayKey = (e: React.FormEvent) => {
    e.preventDefault();
    safeStorage.setItem("nx_g_google_play_key", gplayKey);
    safeStorage.setItem("nx_g_google_play_pkg", gplayPackageName);
    setSavedGPlayStatus(true);
    setTimeout(() => setSavedGPlayStatus(false), 3000);
  };

  // SaaS subscription adjustment handlers
  const handleToggleSuspend = (phone: string) => {
    const fresh = { ...accounts };
    if (fresh[phone]) {
      fresh[phone] = {
        ...fresh[phone],
        suspended: !fresh[phone].suspended
      };
      onUpdateAccounts(fresh);
    }
  };

  const handleToggleSubscribed = (phone: string) => {
    const fresh = { ...accounts };
    if (fresh[phone]) {
      const isSub = !fresh[phone].isSubscribed;
      fresh[phone] = {
        ...fresh[phone],
        isSubscribed: isSub,
        subscriptionExpiresAt: isSub ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() : undefined,
        // Reset trial end to future if setting subscribed
        trialEndDate: isSub ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() : fresh[phone].trialEndDate
      };
      onUpdateAccounts(fresh);
    }
  };

  const handleForceTrialExpired = (phone: string) => {
    const fresh = { ...accounts };
    if (fresh[phone]) {
      fresh[phone] = {
        ...fresh[phone],
        isSubscribed: false,
        trialEndDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
      };
      onUpdateAccounts(fresh);
      alert(`⚠️ تم جعل الفترة التجريبية لـ "${fresh[phone].storeName}" منتهية بنجاح ⚡! سيعرض لهذا الحساب فور تسجيل الدخول شاشة الدفع والاشتراك ($30).`);
    }
  };

  // Master Store Direct Lifetime Unlock
  const handleDirectLifetimeUnlock = async (phone: string) => {
    const fresh = { ...accounts };
    const targetKey = Object.keys(fresh).find(k => 
      k === phone || 
      fresh[k]?.phone === phone || 
      fresh[k]?.tenantId === phone ||
      (k.length >= 8 && phone.length >= 8 && (k.endsWith(phone.slice(-8)) || phone.endsWith(k.slice(-8))))
    ) || phone;

    const store = fresh[targetKey] || fresh[phone];
    const storeLabel = store?.storeName || phone;
    if (!confirm(`⚡ هل تريد بالتأكيد تفعيل متجر "${storeLabel}" (${phone}) مدى الحياة للأبد؟`)) return;

    const updatedStore = {
      ...(store || {}),
      phone: store?.phone || phone,
      tenantId: store?.tenantId || phone,
      storeName: store?.storeName || `متجر ${phone}`,
      isSubscribed: true,
      tier: "lifetime",
      subscriptionStatus: "active",
      subscriptionExpiresAt: "lifetime",
      trialEndDate: new Date(Date.now() + 100 * 365 * 24 * 60 * 60 * 1000).toISOString(),
      suspended: false
    };

    fresh[targetKey] = updatedStore;
    fresh[phone] = updatedStore;
    if (updatedStore.tenantId) {
      fresh[updatedStore.tenantId] = updatedStore;
    }
    
    // Save to local storage immediately
    try {
      safeStorage.setItem("accounts", JSON.stringify(fresh));
    } catch (_) {}

    onUpdateAccounts(fresh);

    // Call server unlock-lifetime endpoint
    try {
      await robustFetch("/api/admin/stores/unlock-lifetime", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          phone, 
          tenantId: updatedStore.tenantId,
          storeName: updatedStore.storeName
        })
      });
    } catch (err) {
      console.warn("Server lifetime unlock fallback:", err);
    }

    // Call update-accounts endpoint to commit all accounts
    try {
      await robustFetch("/api/auth/update-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accounts: fresh })
      });
    } catch (err) {
      console.warn("Server accounts update fallback:", err);
    }

    alert(`🎉 تم تفعيل متجر "${updatedStore.storeName}" مدى الحياة للأبد بنجاح! تم رفع كافة القيود.`);
  };

  // Master Store Direct 1-Year or 2-Year Unlock
  const handleDirectDurationUnlock = (phone: string, years: number) => {
    const store = accounts[phone];
    const storeLabel = store?.storeName || phone;
    if (!confirm(`هل تريد تفعيل متجر "${storeLabel}" لمدة ${years} ${years === 1 ? "سنة" : "سنتين"}؟`)) return;

    const fresh = { ...accounts };
    if (fresh[phone]) {
      const durationMs = years * 365 * 24 * 60 * 60 * 1000;
      fresh[phone] = {
        ...fresh[phone],
        isSubscribed: true,
        tier: years === 1 ? "yearly" : "2years",
        subscriptionStatus: "active",
        subscriptionExpiresAt: new Date(Date.now() + durationMs).toISOString(),
        trialEndDate: new Date(Date.now() + durationMs).toISOString(),
        suspended: false
      };
      onUpdateAccounts(fresh);
      alert(`🎉 تم تفعيل متجر "${fresh[phone].storeName}" لمدة ${years} سنة بنجاح!`);
    }
  };

  // Master Store Extend Trial Days
  const handleExtendTrial = (phone: string, days: number = 30) => {
    const store = accounts[phone];
    const storeLabel = store?.storeName || phone;
    if (!confirm(`هل تريد تمديد الفترة التجريبية لمتجر "${storeLabel}" لمدة ${days} يوم إضافية؟`)) return;

    const fresh = { ...accounts };
    if (fresh[phone]) {
      const currentEnd = new Date(fresh[phone].trialEndDate || Date.now()).getTime();
      const baseTime = currentEnd > Date.now() ? currentEnd : Date.now();
      const newEnd = new Date(baseTime + days * 24 * 60 * 60 * 1000).toISOString();
      fresh[phone] = {
        ...fresh[phone],
        trialEndDate: newEnd,
        isSubscribed: false,
        suspended: false
      };
      onUpdateAccounts(fresh);
      alert(`🎉 تم تمديد الفترة التجريبية لمتجر "${fresh[phone].storeName}" بنجاح حتى ${new Date(newEnd).toLocaleDateString("ar-SA")}`);
    }
  };

  // Master Store Generate Activation License
  const handleGenerateLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    let newLic: BarqLicense;
    try {
      [newLic] = await licenseManager.generate(licDuration, licAssignedPhone, licNote, 1);
      setLicError("");
    } catch (err: any) {
      setLicError(err?.message || "تعذر توليد الكود");
      return;
    }
    setLicensesList([...licenseManager.getAllLicenses()]);
    setRecentlyGeneratedLic(newLic);
    setLicNote("");
    setLicAssignedPhone("");
  };

  const handleCopyLicense = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedLicCode(code);
    setTimeout(() => setCopiedLicCode(null), 2500);
  };

  const handleDeleteLicense = async (code: string) => {
    if (confirm(`هل أنت متأكد من حذف كود التفعيل (${code})؟`)) {
      await licenseManager.remove(code).catch((e) => setLicError(e.message));
      setLicensesList([...licenseManager.getAllLicenses()]);
    }
  };

  const handleRevokeLicense = async (code: string) => {
    if (confirm(`هل تريد بالتأكيد إلغاء وتعطيل ترخيص (${code}) فوراً؟`)) {
      await licenseManager.revoke(code).catch((e) => setLicError(e.message));
      setLicensesList([...licenseManager.getAllLicenses()]);
    }
  };

  // Save Store Credentials changes (PIN, Name)
  const handleSaveStoreCredentials = (phone: string) => {
    const fresh = { ...accounts };
    if (fresh[phone]) {
      if (editingStoreNewPin.trim()) {
        fresh[phone].code = editingStoreNewPin.trim();
      }
      if (editingStoreNewName.trim()) {
        fresh[phone].storeName = editingStoreNewName.trim();
      }
      onUpdateAccounts(fresh);
      alert(`✅ تم تحديث بيانات المتجر (${phone}) وحفظ الرمز السري بنجاح!`);
      setEditingStorePhone(null);
    }
  };

  // Retrieve master PIN from global config
  const getStoredMasterPin = () => {
    return localStorage.getItem("nx_g_admin_pin") || "";
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const currentMaster = getStoredMasterPin();
    if (!!currentMaster && adminPin === currentMaster) {
      setVerified(true);
      setAdminPin("");
    } else {
      alert("❌ رمز مرور المدير غير صحيح!");
      setAdminPin("");
    }
  };

  const handleChangePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.length < 4) {
      alert("يجب أن يتكون الرمز الجديد من 4 أرقام على الأقل");
      return;
    }
    localStorage.setItem("nx_g_admin_pin", newPin);
    alert("✅ تم تغيير الرمز السري بنجاح!");
    setNewPin("");
  };

  // Safe checks to derive counts from generic key searches
  const getTenantProductCount = (tenantId: string) => {
    try {
      const prods = safeStorage.getItem(`nx_t${tenantId}_products`);
      if (prods) {
        return JSON.parse(prods).length;
      }
    } catch {}
    return 0;
  };

  const getTenantRevenue = (tenantId: string) => {
    try {
      const sales = safeStorage.getItem(`nx_t${tenantId}_sales`);
      if (sales) {
        const parsed = JSON.parse(sales);
        return parsed.reduce((sum: number, s: any) => sum + (s.total || 0), 0);
      }
    } catch {}
    return 0;
  };

  const getTenantSalesCount = (tenantId: string) => {
    try {
      const sales = safeStorage.getItem(`nx_t${tenantId}_sales`);
      if (sales) {
        return JSON.parse(sales).length;
      }
    } catch {}
    return 0;
  };

  const isTenantLocked = (phone: string) => {
    try {
      const sec = localStorage.getItem(`nx_sec_${phone}`);
      if (sec) {
        const parsed = JSON.parse(sec);
        if (parsed.lockUntil && Date.now() < parsed.lockUntil) {
          return true;
        }
      }
    } catch {}
    return false;
  };

  const handleUnlockAndRefresh = (phone: string) => {
    onUnlockAttempts(phone);
    alert("🔓 تم فك التقييد ورفع القفل بنجاح عن " + phone);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9000] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-3 md:p-6 overflow-y-auto" dir="rtl">
      <div className="bg-white border-2 border-sky-400/50 text-slate-900 rounded-3xl w-full max-w-5xl lg:max-w-6xl max-h-[92vh] overflow-hidden flex flex-col shadow-2xl relative my-auto">
        
        {/* Header - 5-Color Royal Slate / Teal Gradient */}
        <div className="p-5 bg-gradient-to-r from-sky-800 via-teal-800 to-emerald-800 border-b border-teal-700 flex items-center justify-between gap-3 shrink-0 text-white">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 text-amber-300 border border-white/20 flex items-center justify-center text-xl shadow-inner shrink-0">
              <ShieldAlert size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-white text-base sm:text-lg">لوحة تحكم المدير العام ومراقبة المتاجر</h3>
                <span className="bg-amber-400 text-slate-950 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  تحكم فوري ⚡
                </span>
              </div>
              <p className="text-xs text-sky-100 font-semibold mt-0.5">إدارة حسابات المتاجر، تفعيل التراخيص مدى الحياة، ضبط الرموز السرية ومتابعة المبيعات</p>
            </div>
          </div>

          <button 
            type="button"
            onClick={() => {
              setVerified(false);
              onClose();
            }}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-all cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* BODY */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6 bg-slate-50">
          {!verified ? (
            /* SECURE LOCK INPUT SCREEN - NO PLAINTEXT PIN DISPLAY */
            <form onSubmit={handleVerify} className="max-w-md mx-auto py-10 text-center space-y-5 bg-white p-8 rounded-3xl border border-slate-200 shadow-md">
              <div className="w-20 h-20 rounded-3xl bg-sky-50 border-2 border-sky-200 flex items-center justify-center text-4xl mx-auto shadow-sm">
                🔐
              </div>
              <div className="space-y-1.5">
                <h4 className="font-black text-lg text-slate-900">التحقق من هوية المدير العام</h4>
                <p className="text-xs text-slate-500 font-bold">
                  هذه اللوحة مخصصة حصرياً للمدير العام. يرجى إدخال رمز المرور السري للمتابعة:
                </p>
              </div>

              <input
                type="password"
                required
                maxLength={24}
                placeholder="••••••"
                value={adminPin}
                onChange={(e) => setAdminPin(e.target.value)}
                className="w-full text-center bg-slate-50 border-2 border-slate-300 focus:border-sky-500 rounded-2xl py-3.5 text-2xl font-black tracking-widest text-slate-900 placeholder-slate-400 focus:outline-none font-mono"
              />

              <button
                type="submit"
                className="w-full py-3.5 bg-gradient-to-r from-sky-600 via-teal-600 to-emerald-600 hover:from-sky-500 hover:to-emerald-500 text-white font-black text-sm rounded-2xl shadow-lg shadow-teal-600/20 active:scale-98 transition-all cursor-pointer"
              >
                🔐 التحقق والدخول للوحة المتاجر
              </button>
            </form>
          ) : (
            /* CONTROL PANEL GRID WITH TABS */
            <div className="space-y-6">
              
              {/* Navigation Tabs Bar */}
              <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs gap-1 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab("stores")}
                  className={`flex-1 py-3 px-4 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0 ${
                    activeTab === "stores"
                      ? "bg-gradient-to-r from-sky-600 to-teal-700 text-white shadow-md"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <Database size={16} />
                  <span>إدارة المتاجر وحسابات العملاء ({accountsList.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("licenses")}
                  className={`flex-1 py-3 px-4 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 cursor-pointer relative shrink-0 ${
                    activeTab === "licenses"
                      ? "bg-gradient-to-r from-amber-500 to-yellow-600 text-slate-950 font-black shadow-md"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <Key size={16} />
                  <span>تراخيص وأكواد التفعيل ({licensesList.length})</span>
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping absolute top-1.5 left-1.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("marketers")}
                  className={`flex-1 py-3 px-4 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 cursor-pointer relative shrink-0 ${
                    activeTab === "marketers"
                      ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <Ticket size={16} />
                  <span>أكواد المسوقين ({promoCodes.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("google_play")}
                  className={`flex-1 py-3 px-4 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0 ${
                    activeTab === "google_play"
                      ? "bg-purple-600 text-white shadow-md"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <Smartphone size={16} />
                  <span>ربط Google Play</span>
                </button>
              </div>

              {/* ---------------- TAB 1: STORES MANAGEMENT ---------------- */}
              {activeTab === "stores" && (
                <div className="space-y-5 animate-fade-in">
                  {/* Core Analytics Cards in 5-Color Harmony */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-sky-50 border border-sky-200 p-4 rounded-2xl shadow-xs">
                      <span className="text-xs text-sky-800 block mb-1 font-bold">{currentLang === "ar" ? "إجمالي المتاجر المسجلة" : "Total Active Stores"}</span>
                      <span className="text-2xl sm:text-3xl font-black text-sky-950 font-mono">{accountsList.length}</span>
                    </div>
                    
                    <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl shadow-xs">
                      <span className="text-xs text-emerald-800 block mb-1 font-bold">{currentLang === "ar" ? "إجمالي مبيعات كل المتاجر" : "Total Combined Revenue"}</span>
                      <span className="text-2xl sm:text-3xl font-black text-emerald-950 font-mono">
                        {accountsList.reduce((sum, a) => sum + getTenantRevenue(a.tenantId), 0).toFixed(0)} <span className="text-xs font-normal text-emerald-800">{translatedCurrency}</span>
                      </span>
                    </div>

                    <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl shadow-xs">
                      <span className="text-xs text-amber-800 block mb-1 font-bold">المفعلة مدى الحياة ♾️</span>
                      <span className="text-2xl sm:text-3xl font-black text-amber-950 font-mono">
                        {accountsList.filter((a) => a.tier === "lifetime" || a.subscriptionExpiresAt === "lifetime").length}
                      </span>
                    </div>

                    <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl shadow-xs">
                      <span className="text-xs text-rose-800 block mb-1 font-bold">الحسابات المجمدة</span>
                      <span className="text-2xl sm:text-3xl font-black text-rose-950 font-mono">
                        {accountsList.filter((a) => a.suspended || isTenantLocked(a.phone)).length}
                      </span>
                    </div>
                  </div>

                  {/* Organized Activation Filters & Search Box */}
                  <div className="space-y-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                      <div className="space-y-1">
                        <span className="text-sm font-black text-slate-900 flex items-center gap-2">
                          <Users className="w-5 h-5 text-sky-600" />
                          <span>إدارة وتفعيل تراخيص المتاجر وحسابات المشتركين</span>
                        </span>
                        <p className="text-xs text-slate-500 font-medium">
                          يمكنك تفعيل متجر العميل مدى الحياة بضغطة واحدة، أو تفعيل سنة، أو تمديد التجربة، مع حماية تامة للرموز السرية.
                        </p>
                      </div>

                      {/* Search box for customer phones/names */}
                      <div className="relative shrink-0 w-full md:w-80">
                        <input
                          type="text"
                          placeholder="ابحث برقم الهاتف أو اسم المتجر..."
                          value={storeSearch}
                          onChange={(e) => setStoreSearch(e.target.value)}
                          className="w-full bg-slate-50 border-2 border-slate-300 text-xs text-slate-900 px-3.5 py-2.5 rounded-xl pr-9 focus:outline-none focus:border-sky-500 font-bold placeholder-slate-400"
                        />
                        <Key className="w-4 h-4 text-sky-600 absolute right-3 top-1/2 -translate-y-1/2" />
                      </div>
                    </div>

                    {/* Status Filter Tabs (نظم لي أكتر أعرف أفعل المتاجر) */}
                    <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                      <button
                        type="button"
                        onClick={() => setStoreFilterStatus("all")}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                          storeFilterStatus === "all"
                            ? "bg-sky-700 text-white shadow-sm"
                            : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <span>🏢 كل المتاجر</span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${storeFilterStatus === "all" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-700"}`}>
                          {accountsList.length}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setStoreFilterStatus("pending")}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                          storeFilterStatus === "pending"
                            ? "bg-amber-600 text-white shadow-sm"
                            : "bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100"
                        }`}
                      >
                        <span>⏳ بانتظار التفعيل والتجريبية</span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${storeFilterStatus === "pending" ? "bg-white/20 text-white" : "bg-amber-200 text-amber-900"}`}>
                          {accountsList.filter((a) => !a.isSubscribed && a.tier !== "lifetime").length}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setStoreFilterStatus("lifetime")}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                          storeFilterStatus === "lifetime"
                            ? "bg-emerald-600 text-white shadow-sm"
                            : "bg-emerald-50 text-emerald-900 border border-emerald-200 hover:bg-emerald-100"
                        }`}
                      >
                        <span>♾️ المفعلة مدى الحياة</span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${storeFilterStatus === "lifetime" ? "bg-white/20 text-white" : "bg-emerald-200 text-emerald-900"}`}>
                          {accountsList.filter((a) => a.tier === "lifetime" || a.subscriptionExpiresAt === "lifetime").length}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setStoreFilterStatus("yearly")}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                          storeFilterStatus === "yearly"
                            ? "bg-blue-600 text-white shadow-sm"
                            : "bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100"
                        }`}
                      >
                        <span>📅 اشتراكات سنوية نشطة</span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${storeFilterStatus === "yearly" ? "bg-white/20 text-white" : "bg-blue-200 text-blue-900"}`}>
                          {accountsList.filter((a) => a.isSubscribed && a.tier !== "lifetime").length}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setStoreFilterStatus("suspended")}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                          storeFilterStatus === "suspended"
                            ? "bg-rose-600 text-white shadow-sm"
                            : "bg-rose-50 text-rose-900 border border-rose-200 hover:bg-rose-100"
                        }`}
                      >
                        <span>❄️ الحسابات المجمدة</span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${storeFilterStatus === "suspended" ? "bg-white/20 text-white" : "bg-rose-200 text-rose-900"}`}>
                          {accountsList.filter((a) => a.suspended || isTenantLocked(a.phone)).length}
                        </span>
                      </button>
                    </div>
                    
                    {/* Stores Database Table List */}
                    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                      <div className="overflow-x-auto">
                        <table className="w-full text-right text-xs">
                          <thead>
                            <tr className="bg-slate-100 text-slate-700 font-black border-b border-slate-200">
                              <th className="p-3.5">اسم المتجر والنشاط</th>
                              <th className="p-3.5">رقم الهاتف / الرمز السري (PIN)</th>
                              <th className="p-3.5">تاريخ التسجيل</th>
                              <th className="p-3.5 text-center">حالة الترخيص والاشتراك</th>
                              <th className="p-3.5 text-left">المبيعات</th>
                              <th className="p-3.5 text-center">أزرار التحكم وتفعيل المتجر ⚡</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-slate-800">
                            {accountsList
                              .filter((acc) => {
                                // Search query filter
                                if (storeSearch.trim()) {
                                  const query = storeSearch.toLowerCase();
                                  const match =
                                    acc.storeName.toLowerCase().includes(query) ||
                                    acc.phone.includes(query) ||
                                    (acc.code && acc.code.includes(query)) ||
                                    (acc.email && acc.email.toLowerCase().includes(query));
                                  if (!match) return false;
                                }
                                // Status tabs filter
                                if (storeFilterStatus === "pending") return !acc.isSubscribed && acc.tier !== "lifetime";
                                if (storeFilterStatus === "lifetime") return acc.tier === "lifetime" || acc.subscriptionExpiresAt === "lifetime";
                                if (storeFilterStatus === "yearly") return acc.isSubscribed && acc.tier !== "lifetime";
                                if (storeFilterStatus === "suspended") return acc.suspended || isTenantLocked(acc.phone);
                                return true;
                              })
                              .map((acc, index) => {
                              const revenue = getTenantRevenue(acc.tenantId);
                              const salesCount = getTenantSalesCount(acc.tenantId);
                              const locked = isTenantLocked(acc.phone);
                              
                              // Calculate trial remaining days
                              const isSub = acc.isSubscribed;
                              const isLifetime = acc.tier === "lifetime" || acc.subscriptionExpiresAt === "lifetime";
                              const isSusp = acc.suspended;
                              const createdStr = acc.createdAt ? new Date(acc.createdAt).toLocaleDateString("ar-SA") : "نسخة اختبارية";
                              
                              const endTrialTime = new Date(acc.trialEndDate || Date.now()).getTime();
                              const diff = endTrialTime - Date.now();
                              const trialDaysRemaining = Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
                              const isTrialExpired = !isSub && trialDaysRemaining <= 0;

                              return (
                                <tr key={index} className="hover:bg-sky-50/50 transition-colors">
                                  <td className="p-3.5">
                                    <div className="font-black text-slate-900 text-sm flex items-center gap-2">
                                      <span>{acc.storeName}</span>
                                      {acc.phone === "01026867554" && (
                                        <span className="text-[9px] bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-md font-black">
                                          حساب تجريبي
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] text-sky-800 font-semibold mt-0.5">{acc.storeType || "Windows POS"}</div>
                                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">{acc.email || "غير مسجل"}</div>
                                    {locked && (
                                      <span className="text-[10px] text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md font-bold mt-1 inline-block">
                                        🔒 مقيد الأمان
                                      </span>
                                    )}
                                  </td>
                                  <td className="p-3.5">
                                    <div className="font-mono text-sky-800 font-black text-sm" dir="ltr">
                                      {acc.phone}
                                    </div>
                                    
                                    {/* Masked PIN with Secure Eye Toggle & Copy Button */}
                                    <div className="mt-1.5 flex items-center gap-2">
                                      <span className="text-xs font-black font-mono text-slate-800 bg-slate-100 border border-slate-300 px-2 py-0.5 rounded-lg flex items-center gap-1.5 shadow-2xs">
                                        <Key className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                        <span className="text-slate-500 text-[10px]">PIN:</span>
                                        <strong className="text-slate-900 text-xs tracking-widest font-mono">
                                          {revealedStorePins[acc.phone] ? (acc.code || "1234") : "••••"}
                                        </strong>
                                      </span>

                                      <button
                                        type="button"
                                        onClick={() => toggleStorePinVisibility(acc.phone)}
                                        className="p-1 rounded-lg hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-all cursor-pointer"
                                        title={revealedStorePins[acc.phone] ? "إخفاء الرمز" : "إظهار الرمز"}
                                      >
                                        {revealedStorePins[acc.phone] ? <EyeOff size={13} /> : <Eye size={13} />}
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => {
                                          const pinText = acc.code || "1234";
                                          navigator.clipboard.writeText(pinText);
                                          setCopiedPinPhone(acc.phone);
                                          setTimeout(() => setCopiedPinPhone(null), 2000);
                                        }}
                                        className="p-1 rounded-lg hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-all cursor-pointer"
                                        title="نسخ الرقم السري PIN"
                                      >
                                        {copiedPinPhone === acc.phone ? (
                                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                                        ) : (
                                          <Copy className="w-3.5 h-3.5" />
                                        )}
                                      </button>
                                    </div>
                                  </td>
                                  <td className="p-3.5 font-mono text-slate-500 text-xs">
                                    {createdStr}
                                  </td>
                                  <td className="p-3.5 text-center">
                                    {isSusp ? (
                                      <span className="px-3 py-1 rounded-full bg-rose-100 border border-rose-300 text-rose-800 text-xs font-black">
                                        🚨 مجمد سحابياً
                                      </span>
                                    ) : isLifetime ? (
                                      <span className="px-3 py-1 rounded-full bg-amber-100 border-2 border-amber-400 text-amber-950 text-xs font-black shadow-2xs inline-flex items-center gap-1">
                                        <span>♾️ مرخص مدى الحياة للأبد</span>
                                      </span>
                                    ) : isSub ? (
                                      <span className="px-3 py-1 rounded-full bg-emerald-100 border border-emerald-400 text-emerald-900 text-xs font-black">
                                        ✔ اشتراك نشط
                                      </span>
                                    ) : isTrialExpired ? (
                                      <span className="px-3 py-1 rounded-full bg-rose-100 border border-rose-400 text-rose-800 text-xs font-black animate-pulse">
                                        ⌛ انتهت التجربة
                                      </span>
                                    ) : (
                                      <span className="px-3 py-1 rounded-full bg-sky-100 border border-sky-300 text-sky-900 text-xs font-black">
                                        ⏳ تجريبي (متبقي {trialDaysRemaining} يوم)
                                      </span>
                                    )}
                                  </td>
                                  <td className="p-3.5 text-left font-mono">
                                    <div className="font-black text-emerald-700 text-sm">{revenue.toFixed(0)} {translatedCurrency}</div>
                                    <div className="text-[10px] text-slate-400">{salesCount} {currentLang === "ar" ? "فاتورة" : "bills"}</div>
                                  </td>
                                  <td className="p-3.5">
                                    <div className="flex gap-1.5 items-center justify-center flex-wrap max-w-[310px]">
                                      
                                      {/* MASTER LIFETIME ACTIVATION BUTTON */}
                                      <button
                                        type="button"
                                        onClick={() => handleDirectLifetimeUnlock(acc.phone)}
                                        className={`px-3 py-1.5 text-xs font-black rounded-xl cursor-pointer border flex items-center gap-1.5 shadow-xs active:scale-95 transition-all ${
                                          isLifetime
                                            ? "bg-amber-100 text-amber-950 border-amber-300 font-black"
                                            : "bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 border-amber-400"
                                        }`}
                                        title="تفعيل هذا المتجر مدى الحياة للأبد بدون قيود"
                                      >
                                        <InfinityIcon size={14} className="stroke-[3]" />
                                        <span>{isLifetime ? "مفعل مدى الحياة ✓" : "تفعيل مدى الحياة ⚡"}</span>
                                      </button>

                                      {/* 1-YEAR ACTIVATION BUTTON */}
                                      <button
                                        type="button"
                                        onClick={() => handleDirectDurationUnlock(acc.phone, 1)}
                                        className="px-2.5 py-1.5 text-xs font-black rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-300 cursor-pointer flex items-center gap-1 transition-all"
                                        title="تفعيل ترخيص سنة كاملة (365 يوم)"
                                      >
                                        <Calendar size={13} className="text-sky-600" />
                                        <span>تفعيل سنة</span>
                                      </button>

                                      {/* EXTEND TRIAL 30 DAYS */}
                                      {!isLifetime && (
                                        <button
                                          type="button"
                                          onClick={() => handleExtendTrial(acc.phone, 30)}
                                          className="px-2.5 py-1.5 text-xs font-bold rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300 cursor-pointer flex items-center gap-1 transition-all"
                                          title="تمديد التجربة 30 يوماً إضافية"
                                        >
                                          <Sparkles size={12} className="text-teal-600" />
                                          <span>+30 يوم</span>
                                        </button>
                                      )}

                                      {/* Quick Edit PIN & Store Info */}
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingStorePhone(acc.phone);
                                          setEditingStoreNewPin(acc.code || "");
                                          setEditingStoreNewName(acc.storeName || "");
                                        }}
                                        className="px-2.5 py-1.5 text-xs font-bold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 cursor-pointer flex items-center gap-1 transition-all"
                                        title="تعديل الرمز السري PIN واسم المتجر"
                                      >
                                        <Edit size={12} />
                                        <span>تعديل PIN</span>
                                      </button>

                                      {/* Toggle Suspend */}
                                      <button
                                        type="button"
                                        onClick={() => handleToggleSuspend(acc.phone)}
                                        className={`px-2.5 py-1.5 text-xs font-bold rounded-xl cursor-pointer border transition-all ${
                                          isSusp 
                                            ? "bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200" 
                                            : "bg-rose-50 text-rose-800 border-rose-300 hover:bg-rose-100"
                                        }`}
                                        title={isSusp ? "إعادة تفعيل متجر" : "تجميد الحساب"}
                                      >
                                        {isSusp ? "🟢 فك التجميد" : "❄️ تجميد"}
                                      </button>

                                      {/* Unblock/Unlock security attempts */}
                                      {locked && (
                                        <button
                                          type="button"
                                          onClick={() => handleUnlockAndRefresh(acc.phone)}
                                          className="px-2 py-1 text-xs font-bold rounded-xl bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200 cursor-pointer"
                                          title="فك تقييد الأمان الموقت"
                                        >
                                          🔓 فك الحظر
                                        </button>
                                      )}

                                      {/* Delete Store */}
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (confirm(`⚠️ تحذير نهائي للمطور: هل تريد حذف ملف متجر "${acc.storeName}" وكامل مخزونه وفواتيره نهائياً؟ لا يمكن التراجع!`)) {
                                            onDeleteAccount(acc.phone);
                                          }
                                        }}
                                        className="px-2 py-1 text-xs font-bold rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 cursor-pointer transition-all"
                                        title="حذف متجر بالكامل"
                                      >
                                        🗑️ حذف
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                            {accountsList.length === 0 && (
                              <tr>
                                <td colSpan={6} className="p-8 text-center text-slate-400 text-sm font-bold">
                                  لا يوجد سجلات متاجر مسجلة حالياً.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  {/* Modify Supervisor password lock */}
                  <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl max-w-md">
                    <span className="text-xs font-bold text-slate-300 flex items-center gap-2 mb-3">
                      <Key size={14} className="text-amber-400" />
                      <span>تغيير الرمز السري للمدير العام (PIN)</span>
                    </span>
                    
                    <form onSubmit={handleChangePin} className="flex gap-2 items-center">
                      <input
                        type="password"
                        required
                        maxLength={6}
                        placeholder="رمز جديد (4-6 أرقام)"
                        value={newPin}
                        onChange={(e) => setNewPin(e.target.value.replace(/[^0-9]/g, ""))}
                        className="flex-grow bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs font-bold text-white focus:outline-none focus:border-amber-500 font-mono"
                      />
                      <button
                        type="submit"
                        className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 py-2 text-xs font-black rounded-xl transition-all cursor-pointer"
                      >
                        حفظ التغيير
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* ---------------- TAB 2: MASTER LICENSES GENERATOR & MANAGER (متجر رواج الرئيسي) ---------------- */}
              {activeTab === "licenses" && (
                <div className="space-y-6 animate-fade-in">
                  {licError && (
                    <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-bold">⚠️ {licError}</div>
                  )}
                  
                  {/* Master Banner */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-yellow-500/10 to-amber-600/15 border border-amber-500/30 flex items-center justify-between flex-wrap gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
                          <Key size={18} />
                        </span>
                        <h4 className="font-black text-sm text-white flex items-center gap-2">
                          <span>منظومة تراخيص وأكواد تفعيل متجر رواج الرئيسي</span>
                          <span className="bg-amber-500 text-black text-[10px] font-black px-2 py-0.5 rounded-full">
                            Master Admin 🔑
                          </span>
                        </h4>
                      </div>
                      <p className="text-[11px] text-neutral-300 leading-relaxed max-w-2xl">
                        من خلال هذه اللوحة، يمكنك توليد أكواد تفعيل وتراخيص رسمية (مدى الحياة ♾️، سنة، سنتين، 3 سنوات). يتعرف أي متجر من متاجر رواج على هذا الكود تلقائياً في صفحة "باقة الاشتراكات" ويتم فتح وترخيص المتجر فوراً بدون دفع.
                      </p>
                    </div>

                    <div className="bg-neutral-900/80 border border-neutral-800 px-4 py-2.5 rounded-xl text-center shrink-0">
                      <span className="text-[10px] text-neutral-400 block font-bold">إجمالي الأكواد</span>
                      <strong className="text-xl font-black font-mono text-amber-400">{licensesList.length}</strong>
                    </div>
                  </div>

                  {/* Recently Generated Code Alert Card */}
                  {recentlyGeneratedLic && (
                    <div className="p-4 rounded-2xl bg-emerald-950/40 border-2 border-emerald-500/40 animate-fade-in flex flex-col md:flex-row items-center justify-between gap-4 shadow-lg shadow-emerald-500/10">
                      <div className="space-y-1 text-right w-full md:w-auto">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                          <span className="font-black text-emerald-300 text-xs">🎉 تم توليد كود التفعيل المعتمد بنجاح!</span>
                          <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-md font-bold">
                            {recentlyGeneratedLic.durationLabelAr}
                          </span>
                        </div>
                        <div className="font-mono font-black text-lg text-white tracking-widest bg-black/50 border border-emerald-500/30 px-3 py-1.5 rounded-xl inline-block mt-1">
                          {recentlyGeneratedLic.code}
                        </div>
                        <p className="text-[10px] text-neutral-400">
                          {recentlyGeneratedLic.assignedPhone ? `مخصص للمتجر: ${recentlyGeneratedLic.assignedPhone}` : "متاح للاستخدام في أي متجر من متاجر رواج عبر شاشة باقة الاشتراكات."}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                        <button
                          type="button"
                          onClick={() => handleCopyLicense(recentlyGeneratedLic.code)}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                        >
                          {copiedLicCode === recentlyGeneratedLic.code ? (
                            <>
                              <Check size={14} />
                              <span>تم النسخ!</span>
                            </>
                          ) : (
                            <>
                              <Copy size={14} />
                              <span>نسخ الكود</span>
                            </>
                          )}
                        </button>

                        <a
                          href={`https://wa.me/${recentlyGeneratedLic.assignedPhone ? recentlyGeneratedLic.assignedPhone.replace(/[^0-9]/g, "") : ""}?text=${encodeURIComponent(`مرحباً، إليك كود تفعيل متجرك في منظومة رواج (${recentlyGeneratedLic.durationLabelAr}):\n${recentlyGeneratedLic.code}\n\nيرجى الدخول على شاشة "باقة الاشتراكات" في برنامج رواج وإدخال الكود في خانة تفعيل الترخيص ليتم فتح متجرك فوراً!`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3.5 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold text-xs rounded-xl border border-neutral-700 transition-all flex items-center gap-1"
                        >
                          <ExternalLink size={13} />
                          <span>إرسال عبر واتساب</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => setRecentlyGeneratedLic(null)}
                          className="p-2 text-neutral-500 hover:text-white"
                          title="إخفاء التنبيه"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Generator Form */}
                  <form onSubmit={handleGenerateLicense} className="bg-bg-input border border-slate-500 p-5 rounded-3xl space-y-4">
                    <div className="flex items-center justify-between border-b border-neutral-800/80 pb-3">
                      <div className="flex items-center gap-2">
                        <Sparkles size={16} className="text-amber-400" />
                        <h5 className="font-black text-xs text-white">توليد كود ترخيص جديد من المتجر الرئيسي</h5>
                      </div>
                      <span className="text-[10px] text-amber-400 font-bold">⚡ تفعيل فوري بدون دفع</span>
                    </div>

                    {/* Duration Selection Radios */}
                    <div className="space-y-2">
                      <label className="text-[11px] font-bold text-neutral-300 block">اختر نوع وباقة الترخيص المطلوب توليدها:</label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                        <button
                          type="button"
                          onClick={() => setLicDuration("1month")}
                          className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                            licDuration === "1month"
                              ? "bg-gradient-to-br from-teal-500/20 to-cyan-500/20 border-teal-500 text-white shadow-md shadow-teal-500/10"
                              : "bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white hover:border-neutral-700"
                          }`}
                        >
                          <Tag size={18} className={licDuration === "1month" ? "text-teal-400" : "text-neutral-500"} />
                          <span className="font-black text-xs">شهر واحد 🌙</span>
                          <span className="text-[9px] text-neutral-400">30 يوماً</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setLicDuration("3months")}
                          className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                            licDuration === "3months"
                              ? "bg-gradient-to-br from-indigo-500/20 to-blue-500/20 border-indigo-500 text-white shadow-md shadow-indigo-500/10"
                              : "bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white hover:border-neutral-700"
                          }`}
                        >
                          <Calendar size={18} className={licDuration === "3months" ? "text-indigo-400" : "text-neutral-500"} />
                          <span className="font-black text-xs">3 أشهر 🥉</span>
                          <span className="text-[9px] text-neutral-400">90 يوماً</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setLicDuration("6months")}
                          className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                            licDuration === "6months"
                              ? "bg-gradient-to-br from-rose-500/20 to-pink-500/20 border-rose-500 text-white shadow-md shadow-rose-500/10"
                              : "bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white hover:border-neutral-700"
                          }`}
                        >
                          <Tag size={18} className={licDuration === "6months" ? "text-rose-400" : "text-neutral-500"} />
                          <span className="font-black text-xs">6 أشهر ⏳</span>
                          <span className="text-[9px] text-neutral-400">180 يوماً</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setLicDuration("1year")}
                          className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                            licDuration === "1year"
                              ? "bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border-blue-500 text-white shadow-md shadow-blue-500/10"
                              : "bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white hover:border-neutral-700"
                          }`}
                        >
                          <Calendar size={18} className={licDuration === "1year" ? "text-blue-400" : "text-neutral-500"} />
                          <span className="font-black text-xs">سنة كاملة 📅</span>
                          <span className="text-[9px] text-neutral-400">365 يوماً</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setLicDuration("2years")}
                          className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                            licDuration === "2years"
                              ? "bg-gradient-to-br from-purple-500/20 to-indigo-500/20 border-purple-500 text-white shadow-md shadow-purple-500/10"
                              : "bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white hover:border-neutral-700"
                          }`}
                        >
                          <Award size={18} className={licDuration === "2years" ? "text-purple-400" : "text-neutral-500"} />
                          <span className="font-black text-xs">سنتين 🚀</span>
                          <span className="text-[9px] text-neutral-400">730 يوماً</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setLicDuration("3years")}
                          className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                            licDuration === "3years"
                              ? "bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border-emerald-500 text-white shadow-md shadow-emerald-500/10"
                              : "bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white hover:border-neutral-700"
                          }`}
                        >
                          <ShieldCheck size={18} className={licDuration === "3years" ? "text-emerald-400" : "text-neutral-500"} />
                          <span className="font-black text-xs">3 سنوات 🌟</span>
                          <span className="text-[9px] text-neutral-400">1095 يوماً</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setLicDuration("lifetime")}
                          className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                            licDuration === "lifetime"
                              ? "bg-gradient-to-br from-amber-500/20 to-yellow-500/20 border-amber-500 text-white shadow-md shadow-amber-500/10"
                              : "bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white hover:border-neutral-700"
                          }`}
                        >
                          <InfinityIcon size={18} className={licDuration === "lifetime" ? "text-amber-400" : "text-neutral-500"} />
                          <span className="font-black text-xs">مدى الحياة ♾️</span>
                          <span className="text-[9px] text-neutral-400">مفتوح للأبد</span>
                        </button>
                      </div>
                    </div>

                    {/* Optional Fields Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-neutral-400 flex items-center justify-between">
                          <span>رقم هاتف المتجر المخصص (اختياري):</span>
                          <span className="text-[9px] text-neutral-500">اتركه فارغاً ليعمل على أي متجر</span>
                        </label>
                        <input
                          type="text"
                          placeholder="مثال: 0501234567 أو 01026867554..."
                          value={licAssignedPhone}
                          onChange={(e) => setLicAssignedPhone(e.target.value)}
                          className="w-full bg-bg-card border border-neutral-800 px-3.5 py-2.5 rounded-xl text-xs text-white font-mono placeholder-neutral-600 focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-neutral-400">ملاحظة أو اسم العميل (اختياري):</label>
                        <input
                          type="text"
                          placeholder="مثال: متجر تموينات الأمل - ترخيص VIP مدفوع كاش..."
                          value={licNote}
                          onChange={(e) => setLicNote(e.target.value)}
                          className="w-full bg-bg-card border border-neutral-800 px-3.5 py-2.5 rounded-xl text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>

                    <div className="pt-2 flex justify-end">
                      <button
                        type="submit"
                        className="py-3 px-6 bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-500 text-black font-black text-xs rounded-xl shadow-lg hover:brightness-105 active:scale-98 transition-all cursor-pointer flex items-center gap-2"
                      >
                        <Sparkles size={16} />
                        <span>توليد كود التفعيل المعتمد فوراً ⚡</span>
                      </button>
                    </div>
                  </form>

                  {/* Registered Master Licenses Table */}
                  <div className="bg-bg-input border border-slate-500 rounded-3xl overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-neutral-800/80 flex items-center justify-between bg-neutral-950/20">
                      <div className="flex items-center gap-2">
                        <Key size={15} className="text-amber-400" />
                        <h5 className="font-black text-xs text-white">سجل التراخيص والأكواد الصادرة ({licensesList.length})</h5>
                      </div>
                      <span className="text-[10px] text-neutral-500 font-semibold">تحديث فوري ومباشر</span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-right text-xs">
                        <thead>
                          <tr className="bg-neutral-900/60 text-neutral-400 text-[10px] font-bold border-b border-neutral-800">
                            <th className="p-3">كود التفعيل (License Key)</th>
                            <th className="p-3">نوع الباقة والمدة</th>
                            <th className="p-3">المتجر المخصص</th>
                            <th className="p-3 text-center">حالة الكود</th>
                            <th className="p-3">تاريخ التوليد</th>
                            <th className="p-3">تاريخ التفعيل بالمتجر</th>
                            <th className="p-3 text-center">إجراءات</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700/60">
                          {licensesList.map((lic, index) => {
                            const isLifetime = lic.duration === "lifetime" || lic.durationDays === 0;
                            const isRedeemed = lic.status === "redeemed";
                            const isRevoked = lic.status === "revoked";

                            return (
                              <tr key={index} className="hover:bg-neutral-900/40 text-neutral-300">
                                <td className="p-3">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono font-black text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded-lg text-xs tracking-wider">
                                      {lic.code}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleCopyLicense(lic.code)}
                                      className="p-1 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-all cursor-pointer"
                                      title="نسخ الكود"
                                    >
                                      {copiedLicCode === lic.code ? (
                                        <Check size={13} className="text-emerald-400" />
                                      ) : (
                                        <Copy size={13} />
                                      )}
                                    </button>
                                  </div>
                                  {lic.note && (
                                    <span className="text-[9px] text-neutral-500 block mt-0.5">{lic.note}</span>
                                  )}
                                </td>

                                <td className="p-3">
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black inline-flex items-center gap-1 ${
                                    isLifetime
                                      ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                                      : lic.duration === "1year"
                                      ? "bg-blue-500/15 text-blue-300 border border-blue-500/30"
                                      : "bg-purple-500/15 text-purple-300 border border-purple-500/30"
                                  }`}>
                                    {isLifetime && <InfinityIcon size={11} />}
                                    <span>{lic.durationLabelAr}</span>
                                  </span>
                                </td>

                                <td className="p-3 font-mono text-neutral-300 text-[11px]">
                                  {lic.assignedPhone ? (
                                    <span className="text-amber-400 font-bold">📱 {lic.assignedPhone}</span>
                                  ) : (
                                    <span className="text-neutral-500">مفتوح لأي متجر برق</span>
                                  )}
                                </td>

                                <td className="p-3 text-center">
                                  {isRevoked ? (
                                    <span className="px-2 py-0.5 rounded-full bg-rose-950/40 border border-rose-900/30 text-rose-400 text-[10px] font-bold">
                                      ❌ ملغي ومعطل
                                    </span>
                                  ) : isRedeemed ? (
                                    <span className="px-2 py-0.5 rounded-full bg-blue-950/40 border border-blue-900/30 text-blue-300 text-[10px] font-bold">
                                      🔒 تم التفعيل بالمتجر
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-950/40 border border-emerald-900/30 text-emerald-400 text-[10px] font-bold">
                                      🟢 متاح وجاهز للاستخدام
                                    </span>
                                  )}
                                </td>

                                <td className="p-3 text-[10px] text-neutral-400 font-mono">
                                  {new Date(lic.createdAt).toLocaleDateString("ar-SA")}
                                </td>

                                <td className="p-3 text-[10px] text-neutral-400 font-mono">
                                  {lic.redeemedAt ? (
                                    <span className="text-emerald-400 font-bold">
                                      {new Date(lic.redeemedAt).toLocaleDateString("ar-SA")}
                                      {lic.redeemedByPhone ? ` (${lic.redeemedByPhone})` : ""}
                                    </span>
                                  ) : (
                                    <span className="text-neutral-600">لم يستخدم بعد</span>
                                  )}
                                </td>

                                <td className="p-3 text-center">
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleCopyLicense(lic.code)}
                                      className="p-1.5 rounded-lg bg-slate-500 hover:bg-neutral-800 text-neutral-300 hover:text-white transition-all cursor-pointer"
                                      title="نسخ الكود"
                                    >
                                      <Copy size={12} />
                                    </button>

                                    {!isRevoked && (
                                      <button
                                        type="button"
                                        onClick={() => handleRevokeLicense(lic.code)}
                                        className="p-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 transition-all cursor-pointer"
                                        title="إلغاء وتعطيل الترخيص"
                                      >
                                        <Unlock size={12} />
                                      </button>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => handleDeleteLicense(lic.code)}
                                      className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-all cursor-pointer"
                                      title="حذف السجل"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                          {licensesList.length === 0 && (
                            <tr>
                              <td colSpan={7} className="p-8 text-center text-neutral-500 font-bold">
                                لا توجد أكواد تراخيص مسجلة حتى الآن. استخدم النموذج أعلاه لتوليد كودك الأول!
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ---------------- TAB 3: MARKETER PROMO CODES GENERATOR ---------------- */}
              {activeTab === "marketers" && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Header Banner */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-600/10 to-amber-500/5 border border-amber-500/20 flex items-center justify-between">
                    <div className="space-y-1">
                      <h4 className="font-black text-amber-400 text-sm flex items-center gap-2">
                        <Ticket size={18} />
                        <span>منظومة توليد وأكواد المسوقين (المدير 01003444138)</span>
                      </h4>
                      <p className="text-[11px] text-neutral-400 font-semibold">
                        أنشئ أكواد خصم مخصصة لكل مسوق، وتابع عدد الاستخدامات والعمولات المستحقة فورياً!
                      </p>
                    </div>

                    <div className="text-left bg-neutral-900 border border-neutral-800 px-3 py-2 rounded-xl">
                      <span className="text-[9px] text-neutral-500 block font-bold">إجمالي الأكواد النشطة</span>
                      <span className="text-xl font-black text-amber-400">{promoCodes.filter(p => p.active).length} كود</span>
                    </div>
                  </div>

                  {/* Form to Create New Marketer Code */}
                  <form onSubmit={handleAddPromoCode} className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
                      <span className="text-xs font-black text-white flex items-center gap-1.5">
                        <Plus size={15} className="text-amber-400" />
                        <span>توليد كود ترويجي جديد لمسوق</span>
                      </span>

                      <button
                        type="button"
                        onClick={handleGenerateRandomCode}
                        className="px-2.5 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-lg text-[10px] font-black hover:bg-amber-500/20 transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles size={12} />
                        <span>توليد كود عشوائي 🎲</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-extrabold text-neutral-400 block mb-1">
                          الكود الترويجي (الرمز) *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="مثلاً: AHMED50 أو RAWAJ-MKT"
                          value={newCodeName}
                          onChange={(e) => setNewCodeName(e.target.value.toUpperCase())}
                          className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500 focus:outline-none rounded-xl px-3 py-2 text-xs font-mono font-black text-white uppercase"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-extrabold text-neutral-400 block mb-1">
                          اسم المسوق / الجهة *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="اسم المسوق (مثلاً: أحمد المحمدي)"
                          value={newMarketerName}
                          onChange={(e) => setNewMarketerName(e.target.value)}
                          className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500 focus:outline-none rounded-xl px-3 py-2 text-xs font-bold text-white"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-extrabold text-neutral-400 block mb-1">
                          رقم هاتف المسوق (اختياري)
                        </label>
                        <input
                          type="text"
                          placeholder="010xxxxxxx"
                          value={newMarketerPhone}
                          onChange={(e) => setNewMarketerPhone(e.target.value)}
                          className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500 focus:outline-none rounded-xl px-3 py-2 text-xs font-mono text-white"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-extrabold text-neutral-400 block mb-1">
                            نسبة الخصم للعميل %
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={newDiscountPercent}
                            onChange={(e) => setNewDiscountPercent(Number(e.target.value))}
                            className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500 focus:outline-none rounded-xl px-3 py-2 text-xs font-mono font-bold text-amber-400 text-center"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-extrabold text-neutral-400 block mb-1">
                            عمولة المسوق %
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={newCommissionPercent}
                            onChange={(e) => setNewCommissionPercent(Number(e.target.value))}
                            className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500 focus:outline-none rounded-xl px-3 py-2 text-xs font-mono font-bold text-emerald-400 text-center"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-extrabold text-neutral-400 block mb-1">
                          أقصى عدد استخدامات (0 = بلا حدود)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={newMaxUses}
                          onChange={(e) => setNewMaxUses(Number(e.target.value))}
                          className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500 focus:outline-none rounded-xl px-3 py-2 text-xs font-mono text-white"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-extrabold text-neutral-400 block mb-1">
                          الباقة المسموح بها
                        </label>
                        <select
                          value={newPlanType}
                          onChange={(e) => setNewPlanType(e.target.value as any)}
                          className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500 focus:outline-none rounded-xl px-3 py-2 text-xs font-bold text-white"
                        >
                          <option value="all">جميع الباقات (الشهرية والسنوية ومدى الحياة)</option>
                          <option value="yearly">الاشتراك السنوي ($40)</option>
                          <option value="monthly">الاشتراك الشهري ($5)</option>
                          <option value="lifetime">باقة مدى الحياة ($300)</option>
                        </select>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 text-white font-black text-xs rounded-xl shadow-lg hover:brightness-105 active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Plus size={15} />
                      <span>اعتماد وتوليد الكود الترويجي للمسوق فوراً</span>
                    </button>
                  </form>

                  {/* Table of Created Promo Codes */}
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-neutral-300 block">
                      📋 جدول أكواد المسوقين المعتمدة وإحصائيات الاستخدام
                    </span>

                    <div className="bg-neutral-950/60 border border-neutral-900 rounded-xl overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-right text-xs">
                          <thead>
                            <tr className="bg-neutral-900 text-neutral-400">
                              <th className="p-3">رمز الكود الترويجي</th>
                              <th className="p-3">اسم المسوق والهاتف</th>
                              <th className="p-3 text-center">الخصم للعميل</th>
                              <th className="p-3 text-center">عمولة المسوق</th>
                              <th className="p-3 text-center">الاستخدامات</th>
                              <th className="p-3 text-center">الحالة</th>
                              <th className="p-3 text-center">الإجراءات</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-neutral-900">
                            {promoCodes.map((p) => {
                              const isCopied = copiedCodeId === p.id;
                              return (
                                <tr key={p.id} className="hover:bg-neutral-900/50 text-neutral-200">
                                  <td className="p-3">
                                    <div className="flex items-center gap-1.5 font-mono font-black text-amber-400 text-sm">
                                      <span>{p.code}</span>
                                      <button
                                        onClick={() => handleCopyCode(p.code, p.id)}
                                        className="p-1 text-neutral-500 hover:text-white rounded cursor-pointer"
                                        title="نسخ الكود"
                                      >
                                        {isCopied ? <Check size={14} className="text-emerald-400" /> : <Copy size={13} />}
                                      </button>
                                    </div>
                                    <span className="text-[9px] text-neutral-500 block">
                                      الباقة: {p.planType === "all" ? "الكل" : p.planType}
                                    </span>
                                  </td>

                                  <td className="p-3">
                                    <div className="font-extrabold text-white">{p.marketerName}</div>
                                    <div className="text-[10px] text-neutral-500 font-mono">{p.marketerPhone}</div>
                                  </td>

                                  <td className="p-3 text-center font-black text-amber-400 font-mono">
                                    %{p.discountPercent}
                                  </td>

                                  <td className="p-3 text-center font-black text-emerald-400 font-mono">
                                    %{p.commissionPercent}
                                  </td>

                                  <td className="p-3 text-center font-mono">
                                    <span className="font-bold text-white">{p.usedCount}</span>
                                    <span className="text-neutral-500 text-[10px]"> / {p.maxUses === 0 ? "∞" : p.maxUses}</span>
                                  </td>

                                  <td className="p-3 text-center">
                                    {p.active ? (
                                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                                        🟢 نشط
                                      </span>
                                    ) : (
                                      <span className="px-2 py-0.5 rounded-full bg-red-500/10 text-red-400 border border-red-500/20 text-[10px] font-bold">
                                        🔴 معطل
                                      </span>
                                    )}
                                  </td>

                                  <td className="p-3 text-center">
                                    <div className="flex items-center justify-center gap-1">
                                      <button
                                        onClick={() => handleToggleCodeActive(p.id)}
                                        className={`px-2 py-1 text-[10px] font-bold rounded cursor-pointer border ${
                                          p.active 
                                            ? "bg-amber-500/10 text-amber-400 border-amber-500/20 hover:bg-amber-500/20" 
                                            : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20"
                                        }`}
                                      >
                                        {p.active ? "تعطيل" : "تنشيط"}
                                      </button>

                                      <button
                                        onClick={() => handleDeleteCode(p.id)}
                                        className="p-1 text-red-400 hover:bg-red-500/10 rounded border border-red-500/20 cursor-pointer"
                                        title="حذف الكود"
                                      >
                                        <Trash2 size={13} />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                            {promoCodes.length === 0 && (
                              <tr>
                                <td colSpan={7} className="p-6 text-center text-neutral-500 text-xs">
                                  لا توجد أكواد مسوقين منشأة حالياً. أنشئ كوداً جديداً بالأعلى.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                </div>
              )}

              {/* ---------------- TAB 3: GOOGLE PLAY BILLING KEY BINDING ---------------- */}
              {activeTab === "google_play" && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Google Play Billing Integration Explanation */}
                  <div className="p-5 bg-gradient-to-r from-purple-900/30 to-indigo-900/30 border border-purple-500/30 rounded-2xl space-y-3">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-purple-500/20 text-purple-400 rounded-xl">
                        <Smartphone size={22} />
                      </div>
                      <div>
                        <h4 className="font-black text-white text-sm">
                          ربط مفتاح Google Play In-App Billing
                        </h4>
                        <p className="text-[10px] text-purple-200">
                          ربط تطبيق رواج بـ Google Play Console للتحقق المباشر من الاشتراكات والفوترة.
                        </p>
                      </div>
                    </div>

                    <div className="text-[11px] text-neutral-300 leading-relaxed font-semibold space-y-1.5 pt-2 border-t border-purple-500/20">
                      <p>• <strong>كيفية الحصول على المفتاح:</strong> من داخل Google Play Console ⚡ ← Monetize ← In-app products / License Testing ← انسخ Base64 Public Key.</p>
                      <p>• <strong>المنتجات المجهزة في Google Play:</strong></p>
                      <ul className="list-disc list-inside text-[10px] font-mono text-purple-300 space-y-0.5 pr-3">
                        <li><code>barq_monthly_5usd</code> (الباقة الشهرية - $5)</li>
                        <li><code>barq_yearly_40usd</code> (الباقة السنوية - $40)</li>
                        <li><code>barq_lifetime_300usd</code> (باقة مدى الحياة - $300)</li>
                      </ul>
                    </div>
                  </div>

                  {/* Form to Bind Google Play Licensing Key */}
                  <form onSubmit={handleSaveGooglePlayKey} className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl space-y-4">
                    <div className="space-y-1">
                      <label className="text-xs font-black text-white block">
                        اسم حزمة التطبيق في Google Play (Package Name)
                      </label>
                      <input
                        type="text"
                        required
                        value={gplayPackageName}
                        onChange={(e) => setGplayPackageName(e.target.value)}
                        className="w-full bg-neutral-950 border border-neutral-800 focus:border-purple-500 focus:outline-none rounded-xl px-3 py-2.5 text-xs font-mono font-bold text-purple-300 text-left"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-black text-white block">
                        مفتاح ترخيص Google Play العام (Public Licensing Key / Service Account RSA)
                      </label>
                      <textarea
                        rows={4}
                        required
                        value={gplayKey}
                        onChange={(e) => setGplayKey(e.target.value)}
                        placeholder="MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQE..."
                        className="w-full bg-neutral-950 border border-neutral-800 focus:border-purple-500 focus:outline-none rounded-xl p-3 text-[10.5px] font-mono text-neutral-300 leading-relaxed text-left"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      {savedGPlayStatus ? (
                        <span className="text-xs font-black text-emerald-400 flex items-center gap-1.5">
                          <Check size={16} />
                          <span>تم حفظ وربط مفتاح Google Play بنجاح 🟢!</span>
                        </span>
                      ) : (
                        <span className="text-[10px] text-neutral-500 font-bold">
                          المفتاح مربوط ومفعل محلياً وسحابياً للاستعلامات.
                        </span>
                      )}

                      <button
                        type="submit"
                        className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-black text-xs rounded-xl shadow-lg hover:brightness-105 active:scale-98 transition-all cursor-pointer flex items-center gap-2"
                      >
                        <ShieldCheck size={15} />
                        <span>حفظ وربط المفتاح مع Google Play</span>
                      </button>
                    </div>
                  </form>

                </div>
              )}

            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-neutral-900 bg-neutral-950/40 flex justify-end">
          <button
            onClick={() => {
              setVerified(false);
              onClose();
            }}
            className="px-5 py-2 hover:bg-slate-500 border border-slate-500 rounded-xl text-neutral-300 text-xs font-bold transition-all cursor-pointer"
          >
            إغلاق ولوج المدير
          </button>
        </div>
      </div>

      {/* EDIT STORE CREDENTIALS MODAL */}
      {editingStorePhone && (
        <div className="fixed inset-0 z-[9999] bg-black/85 flex items-center justify-center p-3 animate-fade-in no-print">
          <div className="bg-bg-card border-2 border-neutral-800 rounded-3xl w-full max-w-sm overflow-hidden flex flex-col shadow-2xl p-5 space-y-4 text-right">
            <div className="flex items-center justify-between border-b border-slate-500 pb-3">
              <div className="flex items-center gap-2">
                <Edit size={16} className="text-blue-400" />
                <h4 className="font-black text-sm text-white">تعديل بيانات ورقم سري المتجر</h4>
              </div>
              <button
                type="button"
                onClick={() => setEditingStorePhone(null)}
                className="p-1 text-neutral-400 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="bg-neutral-900/60 p-3 rounded-xl border border-neutral-800 text-[11px] text-neutral-400 space-y-1">
              <div>رقم هاتف المتجر: <strong className="text-white font-mono">{editingStorePhone}</strong></div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-neutral-300">اسم المتجر:</label>
              <input
                type="text"
                value={editingStoreNewName}
                onChange={(e) => setEditingStoreNewName(e.target.value)}
                className="w-full bg-bg-input border border-neutral-800 px-3 py-2 rounded-xl text-xs text-white focus:outline-none focus:border-blue-500 font-bold"
                placeholder="اسم المتجر..."
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-neutral-300">الرمز السري PIN الجديد:</label>
              <input
                type="text"
                value={editingStoreNewPin}
                onChange={(e) => setEditingStoreNewPin(e.target.value)}
                className="w-full bg-bg-input border border-neutral-800 px-3 py-2 rounded-xl text-xs text-amber-300 focus:outline-none focus:border-amber-500 font-mono font-black"
                placeholder="الرمز السري..."
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleSaveStoreCredentials(editingStorePhone)}
                className="flex-grow py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs rounded-xl shadow-md transition-all cursor-pointer"
              >
                حفظ البيانات والرمز
              </button>
              <button
                type="button"
                onClick={() => setEditingStorePhone(null)}
                className="px-4 py-2.5 bg-slate-500 hover:bg-neutral-800 text-neutral-400 font-bold text-xs rounded-xl cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
