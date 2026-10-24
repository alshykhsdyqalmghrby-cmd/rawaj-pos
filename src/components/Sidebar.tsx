/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { 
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
  Database
} from "lucide-react";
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
  onOpenAdmin
}) => {
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.ar;
  
  const theme = STORE_THEMES[storeType] || STORE_THEMES["أخرى"];
  const themeColor = theme ? theme.color : "#00d4ff";

  // Calculated default labels dynamically from language
  const defaultLabels: Record<string, { icon: any; name: string }> = {
    pos: { icon: ShoppingCart, name: t.pos },
    suspended: { icon: PauseCircle, name: t.suspended },
    scale: { icon: Scale, name: currentLang === "en" ? "Scale & Weighted Items" : "قسم الميزان والموزونات" },
    active_shift: { icon: Coins, name: currentLang === "en" ? "Active Shift & AI" : "إدارة الوردية النشطة والذكاء" },
    inventory: { icon: Boxes, name: t.inventory },
    reports: { icon: TrendingUp, name: t.reports },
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

    return (
      <button
        key={key}
        onClick={() => onNavigate(key)}
        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all duration-200 group text-right cursor-pointer ${
          isActive 
            ? "font-extrabold shadow-lg active-sidebar-item" 
            : "text-white/80 hover:text-white hover:bg-white/10"
        }`}
        style={isActive ? {
          background: `rgba(255, 255, 255, 0.25)`,
          color: "#ffffff",
          borderColor: `rgba(255, 255, 255, 0.4)`,
          borderRight: `4px solid #ffffff`,
          boxShadow: `0 4px 14px rgba(0, 0, 0, 0.15)`
        } : {}}
      >
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all ${
          isActive ? "bg-white text-teal-700 shadow-md scale-105" : "bg-white/10 text-white group-hover:bg-white/20 group-hover:scale-105"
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
      className={`relative flex flex-col transition-all duration-300 custom-dark-sidebar ${
        collapsed ? "w-16" : "w-64"
      }`}
      style={{
        background: "linear-gradient(180deg, #14b8a6 0%, #0da19c 50%, #0891b2 100%)",
        borderLeft: "1px solid rgba(255, 255, 255, 0.15)",
        borderRight: "1px solid rgba(255, 255, 255, 0.15)"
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
      <div className="p-3 border-b border-white/10 flex items-center justify-between gap-2 overflow-hidden">
        <button 
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center gap-2.5 text-right hover:opacity-90 transition-opacity cursor-pointer flex-grow min-w-0"
          title={collapsed ? (currentLang === "ar" ? "توسيع القائمة الجانبية (Ctrl+B)" : "Expand Sidebar (Ctrl+B)") : (currentLang === "ar" ? "طي القائمة الجانبية (Ctrl+B)" : "Collapse Sidebar (Ctrl+B)")}
        >
          <div 
            className="w-9 h-9 rounded-xl overflow-hidden shrink-0 shadow-lg border border-white/30 bg-white p-0.5 flex items-center justify-center"
          >
            <img src="/icon.png" alt="برق كاشير" className="w-full h-full object-contain rounded-lg" />
          </div>
          {!collapsed && (
            <div className="leading-tight truncate text-right">
              <span className="block text-sm font-black tracking-wide text-white">
                برق كاشير
              </span>
              <span className="block text-[8px] text-white/70 font-bold tracking-widest uppercase">
                BARQ CASHIER
              </span>
            </div>
          )}
        </button>

        <div className="flex items-center gap-1 shrink-0">
          {onCloseMobile && (
            <button 
              type="button"
              onClick={onCloseMobile}
              className="md:hidden text-white bg-red-600/80 hover:bg-red-600 shrink-0 p-1.5 rounded-lg cursor-pointer flex items-center gap-1 text-[10px] font-black border border-white/20 shadow-md"
              title={currentLang === "ar" ? "إغلاق القائمة" : "Close menu"}
            >
              <span>✕</span>
              <span>{currentLang === "ar" ? "إغلاق" : "Close"}</span>
            </button>
          )}
          <button 
            type="button"
            onClick={() => setCollapsed(!collapsed)} 
            className="hidden md:flex text-white/70 hover:text-white shrink-0 p-1.5 rounded-lg hover:bg-white/15 cursor-pointer items-center justify-center transition-colors"
            title={collapsed ? (currentLang === "ar" ? "توسيع القائمة الجانبية (Ctrl+B)" : "Expand Sidebar (Ctrl+B)") : (currentLang === "ar" ? "طي وتصغير القائمة (Ctrl+B)" : "Collapse Sidebar (Ctrl+B)")}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>
      </div>

      {/* Active Store Display */}
      <div className="p-3 border-b border-white/10">
        <div 
          className="w-full flex items-center gap-3 bg-white/10 border border-white/20 p-2 rounded-xl text-white select-none text-right"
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
              <div className="text-xs font-black truncate text-white">{storeName}</div>
              <div className="text-[10px] text-white/70 font-bold">{storeType}</div>
            </div>
          ) : (
            <div className="w-1.5" />
          )}
          {!collapsed && <ChevronDown size={11} className="text-white/60 shrink-0" />}
        </div>
      </div>

      {/* Navigation Groups */}
      <div className="flex-grow overflow-y-auto px-2 py-3 space-y-4">
        {/* Core modules */}
        <div className="space-y-1 text-right">
          {!collapsed && (
            <span className="px-3 text-[10px] uppercase tracking-wider font-extrabold text-white/50 block mb-1">
              {currentLang === "en" ? "MAIN" : currentLang === "fr" ? "PRINCIPAL" : currentLang === "de" ? "HAUPTMENÜ" : currentLang === "hi" ? "मुख्य मेनू" : currentLang === "es" ? "PRINCIPAL" : "الرئيسية"}
            </span>
          )}
          {renderNavItem("pos")}
          {hasWeightedProducts && renderNavItem("scale")}
          {renderNavItem("suspended")}
          {renderNavItem("active_shift")}
        </div>

        {/* Inventory / Reporting */}
        <div className="space-y-1 text-right">
          {!collapsed && (
            <span className="px-3 text-[10px] uppercase tracking-wider font-extrabold text-white/50 block mb-1">
              {currentLang === "en" ? "MANAGEMENT" : currentLang === "fr" ? "ADMINISTRATION" : currentLang === "de" ? "VERWALTUNG" : currentLang === "hi" ? "प्रबंधन" : currentLang === "es" ? "GESTIÓN" : "الإدارة"}
            </span>
          )}
          {renderNavItem("inventory")}
          {renderNavItem("reports")}
        </div>

        {/* HR */}
        <div className="space-y-1 text-right">
          {!collapsed && (
            <span className="px-3 text-[10px] uppercase tracking-wider font-extrabold text-white/50 block mb-1">
              {currentLang === "en" ? "HUMAN RESOURCES" : currentLang === "fr" ? "RÉSEAU HUMAIN" : currentLang === "de" ? "PERSONAL" : currentLang === "hi" ? "मानव संसाधन" : currentLang === "es" ? "PERSONAL" : "الموارد البشرية"}
            </span>
          )}
          {renderNavItem("employees")}
        </div>

        {/* Finance */}
        <div className="space-y-1 text-right">
          {!collapsed && (
            <span className="px-3 text-[10px] uppercase tracking-wider font-extrabold text-white/50 block mb-1">
              {currentLang === "en" ? "FINANCIALS" : currentLang === "fr" ? "FINANCE ET COMPTES" : currentLang === "de" ? "FINANZEN" : currentLang === "hi" ? "वित्त और ऋण" : currentLang === "es" ? "FINANZAS" : "المالية والذمم"}
            </span>
          )}
          {renderNavItem("suppliers")}
          {renderNavItem("unified_payments")}
          {renderNavItem("debts")}
          {renderNavItem("cashbox")}
        </div>

        {/* System Settings */}
        <div className="space-y-1 text-right">
          {!collapsed && (
            <span className="px-3 text-[10px] uppercase tracking-wider font-extrabold text-white/50 block mb-1">
              {currentLang === "en" ? "SYSTEM" : currentLang === "fr" ? "SYSTÈME" : currentLang === "de" ? "SYSTEM" : currentLang === "hi" ? "प्रणाली" : currentLang === "es" ? "SISTEMA" : "النظام"}
            </span>
          )}
          {renderNavItem("settings")}
          {renderNavItem("support")}
        </div>
      </div>

      {/* User Information Footer */}
      <div className="p-2 border-t border-white/10 mt-auto bg-black/10">
        <div className="flex items-center gap-2 p-1.5 bg-white/10 rounded-xl border border-white/20 overflow-hidden">
          <div 
            className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center shrink-0 font-extrabold text-[12px] text-white"
          >
            {cashierName ? cashierName.charAt(0) : "M"}
          </div>
          {!collapsed && (
            <div className="flex-grow min-w-0 text-right leading-tight">
              <div className="text-[11px] font-bold text-white truncate">{cashierName}</div>
              <div className="text-[9px] text-white/60 font-medium">{currentLang === "en" ? "System Admin" : currentLang === "fr" ? "Admin Système" : currentLang === "de" ? "Systemadministrator" : currentLang === "hi" ? "सिستم प्रशासक" : currentLang === "es" ? "Administrador" : "مسؤول النظام"}</div>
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
            className="w-full mt-2 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-400/40 py-1.5 px-3 rounded-lg text-blue-100 font-bold text-[11px] flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer shadow-xs"
            title={currentLang === "ar" ? "النسخ الاحتياطي واستعادة البيانات والترحيل البرمجي" : "Backup & Restore Data"}
          >
            <Database size={13} className="text-blue-300" />
            {!collapsed && <span>{currentLang === "ar" ? "النسخ الاحتياطي والترحيل 📦" : "Backup & Restore 📦"}</span>}
          </button>
        )}

        {onOpenPrivacyModal && (
          <button
            onClick={onOpenPrivacyModal}
            className="w-full mt-1.5 bg-white/10 hover:bg-white/20 border border-white/20 py-1.5 px-3 rounded-lg text-white font-bold text-[11px] flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer"
          >
            <ShieldCheck size={13} className="text-emerald-300" />
            {!collapsed && <span>{currentLang === "ar" ? "سياسة الخصوصية" : "Privacy Policy"}</span>}
          </button>
        )}

        <button
          onClick={onLogout}
          className="w-full mt-1.5 bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 hover:border-red-500/60 py-1.5 px-3 rounded-lg text-red-100 font-extrabold text-xs flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer sidebar-logout-btn"
        >
          <LogOut size={13} className="text-red-200" />
          {!collapsed && <span>{t.logout}</span>}
        </button>
      </div>
    </aside>
  );
};
