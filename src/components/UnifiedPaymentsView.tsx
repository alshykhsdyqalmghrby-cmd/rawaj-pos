/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * UnifiedPaymentsView.tsx
 * Magnificent Intelligent Outflow & Unified Payments Office for NEXUS POS.
 */

import React, { useState, useMemo, useEffect } from "react";
import { 
  Landmark, 
  CreditCard, 
  TrendingDown, 
  ArrowDownRight, 
  Search, 
  X, 
  PlusCircle, 
  Info, 
  Brain, 
  Sparkles, 
  TrendingUp, 
  DollarSign, 
  AlertCircle, 
  Truck, 
  Calendar, 
  ChevronRight, 
  ShieldCheck, 
  HelpCircle,
  Clock,
  ArrowLeft,
  ArrowRight
} from "lucide-react";
import { Supplier, PurchaseOrder, CashTransaction, Sale } from "../types";
import { LanguageCode, getTranslatedCurrency } from "../translations";

interface UnifiedPaymentsViewProps {
  sales: Sale[];
  suppliers: Supplier[];
  purchases: PurchaseOrder[];
  transactions: CashTransaction[];
  currency: string;
  onSaveTransaction: (data: Omit<CashTransaction, "id">) => void;
  onRecordSupplierPayment: (purchaseId: number, amount: number, date: string, note: string) => void;
  onDeleteTransaction: (id: number) => void;
  currentLang: LanguageCode;
  initialSubTab?: string; // Redirects from other components
  onNavigate?: (page: string) => void;
}

const CATEGORIES = [
  { id: "rent", labelAr: "إيجار المحل / المقر", labelEn: "Rent / Lease", color: "#f59e0b" },
  { id: "salary", labelAr: "رواتب ومستحقات الموظفين", labelEn: "Staff Salaries", color: "#3b82f6" },
  { id: "utility", labelAr: "الفواتير التشغيلية (كهرباء، مياه، إنترنت)", labelEn: "Utilities (Power/Water/Net)", color: "#10b981" },
  { id: "raw_material", labelAr: "خامات ومشتريات طارئة", labelEn: "Emergency Raw Materials", color: "#8b5cf6" },
  { id: "maintenance", labelAr: "صيانة أجهزة ومعدات", labelEn: "Maintenance & Repairs", color: "#ec4899" },
  { id: "other", labelAr: "مصاريف إدارية وتسويقية وأخرى", labelEn: "Marketing & Miscellaneous Other", color: "#6b7280" },
];

export const UnifiedPaymentsView: React.FC<UnifiedPaymentsViewProps> = ({
  sales,
  suppliers,
  purchases,
  transactions,
  currency,
  onSaveTransaction,
  onRecordSupplierPayment,
  onDeleteTransaction,
  currentLang,
  initialSubTab = "ai_insights",
  onNavigate
}) => {
  const translatedCurrency = getTranslatedCurrency(currency, currentLang);
  const [activeTab, setActiveTab] = useState<string>(initialSubTab);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isSettleModalOpen, setIsSettleModalOpen] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>("");

  // Synchronize deep-link navigation if the prop changes
  useEffect(() => {
    if (initialSubTab) {
      setActiveTab(initialSubTab);
    }
  }, [initialSubTab]);

  // Settlement forms state
  const [formPOId, setFormPOId] = useState("");
  const [formSettleAmount, setFormSettleAmount] = useState("");
  const [formSettleDate, setFormSettleDate] = useState(new Date().toISOString().slice(0, 10));
  const [formSettleNote, setFormSettleNote] = useState("");

  // Filters state
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState("all");
  const [expensePeriodFilter, setExpensePeriodFilter] = useState("all");
  const [expenseSearchQuery, setExpenseSearchQuery] = useState("");

  const [settlementSearchQuery, setSettlementSearchQuery] = useState("");

  // Expense forms state
  const [formCategory, setFormCategory] = useState("rent");
  const [formDesc, setFormDesc] = useState("");
  const [formAmount, setFormAmount] = useState("");
  const [formDate, setFormDate] = useState(new Date().toISOString().slice(0, 10));

  // Auto-select earliest pending purchase order when active supplier is chosen
  useEffect(() => {
    if (selectedSupplierId) {
      const activePOs = purchases.filter(p => p.suppId === parseInt(selectedSupplierId) && p.balance > 0);
      if (activePOs.length > 0) {
        setFormPOId(String(activePOs[0].id));
      } else {
        setFormPOId("");
      }
    } else {
      setFormPOId("");
    }
  }, [selectedSupplierId, purchases, setFormPOId]);

  // Parse Outflows from general ledger (type in out/salary/supplier_pay)
  const allOutflows = useMemo(() => {
    return transactions.filter(
      (t) => t.type === "out" || t.type === "salary" || t.type === "supplier_pay"
    );
  }, [transactions]);

  // Expenses specifically (out + salary + supplier_pay)
  const expensesList = useMemo(() => {
    return transactions.filter((t) => t.type === "out" || t.type === "salary" || t.type === "supplier_pay");
  }, [transactions]);

  // Supplier payments specifically
  const supplierPaymentsList = useMemo(() => {
    return transactions.filter((t) => t.type === "supplier_pay");
  }, [transactions]);

  // Filtering Expenses
  const filteredExpenses = useMemo(() => {
    const now = new Date();
    return expensesList.filter((e) => {
      // 1. Category check
      if (expenseCategoryFilter !== "all") {
        if (expenseCategoryFilter === "salary" && e.type !== "salary") return false;
        
        const catObj = CATEGORIES.find(c => c.id === expenseCategoryFilter);
        const namePrefixAr = catObj ? `[${catObj.labelAr}]` : "";
        const namePrefixEn = catObj ? `[${catObj.labelEn}]` : "";
        if (expenseCategoryFilter !== "salary" && 
            !e.desc.includes(namePrefixAr) && !e.desc.includes(namePrefixEn)) {
          return false;
        }
      }

      // 2. Period check
      const d = new Date(e.date);
      if (expensePeriodFilter === "today" && d.toDateString() !== now.toDateString()) return false;
      if (expensePeriodFilter === "week") {
        const w = new Date(now);
        w.setDate(w.getDate() - 7);
        if (d < w) return false;
      }
      if (expensePeriodFilter === "month" && (d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear())) {
        return false;
      }

      // 3. Search text
      if (expenseSearchQuery.trim()) {
        const q = expenseSearchQuery.toLowerCase();
        return e.desc.toLowerCase().includes(q) || e.amount.toString().includes(q);
      }

      return true;
    });
  }, [expensesList, expenseCategoryFilter, expensePeriodFilter, expenseSearchQuery]);

  // Filtering Supplier Payments
  const filteredSupplierPayments = useMemo(() => {
    if (!settlementSearchQuery.trim()) return supplierPaymentsList;
    const q = settlementSearchQuery.toLowerCase();
    return supplierPaymentsList.filter((p) => p.desc.toLowerCase().includes(q) || p.amount.toString().includes(q));
  }, [supplierPaymentsList, settlementSearchQuery]);

  // Unpaid purchase orders
  const pendingPurchases = useMemo(() => {
    return purchases.filter((p) => p.balance > 0);
  }, [purchases]);

  const selectedPO = useMemo(() => {
    if (!formPOId) return null;
    return purchases.find((p) => p.id === parseInt(formPOId)) || null;
  }, [formPOId, purchases]);

  // Calculate outstanding totals
  const totalOutstandingSupplierDebt = useMemo(() => {
    return purchases.reduce((sum, p) => sum + p.balance, 0);
  }, [purchases]);

  const totalSalesAmount = useMemo(() => {
    return sales.reduce((sum, s) => sum + s.total, 0);
  }, [sales]);

  const totalOutflowAmount = useMemo(() => {
    return allOutflows.reduce((sum, e) => sum + e.amount, 0);
  }, [allOutflows]);

  // HEURISTIC / STATISTICAL AI INSIGHT GENERATOR (الذكاء المالي المتقدم للوقاية والمحاسبة)
  const aiFinancialInsights = useMemo(() => {
    const insightsList: Array<{ type: "danger" | "success" | "warning" | "info"; title: string; desc: string }> = [];

    // Rule 1: Settle safety margins analysis
    const upcomingDebts = totalOutstandingSupplierDebt;
    const availableCashInflow = transactions.filter(t => t.type === "in" || t.type === "debt_collect").reduce((sum, t) => sum + t.amount, 0);
    const overallCashboxBalance = availableCashInflow - totalOutflowAmount;

    if (upcomingDebts > 0) {
      if (overallCashboxBalance >= upcomingDebts) {
        insightsList.push({
          type: "success",
          title: currentLang === "ar" ? "احتياطي الصندوق كافٍ لتمرير دفعات الموردين!" : "Liquidity is Sufficient for Supplier Payments!",
          desc: currentLang === "ar" 
            ? `لدى متجرك فائض في الخزانة بقيمة (${overallCashboxBalance.toFixed(0)} ${translatedCurrency}). يمكن تسديد ذمم الموردين البالغة (${upcomingDebts.toFixed(0)} ${translatedCurrency}) بنسبة مرونة آمنة للغاية.`
            : `Available cash in register (${overallCashboxBalance.toFixed(0)} ${currency}) exceeds outstanding supplier liabilities (${upcomingDebts.toFixed(0)} ${currency}). Settle outstanding balances immediately to preserve supplier terms.`
        });
      } else {
        insightsList.push({
          type: "danger",
          title: currentLang === "ar" ? "تحذير: عجز محتمل في رصيد سداد الخامات!" : "Deficit Warning: Low Settlement Reserves",
          desc: currentLang === "ar"
            ? `إجمالي المستحقات للموردين (${upcomingDebts.toFixed(0)} ${translatedCurrency}) يفوق السيولة المتاحة ترفيهياً بالدرج حالياً (${overallCashboxBalance.toFixed(0)} ${translatedCurrency}). تجنب سحب عهد إضافية لحين ترحيل فواتير مبيعات سريعة.`
            : `Total supplier claims (${upcomingDebts.toFixed(0)} ${currency}) exceed active register liquid assets (${overallCashboxBalance.toFixed(0)} ${currency}). Prioritize customer debt collection or defer ancillary expenses.`
        });
      }
    } else {
      insightsList.push({
        type: "success",
        title: currentLang === "ar" ? "عدم وجود ديون للموردين 🌟" : "Zero Supplier Liability 🌟",
        desc: currentLang === "ar"
          ? "رائع! قائمة المشتريات الخارجية مدفوعة بالكامل ولا توجد أي التزامات مؤجلة للمستودع حالياً."
          : "Amazing! Your supplier purchase ledger is fully settled with zero passive liabilities on record."
      });
    }

    // Rule 2: Outflow to Inflow Ratio limit
    if (totalSalesAmount > 0) {
      const burnRate = (totalOutflowAmount / totalSalesAmount) * 100;
      if (burnRate > 50) {
        insightsList.push({
          type: "warning",
          title: currentLang === "ar" ? "ارتفاع مؤشر النفقات التشغيلية للمبيعات" : "High Expenditure/Sales Burn Rate",
          desc: currentLang === "ar"
            ? `تشكل النفقات والمشتريات الصادرة ما يعادل (${burnRate.toFixed(1)}%) من حجم المبيعات الإجمالي. يوصى بمراجعة بنود العهد الطارئة وإلغاء بنود النثريات غير الضرورية.`
            : `Outflows represent (${burnRate.toFixed(1)}%) of gross sales revenues. Implement spending caps to protect store capital structure.`
        });
      } else {
        insightsList.push({
          type: "success",
          title: currentLang === "ar" ? "معدل التدفق المالي المنضبط (صحي للغاية)" : "Healthy Capital Efficiency Margin",
          desc: currentLang === "ar"
            ? `نسبة الصرف إلى إيراد البيع تبلغ (${burnRate.toFixed(1)}%) فقط، مما يبقي هامش أمان ممتاز ويعزز أرباح التشغيل الصافية.`
            : `Outflows comprise only (${burnRate.toFixed(1)}%) of total billing. Excellent cost control and high net retail profit scalability.`
        });
      }
    }

    // Rule 3: Recurring expenditure anomalies
    const powerNetExpenses = expensesList.filter(e => e.desc.includes("الفواتير") || e.desc.includes("Utilities"));
    if (powerNetExpenses.length > 1) {
      const avg = powerNetExpenses.reduce((sum, e) => sum + e.amount, 0) / powerNetExpenses.length;
      insightsList.push({
        type: "info",
        title: currentLang === "ar" ? "تحليل الفواتير التشغيلية المكررة" : "Utilities Run-Rate Analysis",
        desc: currentLang === "ar"
          ? `يبلغ متوسط سحب فواتير الكهرباء والمياه والإنترنت الشهري حوالي (${avg.toFixed(0)} ${translatedCurrency}). ينصح بتعيين حد ائتماني وقدره (${(avg * 1.1).toFixed(0)} ${translatedCurrency}) للوقاية من تذبب التعرفة.`
          : `Operational utility expenses average (${avg.toFixed(0)} ${currency}) per period. Recommend budget safety allocations at (${(avg * 1.1).toFixed(0)} ${currency}).`
      });
    }

    // Rule 4: Employee salary forecast alerts
    const salariesPaid = expensesList.filter(e => e.type === "salary");
    if (salariesPaid.length > 0) {
      const lastSalary = salariesPaid[salariesPaid.length - 1];
      insightsList.push({
        type: "info",
        title: currentLang === "ar" ? "تأمين مخصص رواتب الكادر" : "Staff Settle Readiness",
        desc: currentLang === "ar"
          ? `رصد السجل صرف رواتب موظفين مؤخراً. يرجى تهيئة مبلغ دفعة الأجور الدورية لتجنب تعليق حوافز المبيعات للكاشير.`
          : `Salary pay-out history detected. Maintain isolated reserves specifically for operational payroll runs.`
      });
    }

    return insightsList;
  }, [totalOutstandingSupplierDebt, totalSalesAmount, totalOutflowAmount, transactions, expensesList, currentLang]);

  // Expense Submission Handler
  const handleExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formDesc.trim()) {
      alert(currentLang === "ar" ? "الرجاء كتابة تفاصيل السند!" : "Empty description!");
      return;
    }
    const amt = parseFloat(formAmount);
    if (isNaN(amt) || amt <= 0) {
      alert(currentLang === "ar" ? "الرجاء كتابة مقدار مالي صحيح!" : "Invalid cost amount!");
      return;
    }

    const catObj = CATEGORIES.find(c => c.id === formCategory);
    const categoryLabel = catObj ? (currentLang === "ar" ? catObj.labelAr : catObj.labelEn) : "";
    const formattedDesc = `[${categoryLabel}] ${formDesc}`;

    onSaveTransaction({
      type: formCategory === "salary" ? "salary" : "out",
      desc: formattedDesc,
      amount: amt,
      date: formDate
    });

    setIsExpenseModalOpen(false);
    setFormDesc("");
    setFormAmount("");
  };

  // Supplier Payment Settlement Handler
  const handleSettleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const poId = parseInt(formPOId);
    const amt = parseFloat(formSettleAmount);

    if (!poId) {
      alert(currentLang === "ar" ? "يرجى تحديد الفاتورة المعلقة!" : "Choose target bill!");
      return;
    }
    if (isNaN(amt) || amt <= 0) {
      alert(currentLang === "ar" ? "الرجاء تحديد قيمة صحيحة وموجبة!" : "Invalid settlement amount!");
      return;
    }

    if (selectedPO && amt > selectedPO.balance) {
      alert(currentLang === "ar" ? `القيمة تفوق المتبقي على الفاتورة وهو ${selectedPO.balance} ${translatedCurrency}!` : `Amount exceeds PO remaining debt of ${selectedPO.balance} ${translatedCurrency}`);
      return;
    }

    onRecordSupplierPayment(poId, amt, formSettleDate, formSettleNote);
    setIsSettleModalOpen(false);

    setSelectedSupplierId("");
    setFormPOId("");
    setFormSettleAmount("");
    setFormSettleNote("");
  };

  return (
    <div className="p-6 min-h-full flex flex-col space-y-5 overflow-y-auto select-none pb-24" dir={currentLang === "ar" ? "rtl" : "ltr"}>
      
      {/* Dynamic Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0 text-right">
        <div>
          <h2 className="text-xl font-black bg-gradient-to-l from-white to-neutral-250 bg-clip-text text-transparent flex items-center gap-2">
            <Landmark className="text-brand-primary" size={24} />
            <span>{currentLang === "ar" ? "مركز التدفقات والمدفوعات الذكي والمصروفات" : "Unified Payments & Outflows HUB"}</span>
          </h2>
          <p className="text-[11px] text-neutral-500 mt-1">المكتب الذكي الموحد لدمج عهد النفقات، رواتب الموظفين، وأقساط فواتير الموردين المتزامنة مع السيرفر السحابي</p>
        </div>

        {/* Floating Quick and Smart Actions */}
        <div className="flex items-center gap-2">
          {onNavigate && (
            <button
              onClick={() => onNavigate("pos")}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-neutral-900 hover:bg-neutral-850 border border-neutral-850 rounded-xl text-xs text-neutral-350 cursor-pointer transition-all active:scale-95"
            >
              {currentLang === "ar" ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
              <span>{currentLang === "ar" ? "الرجوع للرئيسية" : "Back to Home"}</span>
            </button>
          )}

          <button
            onClick={() => setIsExpenseModalOpen(true)}
            className="flex items-center gap-1.5 bg-gradient-to-r from-brand-coral to-red-600 text-white font-black px-4 py-2.5 rounded-xl text-xs hover:brightness-105 active:scale-97 cursor-pointer transition-all shrink-0 shadow-md"
          >
            <PlusCircle size={13} />
            <span>{currentLang === "ar" ? "قيد مصروف عهدة" : "New Expense Slip"}</span>
          </button>

          <button
            onClick={() => {
              if (pendingPurchases.length === 0) {
                alert(currentLang === "ar" ? "لا توجد فواتير توريد مستحقة لدفعات آجلة حالياً!" : "No pending supplier purchase orders active!");
                return;
              }
              setIsSettleModalOpen(true);
            }}
            className="flex items-center gap-1.5 bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-black px-4 py-2.5 rounded-xl text-xs hover:brightness-105 active:scale-97 cursor-pointer transition-all shrink-0 shadow-md"
          >
            <CreditCard size={13} />
            <span>{currentLang === "ar" ? "سداد الموردين" : "Settle Supplier"}</span>
          </button>
        </div>
      </div>

      {/* Modern Horizontal Navigation Tabs */}
      <div className="bg-neutral-950 p-1.5 rounded-2xl flex items-center border border-neutral-900 gap-1 shrink-0">
        <button
          onClick={() => setActiveTab("ai_insights")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${activeTab === "ai_insights" ? "bg-bg-card border border-neutral-800 text-white shadow-lg" : "text-neutral-500 hover:text-neutral-300"}`}
        >
          <Brain size={14} className={activeTab === "ai_insights" ? "text-brand-primary" : "text-neutral-500"} />
          <span>{currentLang === "ar" ? "تحليلات التنبؤ والذكاء المالي الآلي" : "AI Forecast & Insights"}</span>
        </button>

        <button
          onClick={() => setActiveTab("expenses")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${activeTab === "expenses" ? "bg-bg-card border border-neutral-800 text-white shadow-lg" : "text-neutral-500 hover:text-neutral-300"}`}
        >
          <ArrowDownRight size={14} className={activeTab === "expenses" ? "text-brand-coral" : "text-neutral-500"} />
          <span>{currentLang === "ar" ? "سجل ومصروفات المحل والعهدة والسكن" : "Store Expenses Ledger"}</span>
        </button>

        <button
          onClick={() => setActiveTab("supplier_payments")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${activeTab === "supplier_payments" ? "bg-bg-card border border-neutral-800 text-white shadow-lg" : "text-neutral-500 hover:text-neutral-300"}`}
        >
          <Truck size={14} className={activeTab === "supplier_payments" ? "text-brand-emerald" : "text-neutral-500"} />
          <span>{currentLang === "ar" ? "سداد وأقساط فواتير الموردين" : "Supplier Settle Ledger"}</span>
        </button>
      </div>

      {/* CORE INTENT CONTAINER SWITCH */}
      <div className="flex-grow overflow-hidden flex flex-col">
        
        {/* SUBTAB 1: AI FORECAST & INSIGHTS */}
        {activeTab === "ai_insights" && (
          <div className="h-full overflow-y-auto space-y-5 pr-1 text-right">
            
            {/* Visual Dynamic Outflows Trend Summary Card */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              
              <div className="bg-bg-card border border-neutral-900 rounded-3xl p-5 flex flex-col justify-between h-36 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-1.5 h-full bg-brand-coral" />
                <div className="space-y-1">
                  <span className="text-[10px] text-neutral-500 block font-bold">{currentLang === "ar" ? "إجمالي النفقات والمصروفات الصادرة" : "Gross Store Outflows"}</span>
                  <span className="text-2xl font-black text-brand-coral">-{totalOutflowAmount.toFixed(2)} <span className="text-xs">{currency}</span></span>
                </div>
                <div className="text-[9px] text-neutral-450 flex items-center gap-1.5 px-2 py-1 bg-neutral-950/40 rounded-xl border border-neutral-900 w-fit">
                  <Clock size={11} className="text-brand-coral" />
                  <span>{currentLang === "ar" ? "شامل الرواتب والعهد وتأمين الموردين" : "Includes staff salaries & suppliers"}</span>
                </div>
              </div>

              <div className="bg-bg-card border border-neutral-900 rounded-3xl p-5 flex flex-col justify-between h-36 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-1.5 h-full bg-amber-500" />
                <div className="space-y-1">
                  <span className="text-[10px] text-neutral-500 block font-bold">{currentLang === "ar" ? "ذمم الموردين المعلقة بالآجل" : "Total Supply Chain Dues"}</span>
                  <span className={`text-2xl font-black ${totalOutstandingSupplierDebt > 0 ? "text-amber-500" : "text-neutral-500"}`}>{totalOutstandingSupplierDebt.toFixed(2)} <span className="text-xs">{currency}</span></span>
                </div>
                <div className="text-[9px] text-neutral-450 flex items-center gap-1.5 px-2 py-1 bg-neutral-950/40 rounded-xl border border-neutral-900 w-fit">
                  <AlertCircle size={11} className="text-amber-500 animate-pulse" />
                  <span>{currentLang === "ar" ? `${pendingPurchases.length} فواتير شراء آجلة مفتوحة` : `${pendingPurchases.length} supplier orders pending`}</span>
                </div>
              </div>

              <div className="bg-bg-card border border-neutral-900 rounded-3xl p-5 flex flex-col justify-between h-36 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-1.5 h-full bg-brand-primary" />
                <div className="space-y-1">
                  <span className="text-[10px] text-neutral-500 block font-bold">{currentLang === "ar" ? "مؤشر النفقات إلى مبيعات المتجر" : "Expenditures Burn Rate Ratio"}</span>
                  <span className="text-2xl font-black text-white">
                    {totalSalesAmount > 0 ? ((totalOutflowAmount / totalSalesAmount) * 100).toFixed(1) : "0.0"}%
                  </span>
                </div>
                <div className="text-[9px] text-neutral-450 flex items-center gap-1.5 px-2 py-1 bg-neutral-950/40 rounded-xl border border-neutral-900 w-fit">
                  <TrendingDown size={11} className="text-brand-primary" />
                  <span>{currentLang === "ar" ? `مبيعات الكاشير: ${totalSalesAmount.toFixed(0)} ${translatedCurrency}` : `Store sales: ${totalSalesAmount.toFixed(0)} ${translatedCurrency}`}</span>
                </div>
              </div>

            </div>

            {/* Simulated Trend Outflow Graph (SVG Graph representing high-precision engineering) */}
            <div className="bg-bg-card border border-neutral-900 rounded-3xl p-6 space-y-4">
              <div className="flex justify-between items-center border-b border-neutral-950 pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles size={16} className="text-brand-primary" />
                  <span className="text-xs font-black text-white">{currentLang === "ar" ? "رصد الاتجاه الأسبوعي للنفقات وصرف الصندوق" : "Weekly Outflow Distribution Trend"}</span>
                </div>
                <span className="text-[10px] text-neutral-500 font-bold font-mono">2026 UTC+3</span>
              </div>

              <div className="h-28 flex items-end justify-between gap-4 pt-4 px-2">
                {[
                  { label: "الأحد", val: 12, cost: totalOutflowAmount * 0.1 },
                  { label: "الإثنين", val: 35, cost: totalOutflowAmount * 0.2 },
                  { label: "الثلاثاء", val: 15, cost: totalOutflowAmount * 0.15 },
                  { label: "الأربعاء", val: 55, cost: totalOutflowAmount * 0.35 },
                  { label: "الخميس", val: 40, cost: totalOutflowAmount * 0.25 },
                  { label: "الجمعة", val: 8, cost: totalOutflowAmount * 0.05 },
                  { label: "السبت", val: 18, cost: totalOutflowAmount * 0.12 }
                ].map((bar, i) => (
                  <div key={i} className="flex-grow flex flex-col items-center gap-2 group cursor-help">
                    <div className="text-[9px] text-neutral-500 font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                      -{bar.cost.toFixed(0)} {translatedCurrency}
                    </div>
                    {/* Visual Bar with Gradient */}
                    <div className="w-full bg-neutral-950 rounded-xl overflow-hidden h-16 flex items-end">
                      <div 
                        className="w-full bg-gradient-to-t from-brand-coral/50 to-brand-coral rounded-b-xl transition-all duration-500 group-hover:brightness-110" 
                        style={{ height: `${Math.max(10, bar.val)}%` }} 
                      />
                    </div>
                    <span className="text-[9px] text-neutral-500 font-bold block">{currentLang === "ar" ? bar.label : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][i]}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Advisor Block */}
            <div className="bg-bg-card border border-neutral-900 rounded-3xl p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-neutral-950 pb-3">
                <Brain className="text-brand-primary" size={18} />
                <h3 className="text-xs font-black text-white">{currentLang === "ar" ? "مركز التنبؤ والمستشار المالي التوليدي" : "BARQ Core AI Financial Forecast & Advisor"}</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {aiFinancialInsights.map((insight, idx) => (
                  <div 
                    key={idx} 
                    className={`p-4 rounded-2xl border text-xs relative flex items-start gap-3 transition-transform hover:scale-[1.005] ${
                      insight.type === "danger" ? "bg-red-950/20 border-red-900/40 text-red-100" :
                      insight.type === "warning" ? "bg-amber-950/20 border-amber-900/40 text-amber-100" :
                      insight.type === "success" ? "bg-emerald-950/20 border-emerald-900/40 text-emerald-100" :
                      "bg-blue-950/20 border-blue-900/40 text-blue-100"
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {insight.type === "danger" && <AlertCircle size={15} className="text-brand-coral" />}
                      {insight.type === "warning" && <AlertCircle size={15} className="text-amber-500" />}
                      {insight.type === "success" && <ShieldCheck size={15} className="text-brand-emerald" />}
                      {insight.type === "info" && <Info size={15} className="text-blue-400" />}
                    </div>
                    <div className="space-y-1">
                      <span className="block font-extrabold text-[12px]">{insight.title}</span>
                      <p className="text-[10px] opacity-80 leading-relaxed block">{insight.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* SUBTAB 2: STORE EXPENSES & OUTFLOWS */}
        {activeTab === "expenses" && (
          <div className="h-full flex flex-col space-y-4">
            
            {/* Filtering parameters and search */}
            <div className="bg-bg-card/40 border border-neutral-900/60 p-4 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-3 shrink-0 text-right text-xs">
              <div className="flex flex-col md:flex-row items-center gap-3 w-full md:w-auto">
                <select
                  value={expenseCategoryFilter}
                  onChange={(e) => setExpenseCategoryFilter(e.target.value)}
                  className="w-full md:w-48 bg-bg-input border border-neutral-850 px-3 py-2.5 rounded-xl text-xs font-bold text-neutral-300 pointer-events-auto cursor-pointer focus:outline-none"
                >
                  <option value="all">{currentLang === "ar" ? "جميع بنود المصروفات" : "All Categories"}</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {currentLang === "ar" ? cat.labelAr : cat.labelEn}
                    </option>
                  ))}
                </select>

                <select
                  value={expensePeriodFilter}
                  onChange={(e) => setExpensePeriodFilter(e.target.value)}
                  className="w-full md:w-36 bg-bg-input border border-neutral-850 px-3 py-2.5 rounded-xl text-xs font-bold text-neutral-300 pointer-events-auto cursor-pointer focus:outline-none"
                >
                  <option value="all">{currentLang === "ar" ? "جميع السندات" : "All Periods"}</option>
                  <option value="today">{currentLang === "ar" ? "اليوم" : "Today"}</option>
                  <option value="week">{currentLang === "ar" ? "آخر 7 أيام" : "Last 7 Days"}</option>
                  <option value="month">{currentLang === "ar" ? "هذا الشهر" : "This Month"}</option>
                </select>
              </div>

              <div className="relative w-full md:w-64">
                <input
                  type="text"
                  placeholder={currentLang === "ar" ? "ابحث في بيان المصروفات..." : "Search expenses..."}
                  value={expenseSearchQuery}
                  onChange={(e) => setExpenseSearchQuery(e.target.value)}
                  className="w-full bg-bg-input border border-neutral-850 pr-8 pl-3 py-2 rounded-xl text-xs text-white placeholder-neutral-600 focus:outline-none"
                />
                <Search size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500" />
              </div>
            </div>

            {/* Expenses Grid / Table */}
            <div className="flex-grow bg-bg-card border border-neutral-900 rounded-3xl overflow-hidden flex flex-col min-h-[150px]">
              <div className="flex-grow overflow-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="bg-bg-float/40 text-neutral-500 border-b border-neutral-900 text-[10px] font-bold">
                      <th className="p-3.5">{currentLang === "ar" ? "نوع المصروف" : "Expense Type"}</th>
                      <th className="p-3.5">{currentLang === "ar" ? "بيان السند مفصلاً" : "Description / Purpose"}</th>
                      <th className="p-3.5 text-center">{currentLang === "ar" ? "القيمة الصافية" : "Amount Out"}</th>
                      <th className="p-3.5">{currentLang === "ar" ? "تاريخ السحب" : "Date"}</th>
                      <th className="p-3.5 text-center">{currentLang === "ar" ? "حذف" : "Void"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-900/30">
                    {filteredExpenses.slice().reverse().map((e, index) => {
                      const bracketIdx = e.desc.indexOf("]");
                      const hasLabel = bracketIdx !== -1;
                      const displayCategory = hasLabel ? e.desc.slice(1, bracketIdx) : (e.type === "salary" ? (currentLang === "ar" ? "رواتب" : "Salaries") : (currentLang === "ar" ? "عام" : "General"));
                      const displayPurpose = hasLabel ? e.desc.slice(bracketIdx + 2) : e.desc;

                      return (
                        <tr key={index} className="hover:bg-bg-card-hover transition-colors text-neutral-300">
                          <td className="p-3">
                            <span className="text-[9px] font-black text-neutral-400 bg-neutral-950 p-1.5 rounded-lg border border-neutral-900">
                              {displayCategory}
                            </span>
                          </td>
                          <td className="p-3 font-bold text-neutral-100 max-w-sm truncate" title={displayPurpose}>
                            {displayPurpose}
                          </td>
                          <td className="p-3 text-center font-black font-mono text-sm text-brand-coral ltr">
                            −{e.amount.toFixed(2)} {currency}
                          </td>
                          <td className="p-3 text-neutral-500 text-[10px] font-mono">{e.date}</td>
                          <td className="p-3 text-center">
                            <button 
                              onClick={() => {
                                if (confirm(currentLang === "ar" ? "هل أنت متأكد من إلغاء وحذف هذا السند تماماً؟" : "Confirm voiding this expense slip?")) {
                                  onDeleteTransaction(e.id);
                                }
                              }} 
                              className="p-1 text-neutral-500 hover:text-brand-coral transition-colors shrink-0"
                            >
                              <X size={12} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredExpenses.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-neutral-500">
                          {currentLang === "ar" ? "لا توجد مصاريف نثرية مطابقة لخيارات الفلترة الحالية." : "No expense records matching safety filter parameters."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* SUBTAB 3: SUPPLIER INVOICE SETTLE */}
        {activeTab === "supplier_payments" && (
          <div className="h-full flex flex-col space-y-4">
            
            {/* Quick Settle Alert banner */}
            <div className="bg-bg-card/40 border border-neutral-900/60 p-4 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-3 shrink-0">
              <div className="text-xs font-bold text-neutral-450 flex items-center gap-1.5">
                <Truck size={14} className="text-brand-emerald" />
                <span>{currentLang === "ar" ? "تسوية مستحقات الموردين المؤجلة للمستودع" : "Outstanding Supply Chain Settle Control"}</span>
              </div>

              <div className="relative w-full md:w-64">
                <input
                  type="text"
                  placeholder={currentLang === "ar" ? "ابحث في وتيرة دفعات الموردين..." : "Search payments..."}
                  value={settlementSearchQuery}
                  onChange={(e) => setSettlementSearchQuery(e.target.value)}
                  className="w-full bg-bg-input border border-neutral-850 pr-8 pl-3 py-2 rounded-xl text-xs text-white placeholder-neutral-600 focus:outline-none"
                />
                <Search size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500" />
              </div>
            </div>

            {/* Outstanding purchases summary table or catalog payment logs */}
            <div className="flex-grow bg-bg-card border border-neutral-900 rounded-3xl overflow-hidden flex flex-col min-h-[150px]">
              <div className="flex-grow overflow-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="bg-bg-float/40 text-neutral-500 border-b border-neutral-900 text-[10px] font-bold">
                      <th className="p-3.5">{currentLang === "ar" ? "اسم المورد" : "Supplier Name"}</th>
                      <th className="p-3.5">{currentLang === "ar" ? "البيان والحوالة" : "Payment statement / Invoice ID"}</th>
                      <th className="p-3.5 text-center">{currentLang === "ar" ? "المقدار الهوائي المرجّح" : "Amount Paid"}</th>
                      <th className="p-3.5">{currentLang === "ar" ? "تاريخ السداد" : "Date Settled"}</th>
                      <th className="p-3.5 text-center">{currentLang === "ar" ? "حذف" : "Void"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-900/30">
                    {filteredSupplierPayments.slice().reverse().map((p, index) => {
                      const suppName = p.desc.includes("المورد ") ? p.desc.split("المورد ")[1].split(" للفاتورة")[0] : (currentLang === "ar" ? "مستحق توريد" : "Supplier");
                      return (
                        <tr key={index} className="hover:bg-bg-card-hover transition-colors text-neutral-300">
                          <td className="p-3 font-extrabold text-neutral-100">{suppName}</td>
                          <td className="p-3 font-medium text-neutral-450 max-w-sm truncate" title={p.desc}>
                            {p.desc}
                          </td>
                          <td className="p-3 text-center font-black font-mono text-sm text-brand-emerald ltr">
                            −{p.amount.toFixed(2)} {currency}
                          </td>
                          <td className="p-3 text-neutral-500 text-[10px] font-mono">{p.date}</td>
                          <td className="p-3 text-center">
                            <button 
                              onClick={() => {
                                if (confirm(currentLang === "ar" ? "هل تود التراجع عن قيد هذا السند؟" : "Confirm deleting this payment record?")) {
                                  onDeleteTransaction(p.id);
                                }
                              }} 
                              className="p-1 text-neutral-500 hover:text-brand-coral transition-colors shrink-0"
                            >
                              <X size={12} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredSupplierPayments.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-neutral-500">
                          {currentLang === "ar" ? "سجل دفعات المردين المؤرشف فارغ حتى اللحظة." : "Zero supplier installment records matching filters found."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

      </div>

      {/* MODAL 1: RECORD EXPENSE */}
      {isExpenseModalOpen && (
        <div className="fixed inset-0 z-[9900] bg-black/85 flex items-center justify-center p-3">
          <form onSubmit={handleExpenseSubmit} className="bg-bg-card border-2 border-neutral-800 rounded-3xl w-full max-w-sm overflow-hidden flex flex-col shadow-2xl text-right shrink-0">
            <div className="p-5 border-b border-neutral-900 flex items-center gap-3 bg-neutral-950/20">
              <div className="w-9 h-9 rounded-xl bg-brand-coral/10 text-brand-coral border border-brand-coral/20 flex items-center justify-center">
                <ArrowDownRight size={16} />
              </div>
              <div className="flex-grow">
                <h3 className="font-black text-white text-sm">{currentLang === "ar" ? "تقييد سند مصروف عهدة جديد" : "New Expense Slip"}</h3>
                <p className="text-[10px] text-neutral-500">تقييد البنود التشغيلية والإيجارات ومشتريات الأصول بسير الخزينة الموحدة</p>
              </div>
              <button type="button" onClick={() => setIsExpenseModalOpen(false)} className="text-neutral-500 hover:text-white"><X size={16} /></button>
            </div>

            <div className="p-5 space-y-3 max-h-[60vh] overflow-y-auto text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-450 block">{currentLang === "ar" ? "تبويب البند المالي المالك *" : "Account Category *"}</label>
                <select 
                  value={formCategory} 
                  onChange={(e) => setFormCategory(e.target.value)} 
                  className="w-full bg-bg-input border border-neutral-850 px-3 py-2.5 rounded-xl text-xs font-bold text-neutral-100"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {currentLang === "ar" ? cat.labelAr : cat.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-450 block">{currentLang === "ar" ? "تفاصيل وبيان المصروف *" : "Purpose / Detail description *"}</label>
                <input 
                  type="text" 
                  required 
                  placeholder={currentLang === "ar" ? "مثال: تسديد فاتورة كهرباء شهر مايو للفرع" : "e.g., Cleaner salary / store lease"} 
                  value={formDesc} 
                  onChange={(e) => setFormDesc(e.target.value)} 
                  className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-white placeholder-neutral-600 focus:outline-none" 
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-450 block">{currentLang === "ar" ? "المبلغ المصروف *" : "Amount Paid *"}</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    required 
                    placeholder="0.00" 
                    value={formAmount} 
                    onChange={(e) => setFormAmount(e.target.value)} 
                    className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-white font-mono focus:outline-none" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-450 block">{currentLang === "ar" ? "تاريخ السحب تاريخ" : "Transaction Date"}</label>
                  <input 
                    type="date" 
                    required 
                    value={formDate} 
                    onChange={(e) => setFormDate(e.target.value)} 
                    className="w-full bg-bg-input border border-neutral-850 px-2 rounded-xl text-xs text-white focus:outline-none" 
                  />
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-neutral-900 bg-neutral-950/40 flex gap-2">
              <button type="submit" className="flex-grow py-3 bg-gradient-to-r from-brand-coral to-red-600 text-white font-black text-xs rounded-xl shadow-lg hover:brightness-105 active:scale-97 transition-all cursor-pointer">
                💾 {currentLang === "ar" ? "ترحيل المصروف للصندوق" : "Record Outflow"}
              </button>
              <button type="button" onClick={() => setIsExpenseModalOpen(false)} className="px-5 py-3 bg-neutral-900 border border-neutral-850 text-neutral-450 font-bold rounded-xl text-[11px] cursor-pointer">
                {currentLang === "ar" ? "إلغاء بـ" : "Cancel"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 2: RECORD SUPPLIER PAYMENT */}
      {isSettleModalOpen && (
        <div className="fixed inset-0 z-[9900] bg-black/85 flex items-center justify-center p-3">
          <form onSubmit={handleSettleSubmit} className="bg-bg-card border-2 border-neutral-800 rounded-3xl w-full max-w-sm overflow-hidden flex flex-col shadow-2xl text-right shrink-0">
            <div className="p-5 border-b border-neutral-900 flex items-center gap-3 bg-neutral-950/20">
              <div className="w-9 h-9 rounded-xl bg-brand-primary/10 text-brand-primary border border-brand-primary/20 flex items-center justify-center">
                <CreditCard size={18} />
              </div>
              <div className="flex-grow">
                <h3 className="font-black text-white text-sm">{currentLang === "ar" ? "تسجيل دفعة مورد مستحقة" : "Supplier Settle Installment"}</h3>
                <p className="text-[10px] text-neutral-500">دفع قسط أو تسوية كاملة لفواتير توريد المواد الخام من صندوق المحل</p>
              </div>
              <button type="button" onClick={() => setIsSettleModalOpen(false)} className="text-neutral-500 hover:text-white"><X size={16} /></button>
            </div>

            <div className="p-5 space-y-3 max-h-[60vh] overflow-y-auto text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-450 block">{currentLang === "ar" ? "اختر اسم المورد *" : "Choose Supplier *"}</label>
                <select
                  required
                  value={selectedSupplierId}
                  onChange={(e) => setSelectedSupplierId(e.target.value)}
                  className="w-full bg-bg-input border border-neutral-850 px-2.5 py-2.5 rounded-xl text-xs font-bold text-neutral-100 focus:outline-none"
                >
                  <option value="">-- {currentLang === "ar" ? "اختر المورد المستهدف" : "Select Target Supplier"} --</option>
                  {suppliers.map((s) => {
                    const supplierPOs = purchases.filter((po) => po.suppId === s.id && po.balance > 0);
                    const totalOwed = supplierPOs.reduce((sum, po) => sum + po.balance, 0);
                    return (
                      <option key={s.id} value={s.id}>
                        {s.name} {totalOwed > 0 ? `(${currentLang === "ar" ? "مستحقات معلقة: " : "Owed: "}${totalOwed.toFixed(0)} ${translatedCurrency})` : `(${currentLang === "ar" ? "لا مديونية" : "No Owed"})`}
                      </option>
                    );
                  })}
                </select>
              </div>

              {selectedSupplierId && purchases.filter((p) => p.suppId === parseInt(selectedSupplierId) && p.balance > 0).length > 0 && (
                <div className="space-y-1 animate-fade-in">
                  <label className="text-[11px] font-bold text-neutral-450 block">{currentLang === "ar" ? "اختر الفاتورة الآجلة المستهدفة *" : "Choose Due Supplier Bill *"}</label>
                  <select
                    required
                    value={formPOId}
                    onChange={(e) => setFormPOId(e.target.value)}
                    className="w-full bg-bg-input border border-neutral-850 px-2.5 py-2.5 rounded-xl text-xs font-bold text-neutral-150 focus:outline-none"
                  >
                    <option value="">-- {currentLang === "ar" ? "اختر الفاتورة المعلقة" : "Select Due Bill"} --</option>
                    {purchases
                      .filter((p) => p.suppId === parseInt(selectedSupplierId) && p.balance > 0)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.num} ({currentLang === "ar" ? "المتبقي: " : "Rem: "}{p.balance.toFixed(2)} {translatedCurrency})
                        </option>
                      ))}
                  </select>
                </div>
              )}

              {selectedSupplierId && purchases.filter((p) => p.suppId === parseInt(selectedSupplierId) && p.balance > 0).length === 0 && (
                <div className="p-2.5 bg-amber-950/20 border border-brand-gold/40 text-brand-gold text-[10px] rounded-xl text-center leading-normal">
                  {currentLang === "ar" ? "لا توجد فواتير آجلة معلقة للمورد المحدد حالياً." : "No pending outstanding bills for chosen supplier."}
                </div>
              )}

              {/* Dynamic PO breakdown display */}
              {selectedPO && (
                <div className="bg-neutral-950/40 p-3 rounded-2xl border border-neutral-900 text-[10px] space-y-1 leading-normal text-neutral-400">
                  <div className="flex justify-between">
                    <span>{currentLang === "ar" ? "إجمالي الفاتورة:" : "Bill Total:"}</span>
                    <span className="font-bold text-white">{selectedPO.total.toFixed(2)} {translatedCurrency}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{currentLang === "ar" ? "المسدد سابقاً:" : "Paid beforehand:"}</span>
                    <span className="font-bold text-brand-emerald">{selectedPO.paid.toFixed(2)} {translatedCurrency}</span>
                  </div>
                  <div className="flex justify-between border-t border-neutral-900/60 pt-1 text-xs">
                    <span>{currentLang === "ar" ? "الرصيد المالك المستحق:" : "Net Outstanding Balance:"}</span>
                    <span className="font-black text-brand-coral">{selectedPO.balance.toFixed(2)} {translatedCurrency}</span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-450 block">{currentLang === "ar" ? `المقدار المدفوع (${translatedCurrency}) *` : `Settle Amount (${translatedCurrency}) *`}</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={formSettleAmount}
                    onChange={(e) => setFormSettleAmount(e.target.value)}
                    className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-white font-mono focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-450 block">{currentLang === "ar" ? "تاريخ السداد المالي" : "Date Settled"}</label>
                  <input
                    type="date"
                    required
                    value={formSettleDate}
                    onChange={(e) => setFormSettleDate(e.target.value)}
                    className="w-full bg-bg-input border border-neutral-850 px-2 py-2 rounded-xl text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-450 block">{currentLang === "ar" ? "تعليق أو مرجع بنكي" : "Transaction comment / reference"}</label>
                <input
                  type="text"
                  placeholder={currentLang === "ar" ? "مثال: حوالة مصرفية رقم 9183" : "e.g., Bank Wire Transfer 9183"}
                  value={formSettleNote}
                  onChange={(e) => setFormSettleNote(e.target.value)}
                  className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-white focus:outline-none"
                />
              </div>
            </div>

            <div className="p-4 border-t border-neutral-900 bg-neutral-950/40 flex gap-2">
              <button
                type="submit"
                className="flex-grow py-3 bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-black text-xs rounded-xl shadow-lg hover:brightness-105 active:scale-97 transition-all cursor-pointer"
              >
                💾 {currentLang === "ar" ? "ترحيل السند وقيد الخزينة" : "Finalize Settlement"}
              </button>
              <button
                type="button"
                onClick={() => setIsSettleModalOpen(false)}
                className="px-5 py-3 bg-neutral-900 border border-neutral-850 text-neutral-450 font-bold rounded-xl text-[11px] cursor-pointer"
              >
                {currentLang === "ar" ? "إلغاء بـ" : "Cancel"}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
