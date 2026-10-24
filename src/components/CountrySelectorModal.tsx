import React, { useState, useMemo } from "react";
import { Search, Globe, X, Check, Sparkles, MapPin, Building2, CreditCard } from "lucide-react";
import { GLOBAL_COUNTRIES, CountryConfig } from "../countries";
import { Settings } from "../types";
import { LanguageCode } from "../translations";

interface CountrySelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: Settings;
  onSelectCountry: (country: CountryConfig) => void;
  currentLang: LanguageCode;
}

export const CountrySelectorModal: React.FC<CountrySelectorModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSelectCountry,
  currentLang
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRegion, setSelectedRegion] = useState<string>("All");

  const activeCountry = useMemo(() => {
    return GLOBAL_COUNTRIES.find(c => c.code === settings.countryCode) || GLOBAL_COUNTRIES[0];
  }, [settings.countryCode]);

  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GLOBAL_COUNTRIES.filter(country => {
      const matchRegion = selectedRegion === "All" || country.region === selectedRegion;
      if (!matchRegion) return false;

      if (!q) return true;

      const nameAr = country.nameAr.toLowerCase();
      const nameEn = country.nameEn.toLowerCase();
      const code = country.code.toLowerCase();
      const currency = country.currency.toLowerCase();
      const currencyEn = country.currencyEn.toLowerCase();

      return nameAr.includes(q) || nameEn.includes(q) || code.includes(q) || currency.includes(q) || currencyEn.includes(q);
    });
  }, [searchQuery, selectedRegion]);

  if (!isOpen) return null;

  const regions: { key: string; nameAr: string; nameEn: string; count: number }[] = [
    { key: "All", nameAr: "الكل (170 دولة)", nameEn: "All (170 Countries)", count: GLOBAL_COUNTRIES.length },
    { key: "Arab", nameAr: "الدول العربية", nameEn: "Arab World", count: GLOBAL_COUNTRIES.filter(c => c.region === "Arab").length },
    { key: "Asia", nameAr: "آسيا والشرق الأوسط", nameEn: "Asia & Middle East", count: GLOBAL_COUNTRIES.filter(c => c.region === "Asia").length },
    { key: "Europe", nameAr: "أوروبا", nameEn: "Europe", count: GLOBAL_COUNTRIES.filter(c => c.region === "Europe").length },
    { key: "Americas", nameAr: "الأمريكتان", nameEn: "Americas", count: GLOBAL_COUNTRIES.filter(c => c.region === "Americas").length },
    { key: "Africa", nameAr: "أفريقيا", nameEn: "Africa", count: GLOBAL_COUNTRIES.filter(c => c.region === "Africa").length },
    { key: "Oceania", nameAr: "أوقيانوسيا", nameEn: "Oceania", count: GLOBAL_COUNTRIES.filter(c => c.region === "Oceania").length },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-md animate-fadeIn" dir={currentLang === "ar" ? "rtl" : "ltr"}>
      <div className="bg-bg-card border border-neutral-800 w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* MODAL HEADER */}
        <div className="p-4 sm:p-5 border-b border-lime-500/20 bg-gradient-to-r from-emerald-950/80 via-lime-950/50 to-yellow-950/40 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-lime-400/20 border border-yellow-400/30 flex items-center justify-center text-yellow-300 shrink-0 shadow-inner">
              <Globe size={22} className="animate-spin-slow" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black text-white flex items-center gap-2 truncate">
                <span>{currentLang === "ar" ? "تحديد الدولة واللغة والنظام الضريبي" : "Select Country, Language & Tax Settings"}</span>
                <span className="bg-yellow-400/20 text-yellow-300 text-[10px] px-2 py-0.5 rounded-full border border-yellow-400/30 font-mono font-bold">170 Global Countries</span>
              </h3>
              <p className="text-[11px] text-lime-200/90 truncate mt-0.5">
                {currentLang === "ar"
                  ? "اختر دولتك ولغتك لتطبيق الضريبة، العملة، الهيئة الضريبية، ولغة الواجهة تلقائياً"
                  : "Select your country and language to apply official VAT rate, currency & tax authority compliance"}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-neutral-400 hover:text-white bg-neutral-900 hover:bg-neutral-800 border border-neutral-750 rounded-xl cursor-pointer transition-all shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* ACTIVE COUNTRY PREVIEW BAR */}
        <div className="px-4 py-2.5 bg-emerald-950/40 border-b border-lime-500/20 flex items-center justify-between gap-2 shrink-0 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-lime-200 font-bold">{currentLang === "ar" ? "الدولة النشطة حالياً:" : "Current Active Country:"}</span>
            <span className="text-xl leading-none">{activeCountry.flag}</span>
            <span className="font-black text-yellow-300">{currentLang === "ar" ? activeCountry.nameAr : activeCountry.nameEn}</span>
          </div>
          <div className="flex items-center gap-3 font-mono font-bold text-[11px]">
            <span className="bg-lime-500/20 text-lime-200 border border-lime-500/30 px-2.5 py-0.5 rounded-lg">
              {currentLang === "ar" ? "العملة:" : "Currency:"} {activeCountry.currency}
            </span>
            <span className="bg-yellow-400/20 text-yellow-300 border border-yellow-400/30 px-2.5 py-0.5 rounded-lg">
              {currentLang === "ar" ? "الضريبة:" : "VAT:"} {activeCountry.taxRate}%
            </span>
          </div>
        </div>

        {/* SEARCH & REGION FILTERS */}
        <div className="p-4 space-y-3 bg-neutral-900/50 border-b border-neutral-800/80 shrink-0">
          <div className="relative">
            <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400" size={18} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={currentLang === "ar" ? "ابحث باسم الدولة، الكود، أو العملة (مثال: مصر، KSA، EUR، ريال)..." : "Search country by name, code or currency (e.g., Egypt, KSA, EUR)..."}
              className="w-full bg-bg-input border border-neutral-750 pr-10 pl-4 py-2.5 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-teal-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Region Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {regions.map((reg) => {
              const active = selectedRegion === reg.key;
              return (
                <button
                  key={reg.key}
                  onClick={() => setSelectedRegion(reg.key)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer border ${
                    active
                      ? "bg-teal-500 text-black border-teal-400 font-black shadow-md shadow-teal-500/20"
                      : "bg-neutral-900/80 hover:bg-neutral-800 text-neutral-400 border-neutral-800"
                  }`}
                >
                  <span>{currentLang === "ar" ? reg.nameAr : reg.nameEn}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* COUNTRIES LIST GRID */}
        <div className="p-4 overflow-y-auto flex-grow grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
          {filteredCountries.length === 0 ? (
            <div className="col-span-full py-12 text-center text-neutral-500 space-y-2">
              <Globe size={32} className="mx-auto text-neutral-600 opacity-60" />
              <p className="text-xs font-bold">{currentLang === "ar" ? "لم يتم العثور على دول تطابق بحثك." : "No countries match your search query."}</p>
            </div>
          ) : (
            filteredCountries.map((country) => {
              const isSelected = settings.countryCode === country.code || (!settings.countryCode && country.code === "SA");

              return (
                <button
                  key={country.code}
                  onClick={() => {
                    onSelectCountry(country);
                    onClose();
                  }}
                  className={`p-3 rounded-xl border text-right transition-all flex flex-col justify-between cursor-pointer group relative overflow-hidden ${
                    isSelected
                      ? "bg-gradient-to-br from-teal-950/60 to-indigo-950/60 border-teal-500 shadow-lg shadow-teal-500/10 text-white"
                      : "bg-neutral-900/60 hover:bg-neutral-850/80 border-neutral-800 hover:border-neutral-700 text-neutral-300"
                  }`}
                >
                  <div className="flex justify-between items-start w-full gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl leading-none transition-transform group-hover:scale-110">{country.flag}</span>
                      <div className="text-right">
                        <span className="text-xs font-black block text-white truncate max-w-[130px]">
                          {currentLang === "ar" ? country.nameAr : country.nameEn}
                        </span>
                        <span className="text-[9px] font-mono text-neutral-400 block">
                          {country.code} • {country.currencyEn}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg border ${
                        isSelected 
                          ? "bg-teal-500/20 text-teal-300 border-teal-500/40" 
                          : "bg-neutral-950 text-neutral-400 border-neutral-800"
                      }`}>
                        {country.currency}
                      </span>
                      {isSelected && (
                        <span className="flex items-center gap-1 text-[9px] font-extrabold text-teal-400">
                          <Check size={12} />
                          {currentLang === "ar" ? "مفعل" : "Active"}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-neutral-800/80 flex items-center justify-between text-[10px] text-neutral-400">
                    <span className="flex items-center gap-1">
                      <Building2 size={11} className="text-neutral-500" />
                      <span className="truncate max-w-[120px] font-semibold">{country.taxAuthorityAr || country.taxAuthorityEn}</span>
                    </span>
                    <span className="font-extrabold text-purple-300 bg-purple-500/10 px-1.5 py-0.5 rounded border border-purple-500/20">
                      {country.taxRate}% {currentLang === "ar" ? "ضريبة" : "VAT"}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* FOOTER ACTION BAR */}
        <div className="p-3 bg-neutral-900 border-t border-neutral-800 flex items-center justify-between text-xs text-neutral-400 shrink-0">
          <span className="flex items-center gap-1.5 text-[11px]">
            <Sparkles size={14} className="text-teal-400" />
            <span>{currentLang === "ar" ? `تم عرض ${filteredCountries.length} دولة من أصل 170 دولة حول العالم` : `Showing ${filteredCountries.length} out of 170 global countries`}</span>
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-neutral-800 hover:bg-neutral-750 text-white font-black rounded-xl cursor-pointer transition-colors"
          >
            {currentLang === "ar" ? "إغلاق" : "Close"}
          </button>
        </div>

      </div>
    </div>
  );
};
