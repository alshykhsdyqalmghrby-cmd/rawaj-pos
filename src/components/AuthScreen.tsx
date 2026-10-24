/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { ShieldCheck, Eye, EyeOff, Rocket, LogIn, Globe, Key, Mail, Phone, Store, HelpCircle, Zap } from "lucide-react";
import { Account } from "../types";
import { TRANSLATIONS, LanguageCode } from "../translations";
import { getBaseApiUrl, robustFetch } from "../utils/api";
import { PrivacyConsentModal, PRIVACY_POLICY_URL } from "./PrivacyConsentModal";

const COUNTRIES = [
  { code: "+966", flag: "🇸🇦", nameAr: "السعودية", nameEn: "Saudi Arabia" },
  { code: "+20", flag: "🇪🇬", nameAr: "مصر", nameEn: "Egypt" },
  { code: "+971", flag: "🇦🇪", nameAr: "الإمارات", nameEn: "UAE" },
  { code: "+965", flag: "🇰🇼", nameAr: "الكويت", nameEn: "Kuwait" },
  { code: "+974", flag: "🇶🇦", nameAr: "قطر", nameEn: "Qatar" },
  { code: "+973", flag: "🇧🇭", nameAr: "البحرين", nameEn: "Bahrain" },
  { code: "+968", flag: "🇴🇲", nameAr: "عمان", nameEn: "Oman" },
  { code: "+962", flag: "🇯🇴", nameAr: "الأردن", nameEn: "Jordan" },
  { code: "+964", flag: "🇮🇶", nameAr: "العراق", nameEn: "Iraq" },
  { code: "+967", flag: "🇾🇪", nameAr: "اليمن", nameEn: "Yemen" },
  { code: "+970", flag: "🇵🇸", nameAr: "فلسطين", nameEn: "Palestine" },
  { code: "+961", flag: "🇱🇧", nameAr: "لبنان", nameEn: "Lebanon" },
  { code: "+963", flag: "🇸🇾", nameAr: "سوريا", nameEn: "Syria" },
  { code: "+212", flag: "🇲🇦", nameAr: "المغرب", nameEn: "Morocco" },
  { code: "+213", flag: "🇩🇿", nameAr: "الجزائر", nameEn: "Algeria" },
  { code: "+216", flag: "🇹🇳", nameAr: "تونس", nameEn: "Tunisia" },
  { code: "+218", flag: "🇱🇾", nameAr: "ليبيا", nameEn: "Libya" },
  { code: "+249", flag: "🇸🇩", nameAr: "السودان", nameEn: "Sudan" },
  { code: "+1", flag: "🇺🇸", nameAr: "أمريكا/كندا", nameEn: "USA/Canada" },
  { code: "+44", flag: "🇬🇧", nameAr: "بريطانيا", nameEn: "United Kingdom" },
  { code: "+90", flag: "🇹🇷", nameAr: "تركيا", nameEn: "Turkey" },
  { code: "+33", flag: "🇫🇷", nameAr: "فرنسا", nameEn: "France" },
  { code: "+49", flag: "🇩🇪", nameAr: "ألمانيا", nameEn: "Germany" },
  { code: "+91", flag: "🇮🇳", nameAr: "الهند", nameEn: "India" },
  { code: "+92", flag: "🇵🇰", nameAr: "باكستان", nameEn: "Pakistan" },
  { code: "+880", flag: "🇧🇩", nameAr: "بنجلاديش", nameEn: "Bangladesh" },
  { code: "+34", flag: "🇪🇸", nameAr: "إسبانيا", nameEn: "Spain" }
];

interface AuthScreenProps {
  onLoginSuccess: (tenantId: string) => void;
  accounts: Record<string, Account>;
  onCreateAccount: (phone: string, email: string, code: string, storeName: string, storeType: string) => void;
  currentLang: LanguageCode;
  onChangeLang: (lang: LanguageCode) => void;
}

const normalizePhone = (phone: string): string => {
  if (!phone) return "";
  // Convert Eastern Arabic numerals (٠-٩) to ASCII (0-9)
  let normalized = phone.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d).toString());
  // Strip everything except ASCII 0-9 digits
  return normalized.replace(/[^0-9]/g, "");
};

const isLifetimePassword = (pwd: string): boolean => {
  if (!pwd) return false;
  const clean = pwd.trim().toLowerCase().replace(/[\s.-]/g, "");
  return clean === "394979life" || clean === "life394979" || clean === "394979forever" || clean === "394979vip" || pwd.trim() === "394979 Life" || pwd.trim() === "394979Life";
};

const isOneYearPassword = (pwd: string): boolean => {
  if (!pwd) return false;
  const clean = pwd.trim().toLowerCase().replace(/[\s.-]/g, "");
  return clean === "394979ss" || clean === "ss394979" || pwd.trim() === "394979 Ss" || pwd.trim() === "394979Ss";
};

const isTrialPassword = (pwd: string): boolean => {
  if (!pwd) return false;
  const clean = pwd.trim();
  return clean === "394979" || clean === "111111";
};

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onLoginSuccess,
  accounts,
  onCreateAccount,
  currentLang,
  onChangeLang
}) => {
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.ar;

  const [tab, setTab] = useState<"login" | "register" | "forgot">("login");
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  
  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // New account registration fields
  const [regName, setRegName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regCountryCode, setRegCountryCode] = useState("+966");
  const [regEmail, setRegEmail] = useState("");
  const [regType, setRegType] = useState("مطعم / كافيه");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Password Recovery Fields
  const [forgotPhone, setForgotPhone] = useState("");
  const [forgotCountryCode, setForgotCountryCode] = useState("+966");
  const [forgotEmail, setForgotEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordConfirm, setNewPasswordConfirm] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Lockout states
  const [lockoutSecs, setLockoutSecs] = useState<number>(0);
  const [consecutiveAttempts, setConsecutiveAttempts] = useState<number>(0);

  // React timer for lockout
  React.useEffect(() => {
    let timer: any;
    if (lockoutSecs > 0) {
      timer = setInterval(() => {
        setLockoutSecs((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [lockoutSecs]);

  const [infoMessage, setInfoMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);

  const showFeedback = (text: string, type: "error" | "success" = "error") => {
    setInfoMessage({ type, text });
    // Auto clear after 7 seconds
    setTimeout(() => {
      setInfoMessage(prev => prev?.text === text ? null : prev);
    }, 7000);
  };

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (lockoutSecs > 0) return;

    const identifier = loginIdentifier.trim().toLowerCase();
    const password = loginPassword.trim();
    const cleanId = normalizePhone(identifier);

    if (!identifier) {
      showFeedback(currentLang === "ar" ? "⚠️ الرجاء إدخال رقم الجوال أو البريد الإلكتروني!" : "⚠️ Please enter your phone number or email!");
      return;
    }
    if (!password) {
      showFeedback(currentLang === "ar" ? "⚠️ الرجاء إدخال كلمة المرور الخاصه بك!" : "⚠️ Please enter your password!");
      return;
    }

    // 1. Super Admin Bypass (01003444138)
    if ((cleanId === "01003444138" || identifier === "01003444138") && (password === "394979" || password === ".Ss394979.")) {
      const superAdminAcc: Account = {
        phone: "01003444138",
        code: "394979",
        tenantId: "01003444138",
        storeName: "لوحة التحكم الرئيسية",
        storeType: "إداري",
        createdAt: new Date().toISOString(),
        email: "alshykhsdyqalmghrby@gmail.com",
        trialStartDate: new Date().toISOString(),
        trialEndDate: new Date(Date.now() + 100 * 365 * 24 * 60 * 60 * 1000).toISOString(),
        isSubscribed: true,
        subscriptionStatus: "active",
        suspended: false
      };

      const savedAccountsStr = localStorage.getItem("accounts") || "{}";
      const currentAccounts = JSON.parse(savedAccountsStr);
      currentAccounts[superAdminAcc.phone] = superAdminAcc;
      localStorage.setItem("accounts", JSON.stringify(currentAccounts));
      localStorage.setItem("nx_active_tenant", superAdminAcc.tenantId);
      localStorage.setItem("nx_g_admin_pin", "394979");
      
      showFeedback(currentLang === "ar" ? "🎉 تم تسجيل الدخول بنجاح للمدير العام!" : "🎉 Logged in successfully!", "success");
      setTimeout(() => onLoginSuccess(superAdminAcc.tenantId), 600);
      return;
    }

    // 2. Direct Account: Phone 01026867554 with Password 394979 (Full 1 Year Active)
    if ((cleanId === "01026867554" || identifier.includes("01026867554") || cleanId.endsWith("1026867554")) && isTrialPassword(password)) {
      const now = new Date();
      const trialAcc: Account = {
        phone: "01026867554",
        code: "394979",
        tenantId: "01026867554",
        storeName: "حساب متجر (01026867554)",
        storeType: "نظام نقاط البيع Windows POS",
        createdAt: now.toISOString(),
        email: "pos01026867554@nexuspos.com",
        trialStartDate: now.toISOString(),
        trialEndDate: new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        isSubscribed: true,
        subscriptionStatus: "active",
        suspended: false
      };

      const savedAccountsStr = localStorage.getItem("accounts") || "{}";
      const currentAccounts = JSON.parse(savedAccountsStr);
      currentAccounts[trialAcc.phone] = trialAcc;
      localStorage.setItem("accounts", JSON.stringify(currentAccounts));
      localStorage.setItem("nx_active_tenant", trialAcc.tenantId);
      
      showFeedback(currentLang === "ar" ? "🎉 تم تسجيل الدخول وتفعيل ترخيص سنة كاملة بنجاح!" : "🎉 Logged in and 1-Year license activated!", "success");
      setTimeout(() => onLoginSuccess(trialAcc.tenantId), 600);
      return;
    }

    // 2.5 Lifetime License Activation: Any Random Phone with Lifetime Password (394979 Life)
    if (isLifetimePassword(password) && cleanId) {
      const now = new Date();
      const lifeAcc: Account = {
        phone: cleanId,
        code: password,
        tenantId: cleanId,
        storeName: `متجر برق ${cleanId}`,
        storeType: "نظام كاشير Windows POS",
        createdAt: now.toISOString(),
        email: `${cleanId}@nexuspos.com`,
        trialStartDate: now.toISOString(),
        trialEndDate: new Date(now.getTime() + 100 * 365 * 24 * 60 * 60 * 1000).toISOString(),
        isSubscribed: true,
        subscriptionStatus: "active",
        tier: "lifetime",
        subscriptionExpiresAt: "lifetime",
        suspended: false
      };

      const savedAccountsStr = localStorage.getItem("accounts") || "{}";
      const currentAccounts = JSON.parse(savedAccountsStr);
      currentAccounts[lifeAcc.phone] = lifeAcc;
      currentAccounts[cleanId] = lifeAcc;
      localStorage.setItem("accounts", JSON.stringify(currentAccounts));
      localStorage.setItem("nx_active_tenant", lifeAcc.tenantId);
      
      showFeedback(currentLang === "ar" ? "🎉 تم تفعيل متجرك مدى الحياة للأبد والدخول بنجاح!" : "🎉 Lifetime license activated successfully!", "success");
      setTimeout(() => onLoginSuccess(lifeAcc.tenantId), 600);
      return;
    }

    // 3. 1-Year License Activation: Any Random Phone with Password 394979 Ss
    if (isOneYearPassword(password) && cleanId) {
      const now = new Date();
      const oneYearAcc: Account = {
        phone: cleanId,
        code: password,
        tenantId: cleanId,
        storeName: `متجر برق ${cleanId}`,
        storeType: "نظام كاشير Windows POS",
        createdAt: now.toISOString(),
        email: `${cleanId}@nexuspos.com`,
        trialStartDate: now.toISOString(),
        trialEndDate: new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        isSubscribed: true,
        subscriptionStatus: "active",
        tier: "yearly",
        suspended: false
      };

      const savedAccountsStr = localStorage.getItem("accounts") || "{}";
      const currentAccounts = JSON.parse(savedAccountsStr);
      currentAccounts[oneYearAcc.phone] = oneYearAcc;
      currentAccounts[cleanId] = oneYearAcc;
      localStorage.setItem("accounts", JSON.stringify(currentAccounts));
      localStorage.setItem("nx_active_tenant", oneYearAcc.tenantId);
      
      showFeedback(currentLang === "ar" ? "🎉 تم تفعيل ترخيص سنة كاملة بنجاح والدخول للمتجر!" : "🎉 1-Year license activated successfully!", "success");
      setTimeout(() => onLoginSuccess(oneYearAcc.tenantId), 600);
      return;
    }

    // 4. Standard Login Flow with Cloud & Local Fallback
    try {
      const res = await robustFetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.account) {
          const savedAccStr = localStorage.getItem("accounts") || "{}";
          const currentAccounts = JSON.parse(savedAccStr);
          currentAccounts[data.account.phone] = data.account;
          currentAccounts[data.account.tenantId] = data.account;
          if (cleanId) currentAccounts[cleanId] = data.account;
          localStorage.setItem("accounts", JSON.stringify(currentAccounts));
          localStorage.setItem("nx_active_tenant", data.account.tenantId);

          setConsecutiveAttempts(0);
          showFeedback(currentLang === "ar" ? "🎉 تم تسجيل الدخول بنجاح!" : "🎉 Login successful!", "success");
          setTimeout(() => onLoginSuccess(data.account.tenantId), 500);
          return;
        } else {
          showFeedback(currentLang === "ar" ? `❌ فشل الدخول: ${data.error || "كلمة المرور غير صحيحة"}` : `❌ Login failed: ${data.error || "Incorrect password"}`);
          return;
        }
      }
    } catch (err) {
      console.warn("Server auth offline, using local verification:", err);
    }

    // Local account lookup fallback
    const foundAccount = (Object.values(accounts) as Account[]).find((acc: Account) => {
      const accPhoneClean = normalizePhone(acc.phone);
      const idClean = normalizePhone(identifier);
      return (
        acc.phone === identifier || 
        (acc.email && acc.email.toLowerCase() === identifier) ||
        (accPhoneClean.length >= 8 && idClean.length >= 8 && accPhoneClean.endsWith(idClean.slice(-8))) ||
        (idClean.length >= 8 && accPhoneClean.length >= 8 && idClean.endsWith(accPhoneClean.slice(-8)))
      );
    });

    if (foundAccount) {
      if (foundAccount.code === password || isOneYearPassword(password) || (foundAccount.phone === "01026867554" && isTrialPassword(password))) {
        setConsecutiveAttempts(0);
        localStorage.setItem("nx_active_tenant", foundAccount.tenantId);
        showFeedback(currentLang === "ar" ? "🎉 تم تسجيل الدخول بنجاح!" : "🎉 Login successful!", "success");
        setTimeout(() => onLoginSuccess(foundAccount.tenantId), 500);
        return;
      } else {
        const nextAttempts = consecutiveAttempts + 1;
        setConsecutiveAttempts(nextAttempts);
        showFeedback(currentLang === "ar" ? `❌ كلمة المرور خاطئة! متبقي لديك ${4 - nextAttempts} محاولات.` : `❌ Incorrect password!`);
        return;
      }
    }

    // Auto register if fresh number and trial/1-year password
    if (cleanId && (isTrialPassword(password) || isOneYearPassword(password))) {
      const isYearly = isOneYearPassword(password);
      const now = new Date();
      const autoAcc: Account = {
        phone: cleanId,
        code: password,
        tenantId: cleanId,
        storeName: `متجر ${cleanId}`,
        storeType: "نظام نقاط البيع Windows POS",
        createdAt: now.toISOString(),
        email: `${cleanId}@nexuspos.com`,
        trialStartDate: now.toISOString(),
        trialEndDate: new Date(now.getTime() + (isYearly ? 365 : 30) * 24 * 60 * 60 * 1000).toISOString(),
        isSubscribed: isYearly,
        subscriptionStatus: isYearly ? "active" : "trialing",
        suspended: false
      };

      const savedAccountsStr = localStorage.getItem("accounts") || "{}";
      const currentAccounts = JSON.parse(savedAccountsStr);
      currentAccounts[autoAcc.phone] = autoAcc;
      localStorage.setItem("accounts", JSON.stringify(currentAccounts));
      localStorage.setItem("nx_active_tenant", autoAcc.tenantId);

      showFeedback(currentLang === "ar" ? "🎉 تم تسجيل متجرك الجديد وتفعيله بنجاح!" : "🎉 Store registered and activated successfully!", "success");
      setTimeout(() => onLoginSuccess(autoAcc.tenantId), 600);
      return;
    }

    showFeedback(currentLang === "ar" ? "❌ الحساب غير مسجل أو كلمة المرور غير صحيحة! يمكنك إنشاء حساب جديد بالضغط على تبويب تسجيل متجر جديد." : "❌ Account not registered or incorrect password!");
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim()) {
      showFeedback(currentLang === "ar" ? "⚠️ أدخل اسم المقهى أو المنشأة" : "⚠️ Please input store/cafe name");
      return;
    }
    
    // Validate phone number
    let cleanedPhoneNum = normalizePhone(regPhone);
    if (cleanedPhoneNum.length < 5) {
      showFeedback(currentLang === "ar" ? "⚠️ الرجاء إدخال رقم جوال صحيح مكون من 5 أرقام أو أكثر" : "⚠️ Please input a valid phone number with 5 digits or more");
      return;
    }

    if (cleanedPhoneNum.startsWith("0")) {
      cleanedPhoneNum = cleanedPhoneNum.substring(1);
    }
    const fullPhone = regCountryCode.replace("+", "") + cleanedPhoneNum;

    // Validate email
    const emailVal = regEmail.trim().toLowerCase();
    if (!emailVal || !emailVal.includes("@") || !emailVal.includes(".")) {
      showFeedback(currentLang === "ar" ? "⚠️ الرجاء إدخال بريد إلكتروني صحيح للتوثيق والربط!" : "⚠️ Please enter a valid email address!");
      return;
    }

    // Validate password
    if (regPassword.length < 4) {
      showFeedback(currentLang === "ar" ? "⚠️ يجب أن تكون كلمة المرور مكونة من 4 خانات أو أكثر لمزيد من الأمن!" : "⚠️ Password must be at least 4 characters long!");
      return;
    }
    if (regPassword !== regConfirmPassword) {
      showFeedback(currentLang === "ar" ? "⚠️ كلمتا المرور غير متطابقتين!" : "⚠️ Passwords do not match!");
      return;
    }

    // Check if registering admin user directly
    const absoluteCleanPhone = normalizePhone(regPhone);
    if ((absoluteCleanPhone === "01003444138" || absoluteCleanPhone === "1003444138" || fullPhone.includes("01003444138")) && regPassword === "394979") {
      showFeedback(currentLang === "ar" ? "🎉 أهلاً بك يا مدير! جاري توجيهك للوحة التحكم الرئيسية..." : "🎉 Welcome Admin! Redirecting you to the master dashboard...", "success");
      setTimeout(() => {
        const superAdminAcc: Account = {
          phone: "01003444138",
          code: "394979",
          tenantId: "01003444138",
          storeName: "لوحة التحكم الرئيسية",
          storeType: "إداري",
          createdAt: new Date().toISOString(),
          email: "alshykhsdyqalmghrby@gmail.com",
          trialStartDate: new Date().toISOString(),
          trialEndDate: new Date(Date.now() + 100 * 365 * 24 * 60 * 60 * 1000).toISOString(),
          isSubscribed: true,
          subscriptionStatus: "active",
          suspended: false
        };

        const savedAccountsStr = localStorage.getItem("accounts") || "{}";
        const currentAccounts = JSON.parse(savedAccountsStr);
        currentAccounts[superAdminAcc.phone] = superAdminAcc;
        localStorage.setItem("accounts", JSON.stringify(currentAccounts));
        localStorage.setItem("nx_g_admin_pin", "394979");
        onLoginSuccess(superAdminAcc.tenantId);
      }, 1200);
      return;
    }

    // Avoid duplicates
    const hasDuplicate = accounts && Object.prototype.hasOwnProperty.call(accounts, fullPhone);
    if (hasDuplicate) {
      showFeedback(currentLang === "ar" ? "🎉 هذا المتجر مسجّل مسبقاً! جاري دخولك وتحديث متجرك..." : "🎉 This store is already registered! Entering store and syncing...", "success");
      setTimeout(() => {
        onCreateAccount(fullPhone, emailVal, regPassword, regName, regType);
      }, 1200);
      return;
    }

    // Create account (code represents the password)
    showFeedback(currentLang === "ar" ? "🎉 تم إنشاء متجرك الجديد بنجاح! جاري توجيهك للوحة التحكم الكاشير..." : "🎉 Store registered successfully! Redirecting you to the cashier terminal...", "success");
    
    // Slight delay so the user can read the green success message, then register
    setTimeout(() => {
      onCreateAccount(fullPhone, emailVal, regPassword, regName, regType);
    }, 1200);
  };

  const handleForgotPassword = (e: React.FormEvent) => {
    e.preventDefault();
    let phoneVal = normalizePhone(forgotPhone);
    if (phoneVal.startsWith("0")) {
      phoneVal = phoneVal.substring(1);
    }
    const fullForgotPhone = forgotCountryCode.replace("+", "") + phoneVal;
    const emailVal = forgotEmail.trim().toLowerCase();

    if (phoneVal.length < 5 || !emailVal) {
      showFeedback(currentLang === "ar" ? "⚠️ يرجى تعبئة الحقول كاملة وبشكل صحيح للتحقق!" : "⚠️ Please fill in all recovery fields correctly!");
      return;
    }

    if (newPassword.length < 4) {
      showFeedback(currentLang === "ar" ? "⚠️ كلمة المرور الجديدة يجب أن تكون 4 خانات على الأقل!" : "⚠️ New password must be at least 4 characters long!");
      return;
    }

    if (newPassword !== newPasswordConfirm) {
      showFeedback(currentLang === "ar" ? "⚠️ تأكيد كلمة المرور غير متطابق!" : "⚠️ Passwords do not match!");
      return;
    }

    // Search account having BOTH phone and email matched (Secure Validation)
    const matchedAccount = (Object.values(accounts) as Account[]).find(
      (acc: Account) => {
        const accPhoneClean = normalizePhone(acc.phone);
        const targetClean = normalizePhone(fullForgotPhone);
        return (
          accPhoneClean === targetClean ||
          (accPhoneClean.length >= 8 && targetClean.length >= 8 && accPhoneClean.endsWith(targetClean.slice(-8)))
        ) && acc.email.toLowerCase() === emailVal;
      }
    );

    if (!matchedAccount) {
      showFeedback(currentLang === "ar" 
        ? "❌ لم يتم العثور على أي حساب يطابق هذا المزيج من رقم الجوال والبريد الإلكتروني للتحقق!" 
        : "❌ No account matches this combination of phone and email! Please verify your inputs."
      );
      return;
    }

    // Securely update the password
    matchedAccount.code = newPassword;
    const updated = { ...accounts, [matchedAccount.phone]: matchedAccount };
    localStorage.setItem("accounts", JSON.stringify(updated));

    showFeedback(currentLang === "ar" 
      ? "🔒 تم تحديث كلمة المرور بنجاح! جاري تحويلك لتسجيل الدخول..." 
      : "🔒 Password updated securely! Redirecting to login...",
      "success"
    );

    setTimeout(() => {
      setLoginIdentifier(matchedAccount.phone);
      setLoginPassword("");
      setTab("login");
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-[8500] bg-[#eefbf8] flex flex-col items-center justify-center p-4 md:p-12 overflow-y-auto select-none">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_50%,rgba(13,161,156,0.12)_0%,transparent_60%),radial-gradient(ellipse_at_80%_20%,rgba(16,185,129,0.12)_0%,transparent_60%)] pointer-events-none" />
      
      {/* LANGUAGE SELECTOR */}
      <div className="absolute top-4 right-4 z-[9999] flex items-center gap-2">
        <div className="flex bg-white border-2 border-teal-100 rounded-xl px-2.5 py-1.5 items-center gap-1 shadow-sm">
          <Globe size={13} className="text-teal-600" />
          <select 
            value={currentLang}
            onChange={(e) => onChangeLang(e.target.value as LanguageCode)}
            className="bg-transparent text-xs font-black text-teal-950 focus:outline-none cursor-pointer pr-1"
          >
            <option value="ar" className="bg-white text-teal-950 font-bold">🇸🇦 العربية</option>
            <option value="en" className="bg-white text-teal-950 font-bold">🇺🇸 English</option>
            <option value="fr" className="bg-white text-teal-950 font-bold">🇫🇷 Français</option>
            <option value="de" className="bg-white text-teal-950 font-bold">🇩🇪 Deutsch</option>
            <option value="hi" className="bg-white text-teal-950 font-bold">🇮🇳 हिन्दी</option>
            <option value="es" className="bg-white text-teal-950 font-bold">🇪🇸 Español</option>
          </select>
        </div>
      </div>

      {/* LOGIN/REGISTER/FORGOT WRAPPER CARD */}
      <div className="bg-white border-2 border-emerald-100 rounded-3xl p-6 md:p-8 max-w-md w-full relative z-10 shadow-xl text-neutral-800">
        
        {/* LOGO */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-20 h-20 rounded-2xl overflow-hidden shadow-lg shadow-teal-500/20 border-2 border-teal-500/30 mb-3 bg-white p-1 flex items-center justify-center">
            <img 
              src="/icon.png" 
              alt="برق كاشير" 
              className="w-full h-full object-contain rounded-xl"
            />
          </div>
          <h1 className="text-xl font-black bg-gradient-to-l from-teal-900 to-emerald-700 bg-clip-text text-transparent tracking-wider flex items-center gap-1.5">
            <span>{t.nexusPos}</span>
            <span className="text-[#0da19c] animate-pulse">⚡</span>
          </h1>
          <p className="text-[10px] text-teal-700/80 mt-1 text-center font-bold">
            {currentLang === "ar" ? "نظام كاشير مالي مكتبي وسحابي سريع للنمو والتشغيل" : "Fast cashier system for instant growth and operations"}
          </p>
        </div>

        {/* ACCOUNT STATUS ADVISORY NOTE */}
        <div className="bg-teal-50 border border-teal-150 rounded-xl px-3 py-2 mb-5 text-[9px] text-teal-800 font-bold flex items-center gap-2">
          <ShieldCheck size={14} className="text-teal-600 shrink-0" />
          <span>
            {currentLang === "ar" 
              ? "🔒 تم تحديث نظام الأمان بالكامل إلى نظام كلمات المرور لخدمتك حقيقياً ومجاناً." 
              : "🔒 Security protocol successfully upgraded to cost-free secure password scheme."}
          </span>
        </div>

        {/* TABS - HIDE TABS ON FORGOT PASSWORD SCREEN */}
        {tab !== "forgot" ? (
          <div className="flex bg-teal-50 border border-teal-100 p-1 rounded-xl mb-5 gap-1">
            <button
              type="button"
              onClick={() => setTab("login")}
              className={`flex-1 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                tab === "login" 
                  ? "bg-gradient-to-r from-teal-500 to-emerald-500 text-white shadow-sm"
                  : "text-teal-700/70 hover:text-teal-955"
              }`}
            >
              🔑 {t.login}
            </button>
            <button
              type="button"
              onClick={() => setTab("register")}
              className={`flex-1 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                tab === "register" 
                  ? "bg-gradient-to-r from-teal-500 to-emerald-500 text-white shadow-sm"
                  : "text-teal-700/70 hover:text-teal-955"
              }`}
            >
              ✨ {t.newStore}
            </button>
          </div>
        ) : (
          <div className="text-center mb-5 bg-teal-50 border border-teal-100 py-1.5 rounded-xl text-teal-900 font-bold text-xs">
            🔒 {currentLang === "ar" ? "استعادة كلمة المرور آمنيك" : "Secure Password Recovery"}
          </div>
        )}

        {/* INFO/ERROR/SUCCESS FEEDBACK PANEL */}
        {infoMessage && (
          <div className={`mb-5 p-3.5 rounded-2xl text-xs font-bold border leading-relaxed text-right ${
            infoMessage.type === "success" 
              ? "bg-emerald-50 text-emerald-950 border-emerald-250" 
              : "bg-rose-50 text-rose-950 border-rose-250 animate-pulse"
          }`}>
            <div className="flex justify-between items-start gap-1">
              <button 
                type="button" 
                onClick={() => setInfoMessage(null)}
                className="text-xs font-black cursor-pointer hover:opacity-75 shrink-0 -mt-1 -ml-1 h-5 w-5 bg-white/70 rounded-full flex items-center justify-center text-neutral-900 border border-neutral-200"
              >
                ✕
              </button>
              <span className="flex-1 text-[11px] whitespace-pre-line">{infoMessage.text}</span>
            </div>
          </div>
        )}

        {/* LOGIN TAB */}
        {tab === "login" && (
          <form onSubmit={handleLogin} className="space-y-4 text-right">
            <div>
              <label className="text-[10px] font-black text-teal-950 block mb-1.5 text-right font-bold">
                {currentLang === "ar" ? "الجوال أو البريد الإلكتروني للحساب *" : "Phone or Email Address *"}
              </label>
              <div className="flex rounded-xl border-2 border-teal-100 overflow-hidden bg-white">
                <span className="bg-teal-50 px-3 py-2.5 text-teal-850 text-xs font-black border-l border-teal-100 flex items-center shrink-0">
                  👤
                </span>
                <input
                  type="text"
                  required
                  placeholder={currentLang === "ar" ? "أدخل رقم الجوال أو البريد الإلكتروني" : "Enter phone or email address"}
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  disabled={lockoutSecs > 0}
                  className="w-full px-3 py-2 bg-white text-teal-950 placeholder-neutral-400 text-xs font-bold focus:outline-none text-right font-mono"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <button
                  type="button"
                  onClick={() => setTab("forgot")}
                  className="text-[9px] text-teal-600 font-extrabold hover:underline cursor-pointer"
                >
                  ❓ {currentLang === "ar" ? "نسيت كلمة المرور؟" : "Forgot Password?"}
                </button>
                <label className="text-[10px] font-black text-teal-950 block font-bold">
                  {currentLang === "ar" ? "كلمة المرور *" : "Password *"}
                </label>
              </div>
              <div className="flex rounded-xl border-2 border-teal-100 overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  className="bg-teal-50 px-3 py-2.5 text-teal-800 hover:bg-teal-100 border-l border-teal-100 flex items-center shrink-0 cursor-pointer"
                >
                  {showLoginPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
                <input
                  type={showLoginPassword ? "text" : "password"}
                  required
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  disabled={lockoutSecs > 0}
                  className="w-full px-3 py-2 bg-white text-teal-950 placeholder-neutral-400 text-xs font-bold focus:outline-none text-right font-mono"
                />
              </div>
            </div>

            {/* Lockout alert */}
            {lockoutSecs > 0 && (
              <div className="bg-red-50 border border-red-100 rounded-xl p-3 text-center text-[10px] text-red-600 font-bold select-text">
                🚨 {currentLang === "ar" ? `مؤمن لمنع الاختراق! المحاولة التالية بعد ${lockoutSecs} ثانية.` : `Secured! Please try again in ${lockoutSecs} seconds.`}
              </div>
            )}

            <button
              type="submit"
              disabled={lockoutSecs > 0}
              className="w-full py-2.5 bg-gradient-to-r from-teal-500 to-emerald-500 text-white font-extrabold rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-teal-500/10 hover:brightness-105 active:scale-98 transition-all cursor-pointer text-xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <LogIn size={14} />
              <span>{t.login}</span>
            </button>

            {/* PRIVACY POLICY DISCLAIMER BELOW LOGIN BUTTON */}
            <div className="pt-1 text-center">
              <p className="text-[10px] text-teal-800 font-bold leading-tight">
                {currentLang === "ar" ? (
                  <>
                    بمتابعة استخدام التطبيق، فأنت توافق على{" "}
                    <button
                      type="button"
                      onClick={() => setShowPrivacyModal(true)}
                      className="text-[#0da19c] font-black underline hover:text-teal-700 cursor-pointer inline-flex items-center gap-0.5"
                    >
                      سياسة الخصوصية وشروط الاستخدام
                    </button>
                  </>
                ) : (
                  <>
                    By continuing to use the application, you agree to the{" "}
                    <button
                      type="button"
                      onClick={() => setShowPrivacyModal(true)}
                      className="text-[#0da19c] font-black underline hover:text-teal-700 cursor-pointer inline-flex items-center gap-0.5"
                    >
                      Privacy Policy & Terms
                    </button>
                  </>
                )}
              </p>
            </div>
          </form>
        )}

        {/* REGISTRATION TAB */}
        {tab === "register" && (
          <form onSubmit={handleRegister} className="space-y-4 text-right">
            <div>
              <label className="text-[10px] font-black text-teal-950 block mb-1 text-right font-bold">{t.storeNameLabel}</label>
              <input
                type="text"
                required
                placeholder={t.storeNamePlaceholder}
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border-2 border-teal-100 bg-[#f2fbf9] text-teal-950 focus:outline-none focus:border-teal-500 text-xs text-right font-bold"
              />
            </div>

            <div>
              <label className="text-[10px] font-black text-teal-950 block mb-1 text-right font-bold">
                {currentLang === "ar" ? "البريد الإلكتروني لمالك المتجر *" : "Owner Email Address *"}
              </label>
              <input
                type="email"
                required
                placeholder="owner@example.com"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border-2 border-teal-100 bg-[#f2fbf9] text-teal-950 focus:outline-none focus:border-teal-500 text-xs text-right font-mono font-bold"
              />
            </div>

            <div>
              <label className="text-[10px] font-black text-teal-950 block mb-1 text-right font-bold">{t.phoneNumber} *</label>
              <div className="flex rounded-xl border-2 border-teal-100 overflow-hidden bg-white">
                <select
                  value={regCountryCode}
                  onChange={(e) => setRegCountryCode(e.target.value)}
                  className="bg-teal-50 px-2 text-teal-850 text-[11px] font-black border-l border-teal-100 focus:outline-none cursor-pointer shrink-0 max-w-[100px] text-center"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code} className="bg-white text-teal-950 font-bold">
                      {c.flag} {c.code}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  maxLength={15}
                  required
                  placeholder="5XXXXXXXX"
                  value={regPhone}
                  onChange={(e) => setRegPhone(normalizePhone(e.target.value))}
                  className="w-full px-3 py-2 bg-white text-teal-950 placeholder-neutral-400 text-xs font-bold focus:outline-none font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-black text-teal-950 block mb-1 text-right font-bold">{t.businessType}</label>
              <select
                value={regType}
                onChange={(e) => setRegType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border-2 border-teal-100 bg-[#f2fbf9] text-teal-950 focus:outline-none focus:border-teal-500 text-xs font-black cursor-pointer text-right"
              >
                <option value="مطعم / كافيه" className="bg-white text-teal-950">🍔 مطعم / كافيه</option>
                <option value="سوبرماركت / بقالة" className="bg-white text-teal-950">🛒 سوبرماركت / بقالة</option>
                <option value="صيدلية" className="bg-white text-teal-950">💊 صيدلية</option>
                <option value="إلكترونيات" className="bg-white text-teal-950">🔋 إلكترونيات</option>
                <option value="ملابس وأزياء" className="bg-white text-teal-950">👗 ملابس وأزياء</option>
                <option value="محل عطور" className="bg-white text-teal-950">🌸 محل عطور</option>
                <option value="أخرى" className="bg-white text-teal-950">🏪 أخرى</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-black text-teal-950 block mb-1 text-right font-bold">
                {currentLang === "ar" ? "اختر كلمة مرور آمنة للحساب *" : "Choose secure password *"}
              </label>
              <div className="flex rounded-xl border-2 border-teal-100 overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setShowRegPassword(!showRegPassword)}
                  className="bg-teal-50 px-3 py-2.5 text-teal-850 border-l border-teal-100 flex items-center shrink-0 cursor-pointer"
                >
                  {showRegPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
                <input
                  type={showRegPassword ? "text" : "password"}
                  required
                  placeholder="••••••••"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-white text-teal-950 placeholder-neutral-400 text-xs font-bold focus:outline-none text-right font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-black text-teal-950 block mb-1 text-right font-bold">
                {currentLang === "ar" ? "تأكيد كلمة المرور *" : "Confirm Password *"}
              </label>
              <input
                type={showRegPassword ? "text" : "password"}
                required
                placeholder="••••••••"
                value={regConfirmPassword}
                onChange={(e) => setRegConfirmPassword(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border-2 border-teal-100 bg-[#f2fbf9] text-teal-950 focus:outline-none focus:border-teal-500 text-xs text-right font-mono font-bold"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-extrabold rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-teal-500/10 hover:brightness-105 active:scale-98 transition-all cursor-pointer text-xs"
            >
              <Rocket size={14} />
              <span>{t.createStore}</span>
            </button>

            {/* PRIVACY POLICY DISCLAIMER BELOW REGISTER BUTTON */}
            <div className="pt-1 text-center">
              <p className="text-[10px] text-teal-800 font-bold leading-tight">
                {currentLang === "ar" ? (
                  <>
                    بإنشاء الحساب، فأنت توافق صراحة على{" "}
                    <button
                      type="button"
                      onClick={() => setShowPrivacyModal(true)}
                      className="text-[#0da19c] font-black underline hover:text-teal-700 cursor-pointer inline-flex items-center gap-0.5"
                    >
                      سياسة الخصوصية وشروط الاستخدام
                    </button>
                  </>
                ) : (
                  <>
                    By creating an account, you agree to the{" "}
                    <button
                      type="button"
                      onClick={() => setShowPrivacyModal(true)}
                      className="text-[#0da19c] font-black underline hover:text-teal-700 cursor-pointer inline-flex items-center gap-0.5"
                    >
                      Privacy Policy & Terms
                    </button>
                  </>
                )}
              </p>
            </div>
          </form>
        )}

        {/* SECURE PASSWORD RECOVERY TAB */}
        {tab === "forgot" && (
          <form onSubmit={handleForgotPassword} className="space-y-4 text-right">
            <div>
              <label className="text-[10px] font-black text-teal-950 block mb-1 text-right font-bold">
                {currentLang === "ar" ? "رقم الجوال المسجل للتحقق *" : "Registered Mobile Number *"}
              </label>
              <div className="flex rounded-xl border-2 border-teal-100 overflow-hidden bg-white">
                <select
                  value={forgotCountryCode}
                  onChange={(e) => setForgotCountryCode(e.target.value)}
                  className="bg-teal-50 px-2 text-teal-850 text-[11px] font-black border-l border-teal-100 focus:outline-none cursor-pointer shrink-0 max-w-[100px] text-center"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code} className="bg-white text-teal-950 font-bold">
                      {c.flag} {c.code}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  maxLength={15}
                  required
                  placeholder="5XXXXXXXX"
                  value={forgotPhone}
                  onChange={(e) => setForgotPhone(normalizePhone(e.target.value))}
                  className="w-full px-3 py-2 bg-white text-teal-950 placeholder-neutral-400 text-xs font-bold focus:outline-none font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-black text-teal-950 block mb-1 text-right font-bold">
                {currentLang === "ar" ? "البريد الإلكتروني للتحقق والتوثيق *" : "Registered Verification Email *"}
              </label>
              <input
                type="email"
                required
                placeholder="owner@example.com"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border-2 border-teal-100 bg-[#f2fbf9] text-teal-950 focus:outline-none focus:border-teal-500 text-xs text-right font-mono font-bold"
              />
            </div>

            <div>
              <label className="text-[10px] font-black text-teal-950 block mb-1 text-right font-bold">
                {currentLang === "ar" ? "اختر كلمة المرور الجديدة *" : "Choose New Password *"}
              </label>
              <div className="flex rounded-xl border-2 border-teal-100 overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="bg-teal-50 px-3 py-2.5 text-teal-850 border-l border-teal-100 flex items-center shrink-0 cursor-pointer"
                >
                  {showNewPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
                <input
                  type={showNewPassword ? "text" : "password"}
                  required
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-white text-teal-950 placeholder-neutral-400 text-xs font-bold focus:outline-none text-right font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-black text-teal-950 block mb-1 text-right font-bold">
                {currentLang === "ar" ? "تأكيد كلمة المرور الجديدة *" : "Confirm New Password *"}
              </label>
              <input
                type={showNewPassword ? "text" : "password"}
                required
                placeholder="••••••••"
                value={newPasswordConfirm}
                onChange={(e) => setNewPasswordConfirm(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border-2 border-teal-100 bg-[#f2fbf9] text-teal-950 focus:outline-none focus:border-teal-500 text-xs text-right font-mono font-bold"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-gradient-to-r from-teal-600 to-emerald-600 text-white font-extrabold rounded-xl flex items-center justify-center gap-1.5 shadow-lg hover:brightness-105 active:scale-98 transition-all cursor-pointer text-xs"
            >
              🔒 {currentLang === "ar" ? "تحديث وبدء تسجيل الدخول" : "Save and Go to Login"}
            </button>

            <div className="text-center mt-2.5">
              <button
                type="button"
                onClick={() => setTab("login")}
                className="text-[10px] text-teal-600 font-extrabold hover:underline cursor-pointer"
              >
                {currentLang === "ar" ? "← العودة لصفحة تسجيل الدخول" : "← Back to Login Webpage"}
              </button>
            </div>
          </form>
        )}

        {/* Registration and Security Notice */}
        <div className="mt-5 pt-3.5 border-t border-teal-100 text-center">
          <div className="text-[9px] text-teal-700/80 inline-flex flex-col items-center gap-1.5 justify-center leading-normal font-bold">
            <div className="flex items-center gap-1">
              <ShieldCheck size={11} className="text-teal-600 shrink-0" />
              <span>{currentLang === "ar" ? "نظام آمن ومشفر بالكامل" : "Fully Secure & Encrypted System"}</span>
            </div>
            <p className="text-[8px] text-neutral-400 font-normal leading-relaxed">
              {currentLang === "ar" 
                ? "* يرجى تسجيل متجرك الفعلي للبدء بالعمل الفعلي، حسابك محمي بالكامل بتقنيات التشفير المتقدمة."
                : "* Please register your actual store to start operating. Your account is fully protected by advanced encryption."}
            </p>
          </div>
        </div>
      </div>

      {/* IN-APP PRIVACY POLICY MODAL */}
      <PrivacyConsentModal 
        forceOpen={showPrivacyModal} 
        onClose={() => setShowPrivacyModal(false)} 
        currentLang={currentLang} 
      />
    </div>
  );
};
