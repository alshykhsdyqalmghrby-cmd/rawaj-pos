/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { 
  LogOut, 
  Printer, 
  CheckCircle2, 
  ArrowDownToLine, 
  Receipt, 
  CreditCard, 
  Banknote, 
  X,
  HardDrive,
  Calendar,
  Clock,
  FileSpreadsheet,
  Boxes,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  Search,
  FileText,
  ShoppingBag,
  ArrowDownRight,
  ShieldCheck,
  Package
} from "lucide-react";
import { Sale, CashTransaction, Product, Debt, Settings } from "../types";
import { LanguageCode } from "../translations";
import { downloadBackupJsonFile, createStoreBackupPayload } from "../utils/backupManager";
import { 
  exportComprehensiveEndShiftExcel, 
  downloadEndShiftTextReport, 
  exportDailyTransactionsToExcel, 
  exportProductsToExcel 
} from "../utils/excelManager";
import { formatStoreDateTime, formatStoreDateOnly, formatStoreTimeOnly } from "../utils/dateTimeHelper";

interface ExitSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmExit: () => void;
  sales: Sale[];
  transactions: CashTransaction[];
  products: Product[];
  debts: Debt[];
  settings: Settings;
  currentLang: LanguageCode;
  currentTenant: string;
  allStateData: {
    suspended: any[];
    employees: any[];
    attendance: any[];
    suppliers: any[];
    purchases: any[];
    shifts: any[];
    customReports: any[];
    customNavLabels: any;
    selectedStickers: any[];
  };
  onUpdateSettings?: (newSettings: Settings) => void;
}

export const ExitSummaryModal: React.FC<ExitSummaryModalProps> = ({
  isOpen,
  onClose,
  onConfirmExit,
  sales,
  transactions,
  products,
  debts,
  settings,
  currentLang,
  currentTenant,
  allStateData,
  onUpdateSettings
}) => {
  const safeProducts = products || [];
  const safeSales = sales || [];
  const safeTransactions = transactions || [];
  const safeDebts = debts || [];
  const safeSettings = settings || ({} as Settings);

  const [activeTab, setActiveTab] = useState<"summary" | "invoices" | "inventory">("summary");
  const [downloaded, setDownloaded] = useState(false);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(safeSettings.autoBackupOnExit ?? true);
  const [searchQuery, setSearchQuery] = useState("");
  const currency = safeSettings.currency || "ر.س";
  const isAr = currentLang === "ar";

  // Active Inventory Products (Hooks must be declared unconditionally at top level)
  const activeProducts = useMemo(() => {
    return safeProducts.filter(p => !p.is_deleted);
  }, [safeProducts]);

  const totalStockRetailVal = useMemo(() => {
    return activeProducts.reduce((sum, p) => sum + ((p.price || 0) * (p.qty || 0)), 0);
  }, [activeProducts]);

  const totalStockCostVal = useMemo(() => {
    return activeProducts.reduce((sum, p) => sum + (((p.cost || 0)) * (p.qty || 0)), 0);
  }, [activeProducts]);

  const lowStockCount = useMemo(() => {
    return activeProducts.filter(p => (p.qty || 0) <= (p.minQty ?? 5)).length;
  }, [activeProducts]);

  // Filtered products for warehouse tab
  const filteredInventory = useMemo(() => {
    if (!searchQuery.trim()) return activeProducts;
    const q = searchQuery.toLowerCase().trim();
    return activeProducts.filter(p => 
      (p.name && p.name.toLowerCase().includes(q)) ||
      (p.barcode && p.barcode.toLowerCase().includes(q)) ||
      (p.category && p.category.toLowerCase().includes(q))
    );
  }, [activeProducts, searchQuery]);

  // Calculate Today's Sales & Metrics
  const todayStr = new Date().toISOString().split("T")[0];
  const todaySales = safeSales.filter(s => {
    try {
      return s.date && s.date.startsWith(todayStr);
    } catch {
      return false;
    }
  });

  const totalTodaySalesAmount = todaySales.reduce((acc, s) => acc + (s.total || 0), 0);
  const totalTodayTax = todaySales.reduce((acc, s) => acc + (s.tax || 0), 0);
  const totalTodayInvoicesCount = todaySales.length;

  const cashSales = todaySales.filter(s => s.method === "cash").reduce((acc, s) => acc + (s.total || 0), 0);
  const cardSales = todaySales.filter(s => s.method === "card").reduce((acc, s) => acc + (s.total || 0), 0);
  const transferSales = todaySales.filter(s => s.method === "transfer").reduce((acc, s) => acc + (s.total || 0), 0);
  const mixedSales = todaySales.filter(s => s.method === "mixed").reduce((acc, s) => acc + (s.total || 0), 0);
  const debtSales = todaySales.filter(s => s.method === "debt").reduce((acc, s) => acc + (s.total || 0), 0);

  // Today's Cash Drawer Movements & Transactions
  const todayTransactions = safeTransactions.filter(t => t.date && t.date.startsWith(todayStr));
  const todayExpenses = todayTransactions.filter(t => t.type === "out" || t.type === "salary" || t.type === "supplier_pay").reduce((acc, t) => acc + (t.amount || 0), 0);
  const todayCashIn = todayTransactions.filter(t => t.type === "in" || t.type === "debt_collect").reduce((acc, t) => acc + (t.amount || 0), 0);

  // Cost of Goods Sold & Loss items
  let todayCogs = 0;
  const todayLossMap = new Map<string, { name: string; qty: number; unitLoss: number; totalLoss: number; salePrice: number; costPrice: number }>();

  todaySales.forEach(s => {
    (s.items || []).forEach(item => {
      const p = safeProducts.find(prod => prod.id === item.id);
      const cost = p ? (p.cost || 0) : 0;
      todayCogs += cost * (item.qty || 1);

      if (cost > 0 && item.price < cost) {
        const unitLoss = cost - item.price;
        const totalLoss = unitLoss * (item.qty || 1);
        const key = String(item.id || item.name);
        const existing = todayLossMap.get(key);
        if (existing) {
          existing.qty += item.qty;
          existing.totalLoss += totalLoss;
        } else {
          todayLossMap.set(key, {
            name: item.name,
            qty: item.qty,
            unitLoss,
            totalLoss,
            salePrice: item.price,
            costPrice: cost
          });
        }
      }
    });
  });

  const todayLossItems = Array.from(todayLossMap.values()).sort((a, b) => b.totalLoss - a.totalLoss);
  const totalTodayLossAmount = todayLossItems.reduce((sum, item) => sum + item.totalLoss, 0);

  const todaySalesBeforeTax = Math.max(0, totalTodaySalesAmount - totalTodayTax);
  const todayNetProfitOrLoss = todaySalesBeforeTax - todayCogs - todayExpenses;
  const isTodayLoss = todayNetProfitOrLoss < 0;

  // Silent snapshot helper so merchant data is ALWAYS protected without forcing raw JSON
  const saveSilentTechnicalSnapshot = () => {
    try {
      const payload = createStoreBackupPayload({
        tenantId: currentTenant || "main",
        products,
        sales,
        suspended: allStateData.suspended,
        debts,
        employees: allStateData.employees,
        attendance: allStateData.attendance,
        suppliers: allStateData.suppliers,
        purchases: allStateData.purchases,
        transactions,
        shifts: allStateData.shifts,
        customReports: allStateData.customReports,
        settings,
        customNavLabels: allStateData.customNavLabels,
        selectedStickers: allStateData.selectedStickers
      });
      localStorage.setItem(`barq_last_auto_backup_${currentTenant || "main"}`, JSON.stringify(payload));
    } catch (e) {
      console.warn("Could not save silent snapshot to localStorage:", e);
    }
  };

  // Primary action: Download Human-Readable Excel Workbook (.xlsx)
  const handleDownloadExcelReport = () => {
    try {
      exportComprehensiveEndShiftExcel({
        sales,
        transactions,
        products,
        storeName: settings.storeName,
        currency,
        currentLang,
        targetDate: todayStr
      });
      saveSilentTechnicalSnapshot();
      setDownloaded(true);
    } catch (err) {
      console.error("Excel export error:", err);
      alert(isAr ? "حدث خطأ أثناء استخراج ملف الإكسل." : "Error exporting Excel report.");
    }
  };

  // Secondary action: Download Formatted Plain Text Report (.txt)
  const handleDownloadTextReport = () => {
    try {
      downloadEndShiftTextReport({
        sales,
        transactions,
        products,
        storeName: settings.storeName,
        currency,
        currentLang,
        targetDate: todayStr
      });
      saveSilentTechnicalSnapshot();
      setDownloaded(true);
    } catch (err) {
      console.error("Text report export error:", err);
      alert(isAr ? "حدث خطأ أثناء تنزيل التقرير النصي." : "Error downloading text report.");
    }
  };

  // Optional: Technical raw JSON backup for developers only
  const handleDownloadJsonBackup = () => {
    try {
      const payload = createStoreBackupPayload({
        tenantId: currentTenant || "main",
        products,
        sales,
        suspended: allStateData.suspended,
        debts,
        employees: allStateData.employees,
        attendance: allStateData.attendance,
        suppliers: allStateData.suppliers,
        purchases: allStateData.purchases,
        transactions,
        shifts: allStateData.shifts,
        customReports: allStateData.customReports,
        settings,
        customNavLabels: allStateData.customNavLabels,
        selectedStickers: allStateData.selectedStickers
      });
      downloadBackupJsonFile(payload, "RAWAJ_TECHNICAL_SNAPSHOT");
      setDownloaded(true);
    } catch (err) {
      console.error("JSON backup download error:", err);
      alert(isAr ? "حدث خطأ أثناء تنزيل ملف الأمان." : "Error downloading JSON backup.");
    }
  };

  // Direct Printing (Thermal or A4)
  const handlePrintDailyReport = () => {
    const printWindow = window.open("", "_blank", "width=850,height=900");
    if (!printWindow) {
      alert(isAr ? "يرجى السماح بالنوافذ المنبثقة لطباعة التقرير." : "Please allow popups to print report.");
      return;
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html dir="${isAr ? "rtl" : "ltr"}">
      <head>
        <meta charset="utf-8">
        <title>تقرير إغلاق الوردية وجرد المخزن - ${settings.storeName}</title>
        <style>
          body { font-family: system-ui, -apple-system, 'Segoe UI', Tahoma, Arial, sans-serif; padding: 25px; color: #111; margin: 0; background: #fff; }
          .header { text-align: center; border-bottom: 2px solid #222; padding-bottom: 14px; margin-bottom: 16px; }
          .title { font-size: 20px; font-weight: 900; margin: 0; color: #0f172a; }
          .store { font-size: 15px; font-weight: bold; color: #42618f; margin-top: 5px; }
          .time { font-size: 12px; color: #64748b; margin-top: 5px; }
          .section-title { font-size: 13px; font-weight: 900; background: #f1f5f9; border-right: 4px solid #42618f; padding: 6px 10px; border-radius: 4px; margin: 16px 0 8px; color: #0f172a; }
          .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
          .row { display: flex; justify-content: space-between; font-size: 12.5px; padding: 4px 0; border-bottom: 1px dotted #e2e8f0; }
          .row.bold { font-weight: bold; }
          .row.total { font-size: 14px; font-weight: 900; border-top: 2px solid #334155; border-bottom: 2px solid #334155; padding: 8px 0; margin-top: 8px; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 11.5px; }
          th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: ${isAr ? "right" : "left"}; }
          th { background: #f8fafc; font-weight: 800; color: #1e293b; }
          .badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: bold; }
          .footer { text-align: center; font-size: 11px; color: #64748b; border-top: 1px dashed #94a3b8; margin-top: 24px; padding-top: 12px; }
          @media print {
            body { padding: 0; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">📊 تقرير إغلاق الوردية الشامل والمعاملات والمخزن</div>
          <div class="store">${settings.storeName}</div>
          <div class="time">${formatStoreDateTime(new Date(), settings, currentLang)} | فرع: ${currentTenant || "الرئيسي"}</div>
        </div>

        <div class="section-title">1. ملخص المعاملات المالية والمبيعات</div>
        <div class="grid-2">
          <div>
            <div class="row"><span>عدد الفواتير المنفذة:</span><span style="font-weight:bold;">${totalTodayInvoicesCount} فاتورة</span></div>
            <div class="row"><span>إجمالي المبيعات الشاملة:</span><span style="font-weight:bold;color:#0f766e;">${totalTodaySalesAmount.toFixed(2)} ${currency}</span></div>
            <div class="row"><span>إجمالي الضريبة المحتسبة:</span><span>${totalTodayTax.toFixed(2)} ${currency}</span></div>
            <div class="row"><span>المبيعات النقدية (كاش):</span><span style="font-weight:bold;">${cashSales.toFixed(2)} ${currency}</span></div>
            <div class="row"><span>مبيعات الشبكة (مدى/بطاقة):</span><span>${cardSales.toFixed(2)} ${currency}</span></div>
            <div class="row"><span>مبيعات التحويل البنكي:</span><span>${transferSales.toFixed(2)} ${currency}</span></div>
          </div>
          <div>
            <div class="row"><span>إجمالي مقبوضات الصندوق:</span><span style="color:#059669;">+${todayCashIn.toFixed(2)} ${currency}</span></div>
            <div class="row"><span>إجمالي مصروفات الصندوق:</span><span style="color:#dc2626;">-${todayExpenses.toFixed(2)} ${currency}</span></div>
            <div class="row"><span>صافي التدفق النقدي للصندوق:</span><span style="font-weight:bold;">${(cashSales + todayCashIn - todayExpenses).toFixed(2)} ${currency}</span></div>
            <div class="row"><span>تكلفة البضاعة المباعة (COGS):</span><span>${todayCogs.toFixed(2)} ${currency}</span></div>
            <div class="row total" style="color: ${isTodayLoss ? '#b91c1c' : '#047857'};">
              <span>${isTodayLoss ? 'صافي الخسارة لليوم:' : 'صافي أرباح اليوم:'}</span>
              <span>${isTodayLoss ? '-' : '+'}${Math.abs(todayNetProfitOrLoss).toFixed(2)} ${currency}</span>
            </div>
          </div>
        </div>

        <div class="section-title">2. تقرير الموجود في المخزن (جرد البضاعة المتبقية)</div>
        <div style="font-size:12px;margin-bottom:6px;">
          <span>إجمالي عدد الأصناف في المخزن: <b>${activeProducts.length}</b> صنف | </span>
          <span>إجمالي القيمة التقديرية للبضاعة (سعر البيع): <b>${totalStockRetailVal.toFixed(2)} ${currency}</b> | </span>
          <span>التكلفة الإجمالية للمخزون: <b>${totalStockCostVal.toFixed(2)} ${currency}</b></span>
        </div>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>اسم الصنف</th>
              <th>الباركود</th>
              <th>القسم</th>
              <th>الكمية المتبقية</th>
              <th>الوحدة</th>
              <th>سعر البيع</th>
              <th>إجمالي القيمة (${currency})</th>
            </tr>
          </thead>
          <tbody>
            ${activeProducts.map((p, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td><b>${p.name}</b> ${p.isWeighted ? '<span style="color:#42618f;">⚖️ (موزون)</span>' : ''}</td>
                <td style="font-family:monospace;">${p.barcode || "-"}</td>
                <td>${p.category || "عام"}</td>
                <td style="font-weight:bold; color: ${(p.qty || 0) <= 0 ? '#dc2626' : (p.qty || 0) <= (p.minQty ?? 5) ? '#ea580c' : '#0f172a'};">
                  ${p.qty || 0}
                </td>
                <td>${p.unit || (p.isWeighted ? "كجم" : "حبة")}</td>
                <td style="font-family:monospace;">${(p.price || 0).toFixed(2)}</td>
                <td style="font-family:monospace;font-weight:bold;">${((p.price || 0) * (p.qty || 0)).toFixed(2)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>

        <div class="footer">
          <p>تم استخراج هذا التقرير آلياً عبر نظام رواج المتكامل</p>
          <p>تاريخ الإغلاق: ${todayStr} | شكراً لثقتكم بنا</p>
        </div>
        <script>
          window.onload = function() { window.print(); }
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  // Final Exit button handler
  const handleFinalExit = () => {
    // If auto-save is enabled, download readable Excel report and save silent technical snapshot
    if (autoSaveEnabled && !downloaded) {
      try {
        exportComprehensiveEndShiftExcel({
          sales: safeSales,
          transactions: safeTransactions,
          products: safeProducts,
          storeName: safeSettings.storeName || "متجري",
          currency,
          currentLang,
          targetDate: todayStr
        });
      } catch (e) {
        console.warn("Auto excel download on exit error:", e);
      }
      saveSilentTechnicalSnapshot();
      setDownloaded(true);
    }
    if (onUpdateSettings) {
      onUpdateSettings({ ...safeSettings, autoBackupOnExit: autoSaveEnabled });
    }
    onConfirmExit();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fade-in text-right">
      <div className="bg-white border-2 border-emerald-500/40 rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden text-slate-900 my-auto flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 p-4 sm:p-5 border-b border-teal-700 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center text-white shadow-md shrink-0">
              <HardDrive size={22} className="text-emerald-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-white">
                  {isAr ? "تقرير إغلاق الوردية والمعاملات والمخزن" : "End of Shift, Transactions & Warehouse Report"}
                </h3>
                <span className="bg-emerald-400 text-slate-950 font-black text-[10px] px-2 py-0.5 rounded-full">
                  {settings.storeName}
                </span>
              </div>
              <p className="text-xs text-sky-100 mt-0.5">
                {isAr 
                  ? "معاينة حركات البيع والمصروفات وجرد الأصناف المتبقية في المخزن قبل إغلاق البرنامج" 
                  : "Review shift sales, expenses, and inventory in stock before closing"}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer"
            title={isAr ? "إغلاق النافذة" : "Close"}
          >
            <X size={16} />
          </button>
        </div>

        {/* Date & Mode Banner */}
        <div className="bg-slate-100 px-4 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between text-xs gap-2 shrink-0">
          <div className="flex items-center gap-2 text-slate-700 font-bold">
            <Calendar size={14} className="text-sky-600" />
            <span>{formatStoreDateOnly(new Date(), settings, currentLang)}</span>
            <span className="text-slate-300">|</span>
            <Clock size={14} className="text-emerald-600" />
            <span className="font-mono font-black text-emerald-800">{formatStoreTimeOnly(new Date(), settings, currentLang)}</span>
          </div>

          {/* Tab Switcher */}
          <div className="flex items-center bg-white p-1 rounded-xl border border-slate-300 shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveTab("summary")}
              className={`px-3 py-1 text-xs font-black rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "summary"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Receipt size={13} />
              <span>{isAr ? "ملخص المعاملات" : "Summary"}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("invoices")}
              className={`px-3 py-1 text-xs font-black rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "invoices"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ShoppingBag size={13} />
              <span>{isAr ? `فواتير اليوم (${todaySales.length})` : `Invoices (${todaySales.length})`}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("inventory")}
              className={`px-3 py-1 text-xs font-black rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "inventory"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Boxes size={13} />
              <span>{isAr ? `الموجود في المخزن (${activeProducts.length})` : `Stock (${activeProducts.length})`}</span>
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto bg-slate-50 flex-1">
          
          {/* TAB 1: SUMMARY */}
          {activeTab === "summary" && (
            <div className="space-y-4 animate-fade-in">
              {/* Key Metrics Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-2xl text-center shadow-xs">
                  <span className="text-[10px] text-emerald-800 font-bold block mb-1">
                    {isAr ? "إجمالي مبيعات اليوم" : "Today's Total Sales"}
                  </span>
                  <span className="text-base font-black text-emerald-950 font-mono">
                    {totalTodaySalesAmount.toFixed(2)}
                  </span>
                  <span className="text-[9px] text-emerald-700 block mt-0.5">{currency}</span>
                </div>

                <div className="bg-sky-50 border border-sky-200 p-3 rounded-2xl text-center shadow-xs">
                  <span className="text-[10px] text-sky-800 font-bold block mb-1">
                    {isAr ? "الفواتير المنفذة" : "Invoices"}
                  </span>
                  <span className="text-base font-black text-sky-950 font-mono">
                    {totalTodayInvoicesCount}
                  </span>
                  <span className="text-[9px] text-sky-700 block mt-0.5">{isAr ? "فاتورة" : "bills"}</span>
                </div>

                <div className="bg-amber-50 border border-amber-200 p-3 rounded-2xl text-center shadow-xs">
                  <span className="text-[10px] text-amber-800 font-bold block mb-1">
                    {isAr ? "المبيعات النقدية (الكاش)" : "Cash In Drawer"}
                  </span>
                  <span className="text-base font-black text-amber-950 font-mono">
                    {cashSales.toFixed(2)}
                  </span>
                  <span className="text-[9px] text-amber-700 block mt-0.5">{currency}</span>
                </div>

                <div className="bg-purple-50 border border-purple-200 p-3 rounded-2xl text-center shadow-xs">
                  <span className="text-[10px] text-purple-800 font-bold block mb-1">
                    {isAr ? "الشبكة والتحويلات" : "Card & Bank"}
                  </span>
                  <span className="text-base font-black text-purple-950 font-mono">
                    {(cardSales + transferSales).toFixed(2)}
                  </span>
                  <span className="text-[9px] text-purple-700 block mt-0.5">{currency}</span>
                </div>
              </div>

              {/* Profit / Loss & Drawer Summary */}
              <div className={`p-4 rounded-2xl border-2 shadow-xs space-y-2.5 ${
                isTodayLoss
                  ? "bg-rose-50 border-rose-300 text-rose-950"
                  : "bg-gradient-to-r from-sky-50 via-teal-50 to-emerald-50 border-emerald-300 text-slate-900"
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {isTodayLoss ? <TrendingDown className="w-5 h-5 text-rose-600" /> : <TrendingUp className="w-5 h-5 text-emerald-600" />}
                    <span className="font-black text-sm">
                      {isTodayLoss 
                        ? (isAr ? "صافي خسائر اليوم (بعد التكلفة والمصروفات) ⚠️" : "Today's Net Loss") 
                        : (isAr ? "صافي أرباح اليوم (بعد التكلفة والمصروفات) ✓" : "Today's Net Profit")}
                    </span>
                  </div>
                  <span className={`text-xl font-black font-mono ${isTodayLoss ? "text-rose-700" : "text-emerald-700"}`}>
                    {isTodayLoss ? `-${Math.abs(todayNetProfitOrLoss).toFixed(2)}` : `+${todayNetProfitOrLoss.toFixed(2)}`} {currency}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-white/80 p-2.5 rounded-xl border border-slate-200">
                  <div>
                    <span className="text-slate-500 text-[10px] block">{isAr ? "تكلفة المبيعات (COGS):" : "COGS:"}</span>
                    <span className="font-mono font-bold text-slate-800">{todayCogs.toFixed(2)} {currency}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] block">{isAr ? "المصروفات التشغيلية:" : "Expenses:"}</span>
                    <span className="font-mono font-bold text-rose-700">-{todayExpenses.toFixed(2)} {currency}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] block">{isAr ? "مقبوضات الصندوق:" : "Drawer In:"}</span>
                    <span className="font-mono font-bold text-emerald-700">+{todayCashIn.toFixed(2)} {currency}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] block">{isAr ? "صافي الكاش المتوقع:" : "Expected Cash:"}</span>
                    <span className="font-mono font-black text-slate-900">{(cashSales + todayCashIn - todayExpenses).toFixed(2)} {currency}</span>
                  </div>
                </div>
              </div>

              {/* Warehouse Overview Summary Card */}
              <div className="bg-white border-2 border-slate-200 p-3.5 rounded-2xl flex items-center justify-between shadow-2xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700">
                    <Boxes size={20} />
                  </div>
                  <div>
                    <span className="font-black text-xs text-slate-900 block">
                      {isAr ? "حالة المخزن وجرد الأصناف الحالي" : "Current Warehouse Inventory"}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {isAr 
                        ? `يوجد ${activeProducts.length} صنف مسجل بالمخزن (${lowStockCount} أصناف منخفضة المخزون)`
                        : `${activeProducts.length} items in stock (${lowStockCount} low stock)`}
                    </span>
                  </div>
                </div>
                <div className="text-left">
                  <span className="text-[10px] text-slate-500 block font-bold">{isAr ? "قيمة بضاعة المخزن بيع" : "Stock Retail Value"}</span>
                  <span className="font-mono font-black text-teal-800 text-sm">{totalStockRetailVal.toFixed(2)} {currency}</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: INVOICES & TRANSACTIONS */}
          {activeTab === "invoices" && (
            <div className="space-y-3 animate-fade-in">
              <div className="flex items-center justify-between">
                <span className="font-black text-xs text-slate-800">
                  {isAr ? `قائمة فواتير ومعاملات اليوم (${todaySales.length} فاتورة)` : `Today's Invoices (${todaySales.length})`}
                </span>
                <span className="text-[11px] font-mono font-bold text-emerald-700">
                  {isAr ? `إجمالي الفواتير: ${totalTodaySalesAmount.toFixed(2)} ${currency}` : `Total: ${totalTodaySalesAmount.toFixed(2)} ${currency}`}
                </span>
              </div>

              {todaySales.length === 0 ? (
                <div className="bg-white border border-slate-200 p-8 rounded-2xl text-center text-slate-400">
                  <Receipt size={32} className="mx-auto mb-2 opacity-50" />
                  <p className="text-xs font-bold">{isAr ? "لا توجد فواتير مبيعات مسجلة في هذا اليوم حتى الآن" : "No sales invoices recorded today yet"}</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[46vh] overflow-y-auto pr-1">
                  {todaySales.map((s, idx) => (
                    <div key={idx} className="bg-white border border-slate-200 p-3 rounded-xl shadow-2xs hover:border-emerald-300 transition-colors">
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-xs text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            #{s.num || idx + 1}
                          </span>
                          <span className="font-bold text-xs text-slate-800">{s.customer || (isAr ? "عميل عام" : "Walk-in Customer")}</span>
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-bold">
                            {s.method === "cash" ? (isAr ? "كاش" : "Cash") : s.method === "card" ? (isAr ? "شبكة/مدى" : "Card") : s.method === "transfer" ? (isAr ? "تحويل" : "Transfer") : (isAr ? "آجل" : "Credit")}
                          </span>
                        </div>
                        <div className="text-left font-mono">
                          <span className="font-black text-sm text-slate-900">{s.total.toFixed(2)}</span>
                          <span className="text-[9px] text-slate-500 mr-1">{currency}</span>
                        </div>
                      </div>

                      {/* Items row */}
                      <div className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100 flex flex-wrap gap-2">
                        {(s.items || []).map((it, itIdx) => (
                          <span key={itIdx} className="bg-white border border-slate-200 px-1.5 py-0.5 rounded text-[10px] text-slate-700">
                            {it.name} <b className="font-mono text-emerald-700">({it.qty} {it.unit || (it.isWeighted ? (isAr ? "كجم" : "kg") : (isAr ? "حبة" : "pc"))} × {it.price})</b>
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center justify-between mt-1 text-[10px] text-slate-400">
                        <span>{s.date ? new Date(s.date).toLocaleTimeString(isAr ? "ar-SA" : "en-US") : ""}</span>
                        <span>{isAr ? "الكاشير:" : "Cashier:"} {s.cashier || (isAr ? "العام" : "Staff")}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: WAREHOUSE & INVENTORY */}
          {activeTab === "inventory" && (
            <div className="space-y-3 animate-fade-in">
              {/* Search & Stock Overview */}
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <div className="relative flex-1 w-full">
                  <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={isAr ? "بحث في الأصناف بالمخزن (الاسم أو الباركود)..." : "Search products in warehouse..."}
                    className="w-full pl-3 pr-9 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold focus:outline-none focus:border-emerald-500"
                  />
                  {searchQuery && (
                    <button onClick={() => setSearchQuery("")} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs">✕</button>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0 text-xs">
                  <span className="bg-teal-50 border border-teal-200 text-teal-900 px-2.5 py-1.5 rounded-xl font-bold">
                    {isAr ? `إجمالي المخزن: ${activeProducts.length} صنف` : `Total: ${activeProducts.length} items`}
                  </span>
                </div>
              </div>

              {/* Warehouse Table */}
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                <div className="max-h-[46vh] overflow-y-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-100 text-slate-700 font-black sticky top-0 border-b border-slate-200 z-10">
                      <tr>
                        <th className="p-2.5">#</th>
                        <th className="p-2.5">{isAr ? "اسم المنتج بالمخزن" : "Product"}</th>
                        <th className="p-2.5">{isAr ? "الباركود" : "Barcode"}</th>
                        <th className="p-2.5">{isAr ? "الكمية المتبقية" : "Stock Qty"}</th>
                        <th className="p-2.5">{isAr ? "سعر البيع" : "Price"}</th>
                        <th className="p-2.5">{isAr ? "إجمالي القيمة" : "Total Value"}</th>
                        <th className="p-2.5">{isAr ? "الحالة" : "Status"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {filteredInventory.map((p, idx) => {
                        const qty = p.qty || 0;
                        const min = p.minQty ?? 5;
                        const isLow = qty <= min && qty > 0;
                        const isOut = qty <= 0;
                        const unitStr = p.unit || (p.isWeighted ? (isAr ? "كجم" : "kg") : (isAr ? "حبة" : "piece"));

                        return (
                          <tr key={p.id || idx} className="hover:bg-slate-50 transition-colors">
                            <td className="p-2.5 text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                            <td className="p-2.5">
                              <div className="flex items-center gap-1.5 font-black text-slate-900">
                                <span>{p.emoji || "📦"}</span>
                                <span>{p.name}</span>
                                {p.isWeighted && (
                                  <span className="bg-sky-100 text-sky-800 text-[9px] font-black px-1.5 py-0.2 rounded">
                                    ⚖️ {isAr ? "موزون" : "Scale"}
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-slate-400 block">{p.category || (isAr ? "عام" : "General")}</span>
                            </td>
                            <td className="p-2.5 font-mono text-slate-600 text-[11px]">{p.barcode || "-"}</td>
                            <td className="p-2.5">
                              <span className={`font-mono font-black text-xs ${
                                isOut ? "text-rose-600" : isLow ? "text-amber-600" : "text-emerald-700"
                              }`}>
                                {qty}
                              </span>
                              <span className="text-[10px] text-slate-500 mr-1">{unitStr}</span>
                            </td>
                            <td className="p-2.5 font-mono font-bold text-slate-800">
                              {(p.price || 0).toFixed(2)} {currency}
                            </td>
                            <td className="p-2.5 font-mono font-black text-teal-800">
                              {((p.price || 0) * qty).toFixed(2)} {currency}
                            </td>
                            <td className="p-2.5">
                              {isOut ? (
                                <span className="bg-rose-100 text-rose-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                                  {isAr ? "نفد ⚠️" : "Out of stock"}
                                </span>
                              ) : isLow ? (
                                <span className="bg-amber-100 text-amber-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                                  {isAr ? "منخفض ⚠️" : "Low stock"}
                                </span>
                              ) : (
                                <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                                  {isAr ? "متوفر ✓" : "In stock"}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* HUMAN READABLE EXPORTS SECTION (EXCEL + TEXT REPORT + PRINT) */}
          <div className="bg-white border-2 border-emerald-400/60 p-4 rounded-2xl space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSpreadsheet size={18} className="text-emerald-600" />
                <span className="font-black text-sm text-slate-900">
                  {isAr 
                    ? "📗 استخراج تقرير الوردية والمخزن بلغة البرنامج (Excel مقروء أو نص واضح):" 
                    : "📗 Export Shift & Warehouse Report in Human Language (Excel or Text):"}
                </span>
              </div>
              {downloaded && (
                <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 size={12} />
                  <span>{isAr ? "تم حفظ التقرير بنجاح" : "Report Saved"}</span>
                </span>
              )}
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              {isAr 
                ? "يحتوي التقرير على كافة المعاملات المالية وفواتير البيع بالإضافة إلى جرد شامل لكافة الأصناف المتبقية في المخزن بأسعارها وكمياتها، مكتوب بالعربية الواضحة ويفتح مباشرة على جهازك دون أي أكواد برمجية معقدة."
                : "The report includes all financial transactions, shift invoices, and complete warehouse stock with quantities and prices in readable format."}
            </p>

            {/* Main Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              {/* Button 1: Comprehensive Excel (.xlsx) */}
              <button
                type="button"
                onClick={handleDownloadExcelReport}
                className="py-3 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition-all cursor-pointer active:scale-95"
              >
                <FileSpreadsheet size={16} />
                <span>{isAr ? "تنزيل إكسل شامل (معاملات + مخزن) (.xlsx)" : "Download Excel Report (.xlsx)"}</span>
              </button>

              {/* Button 2: Plain Text Report (.txt) */}
              <button
                type="button"
                onClick={handleDownloadTextReport}
                className="py-3 px-3.5 bg-teal-600 hover:bg-teal-700 text-white font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-md shadow-teal-600/20 transition-all cursor-pointer active:scale-95"
              >
                <FileText size={16} />
                <span>{isAr ? "تنزيل تقرير نصي مقروء للمفكرة (.txt)" : "Download Text Report (.txt)"}</span>
              </button>

              {/* Button 3: Direct Print */}
              <button
                type="button"
                onClick={handlePrintDailyReport}
                className="py-3 px-3.5 bg-slate-800 hover:bg-slate-900 text-white font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer active:scale-95"
              >
                <Printer size={16} />
                <span>{isAr ? "طباعة التقرير الشامل (A4 / حراري)" : "Print Complete Report"}</span>
              </button>
            </div>

            {/* Developer technical backup + Auto-save toggle */}
            <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2.5">
              <label className="flex items-center gap-2 text-xs text-slate-700 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSaveEnabled}
                  onChange={(e) => setAutoSaveEnabled(e.target.checked)}
                  className="w-4 h-4 rounded accent-emerald-600 cursor-pointer"
                />
                <span>
                  {isAr 
                    ? "تنزيل تقرير الإكسل المقروء تلقائياً عند تأكيد الخروج مستقبلاً" 
                    : "Automatically download readable Excel report on exit"}
                </span>
              </label>

              {/* Technical developer backup button (isolated so cashier doesn't have to see raw code) */}
              <button
                type="button"
                onClick={handleDownloadJsonBackup}
                className="text-[11px] text-slate-500 hover:text-slate-800 font-bold underline cursor-pointer flex items-center gap-1"
                title={isAr ? "ملف مشفر للمبرمجين لنقل البيانات أو استعادتها" : "Technical developer backup"}
              >
                <ArrowDownToLine size={12} />
                <span>{isAr ? "نسخة أمان تقنية للمبرمجين (.json)" : "Developer JSON Backup (.json)"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="p-4 bg-slate-100 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 bg-white hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer transition-colors border border-slate-300"
          >
            {isAr ? "العودة للبرنامج ومتابعة البيع" : "Cancel & Return to POS"}
          </button>

          <button
            type="button"
            onClick={handleFinalExit}
            className="w-full sm:w-auto px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-rose-600/20 transition-all active:scale-95"
          >
            <LogOut size={15} />
            <span>{isAr ? "تأكيد إغلاق الوردية والخروج الآمن" : "Confirm Exit & Close Shift"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
