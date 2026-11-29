/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { TrendingUp, FileSpreadsheet, Eye, Printer, Award, ArrowUpRight, Package, Receipt, ArrowLeft, ArrowRight, AlertTriangle, AlertCircle, ArrowDownRight, ShieldCheck, Sparkles } from "lucide-react";
import { Sale, Product, CashTransaction, SaleReturn } from "../types";
import { summarizeReturns, isRefundTx } from "../utils/returnsMath";
import { LanguageCode, getTranslatedCurrency } from "../translations";
import { ReportsHero, ReportsSignature } from "./ReportsHero";

interface ReportsViewProps {
  sales: Sale[];
  products: Product[];
  transactions: CashTransaction[];
  returns?: SaleReturn[];
  currency: string;
  onReprintReceipt: (sale: Sale) => void;
  onExportCSV: () => void;
  currentLang?: LanguageCode;
  onSendDailyReport?: () => void;
  onSendMonthlyReport?: () => void;
  storeName?: string;
  defaultPhone?: string;
  onNavigate?: (page: string) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  sales,
  products,
  transactions,
  returns = [],
  currency,
  onReprintReceipt,
  onExportCSV,
  currentLang = "ar",
  onSendDailyReport,
  onSendMonthlyReport,
  storeName = "",
  defaultPhone = "",
  onNavigate
}) => {
  const translatedCurrency = getTranslatedCurrency(currency, currentLang);
  const [period, setPeriod] = useState<"all" | "today" | "week" | "month">("all");
  const [activeTableTab, setActiveTableTab] = useState<"invoices" | "inventory">("invoices");
  const [waPhoneNumber, setWaPhoneNumber] = useState(defaultPhone || "");

  const filterSales = useMemo(() => {
    const now = new Date();
    return sales.filter((s) => {
      const d = new Date(s.date);
      if (period === "today") return d.toDateString() === now.toDateString();
      if (period === "week") {
        const w = new Date(now);
        w.setDate(w.getDate() - 7);
        return d >= w;
      }
      if (period === "month") {
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }
      return true;
    });
  }, [sales, period]);

  const filterReturns = useMemo(() => {
    const now = new Date();
    return returns.filter((r) => {
      const d = new Date(r.date);
      if (period === "today") return d.toDateString() === now.toDateString();
      if (period === "week") {
        const w = new Date(now);
        w.setDate(w.getDate() - 7);
        return d >= w;
      }
      if (period === "month") return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      return true;
    });
  }, [returns, period]);
  const retSum = useMemo(() => summarizeReturns(filterReturns, sales, products), [filterReturns, sales, products]);

  const stats = useMemo(() => {
    const count = filterSales.length;
    const revenue = filterSales.reduce((sum, s) => sum + s.total, 0) - retSum.refund;
    const tax = filterSales.reduce((sum, s) => sum + s.tax, 0) - retSum.tax;
    const itemQty = filterSales.reduce((sum, s) => sum + s.items.reduce((acc, i) => acc + i.qty, 0), 0) - retSum.units;
    return { count, revenue, tax, itemQty, refunds: retSum.refund };
  }, [filterSales, retSum]);

  // Comprehensive COGS, Outflows, and Intelligent Loss Item Detector
  const lossAnalysis = useMemo(() => {
    const lossItemsMap = new Map<string, {
      id: number | string;
      name: string;
      qty: number;
      sellingPriceAvg: number;
      costPrice: number;
      unitLoss: number;
      totalLoss: number;
    }>();

    let totalLossAmount = 0;
    let totalCogs = 0;

    filterSales.forEach((s) => {
      s.items.forEach((item) => {
        const p = products.find((prod) => prod.id === item.id);
        const cost = p ? (p.cost || 0) : 0;
        totalCogs += cost * item.qty;

        // An item sold at a price lower than its cost is a direct loss!
        if (cost > 0 && item.price < cost) {
          const unitLoss = cost - item.price;
          const totalItemLoss = unitLoss * item.qty;
          totalLossAmount += totalItemLoss;

          const key = String(item.id || item.name);
          const existing = lossItemsMap.get(key);
          if (existing) {
            existing.qty += item.qty;
            existing.totalLoss += totalItemLoss;
          } else {
            lossItemsMap.set(key, {
              id: item.id,
              name: item.name,
              qty: item.qty,
              sellingPriceAvg: item.price,
              costPrice: cost,
              unitLoss,
              totalLoss: totalItemLoss
            });
          }
        }
      });
    });

    const periodTransactions = transactions.filter((t) => {
      const d = new Date(t.date);
      const now = new Date();
      if (period === "today") return d.toDateString() === now.toDateString();
      if (period === "week") {
        const w = new Date(now);
        w.setDate(w.getDate() - 7);
        return d >= w;
      }
      if (period === "month") {
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }
      return true;
    });

    totalCogs -= retSum.cogs;

    const totalOutflows = periodTransactions
      .filter((t) => (t.type === "out" && !isRefundTx(t.desc)) || t.type === "salary" || t.type === "supplier_pay")
      .reduce((sum, t) => sum + t.amount, 0);

    const salesBeforeTax = Math.max(0, stats.revenue - stats.tax);
    const calculatedNet = salesBeforeTax - totalCogs - totalOutflows;
    const isNetLoss = calculatedNet < 0;
    const losingItems = Array.from(lossItemsMap.values()).sort((a, b) => b.totalLoss - a.totalLoss);

    return {
      cogs: totalCogs,
      totalOutflows,
      calculatedNet,
      isNetLoss,
      netLossAmount: isNetLoss ? Math.abs(calculatedNet) : 0,
      netProfitAmount: calculatedNet >= 0 ? calculatedNet : 0,
      losingItems,
      totalLossAmount,
      hasLosingItems: losingItems.length > 0
    };
  }, [filterSales, products, transactions, period, stats.revenue, stats.tax, retSum]);

  const netProfit = lossAnalysis.calculatedNet;

  // COMPLETE MULTI-DIMENSIONAL AUDIT RECONCILIATION
  const financeAudit = useMemo(() => {
    const periodTransactions = transactions.filter((t) => {
      const d = new Date(t.date);
      const now = new Date();
      if (period === "today") return d.toDateString() === now.toDateString();
      if (period === "week") {
        const w = new Date(now);
        w.setDate(w.getDate() - 7);
        return d >= w;
      }
      if (period === "month") {
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }
      return true;
    });

    const cogs = filterSales.reduce((sum, s) => {
      return sum + s.items.reduce((acc, item) => {
        const p = products.find(prod => prod.id === item.id);
        const itemCost = p ? (p.cost || 0) : 0;
        return acc + (itemCost * item.qty);
      }, 0);
    }, 0) - retSum.cogs;

    const posInflows = periodTransactions
      .filter((t) => t.type === "in")
      .reduce((sum, t) => sum + t.amount, 0);

    const debtCollections = periodTransactions
      .filter((t) => t.type === "debt_collect")
      .reduce((sum, t) => sum + t.amount, 0);

    const totalOutflows = periodTransactions
      .filter((t) => t.type === "out")
      .reduce((sum, t) => sum + t.amount, 0);

    const supplierPayments = periodTransactions
      .filter((t) => t.type === "supplier_pay")
      .reduce((sum, t) => sum + t.amount, 0);

    const salaryDisbursements = periodTransactions
      .filter((t) => t.type === "salary")
      .reduce((sum, t) => sum + t.amount, 0);

    const grossInflows = posInflows + debtCollections;
    const grossOutflows = totalOutflows + supplierPayments + salaryDisbursements;
    const netCashflow = grossInflows - grossOutflows;

    return {
      posInflows,
      debtCollections,
      totalOutflows,
      supplierPayments,
      salaryDisbursements,
      grossInflows,
      grossOutflows,
      netCashflow,
      cogs
    };
  }, [transactions, filterSales, products, period, retSum]);

  // SVG Daily Revenue Histogram calculation
  const chartData = useMemo(() => {
    const days: string[] = [];
    const values: number[] = [];
    const now = new Date();
    const locale = currentLang === "ar" ? "ar-SA" : "en-US";

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const str = d.toLocaleDateString(locale, { weekday: "short" });
      days.push(str);

      // Total daily sales
      const dailySales = sales.filter((s) => new Date(s.date).toDateString() === d.toDateString());
      const dailyRefunds = returns.filter((r) => new Date(r.date).toDateString() === d.toDateString()).reduce((sum, r) => sum + r.refund, 0);
      const dailySum = Math.max(0, dailySales.reduce((sum, s) => sum + s.total, 0) - dailyRefunds);
      values.push(dailySum);
    }

    const maxVal = Math.max(10, ...values);
    return { days, values, maxVal };
  }, [sales, returns, currentLang]);

  // Categories distribution
  const categoryChart = useMemo(() => {
    const catMap: Record<string, number> = {};
    filterSales.forEach((s) => {
      s.items.forEach((item) => {
        const p = products.find((x) => x.id === item.id);
        const cat = p ? p.category : "عام";
        catMap[cat] = (catMap[cat] || 0) + item.price * item.qty;
      });
    });

    const entries = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
    const totalRev = entries.reduce((sum, x) => sum + x[1], 0) || 1;
    return entries.map(([category, amount]) => ({
      category,
      amount,
      pct: Math.round((amount / totalRev) * 100)
    }));
  }, [filterSales, products]);

  // Top products
  const topProducts = useMemo(() => {
    const prodMap: Record<number, { name: string; emoji: string; qty: number; rev: number }> = {};
    filterSales.forEach((s) => {
      s.items.forEach((item) => {
        if (!prodMap[item.id]) {
          prodMap[item.id] = { name: item.name, emoji: item.emoji, qty: 0, rev: 0 };
        }
        prodMap[item.id].qty += item.qty;
        prodMap[item.id].rev += item.price * item.qty;
      });
    });

    return Object.values(prodMap).sort((a, b) => b.rev - a.rev).slice(0, 5);
  }, [filterSales]);

  // Inventory movement status: Initial/Sold/Remaining
  const inventoryMovement = useMemo(() => {
    return products
      .filter((p) => !p.is_deleted)
      .map((p) => {
        // Calculate total quantity sold for this product in the filtered period
        const soldQty = filterSales.reduce((sum, s) => {
          const item = s.items.find((item) => item.id === p.id);
          return sum + (item ? item.qty : 0);
        }, 0);

        const currentQty = p.qty;
        const initialQty = currentQty + soldQty;

        let status: "ok" | "low" | "empty" = "ok";
        if (currentQty <= 0) {
          status = "empty";
        } else if (currentQty <= (p.minQty || 5)) {
          status = "low";
        }

        return {
          id: p.id,
          name: p.name,
          emoji: p.emoji,
          category: p.category,
          initialQty,
          soldQty,
          currentQty,
          status,
        };
      });
  }, [products, filterSales]);

  const handleShareReportViaWhatsApp = () => {
    const periodLabel = 
      period === "today" ? (currentLang === "ar" ? "تقرير اليومية المالي" : "Daily Financial Report") :
      period === "week" ? (currentLang === "ar" ? "تقرير آخر 7 أيام" : "Last 7 Days Report") :
      period === "month" ? (currentLang === "ar" ? "تقرير الشهر الحالي المالي" : "Current Month Financial Report") :
      (currentLang === "ar" ? "التقرير المالي التراكمي الشامل" : "Cumulative Comprehensive Financial Report");

    const activeStore = storeName || (currentLang === "ar" ? "رواج" : "Rawaj");

    const messageText = currentLang === "ar" ?
`📊 *${periodLabel}*
----------------------------------------
*🏪 المتجر:* ${activeStore}
*📅 الفترة المحددة:* ${periodLabel}
*🕒 تاريخ التقرير:* ${new Date().toLocaleString("ar-SA")}
----------------------------------------
*📈 ملخص المبيعات والنشاط:*
▫️ عدد الفواتير المصدرة: ${stats.count} فاتورة
▫️ إجمالي المبيعات (شامل الضريبة): ${stats.revenue.toFixed(2)} ${translatedCurrency}
▫️ ضريبة القيمة المضافة ZATCA (15%): ${stats.tax.toFixed(2)} ${translatedCurrency}
▫️ إجمالي القطع المباعة: ${stats.itemQty} قطعة
----------------------------------------
*💰 المقبوضات والتدفقات النقدية:*
▫️ مقبوضات المبيعات (POS): ${financeAudit.posInflows.toFixed(2)} ${translatedCurrency}
▫️ تحصيلات الديون والآجل: ${financeAudit.debtCollections.toFixed(2)} ${translatedCurrency}
▫️ إجمالي السيولة الواردة: ${financeAudit.grossInflows.toFixed(2)} ${translatedCurrency}
▫️ إجمالي النفقات والرواتب المصروفة: -${financeAudit.grossOutflows.toFixed(2)} ${translatedCurrency}
▫️ صافي التدفق الفعلي بالخزينة: ${financeAudit.netCashflow.toFixed(2)} ${translatedCurrency}
▫️ تكلفة البضاعة المباعة (COGS): ${financeAudit.cogs.toFixed(2)} ${translatedCurrency}
▫️ صافي الأرباح التشغيلية المقدرة: ${netProfit.toFixed(2)} ${translatedCurrency}
----------------------------------------
*📦 حالة المخزون:*
▫️ المنتجات ذات المخزون المنخفض/المنتهي: ${inventoryMovement.filter(i => i.status === "low" || i.status === "empty").length} منتج
----------------------------------------
مستخرج تلقائيًا من نظام رواج الذكي! ⚡`
:
`📊 *${periodLabel}*
----------------------------------------
*🏪 Store:* ${activeStore}
*📅 Period:* ${periodLabel}
*🕒 Date Generated:* ${new Date().toLocaleString()}
----------------------------------------
*📈 Sales Summary:*
▫️ Invoices Issued: ${stats.count}
▫️ Gross Revenue (Tax Inc): ${stats.revenue.toFixed(2)} ${translatedCurrency}
▫️ VAT Tax Amount (15%): ${stats.tax.toFixed(2)} ${translatedCurrency}
▫️ Total Units Sold: ${stats.itemQty}
----------------------------------------
*💰 Cashflow & Outflows:*
▫️ POS Cash Inflows: ${financeAudit.posInflows.toFixed(2)} ${translatedCurrency}
▫️ Debt Collections: ${financeAudit.debtCollections.toFixed(2)} ${translatedCurrency}
▫️ Gross Cash Inflows: ${financeAudit.grossInflows.toFixed(2)} ${translatedCurrency}
▫️ Expenses & Outflows: -${financeAudit.grossOutflows.toFixed(2)} ${translatedCurrency}
▫️ Net Cashflow: ${financeAudit.netCashflow.toFixed(2)} ${translatedCurrency}
▫️ Cost of Goods Sold (COGS): ${financeAudit.cogs.toFixed(2)} ${translatedCurrency}
▫️ Estimated Net Profit: ${netProfit.toFixed(2)} ${translatedCurrency}
----------------------------------------
Generated automatically from Rawaj POS System! ⚡`;

    const cleanPhone = waPhoneNumber.replace(/[^0-9]/g, "");
    const waUrl = cleanPhone 
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageText)}`
      : `https://wa.me/?text=${encodeURIComponent(messageText)}`;
    window.open(waUrl, "_blank");
  };

  return (
    <div className="p-6 min-h-full flex flex-col space-y-5 overflow-y-auto select-none text-start pb-24" dir={currentLang === "ar" ? "rtl" : "ltr"}>
      
      {/* Header element */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div>
          <h2 className="text-xl font-black bg-gradient-to-l from-white to-slate-500 bg-clip-text text-transparent">
            {currentLang === "ar" ? "التقارير والمقاييس والتدقيق" : "Reports, Analytics & Audits"}
          </h2>
          <p className="text-[11px] text-slate-500 mt-1">
            {currentLang === "ar" 
              ? "معاينة سجل المبيعات، كفاءة الأرباح وتوزيع ضريبة ZATCA الإلكترونية" 
              : "Review transactions history, profitability, and ZATCA electronic tax breakdown"}
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          {onNavigate && (
            <button
              onClick={() => onNavigate("pos")}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-xl text-xs text-slate-600 cursor-pointer transition-all active:scale-95"
            >
              {currentLang === "ar" ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
              <span>{currentLang === "ar" ? "الرجوع للرئيسية" : "Back to Home"}</span>
            </button>
          )}

          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as any)}
            className="bg-bg-card border border-slate-300 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-600 focus:outline-none"
          >
            <option value="all">{currentLang === "ar" ? "كل الفترات الكلية" : "All Cumulative Periods"}</option>
            <option value="today">{currentLang === "ar" ? "اليوم" : "Today"}</option>
            <option value="week">{currentLang === "ar" ? "آخر 7 أيام" : "Last 7 Days"}</option>
            <option value="month">{currentLang === "ar" ? "هذا الشهر الحالي" : "This Current Month"}</option>
          </select>
          
          <button
            onClick={onExportCSV}
            className="flex items-center gap-1.5 border border-slate-200 bg-bg-card text-slate-600 font-bold px-3.5 py-2.5 rounded-xl text-xs hover:bg-slate-100 cursor-pointer"
          >
            <FileSpreadsheet size={13} />
            <span>{currentLang === "ar" ? "تصدير المبيعات CSV" : "Export Sales CSV"}</span>
          </button>
        </div>
      </div>

      <ReportsHero sales={sales} returns={returns} currency={translatedCurrency} storeName={storeName} lang={currentLang} />

      {/* Dynamic Dispatch Reports Panel */}
      <div className="bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 p-4 rounded-2xl flex flex-col xl:flex-row items-center justify-between gap-4 shrink-0 text-right">
        <div>
          <h4 className="text-xs font-black text-emerald-600 flex items-center gap-1.5 justify-start">
            <span>✨ {currentLang === "ar" ? "نظام التقارير والختام الذكي للتنبيهات والواتساب" : "Smart Closing & Report Dispatch Center"}</span>
          </h4>
          <p className="text-[10px] text-slate-600 mt-1">
            {currentLang === "ar"
              ? "قم بتصدير تقرير اليومية عند ختام اليوم، أو إرسال تقرير التدقيق الشامل لأي فترة مباشرةً عبر تطبيق WhatsApp أو نظام الإشعارات."
              : "Dispatch daily closing reports or end-of-month comprehensive analytics directly to the live notifications center or via WhatsApp."}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full xl:w-auto shrink-0 items-stretch sm:items-center justify-end">
          <div className="flex gap-2 shrink-0">
            <button
              onClick={onSendDailyReport}
              className="flex-grow sm:flex-grow-0 flex items-center justify-center gap-1.5 px-4 py-2.5 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 hover:border-emerald-500/50 rounded-xl text-emerald-600 font-extrabold text-xs cursor-pointer transition-all shrink-0 animate-pulse"
              title={currentLang === "ar" ? "إرسال تقرير اليومية لمركز الإشعارات" : "Send Daily closing report to notifications"}
            >
              <span>📊 {currentLang === "ar" ? "تقرير ختام اليوم" : "Send Daily Report"}</span>
            </button>
            <button
              onClick={onSendMonthlyReport}
              className="flex-grow sm:flex-grow-0 flex items-center justify-center gap-1.5 px-4 py-2.5 bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 hover:border-blue-500/50 rounded-xl text-blue-600 font-extrabold text-xs cursor-pointer transition-all shrink-0"
              title={currentLang === "ar" ? "إرسال تقرير الشهر لمركز الإشعارات" : "Send Monthly report to notifications"}
            >
              <span>📈 {currentLang === "ar" ? "تقرير الشهر" : "Send Monthly Report"}</span>
            </button>
          </div>
          
          <div className="flex gap-1.5 items-center bg-slate-50 border border-slate-200 p-1.5 rounded-xl shrink-0">
            <input
              type="text"
              placeholder={currentLang === "ar" ? "رقم جوال الواتساب..." : "WhatsApp number..."}
              value={waPhoneNumber}
              onChange={(e) => setWaPhoneNumber(e.target.value)}
              className="bg-transparent text-slate-800 placeholder-neutral-500 text-xs font-bold px-2 py-1 w-32 focus:outline-none text-center font-mono border-b border-slate-200 focus:border-[#2f8a7d]"
            />
            <button
              onClick={handleShareReportViaWhatsApp}
              className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-3 py-1.5 rounded-lg text-[11px] cursor-pointer transition-all whitespace-nowrap shadow-lg shadow-emerald-600/10"
            >
              <span>🟢 {currentLang === "ar" ? "إرسال عبر WhatsApp" : "Share on WA"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stats Grid panel with Net Profit & Loss in 5-Color Harmony */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 shrink-0">
        <div className="bg-white border border-slate-200 duration-150 p-4 rounded-2xl shadow-xs">
          <span className="text-[10px] text-slate-500 block mb-0.5 font-bold">
            {currentLang === "ar" ? "فواتير مبيعات الفترة" : "Invoice Count"}
          </span>
          <span className="text-2xl font-black text-sky-700 font-mono">{stats.count}</span>
        </div>
        
        <div className="bg-white border border-slate-200 duration-150 p-4 rounded-2xl shadow-xs">
          <span className="text-[10px] text-slate-500 block mb-0.5 font-bold">
            {currentLang === "ar" ? "إجمالي المبيعات المدفوعة" : "Gross Revenue Paid"}
          </span>
          <span className="text-2xl font-black text-emerald-700 font-mono">{stats.revenue.toFixed(0)} <span className="text-xs font-normal text-slate-500">{translatedCurrency}</span></span>
          {stats.refunds > 0 && <span className="block text-[10px] font-bold text-red-700 mt-0.5">{currentLang === "ar" ? `بعد خصم مرتجعات ${stats.refunds.toFixed(0)}` : `net of ${stats.refunds.toFixed(0)} returns`}</span>}
        </div>

        <div className="bg-white border border-slate-200 duration-150 p-4 rounded-2xl shadow-xs">
          <span className="text-[10px] text-slate-500 block mb-0.5 font-bold">
            {currentLang === "ar" ? "تكلفة البضاعة المباعة (COGS)" : "Cost of Goods Sold"}
          </span>
          <span className="text-2xl font-black text-slate-700 font-mono">{lossAnalysis.cogs.toFixed(0)} <span className="text-xs font-normal text-slate-500">{translatedCurrency}</span></span>
        </div>

        <div className="bg-white border border-slate-200 duration-150 p-4 rounded-2xl shadow-xs">
          <span className="text-[10px] text-slate-500 block mb-0.5 font-bold">
            {currentLang === "ar" ? "المصروفات والنثريات" : "Expenses & Outflows"}
          </span>
          <span className="text-2xl font-black text-amber-700 font-mono">{lossAnalysis.totalOutflows.toFixed(0)} <span className="text-xs font-normal text-slate-500">{translatedCurrency}</span></span>
        </div>

        <div className={`border duration-150 p-4 rounded-2xl relative overflow-hidden shadow-xs col-span-2 md:col-span-1 ${
          lossAnalysis.calculatedNet >= 0 
            ? "bg-emerald-50 border-emerald-300" 
            : "bg-rose-50 border-rose-300"
        }`}>
          <div className={`absolute top-0 right-0 w-1.5 h-full ${lossAnalysis.calculatedNet >= 0 ? "bg-emerald-500" : "bg-rose-500"}`} />
          <span className="text-[10px] text-slate-600 block mb-0.5 font-bold">
            {lossAnalysis.calculatedNet >= 0
              ? (currentLang === "ar" ? "صافي الأرباح (بعد المصروفات) ✓" : "Net Profit (Post Expenses)")
              : (currentLang === "ar" ? "صافي الخسائر (بعد المصروفات) ⚠️" : "Net Loss (Post Expenses)")}
          </span>
          <span className={`text-2xl font-black font-mono ${lossAnalysis.calculatedNet >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
            {lossAnalysis.calculatedNet >= 0 ? `+${lossAnalysis.netProfitAmount.toFixed(0)}` : `-${lossAnalysis.netLossAmount.toFixed(0)}`}{" "}
            <span className="text-xs font-normal text-slate-600">{translatedCurrency}</span>
          </span>
        </div>
      </div>

      {/* 🌟 ATTRACTIVE BLUE & GREEN LOSS DETECTOR & PROFIT ALERT PANEL */}
      {lossAnalysis.hasLosingItems ? (
        <div className="bg-gradient-to-r from-sky-50 via-teal-50 to-emerald-50 border-2 border-sky-400 p-4 sm:p-5 rounded-2xl shadow-sm space-y-3 animate-fade-in text-right">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-sky-200/80 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-black text-sky-950 flex items-center gap-2">
                  <span>{currentLang === "ar" ? "تنبيه الرقابة المالية: تم رصد مبيعات أصناف بأقل من سعر التكلفة (خسارة مباشرة)!" : "Financial Audit Alert: Items Sold Below Cost!"}</span>
                  <span className="bg-rose-500 text-white text-[9.5px] font-black px-2.5 py-0.5 rounded-full shadow-2xs">
                    {lossAnalysis.losingItems.length} {currentLang === "ar" ? "أصناف خاسرة" : "items"}
                  </span>
                </h4>
                <p className="text-[11px] text-sky-900 font-medium mt-0.5">
                  {currentLang === "ar" 
                    ? `إجمالي الخسارة المباشرة في هذه الأصناف: -${lossAnalysis.totalLossAmount.toFixed(2)} ${translatedCurrency}. يرجى الانتباه وتعديل سعر البيع أو التحقق من فاتورة الشراء والتكلفة.` 
                    : `Direct loss incurred on these items: -${lossAnalysis.totalLossAmount.toFixed(2)} ${translatedCurrency}.`}
                </p>
              </div>
            </div>
            <div className="text-left font-mono shrink-0 bg-white/80 border border-sky-200 px-3 py-1.5 rounded-xl shadow-2xs">
              <span className="text-[9.5px] text-sky-700 block font-bold">{currentLang === "ar" ? "إجمالي خسارة الأصناف" : "Total Loss on Items"}</span>
              <span className="text-base sm:text-lg font-black text-rose-600">-{lossAnalysis.totalLossAmount.toFixed(2)} {translatedCurrency}</span>
            </div>
          </div>

          {/* Losing items grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
            {lossAnalysis.losingItems.map((item, idx) => (
              <div key={idx} className="bg-white border-2 border-sky-300/80 p-3 rounded-xl shadow-xs space-y-1.5 hover:border-sky-500 transition-all">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-xs text-slate-900 truncate">{item.name}</span>
                  <span className="bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-black px-1.5 py-0.5 rounded-md font-mono shrink-0">
                    -{item.totalLoss.toFixed(2)} {translatedCurrency}
                  </span>
                </div>
                <div className="grid grid-cols-3 text-[10px] bg-slate-50 p-1.5 rounded-lg border border-slate-200 text-center font-bold">
                  <div>
                    <span className="text-slate-600 block text-[8px]">{currentLang === "ar" ? "سعر البيع" : "Sale Price"}</span>
                    <span className="text-sky-800 font-mono font-black">{item.sellingPriceAvg.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-slate-600 block text-[8px]">{currentLang === "ar" ? "سعر التكلفة" : "Cost Price"}</span>
                    <span className="text-slate-700 font-mono font-black">{item.costPrice.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-slate-600 block text-[8px]">{currentLang === "ar" ? "الكمية" : "Qty"}</span>
                    <span className="text-emerald-700 font-mono font-black">{item.qty}</span>
                  </div>
                </div>
                <div className="text-[9.5px] text-amber-900 flex items-center gap-1 font-bold">
                  <span>⚠️ خسارة القطعة: {item.unitLoss.toFixed(2)} {translatedCurrency} (سعر البيع أقل من التكلفة)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : lossAnalysis.isNetLoss ? (
        <div className="bg-gradient-to-r from-sky-50 via-teal-50 to-emerald-50 border-2 border-sky-400 p-4 rounded-2xl shadow-sm text-right space-y-1.5">
          <div className="flex items-center gap-2 text-sky-950 font-black text-xs sm:text-sm">
            <AlertCircle size={18} className="text-rose-600" />
            <span>{currentLang === "ar" ? "📉 تنبيه صافي الخسارة التشغيلية للفترة:" : "Operating Net Loss Notice:"}</span>
            <span className="bg-rose-100 text-rose-800 border border-rose-300 font-mono px-2 py-0.5 rounded-md text-xs font-black">
              -{lossAnalysis.netLossAmount.toFixed(2)} {translatedCurrency}
            </span>
          </div>
          <p className="text-[10.5px] text-sky-900 font-medium">
            {currentLang === "ar"
              ? `المصروفات التشغيلية (${lossAnalysis.totalOutflows.toFixed(0)} ${translatedCurrency}) وتكلفة البضاعة (${lossAnalysis.cogs.toFixed(0)} ${translatedCurrency}) تجاوزت الإيرادات المحققة للفترة.`
              : "Operating expenses and COGS exceeded revenues for this period."}
          </p>
        </div>
      ) : (
        <div className="bg-gradient-to-r from-sky-50 via-teal-50 to-emerald-50 border border-emerald-300 p-3 rounded-2xl shadow-2xs flex items-center justify-between text-xs text-right">
          <div className="flex items-center gap-2 text-emerald-950 font-bold">
            <ShieldCheck size={18} className="text-emerald-600 shrink-0" />
            <span>{currentLang === "ar" ? "✨ وضع الأرباح ممتاز: لا توجد أي أصناف مباعة بخسارة، ومعدل الربحية مطمئن وصحي." : "Healthy Margin: No loss items detected."}</span>
          </div>
          <span className="bg-emerald-600 text-white text-[10px] font-black px-2.5 py-0.5 rounded-full shrink-0 font-mono">
            +{lossAnalysis.netProfitAmount.toFixed(0)} {translatedCurrency}
          </span>
        </div>
      )}

      {/* SVG Charts layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 shrink-0">
        
        {/* Daily sales columns HISTOGRAM graph */}
        <div className="bg-bg-card border border-slate-200 p-4 rounded-2xl">
          <h4 className="text-xs font-black text-slate-600 mb-4 flex items-center gap-2">
            <TrendingUp size={13} className="text-brand-primary" />
            <span>{currentLang === "ar" ? "منحنى المبيعات اليومية (آخر 7 أيام)" : "Daily Revenue Chart (Last 7 Days)"}</span>
          </h4>
          
          <div className="h-44 w-full flex items-end justify-between px-2 pt-2 pb-6 relative">
            {chartData.values.map((v, i) => {
              const heightPct = Math.max(5, Math.round((v / chartData.maxVal) * 100));
              return (
                <div key={i} className="flex flex-col items-center flex-grow group relative h-full justify-end">
                  {/* Floating tooltip */}
                  <div className="absolute opacity-0 group-hover:opacity-100 bottom-full bg-slate-50 border border-slate-200 text-[10px] text-brand-primary font-black px-2 py-1 rounded shadow-md z-15 select-none pointer-events-none transition-all scale-95 group-hover:scale-100 mb-1 font-mono">
                    {v.toFixed(0)} {translatedCurrency}
                  </div>
                  
                  {/* Solid pillar column */}
                  <div 
                    className="w-8 rounded-t bg-gradient-to-t from-brand-primary/30 to-brand-primary shadow-glow transition-all duration-300"
                    style={{ height: `${heightPct}%` }}
                  />
                  
                  {/* Day string Label */}
                  <span className="absolute bottom-[-18px] text-[10px] text-slate-500 font-bold">
                    {chartData.days[i]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Category distribution donuts */}
        <div className="bg-bg-card border border-slate-200 p-4 rounded-2xl overflow-y-auto max-h-56">
          <h4 className="text-xs font-black text-slate-600 mb-3 flex items-center gap-2">
            <ArrowUpRight size={13} className="text-brand-secondary" />
            <span>{currentLang === "ar" ? "توزيع كفاءة مبيعات الكتالوج بالفئات" : "Catalog Category Sales Efficiency"}</span>
          </h4>

          {categoryChart.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-500">
              {currentLang === "ar" ? "لا توجد مبيعات لتصنيفها بعد." : "No sales parsed for classification yet."}
            </div>
          ) : (
            <div className="space-y-3 pt-1">
              {categoryChart.slice(0, 4).map((c, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold">
                    <span className="text-slate-600">{c.category}</span>
                    <span className="text-brand-secondary font-mono">{c.pct}% ({c.amount.toFixed(0)} {translatedCurrency})</span>
                  </div>
                  
                  <div className="h-2 bg-white rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-brand-primary to-brand-secondary rounded-full"
                      style={{ width: `${c.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* RESTFUL FINANCIAL AUDITING STATEMENT & CASH RECONCILIATION */}
      <div className="bg-bg-card border-2 border-slate-300 p-5 rounded-3xl shrink-0 flex flex-col space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-brand-emerald flex items-center justify-center border border-emerald-500/20">
              <ArrowUpRight size={16} />
            </div>
            <div>
              <h4 className="text-xs font-black text-slate-800">
                {currentLang === "ar" ? "مطابقات التدفقات النقدية والمطابقة الجنائية للعهد" : "Cash Flow Diagnostics & Financial Reconciliation Audit"}
              </h4>
              <p className="text-[10px] text-slate-500 mt-0.5">
                {currentLang === "ar" 
                  ? "تدقيق شامل لكافة المقبوضات وصرفيات الصناديق والموردين والرواتب" 
                  : "Comprehensive reconciliation of collections, cashbox expenses, supplier payments, and staff wages"}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-mono text-slate-600 bg-white px-2.5 py-1 rounded-full border border-slate-200">
            {currentLang === "ar" ? "ربط محاسبي مترابط ومحدث فورياً" : "Fully Synchronized & Realtime Ledger"}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Inflow column card */}
          <div className="bg-white border border-slate-200 p-4 rounded-2xl flex flex-col space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-black text-brand-emerald uppercase tracking-wider">
                {currentLang === "ar" ? "1. المقبوضات والتدفقات الداخلة (+)" : "1. Total Inflows & Collections (+)"}
              </span>
              <span className="text-xs text-brand-emerald font-black font-mono">
                +{financeAudit.grossInflows.toFixed(0)} {translatedCurrency}
              </span>
            </div>
            <div className="space-y-2 text-xs divide-y divide-neutral-900/40">
              <div className="flex justify-between pt-1">
                <span className="text-netrual-500">{currentLang === "ar" ? "مبيعات الكاش المباشرة (POS):" : "POS Store Cash In:"}</span>
                <span className="text-slate-600 font-bold font-mono">{financeAudit.posInflows.toFixed(0)} {translatedCurrency}</span>
              </div>
              <div className="flex justify-between pt-1.5">
                <span className="text-netrual-500">{currentLang === "ar" ? "مقبوضات ذمم وتحصيل ديون:" : "Collected Customer Debts:"}</span>
                <span className="text-slate-600 font-bold font-mono">{financeAudit.debtCollections.toFixed(0)} {translatedCurrency}</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-dashed border-slate-200">
                <span className="text-slate-600 font-extrabold">{currentLang === "ar" ? "مجموع التدفقات الداخلة:" : "Gross Collections:"}</span>
                <span className="text-brand-emerald font-black font-mono">{financeAudit.grossInflows.toFixed(0)} {translatedCurrency}</span>
              </div>
            </div>
          </div>

          {/* Outflow column card */}
          <div className="bg-white border border-slate-200 p-4 rounded-2xl flex flex-col space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-black text-brand-coral uppercase tracking-wider">
                {currentLang === "ar" ? "2. المصروفات والمبالغ الخارجة (-)" : "2. Total Outflows & Expenditures (-)"}
              </span>
              <span className="text-xs text-brand-coral font-black font-mono">
                -{financeAudit.grossOutflows.toFixed(0)} {translatedCurrency}
              </span>
            </div>
            <div className="space-y-2 text-xs divide-y divide-neutral-900/40">
              <div className="flex justify-between pt-1">
                <span className="text-netrual-500">{currentLang === "ar" ? "مصروفات عامة ونثرية وتشغيلية:" : "Operating & General Expenses:"}</span>
                <span className="text-slate-600 font-bold font-mono">{financeAudit.totalOutflows.toFixed(0)} {translatedCurrency}</span>
              </div>
              <div className="flex justify-between pt-1.5">
                <span className="text-netrual-500">{currentLang === "ar" ? "فواتير توريد الموردين والمشتروات:" : "Supplier Payments & Materials:"}</span>
                <span className="text-slate-600 font-bold font-mono">{financeAudit.supplierPayments.toFixed(0)} {translatedCurrency}</span>
              </div>
              <div className="flex justify-between pt-1.5">
                <span className="text-netrual-500">{currentLang === "ar" ? "رواتب الموظفين المصروفة:" : "Staff Salaries Paid:"}</span>
                <span className="text-slate-600 font-bold font-mono">{financeAudit.salaryDisbursements.toFixed(0)} {translatedCurrency}</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-dashed border-slate-200">
                <span className="text-slate-600 font-extrabold">{currentLang === "ar" ? "مجموع المبالغ الخارجة:" : "Gross Expenditures:"}</span>
                <span className="text-brand-coral font-black font-mono">{financeAudit.grossOutflows.toFixed(0)} {translatedCurrency}</span>
              </div>
            </div>
          </div>

          {/* Reconciliation Balance column card */}
          <div className="bg-white border border-slate-200 p-4 rounded-2xl flex flex-col space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-black text-brand-gold uppercase tracking-wider">
                {currentLang === "ar" ? "3. مقارنات الأرباح والتسوية المالية" : "3. Profit Margins & Reconciliation"}
              </span>
              <span className={`text-xs font-black font-mono ${financeAudit.netCashflow >= 0 ? "text-brand-emerald" : "text-brand-coral"}`}>
                {financeAudit.netCashflow >= 0 ? "+" : ""}{financeAudit.netCashflow.toFixed(0)} {translatedCurrency}
              </span>
            </div>
            <div className="space-y-2 text-xs divide-y divide-neutral-900/40">
              <div className="flex justify-between pt-1">
                <span className="text-netrual-500">{currentLang === "ar" ? "تكلفة شراء البضاعة المباعة (COGS):" : "Cost of Goods Sold (COGS):"}</span>
                <span className="text-slate-600 font-bold font-mono">{financeAudit.cogs.toFixed(0)} {translatedCurrency}</span>
              </div>
              <div className="flex justify-between pt-1.5">
                <span className="text-netrual-500">{currentLang === "ar" ? "صافي تدفق السيولة والدرج:" : "Net Treasury Cashflow:"}</span>
                <span className={`font-black font-mono ${financeAudit.netCashflow >= 0 ? "text-brand-emerald" : "text-brand-coral"}`}>
                  {financeAudit.netCashflow.toFixed(0)} {translatedCurrency}
                </span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-dashed border-slate-200">
                <span className="text-slate-600 font-extrabold">{currentLang === "ar" ? "صافي الدخل الربحي المحاسبي:" : "Accrued Net Profit:"}</span>
                <span className={`font-black font-mono ${netProfit >= 0 ? "text-brand-emerald" : "text-brand-coral"}`}>
                  {netProfit.toFixed(0)} {translatedCurrency}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Top Products & previous sales log panel scrolling area */}
      <div className="flex-grow grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-[450px] shrink-0">
        
        {/* Top Products rank checklist */}
        <div className="bg-bg-card border border-slate-200 p-4 rounded-2xl flex flex-col h-[400px] lg:h-full overflow-hidden">
          <h4 className="text-xs font-black text-slate-600 mb-3 flex items-center gap-2 shrink-0">
            <Award size={14} className="text-brand-gold font-black" />
            <span>{currentLang === "ar" ? "المنتجات الأكثر رواجاً ومبيعاً" : "Top Best Selling Products"}</span>
          </h4>

          <div className="flex-grow overflow-y-auto space-y-2 pr-1 text-xs">
            {topProducts.map((p, index) => {
              const bgColors = ["bg-yellow-500/10 border-yellow-500/30 text-brand-gold", "bg-neutral-300/10 border-neutral-300/20 text-neutral-300", "bg-orange-500/10 border-orange-500/20 text-orange-400"];
              return (
                <div 
                  key={index}
                  className="flex items-center gap-3 bg-white border border-slate-200 p-2.5 rounded-xl text-slate-600"
                >
                  <div className={`w-6 h-6 rounded-lg font-black text-center flex items-center justify-center shrink-0 border ${bgColors[index] || "bg-bg-float/40 border-slate-300 text-slate-500"}`}>
                    {index + 1}
                  </div>
                  <span className="text-xl shrink-0 w-8 h-8 rounded-lg flex items-center justify-center bg-bg-float/40 overflow-hidden">
                    {p.emoji && (p.emoji.startsWith("http") || p.emoji.startsWith("/") || p.emoji.startsWith("data:") || p.emoji.includes(".") || p.emoji.includes("static/")) ? (
                      <img src={p.emoji} alt={p.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      p.emoji || "📦"
                    )}
                  </span>
                  <div className="flex-grow min-w-0 leading-tight">
                    <span className="font-extrabold text-slate-700 truncate block text-xs">{p.name}</span>
                    <span className="text-[10px] text-slate-500 font-bold">{p.qty} {currentLang === "ar" ? "قطعة مباعة" : "units sold"}</span>
                  </div>
                  <span className="text-xs font-black text-brand-emerald ltr shrink-0">{p.rev.toFixed(0)} {translatedCurrency}</span>
                </div>
              );
            })}
            {topProducts.length === 0 && (
              <div className="text-center py-10 text-slate-500">
                {currentLang === "ar" ? "لا يوجد سجل مبيعات متوفر حالياً." : "No sold items history logged."}
              </div>
            )}
          </div>
        </div>

        {/* Previous sales register log table (2-widths span) or Inventory Movement */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl flex flex-col h-[400px] lg:h-full overflow-hidden">
          <div className="p-3 border-b border-slate-200 flex justify-between items-center bg-white shrink-0">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTableTab("invoices")}
                className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition-all ${
                  activeTableTab === "invoices"
                    ? "bg-brand-primary text-slate-800 shadow-sm shadow-brand-primary/20"
                    : "text-slate-600 hover:text-slate-800"
                }`}
              >
                <Receipt size={13} />
                <span>{currentLang === "ar" ? "فواتير المبيعات الصادرة" : "Issued Invoices"}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTableTab("inventory")}
                className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition-all ${
                  activeTableTab === "inventory"
                    ? "bg-brand-secondary text-slate-800 shadow-sm shadow-brand-secondary/20"
                    : "text-slate-600 hover:text-slate-800"
                }`}
              >
                <Package size={13} />
                <span>{currentLang === "ar" ? "حركة المخزون وتتبع الرصيد" : "Inventory Stock Movement"}</span>
              </button>
            </div>
            
            <span className="text-[10px] text-slate-500 font-bold hidden sm:inline">
              {activeTableTab === "invoices" 
                ? (currentLang === "ar" ? "آخر 30 فاتورة مبسطة" : "Last 30 simplified invoices")
                : (currentLang === "ar" ? "تتبع كميات (البدائي، المباع، المتبقي)" : "Track quantities (Initial, Sold, Remaining)")
              }
            </span>
          </div>

          <div className="flex-grow overflow-auto">
            {activeTableTab === "invoices" ? (
              <table className="w-full text-start text-xs" dir={currentLang === "ar" ? "rtl" : "ltr"}>
                <thead>
                  <tr className="bg-bg-input text-slate-500 border-b border-slate-200 text-[10px] font-bold">
                    <th className="p-3 text-start">{currentLang === "ar" ? "رقم الفاتورة" : "Invoice No."}</th>
                    <th className="p-3 text-start">{currentLang === "ar" ? "العميل" : "Customer"}</th>
                    <th className="p-3 text-start">{currentLang === "ar" ? "طريقة الدفع" : "Payment Method"}</th>
                    <th className="p-3 text-center">{currentLang === "ar" ? "المقدار" : "Quantity"}</th>
                    <th className="p-3 text-end">{currentLang === "ar" ? "الإجمالي" : "Total"}</th>
                    <th className="p-3 text-start">{currentLang === "ar" ? "التاريخ والوقت" : "Date & Time"}</th>
                    <th className="p-3 text-center">{currentLang === "ar" ? "إيصال" : "Receipt"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-900/40">
                  {[...filterSales].reverse().slice(0, 30).map((s, idx) => (
                    <tr key={idx} className="hover:bg-bg-card-hover transition-colors text-slate-600">
                      <td className="p-2.5 font-bold text-brand-primary text-start">{s.num}</td>
                      <td className="p-2.5 max-w-[100px] truncate text-start">{s.customer}</td>
                      <td className="p-2.5 text-start">
                        <span className="px-2 py-0.5 rounded bg-bg-float border border-slate-300 text-slate-600 text-[10px]">
                          {s.method}
                        </span>
                      </td>
                      <td className="p-2.5 text-center text-slate-500 font-bold">
                        {s.items.length} {currentLang === "ar" ? "قطع" : "items"}
                      </td>
                      <td className="p-2.5 text-end font-black text-brand-emerald ltr">{s.total.toFixed(2)}</td>
                      <td className="p-2.5 text-slate-500 text-[10px] text-start">
                        {new Date(s.date).toLocaleString(currentLang === "ar" ? "ar-SA" : "en-US", { hour: "numeric", minute: "numeric", month: "short", day: "numeric" })}
                      </td>
                      <td className="p-2.5 text-center">
                        <button
                          onClick={() => onReprintReceipt(s)}
                          className="p-1 text-slate-600 hover:text-brand-primary hover:bg-slate-100 rounded transition-colors cursor-pointer"
                          title={currentLang === "ar" ? "أعد عرض وطباعة الإيصال" : "Reprint & view receipt"}
                        >
                          <Printer size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filterSales.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-slate-500">
                        {currentLang === "ar" ? "قائمة المبيعات فارغة للفترة المحددة مسبقاً." : "Sales transaction history is clean or empty for the selected period."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-start text-xs" dir={currentLang === "ar" ? "rtl" : "ltr"}>
                <thead>
                  <tr className="bg-bg-input text-slate-500 border-b border-slate-200 text-[10px] font-bold">
                    <th className="p-3 text-start">{currentLang === "ar" ? "المنتج" : "Product"}</th>
                    <th className="p-3 text-center">{currentLang === "ar" ? "كان متوفر (مخزون أولي)" : "Initial Stock"}</th>
                    <th className="p-3 text-center">{currentLang === "ar" ? "الكمية المباعة" : "Sold Qty"}</th>
                    <th className="p-3 text-center">{currentLang === "ar" ? "المتبقي (المخزون الحالي)" : "Remaining Stock"}</th>
                    <th className="p-3 text-center">{currentLang === "ar" ? "حالة المخزون" : "Stock Status"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-900/40">
                  {inventoryMovement.map((item) => (
                    <tr key={item.id} className="hover:bg-bg-card-hover transition-colors text-slate-600">
                      <td className="p-2.5 text-start font-bold">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xl shrink-0 w-8 h-8 rounded bg-bg-float flex items-center justify-center overflow-hidden">
                            {item.emoji && (item.emoji.startsWith("http") || item.emoji.startsWith("/") || item.emoji.startsWith("data:") || item.emoji.includes(".") || item.emoji.includes("static/")) ? (
                              <img src={item.emoji} alt={item.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              item.emoji || "📦"
                            )}
                          </span>
                          <div className="min-w-0">
                            <span className="text-slate-700 truncate block text-xs">{item.name}</span>
                            <span className="text-[10px] text-slate-500 block font-bold">{item.category}</span>
                          </div>
                        </div>
                      </td>

                      <td className="p-2.5 text-center font-extrabold text-slate-600 font-mono text-sm">
                        {item.initialQty} <span className="text-[10px] text-slate-500 font-sans">{currentLang === "ar" ? "قطعة" : "pcs"}</span>
                      </td>

                      <td className="p-2.5 text-center font-extrabold text-brand-emerald font-mono text-sm">
                        {item.soldQty} <span className="text-[10px] text-slate-500 font-sans">{currentLang === "ar" ? "قطعة" : "pcs"}</span>
                      </td>

                      <td className={`p-2.5 text-center font-black font-mono text-sm ${item.currentQty <= 0 ? "text-brand-coral" : item.currentQty <= 5 ? "text-brand-gold" : "text-brand-secondary"}`}>
                        {item.currentQty} <span className="text-[10px] text-slate-500 font-sans">{currentLang === "ar" ? "قطعة" : "pcs"}</span>
                      </td>

                      <td className="p-2.5 text-center">
                        {item.status === "empty" && (
                          <span className="px-2.5 py-1 text-[10px] font-black rounded-full text-brand-coral bg-brand-coral/10 border border-brand-coral/20">
                            {currentLang === "ar" ? "نفذ بالكامل ❌" : "Out of Stock ❌"}
                          </span>
                        )}
                        {item.status === "low" && (
                          <span className="px-2.5 py-1 text-[10px] font-black rounded-full text-brand-gold bg-brand-gold/10 border border-brand-gold/20">
                            {currentLang === "ar" ? "شبه فارغ / منخفض ⚠️" : "Low Stock ⚠️"}
                          </span>
                        )}
                        {item.status === "ok" && (
                          <span className="px-2.5 py-1 text-[10px] font-black rounded-full text-brand-emerald bg-brand-emerald/10 border border-brand-emerald/20">
                            {currentLang === "ar" ? "متوفر كافي" : "In Stock"}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {inventoryMovement.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-slate-500">
                        {currentLang === "ar" ? "لا توجد منتجات مسجلة في الكتالوج لعرض تقاريرها." : "No registered products found in catalog."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>

      </div>

      <ReportsSignature lang={currentLang} />
    </div>
  );
};
