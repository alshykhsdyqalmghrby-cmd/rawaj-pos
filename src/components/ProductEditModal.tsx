/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, memo } from "react";
import { 
  PlusCircle, 
  X, 
  QrCode, 
  Camera, 
  Scale, 
  Sparkles, 
  Calendar, 
  AlertCircle,
  Tag,
  Check
} from "lucide-react";
import { Html5Qrcode } from "html5-qrcode";
import { Product, TaxClass, normalizeBarcode } from "../types";

const PRESET_EMOJIS = [
  "☕", "🥐", "🥤", "🍦", "🍔", "🍕", "🍰", "🥞", "🍩", "🥗", 
  "🍟", "🥩", "🧃", "🍵", "🧊", "🍪", "🍎", "🛒", "📦", "👔", 
  "👟", "🔌", "📱", "💻", "🔑", "🎁", "🔋", "💡", "🧴", "💊", 
  "🍽️", "🍧", "🥖", "🍖"
];

const QUICK_CATEGORY_PRESETS = [
  "عام", "مشروبات", "وجبات", "حلويات", "خضار وفواكه", "لحوم ودواجن", "بقالة", "محامص وبن", "مخبوزات", "ألبان وأجبان", "إلكترونيات", "عطور وتجميل"
];

interface ProductEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  onSave: (id: number | null, data: Partial<Product>) => void;
  taxClasses: TaxClass[];
  defaultTaxRate: number;
  lowStockAlertLimit: number;
  existingCategories: string[];
  currentLang?: string;
  t: Record<string, string>;
}

export const ProductEditModal: React.FC<ProductEditModalProps> = memo(({
  isOpen,
  onClose,
  product,
  onSave,
  taxClasses,
  defaultTaxRate,
  lowStockAlertLimit,
  existingCategories = [],
  currentLang = "ar",
  t
}) => {
  // Completely isolated form state - zero parent re-renders when typing!
  const [formName, setFormName] = useState("");
  const [formBarcode, setFormBarcode] = useState("");
  const [formCategory, setFormCategory] = useState("");
  const [formEmoji, setFormEmoji] = useState("📦");
  const [formPrice, setFormPrice] = useState("");
  const [formCost, setFormCost] = useState("");
  const [formQty, setFormQty] = useState("");
  const [formMinQty, setFormMinQty] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formProductionDate, setFormProductionDate] = useState("");
  const [formExpiryDate, setFormExpiryDate] = useState("");
  const [formAlertBeforeDays, setFormAlertBeforeDays] = useState("30");
  const [formTaxClassId, setFormTaxClassId] = useState("");
  const [formCustomTaxRate, setFormCustomTaxRate] = useState("15");
  const [formIsWeighted, setFormIsWeighted] = useState(false);
  const [formUnit, setFormUnit] = useState<"piece" | "kg" | "g">("piece");
  const [showEmojiSelector, setShowEmojiSelector] = useState(false);

  // Camera scanner states
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  // Populate fields when opened or product changes
  useEffect(() => {
    if (!isOpen) return;

    if (product) {
      setFormName(product.name || "");
      setFormBarcode(product.barcode || "");
      setFormCategory(product.category || (currentLang === "ar" ? "عام" : "General"));
      setFormEmoji(product.emoji || "📦");
      setFormPrice(String(product.price ?? ""));
      setFormCost(String(product.cost ?? ""));
      setFormQty(String(product.qty ?? ""));
      setFormMinQty(String(product.minQty ?? lowStockAlertLimit));
      setFormDesc(product.desc || "");
      setFormProductionDate(product.productionDate || "");
      setFormExpiryDate(product.expiryDate || "");
      setFormAlertBeforeDays(String(product.alertBeforeDays ?? 30));
      setFormTaxClassId(product.taxClassId || "");
      setFormCustomTaxRate(String(product.taxRate ?? 15));
      setFormIsWeighted(!!product.isWeighted);
      setFormUnit(product.unit || (product.isWeighted ? "kg" : "piece"));
    } else {
      setFormName("");
      setFormBarcode(String(Date.now()).slice(-8));
      setFormCategory(currentLang === "ar" ? "عام" : "General");
      setFormEmoji("📦");
      setFormPrice("");
      setFormCost("");
      setFormQty("10");
      setFormMinQty(String(lowStockAlertLimit));
      setFormDesc("");
      setFormProductionDate("");
      setFormExpiryDate("");
      setFormAlertBeforeDays("30");
      setFormTaxClassId("");
      setFormCustomTaxRate("15");
      setFormIsWeighted(false);
      setFormUnit("piece");
    }
    setShowEmojiSelector(false);
    setIsCameraOpen(false);
  }, [isOpen, product, lowStockAlertLimit, currentLang]);

  // Combined category suggestions: existing categories + presets
  const categorySuggestions = React.useMemo(() => {
    const set = new Set([...existingCategories, ...QUICK_CATEGORY_PRESETS]);
    return Array.from(set).filter(c => c && c.trim().length > 0);
  }, [existingCategories]);

  // Clean camera scanner lifecycle
  useEffect(() => {
    let cancelled = false;

    if (isCameraOpen) {
      const timer = setTimeout(async () => {
        try {
          const container = document.getElementById("reader-container-product-modal");
          if (!container || cancelled) return;

          if (scannerRef.current) {
            try {
              await scannerRef.current.stop();
              scannerRef.current.clear();
            } catch (_) {}
          }
          container.innerHTML = "";

          const scanner = new Html5Qrcode("reader-container-product-modal");
          scannerRef.current = scanner;

          await scanner.start(
            { facingMode: "environment" },
            { fps: 15, qrbox: (w, h) => ({ width: Math.min(w * 0.8, 280), height: Math.min(h * 0.45, 140) }) },
            (text) => {
              const clean = normalizeBarcode(text);
              if (clean) {
                setFormBarcode(clean);
                setIsCameraOpen(false);
                try { if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(35); } catch (_) {}
              }
            },
            () => {}
          );
        } catch (err: any) {
          console.warn("[ProductEditModal] Camera error:", err);
          if (!cancelled) {
            setCameraError(currentLang === "ar" ? "تعذر تشغيل الكاميرا" : "Camera failed");
          }
        }
      }, 250);

      return () => {
        cancelled = true;
        clearTimeout(timer);
        if (scannerRef.current) {
          try {
            scannerRef.current.stop().then(() => scannerRef.current?.clear()).catch(() => {});
          } catch (_) {}
        }
      };
    }
  }, [isCameraOpen, currentLang]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const priceNum = parseFloat(formPrice);
    if (isNaN(priceNum) || priceNum < 0) {
      alert(currentLang === "ar" ? "الرجاء إدخال سعر بيع صحيح!" : "Please enter a valid price!");
      return;
    }

    const costNum = parseFloat(formCost);
    const qtyNum = parseFloat(formQty);
    const minQtyNum = parseFloat(formMinQty);
    const alertDaysNum = parseInt(formAlertBeforeDays, 10);

    const payload: Partial<Product> = {
      name: formName.trim(),
      barcode: formBarcode.trim() ? normalizeBarcode(formBarcode.trim()) : String(Date.now()),
      category: formCategory.trim() || (currentLang === "ar" ? "عام" : "General"),
      emoji: formEmoji.trim() || "📦",
      price: priceNum,
      cost: isNaN(costNum) ? 0 : costNum,
      qty: isNaN(qtyNum) ? 0 : qtyNum,
      minQty: isNaN(minQtyNum) ? lowStockAlertLimit : minQtyNum,
      desc: formDesc.trim(),
      productionDate: formProductionDate || undefined,
      expiryDate: formExpiryDate || undefined,
      alertBeforeDays: isNaN(alertDaysNum) ? 30 : alertDaysNum,
      taxClassId: formTaxClassId === "custom" ? undefined : (formTaxClassId || undefined),
      taxRate: formTaxClassId === "custom" ? parseFloat(formCustomTaxRate) : undefined,
      isWeighted: formIsWeighted,
      unit: formIsWeighted ? formUnit : "piece"
    };

    onSave(product ? product.id : null, payload);
    onClose();
  };

  const isRtl = currentLang === "ar";

  return (
    <div className="fixed inset-0 z-[9920] bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in no-print select-none">
      <form 
        onSubmit={handleSubmit} 
        className="bg-white rounded-3xl w-full max-w-lg overflow-hidden flex flex-col shadow-2xl border border-slate-200 text-slate-900 my-auto"
        dir={isRtl ? "rtl" : "ltr"}
      >
        {/* Header */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-primary/20 text-brand-primary border border-brand-primary/30 flex items-center justify-center font-bold">
              <PlusCircle size={20} />
            </div>
            <div>
              <h3 className="font-black text-sm text-white">
                {product ? (t.modalEditTitle || "تعديل بيانات المنتج") : (t.modalAddTitle || "إضافة صنف جديد للمستودع")}
              </h3>
              <p className="text-[10px] text-slate-400">
                {isRtl ? "تسجيل بيانات الصنف والأسعار والأقسام بدون أي تعليق أو بطء" : "Ultra-fast product & category registry"}
              </p>
            </div>
          </div>
          <button 
            type="button" 
            onClick={onClose} 
            className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto text-xs bg-slate-50/50">
          
          {/* Product Name & Icon */}
          <div className="grid grid-cols-12 gap-2.5">
            <div className="col-span-9 space-y-1">
              <label className="text-[11px] font-black text-slate-700 block">
                {t.lblProductName || "اسم المنتج بالكامل *"}
              </label>
              <input
                type="text"
                required
                placeholder={t.phProductName || "مثال: قهوة كولومبية، طماطم بلدي..."}
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full bg-white border border-slate-300 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-900 outline-none transition-all shadow-2xs"
              />
            </div>

            <div className="col-span-3 space-y-1 relative">
              <label className="text-[11px] font-black text-slate-700 block text-center">
                {t.lblEmoji || "الأيقونة"}
              </label>
              <button
                type="button"
                onClick={() => setShowEmojiSelector(!showEmojiSelector)}
                className="w-full bg-white border border-slate-300 hover:border-brand-primary px-2 py-2 rounded-xl text-center text-xl text-slate-900 cursor-pointer shadow-2xs flex items-center justify-center transition-all h-[38px]"
              >
                {formEmoji || "📦"}
              </button>

              {showEmojiSelector && (
                <div className="absolute right-0 top-full mt-2 bg-white border border-slate-300 p-2.5 rounded-2xl shadow-2xl z-[9995] w-64 text-right">
                  <div className="flex justify-between items-center mb-1.5 border-b border-slate-200 pb-1">
                    <span className="text-[10px] text-slate-600 font-bold">{t.selectEmoji || "اختر أيقونة"}</span>
                    <button 
                      type="button" 
                      onClick={() => setShowEmojiSelector(false)} 
                      className="text-slate-500 hover:text-slate-900 text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100"
                    >
                      {t.close || "إغلاق"}
                    </button>
                  </div>
                  <div className="grid grid-cols-5 gap-1 max-h-36 overflow-y-auto p-1 bg-slate-50 rounded-xl">
                    {PRESET_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          setFormEmoji(emoji);
                          setShowEmojiSelector(false);
                        }}
                        className={`w-9 h-9 flex items-center justify-center text-lg rounded-lg hover:bg-slate-200 transition-all cursor-pointer ${formEmoji === emoji ? "bg-brand-primary/20 ring-2 ring-brand-primary" : ""}`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Category Input + Instant Quick Suggestions Pills */}
          <div className="space-y-1.5 bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-black text-slate-700 flex items-center gap-1.5">
                <Tag size={13} className="text-brand-primary" />
                <span>{t.lblCategory || "فئة التصنيف (القسم)"}</span>
              </label>
              <span className="text-[10px] text-slate-600 font-bold">
                {isRtl ? "اكتب أو اختر القسم بلمسة واحدة" : "Type or click suggestion"}
              </span>
            </div>

            <div className="relative">
              <input
                type="text"
                required
                list="category-suggestions-datalist"
                placeholder={t.phCategory || "مثال: مشروبات، خضار وفواكه، بقالة..."}
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 px-3 py-2 rounded-xl text-xs font-black text-slate-900 outline-none transition-all"
              />
              <datalist id="category-suggestions-datalist">
                {categorySuggestions.map(c => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            {/* Quick Pills for 1-Tap Category selection */}
            <div className="flex flex-wrap gap-1.5 pt-1 max-h-24 overflow-y-auto">
              {categorySuggestions.slice(0, 10).map((catName) => (
                <button
                  key={catName}
                  type="button"
                  onClick={() => setFormCategory(catName)}
                  className={`text-[10px] font-bold px-2 py-1 rounded-lg border transition-all cursor-pointer flex items-center gap-1 ${
                    formCategory === catName
                      ? "bg-brand-primary text-white border-brand-primary shadow-xs"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
                  }`}
                >
                  {formCategory === catName && <Check size={10} />}
                  <span>{catName}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Barcode & Fast Generator */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-black text-slate-700 flex items-center gap-1.5">
                <QrCode size={13} className="text-amber-600" />
                <span>{t.lblBarcode || "رقم الباركود (ID)"}</span>
              </label>
              <button
                type="button"
                onClick={() => setIsCameraOpen(!isCameraOpen)}
                className={`text-[10px] font-black px-2.5 py-1 rounded-lg border flex items-center gap-1 cursor-pointer transition-all ${
                  isCameraOpen
                    ? "bg-rose-100 text-rose-800 border-rose-300"
                    : "bg-amber-100 hover:bg-amber-200 text-amber-900 border-amber-300"
                }`}
              >
                <Camera size={12} />
                <span>{isCameraOpen ? (isRtl ? "إغلاق الكاميرا ✕" : "Close Camera") : (isRtl ? "مسح بالكاميرا 📷" : "Scan Camera")}</span>
              </button>
            </div>

            <div className="relative">
              <input
                type="text"
                placeholder="100001"
                value={formBarcode}
                onChange={(e) => setFormBarcode(e.target.value)}
                className="w-full bg-white border border-slate-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 px-3 py-2 rounded-xl text-xs font-mono font-black text-amber-800 outline-none shadow-2xs"
              />
              <button
                type="button"
                onClick={() => setFormBarcode(String(Date.now()).slice(-8))}
                className={`absolute top-1/2 -translate-y-1/2 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border border-slate-300 rounded-lg text-[9px] font-black transition-all cursor-pointer ${isRtl ? "left-1.5" : "right-1.5"}`}
              >
                ⚡ {isRtl ? "توليد كود" : "Generate"}
              </button>
            </div>

            {isCameraOpen && (
              <div className="bg-slate-900 rounded-2xl p-3 border border-amber-500/50 space-y-2 mt-2">
                <div id="reader-container-product-modal" className="w-full aspect-video max-h-44 rounded-xl overflow-hidden bg-black" />
                <p className="text-[10px] text-amber-300 text-center font-bold">
                  {isRtl ? "وجه الكاميرا نحو باركود الصنف لتعبئته تلقائياً" : "Point camera at barcode"}
                </p>
              </div>
            )}
          </div>

          {/* Price & Cost */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] font-black text-slate-700 block">
                {formIsWeighted 
                  ? (isRtl ? "سعر الكيلو (كجم) *" : "Price per KG *")
                  : (t.lblPrice || "سعر البيع *")}
              </label>
              <input
                type="number"
                step="any"
                required
                placeholder="0.00"
                value={formPrice}
                onChange={(e) => setFormPrice(e.target.value)}
                className="w-full bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 px-3 py-2 rounded-xl text-xs text-slate-900 font-mono font-black shadow-2xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-black text-slate-700 block">
                {t.lblCost || "تكلفة الشراء الأصلية"}
              </label>
              <input
                type="number"
                step="any"
                placeholder="0.00"
                value={formCost}
                onChange={(e) => setFormCost(e.target.value)}
                className="w-full bg-white border border-slate-300 focus:border-slate-500 px-3 py-2 rounded-xl text-xs text-slate-900 font-mono font-bold shadow-2xs"
              />
            </div>
          </div>

          {/* Scale & Weighing Options Toggle */}
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black text-amber-900 flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={formIsWeighted} 
                  onChange={(e) => {
                    setFormIsWeighted(e.target.checked);
                    if (e.target.checked && formUnit === "piece") {
                      setFormUnit("kg");
                    }
                  }}
                  className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500 cursor-pointer"
                />
                <Scale size={15} className="text-amber-700" />
                <span>{isRtl ? "صنف يباع بالوزن (ميزان إلكتروني / كيلو)" : "Weighted product (Digital Scale / KG)"}</span>
              </label>
              {formIsWeighted && (
                <span className="text-[9px] font-black bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full">
                  ⚖️ {isRtl ? "مُفعّل للميزان" : "Scale Enabled"}
                </span>
              )}
            </div>

            {formIsWeighted && (
              <div className="pt-2 border-t border-amber-200 flex items-center gap-2 text-xs">
                <span className="text-slate-700 font-bold">{isRtl ? "وحدة الوزن:" : "Unit:"}</span>
                <button
                  type="button"
                  onClick={() => setFormUnit("kg")}
                  className={`px-3 py-1 rounded-lg font-bold text-[11px] cursor-pointer transition-all ${
                    formUnit === "kg" 
                      ? "bg-amber-600 text-white font-black shadow-xs" 
                      : "bg-white text-slate-700 border border-slate-300"
                  }`}
                >
                  {isRtl ? "كيلوجرام (كجم)" : "Kilogram (kg)"}
                </button>
                <button
                  type="button"
                  onClick={() => setFormUnit("g")}
                  className={`px-3 py-1 rounded-lg font-bold text-[11px] cursor-pointer transition-all ${
                    formUnit === "g" 
                      ? "bg-amber-600 text-white font-black shadow-xs" 
                      : "bg-white text-slate-700 border border-slate-300"
                  }`}
                >
                  {isRtl ? "جرام (g)" : "Gram (g)"}
                </button>
              </div>
            )}
          </div>

          {/* Stock Quantities & Limits */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] font-black text-slate-700 block">
                {t.lblQty || "الكمية المتوفرة حالياً"}
              </label>
              <input
                type="number"
                step="any"
                placeholder="10"
                value={formQty}
                onChange={(e) => setFormQty(e.target.value)}
                className="w-full bg-white border border-slate-300 focus:border-brand-primary px-3 py-2 rounded-xl text-xs text-slate-900 font-mono font-bold shadow-2xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-black text-slate-700 block">
                {t.lblMinQty || "حد تنبيه انخفاض المخزون"}
              </label>
              <input
                type="number"
                step="any"
                placeholder="5"
                value={formMinQty}
                onChange={(e) => setFormMinQty(e.target.value)}
                className="w-full bg-white border border-slate-300 focus:border-slate-500 px-3 py-2 rounded-xl text-xs text-slate-900 font-mono shadow-2xs"
              />
            </div>
          </div>

          {/* Tax Classification */}
          <div className="space-y-1">
            <label className="text-[11px] font-black text-slate-700 block">
              {t.lblTaxClass || "الفئة الضريبية المعتمدة"}
            </label>
            <select
              value={formTaxClassId}
              onChange={(e) => setFormTaxClassId(e.target.value)}
              className="w-full bg-white border border-slate-300 focus:border-brand-primary px-3 py-2 rounded-xl text-xs font-bold text-slate-900 outline-none cursor-pointer shadow-2xs"
            >
              <option value="">{t.default || "افتراضي"} ({defaultTaxRate}%)</option>
              {taxClasses.map((tc) => (
                <option key={tc.id} value={tc.id}>{tc.name} ({tc.rate}%)</option>
              ))}
              <option value="custom">{t.customTaxOption || "أخرى (نسبة مخصصة %)"}</option>
            </select>
          </div>

          {/* Expiry and Production Dates */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] font-black text-slate-700 block">
                {t.lblProductionDate || "تاريخ الإنتاج"}
              </label>
              <input
                type="date"
                value={formProductionDate}
                onChange={(e) => setFormProductionDate(e.target.value)}
                className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-900 font-bold shadow-2xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-black text-slate-700 block">
                {t.lblExpiryDate || "تاريخ الانتهاء 📅"}
              </label>
              <input
                type="date"
                value={formExpiryDate}
                onChange={(e) => setFormExpiryDate(e.target.value)}
                className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-900 font-bold shadow-2xs"
              />
            </div>
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="p-4 bg-slate-100 border-t border-slate-200 flex justify-between items-center">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-xl transition-all cursor-pointer"
          >
            {t.btnCancel || "إلغاء"}
          </button>

          <button
            type="submit"
            className="px-6 py-2.5 bg-brand-primary hover:bg-brand-primary/90 text-white text-xs font-black rounded-xl transition-all shadow-md cursor-pointer flex items-center gap-1.5"
          >
            <span>{t.btnSave || "💾 حفظ الصنف والمزامنة"}</span>
          </button>
        </div>
      </form>
    </div>
  );
});
