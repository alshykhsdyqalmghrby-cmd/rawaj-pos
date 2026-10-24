/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { 
  LogOut, 
  Download, 
  Printer, 
  CheckCircle2, 
  ArrowDownToLine, 
  DollarSign, 
  Receipt, 
  CreditCard, 
  Banknote, 
  ArrowUpRight, 
  X,
  HardDrive,
  ShieldCheck,
  Sparkles,
  Calendar,
  Clock,
  FileSpreadsheet,
  Boxes,
  AlertTriangle,
  TrendingDown,
  TrendingUp
} from "lucide-react";
import { Sale, CashTransaction, Product, Debt, Settings } from "../types";
import { LanguageCode } from "../translations";
import { downloadBackupJsonFile, createStoreBackupPayload } from "../utils/backupManager";
import { exportDailyTransactionsToExcel, exportProductsToExcel } from "../utils/excelManager";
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
  const [downloaded, setDownloaded] = useState(false);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(settings.autoBackupOnExit ?? true);
  const currency = settings.currency || "ر.س";

  if (!isOpen) return null;

  // Calculate Today's Sales & Metrics
  const todayStr = new Date().toISOString().split("T")[0];
  const todaySales = sales.filter(s => {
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

  // Today's Transactions
  const todayTransactions = transactions.filter(t => t.date && t.date.startsWith(todayStr));
  const todayExpenses = todayTransactions.filter(t => t.type === "out" || t.type === "salary" || t.type === "supplier_pay").reduce((acc, t) => acc + (t.amount || 0), 0);
  const todayCashIn = todayTransactions.filter(t => t.type === "in" || t.type === "debt_collect").reduce((acc, t) => acc + (t.amount || 0), 0);

  // Today's Cost of Goods Sold & Loss Items Audit
  let todayCogs = 0;
  const todayLossMap = new Map<string, { name: string; qty: number; unitLoss: number; totalLoss: number; salePrice: number; costPrice: number }>();

  todaySales.forEach(s => {
    s.items.forEach(item => {
      const p = products.find(prod => prod.id === item.id);
      const cost = p ? (p.cost || 0) : 0;
      todayCogs += cost * item.qty;

      if (cost > 0 && item.price < cost) {
        const unitLoss = cost - item.price;
        const totalLoss = unitLoss * item.qty;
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

  // Trigger Backup Download
  const handleDownloadBackup = () => {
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

      downloadBackupJsonFile(payload, "Daily_Close_Backup");
      setDownloaded(true);
    } catch (err) {
      console.error("Backup download error:", err);
      alert(currentLang === "ar" ? "حدث خطأ أثناء تنزيل النسخة الاحتياطية." : "Error downloading backup.");
    }
  };

  const handlePrintDailyReport = () => {
    const printWindow = window.open("", "_blank", "width=450,height=700");
    if (!printWindow) {
      alert(currentLang === "ar" ? "يرجى السماح بالنوافذ المنبثقة لطباعة التقرير." : "Please allow popups to print report.");
      return;
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html dir="${currentLang === "ar" ? "rtl" : "ltr"}">
      <head>
        <meta charset="utf-8">
        <title>تقرير الإقفال اليومي - ${settings.storeName}</title>
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; padding: 20px; color: #111; margin: 0; }
          .header { text-align: center; border-bottom: 2px dashed #999; padding-bottom: 12px; margin-bottom: 12px; }
          .title { font-size: 16px; font-weight: 900; margin: 0; }
          .store { font-size: 13px; font-weight: bold; color: #444; margin-top: 4px; }
          .time { font-size: 11px; color: #666; margin-top: 4px; }
          .section-title { font-size: 12px; font-weight: bold; background: #eee; padding: 4px 8px; border-radius: 4px; margin: 10px 0 6px; }
          .row { display: flex; justify-content: space-between; font-size: 12px; padding: 3px 0; }
          .row.bold { font-weight: bold; }
          .row.total { font-size: 13.5px; font-weight: 900; border-top: 1px solid #333; border-bottom: 1px solid #333; padding: 6px 0; margin-top: 6px; }
          .alert-box { background: #fee2e2; border: 1px solid #ef4444; color: #991b1b; padding: 8px; border-radius: 6px; margin-top: 10px; font-size: 11px; font-weight: bold; }
          .footer { text-align: center; font-size: 10px; color: #777; border-top: 1px dashed #ccc; margin-top: 16px; padding-top: 10px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">📊 تقرير الإقفال اليومي (Z-Report)</div>
          <div class="store">${settings.storeName}</div>
          <div class="time">${formatStoreDateTime(new Date(), settings, currentLang)}</div>
        </div>

        <div class="section-title">ملخص المبيعات اليومية</div>
        <div class="row"><span>عدد الفواتير المنفذة:</span><span style="font-family:monospace;font-weight:bold;">${totalTodayInvoicesCount} فاتورة</span></div>
        <div class="row"><span>إجمالي المبيعات الإجمالية:</span><span style="font-family:monospace;font-weight:bold;">${totalTodaySalesAmount.toFixed(2)} ${currency}</span></div>
        <div class="row"><span>إجمالي الضريبة المحتسبة:</span><span style="font-family:monospace;">${totalTodayTax.toFixed(2)} ${currency}</span></div>

        <div class="section-title">الأرباح والخسائر والرقابة اليومية</div>
        <div class="row"><span>تكلفة البضاعة المباعة (COGS):</span><span style="font-family:monospace;">${todayCogs.toFixed(2)} ${currency}</span></div>
        <div class="row"><span>المصروفات التشغيلية اليومية:</span><span style="font-family:monospace;color:#c00;">-${todayExpenses.toFixed(2)} ${currency}</span></div>
        <div class="row total" style="color: ${isTodayLoss ? '#b91c1c' : '#059669'};">
          <span>${isTodayLoss ? 'صافي الخسائر اليومية:' : 'صافي الأرباح اليومية:'}</span>
          <span style="font-family:monospace;">${isTodayLoss ? '-' : '+'}${Math.abs(todayNetProfitOrLoss).toFixed(2)} ${currency}</span>
        </div>

        ${todayLossItems.length > 0 ? `
          <div class="alert-box">
            ⚠️ تنبيه الرقابة: تم رصد ${todayLossItems.length} أصناف بيعت اليوم بأقل من سعر التكلفة (خسارة مباشرة: -${totalTodayLossAmount.toFixed(2)} ${currency})!
          </div>
        ` : ''}

        <div class="section-title">طرق الدفع والتحصيل</div>
        <div class="row"><span>نقداً (كاش):</span><span style="font-family:monospace;">${cashSales.toFixed(2)} ${currency}</span></div>
        <div class="row"><span>بطاقة (شبكة / مدى):</span><span style="font-family:monospace;">${cardSales.toFixed(2)} ${currency}</span></div>
        <div class="row"><span>تحويل بنكي:</span><span style="font-family:monospace;">${transferSales.toFixed(2)} ${currency}</span></div>
        ${mixedSales > 0 ? `<div class="row"><span>دفع مختلط:</span><span style="font-family:monospace;">${mixedSales.toFixed(2)} ${currency}</span></div>` : ""}

        <div class="section-title">حركة الصندوق والمصروفات</div>
        <div class="row"><span>مقبوضات وإيداعات:</span><span style="font-family:monospace;">+${todayCashIn.toFixed(2)} ${currency}</span></div>
        <div class="row"><span>مصروفات ومسحوبات:</span><span style="font-family:monospace;color:#c00;">-${todayExpenses.toFixed(2)} ${currency}</span></div>
        <div class="row total"><span>صافي التدفق النقدي:</span><span style="font-family:monospace;">${(cashSales + todayCashIn - todayExpenses).toFixed(2)} ${currency}</span></div>

        <div class="footer">
          <p>تم استخراج التقرير بنجاح عبر نظام برق كاشير المتكامل</p>
          <p>تاريخ النسخ الاحتياطي: ${todayStr}</p>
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

  const handleFinalExit = () => {
    if (autoSaveEnabled && !downloaded) {
      handleDownloadBackup();
    }
    if (onUpdateSettings) {
      onUpdateSettings({ ...settings, autoBackupOnExit: autoSaveEnabled });
    }
    onConfirmExit();
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in text-right">
      <div className="bg-white border-2 border-emerald-500/40 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden text-slate-900 my-auto">
        {/* Header - 5-Color Royal Slate / Teal Gradient */}
        <div className="bg-gradient-to-r from-sky-800 via-teal-800 to-emerald-800 p-5 border-b border-teal-700 flex items-center justify-between text-white">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center text-white shadow-md">
              <HardDrive size={24} className="animate-pulse" />
            </div>
            <div>
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <span>{currentLang === "ar" ? "تقرير ختام اليوم وحفظ النسخة الاحتياطية" : "Daily Closing & Local Disk Auto-Backup"}</span>
                <span className="bg-amber-400 text-slate-950 font-black text-[9px] px-2 py-0.5 rounded-full">
                  {currentLang === "ar" ? "حماية متقدمة" : "Protected"}
                </span>
              </h3>
              <p className="text-xs text-sky-100 mt-0.5">
                {currentLang === "ar" 
                  ? "معاينة أرباح وخسائر اليوم وتنزيل نسخة الأمان الكاملة لقرص جهازك" 
                  : "Review today's profit/loss and download complete backup to local storage"}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4 max-h-[72vh] overflow-y-auto bg-slate-50">
          {/* Today's Date Banner */}
          <div className="bg-white border border-slate-200 p-3 rounded-2xl flex items-center justify-between text-xs shadow-2xs">
            <div className="flex items-center gap-2 text-slate-700 font-bold">
              <Calendar size={15} className="text-sky-600" />
              <span>{formatStoreDateOnly(new Date(), settings, currentLang)}</span>
            </div>
            <div className="flex items-center gap-2 text-emerald-700 font-mono font-black">
              <Clock size={14} />
              <span>{formatStoreTimeOnly(new Date(), settings, currentLang)}</span>
            </div>
          </div>

          {/* Today's Sales Key Metrics in 5-Color Harmony */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-2xl text-center shadow-xs">
              <span className="text-[10px] text-emerald-800 font-bold block mb-1">
                {currentLang === "ar" ? "إجمالي مبيعات اليوم" : "Today's Total Sales"}
              </span>
              <span className="text-base font-black text-emerald-950 font-mono">
                {totalTodaySalesAmount.toFixed(2)}
              </span>
              <span className="text-[9px] text-emerald-700 block mt-0.5">{currency}</span>
            </div>

            <div className="bg-sky-50 border border-sky-200 p-3 rounded-2xl text-center shadow-xs">
              <span className="text-[10px] text-sky-800 font-bold block mb-1">
                {currentLang === "ar" ? "الفواتير المنجزة" : "Completed Invoices"}
              </span>
              <span className="text-base font-black text-sky-950 font-mono">
                {totalTodayInvoicesCount}
              </span>
              <span className="text-[9px] text-sky-700 block mt-0.5">{currentLang === "ar" ? "فاتورة" : "bills"}</span>
            </div>

            <div className="bg-amber-50 border border-amber-200 p-3 rounded-2xl text-center shadow-xs">
              <span className="text-[10px] text-amber-800 font-bold block mb-1">
                {currentLang === "ar" ? "النقد (الكاش)" : "Cash In Drawer"}
              </span>
              <span className="text-base font-black text-amber-950 font-mono">
                {cashSales.toFixed(2)}
              </span>
              <span className="text-[9px] text-amber-700 block mt-0.5">{currency}</span>
            </div>

            <div className="bg-purple-50 border border-purple-200 p-3 rounded-2xl text-center shadow-xs">
              <span className="text-[10px] text-purple-800 font-bold block mb-1">
                {currentLang === "ar" ? "مدفوعات الشبكة/البنك" : "Card & Bank"}
              </span>
              <span className="text-base font-black text-purple-950 font-mono">
                {(cardSales + transferSales).toFixed(2)}
              </span>
              <span className="text-[9px] text-purple-700 block mt-0.5">{currency}</span>
            </div>
          </div>

          {/* Today's Net Profit & Net Loss Card */}
          <div className={`p-4 rounded-2xl border-2 shadow-xs space-y-2 ${
            isTodayLoss
              ? "bg-rose-50 border-rose-300 text-rose-950"
              : "bg-gradient-to-r from-sky-50 via-teal-50 to-emerald-50 border-emerald-300 text-slate-900"
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {isTodayLoss ? <TrendingDown className="w-5 h-5 text-rose-600" /> : <TrendingUp className="w-5 h-5 text-emerald-600" />}
                <span className="font-black text-sm">
                  {isTodayLoss ? (currentLang === "ar" ? "صافي خسائر اليوم (بعد التكلفة والمصروفات) ⚠️" : "Today's Net Loss") : (currentLang === "ar" ? "صافي أرباح اليوم (بعد التكلفة والمصروفات) ✓" : "Today's Net Profit")}
                </span>
              </div>
              <span className={`text-xl font-black font-mono ${isTodayLoss ? "text-rose-700" : "text-emerald-700"}`}>
                {isTodayLoss ? `-${Math.abs(todayNetProfitOrLoss).toFixed(2)}` : `+${todayNetProfitOrLoss.toFixed(2)}`} {currency}
              </span>
            </div>
            <div className="grid grid-cols-2 text-xs bg-white/80 p-2 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-500 text-[10px] block">{currentLang === "ar" ? "تكلفة البضاعة المباعة اليوم:" : "Today COGS:"}</span>
                <span className="font-mono font-bold text-slate-800">{todayCogs.toFixed(2)} {currency}</span>
              </div>
              <div>
                <span className="text-slate-500 text-[10px] block">{currentLang === "ar" ? "المصروفات التشغيلية اليوم:" : "Today Expenses:"}</span>
                <span className="font-mono font-bold text-slate-800">{todayExpenses.toFixed(2)} {currency}</span>
              </div>
            </div>
          </div>

          {/* 🌟 ATTRACTIVE BLUE & GREEN LOSS ITEMS ALERT (IF ANY SOLD BELOW COST TODAY) */}
          {todayLossItems.length > 0 && (
            <div className="bg-gradient-to-r from-sky-50 via-teal-50 to-emerald-50 border-2 border-sky-400 p-4 rounded-2xl shadow-xs space-y-2.5">
              <div className="flex items-center justify-between gap-2 border-b border-sky-200/80 pb-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-sky-700 shrink-0" />
                  <span className="font-black text-xs text-sky-950">
                    {currentLang === "ar" ? "تنبيه الرقابة: تم بيع أصناف بأقل من سعر التكلفة اليوم!" : "Warning: Items sold below cost today!"}
                  </span>
                </div>
                <span className="bg-rose-500 text-white font-mono text-[9.5px] font-black px-2 py-0.5 rounded-full">
                  -{totalTodayLossAmount.toFixed(2)} {currency}
                </span>
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {todayLossItems.map((item, idx) => (
                  <div key={idx} className="bg-white p-2 rounded-xl border border-sky-200 flex items-center justify-between text-xs shadow-2xs">
                    <div>
                      <span className="font-black text-slate-900 block">{item.name}</span>
                      <span className="text-[10px] text-slate-500 font-mono">
                        بيع: {item.salePrice.toFixed(2)} | تكلفة: {item.costPrice.toFixed(2)} | الكمية: {item.qty}
                      </span>
                    </div>
                    <span className="font-black font-mono text-rose-600 text-xs">
                      -{item.totalLoss.toFixed(2)} {currency}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Backup & Excel Export to Device Box */}
          <div className="bg-white border-2 border-emerald-400/50 p-4 rounded-2xl space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSpreadsheet size={18} className="text-emerald-600" />
                <span className="font-extrabold text-sm text-slate-900">
                  {currentLang === "ar" ? "📗 حفظ نسخة مقروءة على جهازك (Excel .xlsx أو ملف الأمان):" : "📗 Save Readable Copy to Your Device (Excel or Backup):"}
                </span>
              </div>
              {downloaded && (
                <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 size={12} />
                  <span>{currentLang === "ar" ? "تم التحميل بنجاح" : "Downloaded"}</span>
                </span>
              )}
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              {currentLang === "ar"
                ? "يمكنك تنزيل المعاملات اليومية أو المنتجات في ملفات إكسل واضحة تفتح على الويندوز فوراً لتكون في أمان تام إذا تعطل النظام، بالإضافة لملف الأمان الشامل."
                : "Download human-readable Excel files for today's transactions and store products to safeguard your data."}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  exportDailyTransactionsToExcel(sales, transactions, settings.storeName, currency);
                  setDownloaded(true);
                }}
                className="py-3 px-3.5 bg-teal-600 hover:bg-teal-700 text-white font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-95"
              >
                <FileSpreadsheet size={16} />
                <span>{currentLang === "ar" ? "تنزيل إكسل فواتير ومعاملات اليوم (.xlsx)" : "Download Daily Sales Excel (.xlsx)"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  exportProductsToExcel(products, settings.storeName, currency);
                  setDownloaded(true);
                }}
                className="py-3 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-95"
              >
                <Boxes size={16} />
                <span>{currentLang === "ar" ? "تنزيل إكسل كافة المنتجات والمخزن (.xlsx)" : "Download Products Excel (.xlsx)"}</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="flex-1 py-2.5 px-3 bg-slate-50 hover:bg-slate-100 text-amber-900 border border-amber-300 font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
              >
                <ArrowDownToLine size={15} />
                <span>
                  {downloaded 
                    ? (currentLang === "ar" ? "إعادة تنزيل ملف الأمان الشامل (.json)" : "Re-download System Backup (.json)")
                    : (currentLang === "ar" ? "حفظ ملف الأمان الشامل (.json)" : "Save System Backup (.json)")}
                </span>
              </button>

              <button
                type="button"
                onClick={handlePrintDailyReport}
                className="py-2.5 px-3 bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 shrink-0"
              >
                <Printer size={15} />
                <span>{currentLang === "ar" ? "طباعة تقرير الإقفال (Z-Report)" : "Print Z-Report"}</span>
              </button>
            </div>

            {/* Auto-backup on exit checkbox */}
            <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs text-slate-700 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSaveEnabled}
                  onChange={(e) => setAutoSaveEnabled(e.target.checked)}
                  className="w-4 h-4 rounded accent-emerald-600 cursor-pointer"
                />
                <span>
                  {currentLang === "ar" 
                    ? "تنزيل وحفظ النسخة تلقائياً لجهازي عند كل خروج مستقبلاً" 
                    : "Automatically download and save backup file to device on every exit"}
                </span>
              </label>
              <span className="text-[10px] text-emerald-700 font-bold">
                {autoSaveEnabled ? (currentLang === "ar" ? "مفعل ✓" : "Active ✓") : ""}
              </span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-100 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 bg-white hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer transition-colors border border-slate-300"
          >
            {currentLang === "ar" ? "العودة للبرنامج ومتابعة البيع" : "Cancel & Return to POS"}
          </button>

          <button
            type="button"
            onClick={handleFinalExit}
            className="w-full sm:w-auto px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-rose-600/20 transition-all active:scale-95"
          >
            <LogOut size={15} />
            <span>{currentLang === "ar" ? "تأكيد إغلاق اليوم والخروج الآمن" : "Confirm Exit & Close Day"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
