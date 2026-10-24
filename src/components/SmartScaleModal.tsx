/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from "react";
import { 
  Scale, 
  X, 
  Check, 
  RefreshCw, 
  Sparkles, 
  Delete, 
  RotateCcw, 
  AlertTriangle, 
  Zap, 
  Plus, 
  Minus,
  Usb,
  Bluetooth,
  CheckCircle,
  Unlink,
  Settings,
  HelpCircle,
  Layers,
  ExternalLink
} from "lucide-react";
import { Product } from "../types";
import { LanguageCode, getTranslatedCurrency } from "../translations";
import { scaleManager, ScaleReading } from "../utils/scaleManager";
import { ScaleTroubleshootModal } from "./ScaleTroubleshootModal";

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
  const [weightKg, setWeightKg] = useState<number>(1.000);
  const [gramsInput, setGramsInput] = useState<string>("1000");
  const [kgInput, setKgInput] = useState<string>("1.000");
  const [tareGrams, setTareGrams] = useState<number>(0);
  const [isSimulatingScale, setIsSimulatingScale] = useState(false);
  
  // Hardware Scale State
  const [isScaleConnected, setIsScaleConnected] = useState<boolean>(scaleManager.getIsConnected());
  const [scaleDeviceName, setScaleDeviceName] = useState<string>(scaleManager.getActiveDeviceName());
  const [isWeightStable, setIsWeightStable] = useState<boolean>(true);
  const [isConnectingScale, setIsConnectingScale] = useState<boolean>(false);
  const [scaleError, setScaleError] = useState<string | null>(null);
  const [showHardwareSettings, setShowHardwareSettings] = useState<boolean>(false);
  const [showTroubleshootModal, setShowTroubleshootModal] = useState<boolean>(false);
  const [baudRate, setBaudRate] = useState<number>(scaleManager.getConfig().baudRate || 9600);
  const [autoAddOnStable, setAutoAddOnStable] = useState<boolean>(scaleManager.getConfig().autoAddOnStable || false);
  const autoAddTriggeredRef = useRef<boolean>(false);

  const translatedCurrency = getTranslatedCurrency(currency, currentLang);
  const isRtl = currentLang === "ar";

  // Subscribe to real hardware scale data
  useEffect(() => {
    if (!isOpen) return;

    // Reset auto-add flag on open
    autoAddTriggeredRef.current = false;

    // Listen to live weight from scale
    const unsubWeight = scaleManager.subscribeWeight((reading: ScaleReading) => {
      // If hardware scale is active, update live weight immediately
      if (scaleManager.getIsConnected() || reading.source !== "manual") {
        setWeightKg(reading.weightKg);
        setKgInput(reading.weightKg.toFixed(3));
        setGramsInput(String(reading.weightGrams));
        setIsWeightStable(reading.isStable);

        // Optional auto-add when weight is stable
        if (autoAddOnStable && reading.isStable && reading.weightKg > 0.01 && !autoAddTriggeredRef.current && product) {
          autoAddTriggeredRef.current = true;
          setTimeout(() => {
            const net = Math.max(0.001, Number((reading.weightKg - (tareGrams / 1000)).toFixed(3)));
            onConfirm(product, net, product.unit || "kg");
          }, 600);
        }
      }
    });

    // Listen to scale connection changes
    const unsubStatus = scaleManager.subscribeStatus((connected, name, err) => {
      setIsScaleConnected(connected);
      setScaleDeviceName(name);
      if (err) {
        setScaleError(err);
      } else {
        setScaleError(null);
      }
    });

    // Try auto-reconnect if already paired without prompting
    scaleManager.tryAutoReconnectSerial();

    return () => {
      unsubWeight();
      unsubStatus();
    };
  }, [isOpen, autoAddOnStable, product, tareGrams, onConfirm]);

  useEffect(() => {
    if (isOpen && product) {
      // If real scale is connected, latch immediately onto whatever weight is on the scale
      if (scaleManager.getIsConnected()) {
        const cur = scaleManager.getReading().weightKg;
        setWeightKg(cur);
        setKgInput(cur.toFixed(3));
        setGramsInput(String(Math.round(cur * 1000)));
      } else {
        // If no scale is connected, default to 1.000 kg as manual fallback
        setWeightKg(1.000);
        setKgInput("1.000");
        setGramsInput("1000");
      }
      setTareGrams(product.tareWeight || 0);
      autoAddTriggeredRef.current = false;
    }
  }, [isOpen, product]);

  if (!isOpen || !product) return null;

  const handleSetWeight = (newWeightKg: number) => {
    const clamped = Math.max(0.001, Number(newWeightKg.toFixed(3)));
    setWeightKg(clamped);
    setKgInput(clamped.toFixed(3));
    setGramsInput(String(Math.round(clamped * 1000)));
  };

  const handleGramsChange = (valStr: string) => {
    setGramsInput(valStr);
    const g = parseFloat(valStr);
    if (!isNaN(g) && g > 0) {
      const kg = g / 1000;
      setWeightKg(kg);
      setKgInput(kg.toFixed(3));
    }
  };

  const handleKgChange = (valStr: string) => {
    setKgInput(valStr);
    const kg = parseFloat(valStr);
    if (!isNaN(kg) && kg > 0) {
      setWeightKg(kg);
      setGramsInput(String(Math.round(kg * 1000)));
    }
  };

  const handleAdjustWeight = (deltaKg: number) => {
    const nextVal = Math.max(0.001, Number((weightKg + deltaKg).toFixed(3)));
    handleSetWeight(nextVal);
  };

  // Hardware scale connection actions
  const handleConnectSerialScale = async () => {
    setIsConnectingScale(true);
    setScaleError(null);
    try {
      const res = await scaleManager.connectSerial(baudRate);
      if (!res.success) {
        setScaleError(res.message);
      }
    } catch (err: any) {
      setScaleError(err.message || "حدث خطأ أثناء الاتصال بالميزان.");
    } finally {
      setIsConnectingScale(false);
    }
  };

  const handleConnectHidScale = async () => {
    setIsConnectingScale(true);
    setScaleError(null);
    try {
      const res = await scaleManager.connectHid();
      if (!res.success) {
        setScaleError(res.message);
      }
    } catch (err: any) {
      setScaleError(err.message || "حدث خطأ أثناء الاتصال بميزان USB المباشر.");
    } finally {
      setIsConnectingScale(false);
    }
  };

  const handleConnectBluetoothScale = async () => {
    setIsConnectingScale(true);
    setScaleError(null);
    try {
      const res = await scaleManager.connectBluetooth();
      if (!res.success) {
        setScaleError(res.message);
      }
    } catch (err: any) {
      setScaleError(err.message || "حدث خطأ أثناء البحث عن ميزان البلوتوث.");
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

  const handleTareScale = async () => {
    if (isScaleConnected) {
      await scaleManager.sendTareCommand();
    }
    // Set tare to current weight
    const currentWeightGrams = Math.round(weightKg * 1000);
    setTareGrams(currentWeightGrams);
  };

  const handleClearTare = () => {
    setTareGrams(0);
  };

  // Subtract tare in KG
  const netWeight = Math.max(0.001, Number((weightKg - tareGrams / 1000).toFixed(3)));
  const pricePerKg = product.price || 0;
  const totalPrice = Math.round(netWeight * pricePerKg * 100) / 100;

  const handleSimulateScale = () => {
    setIsSimulatingScale(true);
    const realisticWeights = [0.250, 0.340, 0.485, 0.650, 0.750, 0.865, 0.950, 1.120, 1.250, 1.480, 1.850, 2.100];
    const chosen = realisticWeights[Math.floor(Math.random() * realisticWeights.length)];
    setTimeout(() => {
      handleSetWeight(chosen);
      setIsSimulatingScale(false);
      scaleManager.setManualWeight(chosen);
    }, 300);
  };

  const handleConfirm = () => {
    if (netWeight <= 0) {
      alert(isRtl ? "⚠️ الرجاء إدخال وزن صحيح أكبر من الصفر!" : "⚠️ Please enter a valid weight!");
      return;
    }
    onConfirm(product, netWeight, product.unit || "kg");
  };

  const isLowStock = product.qty <= (product.minQty || 5);
  const isOutOfStock = product.qty <= 0;

  return (
    <div className="fixed inset-0 z-[9900] bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in select-none">
      <div 
        className="bg-white border-2 border-emerald-500 rounded-3xl w-full max-w-lg overflow-hidden flex flex-col shadow-2xl relative text-slate-800"
        dir={isRtl ? "rtl" : "ltr"}
      >
        {/* Header with Product Card */}
        <div className="bg-gradient-to-r from-emerald-50 via-white to-amber-50 p-4 border-b border-emerald-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white border border-emerald-200 flex items-center justify-center text-3xl shadow-2xs shrink-0">
              {product.emoji && (product.emoji.startsWith("http") || product.emoji.startsWith("/") || product.emoji.startsWith("data:") || product.emoji.includes(".") || product.emoji.includes("static/")) ? (
                <img src={product.emoji} alt={product.name} className="w-full h-full object-cover rounded-2xl" referrerPolicy="no-referrer" />
              ) : (
                product.emoji || "⚖️"
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-slate-900">{product.name}</span>
                <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black px-2 py-0.5 rounded-full">
                  ⚖️ {isRtl ? "منتج بالوزن" : "Weighed Item"}
                </span>
              </div>
              <div className="text-xs text-emerald-700 font-black mt-0.5 font-mono">
                {pricePerKg.toFixed(2)} {translatedCurrency} / {isRtl ? "كيلوجرام (كجم)" : "KG"}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-all cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Stock Status Banner */}
        {isOutOfStock ? (
          <div className="bg-red-50 border-b border-red-200 text-red-700 px-4 py-2 text-xs font-bold flex items-center gap-2">
            <AlertTriangle size={14} className="text-red-500 shrink-0" />
            <span>{isRtl ? "⚠️ تنبيه: نفد هذا المنتج من المستودع بالكامل!" : "⚠️ Warning: Product is out of stock!"}</span>
          </div>
        ) : isLowStock ? (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-800 px-4 py-2 text-xs font-bold flex items-center gap-2">
            <AlertTriangle size={14} className="text-amber-600 shrink-0" />
            <span>{isRtl ? `⚠️ تنبيه: كمية المخزون منخفضة (المتبقي ${product.qty} كجم فقط)!` : `⚠️ Stock Alert: Low stock remaining (${product.qty} KG)!`}</span>
          </div>
        ) : null}

        <div className="p-4 sm:p-5 space-y-4">
          {/* If running inside iframe preview, explain reason and provide 1-click standalone tab button */}
          {typeof window !== "undefined" && window.self !== window.top && !isScaleConnected && (
            <div className="bg-gradient-to-r from-amber-50 via-sky-50 to-emerald-50 border-2 border-amber-400 p-3.5 rounded-2xl text-xs space-y-2 shadow-xs animate-fade-in">
              <div className="flex items-start gap-2.5 text-amber-950 font-bold">
                <ExternalLink className="text-amber-700 mt-0.5 shrink-0" size={18} />
                <div className="leading-relaxed">
                  <div className="font-black text-xs sm:text-sm text-slate-900">
                    💡 سبب عدم استجابة الميزان وظهور الحظر: البرنامج يعمل داخل "إطار المعاينة" (iFrame)
                  </div>
                  <div className="text-[11px] text-slate-700 font-medium mt-1 leading-normal">
                    متصفح Google Chrome و Edge يمنع المنافذ التسلسلية وكابلات الـ USB من داخل الإطارات لحماية الحاسوب حتى لو كانت الأذونات مفعلة بالكامل (Ask أو Allow) في إعدادات كروم.
                    <strong> لكي يعمل الميزان فوراً ويستجيب بنقرة واحدة:</strong> افتح البرنامج في نافذة أو تبويب مستقل.
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-amber-200">
                <a
                  href={typeof window !== "undefined" ? window.location.href : "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-md transition-all active:scale-95 no-underline"
                >
                  <ExternalLink size={14} />
                  <span>فتح البرنامج في نافذة مستقلة كاملة للاتصال الفوري بالميزان ↗️</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.href);
                    alert("تم نسخ رابط البرنامج! يمكنك الآن لصقه في تبويب جديد في كروم.");
                  }}
                  className="px-3 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-xl text-xs font-bold cursor-pointer transition-all"
                >
                  📋 نسخ الرابط ولصقه في تبويب جديد
                </button>
              </div>
            </div>
          )}

          {/* Real Digital Scale Hardware Connection Bar */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${isScaleConnected ? (isWeightStable ? "bg-emerald-500 animate-pulse" : "bg-amber-500 animate-ping") : "bg-slate-300"}`} />
                <div>
                  <div className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <Scale size={14} className={isScaleConnected ? "text-emerald-600" : "text-slate-400"} />
                    <span>
                      {isScaleConnected 
                        ? (scaleDeviceName || (isRtl ? "ميزان إلكتروني متصل" : "Digital Scale Connected"))
                        : (isRtl ? "الميزان الإلكتروني غير متصل" : "Scale Not Connected")}
                    </span>
                    {isScaleConnected && (
                      <span className={`text-[10px] font-black px-1.5 py-0.2 rounded-full ${isWeightStable ? "bg-emerald-100 text-emerald-800 border border-emerald-300" : "bg-amber-100 text-amber-800 border border-amber-300"}`}>
                        {isWeightStable ? (isRtl ? "مستقر ST" : "STABLE") : (isRtl ? "حركة US" : "MOTION")}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {isScaleConnected 
                      ? (isRtl ? "يتم التقاط الوزن وحساب السعر فوراً من حساس الميزان" : "Reading weight live directly from hardware")
                      : (isRtl ? "يمكنك ربط الميزان عبر كابل USB/COM أو البلوتوث" : "Connect via USB/COM or Bluetooth")}
                  </div>
                </div>
              </div>

              {/* Action Buttons for Hardware Scale */}
              <div className="flex flex-wrap items-center gap-1.5">
                {!isScaleConnected ? (
                  <>
                    <button
                      type="button"
                      onClick={handleConnectSerialScale}
                      disabled={isConnectingScale}
                      title={isRtl ? "ربط ميزان كاشير عبر كابل USB أو منفذ تسلسلي COM" : "Connect via USB / Serial COM Port"}
                      className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 transition-all"
                    >
                      <Usb size={13} />
                      <span>{isConnectingScale ? (isRtl ? "جاري الربط..." : "Connecting...") : (isRtl ? "ربط USB / COM" : "Connect USB")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleConnectHidScale}
                      disabled={isConnectingScale}
                      title={isRtl ? "ربط ميزان USB المباشر بدون تعريفات (WebHID)" : "Connect Direct USB Scale (WebHID)"}
                      className="px-2.5 py-1.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 transition-all"
                    >
                      <Layers size={13} />
                      <span>{isRtl ? "USB مباشر" : "Direct USB"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleConnectBluetoothScale}
                      disabled={isConnectingScale}
                      title={isRtl ? "ربط ميزان لاسلكي عبر البلوتوث" : "Connect Bluetooth Scale"}
                      className="px-2 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 transition-all"
                    >
                      <Bluetooth size={13} />
                      <span>{isRtl ? "بلوتوث" : "BT"}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleZeroScale}
                      title={isRtl ? "تصفير الميزان الإلكتروني" : "Zero Scale"}
                      className="px-2 py-1 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-lg text-xs font-black cursor-pointer shadow-2xs"
                    >
                      {isRtl ? "تصفير (Zero)" : "Zero"}
                    </button>

                    <button
                      type="button"
                      onClick={handleTareScale}
                      title={isRtl ? "خصم وزن العلبة أو الصحن الحالي" : "Tare current container weight"}
                      className="px-2 py-1 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 rounded-lg text-xs font-black cursor-pointer shadow-2xs"
                    >
                      {isRtl ? "تصفير الوعاء (Tare)" : "Tare"}
                    </button>

                    <button
                      type="button"
                      onClick={handleDisconnectScale}
                      title={isRtl ? "فصل اتصال الميزان" : "Disconnect"}
                      className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg cursor-pointer border border-red-200"
                    >
                      <Unlink size={13} />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setShowTroubleshootModal(true)}
                  title={isRtl ? "مساعد فحص وحل مشاكل كابل الميزان والتعريفات" : "Scale Troubleshoot & Drivers"}
                  className="px-2 py-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer shadow-2xs transition-all"
                >
                  <HelpCircle size={13} className="text-amber-700" />
                  <span className="hidden sm:inline">{isRtl ? "مساعد الميزان 🛠️" : "Help 🛠️"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowHardwareSettings(!showHardwareSettings)}
                  title={isRtl ? "إعدادات الميزان" : "Scale Settings"}
                  className="p-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg cursor-pointer"
                >
                  <Settings size={13} />
                </button>
              </div>
            </div>

            {/* Connecting Live Helper Banner */}
            {isConnectingScale && (
              <div className="mt-2.5 p-3 bg-sky-50 border-2 border-sky-400 rounded-2xl text-xs font-bold text-sky-950 flex items-center justify-between gap-2 animate-pulse shadow-xs">
                <div className="flex items-center gap-2">
                  <span className="text-lg">👆</span>
                  <div>
                    <div className="font-black text-sky-950">انظر إلى أعلى الشاشة الآن!</div>
                    <div className="text-[11px] text-sky-900 font-semibold mt-0.5">
                      اضغط على اسم المنفذ أو كابل الميزان في القائمة المنسدلة أعلى المتصفح، ثم اضغط زر "Connect / اتصال" الأزرق.
                    </div>
                  </div>
                </div>
                <span className="text-[10px] bg-sky-200 text-sky-900 px-2.5 py-1 rounded-full font-black shrink-0">
                  خطوة الربط
                </span>
              </div>
            )}

            {/* Actionable Error Resolution & Troubleshooting Assistant Banner */}
            {scaleError && (
              <div className="mt-3 p-3.5 bg-gradient-to-r from-rose-50 via-amber-50 to-white border-2 border-rose-300 rounded-2xl text-xs space-y-2.5 shadow-xs animate-fade-in">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 text-rose-900 font-bold">
                    <AlertTriangle className="text-rose-600 mt-0.5 shrink-0" size={18} />
                    <div className="leading-relaxed">
                      <div className="font-black text-rose-950 text-xs sm:text-sm">
                        {scaleError}
                      </div>
                      {scaleError.includes("حظر") ? (
                        <div className="text-[11px] text-slate-800 bg-white/90 p-2.5 rounded-xl border border-rose-200 mt-2 space-y-1.5 font-bold">
                          <div className="text-rose-900 font-black flex items-center gap-1.5">
                            <span>🔒 طريقة فك الحظر خلال ثانيتين:</span>
                          </div>
                          <div className="text-slate-700 font-medium space-y-1">
                            <div>1. انقر على **أيقونة القفل 🔒** (أو إعدادات الموقع) بجانب رابط الصفحة في أعلى المتصفح.</div>
                            <div>2. اضغط على **"إعدادات الموقع" (Site settings)**، ثم ابحث عن **الأجهزة التسلسلية (Serial ports)** وغيّرها إلى **"سماح / Allow"**.</div>
                            <div>3. أعد تحديث الصفحة أو اضغط زر **"ربط عبر ميزان USB المباشر"** بالأسفل كحل بديل فوري!</div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-[11px] text-slate-700 font-medium mt-1 leading-normal">
                          💡 <strong>تنبيه هام:</strong> نافذة المتصفح تنبثق في <strong>أعلى الشاشة</strong>. اضغط بالفأرة على اسم المنفذ لتحديده، ثم اضغط زر "اتصال / Connect". إذا كانت القائمة فارغة، فقد يحتاج الكابل تعريفاً أو تجربة USB مباشر.
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setScaleError(null)}
                    className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer rounded-lg hover:bg-slate-100"
                  >
                    ✕
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-rose-200">
                  <button
                    type="button"
                    onClick={handleConnectSerialScale}
                    disabled={isConnectingScale}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 transition-all"
                  >
                    <RefreshCw size={13} className={isConnectingScale ? "animate-spin" : ""} />
                    <span>إعادة المحاولة (واختيار المنفذ من أعلى الشاشة)</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleConnectHidScale}
                    disabled={isConnectingScale}
                    className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 transition-all"
                  >
                    <Layers size={13} />
                    <span>ربط عبر ميزان USB المباشر (WebHID)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowTroubleshootModal(true)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 transition-all"
                  >
                    <HelpCircle size={13} className="text-amber-300" />
                    <span>مساعد حل مشاكل الميزان والتعريفات 🛠️</span>
                  </button>

                  {typeof window !== "undefined" && window.self !== window.top && (
                    <a
                      href={typeof window !== "undefined" ? window.location.href : "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95 transition-all no-underline"
                    >
                      <ExternalLink size={13} />
                      <span>فتح في نافذة مستقلة لفك قيود المتصفح والربط فوراً ↗️</span>
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Expandable Hardware Settings */}
            {showHardwareSettings && (
              <div className="mt-2.5 pt-2.5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 block mb-1">
                    {isRtl ? "سرعة المنفذ (Baud Rate):" : "Baud Rate:"}
                  </label>
                  <select
                    value={baudRate}
                    onChange={(e) => {
                      const b = parseInt(e.target.value, 10);
                      setBaudRate(b);
                      scaleManager.saveConfig({ baudRate: b });
                    }}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-bold"
                  >
                    <option value={9600}>9600 (الافتراضي الشائع لموازين CAS & Toledo)</option>
                    <option value={4800}>4800 (موازين Dibal / DIGI)</option>
                    <option value={2400}>2400</option>
                    <option value={19200}>19200</option>
                    <option value={115200}>115200</option>
                  </select>
                </div>

                <div className="flex items-center gap-2 pt-3">
                  <input
                    type="checkbox"
                    id="auto-add-stable-check"
                    checked={autoAddOnStable}
                    onChange={(e) => {
                      const val = e.target.checked;
                      setAutoAddOnStable(val);
                      scaleManager.saveConfig({ autoAddOnStable: val });
                    }}
                    className="w-4 h-4 text-emerald-600 rounded cursor-pointer"
                  />
                  <label htmlFor="auto-add-stable-check" className="text-xs font-bold text-slate-700 cursor-pointer">
                    {isRtl ? "إضافة فورية للسلة تلقائياً عند استقرار الوزن ⚡" : "Auto-add to cart on stable weight ⚡"}
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Main Digital Scale LCD Screen (Clean Emerald / White Theme) */}
          <div className="bg-gradient-to-b from-emerald-50/90 to-white border-2 border-emerald-500 rounded-2xl p-4 shadow-sm flex flex-col items-center justify-center relative overflow-hidden">
            <div className="w-full flex items-center justify-between text-[10px] text-slate-500 font-bold mb-1">
              <span className="flex items-center gap-1.5 text-emerald-700">
                <span className={`w-2.5 h-2.5 rounded-full ${isScaleConnected ? "bg-emerald-500 animate-pulse" : "bg-emerald-600"}`} />
                <span className="font-black">
                  {isScaleConnected 
                    ? (isRtl ? "قراءة رقمية مباشرة من الميزان" : "Hardware Scale Live")
                    : (isRtl ? "قراءة الميزان اليدوية أو المحاكاة" : "Scale Reading")}
                </span>
              </span>
              
              <div className="flex items-center gap-1.5">
                {tareGrams > 0 && (
                  <button
                    type="button"
                    onClick={handleClearTare}
                    className="text-amber-700 hover:text-amber-900 font-bold text-[10px] underline cursor-pointer"
                  >
                    {isRtl ? "إلغاء خصم الوعاء" : "Clear Tare"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSimulateScale}
                  disabled={isSimulatingScale}
                  className="text-emerald-700 hover:text-emerald-900 font-bold flex items-center gap-1 cursor-pointer bg-white px-2 py-0.5 rounded-md border border-emerald-200 shadow-2xs"
                >
                  <RefreshCw size={11} className={isSimulatingScale ? "animate-spin" : ""} />
                  <span>{isRtl ? "توليد وزن تجريبي" : "Simulate"}</span>
                </button>
              </div>
            </div>

            <div className="flex items-baseline gap-2 text-emerald-900 font-mono font-black select-all my-1">
              <span className="text-5xl sm:text-6xl tracking-wider">{netWeight.toFixed(3)}</span>
              <span className="text-lg text-emerald-700 font-sans font-black">{isRtl ? "كجم (KG)" : "KG"}</span>
            </div>

            {/* Total Price preview on LCD */}
            <div className="mt-2 pt-2 border-t-2 border-dashed border-emerald-200 w-full flex items-center justify-between text-xs px-2">
              <span className="text-slate-700 font-black text-sm">{isRtl ? "السعر الإجمالي المطلوب:" : "Total Price:"}</span>
              <span className="text-2xl font-black text-amber-900 font-mono bg-amber-100 border-2 border-amber-400 px-3.5 py-1 rounded-xl shadow-xs">
                {totalPrice.toFixed(2)} <span className="text-xs text-amber-800 font-sans font-bold">{translatedCurrency}</span>
              </span>
            </div>

            {tareGrams > 0 && (
              <div className="text-[10px] text-amber-800 mt-1.5 font-black bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                ⚖️ {isRtl ? `تم خصم وزن العلبة/الوعاء: (${tareGrams} جرام) | الوزن الصافي المعروض: ${netWeight.toFixed(3)} كجم` : `Tare container deducted: (${tareGrams}g)`}
              </div>
            )}
          </div>

          {/* USER REQUESTED: Direct Grams & KG inputs for flexible adjustments */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-800 flex items-center gap-1">
                <Zap size={13} className="text-amber-600" />
                <span>{isRtl ? "كتابة الوزن المطلوب (جرام أو كيلو):" : "Direct Manual Weight (Grams or KG):"}</span>
              </span>
              <button
                type="button"
                onClick={() => handleSetWeight(0)}
                className="text-[10px] font-bold text-slate-400 hover:text-red-500 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw size={10} />
                <span>{isRtl ? "تصفير" : "Zero"}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold text-slate-500 block mb-0.5">
                  {isRtl ? "بالجرامات (غ)" : "Grams (g)"}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="1"
                    min="1"
                    value={gramsInput}
                    onChange={(e) => handleGramsChange(e.target.value)}
                    placeholder="مثال: 350"
                    className="w-full bg-white border-2 border-emerald-400 focus:border-emerald-600 rounded-xl px-3 py-1.5 text-xs font-black font-mono text-slate-900 outline-none shadow-2xs"
                  />
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-400">
                    {isRtl ? "جرام" : "g"}
                  </span>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 block mb-0.5">
                  {isRtl ? "بالكيلو (كجم)" : "Kilograms (kg)"}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.001"
                    min="0.001"
                    value={kgInput}
                    onChange={(e) => handleKgChange(e.target.value)}
                    placeholder="مثال: 0.350"
                    className="w-full bg-white border-2 border-amber-400 focus:border-amber-600 rounded-xl px-3 py-1.5 text-xs font-black font-mono text-slate-900 outline-none shadow-2xs"
                  />
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-400">
                    {isRtl ? "كجم" : "kg"}
                  </span>
                </div>
              </div>
            </div>

            {/* Incremental Steppers (+/-) */}
            <div className="flex flex-wrap gap-1 pt-1">
              {[
                { label: "-250غ", delta: -0.250 },
                { label: "-100غ", delta: -0.100 },
                { label: "-50غ", delta: -0.050 },
                { label: "+50غ", delta: 0.050 },
                { label: "+100غ", delta: 0.100 },
                { label: "+250غ", delta: 0.250 },
                { label: "+500غ", delta: 0.500 },
                { label: "+1كجم", delta: 1.000 },
              ].map((st, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleAdjustWeight(st.delta)}
                  className="px-2 py-1 bg-white hover:bg-emerald-50 border border-slate-200 text-slate-700 text-[10px] font-bold rounded-lg cursor-pointer transition-all shadow-2xs"
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Weight Presets (Buttons) */}
          <div>
            <span className="text-[10px] font-black text-slate-500 block mb-1.5">
              ⚡ {isRtl ? "أوزان شائعة وسريعة:" : "Quick Weight Presets:"}
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { label: isRtl ? "0.25 كجم (ربع)" : "0.25 KG", val: 0.25 },
                { label: isRtl ? "0.50 كجم (نصف)" : "0.50 KG", val: 0.5 },
                { label: isRtl ? "0.75 كجم (3 أرباع)" : "0.75 KG", val: 0.75 },
                { label: isRtl ? "1.00 كجم (كيلو)" : "1.00 KG", val: 1.0 },
                { label: isRtl ? "1.50 كجم" : "1.50 KG", val: 1.5 },
                { label: isRtl ? "2.00 كجم" : "2.00 KG", val: 2.0 },
                { label: isRtl ? "3.00 كجم" : "3.00 KG", val: 3.0 },
                { label: isRtl ? "5.00 كجم" : "5.00 KG", val: 5.0 },
              ].map((preset) => (
                <button
                  key={preset.val}
                  type="button"
                  onClick={() => handleSetWeight(preset.val)}
                  className={`py-2 px-1 rounded-xl border text-[11px] font-black font-mono transition-all cursor-pointer ${
                    Math.abs(weightKg - preset.val) < 0.001
                      ? "bg-emerald-600 text-white border-emerald-700 shadow-md scale-102"
                      : "bg-white border-slate-200 text-slate-700 hover:border-emerald-400 hover:bg-emerald-50"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handleConfirm}
              className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm rounded-2xl shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
            >
              <Check size={18} />
              <span>{isRtl ? "إضافة الوزن للسلة (الفاتورة)" : "Add Weight to Invoice"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-3 px-5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-2xl cursor-pointer"
            >
              {isRtl ? "إلغاء" : "Cancel"}
            </button>
          </div>
        </div>
      </div>

      {/* Scale Troubleshoot & Drivers Assistant Modal */}
      {showTroubleshootModal && (
        <ScaleTroubleshootModal
          isOpen={showTroubleshootModal}
          currentLang={currentLang}
          onClose={() => setShowTroubleshootModal(false)}
          onConnected={() => {
            setShowTroubleshootModal(false);
            setScaleError(null);
          }}
        />
      )}
    </div>
  );
};
