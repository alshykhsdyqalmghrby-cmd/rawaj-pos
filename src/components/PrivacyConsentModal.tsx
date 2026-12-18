import React, { useState, useEffect } from "react";
import { ShieldCheck, ExternalLink, FileText, X, CheckCircle2, Lock, Smartphone, Database, Mail } from "lucide-react";

interface PrivacyConsentModalProps {
  currentLang?: string;
  forceOpen?: boolean;
  onClose?: () => void;
}

export const PRIVACY_POLICY_URL = "https://storied-parfait-79a0c2.netlify.app";

export const PrivacyConsentModal: React.FC<PrivacyConsentModalProps> = ({ 
  currentLang = "ar", 
  forceOpen = false,
  onClose
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showFullText, setShowFullText] = useState(false);

  useEffect(() => {
    if (forceOpen) {
      setIsOpen(true);
      return;
    }
    try {
      const accepted = localStorage.getItem("barq_privacy_accepted");
      if (!accepted) {
        setIsOpen(true);
      }
    } catch {
      setIsOpen(true);
    }
  }, [forceOpen]);

  const handleAccept = () => {
    try {
      localStorage.setItem("barq_privacy_accepted", "true");
      window.dispatchEvent(new Event("nx-privacy-accepted"));
    } catch (e) {
      console.error("Failed to save privacy consent", e);
    }
    setIsOpen(false);
    if (onClose) onClose();
  };

  const handleDismiss = () => {
    setIsOpen(false);
    if (onClose) onClose();
  };

  if (!isOpen) return null;

  const isAr = currentLang === "ar";

  return (
    <div className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 md:p-6 font-sans overflow-y-auto" dir={isAr ? "rtl" : "ltr"}>
      <div className="bg-white rounded-3xl max-w-2xl w-full p-5 md:p-8 space-y-5 shadow-2xl border border-emerald-100 text-neutral-800 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col my-auto relative">
        
        {/* CLOSE BUTTON (if manually opened) */}
        {forceOpen && (
          <button 
            onClick={handleDismiss}
            className="absolute top-4 left-4 w-9 h-9 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-600 transition-colors cursor-pointer"
            title={isAr ? "إغلاق" : "Close"}
          >
            <X size={18} />
          </button>
        )}

        {/* HEADER */}
        <div className="flex flex-col items-center text-center space-y-2 shrink-0 pt-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-teal-500 to-emerald-500 text-white flex items-center justify-center shadow-lg shadow-teal-500/20">
            <ShieldCheck size={32} />
          </div>
          <h2 className="text-xl font-black text-neutral-900">
            {isAr ? "سياسة الخصوصية وشروط الاستخدام" : "Privacy Policy & Terms of Use"}
          </h2>
          <p className="text-xs font-bold text-teal-700 bg-teal-50 px-3 py-1 rounded-full border border-teal-100">
            {isAr ? "تطبيق: رواج | المطور: SEDIK MAHMOUD" : "App: Rawaj | Developer: SEDIK MAHMOUD"}
          </p>
        </div>

        {/* NOTICE BOX */}
        {!showFullText && (
          <div className="bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200 rounded-2xl p-4 text-xs font-medium leading-relaxed text-neutral-700 space-y-2 shrink-0">
            <p className="font-bold text-teal-950 text-center">
              {isAr 
                ? "مرحباً بك في تطبيق رواج. يرجى القراءة والموافقة على سياسة الخصوصية وشروط الاستخدام للمتابعة."
                : "Welcome to Rawaj. Please read and accept the Privacy Policy and Terms of Use to continue."}
            </p>
            <p className="text-neutral-600 text-center text-[11px]">
              {isAr
                ? "نحن نلتزم بحماية بياناتك الشخصية والتجارية وسجلات مبيعاتك وعدم مشاركتها مع أي طرف ثالث."
                : "We are committed to protecting your personal, business, and sales data and never sharing it with third parties."}
            </p>
          </div>
        )}

        {/* CONTENT DISPLAY */}
        <div className="flex-1 overflow-y-auto min-h-[180px] max-h-[360px] bg-neutral-50 rounded-2xl p-4 border border-neutral-200/80 text-xs text-neutral-700 leading-relaxed space-y-4">
          
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-teal-800 font-black text-sm border-b border-neutral-200 pb-2">
              <Lock size={16} className="text-[#2f8a7d]" />
              <span>{isAr ? "1. حماية وتأمين البيانات" : "1. Data Protection & Security"}</span>
            </div>
            <p>
              {isAr 
                ? "يلتزم تطبيق 'رواج' (المطور: SEDIK MAHMOUD) بالحفاظ على سرية وخصوصية كافة معلومات المستخدم والبيانات التجارية المحفوظة للنظام. نستخدم تقنيات التشفير الحديثة لضمان أمان سجلات الفواتير والمنتجات والحسابات."
                : "Rawaj app (Developer: SEDIK MAHMOUD) is committed to preserving the privacy of all user and business data. Modern encryption methods are applied to safeguard invoices, products, and account records."}
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-teal-800 font-black text-sm border-b border-neutral-200 pb-2">
              <Database size={16} className="text-[#2f8a7d]" />
              <span>{isAr ? "2. البيانات المجمعة والمستخدمة" : "2. Data Collected & Used"}</span>
            </div>
            <ul className="list-disc list-inside space-y-1.5 text-neutral-600">
              <li>{isAr ? "بيانات الحساب: البريد الإلكتروني ورقم الهاتف والاسم لإنشاء وتوثيق الدخول." : "Account Info: Email, phone number, and name for authentication."}</li>
              <li>{isAr ? "سجلات المبيعات والمخزون: الفواتير، أسعار المنتجات، وتقارير الأرباح وتصنيفات المبيعات." : "Sales & Inventory: Receipts, product prices, profit reports, and categories."}</li>
              <li>{isAr ? "بيانات الطباعة والجهاز: المعلومات الفنية اللازمة لربط طابعات البلوتوث والفواتير." : "Device & Printing: Technical info for connecting Bluetooth receipt printers."}</li>
            </ul>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-teal-800 font-black text-sm border-b border-neutral-200 pb-2">
              <Smartphone size={16} className="text-[#2f8a7d]" />
              <span>{isAr ? "3. أذونات الجهاز المطلوب استخدامها" : "3. Required Device Permissions"}</span>
            </div>
            <p>
              {isAr 
                ? "يطلب التطبيق أذونات الكاميرا لمسح باركود المنتجات، وأذونات البلوتوث للاتصال بالطابعات، وأذونات التخزين المحلي لتصدير الفواتير والتقارير بصيغة PDF فقط."
                : "The app requests camera permission solely to scan product barcodes, Bluetooth permission for printers, and local storage access for exporting PDF receipts."}
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-teal-800 font-black text-sm border-b border-neutral-200 pb-2">
              <Mail size={16} className="text-[#2f8a7d]" />
              <span>{isAr ? "4. حقوق المستخدم والتواصل" : "4. User Rights & Contact"}</span>
            </div>
            <p>
              {isAr 
                ? "يحق للمستخدم طلب تعديل أو مسح حسابه وكافة بياناته في أي وقت بالاتصال بنا عبر البريد الإلكتروني للمطور (SEDIK MAHMOUD): alshykhsdyqalmghrbly@gmail.com"
                : "Users have the right to modify or request full deletion of their account and data at any time by contacting developer (SEDIK MAHMOUD) at: alshykhsdyqalmghrbly@gmail.com"}
            </p>
          </div>

        </div>

        {/* EXTERNAL LINK & TOGGLE */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 pt-1">
          <a
            href={PRIVACY_POLICY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[#2f8a7d] font-black hover:underline"
          >
            <FileText size={14} />
            <span>{isAr ? "رابط سياسة الخصوصية بالموقع الخارجي" : "External Privacy Policy Web Link"}</span>
            <ExternalLink size={12} />
          </a>

          <span className="text-[10px] text-neutral-400 font-bold">
            {isAr ? "الإصدار 1.0.8 | رواج" : "v1.0.8 | Rawaj"}
          </span>
        </div>

        {/* ACTION BUTTONS */}
        <div className="shrink-0 pt-2 flex items-center gap-3">
          <button
            type="button"
            onClick={handleAccept}
            className="flex-1 py-3.5 bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 text-white font-black text-sm rounded-2xl shadow-lg shadow-teal-500/25 active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <CheckCircle2 size={18} />
            <span>{isAr ? "موافق ومتابعة" : "Agree and Continue"}</span>
          </button>
        </div>

      </div>
    </div>
  );
};
