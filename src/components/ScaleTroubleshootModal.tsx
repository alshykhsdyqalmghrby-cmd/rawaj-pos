/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  Scale,
  X,
  Usb,
  Bluetooth,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  HelpCircle,
  Terminal,
  Cpu,
  Layers,
  Settings,
  ArrowRight,
  ExternalLink,
  Zap,
  RotateCcw,
  Unlink,
  Check
} from "lucide-react";
import { scaleManager, ScaleReading } from "../utils/scaleManager";
import { LanguageCode } from "../translations";

interface ScaleTroubleshootModalProps {
  isOpen: boolean;
  currentLang?: LanguageCode;
  onClose: () => void;
  onConnected?: () => void;
}

export const ScaleTroubleshootModal: React.FC<ScaleTroubleshootModalProps> = ({
  isOpen,
  currentLang = "ar",
  onClose,
  onConnected
}) => {
  const isRtl = currentLang === "ar";
  const [activeTab, setActiveTab] = useState<"connect" | "drivers" | "settings" | "terminal">("connect");
  
  const [isConnected, setIsConnected] = useState<boolean>(scaleManager.getIsConnected());
  const [deviceName, setDeviceName] = useState<string>(scaleManager.getActiveDeviceName());
  const [currentReading, setCurrentReading] = useState<ScaleReading>(scaleManager.getReading());
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; type: "success" | "error" | "info" } | null>(null);
  const [rawLogs, setRawLogs] = useState<string[]>([]);
  const [knownPortsCount, setKnownPortsCount] = useState<number>(0);

  // Settings
  const [baudRate, setBaudRate] = useState<number>(scaleManager.getConfig().baudRate || 9600);
  const [inquiryMode, setInquiryMode] = useState<string>(scaleManager.getConfig().inquiryMode || "auto");

  // Track status and logs
  useEffect(() => {
    if (!isOpen) return;

    const unsubStatus = scaleManager.subscribeStatus((connected, name, err) => {
      setIsConnected(connected);
      setDeviceName(name);
      if (err) {
        setFeedbackMsg({ text: err, type: "error" });
      } else if (connected) {
        setFeedbackMsg({ text: `تم الاتصال بنجاح بـ ${name}!`, type: "success" });
        if (onConnected) onConnected();
      }
    });

    const unsubWeight = scaleManager.subscribeWeight((reading) => {
      setCurrentReading(reading);
      setRawLogs(scaleManager.getRawLogs());
    });

    // Check paired ports
    scaleManager.getKnownSerialPorts().then(ports => {
      setKnownPortsCount(ports.length);
    });

    setRawLogs(scaleManager.getRawLogs());

    return () => {
      unsubStatus();
      unsubWeight();
    };
  }, [isOpen, onConnected]);

  if (!isOpen) return null;

  const handleConnectSerial = async (baud?: number) => {
    setIsConnecting(true);
    setFeedbackMsg({
      text: isRtl 
        ? "👆 انظر إلى أعلى الشاشة الآن: ستظهر نافذة من المتصفح، انقر على اسم كابل الميزان في القائمة ثم اضغط 'Connect / اتصال'." 
        : "👆 Look at top of your screen: Click the scale port in the popup list, then click 'Connect'.",
      type: "info"
    });

    try {
      const res = await scaleManager.connectSerial(baud || baudRate);
      if (res.success) {
        setFeedbackMsg({ text: res.message, type: "success" });
        scaleManager.getKnownSerialPorts().then(ports => setKnownPortsCount(ports.length));
      } else {
        setFeedbackMsg({ text: res.message, type: "error" });
      }
    } catch (e: any) {
      setFeedbackMsg({ text: e.message || "فشل الاتصال", type: "error" });
    } finally {
      setIsConnecting(false);
      setRawLogs(scaleManager.getRawLogs());
    }
  };

  const handleConnectHid = async () => {
    setIsConnecting(true);
    setFeedbackMsg({
      text: isRtl 
        ? "👆 انظر إلى أعلى الشاشة الآن: اختر ميزان الـ USB المباشر من قائمة أجهزة الـ HID ثم اضغط 'اتصال'." 
        : "👆 Look at top of your screen: Select your USB scale from the HID device list.",
      type: "info"
    });

    try {
      const res = await scaleManager.connectHid();
      if (res.success) {
        setFeedbackMsg({ text: res.message, type: "success" });
      } else {
        setFeedbackMsg({ text: res.message, type: "error" });
      }
    } catch (e: any) {
      setFeedbackMsg({ text: e.message || "فشل الاتصال بـ HID", type: "error" });
    } finally {
      setIsConnecting(false);
      setRawLogs(scaleManager.getRawLogs());
    }
  };

  const handleConnectBluetooth = async () => {
    setIsConnecting(true);
    setFeedbackMsg({
      text: isRtl ? "جاري البحث عن موازين البلوتوث اللاسلكية القريبة..." : "Searching for nearby Bluetooth scales...",
      type: "info"
    });

    try {
      const res = await scaleManager.connectBluetooth();
      if (res.success) {
        setFeedbackMsg({ text: res.message, type: "success" });
      } else {
        setFeedbackMsg({ text: res.message, type: "error" });
      }
    } catch (e: any) {
      setFeedbackMsg({ text: e.message || "خطأ في البلوتوث", type: "error" });
    } finally {
      setIsConnecting(false);
      setRawLogs(scaleManager.getRawLogs());
    }
  };

  const handleAutoReconnect = async () => {
    setIsConnecting(true);
    try {
      const ok = await scaleManager.tryAutoReconnectSerial();
      if (ok) {
        setFeedbackMsg({ text: "تم استعادة الاتصال بالميزان تلقائياً بنجاح!", type: "success" });
      } else {
        setFeedbackMsg({ 
          text: "لم يتم العثور على ميزان مقترن مسبقاً. يرجى الضغط على 'ربط USB' واختيار المنفذ من أعلى الشاشة.", 
          type: "error" 
        });
      }
    } finally {
      setIsConnecting(false);
      setRawLogs(scaleManager.getRawLogs());
    }
  };

  const handleDisconnect = async () => {
    await scaleManager.disconnect();
    setFeedbackMsg({ text: "تم قطع الاتصال بالميزان.", type: "info" });
  };

  const handleSendTestQuery = async () => {
    const ok = await scaleManager.sendScaleCommand("W\r\n");
    if (ok) {
      setFeedbackMsg({ text: "تم إرسال أمر استعلام الوزن (W\\r\\n) إلى الميزان.", type: "info" });
    } else {
      setFeedbackMsg({ text: "الميزان غير متصل لإرسال الأمر.", type: "error" });
    }
    setTimeout(() => setRawLogs(scaleManager.getRawLogs()), 300);
  };

  return (
    <div className="fixed inset-0 z-[10000] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto" dir={isRtl ? "rtl" : "ltr"}>
      <div className="bg-white border-2 border-emerald-500/40 text-slate-900 rounded-3xl w-full max-w-3xl max-h-[92vh] overflow-hidden flex flex-col shadow-2xl relative my-auto animate-fade-in">
        
        {/* Header - 5-Color Royal Slate / Teal Gradient */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-sky-800 via-teal-800 to-emerald-800 border-b border-teal-700 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center text-amber-300 shadow-md shrink-0">
              <Scale size={22} className="animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-white text-base sm:text-lg">
                  {isRtl ? "مساعد ربط وتشخيص الميزان الإلكتروني" : "Scale Setup & Diagnostic Assistant"}
                </h3>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${isConnected ? "bg-emerald-400 text-slate-950" : "bg-amber-400 text-slate-950"}`}>
                  {isConnected ? (isRtl ? "متصل ومستعد ✓" : "Connected") : (isRtl ? "غير متصل ⚠️" : "Disconnected")}
                </span>
              </div>
              <p className="text-xs text-sky-100 mt-0.5">
                {isRtl 
                  ? "حلول فورية لمشاكل عدم استجابة كابل الميزان، اختيار المنافذ، وتثبيت التعريفات" 
                  : "Resolve COM port selection, USB scale drivers, and baud rate connection"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-all cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Live Weight Status Strip */}
        <div className="bg-slate-100 border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-2">
            <span className={`w-3 h-3 rounded-full ${isConnected ? (currentReading.isStable ? "bg-emerald-500 animate-pulse" : "bg-amber-500 animate-ping") : "bg-slate-300"}`} />
            <span className="font-black text-slate-800">
              {isConnected ? (deviceName || "ميزان متصل") : "حالة الميزان: مفصول"}
            </span>
          </div>

          <div className="flex items-center gap-3 font-mono font-black">
            <span className="text-slate-500 text-[11px] font-sans">الوزن اللحظي المقروء:</span>
            <span className={`text-sm px-2.5 py-0.5 rounded-lg border ${isConnected ? "bg-emerald-50 text-emerald-800 border-emerald-300" : "bg-white text-slate-700 border-slate-300"}`}>
              {currentReading.weightKg.toFixed(3)} كجم ({currentReading.isStable ? "مستقر ST" : "حركة US"})
            </span>
            {isConnected && (
              <button
                type="button"
                onClick={handleDisconnect}
                className="text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 border border-red-200 px-2 py-0.5 rounded-lg text-[10px] font-sans font-bold cursor-pointer"
              >
                قطع الاتصال
              </button>
            )}
          </div>
        </div>

        {/* Feedback Alert Banner */}
        {feedbackMsg && (
          <div className={`mx-4 sm:mx-5 mt-3 p-3 rounded-2xl text-xs font-bold flex items-start justify-between gap-2 border animate-fade-in ${
            feedbackMsg.type === "success" 
              ? "bg-emerald-50 border-emerald-300 text-emerald-950" 
              : feedbackMsg.type === "error"
                ? "bg-rose-50 border-rose-300 text-rose-950"
                : "bg-sky-50 border-sky-300 text-sky-950"
          }`}>
            <div className="flex items-start gap-2">
              {feedbackMsg.type === "success" && <CheckCircle size={16} className="text-emerald-600 mt-0.5 shrink-0" />}
              {feedbackMsg.type === "error" && <AlertTriangle size={16} className="text-rose-600 mt-0.5 shrink-0" />}
              {feedbackMsg.type === "info" && <Zap size={16} className="text-sky-600 mt-0.5 shrink-0" />}
              <span className="leading-relaxed">{feedbackMsg.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackMsg(null)}
              className="text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-5 pt-3 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto shrink-0 bg-slate-50/50">
          <button
            type="button"
            onClick={() => setActiveTab("connect")}
            className={`px-3.5 py-2 rounded-t-xl text-xs font-black transition-all border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "connect"
                ? "border-emerald-600 text-emerald-800 bg-white shadow-2xs"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Usb size={14} />
            <span>1. أزرار وطرق الربط المباشرة</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("drivers")}
            className={`px-3.5 py-2 rounded-t-xl text-xs font-black transition-all border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "drivers"
                ? "border-emerald-600 text-emerald-800 bg-white shadow-2xs"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Cpu size={14} />
            <span>2. فحص تعريف الكابل (CH340 / Prolific)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`px-3.5 py-2 rounded-t-xl text-xs font-black transition-all border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "settings"
                ? "border-emerald-600 text-emerald-800 bg-white shadow-2xs"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Settings size={14} />
            <span>3. السرعة (Baud Rate) وبروتوكول الميزان</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("terminal")}
            className={`px-3.5 py-2 rounded-t-xl text-xs font-black transition-all border-b-2 cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "terminal"
                ? "border-emerald-600 text-emerald-800 bg-white shadow-2xs"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Terminal size={14} />
            <span>4. مراقبة البيانات الحية (Terminal)</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4 bg-slate-50">
          
          {/* TAB 1: CONNECTION ACTIONS & BROWSER POPUP EXPLANATION */}
          {activeTab === "connect" && (
            <div className="space-y-4">
              
              {/* Critical Notice for iframe vs standalone tab */}
              {typeof window !== "undefined" && window.self !== window.top && (
                <div className="bg-gradient-to-r from-amber-500/20 via-sky-500/15 to-emerald-500/20 border-2 border-amber-500 p-4 rounded-2xl space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <ExternalLink className="text-amber-700 shrink-0 mt-0.5" size={20} />
                    <div>
                      <div className="font-black text-slate-900 text-xs sm:text-sm">
                        🔒 لماذا لا يستجيب الميزان رغم أن "كل الأذونات مفعّلة في إعدادات المتصفح"؟
                      </div>
                      <div className="text-[11px] text-slate-700 font-medium mt-1 leading-relaxed">
                        أنت تتصفح النظام حالياً من داخل **إطار المعاينة (Preview)**. متصفح Google Chrome و Edge يفرضان جدار حماية أمني صارم يمنع الوصول لكابلات الـ USB والمنافذ التسلسلية من داخل أي إطار مضمّن لحماية الحاسوب، حتى لو كانت كل الأذونات مضبوطة على "Ask" أو "Allow"!
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <a
                          href={typeof window !== "undefined" ? window.location.href : "#"}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-md no-underline"
                        >
                          <ExternalLink size={14} />
                          <span>فتح البرنامج في تبويب متصفح مستقل وفك القيود فوراً ↗️</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(window.location.href);
                            alert("تم نسخ رابط البرنامج! افتح تبويباً جديداً في كروم واضغط لصق (Paste).");
                          }}
                          className="px-3 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                        >
                          📋 نسخ الرابط
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Critical Explanation of Browser Native Popup */}
              <div className="bg-gradient-to-r from-sky-50 via-teal-50 to-emerald-50 border-2 border-sky-400 p-4 rounded-2xl shadow-xs space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
                    <HelpCircle size={18} />
                  </div>
                  <div>
                    <h4 className="font-black text-sky-950 text-xs sm:text-sm">
                      لماذا يظهر خطأ "تم إلغاء اختيار منفذ الميزان"؟
                    </h4>
                    <p className="text-[11px] text-sky-900 font-semibold mt-0.5">
                      لأسباب أمنية في متصفح Google Chrome و Microsoft Edge، تظهر نافذة منبثقة صغيرة في **أعلى الشاشة**.
                    </p>
                  </div>
                </div>

                <div className="bg-white p-3 rounded-xl border border-sky-200 text-xs text-slate-800 space-y-2 shadow-2xs">
                  <div className="flex items-center gap-2 text-slate-900 font-black">
                    <span className="w-5 h-5 rounded-full bg-sky-600 text-white flex items-center justify-center text-[10px]">1</span>
                    <span>عند الضغط على الزر الأخضر (ربط USB)، انظر فوراً لأعلى المتصفح.</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-900 font-black">
                    <span className="w-5 h-5 rounded-full bg-sky-600 text-white flex items-center justify-center text-[10px]">2</span>
                    <span>انقر بالفأرة فوق اسم المنفذ في القائمة (مثال: USB-Serial Controller أو COM3) لتحديده باللون الأزرق.</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-900 font-black">
                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px]">3</span>
                    <span>اضغط زر "اتصال / Connect" الأزرق. (لن يتفعل الزر إلا بعد النقر على اسم المنفذ أولاً!).</span>
                  </div>
                </div>
              </div>

              {/* Direct Action Buttons Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                
                {/* Method 1: Web Serial USB / COM */}
                <div className="bg-white border-2 border-emerald-300 p-4 rounded-2xl shadow-xs space-y-2 hover:border-emerald-500 transition-all">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                        <Usb size={16} />
                      </div>
                      <span className="font-black text-xs text-slate-900">1. كابل USB / COM (الشائع)</span>
                    </div>
                    <span className="text-[9px] bg-emerald-100 text-emerald-800 font-black px-2 py-0.5 rounded-full">
                      موصى به ⚡
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                    لمعظم موازين الكاشير (CAS, Toledo, Dibal, Rongta, Yaohua) الموصولة بكابل تسلسلي أو وصلة USB.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleConnectSerial()}
                    disabled={isConnecting}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-98 transition-all"
                  >
                    <Usb size={14} />
                    <span>{isConnecting ? "جاري فتح نافذة المتصفح..." : "ربط عبر كابل USB / COM"}</span>
                  </button>
                </div>

                {/* Method 2: WebHID Direct USB Scale */}
                <div className="bg-white border-2 border-sky-300 p-4 rounded-2xl shadow-xs space-y-2 hover:border-sky-500 transition-all">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                        <Layers size={16} />
                      </div>
                      <span className="font-black text-xs text-slate-900">2. ميزان USB مباشر (WebHID)</span>
                    </div>
                    <span className="text-[9px] bg-sky-100 text-sky-800 font-black px-2 py-0.5 rounded-full">
                      بدون تعريف 🔌
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                    للموازين الذكية الحديثة (Dymo, Brecknell, CAS USB HID) التي تتعرف فوراً كجهاز وزن دون منفذ COM.
                  </p>
                  <button
                    type="button"
                    onClick={handleConnectHid}
                    disabled={isConnecting}
                    className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-black text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-98 transition-all"
                  >
                    <Layers size={14} />
                    <span>{isConnecting ? "جاري البحث..." : "ربط ميزان USB المباشر (WebHID)"}</span>
                  </button>
                </div>

                {/* Method 3: Bluetooth BLE */}
                <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs space-y-2 hover:border-indigo-400 transition-all">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                        <Bluetooth size={16} />
                      </div>
                      <span className="font-black text-xs text-slate-900">3. ميزان بلوتوث لاسلكي</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                    للموازين الرقمية المزودة بشريحة بلوتوث مدمجة (Bluetooth Low Energy 0x181D).
                  </p>
                  <button
                    type="button"
                    onClick={handleConnectBluetooth}
                    disabled={isConnecting}
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all"
                  >
                    <Bluetooth size={14} />
                    <span>ربط ميزان البلوتوث</span>
                  </button>
                </div>

                {/* Method 4: Auto Reconnect Already Paired Port */}
                <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xs space-y-2 hover:border-amber-400 transition-all">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                        <RefreshCw size={16} />
                      </div>
                      <span className="font-black text-xs text-slate-900">4. استعادة منفذ مقترن سابقاً</span>
                    </div>
                    {knownPortsCount > 0 && (
                      <span className="text-[9px] bg-emerald-100 text-emerald-800 font-black px-2 py-0.5 rounded-full">
                        {knownPortsCount} منفذ متاح
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                    إذا وافقت على الميزان سابقاً، يمكن للنظام استعادته تلقائياً دون إظهار أي نافذة منبثقة.
                  </p>
                  <button
                    type="button"
                    onClick={handleAutoReconnect}
                    disabled={isConnecting}
                    className="w-full py-2 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white font-black text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all"
                  >
                    <RefreshCw size={14} />
                    <span>استعادة الاتصال التلقائي</span>
                  </button>
                </div>

              </div>
            </div>
          )}

          {/* TAB 2: DRIVERS & HARDWARE CABLE CHECKS */}
          {activeTab === "drivers" && (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-300 p-4 rounded-2xl text-amber-950 text-xs space-y-1.5 shadow-xs">
                <div className="flex items-center gap-2 font-black text-sm">
                  <AlertTriangle className="text-amber-600" size={18} />
                  <span>إذا كانت قائمة المتصفح فارغة تماماً ولا يظهر فيها أي جهاز:</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  هذا يعني أن الويندوز لم يتعرف على كابل الـ USB الخاص بالميزان بعد. كابلات الموازين تحتاج تعريف رقاقة التحويل التسلسلي (USB to Serial Driver).
                </p>
              </div>

              {/* Three Main Scale Driver Chips */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-white border border-slate-200 p-3.5 rounded-2xl shadow-xs space-y-2">
                  <div className="font-black text-xs text-slate-900 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span>شريحة CH340 / CH341</span>
                  </div>
                  <p className="text-[10.5px] text-slate-600 leading-relaxed">
                    أشهر شريحة في موازين السوق الصينية والتجارية (Yaohua, CAS, TCS, Rongta).
                  </p>
                  <div className="text-[10px] text-sky-800 bg-sky-50 p-2 rounded-xl border border-sky-200 font-bold">
                    ابحث في Google عن: <br />
                    <span className="font-mono font-black text-slate-900 select-all">CH340 Windows Driver</span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 p-3.5 rounded-2xl shadow-xs space-y-2">
                  <div className="font-black text-xs text-slate-900 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                    <span>شريحة Prolific PL2303</span>
                  </div>
                  <p className="text-[10.5px] text-slate-600 leading-relaxed">
                    تُستخدم في كابلات تحويل منفذ السيريال الأزرق (RS-232 to USB).
                  </p>
                  <div className="text-[10px] text-sky-800 bg-sky-50 p-2 rounded-xl border border-sky-200 font-bold">
                    ابحث في Google عن: <br />
                    <span className="font-mono font-black text-slate-900 select-all">PL2303 Windows Driver</span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 p-3.5 rounded-2xl shadow-xs space-y-2">
                  <div className="font-black text-xs text-slate-900 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                    <span>شريحة FTDI FT232</span>
                  </div>
                  <p className="text-[10.5px] text-slate-600 leading-relaxed">
                    شائعة في موازين Mettler Toledo وموازين المختبرات الدقيقة.
                  </p>
                  <div className="text-[10px] text-sky-800 bg-sky-50 p-2 rounded-xl border border-sky-200 font-bold">
                    ابحث في Google عن: <br />
                    <span className="font-mono font-black text-slate-900 select-all">FTDI VCP Drivers</span>
                  </div>
                </div>
              </div>

              {/* Windows Device Manager Inspection Steps */}
              <div className="bg-white border border-slate-200 p-4 rounded-2xl space-y-2.5 text-xs text-slate-800 shadow-xs">
                <h4 className="font-black text-slate-900 flex items-center gap-2">
                  <span>🛠️ خطوات التأكد من الكابل في نظام الويندوز (Device Manager):</span>
                </h4>
                <ol className="list-decimal list-inside space-y-1.5 text-[11px] leading-relaxed text-slate-700">
                  <li>اضغط بالزر الأيمن على زر قائمة ابدأ في الويندوز، واختر **إدارة الأجهزة (Device Manager)**.</li>
                  <li>ابحث عن قسم **المنافذ (Ports COM & LPT)**.</li>
                  <li>إذا رأيت جهازاً باسم (USB-SERIAL CH340 أو Prolific COM3) فالكابل متعرف وجاهز 100%!</li>
                  <li>إذا رأيت مثلثاً أصفراً (⚠️ Unknown Device)، فهذا يعني أن الكابل يحتاج تثبيت التعريف المذكور بالأعلى.</li>
                  <li>افصل كابل الـ USB وأعد تركيبه في مدخل USB آخر خلف جهاز الكاشير مباشرة.</li>
                </ol>
              </div>
            </div>
          )}

          {/* TAB 3: BAUD RATE & PROTOCOLS */}
          {activeTab === "settings" && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 p-4 rounded-2xl space-y-3 shadow-xs">
                <h4 className="font-black text-xs text-slate-900">ضبط سرعة المنفذ (Baud Rate):</h4>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[9600, 4800, 2400, 19200, 115200].map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => {
                        setBaudRate(b);
                        scaleManager.saveConfig({ baudRate: b });
                        if (isConnected) {
                          handleConnectSerial(b);
                        }
                      }}
                      className={`py-2 px-3 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                        baudRate === b
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                          : "bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {b} {b === 9600 ? "(الافتراضي)" : ""}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-slate-500 font-bold">
                  * 95% من موازين الكاشير تستخدم سرعة 9600. موازين Dibal و DIGI تستخدم غالباً 4800 أو 2400.
                </p>
              </div>

              {/* Scale Output Mode Setting */}
              <div className="bg-white border border-slate-200 p-4 rounded-2xl space-y-2.5 shadow-xs">
                <h4 className="font-black text-xs text-slate-900">وضع إرسال الميزان (Continuous vs Query):</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setInquiryMode("auto");
                      scaleManager.saveConfig({ inquiryMode: "auto" });
                    }}
                    className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
                      inquiryMode === "auto"
                        ? "bg-emerald-50 border-emerald-400 text-emerald-950 font-black shadow-2xs"
                        : "bg-white border-slate-200 text-slate-700 font-bold"
                    }`}
                  >
                    <div>⚡ وضع ذكي تلقائي (Auto-Detect)</div>
                    <div className="text-[10px] text-slate-500 mt-1 font-normal">
                      يلتقط البث المستمر تلقائياً، وإذا كان الميزان يستجيب بالاستعلام يرسل له أمر (W\r\n).
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setInquiryMode("continuous");
                      scaleManager.saveConfig({ inquiryMode: "continuous" });
                    }}
                    className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
                      inquiryMode === "continuous"
                        ? "bg-emerald-50 border-emerald-400 text-emerald-950 font-black shadow-2xs"
                        : "bg-white border-slate-200 text-slate-700 font-bold"
                    }`}
                  >
                    <div>🔄 بث مستمر دائم (Continuous Stream)</div>
                    <div className="text-[10px] text-slate-500 mt-1 font-normal">
                      للموازين التي ترسل الوزن باستمرار دون انتظار أوامر خارجية (موصى به لمعظم موازين السوبرماركت).
                    </div>
                  </button>
                </div>
              </div>

              {/* Physical Scale Internal Setup Advice */}
              <div className="bg-sky-50 border border-sky-200 p-4 rounded-2xl text-xs text-sky-950 space-y-2 shadow-xs">
                <h4 className="font-black text-xs">إعداد الميزان نفسه (من أزرار شاشة الميزان):</h4>
                <p className="text-[11px] leading-relaxed">
                  تأكد من كتالوج الميزان الخاص بك أن منفذ الـ RS232 مضبوط على:
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-[10.5px] font-bold">
                  <div className="bg-white p-2 rounded-lg border border-sky-200">Mode: <strong>Continuous</strong></div>
                  <div className="bg-white p-2 rounded-lg border border-sky-200">Baud: <strong>9600</strong></div>
                  <div className="bg-white p-2 rounded-lg border border-sky-200">Format: <strong>8, N, 1</strong></div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: LIVE TERMINAL / RAW MONITOR */}
          {activeTab === "terminal" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <Terminal size={15} className="text-emerald-600" />
                  <span>مراقبة الحزم والإشارات القادمة من كابل الميزان (Raw Monitor):</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleSendTestQuery}
                    className="px-2.5 py-1 bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 text-[11px] font-bold rounded-lg cursor-pointer transition-all"
                  >
                    إرسال أمر استعلام (W\r\n)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      scaleManager.clearRawLogs();
                      setRawLogs([]);
                    }}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold rounded-lg cursor-pointer transition-all"
                  >
                    مسح السجل
                  </button>
                </div>
              </div>

              {/* Terminal View Box */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 font-mono text-[11px] text-emerald-400 h-64 overflow-y-auto space-y-1 shadow-inner select-text">
                {rawLogs.length === 0 ? (
                  <div className="text-slate-500 py-10 text-center font-sans font-bold">
                    لا توجد إشارات أو بيانات واردة حالياً من الميزان.<br />
                    اضغط "ربط عبر كابل USB" أو ضع وزناً على الميزان للبدء في القراءة.
                  </div>
                ) : (
                  rawLogs.map((log, idx) => (
                    <div key={idx} className="hover:bg-slate-800/50 px-1 py-0.5 rounded transition-colors break-all">
                      {log}
                    </div>
                  ))
                )}
              </div>
              <p className="text-[10px] text-slate-500 font-bold">
                * إذا ظهرت خطوط أو نصوص باللون الأخضر بالأعلى فهذا يعني أن الكابل يرسل البيانات بنجاح وأن الميزان متصل تماماً.
              </p>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
            <span>💡 دعم الموازين:</span>
            <span className="font-mono text-slate-800 font-bold">CAS, Mettler Toledo, Dibal, DIGI, Rongta, Yaohua, Aclas</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-black text-xs rounded-xl transition-all cursor-pointer shadow-sm"
            >
              إغلاق النافذة والعودة
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
