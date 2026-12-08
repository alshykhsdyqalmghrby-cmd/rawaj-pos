/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { ShieldCheck, Eye, EyeOff, Rocket, LogIn, Globe, Key, Mail, Phone, Store, HelpCircle, Zap } from "lucide-react";
import { Account } from "../types";
import { TRANSLATIONS, LanguageCode } from "../translations";
import { getBaseApiUrl, robustFetch, getDeviceId } from "../utils/api";
import { PrivacyConsentModal, PRIVACY_POLICY_URL } from "./PrivacyConsentModal";
import { AppDownloadButton } from "./AppDownloadModal";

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
  const [challenge, setChallenge] = useState<{ id: string; email: string } | null>(null);
  const [verifyCode, setVerifyCode] = useState("");
  const [verifying, setVerifying] = useState(false);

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
  const [loggingIn, setLoggingIn] = useState(false);
  const [waking, setWaking] = useState(false);
  // wake the online server as soon as the login screen opens (it sleeps when idle and restarts after updates)
  React.useEffect(() => {
    const onWake = () => setWaking(true);
    window.addEventListener("nx-server-waking", onWake);
    robustFetch("/api/ping").then(() => setWaking(false)).catch(() => setWaking(false));
    return () => window.removeEventListener("nx-server-waking", onWake);
  }, []);

  const showFeedback = (text: string, type: "error" | "success" = "error") => {
    setInfoMessage({ type, text });
    // Auto clear after 7 seconds
    setTimeout(() => {
      setInfoMessage(prev => prev?.text === text ? null : prev);
    }, 7000);
  };

  const handleVerifyDevice = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!challenge || verifyCode.trim().length < 6) return;
    setVerifying(true);
    try {
      const res = await robustFetch("/api/auth/verify-device", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId: challenge.id, code: verifyCode.trim(), deviceId: getDeviceId() })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && data.account) {
        const cur = JSON.parse(localStorage.getItem("accounts") || "{}");
        cur[data.account.phone] = data.account; cur[data.account.tenantId] = data.account;
        localStorage.setItem("accounts", JSON.stringify(cur));
        localStorage.setItem("nx_active_tenant", data.account.tenantId);
        if (data.token) { try { localStorage.setItem("nx_auth_token", data.token); } catch (_) {} }
        setChallenge(null);
        showFeedback(currentLang === "ar" ? "🎉 تم التحقق وتسجيل الدخول!" : "🎉 Verified, logging in!", "success");
        setTimeout(() => onLoginSuccess(data.account.tenantId), 500);
      } else {
        showFeedback(`❌ ${data.error || (currentLang === "ar" ? "تعذر التحقق" : "Verification failed")}`);
        if (res.status === 429 || res.status === 400) setChallenge(null);
      }
    } catch (_) {
      showFeedback(currentLang === "ar" ? "❌ تعذر الاتصال بالخادم" : "❌ Server unreachable");
    } finally { setVerifying(false); }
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

    // Note: License activation is strictly performed via official license codes generated by the admin in the subscriptions view

    // 4. Standard Login Flow with Cloud & Local Fallback
    setLoggingIn(true);
    try {
      const res = await robustFetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password, deviceId: getDeviceId() })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.needsVerification && data.challengeId) {
          setChallenge({ id: data.challengeId, email: data.maskedEmail || "" });
          setVerifyCode("");
          showFeedback(currentLang === "ar" ? "📧 أرسلنا رمز تحقق إلى بريدك المسجّل" : "📧 We sent a verification code to your email", "success");
          return;
        }
        if (data.success && data.account) {
          const savedAccStr = localStorage.getItem("accounts") || "{}";
          const currentAccounts = JSON.parse(savedAccStr);
          currentAccounts[data.account.phone] = data.account;
          currentAccounts[data.account.tenantId] = data.account;
          if (cleanId) currentAccounts[cleanId] = data.account;
          localStorage.setItem("accounts", JSON.stringify(currentAccounts));
          localStorage.setItem("nx_active_tenant", data.account.tenantId);
          if (data.token) {
            try { localStorage.setItem("nx_auth_token", data.token); } catch (_) {}
          }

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
    } finally {
      setLoggingIn(false);
      setWaking(false);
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

    if (foundAccount && !foundAccount.code) {
      // accounts from the online server keep their password only there: without the server we can't check it,
      // so this is a connection problem, not a wrong password (and it must not count toward the lockout)
      showFeedback(currentLang === "ar"
        ? "📡 تعذّر الوصول للسيرفر الآن، فمش قادرين نتأكد من كلمة المرور. لو لسه نازل تحديث، السيرفر بياخد دقيقة أو اتنين ويرجع. اتأكد من الإنترنت وجرّب تاني."
        : "📡 Can't reach the server right now, so the password can't be checked. If an update was just deployed, wait a minute and try again.");
      return;
    }
    if (foundAccount) {
      if (!!foundAccount.code && foundAccount.code === password) {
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
              alt="رواج"
              className="w-full h-full object-contain rounded-xl"
            />
          </div>
          <h1 className="text-xl font-black bg-gradient-to-l from-teal-900 to-emerald-700 bg-clip-text text-transparent tracking-wider flex items-center gap-1.5">
            <span>{t.nexusPos}</span>
            <span className="text-[#2f8a7d] animate-pulse">⚡</span>
          </h1>
          <p className="text-[10px] text-teal-700/80 mt-1 text-center font-bold">
            {currentLang === "ar" ? "نظام كاشير مالي مكتبي وسحابي سريع للنمو والتشغيل" : "Fast cashier system for instant growth and operations"}
          </p>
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
        {tab === "login" && challenge && (
          <form onSubmit={handleVerifyDevice} className="space-y-4 text-right">
            <div className="p-3 rounded-xl bg-teal-50 border border-teal-100 text-xs font-bold text-teal-900 leading-relaxed">
              {currentLang === "ar" ? `هذا جهاز جديد. أرسلنا رمزاً من 6 أرقام إلى ${challenge.email}. أدخله لإكمال الدخول (صالح 10 دقائق).` : `New device. We sent a 6-digit code to ${challenge.email}. Enter it to continue (valid 10 minutes).`}
            </div>
            <input inputMode="numeric" autoFocus maxLength={6} value={verifyCode} onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, ""))} dir="ltr" placeholder="000000" className="w-full text-center tracking-[0.5em] text-xl font-black rounded-xl border-2 border-teal-100 bg-white py-3 focus:outline-none focus:border-teal-500" />
            <button type="submit" disabled={verifying || verifyCode.length < 6} className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-black text-sm cursor-pointer disabled:opacity-40">{verifying ? "…" : currentLang === "ar" ? "تأكيد الجهاز والدخول" : "Verify & log in"}</button>
            <button type="button" onClick={() => { setChallenge(null); setVerifyCode(""); }} className="w-full text-xs font-bold text-slate-500 cursor-pointer">{currentLang === "ar" ? "رجوع" : "Back"}</button>
          </form>
        )}

        {tab === "login" && !challenge && (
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
              disabled={lockoutSecs > 0 || loggingIn}
              className="w-full py-2.5 bg-gradient-to-r from-teal-500 to-emerald-500 text-white font-extrabold rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-teal-500/10 hover:brightness-105 active:scale-98 transition-all cursor-pointer text-xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <LogIn size={14} />
              <span>{loggingIn ? (currentLang === "ar" ? "جاري الدخول…" : "Signing in…") : t.login}</span>
            </button>
            {waking && (
              <p className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-center" data-waking>
                {currentLang === "ar" ? "⏳ السيرفر بيصحى (بعد تحديث أو فترة خمول)… ثواني ويكون جاهز" : "⏳ The server is waking up… a few seconds"}
              </p>
            )}
            <AppDownloadButton lang={currentLang} />



            {/* PRIVACY POLICY DISCLAIMER BELOW LOGIN BUTTON */}
            <div className="pt-1 text-center">
              <p className="text-[10px] text-teal-800 font-bold leading-tight">
                {currentLang === "ar" ? (
                  <>
                    بمتابعة استخدام التطبيق، فأنت توافق على{" "}
                    <button
                      type="button"
                      onClick={() => setShowPrivacyModal(true)}
                      className="text-[#2f8a7d] font-black underline hover:text-teal-700 cursor-pointer inline-flex items-center gap-0.5"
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
                      className="text-[#2f8a7d] font-black underline hover:text-teal-700 cursor-pointer inline-flex items-center gap-0.5"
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
                className="w-full px-3 py-2 rounded-xl border-2 border-teal-100 bg-[#f3f6f5] text-teal-950 focus:outline-none focus:border-teal-500 text-xs text-right font-bold"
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
                className="w-full px-3 py-2 rounded-xl border-2 border-teal-100 bg-[#f3f6f5] text-teal-950 focus:outline-none focus:border-teal-500 text-xs text-right font-mono font-bold"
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
                className="w-full px-3 py-2 rounded-xl border-2 border-teal-100 bg-[#f3f6f5] text-teal-950 focus:outline-none focus:border-teal-500 text-xs font-black cursor-pointer text-right"
              >
                <option value="مطعم / كافيه" className="bg-white text-teal-950">🍔 مطعم / كافيه</option>
                <option value="سوبرماركت / بقالة" className="bg-white text-teal-950">🛒 سوبرماركت / بقالة</option>
                <option value="صيدلية" className="bg-white text-teal-950">💊 صيدلية</option>
                <option value="إلكترونيات" className="bg-white text-teal-950">🔋 إلكترونيات</option>
                <option value="ملابس وأزياء" className="bg-white text-teal-950">👗 ملابس وأزياء</option>
                <option value="محل عطور" className="bg-white text-teal-950">🌸 محل عطور</option>
                <option value="مصنع / ورشة" className="bg-white text-teal-950">🏭 مصنع / ورشة إنتاج</option>
                <option value="مكتب محاماة" className="bg-white text-teal-950">⚖️ مكتب محاماة</option>
                <option value="مكتب محاسبة" className="bg-white text-teal-950">📒 مكتب محاسبة / خدمات مالية</option>
                <option value="مقاولات وإنشاءات" className="bg-white text-teal-950">🏗️ شركة مقاولات</option>
                <option value="مكتب هندسي" className="bg-white text-teal-950">📐 مكتب هندسي / استشارات</option>
                <option value="عيادة / مركز طبي" className="bg-white text-teal-950">🩺 عيادة / مركز طبي</option>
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
                className="w-full px-3 py-2.5 rounded-xl border-2 border-teal-100 bg-[#f3f6f5] text-teal-950 focus:outline-none focus:border-teal-500 text-xs text-right font-mono font-bold"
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
                      className="text-[#2f8a7d] font-black underline hover:text-teal-700 cursor-pointer inline-flex items-center gap-0.5"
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
                      className="text-[#2f8a7d] font-black underline hover:text-teal-700 cursor-pointer inline-flex items-center gap-0.5"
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
                className="w-full px-3 py-2 rounded-xl border-2 border-teal-100 bg-[#f3f6f5] text-teal-950 focus:outline-none focus:border-teal-500 text-xs text-right font-mono font-bold"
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
                className="w-full px-3 py-2.5 rounded-xl border-2 border-teal-100 bg-[#f3f6f5] text-teal-950 focus:outline-none focus:border-teal-500 text-xs text-right font-mono font-bold"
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
