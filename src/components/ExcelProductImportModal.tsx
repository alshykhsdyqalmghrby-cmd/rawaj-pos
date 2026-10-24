/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from "react";
import { 
  X, 
  FileSpreadsheet, 
  Upload, 
  Download, 
  CheckCircle2, 
  AlertTriangle, 
  Boxes, 
  Coins, 
  Sparkles, 
  Layers, 
  RefreshCw,
  Info
} from "lucide-react";
import { Product } from "../types";
import { 
  parseProductsFromExcel, 
  downloadProductExcelTemplate, 
  ParsedExcelResult 
} from "../utils/excelManager";
import { LanguageCode } from "../translations";

interface ExcelProductImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingProducts: Product[];
  onImportComplete: (importedProducts: Product[], mode: "merge" | "replace") => void;
  currency: string;
  currentLang: LanguageCode;
}

export const ExcelProductImportModal: React.FC<ExcelProductImportModalProps> = ({
  isOpen,
  onClose,
  existingProducts,
  onImportComplete,
  currency,
  currentLang
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parseResult, setParseResult] = useState<ParsedExcelResult | null>(null);
  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setErrorMsg(null);
    setIsParsing(true);

    try {
      const buffer = await selectedFile.arrayBuffer();
      // Calculate starting ID
      const maxExistingId = existingProducts.reduce((max, p) => Math.max(max, p.id || 0), 0);
      const startId = importMode === "merge" ? maxExistingId + 1 : 1;

      const result = await parseProductsFromExcel(buffer, startId);
      if (!result.success || result.products.length === 0) {
        setErrorMsg(result.errors[0] || "تعذر قراءة أية منتجات صالحة من الملف. تأكد من وجود عمود [اسم المنتج] و [سعر البيع].");
        setParseResult(null);
      } else {
        setParseResult(result);
      }
    } catch (err: any) {
      console.error("Excel parse error:", err);
      setErrorMsg("حدث خطأ أثناء قراءة ملف الإكسل. يرجى التأكد من أن صيغة الملف .xlsx أو .xls أو .csv صحيحة.");
      setParseResult(null);
    } finally {
      setIsParsing(false);
    }
  };

  const handleConfirmImport = () => {
    if (!parseResult || parseResult.products.length === 0) return;

    onImportComplete(parseResult.products, importMode);
    
    // Play success chime
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.1); // E5
      osc.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.2); // G5
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.35);
    } catch (_) {}

    onClose();
  };

  const handleDownloadTemplate = () => {
    downloadProductExcelTemplate(currency);
  };

  return (
    <div 
      className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 overflow-y-auto animate-fade-in"
      dir={currentLang === "ar" ? "rtl" : "ltr"}
    >
      <div className="bg-white border-2 border-emerald-500/50 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col text-slate-800 my-auto">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 p-5 text-white flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white text-2xl shadow-inner shrink-0">
              <FileSpreadsheet size={26} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black tracking-wide">
                  {currentLang === "ar" ? "استيراد كتالوج المنتجات بملف إكسل (Excel)" : "Bulk Import Products from Excel"}
                </h3>
                <span className="bg-amber-400 text-slate-950 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  يدعم 1000+ صنف ⚡
                </span>
              </div>
              <p className="text-xs text-emerald-100 font-semibold mt-0.5">
                {currentLang === "ar"
                  ? "تعبئة سريعة وشاملة لأصناف المتجر وأسعارها وكمياتها بضغطة زر واحدة بدون إدخال يدوي مجهد."
                  : "Effortlessly import hundreds of products with prices, cost, barcodes and stock in seconds."}
              </p>
            </div>
          </div>

          <button 
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          
          {/* Download Ready Template Action Banner */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-right">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                <Download size={20} />
              </div>
              <div>
                <h4 className="text-sm font-black text-emerald-950">
                  {currentLang === "ar" ? "ليس لديك ملف إكسل مسبقاً؟ حمّل النموذج الجاهز مجاناً" : "Don't have an Excel file? Download free starter template"}
                </h4>
                <p className="text-xs text-emerald-800 font-medium leading-relaxed mt-0.5">
                  {currentLang === "ar"
                    ? "نموذج إكسل رسمي (.xlsx) يحتوي على الأعمدة مرتبة باللغتين مع أمثلة عملية جاهزة (الاسم، السعر، التكلفة، المخزون، الباركود)."
                    : "Official pre-configured template with ready columns and samples for quick population."}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0 active:scale-95"
            >
              <Download size={15} />
              <span>{currentLang === "ar" ? "تحميل نموذج إكسل جاهز (.xlsx)" : "Download Excel Template"}</span>
            </button>
          </div>

          {/* Upload Area */}
          <div className="space-y-3">
            <input 
              ref={fileInputRef}
              type="file"
              accept=".xlsx, .xls, .csv"
              onChange={handleFileChange}
              className="hidden"
            />

            <div 
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-3xl p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 ${
                file 
                  ? "border-emerald-500 bg-emerald-50/50 hover:bg-emerald-50" 
                  : "border-slate-300 hover:border-emerald-500 hover:bg-slate-50"
              }`}
            >
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-sm ${
                file ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"
              }`}>
                {isParsing ? <RefreshCw size={28} className="animate-spin text-emerald-600" /> : <Upload size={28} />}
              </div>

              <div>
                <h4 className="text-sm font-black text-slate-900">
                  {file ? file.name : (currentLang === "ar" ? "اضغط هنا لاختيار ملف الإكسل من جهازك أو اسحبه إلى هنا" : "Click to select or drag & drop Excel file")}
                </h4>
                <p className="text-xs text-slate-500 font-medium mt-1">
                  {file 
                    ? `${(file.size / 1024).toFixed(1)} كيلوبايت - اضغط لاختيار ملف آخر` 
                    : (currentLang === "ar" ? "يدعم صيغ Microsoft Excel (.xlsx, .xls) وملفات CSV النصية" : "Supports .xlsx, .xls, and .csv files")}
                </p>
              </div>

              {!file && (
                <button
                  type="button"
                  className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-black rounded-xl shadow-sm cursor-pointer"
                >
                  {currentLang === "ar" ? "تصفح الملفات على جهازك 📁" : "Browse Files"}
                </button>
              )}
            </div>
          </div>

          {/* Error Message Alert */}
          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3 text-xs font-bold leading-relaxed">
              <AlertTriangle size={18} className="text-rose-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-sm mb-0.5">{currentLang === "ar" ? "تنبيه أثناء قراءة الملف:" : "Parsing Error:"}</strong>
                <span>{errorMsg}</span>
              </div>
            </div>
          )}

          {/* Parsed Success Summary Cards & Preview */}
          {parseResult && parseResult.products.length > 0 && (
            <div className="space-y-5 animate-scale-up">
              
              {/* Analytics Header Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-2xl text-center">
                  <span className="text-[11px] font-bold text-emerald-800 block mb-1">
                    {currentLang === "ar" ? "عدد الأصناف المكتشفة" : "Products Found"}
                  </span>
                  <span className="text-xl sm:text-2xl font-black text-emerald-700 font-mono">
                    {parseResult.products.length.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-emerald-600 block mt-0.5">صنف جاهز</span>
                </div>

                <div className="bg-purple-50 border border-purple-200 p-3 rounded-2xl text-center">
                  <span className="text-[11px] font-bold text-purple-900 block mb-1 flex items-center justify-center gap-1">
                    <span>⚖️</span>
                    <span>{currentLang === "ar" ? "أصناف الميزان" : "Scale / Weighted"}</span>
                  </span>
                  <span className="text-xl sm:text-2xl font-black text-purple-700 font-mono">
                    {(parseResult.weighedCount || 0).toLocaleString()}
                  </span>
                  <span className="text-[10px] text-purple-600 font-bold block mt-0.5">بالكيلوجرام ⚖️</span>
                </div>

                <div className="bg-teal-50 border border-teal-200 p-3 rounded-2xl text-center">
                  <span className="text-[11px] font-bold text-teal-800 block mb-1">
                    {currentLang === "ar" ? "إجمالي القطع/الأوزان" : "Total Stock Qty"}
                  </span>
                  <span className="text-xl sm:text-2xl font-black text-teal-700 font-mono">
                    {parseResult.totalQty.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-teal-600 block mt-0.5">وحدة / كجم بالمخزن</span>
                </div>

                <div className="bg-amber-50 border border-amber-200 p-3 rounded-2xl text-center">
                  <span className="text-[11px] font-bold text-amber-900 block mb-1">
                    {currentLang === "ar" ? "قيمة البيع الإجمالية" : "Retail Value"}
                  </span>
                  <span className="text-base sm:text-lg font-black text-amber-700 font-mono">
                    {parseResult.totalRetailValue.toFixed(2)}
                  </span>
                  <span className="text-[10px] text-amber-800 block mt-0.5">{currency}</span>
                </div>

                <div className="bg-blue-50 border border-blue-200 p-3 rounded-2xl text-center">
                  <span className="text-[11px] font-bold text-blue-900 block mb-1">
                    {currentLang === "ar" ? "قيمة التكلفة الإجمالية" : "Cost Value"}
                  </span>
                  <span className="text-base sm:text-lg font-black text-blue-700 font-mono">
                    {parseResult.totalCostValue.toFixed(2)}
                  </span>
                  <span className="text-[10px] text-blue-800 block mt-0.5">{currency}</span>
                </div>
              </div>

              {/* Informative Note for Scale / Weighted Detection */}
              <div className="bg-gradient-to-r from-purple-50 via-indigo-50 to-purple-50 border border-purple-200 p-3.5 rounded-2xl flex items-start gap-2.5 text-xs text-purple-950 font-medium">
                <span className="text-xl shrink-0 mt-0.5">⚖️</span>
                <div className="leading-relaxed">
                  <strong className="font-black block text-purple-900 mb-0.5">
                    {currentLang === "ar" ? "ميزة التعرف الفوري على منتجات الميزان (بالكيلو):" : "Automatic Scale / Weight Detection:"}
                  </strong>
                  <span>
                    {currentLang === "ar" 
                      ? "عند كتابة (بالكيلو) أو (كجم) في اسم الصنف أو في عمود الوحدة أو تسمية العمود (الكمية بالكيلو)، يتعرف النظام تلقائياً على أن الصنف يباع بالميزان ويضيفه لقسم الموزونات فوراً."
                      : "Items with 'بالكيلو' or 'kg' in their name, unit, or column header are automatically categorized as scale/weighted products."}
                  </span>
                </div>
              </div>

              {/* Mode Selection */}
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-2">
                <label className="text-xs font-black text-slate-800 block">
                  {currentLang === "ar" ? "اختر طريقة إضافة المنتجات إلى المتجر:" : "Select Import Action Mode:"}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setImportMode("merge")}
                    className={`p-3 rounded-xl border text-right transition-all cursor-pointer flex items-center justify-between ${
                      importMode === "merge" 
                        ? "bg-emerald-600 text-white border-emerald-700 shadow-md" 
                        : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div>
                      <strong className="block text-xs font-black">
                        {currentLang === "ar" ? "➕ دمج وتحديث مع المنتجات الحالية" : "➕ Merge & Update with Existing Products"}
                      </strong>
                      <span className={`text-[10px] ${importMode === "merge" ? "text-emerald-100" : "text-slate-500"}`}>
                        {currentLang === "ar"
                          ? `الإبقاء على ${existingProducts.length} منتج حالي، وتحديث أسعارها وكمياتها، وإضافة الأصناف الجديدة إليها`
                          : "Keep existing, update matched prices/stock, and append new"}
                      </span>
                    </div>
                    {importMode === "merge" && <CheckCircle2 size={18} />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setImportMode("replace")}
                    className={`p-3 rounded-xl border text-right transition-all cursor-pointer flex items-center justify-between ${
                      importMode === "replace" 
                        ? "bg-amber-600 text-white border-amber-700 shadow-md" 
                        : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div>
                      <strong className="block text-xs font-black">
                        {currentLang === "ar" ? "🔄 استبدال الكتالوج بالكامل بالملف الجديد" : "🔄 Replace All Products with Excel File"}
                      </strong>
                      <span className={`text-[10px] ${importMode === "replace" ? "text-amber-100" : "text-slate-500"}`}>
                        {currentLang === "ar"
                          ? `مسح القديم بالكامل واعتماد ${parseResult.products.length} صنف من ملف الإكسل فقط`
                          : "Clear previous and load new only"}
                      </span>
                    </div>
                    {importMode === "replace" && <CheckCircle2 size={18} />}
                  </button>
                </div>
              </div>

              {/* Sample Table Preview (First 8 items) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-black text-slate-700 px-1">
                  <span>{currentLang === "ar" ? "معاينة عينة من الأصناف المقروءة (أول 8 أصناف):" : "Sample preview of imported items:"}</span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {parseResult.products.length} منتج إجمالي {parseResult.weighedCount > 0 && `(منها ${parseResult.weighedCount} ميزان ⚖️)`}
                  </span>
                </div>

                <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                  <div className="overflow-x-auto max-h-56">
                    <table className="w-full text-right text-xs">
                      <thead className="bg-slate-100 text-slate-700 sticky top-0 font-black border-b border-slate-200">
                        <tr>
                          <th className="p-2.5">#</th>
                          <th className="p-2.5">اسم المنتج</th>
                          <th className="p-2.5">نوع البيع</th>
                          <th className="p-2.5">الباركود</th>
                          <th className="p-2.5">القسم</th>
                          <th className="p-2.5 text-emerald-800">سعر البيع</th>
                          <th className="p-2.5 text-blue-800">سعر التكلفة</th>
                          <th className="p-2.5">الكمية / المخزون</th>
                          <th className="p-2.5 text-amber-800">إجمالي الفلوس</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parseResult.products.slice(0, 8).map((p, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="p-2.5 font-mono text-slate-400">{idx + 1}</td>
                            <td className="p-2.5 font-extrabold text-slate-900 flex items-center gap-1.5">
                              <span>{p.emoji || "📦"}</span>
                              <span>{p.name}</span>
                            </td>
                            <td className="p-2.5">
                              {p.isWeighted ? (
                                <span className="bg-purple-100 text-purple-800 font-black text-[10px] px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                                  <span>⚖️</span>
                                  <span>ميزان ({p.unit || "كجم"})</span>
                                </span>
                              ) : (
                                <span className="bg-slate-100 text-slate-600 font-bold text-[10px] px-2 py-0.5 rounded-full">
                                  قطاعي ({p.unit || "حبة"})
                                </span>
                              )}
                            </td>
                            <td className="p-2.5 font-mono text-[11px] text-slate-700 font-bold">{p.barcode}</td>
                            <td className="p-2.5 text-slate-600">{p.category}</td>
                            <td className="p-2.5 font-black font-mono text-emerald-600">
                              {p.price.toFixed(2)} {currency}
                            </td>
                            <td className="p-2.5 font-mono text-slate-600">
                              {p.cost.toFixed(2)} {currency}
                            </td>
                            <td className="p-2.5 font-black font-mono text-teal-700">
                              {p.qty} {p.unit || (p.isWeighted ? "كجم" : "حبة")}
                            </td>
                            <td className="p-2.5 font-black font-mono text-amber-600">
                              {(p.price * p.qty).toFixed(2)} {currency}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-xl cursor-pointer transition-colors"
          >
            {currentLang === "ar" ? "إلغاء التراجع" : "Cancel"}
          </button>

          <button
            type="button"
            disabled={!parseResult || parseResult.products.length === 0}
            onClick={handleConfirmImport}
            className={`w-full sm:w-auto px-8 py-3 rounded-xl font-black text-xs flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer active:scale-95 ${
              parseResult && parseResult.products.length > 0
                ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30"
                : "bg-slate-300 text-slate-500 cursor-not-allowed shadow-none"
            }`}
          >
            <CheckCircle2 size={16} />
            <span>
              {parseResult && parseResult.products.length > 0
                ? (currentLang === "ar" 
                    ? `🚀 تأكيد استيراد وتثبيت (${parseResult.products.length.toLocaleString()}) منتج بالمتجر الآن` 
                    : `Confirm Import of ${parseResult.products.length} Products`)
                : (currentLang === "ar" ? "يرجى اختيار ملف إكسل أولاً" : "Select an Excel File First")}
            </span>
          </button>
        </div>

      </div>
    </div>
  );
};
