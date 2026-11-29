/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  X, 
  Download, 
  Upload, 
  Copy, 
  Check, 
  RefreshCw, 
  Database, 
  ShieldCheck, 
  AlertTriangle, 
  Boxes, 
  TrendingUp, 
  Users, 
  Truck, 
  CircleDollarSign, 
  Save, 
  Trash2, 
  Sparkles, 
  Clock, 
  FileCode, 
  ArrowDownToLine, 
  Layers,
  FileSpreadsheet
} from "lucide-react";
import { 
  Product, 
  Sale, 
  SuspendedInvoice, 
  Debt, 
  Employee, 
  AttendanceLog, 
  Supplier, 
  PurchaseOrder, 
  CashTransaction, 
  Shift, 
  Settings, 
  AppNotification, 
  StoreBackupData, 
  StoreSnapshot,
  SpecialOffer,
  StoreCustomer
} from "../types";
import { 
  createStoreBackupPayload, 
  downloadBackupJsonFile, 
  validateAndParseBackup, 
  getLocalSnapshots, 
  saveLocalSnapshot, 
  deleteLocalSnapshot 
} from "../utils/backupManager";
import { 
  exportProductsToExcel, 
  exportDailyTransactionsToExcel 
} from "../utils/excelManager";
import { LanguageCode, getTranslatedCurrency } from "../translations";

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTenant: string;
  currentLang: LanguageCode;
  products: Product[];
  sales: Sale[];
  suspended: SuspendedInvoice[];
  debts: Debt[];
  employees: Employee[];
  attendance: AttendanceLog[];
  suppliers: Supplier[];
  purchases: PurchaseOrder[];
  transactions: CashTransaction[];
  shifts: Shift[];
  customReports: AppNotification[];
  settings: Settings;
  customNavLabels: Record<string, { icon: string; name: string }>;
  selectedStickers: string[];
  offers?: SpecialOffer[];
  customers?: StoreCustomer[];
  onRestoreBackup: (backup: StoreBackupData, mode?: "replace" | "merge_products") => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  isOpen,
  onClose,
  currentTenant,
  currentLang,
  products,
  sales,
  suspended,
  debts,
  employees,
  attendance,
  suppliers,
  purchases,
  transactions,
  shifts,
  customReports,
  settings,
  customNavLabels,
  selectedStickers,
  offers = [],
  customers = [],
  onRestoreBackup
}) => {
  const [activeTab, setActiveTab] = useState<"export" | "import" | "snapshots">("export");
  const [copiedCode, setCopiedCode] = useState(false);
  const [pastedJson, setPastedJson] = useState("");
  const [importPreview, setImportPreview] = useState<{
    valid: boolean;
    data?: StoreBackupData;
    error?: string;
    summary?: any;
  } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [snapshots, setSnapshots] = useState<StoreSnapshot[]>([]);
  const [newSnapshotTitle, setNewSnapshotTitle] = useState("");
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [showDevJson, setShowDevJson] = useState(false);

  // Compile full backup payload from active memory
  const currentBackupData = React.useMemo(() => {
    return createStoreBackupPayload({
      tenantId: currentTenant,
      products,
      sales,
      suspended,
      debts,
      employees,
      attendance,
      suppliers,
      purchases,
      transactions,
      shifts,
      customReports,
      settings,
      customNavLabels,
      selectedStickers,
      offers,
      customers
    });
  }, [
    currentTenant,
    products,
    sales,
    suspended,
    debts,
    employees,
    attendance,
    suppliers,
    purchases,
    transactions,
    shifts,
    customReports,
    settings,
    customNavLabels,
    selectedStickers,
    offers,
    customers
  ]);

  const jsonBackupString = React.useMemo(() => {
    try {
      return JSON.stringify(currentBackupData, null, 2);
    } catch {
      return "";
    }
  }, [currentBackupData]);

  // Load local snapshots
  useEffect(() => {
    if (isOpen && currentTenant) {
      setSnapshots(getLocalSnapshots(currentTenant));
      setStatusMessage(null);
      setImportPreview(null);
      setPastedJson("");
    }
  }, [isOpen, currentTenant]);

  if (!isOpen) return null;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(jsonBackupString);
      setCopiedCode(true);
      setStatusMessage({
        type: "success",
        text: currentLang === "ar" 
          ? "✅ تم نسخ كود البيانات بنجاح! يمكنك لصقه وإرساله للكود أو المساعد الذكي الآن." 
          : "✅ Backup code copied! You can now paste it directly."
      });
      setTimeout(() => setCopiedCode(false), 3000);
    } catch (err) {
      console.error("Clipboard copy failed", err);
    }
  };

  const handleDownloadFile = () => {
    try {
      downloadBackupJsonFile(currentBackupData);
      setStatusMessage({
        type: "success",
        text: currentLang === "ar"
          ? "📥 تم تنزيل ملف النسخة الاحتياطية (.json) بنجاح على جهازك!"
          : "📥 Backup file (.json) downloaded successfully!"
      });
    } catch {
      setStatusMessage({
        type: "error",
        text: currentLang === "ar" ? "❌ فشل تنزيل الملف" : "❌ Failed to download file"
      });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setPastedJson(content);
        const result = validateAndParseBackup(content);
        setImportPreview(result);
        if (result.valid) {
          setStatusMessage({
            type: "success",
            text: currentLang === "ar" 
              ? "✅ تم فحص الملف بنجاح وهو جاهز للاسترجاع." 
              : "✅ File verified successfully and ready to restore."
          });
        } else {
          setStatusMessage({
            type: "error",
            text: result.error || "خطأ في الملف"
          });
        }
      }
    };
    reader.readAsText(file);
  };

  const handleVerifyPastedText = () => {
    if (!pastedJson.trim()) {
      setStatusMessage({
        type: "error",
        text: currentLang === "ar" ? "يرجى لصق كود النسخة الاحتياطية أولاً" : "Please paste backup JSON code first"
      });
      return;
    }
    const result = validateAndParseBackup(pastedJson);
    setImportPreview(result);
    if (result.valid) {
      setStatusMessage({
        type: "success",
        text: currentLang === "ar" 
          ? "✅ تم التحقق من سلامة كود النسخة الاحتياطية! يمكنك تأكيد الاسترجاع الآن." 
          : "✅ Backup code verified successfully!"
      });
    } else {
      setStatusMessage({
        type: "error",
        text: result.error || "خطأ في البيانات"
      });
    }
  };

  const handleExecuteRestore = (mode: "replace" | "merge_products" = "replace") => {
    if (!importPreview || !importPreview.valid || !importPreview.data) {
      alert(currentLang === "ar" ? "يرجى فحص واختيار بيانات صالحة أولاً" : "Please verify valid backup data first");
      return;
    }

    const confirmMsg = mode === "replace"
      ? (currentLang === "ar"
          ? `⚠️ تنبيه هام: سيتم استرجاع واستبدال كافة بيانات المتجر (${importPreview.data.products.length} منتج، ${importPreview.data.sales.length} عملية بيع، ${importPreview.data.debts.length} دين) لتعود كما كانت عند أخذ النسخة. هل تريد المتابعة؟`
          : "Are you sure you want to restore and replace all store data?")
      : (currentLang === "ar"
          ? `سيتم دمج ${importPreview.data.products.length} منتج مع المنتجات الحالية دون حذف المبيعات. متابعة؟`
          : "Merge products into existing catalogue?");

    if (window.confirm(confirmMsg)) {
      setIsProcessing(true);
      try {
        // Automatically take a safeguard snapshot of current state before replacing
        saveLocalSnapshot(currentTenant, currentBackupData, `نقطة أمان تلقائية قبل الاسترجاع (${new Date().toLocaleTimeString("ar-SA")})`);
        
        onRestoreBackup(importPreview.data, mode);
        setStatusMessage({
          type: "success",
          text: currentLang === "ar" ? "🎉 تم استرجاع كافة البيانات بنجاح تام!" : "🎉 Data restored successfully!"
        });
        setTimeout(() => {
          setIsProcessing(false);
          onClose();
        }, 1200);
      } catch (err: any) {
        setIsProcessing(false);
        setStatusMessage({
          type: "error",
          text: `فشل الاسترجاع: ${err.message || "خطأ غير متوقع"}`
        });
      }
    }
  };

  const handleCreateSnapshot = () => {
    try {
      const snap = saveLocalSnapshot(
        currentTenant, 
        currentBackupData, 
        newSnapshotTitle.trim() || undefined
      );
      setSnapshots(getLocalSnapshots(currentTenant));
      setNewSnapshotTitle("");
      setStatusMessage({
        type: "success",
        text: currentLang === "ar" ? `📸 تم أخذ نقطة حفظ فورية (${snap.title}) بنجاح!` : "📸 Instant snapshot saved!"
      });
    } catch {
      setStatusMessage({
        type: "error",
        text: currentLang === "ar" ? "فشل حفظ النقطة" : "Failed to save snapshot"
      });
    }
  };

  const handleRestoreSnapshot = (snap: StoreSnapshot) => {
    if (window.confirm(
      currentLang === "ar"
        ? `هل تريد استرجاع نقطة الحفظ "${snap.title}" المسجلة بتاريخ: ${new Date(snap.timestamp).toLocaleString("ar-SA")}؟`
        : `Restore snapshot "${snap.title}"?`
    )) {
      // Safeguard snapshot first
      saveLocalSnapshot(currentTenant, currentBackupData, `نقطة أمان قبل استرجاع (${snap.title})`);
      onRestoreBackup(snap.data, "replace");
      setStatusMessage({
        type: "success",
        text: currentLang === "ar" ? "🎉 تم استرجاع نقطة الحفظ بنجاح!" : "🎉 Snapshot restored!"
      });
      setTimeout(() => {
        onClose();
      }, 1000);
    }
  };

  const handleDeleteSnapshot = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(currentLang === "ar" ? "هل تريد حذف نقطة الحفظ هذه من السجل؟" : "Delete snapshot?")) {
      const updated = deleteLocalSnapshot(currentTenant, id);
      setSnapshots(updated);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 md:p-6 select-none animate-fade-in dir-rtl">
      <div className="bg-[#0c1319] border border-teal-500/30 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-neutral-100">
        
        {/* MODAL HEADER */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#0d1e29] via-[#09151e] to-[#0d1e29] border-b border-teal-500/25 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-teal-500/20 text-teal-300 border border-teal-400/40 flex items-center justify-center shadow-md">
              <Database size={22} />
            </div>
            <div>
              <h2 className="text-base md:text-lg font-black text-white flex items-center gap-2">
                <span>{currentLang === "ar" ? "النسخ الاحتياطي واستعادة البيانات والترحيل البرمجي" : "Full Data Backup & Restore Hub"}</span>
                <span className="text-[10px] bg-teal-500/20 text-teal-300 px-2 py-0.5 rounded-full border border-teal-400/30 font-mono">
                  v2.5
                </span>
              </h2>
              <p className="text-xs text-neutral-400">
                {currentLang === "ar" 
                  ? "تصدير نسخة كاملة للمتجر، نسخ كود البيانات للمطور/الكود، والاستعادة الفورية دون فقدان أي سجل" 
                  : "Export full store data, copy code for AI/code migration, and instant restore without data loss"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white flex items-center justify-center transition-all cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* STATUS BAR NOTIFICATION */}
        {statusMessage && (
          <div className={`px-6 py-2.5 text-xs font-bold flex items-center justify-between animate-fade-in ${
            statusMessage.type === "success" 
              ? "bg-emerald-500/15 border-b border-emerald-500/30 text-emerald-300" 
              : "bg-red-500/15 border-b border-red-500/30 text-red-300"
          }`}>
            <span>{statusMessage.text}</span>
            <button 
              type="button" 
              onClick={() => setStatusMessage(null)}
              className="text-neutral-400 hover:text-white"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* NAVIGATION TABS */}
        <div className="flex border-b border-neutral-800 bg-[#080d12] px-6 gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("export")}
            className={`py-3 px-4 font-bold text-xs flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === "export"
                ? "border-teal-400 text-teal-300 bg-teal-500/10"
                : "border-transparent text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <Download size={16} />
            <span>{currentLang === "ar" ? "تصدير ونسخ كود البيانات 📥" : "Export & Copy Code 📥"}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("import")}
            className={`py-3 px-4 font-bold text-xs flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === "import"
                ? "border-teal-400 text-teal-300 bg-teal-500/10"
                : "border-transparent text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <Upload size={16} />
            <span>{currentLang === "ar" ? "استرجاع واستيراد نسخة 📤" : "Import & Restore 📤"}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("snapshots")}
            className={`py-3 px-4 font-bold text-xs flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
              activeTab === "snapshots"
                ? "border-teal-400 text-teal-300 bg-teal-500/10"
                : "border-transparent text-neutral-400 hover:text-neutral-200"
            }`}
          >
            <Clock size={16} />
            <span>{currentLang === "ar" ? "نقاط الحفظ الفورية (Snapshots) ⚡" : "Instant Snapshots ⚡"}</span>
            {snapshots.length > 0 && (
              <span className="px-1.5 py-0.2 bg-teal-500/20 text-teal-300 rounded-full text-[10px]">
                {snapshots.length}
              </span>
            )}
          </button>
        </div>

        {/* MODAL CONTENT BODY */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          
          {/* TAB 1: EXPORT PRODUCTS & DAILY TRANSACTIONS (EXCEL & BACKUP) */}
          {activeTab === "export" && (
            <div className="space-y-6 animate-fade-in">
              {/* Stats Overview */}
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl text-center">
                  <Boxes size={20} className="mx-auto text-teal-400 mb-1" />
                  <span className="text-[11px] text-slate-400 block font-bold">{currentLang === "ar" ? "المنتجات" : "Products"}</span>
                  <span className="text-lg font-black text-white font-mono">{products.length}</span>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl text-center">
                  <TrendingUp size={20} className="mx-auto text-emerald-400 mb-1" />
                  <span className="text-[11px] text-slate-400 block font-bold">{currentLang === "ar" ? "فواتير المبيعات" : "Sales"}</span>
                  <span className="text-lg font-black text-white font-mono">{sales.length}</span>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl text-center">
                  <CircleDollarSign size={20} className="mx-auto text-amber-400 mb-1" />
                  <span className="text-[11px] text-slate-400 block font-bold">{currentLang === "ar" ? "الديون والعملاء" : "Debts"}</span>
                  <span className="text-lg font-black text-white font-mono">{debts.length}</span>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl text-center">
                  <Users size={20} className="mx-auto text-purple-400 mb-1" />
                  <span className="text-[11px] text-slate-400 block font-bold">{currentLang === "ar" ? "الموظفون" : "Staff"}</span>
                  <span className="text-lg font-black text-white font-mono">{employees.length}</span>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl text-center">
                  <Truck size={20} className="mx-auto text-blue-400 mb-1" />
                  <span className="text-[11px] text-slate-400 block font-bold">{currentLang === "ar" ? "الموردون" : "Suppliers"}</span>
                  <span className="text-lg font-black text-white font-mono">{suppliers.length}</span>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl text-center">
                  <Layers size={20} className="mx-auto text-rose-400 mb-1" />
                  <span className="text-[11px] text-slate-400 block font-bold">{currentLang === "ar" ? "الورديات" : "Shifts"}</span>
                  <span className="text-lg font-black text-white font-mono">{shifts.length}</span>
                </div>
              </div>

              {/* REAL READABLE EXCEL EXPORTS SECTION (NO CRYPTIC CODES!) */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-white font-black text-sm">
                  <FileSpreadsheet className="text-emerald-400 w-5 h-5" />
                  <span>{currentLang === "ar" ? "📗 تصدير البيانات إلى ملفات إكسل (Excel .xlsx) واضحة ومقروءة:" : "📗 Export to Clean Excel (.xlsx) Files:"}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {/* Products Excel Export */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-950/70 via-slate-900 to-slate-900 border-2 border-emerald-500/40 space-y-3 shadow-lg flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black text-emerald-300 flex items-center gap-2">
                          <Boxes className="w-4 h-4 text-emerald-400" />
                          <span>{currentLang === "ar" ? "تصدير كتالوج المنتجات والمخزون" : "Export Products & Inventory"}</span>
                        </span>
                        <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-bold">
                          {products.length} {currentLang === "ar" ? "صنف" : "items"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed font-medium">
                        {currentLang === "ar"
                          ? "ملف إكسل كامل يفتح على أي جهاز ويندوز مباشرة، يحتوي على أسماء المنتجات والباركود وأسعار البيع والتكلفة والكميات وفلوس المخزون الإجمالية."
                          : "Full Excel spreadsheet of all products, barcodes, retail and cost prices, quantities and inventory value."}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        exportProductsToExcel(products, settings.storeName, settings.currency);
                        setStatusMessage({
                          type: "success",
                          text: currentLang === "ar" ? "📗 تم تصدير ملف إكسل بالمنتجات بنجاح!" : "📗 Products Excel exported successfully!"
                        });
                      }}
                      className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
                    >
                      <Download size={16} />
                      <span>{currentLang === "ar" ? "تنزيل ملف إكسل بالمنتجات والمخزون (.xlsx)" : "Download Products Excel (.xlsx)"}</span>
                    </button>
                  </div>

                  {/* Daily Sales & Transactions Excel Export */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-teal-950/70 via-slate-900 to-slate-900 border-2 border-teal-500/40 space-y-3 shadow-lg flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-black text-teal-300 flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-teal-400" />
                          <span>{currentLang === "ar" ? "تصدير فواتير المبيعات والمعاملات اليومية" : "Export Daily Sales & Transactions"}</span>
                        </span>
                        <span className="text-[10px] bg-teal-500/20 text-teal-300 px-2 py-0.5 rounded-full font-bold">
                          {sales.length} {currentLang === "ar" ? "فاتورة" : "bills"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed font-medium">
                        {currentLang === "ar"
                          ? "ملف إكسل واضح ومقروء يضم فواتير المبيعات اليومية، طرق الدفع كاش وشبكة، الضريبة، والمصروفات النقدية بدون أية أكواد مشفرة."
                          : "Clean Excel spreadsheet of all daily invoices, payment methods, tax, and cash-in/cash-out records."}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        exportDailyTransactionsToExcel(sales, transactions, settings.storeName, settings.currency);
                        setStatusMessage({
                          type: "success",
                          text: currentLang === "ar" ? "📊 تم تصدير ملف إكسل بفواتير اليومية والمبيعات بنجاح!" : "📊 Daily Sales Excel exported successfully!"
                        });
                      }}
                      className="w-full py-3 px-4 bg-teal-600 hover:bg-teal-500 text-white font-black text-xs rounded-xl shadow-lg shadow-teal-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
                    >
                      <Download size={16} />
                      <span>{currentLang === "ar" ? "تنزيل إكسل مبيعات ومعاملات اليوم (.xlsx)" : "Download Daily Sales Excel (.xlsx)"}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* SAFEGUARD BACKUP FILE SECTION (.JSON) */}
              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 text-white font-black text-xs sm:text-sm">
                    <ShieldCheck className="text-amber-400 w-5 h-5 shrink-0" />
                    <span>{currentLang === "ar" ? "💾 ملف النسخة الاحتياطية الشاملة للبرنامج (.JSON):" : "💾 Complete System Backup (.JSON):"}</span>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {currentLang === "ar" ? "يستخدم لاسترجاع البرنامج بضغطة زر عند تعطل الويندوز" : "Use to restore data if Windows crashes"}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleDownloadFile}
                    className="flex-1 py-3 px-4 bg-gradient-to-r from-slate-800 to-slate-800 hover:from-slate-800 hover:to-slate-700 text-amber-300 border border-amber-500/40 font-black rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
                  >
                    <Download size={16} />
                    <span>{currentLang === "ar" ? "تنزيل ملف النسخة الاحتياطية الشاملة (.json)" : "Download Complete Backup File (.json)"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowDevJson(!showDevJson)}
                    className="py-3 px-4 bg-slate-500 hover:bg-slate-800 text-slate-300 font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-all border border-slate-700 shrink-0"
                  >
                    <FileCode size={15} />
                    <span>{showDevJson ? (currentLang === "ar" ? "إخفاء كود الـ JSON" : "Hide JSON") : (currentLang === "ar" ? "خيارات المطورين المتقدمة" : "Advanced JSON")}</span>
                  </button>
                </div>

                {/* Collapsible raw JSON code preview for developers */}
                {showDevJson && (
                  <div className="space-y-2 pt-3 border-t border-slate-800 animate-fade-in">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>كود النسخة الاحتياطية المباشر:</span>
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-teal-300 border border-teal-500/30 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {copiedCode ? <Check size={12} /> : <Copy size={12} />}
                        <span>{copiedCode ? "تم النسخ" : "نسخ الكود"}</span>
                      </button>
                    </div>
                    <textarea
                      readOnly
                      rows={5}
                      value={jsonBackupString}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-[10px] font-mono text-slate-400 select-all resize-none focus:outline-none"
                      dir="ltr"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: IMPORT & RESTORE */}
          {activeTab === "import" && (
            <div className="space-y-5 animate-fade-in">
              <div className="bg-amber-500/10 border border-amber-500/25 p-4 rounded-2xl flex items-start gap-3">
                <AlertTriangle size={20} className="text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-200 leading-relaxed">
                  <span className="font-extrabold block mb-0.5">
                    {currentLang === "ar" ? "استرجاع البيانات من نسخة سابقة:" : "Restore Data from Backup:"}
                  </span>
                  {currentLang === "ar" 
                    ? "يمكنك استرجاع كل المنتجات والمبيعات والإعدادات والورديات عن طريق رفع ملف النسخة (.json) أو لصق كود البيانات مباشرة أدناه. يقوم النظام تلقائياً بأخذ نقطة أمان لبياناتك الحالية قبل الاسترجاع."
                    : "Upload a backup .json file or paste your backup JSON code below to restore everything. A safety snapshot is automatically created before applying."}
                </div>
              </div>

              {/* Upload file section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border-2 border-dashed border-neutral-700 hover:border-teal-400 p-6 rounded-2xl bg-bg-card text-center flex flex-col items-center justify-center transition-all">
                  <ArrowDownToLine size={32} className="text-teal-400 mb-2" />
                  <span className="text-xs font-bold text-white block mb-1">
                    {currentLang === "ar" ? "رفع ملف النسخة (.JSON)" : "Upload Backup (.JSON) File"}
                  </span>
                  <span className="text-[10px] text-slate-500 block mb-3">
                    {currentLang === "ar" ? "اختر ملف النسخة الاحتياطية المحفوظ على جهازك" : "Select the backup file from your device"}
                  </span>
                  <label className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-xl cursor-pointer shadow-md transition-all active:scale-95 flex items-center gap-2">
                    <Upload size={14} />
                    <span>{currentLang === "ar" ? "اختيار ملف..." : "Browse File..."}</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                  </label>
                </div>

                {/* Paste Code Box */}
                <div className="space-y-2 flex flex-col">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-neutral-300">
                      {currentLang === "ar" ? "أو الصق كود البيانات المباشر هنا:" : "Or Paste JSON Code Directly:"}
                    </span>
                    <button
                      type="button"
                      onClick={handleVerifyPastedText}
                      className="text-[10.5px] px-2.5 py-1 bg-teal-500/20 text-teal-300 rounded-lg hover:bg-teal-500/30 transition-all font-bold cursor-pointer"
                    >
                      {currentLang === "ar" ? "فحص ومعاينة 🔍" : "Verify & Preview 🔍"}
                    </button>
                  </div>
                  <textarea
                    rows={5}
                    value={pastedJson}
                    placeholder={currentLang === "ar" ? 'الصق كود الـ JSON هنا: {"version": "2.5.0", "products": [...], ...}' : 'Paste backup JSON here...'}
                    onChange={(e) => {
                      setPastedJson(e.target.value);
                      if (e.target.value.trim()) {
                        const res = validateAndParseBackup(e.target.value);
                        setImportPreview(res);
                      } else {
                        setImportPreview(null);
                      }
                    }}
                    className="w-full flex-1 bg-[#070b0e] border border-neutral-800 rounded-2xl p-3 text-[11px] font-mono text-teal-200 placeholder:text-neutral-600 resize-none focus:border-teal-400 transition-colors"
                    dir="ltr"
                  />
                </div>
              </div>

              {/* Import Preview Card */}
              {importPreview && importPreview.valid && importPreview.summary && (
                <div className="bg-emerald-950/30 border border-emerald-500/30 p-4 rounded-2xl space-y-3 animate-fade-in">
                  <div className="flex items-center justify-between border-b border-emerald-500/20 pb-2">
                    <span className="text-xs font-black text-emerald-300 flex items-center gap-2">
                      <ShieldCheck size={16} />
                      <span>{currentLang === "ar" ? "ملخص النسخة الاحتياطية المفحوصة:" : "Verified Backup Summary:"}</span>
                    </span>
                    <span className="text-[10px] text-emerald-400 font-mono">
                      {importPreview.summary.storeName} | {new Date(importPreview.summary.backupDate).toLocaleDateString("ar-SA")}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center text-xs">
                    <div className="p-2 bg-black/40 rounded-xl">
                      <span className="text-[10px] text-neutral-400 block">{currentLang === "ar" ? "منتجات" : "Products"}</span>
                      <span className="font-extrabold text-teal-300">{importPreview.summary.productsCount}</span>
                    </div>
                    <div className="p-2 bg-black/40 rounded-xl">
                      <span className="text-[10px] text-neutral-400 block">{currentLang === "ar" ? "مبيعات" : "Sales"}</span>
                      <span className="font-extrabold text-emerald-300">{importPreview.summary.salesCount}</span>
                    </div>
                    <div className="p-2 bg-black/40 rounded-xl">
                      <span className="text-[10px] text-neutral-400 block">{currentLang === "ar" ? "ديون" : "Debts"}</span>
                      <span className="font-extrabold text-amber-300">{importPreview.summary.debtsCount}</span>
                    </div>
                    <div className="p-2 bg-black/40 rounded-xl">
                      <span className="text-[10px] text-neutral-400 block">{currentLang === "ar" ? "موظفون" : "Staff"}</span>
                      <span className="font-extrabold text-purple-300">{importPreview.summary.employeesCount}</span>
                    </div>
                    <div className="p-2 bg-black/40 rounded-xl">
                      <span className="text-[10px] text-neutral-400 block">{currentLang === "ar" ? "موردون" : "Suppliers"}</span>
                      <span className="font-extrabold text-blue-300">{importPreview.summary.suppliersCount}</span>
                    </div>
                    <div className="p-2 bg-black/40 rounded-xl">
                      <span className="text-[10px] text-neutral-400 block">{currentLang === "ar" ? "ورديات" : "Shifts"}</span>
                      <span className="font-extrabold text-rose-300">{importPreview.summary.shiftsCount}</span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => handleExecuteRestore("merge_products")}
                      className="w-full sm:w-auto px-4 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-teal-300 border border-teal-500/30 rounded-xl text-xs font-bold transition-all cursor-pointer"
                    >
                      {currentLang === "ar" ? "دمج المنتجات فقط (Merge)" : "Merge Products Only"}
                    </button>

                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => handleExecuteRestore("replace")}
                      className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-black shadow-lg shadow-emerald-500/20 transition-all cursor-pointer active:scale-95 flex items-center justify-center gap-2"
                    >
                      <RefreshCw size={14} className={isProcessing ? "animate-spin" : ""} />
                      <span>
                        {isProcessing 
                          ? (currentLang === "ar" ? "جاري الاسترجاع..." : "Restoring...") 
                          : (currentLang === "ar" ? "استرجاع كامل وتطبيق البيانات الآن ⚡" : "Full Restore & Apply Now ⚡")}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: LOCAL INSTANT SNAPSHOTS */}
          {activeTab === "snapshots" && (
            <div className="space-y-4 animate-fade-in">
              {/* Create snapshot bar */}
              <div className="bg-bg-card border border-neutral-800 p-4 rounded-2xl flex flex-col sm:flex-row items-center gap-3">
                <input
                  type="text"
                  value={newSnapshotTitle}
                  placeholder={currentLang === "ar" ? "تسمية نقطة الحفظ (مثال: قبل جرد نهاية الأسبوع، أو قبل التحديث)..." : "Snapshot title..."}
                  onChange={(e) => setNewSnapshotTitle(e.target.value)}
                  className="w-full sm:flex-1 bg-bg-input border border-slate-500 px-3.5 py-2.5 rounded-xl text-xs text-neutral-200"
                />
                <button
                  type="button"
                  onClick={handleCreateSnapshot}
                  className="w-full sm:w-auto px-5 py-2.5 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer shrink-0"
                >
                  <Save size={14} />
                  <span>{currentLang === "ar" ? "أخذ نقطة حفظ فورية الآن 📸" : "Take Instant Snapshot 📸"}</span>
                </button>
              </div>

              {/* Snapshots list */}
              <div className="space-y-2.5">
                <span className="text-xs font-bold text-neutral-400 block">
                  {currentLang === "ar" ? "نقاط الحفظ المحلية المسجلة:" : "Saved Local Snapshots:"}
                </span>

                {snapshots.length === 0 ? (
                  <div className="p-8 text-center bg-bg-card border border-slate-500 rounded-2xl text-neutral-500 text-xs">
                    {currentLang === "ar" ? "لا توجد نقاط حفظ سابقة مسجلة. يمكنك أخذ نقطة حفظ فورية الآن!" : "No snapshots saved yet."}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5">
                    {snapshots.map((snap) => (
                      <div
                        key={snap.id}
                        className="p-3.5 bg-bg-card border border-neutral-800 hover:border-teal-500/40 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-teal-500/10 text-teal-400 flex items-center justify-center shrink-0">
                            <Clock size={18} />
                          </div>
                          <div>
                            <span className="font-extrabold text-white text-xs block">{snap.title}</span>
                            <span className="text-[10px] text-slate-500 block font-mono">
                              {new Date(snap.timestamp).toLocaleString("ar-SA")} | {snap.productsCount} {currentLang === "ar" ? "منتج" : "items"} | {snap.salesCount} {currentLang === "ar" ? "مبيعات" : "sales"}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-center">
                          <button
                            type="button"
                            onClick={() => handleRestoreSnapshot(snap)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                          >
                            <RefreshCw size={12} />
                            <span>{currentLang === "ar" ? "استرجاع هذه النقطة ↺" : "Restore ↺"}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => downloadBackupJsonFile(snap.data, "barq_pos_snapshot")}
                            title={currentLang === "ar" ? "تصدير هذه النقطة كملف" : "Export file"}
                            className="p-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-xl transition-all cursor-pointer"
                          >
                            <Download size={14} />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleDeleteSnapshot(snap.id, e)}
                            title={currentLang === "ar" ? "حذف من السجل" : "Delete"}
                            className="p-1.5 bg-red-500/15 hover:bg-red-500/25 text-red-400 rounded-xl transition-all cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

        {/* MODAL FOOTER */}
        <div className="px-6 py-3.5 bg-[#080d12] border-t border-slate-500 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles size={14} className="text-teal-400" />
            <span>
              {currentLang === "ar" 
                ? "حماية وتشفير البيانات محلياً مع توافق 100% للتحديثات والترحيل البرمجي" 
                : "Safe local persistence with 100% migration compatibility"}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-xl font-bold cursor-pointer transition-all"
          >
            {currentLang === "ar" ? "إغلاق" : "Close"}
          </button>
        </div>

      </div>
    </div>
  );
};
