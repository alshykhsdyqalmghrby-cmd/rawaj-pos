/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { 
  Scale, 
  X, 
  Check, 
  RotateCcw, 
  Usb, 
  Unlink, 
  AlertTriangle,
  ExternalLink,
  Zap
} from "lucide-react";
import { Product } from "../types";
import { LanguageCode, getTranslatedCurrency } from "../translations";
import { scaleManager, ScaleReading } from "../utils/scaleManager";

interface SmartScaleModalProps {
  isOpen: boolean;
  product: Product | null;
  currency: string;
  currentLang: LanguageCode;
  onConfirm: (product: Product, weight: number, unit: string) => void;
  onClose: () => void;
}

export const SmartScaleModal: React.FC<SmartScaleModalProps> = ({
  isOpen,
  product,
  currency,
  currentLang = "ar",
  onConfirm,
  onClose
}) => {
  const [weightKg, setWeightKg] = useState<number>(0.000);
  const [kgInput, setKgInput] = useState<string>("0.000");
  const [tareGrams, setTareGrams] = useState<number>(0);
  
  // Hardware Scale State
  const [isScaleConnected, setIsScaleConnected] = useState<boolean>(scaleManager.getIsConnected());
  const [scaleDeviceName, setScaleDeviceName] = useState<string>(scaleManager.getActiveDeviceName());
  const [isConnectingScale, setIsConnectingScale] = useState<boolean>(false);
  const [isRequestingWeight, setIsRequestingWeight] = useState<boolean>(false);
  const [scaleError, setScaleError] = useState<string | null>(null);
  const [rawLogs, setRawLogs] = useState<string[]>(scaleManager.getRawLogs());
  const [activeProfileId, setActiveProfileId] = useState<string>(scaleManager.getConfig().profileId || "avery_9600_7e1");

  const inputRef = useRef<HTMLInputElement>(null);

  const translatedCurrency = getTranslatedCurrency(currency, currentLang);
  const isRtl = currentLang === "ar";
  const isIframe = typeof window !== "undefined" && window.self !== window.top;

  // Subscribe to real hardware scale data
  useEffect(() => {
    if (!isOpen) return;

    const unsubWeight = scaleManager.subscribeWeight((reading: ScaleReading) => {
      if (scaleManager.getIsConnected() || reading.source !== "manual") {
        setWeightKg(reading.weightKg);
        setKgInput(reading.weightKg.toFixed(3));
      }
    });

    const unsubStatus = scaleManager.subscribeStatus((connected, name, err) => {
      setIsScaleConnected(connected);
      setScaleDeviceName(name);
      setScaleError(err || null);
    });

    const unsubLogs = scaleManager.subscribeRawLogs((logs) => {
      setRawLogs(logs);
    });

    scaleManager.tryAutoReconnectSerial();

    return () => {
      unsubWeight();
      unsubStatus();
      unsubLogs();
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && product) {
      if (scaleManager.getIsConnected()) {
        const cur = scaleManager.getReading().weightKg;
        setWeightKg(cur);
        setKgInput(cur.toFixed(3));
      } else {
        setWeightKg(0.000);
        setKgInput("0.000");
      }
      setTareGrams(product.tareWeight || 0);
      setScaleError(null);

      // Auto focus manual input for fast numpad typing
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          inputRef.current.select();
        }
      }, 100);
    }
  }, [isOpen, product]);

  // Keyboard shortcut listener: Enter to confirm, Esc to close
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleConfirm();
      } else if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  if (!isOpen || !product) return null;

  const handleSetWeight = (newVal: number) => {
    const clamped = Math.max(0, Number(newVal.toFixed(3)));
    setWeightKg(clamped);
    setKgInput(clamped.toFixed(3));
  };

  const handleKgChange = (valStr: string) => {
    setKgInput(valStr);
    const parsed = parseFloat(valStr);
    if (!isNaN(parsed) && parsed >= 0) {
      setWeightKg(parsed);
    }
  };

  // Hardware scale connection action
  const handleConnectSerialScale = async () => {
    setIsConnectingScale(true);
    setScaleError(null);
    try {
      const res = await scaleManager.connectSerial();
      if (!res.success) {
        setScaleError(res.message);
      }
    } catch (err: any) {
      const msg = err && (err.name === "SecurityError" || String(err.message).includes("permissions policy"))
        ? (isIframe
            ? "متصفح Google Chrome يمنع الاتصال بالمنافذ التسلسلية من داخل نافذة المعاينة (iFrame). افتح البرنامج في نافذة/تبويب مستقل لربط كابل USB للميزان فوراً."
            : "تم حظر إذن المنفذ التسلسلي في المتصفح.")
        : (err.message || (isRtl ? "تعذر الاتصال بالميزان" : "Connection failed"));
      setScaleError(msg);
    } finally {
      setIsConnectingScale(false);
    }
  };

  const handleDisconnectScale = async () => {
    await scaleManager.disconnect();
    setIsScaleConnected(false);
    setScaleDeviceName("");
  };

  const handleZeroScale = async () => {
    if (isScaleConnected) {
      await scaleManager.sendZeroCommand();
    }
    handleSetWeight(0);
  };

  const netWeight = Math.max(0, Number((weightKg - tareGrams / 1000).toFixed(3)));
  const pricePerKg = product.price || 0;
  const totalPrice = Math.round(netWeight * pricePerKg * 100) / 100;

  const handleConfirm = () => {
    if (netWeight <= 0) {
      alert(isRtl ? "⚠️ الرجاء وضع الصنف على كفة الميزان أو كتابة الوزن أولاً!" : "⚠️ Please place item on scale or enter weight!");
      return;
    }
    onConfirm(product, netWeight, product.unit || "kg");
  };

  return (
    <div className="fixed inset-0 z-[9900] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in select-none">
      <div 
        className="bg-white border-2 border-emerald-500 rounded-3xl w-full max-w-md overflow-hidden flex flex-col shadow-2xl relative text-slate-800 notranslate"
        dir={isRtl ? "rtl" : "ltr"}
        translate="no"
      >
        {/* Header: Product Name & Price */}
        <div className="bg-slate-50 p-3.5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-2xl shadow-2xs shrink-0">
              {product.emoji && (product.emoji.startsWith("http") || product.emoji.startsWith("/") || product.emoji.startsWith("data:")) ? (
                <img src={product.emoji} alt={product.name} className="w-full h-full object-cover rounded-xl" referrerPolicy="no-referrer" />
              ) : (
                product.emoji || "⚖️"
              )}
            </div>
            <div>
              <div className="text-sm font-black text-slate-900 leading-tight">{product.name}</div>
              <div className="text-xs text-emerald-700 font-bold font-mono mt-0.5">
                {pricePerKg.toFixed(2)} {translatedCurrency} / {isRtl ? "كجم" : "KG"}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-200/70 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-all cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-4 space-y-3.5">
          {/* Main Digital LCD Weight & Price Display */}
          <div className="bg-emerald-50/70 border-2 border-emerald-500/80 rounded-2xl p-4 text-center space-y-1 shadow-inner">
            <div className="text-[11px] font-bold text-emerald-800">
              {isScaleConnected ? (
                <span className="flex items-center justify-center gap-1.5 text-emerald-700">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>{isRtl ? `ميزان إلكتروني متصل (${scaleDeviceName || "USB"})` : `Scale Connected`}</span>
                </span>
              ) : (
                <span>{isRtl ? "الوزن المسجل للصنف" : "Weighed Amount"}</span>
              )}
            </div>

            <div className="flex items-baseline justify-center gap-2 font-mono font-black text-emerald-950 my-0.5">
              <span className="text-5xl tracking-tight">{netWeight.toFixed(3)}</span>
              <span className="text-sm font-sans font-black text-emerald-700">{isRtl ? "كيلوجرام" : "KG"}</span>
            </div>

            {/* Total Price Calculated */}
            <div className="pt-2 border-t border-emerald-200/80 flex items-center justify-between text-xs px-2">
              <span className="text-slate-600 font-bold">{isRtl ? "المجموع المطلوب:" : "Total Price:"}</span>
              <span className="text-xl font-black text-slate-900 font-mono">
                {totalPrice.toFixed(2)} <span className="text-xs text-emerald-700 font-sans">{translatedCurrency}</span>
              </span>
            </div>
          </div>

          {/* Scale Connection Quick Strip */}
          <div className="flex items-center justify-between bg-slate-100/80 px-3 py-2 rounded-xl text-xs">
            {!isScaleConnected ? (
              <button
                type="button"
                onClick={handleConnectSerialScale}
                disabled={isConnectingScale}
                className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              >
                <Usb size={14} />
                <span>{isConnectingScale ? (isRtl ? "جاري الربط..." : "Connecting...") : (isRtl ? "ربط الميزان الإلكتروني (USB/COM)" : "Connect Scale")}</span>
              </button>
            ) : (
              <div className="w-full space-y-2">
                <button
                  type="button"
                  onClick={async () => {
                    setIsRequestingWeight(true);
                    await scaleManager.requestWeightFromScale();
                    setTimeout(() => setIsRequestingWeight(false), 500);
                  }}
                  disabled={isRequestingWeight}
                  className="w-full py-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-950 font-black rounded-lg text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-98 transition-all"
                >
                  <Zap size={14} className={isRequestingWeight ? "animate-spin" : ""} />
                  <span>{isRtl ? "⚡ قراءة الوزن الآن من الميزان (أو اضغط * بالميزان)" : "⚡ Read Weight Now from Scale"}</span>
                </button>

                <div className="w-full flex items-center justify-between text-[11px]">
                  <span className="font-bold text-emerald-800 flex items-center gap-1.5 truncate">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="truncate">{scaleDeviceName}</span>
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleZeroScale}
                      className="px-2 py-0.5 bg-white border border-slate-300 text-slate-700 rounded text-[10px] font-bold cursor-pointer"
                    >
                      {isRtl ? "تصفير" : "Zero"}
                    </button>
                    <button
                      type="button"
                      onClick={handleDisconnectScale}
                      title={isRtl ? "فصل الميزان" : "Disconnect"}
                      className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                    >
                      <Unlink size={12} />
                    </button>
                  </div>
                </div>

                <div className="text-[10px] text-amber-900 bg-amber-50 border border-amber-200 p-1.5 rounded-lg">
                  💡 {isRtl ? "ميزان Avery Berkel: ضع الصنف واضغط زر [*] في لوحة مفاتيح الميزان أو زر قراءة الوزن أعلاه." : "Avery Berkel: Press [*] on scale or click Read Weight above."}
                </div>
              </div>
            )}
          </div>

          {/* Scale Error Feedback if any */}
          {scaleError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-900 flex flex-col gap-2.5 animate-fade-in">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-1.5 leading-relaxed">
                  <AlertTriangle size={15} className="text-rose-600 mt-0.5 shrink-0" />
                  <span className="text-[11px] font-medium leading-normal">{scaleError}</span>
                </div>
                <button 
                  onClick={() => setScaleError(null)} 
                  className="text-slate-400 hover:text-slate-600 text-xs shrink-0 cursor-pointer p-0.5"
                  title={isRtl ? "إغلاق التنبيه" : "Close"}
                >
                  ✕
                </button>
              </div>
              {(isIframe || scaleError.includes("إطار") || scaleError.includes("SecurityError") || scaleError.includes("iFrame") || scaleError.includes("نافذة")) && (
                <a
                  href={typeof window !== "undefined" ? window.location.href : "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 no-underline cursor-pointer shadow-sm transition-all active:scale-98"
                >
                  <ExternalLink size={13} />
                  <span>{isRtl ? "فتح البرنامج في نافذة مستقلة للاتصال بالميزان ↗️" : "Open in Standalone Tab ↗️"}</span>
                </a>
              )}
            </div>
          )}

          {/* Manual Weight Input - Single Clean Field */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="manual-weight-input" className="font-bold text-slate-700">
                {isRtl ? "إدخال يدوي للوزن (بالكيلوجرام):" : "Manual Weight (KG):"}
              </label>
              <button
                type="button"
                onClick={() => handleSetWeight(0)}
                className="text-[11px] text-slate-400 hover:text-red-500 flex items-center gap-0.5 cursor-pointer font-bold"
              >
                <RotateCcw size={10} />
                <span>{isRtl ? "تصفير" : "Zero"}</span>
              </button>
            </div>

            <div className="relative">
              <input
                id="manual-weight-input"
                ref={inputRef}
                type="number"
                step="0.001"
                min="0.001"
                value={kgInput}
                onChange={(e) => handleKgChange(e.target.value)}
                placeholder="مثال: 0.500 أو 1.250"
                className="w-full bg-white border-2 border-emerald-400 focus:border-emerald-600 rounded-xl px-3 py-2 text-base font-black font-mono text-slate-900 outline-none text-center shadow-xs"
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                {isRtl ? "كجم" : "KG"}
              </span>
            </div>

            {/* 4 Practical Presets */}
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {[
                { label: isRtl ? "ربع كجم (0.25)" : "0.25 KG", val: 0.25 },
                { label: isRtl ? "نصف كجم (0.5)" : "0.50 KG", val: 0.50 },
                { label: isRtl ? "ثلاث أرباع (0.75)" : "0.75 KG", val: 0.75 },
                { label: isRtl ? "1 كجم كامل" : "1.00 KG", val: 1.00 },
              ].map((p) => (
                <button
                  key={p.val}
                  type="button"
                  onClick={() => handleSetWeight(p.val)}
                  className={`py-1.5 px-1 rounded-lg border text-xs font-black transition-all cursor-pointer ${
                    Math.abs(weightKg - p.val) < 0.001
                      ? "bg-emerald-600 text-white border-emerald-700 shadow-xs"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handleConfirm}
              className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm rounded-xl shadow-md flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95"
            >
              <Check size={16} />
              <span>{isRtl ? "إضافة للفاتورة (Enter)" : "Add to Cart"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
            >
              {isRtl ? "إلغاء (Esc)" : "Cancel"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
