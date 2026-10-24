import React, { useState, useEffect } from "react";
import { Bluetooth, Printer, CheckCircle, AlertCircle, Trash2, Smartphone, RefreshCw, X, Zap, Share2, HelpCircle, ExternalLink, Scale, Usb, Unlink } from "lucide-react";
import { 
  isBluetoothSupported, 
  isRunningInIframe,
  getSavedBluetoothPrinter, 
  saveBluetoothPrinter, 
  scanAndConnectBluetoothPrinter, 
  sendBluetoothTestPrint,
  shareInvoiceViaBluetooth,
  SavedBluetoothDevice
} from "../utils/bluetoothPrinter";
import { safeStorage } from "../utils/storage";
import { scaleManager, ScaleReading } from "../utils/scaleManager";

interface BluetoothPrinterModalProps {
  isOpen: boolean;
  onClose: () => void;
  storeName: string;
  currentLang?: string;
}

export const BluetoothPrinterModal: React.FC<BluetoothPrinterModalProps> = ({
  isOpen,
  onClose,
  storeName,
  currentLang = "ar"
}) => {
  const [savedDevice, setSavedDevice] = useState<SavedBluetoothDevice | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [activeTab, setActiveTab] = useState<"printers" | "external_devices" | "scale">("printers");
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);
  const [printMode, setPrintMode] = useState<"direct_bt" | "rawbt_app" | "system">(() => {
    const saved = safeStorage.getItem("barq_print_mode");
    if (saved) return saved as any;
    return getSavedBluetoothPrinter() ? "direct_bt" : "system";
  });

  // Digital Scale State
  const [isScaleConnected, setIsScaleConnected] = useState<boolean>(scaleManager.getIsConnected());
  const [scaleDeviceName, setScaleDeviceName] = useState<string>(scaleManager.getActiveDeviceName());
  const [scaleReading, setScaleReading] = useState<ScaleReading>(scaleManager.getReading());
  const [isConnectingScale, setIsConnectingScale] = useState(false);
  const [scaleBaudRate, setScaleBaudRate] = useState<number>(scaleManager.getConfig().baudRate || 9600);

  const isRtl = currentLang === "ar";

  useEffect(() => {
    if (isOpen) {
      setSavedDevice(getSavedBluetoothPrinter());
      setStatusMsg(null);
      setIsScaleConnected(scaleManager.getIsConnected());
      setScaleDeviceName(scaleManager.getActiveDeviceName());
      setScaleReading(scaleManager.getReading());

      const unsubWeight = scaleManager.subscribeWeight((reading) => {
        setScaleReading(reading);
      });
      const unsubStatus = scaleManager.subscribeStatus((connected, name) => {
        setIsScaleConnected(connected);
        setScaleDeviceName(name);
      });

      return () => {
        unsubWeight();
        unsubStatus();
      };
    }
  }, [isOpen]);

  const handleScan = async (type: "printer" | "external_device" = "printer") => {
    setIsScanning(true);
    setStatusMsg({ 
      type: "info", 
      text: isRtl 
        ? (type === "printer" ? "🔍 جاري فتح نافذة البحث عن أجهزة وطابعات البلوتوث..." : "🔍 جاري البحث عن الأجهزة والهواتف الخارجية عبر البلوتوث...") 
        : `Scanning for nearby Bluetooth ${type === "printer" ? "printers" : "devices"}...` 
    });
    
    try {
      const dev = await scanAndConnectBluetoothPrinter(type);
      setSavedDevice(dev);
      setStatusMsg({ 
        type: "success", 
        text: isRtl 
          ? `🎉 تم الاقتران والتحقق بنجاح من جهاز: ${dev.name}` 
          : `Successfully connected to: ${dev.name}` 
      });
    } catch (err: any) {
      setStatusMsg({ type: "error", text: err.message || (isRtl ? "فشل اقتران جهاز البلوتوث." : "Bluetooth pairing failed.") });
    } finally {
      setIsScanning(false);
    }
  };

  const handleTestPrint = async () => {
    if (!savedDevice && printMode === "direct_bt") {
      setStatusMsg({ type: "error", text: isRtl ? "يرجى اقتران طابعة البلوتوث أولاً بالضغط على (إقران طابعة بلوتوث جديدة)." : "Please pair a Bluetooth printer first." });
      return;
    }

    setIsTesting(true);
    setStatusMsg({ type: "info", text: isRtl ? "جاري إرسال إيصال الاختبار للبلوتوث والتحقق من الاستجابة..." : "Sending test receipt to printer..." });

    try {
      await sendBluetoothTestPrint(storeName);
      setStatusMsg({ type: "success", text: isRtl ? "🎉 تمت طباعة إيصال الاختبار بنجاح على طابعة البلوتوث!" : "🎉 Test receipt printed successfully!" });
    } catch (err: any) {
      setStatusMsg({ type: "error", text: err.message || (isRtl ? "فشلت عملية إرسال إيصال الاختبار للطابعة. تأكد أن الطابعة مشغلة وقريبة." : "Test print failed.") });
    } finally {
      setIsTesting(false);
    }
  };

  const handleTestShareExternal = async () => {
    setIsTesting(true);
    const mockSale: any = {
      id: "TEST-1",
      num: "INV-TEST-001",
      date: new Date().toISOString(),
      customer: isRtl ? "عميل تجريبي" : "Test Customer",
      cashier: "الكاشير العام",
      items: [
        { id: "1", name: isRtl ? "منتج تجريبي 1" : "Sample Item 1", qty: 1, price: 50 },
        { id: "2", name: isRtl ? "منتج تجريبي 2" : "Sample Item 2", qty: 2, price: 25 }
      ],
      sub: 100,
      tax: 15,
      disc: 0,
      total: 115,
      method: "cash"
    };

    try {
      const res = await shareInvoiceViaBluetooth(mockSale, storeName, "311222333444553", "المملكة العربية السعودية", "SAR", currentLang);
      setStatusMsg({
        type: res.success ? "success" : "error",
        text: res.message
      });
    } catch (err: any) {
      setStatusMsg({ type: "error", text: err.message || (isRtl ? "فشل إرسال الفاتورة عبر البلوتوث" : "Failed to share invoice via Bluetooth") });
    } finally {
      setIsTesting(false);
    }
  };

  const handleForgetDevice = () => {
    saveBluetoothPrinter(null);
    setSavedDevice(null);
    setStatusMsg({ type: "info", text: isRtl ? "تمت إزالة جهاز البلوتوث." : "Bluetooth device removed." });
  };

  const handleModeChange = (mode: "direct_bt" | "rawbt_app" | "system") => {
    setPrintMode(mode);
    safeStorage.setItem("barq_print_mode", mode);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fadeIn font-sans">
      <div 
        className="w-full max-w-lg bg-[#0b1f2b] border-2 border-teal-500/40 rounded-3xl shadow-2xl overflow-hidden flex flex-col text-white"
        dir={isRtl ? "rtl" : "ltr"}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#0da19c]/30 via-teal-900/40 to-[#0891b2]/30 border-b border-teal-500/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-teal-500/20 border border-teal-400/40 flex items-center justify-center text-teal-300 shadow-inner">
              <Bluetooth size={22} className="animate-pulse" />
            </div>
            <div>
              <h3 className="text-base font-black text-teal-200">
                {isRtl ? "مركز ربط البلوتوث والطابعات والأجهزة الخارجية" : "Bluetooth & External Devices Hub"}
              </h3>
              <p className="text-[11px] text-teal-400/80 font-medium">
                {isRtl ? "ربط طابعات الفواتير وإرسال الفواتير للأجهزة والهواتف المجاورة" : "Connect printers and transmit invoices to nearby devices"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white transition-all cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Category Navigation Tabs */}
        <div className="px-6 pt-3 pb-0 flex gap-2 border-b border-teal-500/20 bg-[#081822]">
          <button
            type="button"
            onClick={() => setActiveTab("printers")}
            className={`pb-2.5 px-3 text-xs font-black flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
              activeTab === "printers"
                ? "border-teal-400 text-teal-300"
                : "border-transparent text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <Printer size={15} />
            <span>{isRtl ? "طابعات البلوتوث الحرارية" : "Thermal Printers"}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("external_devices")}
            className={`pb-2.5 px-3 text-xs font-black flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
              activeTab === "external_devices"
                ? "border-teal-400 text-teal-300"
                : "border-transparent text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <Share2 size={15} />
            <span>{isRtl ? "إرسال الفواتير للأجهزة الخارجية" : "Send to External Devices"}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("scale")}
            className={`pb-2.5 px-3 text-xs font-black flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
              activeTab === "scale"
                ? "border-emerald-400 text-emerald-300"
                : "border-transparent text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <Scale size={15} />
            <span>{isRtl ? "الميزان الإلكتروني الذكي" : "Smart Digital Scale"}</span>
            {isScaleConnected && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
            )}
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 overflow-y-auto max-h-[72vh]">
          {activeTab === "printers" && (
            <>
              {/* Print Mode Selector */}
              <div className="space-y-2">
                <label className="text-xs font-black text-teal-300 flex items-center gap-2">
                  <Zap size={15} />
                  <span>{isRtl ? "طريقة الطباعة المفضلة في الهواتف والتطبيق:" : "Preferred Mobile Printing Method:"}</span>
                </label>

                <div className="grid grid-cols-1 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleModeChange("direct_bt")}
                    className={`p-3.5 rounded-2xl border text-start transition-all cursor-pointer flex items-center justify-between ${
                      printMode === "direct_bt"
                        ? "bg-teal-500/20 border-teal-400 text-white shadow-lg shadow-teal-950/50"
                        : "bg-[#0f2938] border-teal-500/20 text-neutral-300 hover:border-teal-500/40"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Bluetooth className={printMode === "direct_bt" ? "text-teal-300" : "text-neutral-400"} size={20} />
                      <div>
                        <div className="text-xs font-black">{isRtl ? "طباعة البلوتوث المباشرة (Direct Bluetooth ESC/POS)" : "Direct Bluetooth ESC/POS"}</div>
                        <div className="text-[10px] text-neutral-400">{isRtl ? "يرسل إشارة الطباعة مباشرة للطابعة المقترنة بدون فتح نوافذ خارجية" : "Transmits ESC/POS binary directly to paired Bluetooth printer"}</div>
                      </div>
                    </div>
                    {printMode === "direct_bt" && <CheckCircle size={18} className="text-teal-400 shrink-0" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleModeChange("rawbt_app")}
                    className={`p-3.5 rounded-2xl border text-start transition-all cursor-pointer flex items-center justify-between ${
                      printMode === "rawbt_app"
                        ? "bg-teal-500/20 border-teal-400 text-white shadow-lg shadow-teal-950/50"
                        : "bg-[#0f2938] border-teal-500/20 text-neutral-300 hover:border-teal-500/40"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Smartphone className={printMode === "rawbt_app" ? "text-teal-300" : "text-neutral-400"} size={20} />
                      <div>
                        <div className="text-xs font-black">{isRtl ? "تطبيق الطباعة الخارجي (RawBT / Bluetooth Driver)" : "External App (RawBT Driver)"}</div>
                        <div className="text-[10px] text-neutral-400">{isRtl ? "يرسل الفاتورة عبر تطبيق RawBT أو تطبيق طابعة البلوتوث المفضل لديك" : "Dispatches print job via Android RawBT or Bluetooth printer app"}</div>
                      </div>
                    </div>
                    {printMode === "rawbt_app" && <CheckCircle size={18} className="text-teal-400 shrink-0" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleModeChange("system")}
                    className={`p-3.5 rounded-2xl border text-start transition-all cursor-pointer flex items-center justify-between ${
                      printMode === "system"
                        ? "bg-teal-500/20 border-teal-400 text-white shadow-lg shadow-teal-950/50"
                        : "bg-[#0f2938] border-teal-500/20 text-neutral-300 hover:border-teal-500/40"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Printer className={printMode === "system" ? "text-teal-300" : "text-neutral-400"} size={20} />
                      <div>
                        <div className="text-xs font-black">{isRtl ? "مربع طباعة النظام القياسي (System Window)" : "Standard System Dialog"}</div>
                        <div className="text-[10px] text-neutral-400">{isRtl ? "استخدام نافذة معاينة وطباعة المتصفح أو النظام التقليدية" : "Opens standard browser print dialog window"}</div>
                      </div>
                    </div>
                    {printMode === "system" && <CheckCircle size={18} className="text-teal-400 shrink-0" />}
                  </button>
                </div>
              </div>

              {/* Bluetooth Device Management Section */}
              <div className="space-y-3 bg-[#0d2330] border border-teal-500/30 rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-teal-200 flex items-center gap-2">
                    <Bluetooth size={16} />
                    <span>{isRtl ? "الجهاز / الطابعة المقترنة حالياً:" : "Currently Paired Device:"}</span>
                  </h4>

                  {savedDevice && (
                    <button
                      type="button"
                      onClick={handleForgetDevice}
                      className="text-[10px] text-red-400 hover:text-red-300 flex items-center gap-1 font-bold cursor-pointer"
                    >
                      <Trash2 size={12} />
                      <span>{isRtl ? "إلغاء الاقتران" : "Forget"}</span>
                    </button>
                  )}
                </div>

                {savedDevice ? (
                  <div className="p-3 bg-teal-500/10 border border-teal-400/30 rounded-xl flex items-center justify-between">
                    <div className="space-y-0.5">
                      <div className="text-xs font-black text-teal-100">{savedDevice.name}</div>
                      <div className="text-[10px] font-mono text-teal-400">ID: {savedDevice.id}</div>
                      <div className="text-[10px] text-teal-300 font-medium">
                        {savedDevice.isGattConnected 
                          ? (isRtl ? "✅ متصل فعلياً وجاهز للطباعة" : "✅ Actively Connected & Ready")
                          : (isRtl ? "⚡ مقترن في الذاكرة (جاهز للإرسال)" : "⚡ Paired in Memory")}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2.5 h-2.5 rounded-full ${savedDevice.isGattConnected ? "bg-emerald-400 animate-ping" : "bg-teal-400"}`} />
                      <span className="text-[10px] font-black text-teal-200">{isRtl ? "مقترن" : "Paired"}</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-black/20 rounded-xl text-center space-y-2 border border-dashed border-teal-500/20">
                    <p className="text-xs text-neutral-400 font-semibold">
                      {isRtl ? "لم يتم اقتران أي طابعة أو جهاز بلوتوث بعد. اضغط على الزر أدناه لبدء الاقتران." : "No Bluetooth device paired yet. Click below to pair."}
                    </p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleScan("printer")}
                    disabled={isScanning}
                    className="flex-1 py-3 px-4 bg-gradient-to-r from-[#0da19c] to-teal-700 hover:brightness-110 disabled:opacity-50 text-white font-black text-xs rounded-xl shadow-md cursor-pointer flex items-center justify-center gap-2 active:scale-95 transition-all"
                  >
                    <RefreshCw size={14} className={isScanning ? "animate-spin" : ""} />
                    <span>{isScanning ? (isRtl ? "جاري البحث..." : "Scanning...") : (isRtl ? "🔍 إقران طابعة بلوتوث جديدة" : "Pair Bluetooth Printer")}</span>
                  </button>

                  {savedDevice && (
                    <button
                      type="button"
                      onClick={handleTestPrint}
                      disabled={isTesting}
                      className="py-3 px-4 bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/40 text-teal-200 font-black text-xs rounded-xl shadow-md cursor-pointer flex items-center justify-center gap-2 active:scale-95 transition-all"
                    >
                      <Printer size={14} />
                      <span>{isTesting ? (isRtl ? "جاري الطباعة..." : "Printing...") : (isRtl ? "🖨️ طباعة تجريبية" : "Test Print")}</span>
                    </button>
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === "scale" && (
            <div className="space-y-4">
              {/* Scale Connection Status & LCD */}
              <div className="p-4 bg-[#0d2330] border border-emerald-500/30 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-300 font-black text-xs">
                    <Scale size={16} />
                    <span>{isRtl ? "الميزان الإلكتروني الذكي (كاشير وسوبرماركت):" : "Smart Digital Scale Terminal:"}</span>
                  </div>
                  {isScaleConnected && (
                    <button
                      type="button"
                      onClick={async () => {
                        await scaleManager.disconnect();
                        setStatusMsg({
                          type: "info",
                          text: isRtl ? "تم فصل الميزان الإلكتروني." : "Digital scale disconnected."
                        });
                      }}
                      className="text-[10px] text-red-400 hover:text-red-300 flex items-center gap-1 font-bold cursor-pointer"
                    >
                      <Unlink size={12} />
                      <span>{isRtl ? "فصل الميزان" : "Disconnect"}</span>
                    </button>
                  )}
                </div>

                {/* Live Scale Weight Screen */}
                <div className="bg-black/40 border border-emerald-500/40 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-emerald-400 font-bold mb-1">
                      {isScaleConnected ? (
                        <span className="flex items-center gap-1.5 text-emerald-300">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                          <span>{isRtl ? `متصل: ${scaleDeviceName || "ميزان كاشير"}` : `Connected: ${scaleDeviceName || "Scale"}`}</span>
                        </span>
                      ) : (
                        <span className="text-neutral-400">{isRtl ? "الميزان غير متصل حالياً" : "Scale Not Connected"}</span>
                      )}
                    </div>
                    <div className="text-3xl font-black font-mono text-emerald-400 tracking-wider">
                      {scaleReading.weightKg.toFixed(3)} <span className="text-sm font-sans">{isRtl ? "كجم" : "KG"}</span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                      scaleReading.isStable ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40" : "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                    }`}>
                      {scaleReading.isStable ? (isRtl ? "وزن مستقر ✓" : "Stable ✓") : (isRtl ? "جاري القياس..." : "Weighing...")}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={async () => {
                          await scaleManager.sendTareCommand();
                        }}
                        className="px-2 py-1 bg-white/10 hover:bg-white/20 text-neutral-200 rounded text-[9px] font-bold cursor-pointer"
                        title={isRtl ? "تصفير وزن الوعاء أو الطبق (Tare)" : "Tare"}
                      >
                        {isRtl ? "تصفير الوعاء (Tare)" : "Tare"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await scaleManager.sendZeroCommand();
                        }}
                        className="px-2 py-1 bg-white/10 hover:bg-white/20 text-neutral-200 rounded text-[9px] font-bold cursor-pointer"
                        title={isRtl ? "تصفير الشاشة (Zero)" : "Zero"}
                      >
                        {isRtl ? "تصفير (Zero)" : "Zero"}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Connection Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={async () => {
                      setIsConnectingScale(true);
                      setStatusMsg(null);
                      try {
                        const res = await scaleManager.connectSerial(scaleBaudRate);
                        if (res.success) {
                          setStatusMsg({
                            type: "success",
                            text: isRtl ? "✓ تم ربط ميزان كابل USB / COM بنجاح!" : "✓ USB / COM scale linked successfully!"
                          });
                        } else {
                          setStatusMsg({
                            type: "error",
                            text: res.message
                          });
                        }
                      } catch (err: any) {
                        setStatusMsg({
                          type: "error",
                          text: err.message || "خطأ أثناء ربط ميزان USB"
                        });
                      } finally {
                        setIsConnectingScale(false);
                      }
                    }}
                    disabled={isConnectingScale}
                    className="py-3 px-4 bg-gradient-to-r from-emerald-600 to-teal-700 hover:brightness-110 disabled:opacity-50 text-white font-black text-xs rounded-xl shadow-md cursor-pointer flex items-center justify-center gap-2 active:scale-95 transition-all"
                  >
                    <Usb size={14} />
                    <span>{isConnectingScale ? (isRtl ? "جاري الاتصال..." : "Connecting...") : (isRtl ? "🔌 ربط ميزان كابل USB / COM" : "Connect USB/COM Scale")}</span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      setIsConnectingScale(true);
                      setStatusMsg(null);
                      try {
                        const res = await scaleManager.connectBluetooth();
                        if (res.success) {
                          setStatusMsg({
                            type: "success",
                            text: isRtl ? "✓ تم اقتران ميزان البلوتوث بنجاح!" : "✓ Bluetooth scale connected successfully!"
                          });
                        } else {
                          setStatusMsg({
                            type: "error",
                            text: res.message
                          });
                        }
                      } catch (err: any) {
                        setStatusMsg({
                          type: "error",
                          text: err.message || "خطأ أثناء اقتران ميزان البلوتوث"
                        });
                      } finally {
                        setIsConnectingScale(false);
                      }
                    }}
                    disabled={isConnectingScale}
                    className="py-3 px-4 bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/40 text-teal-200 font-black text-xs rounded-xl shadow-md cursor-pointer flex items-center justify-center gap-2 active:scale-95 transition-all"
                  >
                    <Bluetooth size={14} />
                    <span>{isConnectingScale ? (isRtl ? "جاري الاقتران..." : "Searching...") : (isRtl ? "📶 ربط ميزان بلوتوث لاسلكي" : "Connect Bluetooth Scale")}</span>
                  </button>
                </div>
              </div>

              {/* Hardware Guide & Protocols */}
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl space-y-1.5 text-[11px] text-emerald-200">
                <div className="flex items-center gap-1.5 font-bold">
                  <HelpCircle size={14} className="text-emerald-400" />
                  <span>{isRtl ? "الموازين المدعومة وأعلى معايير الأكواد:" : "Supported Scales & Standards:"}</span>
                </div>
                <ul className="list-disc list-inside text-[10px] text-neutral-300 space-y-1">
                  <li>{isRtl ? "يدعم جميع موازين الكاشير USB و RS232 Serial (مثل CAS, Mettler Toledo, Dibal, DIGI, الرائدة، التيسير وغيرها)." : "Supports all USB/RS232 cash register scales (CAS, Mettler Toledo, Dibal, DIGI, etc.)."}</li>
                  <li>{isRtl ? "يدعم قراءة باركود الميزان المطبوع EAN-13 العالمي التلقائي (البادئات 20 إلى 29 للأوزان والأسعار) مع خانة التدقيق Checksum." : "Supports EAN-13 GS1 scale barcodes with automatic PLU & weight/price extraction."}</li>
                  <li>{isRtl ? "في شاشة نقطة البيع (POS)، الضغط على أي صنف موزون يفتح شاشة قراءة الوزن التلقائية وإضافته للسلة فور استقرار الوزن." : "In POS, selecting any weighted item automatically pulls the weight and adds to the cart."}</li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === "external_devices" && (
            <div className="space-y-4">
              <div className="p-4 bg-[#0d2330] border border-teal-500/30 rounded-2xl space-y-3">
                <div className="flex items-center gap-2 text-teal-300 font-black text-xs">
                  <Share2 size={16} />
                  <span>{isRtl ? "إرسال الفواتير بالبلوتوث للأجهزة والهواتف المجاورة:" : "Send Invoices via Bluetooth to Nearby Devices:"}</span>
                </div>
                <p className="text-[11px] text-neutral-300 leading-relaxed">
                  {isRtl 
                    ? "يمكنك إرسال الفاتورة الرقمية بالكامل إلى هواتف العملاء أو أجهزة التابلت والكمبيوتر الخارجية عبر البلوتوث المباشر (Direct Bluetooth Transfer أو Nearby Share)."
                    : "You can transmit formatted e-invoices directly to customer phones, tablets, or other POS terminals via Bluetooth or Nearby Share."}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleScan("external_device")}
                    disabled={isScanning}
                    className="py-3 px-4 bg-gradient-to-r from-teal-600 to-[#0891b2] hover:brightness-110 disabled:opacity-50 text-white font-black text-xs rounded-xl shadow-md cursor-pointer flex items-center justify-center gap-2 active:scale-95 transition-all"
                  >
                    <Bluetooth size={14} />
                    <span>{isScanning ? (isRtl ? "جاري البحث..." : "Searching...") : (isRtl ? "🔍 إقران جهاز بلوتوث خارجي" : "Pair External Device")}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleTestShareExternal}
                    disabled={isTesting}
                    className="py-3 px-4 bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/40 text-teal-200 font-black text-xs rounded-xl shadow-md cursor-pointer flex items-center justify-center gap-2 active:scale-95 transition-all"
                  >
                    <Share2 size={14} />
                    <span>{isTesting ? (isRtl ? "جاري الإرسال..." : "Sending...") : (isRtl ? "📤 تجربة إرسال فاتورة بالبلوتوث" : "Test Bluetooth Dispatch")}</span>
                  </button>
                </div>
              </div>

              {/* Pair Information */}
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-1.5 text-[11px] text-amber-200">
                <div className="flex items-center gap-1.5 font-bold">
                  <HelpCircle size={14} className="text-amber-400" />
                  <span>{isRtl ? "إرشادات ضمان نجاح ربط البلوتوث:" : "Tips for successful Bluetooth connection:"}</span>
                </div>
                <ul className="list-disc list-inside text-[10px] text-neutral-300 space-y-1">
                  <li>{isRtl ? "تأكد من تشغيل البلوتوث في الهاتف أو الجهاز وجعله مرئياً." : "Ensure Bluetooth is enabled and visible on both devices."}</li>
                  <li>{isRtl ? "تأكد من إعطاء إذن الموقع والأجهزة المجاورة (Location & Nearby Devices) للتطبيق أو المتصفح." : "Grant Nearby Devices & Location permissions to the app/browser."}</li>
                  <li>{isRtl ? "إذا كانت الطابعة لا تظهر، أعد تشغيل الطابعة واضغط على زر البحث مجدداً." : "If printer doesn't appear, restart it and click scan again."}</li>
                </ul>
              </div>
            </div>
          )}

          {/* Status Alert feedback */}
          {statusMsg && (
            <div className={`p-3.5 rounded-xl border text-xs font-bold space-y-2.5 ${
              statusMsg.type === "success" 
                ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-200" 
                : statusMsg.type === "error"
                ? "bg-red-500/20 border-red-500/40 text-red-200"
                : "bg-teal-500/20 border-teal-500/40 text-teal-200 animate-pulse"
            }`}>
              <div className="flex items-start gap-2.5">
                {statusMsg.type === "error" ? <AlertCircle size={18} className="shrink-0 text-red-400 mt-0.5" /> : <CheckCircle size={18} className="shrink-0 text-emerald-400 mt-0.5" />}
                <span className="leading-relaxed">{statusMsg.text}</span>
              </div>

              {/* Quick Actions for permissions policy in preview/iframe */}
              {statusMsg.type === "error" && (statusMsg.text.includes("سياسة الأمان") || statusMsg.text.includes("Permissions Policy") || isRunningInIframe()) && (
                <div className="flex flex-wrap gap-2 pt-1 border-t border-red-500/20">
                  <button
                    type="button"
                    onClick={() => {
                      handleModeChange("rawbt_app");
                      setStatusMsg({
                        type: "success",
                        text: isRtl ? "✓ تم تحويل طريقة الطباعة إلى (تطبيق الطباعة الخارجي RawBT) بنجاح." : "✓ Print method switched to External RawBT App."
                      });
                    }}
                    className="py-1.5 px-3 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-[11px] font-black cursor-pointer flex items-center gap-1.5 transition-all"
                  >
                    <Smartphone size={13} />
                    <span>{isRtl ? "التحويل لنمط تطبيق RawBT المباشر" : "Switch to RawBT Mode"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      try {
                        window.open(window.location.href, "_blank");
                      } catch (e) {}
                    }}
                    className="py-1.5 px-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-lg text-[11px] font-bold cursor-pointer flex items-center gap-1.5 border border-neutral-600"
                  >
                    <ExternalLink size={13} />
                    <span>{isRtl ? "فتح في نافذة متصفح مستقلة" : "Open in Standalone Tab"}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-black/30 border-t border-teal-500/20 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-6 bg-teal-500/20 hover:bg-teal-500/30 text-teal-200 rounded-xl text-xs font-black cursor-pointer border border-teal-500/30"
          >
            {isRtl ? "حفظ وإغلاق" : "Save & Close"}
          </button>
        </div>
      </div>
    </div>
  );
};

