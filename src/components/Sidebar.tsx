/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { hubsFor, allHubsCombined } from "../utils/activities";
import { canAccess } from "../utils/permissions";
import { Lightbulb, ClipboardList, Building2, 
  ShoppingCart, 
  PauseCircle, 
  Boxes, 
  TrendingUp, 
  Users, 
  Truck, 
  CircleDollarSign, 
  Wallet, 
  Settings as SettingsIcon,
  LogOut,
  ChevronDown,
  Menu,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Landmark,
  CreditCard,
  Award,
  Coins,
  Zap,
  ShieldCheck,
  Scale,
  Factory,
  Gavel,
  BookOpen,
  Database,
  Tag, LayoutDashboard, FileText, UserRound, Receipt, HardHat, Stethoscope, FileSignature, Crown } from "lucide-react";
import { STORE_THEMES } from "../data";
import { TRANSLATIONS, LanguageCode } from "../translations";

interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
  storeName: string;
  storeType: string;
  cashierName: string;
  activeStickers: string[];
  customLabels: Record<string, { icon: string; name: string }>;
  onLogout: () => void;
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  phone?: string;
  currentLang: LanguageCode;
  onCloseMobile?: () => void;
  onOpenPrivacyModal?: () => void;
  onOpenBackupModal?: () => void;
  hasWeightedProducts?: boolean;
  storeLogo?: string;
  isManager?: boolean;
  onOpenAdmin?: () => void;
  allowedPages?: string[] | null;
  userLabel?: string;
  onOpenAccess?: () => void;
  isSubscribed?: boolean;
  isLifetime?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onNavigate,
  storeName,
  storeType,
  cashierName,
  activeStickers,
  customLabels,
  onLogout,
  collapsed,
  setCollapsed,
  phone,
  currentLang,
  onCloseMobile,
  onOpenPrivacyModal,
  onOpenBackupModal,
  hasWeightedProducts,
  storeLogo,
  isManager,
  onOpenAdmin,
  allowedPages = null,
  userLabel,
  onOpenAccess,
  isSubscribed,
  isLifetime
}) => {
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.ar;
  
  const theme = STORE_THEMES[storeType] || STORE_THEMES["أخرى"];
  const themeColor = theme ? theme.color : "#00d4ff";

  // Calculated default labels dynamically from language
  const defaultLabels: Record<string, { icon: any; name: string }> = {
    dashboard: { icon: LayoutDashboard, name: currentLang === "en" ? "Dashboard" : "لوحة التحكم" },
    pos: { icon: ShoppingCart, name: t.pos },
    invoices: { icon: FileText, name: currentLang === "en" ? "Invoices" : "الفواتير" },
    customers: { icon: UserRound, name: currentLang === "en" ? "Customers" : "العملاء" },
    expenses: { icon: Receipt, name: currentLang === "en" ? "Expenses & Income" : "المصروفات والإيرادات" },
    suspended: { icon: PauseCircle, name: t.suspended },
    legal: { icon: Gavel, name: "" },
    factory: { icon: Factory, name: "" },
    accounting: { icon: BookOpen, name: "" },
    projects: { icon: HardHat, name: "" },
    clinic: { icon: Stethoscope, name: "" },
    quotes: { icon: FileSignature, name: "" },
    scale: { icon: Scale, name: currentLang === "en" ? "Scale & Weighted Items" : "قسم الميزان والموزونات" },
    active_shift: { icon: Coins, name: currentLang === "en" ? "Active Shift & AI" : "إدارة الوردية النشطة والذكاء" },
    inventory: { icon: Boxes, name: t.inventory },
    offers_marketing: { icon: Tag, name: currentLang === "en" ? "Offers & Customers" : "بند العروض والعملاء" },
    reports: { icon: TrendingUp, name: t.reports },
    branches: { icon: Building2, name: currentLang === "en" ? "Branches & Sync" : "الفروع والمزامنة" },
    documents: { icon: ClipboardList, name: currentLang === "en" ? "Documents & Stocktake" : "المستندات والجرد" },
    insights: { icon: Lightbulb, name: currentLang === "en" ? "Business Insights" : "مركز الذكاء التجاري" },
    employees: { icon: Users, name: t.employees },
    suppliers: { icon: Truck, name: t.suppliers },
    debts: { icon: CircleDollarSign, name: t.debts },
    cashbox: { icon: Wallet, name: t.cashbox },
    unified_payments: { icon: Landmark, name: currentLang === "en" ? "Smart Payments & Expenses" : "مركز المدفوعات والمصروفات الذكي" },
    pricing_plans: { icon: Award, name: currentLang === "en" ? "Subscription Plans" : "خطط وباقات الاشتراك" },
    settings: { icon: SettingsIcon, name: t.settings },
    support: { icon: Sparkles, name: currentLang === "en" ? "AI Help Center" : "مركز الدعم الذكي" }
  };

  const getLabelInfo = (key: string) => {
    const custom = customLabels[key];
    const def = defaultLabels[key];
    return {
      iconText: custom?.icon || "",
      name: custom?.name || def.name,
      IconComponent: def.icon
    };
  };

  const renderNavItem = (key: string) => {
    const { iconText, name, IconComponent } = getLabelInfo(key);
    const isActive = activePage === key;
    if (allowedPages !== null && !allowedPages.includes(key)) return null;

    return (
      <button
        key={key}
        onClick={() => onNavigate(key)}
        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all duration-200 group text-right cursor-pointer ${
          isActive 
            ? "font-extrabold active-sidebar-item" 
            : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
        }`}
        style={isActive ? {
          background: "#f0fdfa",
          color: "#0f766e",
          borderRight: "3px solid #0d9488"
        } : {}}
      >
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all ${
          isActive ? "bg-teal-600 text-slate-800" : "bg-slate-100 text-slate-500 group-hover:bg-slate-200"
        }`}>
          {iconText ? (
            <span className="text-base leading-none">{iconText}</span>
          ) : (
            <IconComponent size={18} className="transition-transform group-hover:scale-110" />
          )}
        </div>
        {!collapsed && (
          <span className="text-xs font-bold truncate">{name}</span>
        )}
      </button>
    );
  };

  return (
    <aside 
      className={`relative flex flex-col transition-all duration-300 light-sidebar ${
        collapsed ? "w-16" : "w-64"
      }`}
      style={{
        background: "#ffffff",
        borderLeft: "1px solid #e2e8f0",
        borderRight: "1px solid #e2e8f0"
      }}
    >
      {/* Visual Ambient Glow */}
      <div 
        className="absolute top-0 right-0 w-[1px] h-full opacity-40 transition-all duration-300"
        style={{
          background: `linear-gradient(180deg, transparent, ${themeColor}, transparent)`
        }}
      />

      {/* Brand Header */}
      <div className="p-3 border-b border-slate-200 flex items-center justify-between gap-2 overflow-hidden">
        <button 
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center gap-2.5 text-right hover:opacity-90 transition-opacity cursor-pointer flex-grow min-w-0"
          title={collapsed ? (currentLang === "ar" ? "توسيع القائمة الجانبية (Ctrl+B)" : "Expand Sidebar (Ctrl+B)") : (currentLang === "ar" ? "طي القائمة الجانبية (Ctrl+B)" : "Collapse Sidebar (Ctrl+B)")}
        >
          <div 
            className="w-9 h-9 rounded-xl overflow-hidden shrink-0 shadow-lg border border-slate-200 bg-white p-0.5 flex items-center justify-center"
          >
            <img src="/icon.png" alt="رواج" className="w-full h-full object-contain rounded-lg" />
          </div>
          {!collapsed && (
            <div className="leading-tight truncate text-right">
              <span className="block text-sm font-black tracking-wide text-slate-800">
                رواج
              </span>
              <span className="block text-[8px] text-slate-500 font-bold tracking-widest uppercase">
                RAWAJ
              </span>
            </div>
          )}
        </button>

        <div className="flex items-center gap-1 shrink-0">
          {onCloseMobile && (
            <button 
              type="button"
              onClick={onCloseMobile}
              className="md:hidden text-slate-800 bg-red-600 text-white shrink-0 p-1.5 rounded-lg cursor-pointer flex items-center gap-1 text-[10px] font-black"
              title={currentLang === "ar" ? "إغلاق القائمة" : "Close menu"}
            >
              <span>✕</span>
              <span>{currentLang === "ar" ? "إغلاق" : "Close"}</span>
            </button>
          )}
          <button 
            type="button"
            onClick={() => setCollapsed(!collapsed)} 
            className="hidden md:flex text-slate-500 hover:text-slate-800 shrink-0 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer items-center justify-center transition-colors"
            title={collapsed ? (currentLang === "ar" ? "توسيع القائمة الجانبية (Ctrl+B)" : "Expand Sidebar (Ctrl+B)") : (currentLang === "ar" ? "طي وتصغير القائمة (Ctrl+B)" : "Collapse Sidebar (Ctrl+B)")}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>
      </div>

      {/* Active Store Display */}
      <div className="p-3 border-b border-slate-200">
        <div 
          className="w-full flex items-center gap-3 bg-slate-50 border border-slate-200 p-2 rounded-xl text-slate-800 select-none text-right"
          title={phone ? `+966${phone}` : ""}
        >
          {storeLogo ? (
            <div className="w-6 h-6 rounded-lg bg-white p-0.5 shrink-0 overflow-hidden shadow-xs flex items-center justify-center">
              <img src={storeLogo} alt={storeName} className="w-full h-full object-contain" referrerPolicy="no-referrer" />
            </div>
          ) : (
            <div className="w-2.5 h-2.5 rounded-full shrink-0 animate-pulse bg-white" />
          )}
          {!collapsed ? (
            <div className="flex-grow min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <div className="text-xs font-black truncate text-slate-800">{storeName}</div>
                {(isSubscribed || isLifetime) && (
                  <span
                    title={currentLang === "ar" ? "اشتراك مُفعّل" : "Active subscription"}
                    className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-white text-[9px] font-black shadow-sm"
                  >
                    <Crown size={9} className="fill-white" />
                    PRO
                  </span>
                )}
              </div>
              <div className="text-[10px] text-slate-500 font-bold">{storeType}</div>
            </div>
          ) : (
            <div className="w-1.5" />
          )}
          {!collapsed && <ChevronDown size={11} className="text-slate-500 shrink-0" />}
        </div>

        {!collapsed && !isSubscribed && !isLifetime && (
          <button
            type="button"
            onClick={() => onNavigate("pricing_plans")}
            className="mt-2 w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white text-[11px] font-black shadow-sm cursor-pointer transition-all"
          >
            <Sparkles size={12} />
            {currentLang === "ar" ? "اشترك الآن" : "Subscribe Now"}
          </button>
        )}
      </div>

      {/* Navigation Groups */}
      <div className="flex-grow overflow-y-auto px-2 py-3 space-y-1">
        {(isManager ? allHubsCombined() : hubsFor(storeType)).map((h) => {
          const pages = h.pages.filter((k) => (allowedPages === null || allowedPages === undefined || canAccess(allowedPages, k)) && (k !== "scale" || hasWeightedProducts));
          if (pages.length === 0) return null;
          const isActive = h.pages.includes(activePage);
          const Icon = (defaultLabels[h.icon] || defaultLabels.pos).icon;
          const name = currentLang === "ar" ? h.ar : h.en;
          return (
            <button
              key={h.key}
              onClick={() => onNavigate(pages.includes(activePage) ? activePage : pages[0])}
              title={name}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all duration-200 group text-right cursor-pointer ${isActive ? "font-extrabold active-sidebar-item" : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"}`}
              style={isActive ? { background: "#f0fdfa", color: "#0f766e", borderRight: "3px solid #0d9488" } : {}}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all ${isActive ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-500 group-hover:bg-slate-200"}`}>
                <Icon size={18} />
              </div>
              {!collapsed && <span className="text-xs font-bold truncate">{name}</span>}
            </button>
          );
        })}
      </div>

      {/* User Information Footer */}
      <div className="p-2 border-t border-slate-200 mt-auto bg-slate-50">
        <div onClick={onOpenAccess} title="تبديل المستخدم والصلاحيات" className={`flex items-center gap-2 p-1.5 bg-slate-50 rounded-xl border border-slate-200 overflow-hidden ${onOpenAccess ? "cursor-pointer hover:bg-slate-100" : ""}`}>
          <div 
            className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 font-extrabold text-[12px] text-slate-800"
          >
            {cashierName ? cashierName.charAt(0) : "M"}
          </div>
          {!collapsed && (
            <div className="flex-grow min-w-0 text-right leading-tight">
              <div className="text-[11px] font-bold text-slate-800 truncate">{userLabel || cashierName}</div>
              <div className="text-[9px] text-slate-500 font-medium">{currentLang === "en" ? "System Admin" : currentLang === "fr" ? "Admin Système" : currentLang === "de" ? "Systemadministrator" : currentLang === "hi" ? "सिستم प्रशासक" : currentLang === "es" ? "Administrador" : "مسؤول النظام"}</div>
            </div>
          )}
        </div>

        {/* Strictly Manager Only Access Button */}
        {isManager && onOpenAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="w-full mt-2 bg-gradient-to-r from-amber-500/30 via-sky-600/30 to-emerald-600/30 hover:from-amber-500/40 hover:to-emerald-600/40 border-2 border-amber-400/70 py-2 px-3 rounded-xl text-amber-100 font-black text-xs flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer shadow-lg group"
            title={currentLang === "ar" ? "لوحة تحكم المدير العام وإدارة المتاجر" : "Super Admin Panel"}
          >
            <ShieldCheck size={16} className="text-amber-300 group-hover:scale-110 transition-transform" />
            {!collapsed && (
              <div className="flex items-center justify-between w-full">
                <span>{currentLang === "ar" ? "لوحة تحكم المدير" : "Admin Panel"}</span>
                <span className="text-[9px] bg-amber-400 text-slate-950 font-black px-1.5 py-0.5 rounded-full shadow-xs">
                  المدير 🛡️
                </span>
              </div>
            )}
          </button>
        )}

        {onOpenBackupModal && (
          <button
            onClick={onOpenBackupModal}
            className="hidden w-full mt-2 bg-white hover:bg-slate-50 border border-slate-200 py-1.5 px-3 rounded-lg text-slate-700 font-bold text-[11px] flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer shadow-xs"
            title={currentLang === "ar" ? "النسخ الاحتياطي واستعادة البيانات والترحيل البرمجي" : "Backup & Restore Data"}
          >
            <Database size={13} className="text-slate-500" />
            {!collapsed && <span>{currentLang === "ar" ? "النسخ الاحتياطي والترحيل 📦" : "Backup & Restore 📦"}</span>}
          </button>
        )}

        {onOpenPrivacyModal && (
          <button
            onClick={onOpenPrivacyModal}
            className="w-full mt-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 py-1.5 px-3 rounded-lg text-slate-800 font-bold text-[11px] flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer"
          >
            <ShieldCheck size={13} className="text-emerald-600" />
            {!collapsed && <span>{currentLang === "ar" ? "سياسة الخصوصية" : "Privacy Policy"}</span>}
          </button>
        )}

        <button
          onClick={onLogout}
          className="w-full mt-1.5 bg-white hover:bg-red-50 border border-red-200 py-1.5 px-3 rounded-lg text-red-700 font-extrabold text-xs flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer sidebar-logout-btn"
        >
          <LogOut size={13} className="text-red-600" />
          {!collapsed && <span>{t.logout}</span>}
        </button>
      </div>
    </aside>
  );
};
