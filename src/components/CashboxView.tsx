/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { 
  PlusCircle, 
  Wallet, 
  X, 
  Search, 
  Calendar, 
  Landmark, 
  Lock, 
  Unlock, 
  Printer, 
  ShieldCheck, 
  RefreshCw, 
  BarChart2, 
  Coins, 
  Receipt,
  FileSpreadsheet,
  ArrowLeft,
  ArrowRight
} from "lucide-react";
import { CashTransaction, Shift, Product } from "../types";
import { LanguageCode, getTranslatedCurrency } from "../translations";
import { CashVoucherModal } from "./CashVoucherModal";

interface CashboxViewProps {
  transactions: CashTransaction[];
  currency: string;
  onSaveTransaction: (data: Omit<CashTransaction, "id">) => void;
  onDeleteTransaction: (id: number) => void;
  onNavigate?: (page: string) => void;
  shifts: Shift[];
  onSaveShift: (newShift: Shift) => void;
  onUpdateShift: (updatedShift: Shift) => void;
  activeCashier: string;
  currentLang?: LanguageCode;
  products?: Product[];
  onUpdateProduct?: (id: number | null, data: Partial<Product>) => void;
  storeName?: string;
  storeVat?: string;
  storeAddress?: string;
  logoUrl?: string;
}

export const CashboxView: React.FC<CashboxViewProps> = ({
  transactions,
  currency,
  onSaveTransaction,
  onDeleteTransaction,
  onNavigate,
  shifts = [],
  onSaveShift,
  onUpdateShift,
  activeCashier = "مسؤول النظام",
  currentLang = "ar",
  products = [],
  onUpdateProduct,
  storeName = "برق كاشير",
  storeVat = "",
  storeAddress = "",
  logoUrl = ""
}) => {
  const translatedCurrency = getTranslatedCurrency(currency, currentLang);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [periodFilter, setPeriodFilter] = useState("all");
  const [activeTab, setActiveTab] = useState<"transactions" | "shifts">("transactions");

  // Cash Voucher and Statement Print Modal State
  const [selectedTxForPrint, setSelectedTxForPrint] = useState<CashTransaction | null>(null);
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);
  const [voucherPrintMode, setVoucherPrintMode] = useState<"single" | "statement">("single");

  const handlePrintSingleVoucher = (tx: CashTransaction) => {
    setSelectedTxForPrint(tx);
    setVoucherPrintMode("single");
    setIsVoucherModalOpen(true);
  };

  const handlePrintStatement = () => {
    setVoucherPrintMode("statement");
    setIsVoucherModalOpen(true);
  };

  // Form Fields for Manual Transactions
  const [formType, setFormType] = useState<"in" | "out">("in");
  const [formDesc, setFormDesc] = useState("");
  const [formAmount, setFormAmount] = useState("");
  const [formDate, setFormDate] = useState(new Date().toISOString().slice(0, 10));

  // Security Audit trail states for deletion
  const [deletingTxId, setDeletingTxId] = useState<number | null>(null);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [enteredPin, setEnteredPin] = useState("");
  const [pinError, setPinError] = useState("");

  // Shift Management States
  const [isShiftOpenModalOpen, setIsShiftOpenModalOpen] = useState(false);
  const [openStartingCash, setOpenStartingCash] = useState("0");

  // Sales Returns States
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [returnProductId, setReturnProductId] = useState<number | "">("");
  const [returnQty, setReturnQty] = useState<number>(1);
  const [returnAmount, setReturnAmount] = useState<string>("");
  const [returnPaymentMethod, setReturnPaymentMethod] = useState<"cash" | "card">("cash");
  const [returnReason, setReturnReason] = useState<string>("");

  const [isBlindCloseModalOpen, setIsBlindCloseModalOpen] = useState(false);
  const [blindCountedCash, setBlindCountedCash] = useState("");

  const [isZReportModalOpen, setIsZReportModalOpen] = useState(false);
  const [selectedZShift, setSelectedZShift] = useState<Shift | null>(null);

  // Active shift detection
  const activeShift = useMemo(() => {
    return shifts.find((s) => s.status === "open");
  }, [shifts]);

  // Read current system master PIN or default to '1234'
  const getSystemMasterPin = (): string => {
    return localStorage.getItem("nx_g_admin_pin") || "1234";
  };

  // Filter transactions based on period select
  const filteredTx = useMemo(() => {
    const now = new Date();
    return transactions.filter((t) => {
      const d = new Date(t.date);
      if (periodFilter === "today") return d.toDateString() === now.toDateString();
      if (periodFilter === "week") {
        const w = new Date(now);
        w.setDate(w.getDate() - 7);
        return d >= w;
      }
      if (periodFilter === "month") {
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }
      return true;
    });
  }, [transactions, periodFilter]);

  // Aggregate stats separating physical till cash drawer and cloud bank balances
  const stats = useMemo(() => {
    // 1. Inward Cash: Type is 'in' or 'debt_collect' AND it's NOT a bank payment (isBank !== true)
    const physicalInflow = filteredTx
      .filter((t) => (t.type === "in" || t.type === "debt_collect") && t.isBank !== true)
      .reduce((sum, t) => sum + t.amount, 0);

    // 2. Cloud Bank Inward: Type is 'in' or 'debt_collect' AND it is a bank/network payment (isBank === true)
    const cloudBankInflow = filteredTx
      .filter((t) => (t.type === "in" || t.type === "debt_collect") && t.isBank === true)
      .reduce((sum, t) => sum + t.amount, 0);

    // 3. Outward Cash: Type is 'out', 'salary', or 'supplier_pay' (always paid in cash / deducted from register drawer)
    const physicalOutflow = filteredTx
      .filter((t) => t.type === "out" || t.type === "salary" || t.type === "supplier_pay")
      .reduce((sum, t) => sum + t.amount, 0);

    // Net till balance = physical cash in - physical cash out
    const physicalBalance = physicalInflow - physicalOutflow;

    return {
      physicalInflow,
      cloudBankInflow,
      physicalOutflow,
      physicalBalance
    };
  }, [filteredTx]);

  // Calculate active shift financials for Z-Report comparison
  const activeShiftFinance = useMemo(() => {
    if (!activeShift) return null;
    const shiftTransactions = transactions.filter((t) => t.shiftId === activeShift.id);

    const cashIn = shiftTransactions
      .filter((t) => (t.type === "in" || t.type === "debt_collect") && t.isBank !== true)
      .reduce((sum, t) => sum + t.amount, 0);

    const bankIn = shiftTransactions
      .filter((t) => (t.type === "in" || t.type === "debt_collect") && t.isBank === true)
      .reduce((sum, t) => sum + t.amount, 0);

    const cashOut = shiftTransactions
      .filter((t) => t.type === "out" || t.type === "salary" || t.type === "supplier_pay")
      .reduce((sum, t) => sum + t.amount, 0);

    const expectedCashValue = activeShift.startingCash + cashIn - cashOut;

    return {
      cashIn,
      bankIn,
      cashOut,
      expected: expectedCashValue
    };
  }, [activeShift, transactions]);

  // Handle shift open submission
  const handleOpenShiftSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const startingValue = parseFloat(openStartingCash) || 0;

    const newShift: Shift = {
      id: Date.now(),
      isOpen: true,
      openTime: new Date().toISOString(),
      startingCash: startingValue,
      cashierName: activeCashier,
      status: "open"
    };

    onSaveShift(newShift);
    setIsShiftOpenModalOpen(false);

    // Also inject an audit log transaction to represent starting drawer balance
    onSaveTransaction({
      type: "in",
      desc: `[رصيد افتتاحي للدرج] تفعيل الوردية النشطة`,
      amount: startingValue,
      date: new Date().toISOString().slice(0, 10),
      paymentMethod: "cash",
      isBank: false,
      cashier: activeCashier,
      shiftId: newShift.id
    });
  };

  // Handle blind close submission
  const handleBlindCloseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShift || !activeShiftFinance) return;

    const counted = parseFloat(blindCountedCash);
    if (isNaN(counted) || counted < 0) {
      alert("الرجاء إدخال رصيد درج كاشير معدود دقيق!");
      return;
    }

    const expected = activeShiftFinance.expected;
    const discrepancy = counted - expected; // positive is excess, negative is deficit

    // Complete active shift object with closing statistics
    const updatedShift: Shift = {
      ...activeShift,
      isOpen: false,
      status: "closed",
      closeTime: new Date().toISOString(),
      expectedCash: expected,
      countedCash: counted,
      discrepancy: discrepancy
    };

    onUpdateShift(updatedShift);
    setIsBlindCloseModalOpen(false);
    setSelectedZShift(updatedShift);
    setIsZReportModalOpen(true);

    // Reset blind input
    setBlindCountedCash("");
  };

  // Handle transaction submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShift) {
      alert("⚠️ عذراً، لا توجد وردية مفتوحة حالياً! يجب بدء الوردية الافتتاحية أولاً لتتمكن من تدوين حركات الصندوق.");
      return;
    }

    if (!formDesc.trim()) {
      alert("يرجى تدوين وصف مبسط للحركة!");
      return;
    }
    const amt = parseFloat(formAmount);
    if (isNaN(amt) || amt <= 0) {
      alert("الرجاء إدخال قيمة مالية صحيحة!");
      return;
    }

    onSaveTransaction({
      type: formType,
      desc: formDesc,
      amount: amt,
      date: formDate,
      paymentMethod: "cash",
      isBank: false,
      cashier: activeCashier,
      shiftId: activeShift.id
    });

    setIsModalOpen(false);
    setFormDesc("");
    setFormAmount("");
  };

  // Helper handlers for Returns
  const handleProductChange = (prodId: number | "") => {
    setReturnProductId(prodId);
    if (prodId) {
      const prod = products.find(p => p.id === prodId);
      if (prod) {
        setReturnAmount((prod.price * returnQty).toFixed(2));
      }
    } else {
      setReturnAmount("");
    }
  };

  const handleQtyChange = (qty: number) => {
    setReturnQty(qty);
    if (returnProductId) {
      const prod = products.find(p => p.id === returnProductId);
      if (prod) {
        setReturnAmount((prod.price * qty).toFixed(2));
      }
    }
  };

  const handleReturnSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShift) {
      alert("⚠️ عذراً، لا توجد وردية مفتوحة حالياً! يجب بدء الوردية الافتتاحية أولاً لتتمكن من تسجيل مرتجع.");
      return;
    }
    if (!returnProductId) {
      alert("⚠️ الرجاء اختيار المنتج المراد إرجاعه.");
      return;
    }
    const prod = products.find(p => p.id === returnProductId);
    if (!prod) {
      alert("⚠️ المنتج غير صالح!");
      return;
    }
    const qtyNum = returnQty;
    if (qtyNum <= 0) {
      alert("⚠️ الرجاء إدخال كمية صحيحة!");
      return;
    }
    const amountNum = parseFloat(returnAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      alert("⚠️ الرجاء إدخال مبلغ صحيح!");
      return;
    }

    // 1. Save cash transaction as an "out" type (cash outflow)
    onSaveTransaction({
      type: "out",
      desc: `[مرتجع مبيعات] ${prod.emoji} ${prod.name} (×${qtyNum}) ${returnReason ? `- ${returnReason}` : ""}`,
      amount: amountNum,
      date: new Date().toISOString().slice(0, 10),
      paymentMethod: returnPaymentMethod === "cash" ? "cash" : "card",
      isBank: returnPaymentMethod === "card",
      cashier: activeCashier,
      shiftId: activeShift.id
    });

    // 2. Increment stock in Inventory
    if (onUpdateProduct) {
      onUpdateProduct(prod.id, {
        qty: (prod.qty || 0) + qtyNum
      });
    }

    alert(`🔄 تم تسجيل المرتجع بنجاح!\n- تم إرجاع ${qtyNum} وحدة من (${prod.name}) للمخزن.\n- تم رد مبلغ ${amountNum.toFixed(2)} ${translatedCurrency} للعميل.`);
    setIsReturnModalOpen(false);
    // Reset fields
    setReturnProductId("");
    setReturnQty(1);
    setReturnAmount("");
    setReturnReason("");
  };

  // Trigger secure PIN confirmation modal for safe transaction auditing
  const startSecureDelete = (id: number) => {
    setDeletingTxId(id);
    setEnteredPin("");
    setPinError("");
    setIsPinModalOpen(true);
  };

  const handleVerifyPinDelete = (e: React.FormEvent) => {
    e.preventDefault();
    const systemPin = getSystemMasterPin();

    if (enteredPin === systemPin) {
      if (deletingTxId !== null) {
        onDeleteTransaction(deletingTxId);
        setIsPinModalOpen(false);
        setDeletingTxId(null);
      }
    } else {
      setPinError("⚠️ الرمز السري المدخل غير صحيح! صلاحيات الحذف حصرية لمسؤول النظام كإجراء أمان محاسبي غير قابل للعبث.");
    }
  };

  const handlePrintZReport = () => {
    window.print();
  };

  return (
    <div className="p-6 min-h-full flex flex-col space-y-5 overflow-y-auto select-none pb-24 text-right">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 no-print">
        <div>
          <h2 className="text-xl font-black bg-gradient-to-l from-white to-neutral-250 bg-clip-text text-transparent">
            إدارة الصندوق النقدي والخزينة
          </h2>
          <p className="text-[11px] text-neutral-500 mt-1">
            مكتب تدقيق الخزينة الموحد: تتبع حركات السيولة المباشرة مع عزل الكروت البنكية عن الصندوق الفعلي لضمان تصفير العجز والزيادة
          </p>
        </div>
        
        <div className="flex flex-wrap gap-2">
          {onNavigate && (
            <button
              onClick={() => onNavigate("pos")}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-neutral-900 hover:bg-neutral-850 border border-neutral-850 rounded-xl text-xs text-neutral-350 cursor-pointer transition-all active:scale-95"
            >
              {currentLang === "ar" ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
              <span>{currentLang === "ar" ? "الرجوع للرئيسية" : "Back to Home"}</span>
            </button>
          )}

          {onNavigate && (
            <button
              onClick={() => onNavigate("unified_payments")}
              className="flex items-center gap-2 border border-blue-500/30 bg-blue-500/10 text-blue-400 font-bold px-4 py-2.5 rounded-xl text-xs hover:bg-blue-500/20 cursor-pointer transition-all shrink-0"
            >
              <span>📊 غرفة المزامنة والمدفوعات الذكية</span>
            </button>
          )}

          <button
            onClick={() => {
              if (!activeShift) {
                alert("⚠️ الرجاء بدء الوردية أولاً لتسجيل الحركات المالية.");
                return;
              }
              setIsModalOpen(true);
            }}
            className={`flex items-center gap-2 text-white font-black px-4 py-2.5 rounded-xl text-xs hover:brightness-105 active:scale-97 cursor-pointer transition-all shrink-0 ${
              activeShift 
                ? "bg-gradient-to-r from-brand-primary to-brand-secondary" 
                : "bg-neutral-800 text-neutral-500 border border-neutral-750"
            }`}
          >
            <PlusCircle size={14} />
            <span>إضافة حركة خزينة</span>
          </button>

          <button
            onClick={() => {
              if (!activeShift) {
                alert("⚠️ الرجاء بدء الوردية أولاً لتسجيل مرتجعات المبيعات.");
                return;
              }
              setReturnProductId("");
              setReturnQty(1);
              setReturnAmount("");
              setReturnReason("");
              setIsReturnModalOpen(true);
            }}
            className={`flex items-center gap-2 text-white font-black px-4 py-2.5 rounded-xl text-xs hover:brightness-105 active:scale-97 cursor-pointer transition-all shrink-0 ${
              activeShift 
                ? "bg-gradient-to-r from-brand-coral/80 to-rose-600 border border-brand-coral/20" 
                : "bg-neutral-800 text-neutral-500 border border-neutral-750"
            }`}
          >
            <RefreshCw size={14} className="animate-spin-slow" />
            <span>🔄 إضافة مرتجع مبيعات</span>
          </button>
        </div>
      </div>

      {/* SHIFT CONTROL PANEL BAR */}
      <div className="bg-bg-card border-l-4 border-l-neutral-700 bg-gradient-to-r from-neutral-950/20 via-neutral-900/10 to-bg-card border border-neutral-900 p-4 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0 no-print">
        {activeShift ? (
          <>
            <div className="flex items-center gap-3">
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              <div>
                <span className="text-xs font-black text-emerald-400 block">
                  🟢 الوردية النشطة مفتوحة ومؤمنة ({activeShift.cashierName})
                </span>
                <span className="text-[10px] text-neutral-450 mt-1 block">
                  {currentLang === "ar" ? "دشنت بتاريخ:" : "Opened at:"} {new Date(activeShift.openTime).toLocaleTimeString(currentLang === "ar" ? "ar-SA" : "en-US")} | {currentLang === "ar" ? "الرصيد الافتتاحي للدرج:" : "Drawer Opening Balance:"} <span className="font-mono text-neutral-200">{activeShift.startingCash.toFixed(2)} {translatedCurrency}</span>
                </span>
              </div>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setBlindCountedCash("");
                  setIsBlindCloseModalOpen(true);
                }}
                className="flex items-center gap-2 border border-red-500/40 bg-red-950/30 text-rose-400 font-bold px-3 py-2 rounded-xl text-xs hover:bg-red-950/50 cursor-pointer transition-all shrink-0"
              >
                <Lock size={12} />
                <span>قفل وإغلاق الوردية (Z-Report)</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-950/20 border border-amber-900/40 text-brand-gold">
                <ShieldCheck size={18} />
              </div>
              <div>
                <span className="text-xs font-black text-brand-gold block">
                  ⚠️ درج الكاش مقيد ومقفل
                </span>
                <span className="text-[10px] text-neutral-550 block mt-0.5">
                  يرجى بدء الوردية اليومية لتتبع عهدة النقود ومطابقة الدرج ومنع التلاعب بمبيعات الكاش
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                setOpenStartingCash("0");
                setIsShiftOpenModalOpen(true);
              }}
              className="flex items-center gap-2 bg-gradient-to-l from-emerald-500 to-teal-500 text-neutral-950 font-black px-4.5 py-2.5 rounded-xl text-xs hover:brightness-105 active:scale-97 cursor-pointer transition-all shrink-0"
            >
              <Unlock size={14} />
              <span>بدء الوردية الافتتاحية للمبيعات</span>
            </button>
          </>
        )}
      </div>

      {/* Aggregate stats Separating Till Cash & Bank Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 shrink-0 text-right font-bold no-print">
        <div className="bg-bg-card border border-neutral-900 p-4 rounded-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 h-1 w-full bg-emerald-500/80" />
          <span className="text-[10px] text-neutral-500 block mb-0.5">{currentLang === "ar" ? "واردات الخزينة النقدية (الدرج)" : "Cash Box Inflows (Drawer)"}</span>
          <span className="text-2xl font-black text-brand-emerald">
            +{stats.physicalInflow.toFixed(0)} <span className="text-xs">{translatedCurrency}</span>
          </span>
          <span className="text-[9px] text-neutral-500 block mt-1">{currentLang === "ar" ? "كاش نقدي مستقر بالخزينة" : "Physical cash settled in drawer"}</span>
        </div>
        
        <div className="bg-bg-card border border-neutral-900 p-4 rounded-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 h-1 w-full bg-blue-500/80" />
          <span className="text-[10px] text-neutral-500 block mb-0.5">{currentLang === "ar" ? "رصيد البنك السحابي المتراكم" : "Total Cloud Bank Balance"}</span>
          <span className="text-2xl font-black text-blue-400">
            +{stats.cloudBankInflow.toFixed(0)} <span className="text-xs">{translatedCurrency}</span>
          </span>
          <span className="text-[9px] text-neutral-400 block mt-1">{currentLang === "ar" ? "مبيعات رقمية (شبكة مدى، تحويل)" : "Digital payments (Card, Bank Transfer)"}</span>
        </div>
        
        <div className="bg-bg-card border border-neutral-900 p-4 rounded-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 h-1 w-full bg-brand-coral/80" />
          <span className="text-[10px] text-neutral-500 block mb-0.5">{currentLang === "ar" ? "صادرات ومدفوعات نقدية" : "Cash Outflows & Expenses"}</span>
          <span className="text-2xl font-black text-brand-coral">
            -{stats.physicalOutflow.toFixed(0)} <span className="text-xs">{translatedCurrency}</span>
          </span>
          <span className="text-[9px] text-neutral-500 block mt-1">{currentLang === "ar" ? "عهد، رواتب ومشتريات موردين" : "Advances, payroll & supplier purchases"}</span>
        </div>

        <div className="bg-bg-card border border-neutral-900 p-4 rounded-2xl relative overflow-hidden group bg-gradient-to-bl from-neutral-950/10 to-transparent">
          <div className="absolute top-0 right-0 h-1 w-full bg-brand-primary/80" />
          <span className="text-[10px] text-neutral-500 block mb-0.5">{currentLang === "ar" ? "صافي الرصيد الحالي للدرج (كاش فائق)" : "Net Drawer Cash Balance"}</span>
          <span className={`text-2xl font-black ${stats.physicalBalance >= 0 ? "text-brand-primary" : "text-brand-coral"}`}>
            {stats.physicalBalance.toFixed(0)} <span className="text-xs">{translatedCurrency}</span>
          </span>
          <span className="text-[9px] text-neutral-500 block mt-1">{currentLang === "ar" ? "يجب مطابقتها بالدرج الفعلي" : "Should match physical counts"}</span>
        </div>
      </div>

      {/* Navigation tabs for Box & Shifts */}
      <div className="flex gap-2.5 border-b border-neutral-900 pb-1 shrink-0 no-print">
        <button
          onClick={() => setActiveTab("transactions")}
          className={`px-4.5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === "transactions"
              ? "bg-brand-primary/10 border border-brand-primary/20 text-brand-primary shadow-lg shadow-brand-primary/5"
              : "bg-transparent border border-transparent text-neutral-400 hover:text-white"
          }`}
        >
          <span>💼 حركات الخزينة والنقود</span>
        </button>
        <button
          onClick={() => setActiveTab("shifts")}
          className={`px-4.5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === "shifts"
              ? "bg-brand-primary/10 border border-brand-primary/20 text-brand-primary shadow-lg shadow-brand-primary/5"
              : "bg-transparent border border-transparent text-neutral-400 hover:text-white"
          }`}
        >
          <span>🗓️ تقارير الورديات واليومية (Z-Reports)</span>
        </button>
      </div>

      {/* Filter and control area */}
      <div className="bg-bg-card/40 border border-neutral-900/60 p-4 rounded-2xl flex flex-col sm:flex-row gap-3.5 sm:items-center justify-between shrink-0 no-print">
        <div className="text-xs font-bold text-neutral-400 flex items-center gap-1.5">
          <Landmark size={13} className="text-brand-primary" />
          <span>
            {activeTab === "transactions" 
              ? "مراجعة سجل تدقيق حركات الصندوق والدرج التفصيلية"
              : "كشف ببداية ونهاية اليوم المالي وتقارير جرد الورديات (Z-Reports)"}
          </span>
        </div>

        <div className="flex gap-2 items-center flex-wrap">
          <button
            type="button"
            onClick={handlePrintStatement}
            className="flex items-center gap-1.5 border border-brand-primary/40 bg-brand-primary/10 hover:bg-brand-primary hover:text-white text-brand-primary px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer transition-all shadow-xs"
            title="طباعة كشف حركات الخزينة المالي"
          >
            <Printer size={13} />
            <span>🖨️ طباعة كشف الحركات</span>
          </button>

          {shifts.length > 0 && (
            <button
              onClick={() => {
                // View last shift's Z-Report
                const sorted = [...shifts].sort((a,b)=>b.id - a.id);
                setSelectedZShift(sorted[0]);
                setIsZReportModalOpen(true);
              }}
              className="flex items-center gap-1.5 border border-neutral-800 bg-neutral-950/20 text-neutral-400 px-3 py-1.5 rounded-xl text-xs hover:text-white cursor-pointer"
            >
              <FileSpreadsheet size={13} />
              <span>آخر Z-Report</span>
            </button>
          )}

          {activeTab === "transactions" && (
            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              className="bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs font-bold text-neutral-300 pointer-events-auto cursor-pointer focus:outline-none"
            >
              <option value="all">كل الفترات</option>
              <option value="today">اليوم</option>
              <option value="week">هذا الأسبوع</option>
              <option value="month">هذا الشهر الحالي</option>
            </select>
          )}
        </div>
      </div>

      {activeTab === "shifts" ? (
        <div className="flex-grow bg-bg-card border border-neutral-900 rounded-2xl overflow-hidden flex flex-col no-print animate-fade-in min-h-[400px] lg:h-[500px] shrink-0">
          <div className="flex-grow overflow-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-bg-float/40 text-neutral-500 border-b border-neutral-900 text-[10px] font-bold">
                  <th className="p-3.5 text-right">معرف الوردية</th>
                  <th className="p-3.5 text-right">الكاشير المسؤول</th>
                  <th className="p-3.5 text-right">بداية اليوم (الافتتاح)</th>
                  <th className="p-3.5 text-right">نهاية اليوم (الإغلاق)</th>
                  <th className="p-3.5 text-center">العهد الافتتاحية</th>
                  <th className="p-3.5 text-center">المتوقع دفترياً</th>
                  <th className="p-3.5 text-center">الفعلي بالدرج</th>
                  <th className="p-3.5 text-center">العجز أو الفائض</th>
                  <th className="p-3.5 text-center">حالة الجرد</th>
                  <th className="p-3.5 text-center">طباعة التقرير</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-900/40 text-neutral-300">
                {shifts && shifts.length > 0 ? (
                  shifts.slice().reverse().map((s) => {
                    const discrepancy = s.discrepancy !== undefined ? s.discrepancy : 0;
                    return (
                      <tr key={s.id} className="hover:bg-bg-card-hover transition-colors">
                        <td className="p-3 font-mono font-bold text-brand-primary">SHF-{s.id.toString().slice(-6)}</td>
                        <td className="p-3 font-semibold">👤 {s.cashierName || "كاشير عام"}</td>
                        <td className="p-3 text-[11px] font-medium text-neutral-400">
                          {new Date(s.openTime).toLocaleString("ar-SA", { hour: "numeric", minute: "numeric", month: "short", day: "numeric" })}
                        </td>
                        <td className="p-3 text-[11px] font-medium text-neutral-400">
                          {s.closeTime ? (
                            new Date(s.closeTime).toLocaleString("ar-SA", { hour: "numeric", minute: "numeric", month: "short", day: "numeric" })
                          ) : (
                            <span className="text-emerald-500 font-bold animate-pulse">نشطة حالياً</span>
                          )}
                        </td>
                        <td className="p-3 text-center font-mono font-bold">{s.startingCash.toFixed(2)} {translatedCurrency}</td>
                        <td className="p-3 text-center font-mono text-neutral-400">
                          {s.expectedCash !== undefined ? `${s.expectedCash.toFixed(2)} ${translatedCurrency}` : "-"}
                        </td>
                        <td className="p-3 text-center font-mono font-extrabold text-white">
                          {s.countedCash !== undefined ? `${s.countedCash.toFixed(2)} ${translatedCurrency}` : "-"}
                        </td>
                        <td className="p-3 text-center font-mono">
                          {s.status === "open" ? (
                            <span className="text-neutral-500 font-bold">-</span>
                          ) : discrepancy === 0 ? (
                            <span className="text-brand-emerald font-black">متطابق (0)</span>
                          ) : discrepancy > 0 ? (
                            <span className="text-emerald-500 font-bold">+{discrepancy.toFixed(2)}</span>
                          ) : (
                            <span className="text-brand-coral font-bold">{discrepancy.toFixed(2)}</span>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-black ${
                            s.status === "open" 
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 animate-pulse" 
                              : "bg-neutral-900 text-neutral-400 border border-neutral-850"
                          }`}>
                            {s.status === "open" ? "مفتوحة" : "مغلقة"}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedZShift(s);
                              setIsZReportModalOpen(true);
                            }}
                            className="px-2.5 py-1.5 bg-neutral-900 hover:bg-brand-primary text-neutral-400 hover:text-neutral-950 rounded-lg text-[10px] font-black cursor-pointer transition-all flex items-center gap-1 mx-auto border border-neutral-850 hover:border-transparent"
                          >
                            <Printer size={10} />
                            <span>عرض وطباعة (Z)</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={10} className="p-8 text-center text-neutral-500 font-bold">
                      لا توجد ورديات مسجلة بنظام الكاشير حتى الآن.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="flex-grow bg-bg-card border border-neutral-900 rounded-2xl overflow-hidden flex flex-col no-print animate-fade-in min-h-[400px] lg:h-[500px] shrink-0">
          <div className="flex-grow overflow-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-bg-float/40 text-neutral-500 border-b border-neutral-900 text-[10px] font-bold">
                  <th className="p-3.5">نوع الحركة</th>
                  <th className="p-3.5">البيان والتفصيل</th>
                  <th className="p-3.5 text-center">المقدار</th>
                  <th className="p-3.5">المُسجِّل</th>
                  <th className="p-3.5 text-center">الوردية الموصولة</th>
                  <th className="p-3.5">قيد بتاريخ</th>
                  <th className="p-3.5 text-center">طباعة السند</th>
                  <th className="p-3.5 text-center">أمان الحذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-900/40">
                {[...filteredTx].reverse().map((t, index) => {
                  const isIn = t.type === "in" || t.type === "debt_collect";
                  return (
                    <tr key={t.id} className="hover:bg-bg-card-hover transition-colors text-neutral-300">
                      <td className="p-3">
                        <span className={`text-[9px] font-extrabold px-2.5 py-0.5 rounded-full ${
                          isIn 
                            ? t.isBank 
                              ? "bg-blue-500/10 text-blue-400 border border-blue-500/20" 
                              : "bg-brand-emerald/10 text-brand-emerald border border-emerald-500/20" 
                            : "bg-brand-coral/10 text-brand-coral border border-rose-500/10"
                        }`}>
                          {isIn ? t.isBank ? "أمول بنكية (شبكة/مدى)" : "وارد نقدي (درج)" : "صادرات ومقبوضات"}
                        </span>
                      </td>
                      <td className="p-3 font-bold text-neutral-100 flex flex-col gap-0.5">
                        <span>{t.desc}</span>
                        {t.paymentMethod && (
                          <span className="text-[9px] text-neutral-500">طريقة الدفع الفردية: {t.paymentMethod === "cash" ? "نقداً" : t.paymentMethod === "card" ? "شبكة مدى" : t.paymentMethod === "transfer" ? "تحويل بنكي سحابي" : "مختلط"}</span>
                        )}
                      </td>
                      <td className={`p-3 text-center font-black font-mono text-sm ${isIn ? "text-brand-emerald" : "text-brand-coral"}`}>
                        {isIn ? "+" : "−"}{t.amount.toFixed(2)}
                      </td>
                      <td className="p-3 text-neutral-400 text-[11px] font-semibold">👤 {t.cashier || "كاشير عام"}</td>
                      <td className="p-3 text-center">
                        {t.shiftId ? (
                          <span className="text-[10px] bg-neutral-900 text-neutral-400 px-2 py-0.5 rounded border border-neutral-850 font-mono">
                            # {t.shiftId.toString().slice(-4)}
                          </span>
                        ) : (
                          <span className="text-[9px] text-neutral-600">غير مسند</span>
                        )}
                      </td>
                      <td className="p-3 text-neutral-500 text-[10px]">{t.date}</td>
                      <td className="p-3 text-center">
                        <button
                          type="button"
                          onClick={() => handlePrintSingleVoucher(t)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer transition-all border flex items-center gap-1 mx-auto ${
                            isIn
                              ? "bg-emerald-500/15 hover:bg-emerald-500 hover:text-white text-emerald-400 border-emerald-500/30"
                              : "bg-rose-500/15 hover:bg-rose-500 hover:text-white text-rose-400 border-rose-500/30"
                          }`}
                          title={isIn ? "طباعة سند قبض نقدية" : "طباعة سند صرف نقدية"}
                        >
                          <Printer size={11} />
                          <span>{isIn ? "سند قبض" : "سند صرف"}</span>
                        </button>
                      </td>
                      <td className="p-3 text-center">
                        <button 
                          onClick={() => startSecureDelete(t.id)} 
                          className="p-1.5 text-neutral-500 hover:text-brand-coral hover:bg-neutral-900 border border-transparent hover:border-neutral-800 rounded-lg transition-all cursor-pointer shrink-0"
                          title="حذف بموافقة المدير لحفظ أمان التدقيق"
                        >
                          <X size={12} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredTx.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-neutral-500">سجل حركات الخزينة فارغ للفترة المختارة.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* NEW TRANSACTION FORM INLINE MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[9900] bg-black/85 flex items-center justify-center p-3 animate-fade-in no-print">
          <form onSubmit={handleSubmit} className="bg-bg-card border-2 border-neutral-800 rounded-3xl w-full max-w-sm overflow-hidden flex flex-col shadow-2xl text-right shrink-0">
            <div className="p-5 border-b border-neutral-900 flex items-center gap-3 bg-neutral-950/20">
              <div className="w-9 h-9 rounded-xl bg-brand-primary/10 text-brand-primary border border-brand-primary/20 flex items-center justify-center">
                <Wallet size={18} />
              </div>
              <div className="flex-grow">
                <h3 className="font-black text-white text-sm">تسجيل تدفق مالي في الصندوق (نقداً)</h3>
                <p className="text-[10px] text-neutral-500">سيتم تسجيل الحركة وإسنادها لوردية الكاشير والمحافظة على سلامة تدقيق القيود</p>
              </div>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-neutral-500 hover:text-white"><X size={16} /></button>
            </div>

            <div className="p-5 space-y-3 max-h-[60vh] overflow-y-auto text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-450 block">نوع العملية المالية *</label>
                <select value={formType} onChange={(e) => setFormType(e.target.value as any)} className="w-full bg-bg-input border border-neutral-850 px-2 py-2 rounded-xl text-xs font-bold text-neutral-100">
                  <option value="in">💰 إيراد وارد خارجي (ضخ أموال نقداً بالدرج)</option>
                  <option value="out">💸 مدفوعات نقدية / مصروف نثري مستقل</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-450 block">البيان والوصف (التفصيل) *</label>
                <input type="text" required placeholder="مثال: سداد قيمة خامات المطبخ نقداً" value={formDesc} onChange={(e) => setFormDesc(e.target.value)} className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-brand-primary" />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-450 block">{currentLang === "ar" ? `المبلغ (${translatedCurrency}) *` : `Amount (${translatedCurrency}) *`}</label>
                  <input type="number" step="0.01" required placeholder="0.00" value={formAmount} onChange={(e) => setFormAmount(e.target.value)} className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-white font-mono placeholder-neutral-600 focus:outline-none focus:border-brand-primary" />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-450 block">{currentLang === "ar" ? "التاريخ المعين للمستند" : "Assigned Document Date"}</label>
                  <input type="date" required value={formDate} onChange={(e) => setFormDate(e.target.value)} className="w-full bg-bg-input border border-neutral-850 px-2 py-2 rounded-xl text-xs text-white focus:outline-none focus:border-brand-primary" />
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-neutral-900 bg-neutral-950/40 flex gap-2">
              <button type="submit" className="flex-grow py-3 bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-black text-xs rounded-xl shadow-lg hover:brightness-105 active:scale-97 transition-all cursor-pointer">💾 قيد السجل المالي بالصندوق</button>
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-3 bg-neutral-900 border border-neutral-850 text-neutral-450 font-bold rounded-xl text-[11px] cursor-pointer">إلغاء</button>
            </div>
          </form>
        </div>
      )}

      {/* SHIFT OPENING MODAL */}
      {isShiftOpenModalOpen && (
        <div className="fixed inset-0 z-[9900] bg-black/85 flex items-center justify-center p-3 animate-fade-in no-print">
          <form onSubmit={handleOpenShiftSubmit} className="bg-bg-card border-2 border-emerald-500/30 rounded-3xl w-full max-w-sm overflow-hidden flex flex-col shadow-2xl text-right shrink-0">
            <div className="p-5 border-b border-neutral-900 flex items-center gap-3 bg-emerald-950/10">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
                <Unlock size={18} />
              </div>
              <div className="flex-grow">
                <h3 className="font-black text-white text-sm">تدشين وردية مبيعات جديدة</h3>
                <p className="text-[10px] text-neutral-450">تسجيل رصيد لدرج الكاشير الافتتاحي وتأمين الصندوق ضد الاختلالات</p>
              </div>
              <button type="button" onClick={() => setIsShiftOpenModalOpen(false)} className="text-neutral-500 hover:text-white"><X size={16} /></button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-400 block">رصيد الصندوق الافتتاحي (Starting Cash) *</label>
                <div className="relative">
                  <input 
                    type="number" 
                    step="0.01" 
                    required 
                    placeholder="0.00" 
                    value={openStartingCash} 
                    onChange={(e) => setOpenStartingCash(e.target.value)} 
                    className="w-full bg-bg-input border border-neutral-850 px-3 py-3 rounded-xl text-lg text-white font-mono placeholder-neutral-600 focus:outline-none focus:border-emerald-500 text-center" 
                  />
                  <div className="absolute inset-y-0 left-3 flex items-center text-xs font-bold text-neutral-500 pointer-events-none">
                    {translatedCurrency}
                  </div>
                </div>
                <span className="text-[9px] text-neutral-500 leading-normal block mt-1">
                  {currentLang === "ar" ? "💡 يوصى بإبقاء فكة معدنية بقيمة (مثال: 100 ر.س - 500 ر.س) في الدرج الافتتاحي لرد باقي المبيعات، في حين يرجى كتابة 0 في حالة تصفير الصندوق تماماً." : `💡 It is recommended to keep some small change (e.g., 100 ${translatedCurrency} - 500 ${translatedCurrency}) in the starting drawer for customer change, or input 0 if starting empty.`}
                </span>
              </div>
            </div>

            <div className="p-4 border-t border-neutral-900 bg-neutral-950/40 flex gap-2">
              <button type="submit" className="flex-grow py-3 bg-gradient-to-r from-emerald-600 to-teal-500 text-neutral-950 font-black text-xs rounded-xl shadow-lg hover:brightness-105 active:scale-97 transition-all cursor-pointer">🔑 تفويض وبدء الوردية بنجاح</button>
              <button type="button" onClick={() => setIsShiftOpenModalOpen(false)} className="px-5 py-3 bg-neutral-900 border border-neutral-850 text-neutral-450 font-bold rounded-xl text-[11px] cursor-pointer">إلغاء</button>
            </div>
          </form>
        </div>
      )}

      {/* SHIFT BLIND CLOSE MODAL */}
      {isBlindCloseModalOpen && activeShift && activeShiftFinance && (
        <div className="fixed inset-0 z-[9900] bg-black/85 flex items-center justify-center p-3 animate-fade-in no-print">
          <form onSubmit={handleBlindCloseSubmit} className="bg-bg-card border-2 border-red-500/30 rounded-3xl w-full max-w-sm overflow-hidden flex flex-col shadow-2xl text-right shrink-0">
            <div className="p-5 border-b border-neutral-900 flex items-center gap-3 bg-red-950/10">
              <div className="w-9 h-9 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20 flex items-center justify-center">
                <Lock size={18} />
              </div>
              <div className="flex-grow">
                <h3 className="font-black text-white text-sm">إغلاق الوردية الذكي الأعمى (Blind Close)</h3>
                <p className="text-[10px] text-neutral-400">من أجل تفتيش الأمان المحاسبي، لا تظهر الحسبة الدفترية للكاشير. قم بجرد الدرج يدوياً وسجل المبلغ الآن.</p>
              </div>
              <button type="button" onClick={() => setIsBlindCloseModalOpen(false)} className="text-neutral-500 hover:text-white"><X size={16} /></button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-350 block">المبلغ الفعلي المدفوع والموجود بالدرج (كاش فاقع) *</label>
                <div className="relative">
                  <input 
                    type="number" 
                    step="0.01" 
                    required 
                    placeholder="0.00" 
                    value={blindCountedCash} 
                    onChange={(e) => setBlindCountedCash(e.target.value)} 
                    className="w-full bg-bg-input border border-neutral-850 px-3 py-3 rounded-xl text-lg text-white font-mono placeholder-neutral-600 focus:outline-none focus:border-red-500 text-center" 
                  />
                  <div className="absolute inset-y-0 left-3 flex items-center text-xs font-bold text-neutral-500 pointer-events-none">
                    {translatedCurrency}
                  </div>
                </div>
                <span className="text-[9px] text-neutral-500 leading-normal block mt-1">
                  💡 سيقوم النظام تلقائياً بالمطابقة ومقارنة المبلغ المدخل مع قيود الفواتير المسجلة دفترياً، وإصدار تقرير الجرد (Z-Report) يوضح نسبة العجز أو الفائض بالملي في حال وجود تفاوت مالي.
                </span>
              </div>
            </div>

            <div className="p-4 border-t border-neutral-900 bg-neutral-950/40 flex gap-2">
              <button type="submit" className="flex-grow py-3 bg-gradient-to-r from-red-600 to-rose-500 text-white font-black text-xs rounded-xl shadow-lg hover:brightness-105 active:scale-97 transition-all cursor-pointer">🛑 تأكيد الجرد الأعمى وترحيل الوردية</button>
              <button type="button" onClick={() => setIsBlindCloseModalOpen(false)} className="px-5 py-3 bg-neutral-900 border border-neutral-850 text-neutral-450 font-bold rounded-xl text-[11px] cursor-pointer">إلغاء</button>
            </div>
          </form>
        </div>
      )}

      {/* DYNAMIC RETRIEVED Z-REPORT SHEET MODAL */}
      {isZReportModalOpen && selectedZShift && (
        <div className="fixed inset-0 z-[9900] bg-black/95 flex items-center justify-center p-3 overflow-auto animate-fade-in no-print">
          <div className="bg-white text-neutral-950 rounded-3xl w-full max-w-md shadow-2xl p-6 relative flex flex-col text-right">
            
            {/* Header Controls */}
            <div className="flex justify-between items-center pb-4 border-b border-dashed border-neutral-300 no-print">
              <div className="flex gap-2">
                <button 
                  onClick={handlePrintZReport} 
                  className="flex items-center gap-1.5 bg-neutral-950 text-white font-bold px-3 py-1.5 rounded-lg text-xs hover:bg-neutral-800 transition-all cursor-pointer"
                >
                  <Printer size={13} />
                  <span>طباعة تقرير الجرد Z-Report</span>
                </button>
              </div>
              <button 
                onClick={() => setIsZReportModalOpen(false)} 
                className="text-neutral-400 hover:text-neutral-900 p-1 rounded-full hover:bg-neutral-100 transition-all cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Print Section (Clean Receipt Styling) */}
            <div className="py-6 space-y-5 text-sm font-sans leading-normal">
              <div className="text-center space-y-1">
                <h3 className="text-xl font-black tracking-tight">{localStorage.getItem("active_store_name") || "متجر الفاتورة الذهبي"}</h3>
                <span className="text-[11px] text-neutral-500 font-bold tracking-widest block">** تقرير جرد وإغلاق الوردية النهائي [Z-REPORT] **</span>
                <span className="text-[10px] text-neutral-450 block font-mono">الرقم المرجعي للجرد: ID-{selectedZShift.id.toString().slice(-6)}</span>
              </div>

              <div className="border-y border-dashed border-neutral-300 py-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-neutral-500">مسؤول/كاشير الوردية:</span>
                  <span className="font-extrabold">{selectedZShift.cashierName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">ميعاد الفتح والدخول:</span>
                  <span className="font-mono">{new Date(selectedZShift.openTime).toLocaleString("ar-SA")}</span>
                </div>
                {selectedZShift.closeTime && (
                  <div className="flex justify-between">
                    <span className="text-neutral-500">ميعاد الإغلاق والترحيل:</span>
                    <span className="font-mono">{new Date(selectedZShift.closeTime).toLocaleString("ar-SA")}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-neutral-500">حالة الوردية بالسيستم:</span>
                  <span className="font-bold text-red-600">{selectedZShift.status === "closed" ? "موصودة ومغزية بالبيانات" : "نشطة مفتوحة"}</span>
                </div>
              </div>

              {/* Balances detailed comparison */}
              <div className="space-y-3 font-semibold text-xs text-neutral-850">
                <div className="flex justify-between pt-1">
                  <span>{currentLang === "ar" ? "الرصيد النقدي الافتتاحي للدرج:" : "Starting Cash Balance:"}</span>
                  <span className="font-mono font-extrabold">{selectedZShift.startingCash.toFixed(2)} {translatedCurrency}</span>
                </div>

                {/* Sub components breakdown */}
                {selectedZShift.expectedCash !== undefined && (
                  <>
                    <div className="flex justify-between border-t border-neutral-100 pt-2">
                      <span className="text-neutral-500">{currentLang === "ar" ? "صادرات وعهد مصروفات الدرج (-):" : "Outflows & Drawer Expenses (-):"}</span>
                      <span className="font-mono text-red-600">
                        {/* Outflow since opening */}
                        {((selectedZShift.startingCash + (useMemo(() => {
                          const shiftTransactions = transactions.filter((t) => t.shiftId === selectedZShift.id);
                          return shiftTransactions
                            .filter((t) => (t.type === "in" || t.type === "debt_collect") && t.isBank !== true)
                            .reduce((sum, t) => sum + t.amount, 0);
                        }, [selectedZShift, transactions]))) - selectedZShift.expectedCash).toFixed(2)} {translatedCurrency}
                      </span>
                    </div>

                    <div className="flex justify-between pt-1">
                      <span className="text-neutral-500">{currentLang === "ar" ? "الرصيد الدفتري المتوقع (Expected):" : "Expected Drawer Cash:"}</span>
                      <span className="font-mono font-extrabold text-neutral-900">{selectedZShift.expectedCash.toFixed(2)} {translatedCurrency}</span>
                    </div>

                    <div className="flex justify-between border-b-2 border-dashed border-neutral-300 pb-3 pt-1 text-sm bg-neutral-50 p-2 rounded-xl">
                      <span className="font-black text-neutral-950">{currentLang === "ar" ? "الرصيد الفعلي المعدود (Counted):" : "Actual Counted Cash:"}</span>
                      <span className="font-mono font-black text-neutral-950 underline">{selectedZShift.countedCash?.toFixed(2)} {translatedCurrency}</span>
                    </div>

                    {/* Discrepancy representation */}
                    <div className="flex justify-between items-center text-sm p-3.5 rounded-2xl border-2 border-dashed text-center leading-normal mt-3 bg-neutral-950/5">
                      <div>
                        <span className="text-[10px] text-neutral-500 block mb-0.5">{currentLang === "ar" ? "فارق المطابقة بالأمان الجنائي (Discrepancy)" : "Audited Variance / Discrepancy"}</span>
                        <div className="flex items-center justify-center gap-1.5 font-bold">
                          {selectedZShift.discrepancy === 0 ? (
                            <span className="font-black text-emerald-600 text-base">{currentLang === "ar" ? `🟢 منطبق ومثالي (0.00 ${translatedCurrency})` : `🟢 Perfect Match (0.00 ${translatedCurrency})`}</span>
                          ) : (selectedZShift.discrepancy || 0) < 0 ? (
                            <span className="font-black text-rose-600 text-base">
                              {currentLang === "ar" ? `🔴 عجز بقيمة: ${Math.abs(selectedZShift.discrepancy || 0).toFixed(2)} ${translatedCurrency}` : `🔴 Cash Shortage: ${Math.abs(selectedZShift.discrepancy || 0).toFixed(2)} ${translatedCurrency}`}
                            </span>
                          ) : (
                            <span className="font-black text-purple-600 text-base">
                              {currentLang === "ar" ? `🟣 فائض بقيمة: ${(selectedZShift.discrepancy || 0).toFixed(2)} ${translatedCurrency}` : `🟣 Cash Surplus: ${(selectedZShift.discrepancy || 0).toFixed(2)} ${translatedCurrency}`}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="text-center text-[10px] text-neutral-450 pt-8 border-t border-dashed border-neutral-200">
                <span>تم إرسال نسخة من البيانات المشفرة آلياً لقلم المراجعة العام بالسيرفر وبسجلات Supabase المتزامنة.</span>
                <span className="block mt-1">تاريخ طباعة المستند: {new Date().toLocaleString("ar-SA")}</span>
              </div>
            </div>

            {/* Print trigger fallback footer */}
            <div className="pt-4 border-t border-neutral-100 flex gap-2 no-print">
              <button 
                onClick={() => setIsZReportModalOpen(false)} 
                className="w-full py-3 bg-neutral-900 border border-neutral-300 text-neutral-800 font-extrabold text-xs rounded-xl hover:bg-neutral-150 transition-all cursor-pointer text-center"
              >
                💾 إغلاق شاشة التقرير والرحيل
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECURITY AUDIT PIN PROMPT MODAL */}
      {isPinModalOpen && (
        <div className="fixed inset-0 z-[10000] bg-black/90 flex items-center justify-center p-3 animate-fade-in no-print">
          <form onSubmit={handleVerifyPinDelete} className="bg-bg-card border-2 border-red-500/40 rounded-3xl w-full max-w-sm overflow-hidden flex flex-col shadow-2xl text-right shrink-0">
            <div className="p-5 border-b border-neutral-900 flex items-center gap-3 bg-red-950/20">
              <div className="w-9 h-9 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20 flex items-center justify-center">
                <ShieldCheck size={18} />
              </div>
              <div className="flex-grow">
                <h3 className="font-black text-white text-sm">مصادقة مدير النظام لمسح حركة</h3>
                <p className="text-[10px] text-neutral-450">نظام تدقيق جنائي (Immutable Audit). يرجى تأكيد الهوية لتفويض الحذف المالي.</p>
              </div>
              <button type="button" onClick={() => setIsPinModalOpen(false)} className="text-neutral-500 hover:text-white"><X size={16} /></button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-400 block">رمز مرور المسؤول العام (Admin PIN) *</label>
                <input 
                  type="password" 
                  required 
                  maxLength={10} 
                  placeholder="••••" 
                  value={enteredPin} 
                  onChange={(e) => setEnteredPin(e.target.value)} 
                  className="w-full bg-bg-input border border-neutral-850 px-3 py-3 rounded-xl text-lg text-white font-mono tracking-widest text-center focus:outline-none focus:border-red-500" 
                />
                {pinError && (
                  <span className="text-[10px] text-red-400 leading-normal block mt-1.5">{pinError}</span>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-neutral-900 bg-neutral-950/40 flex gap-2">
              <button type="submit" className="flex-grow py-3 bg-gradient-to-r from-red-600 to-rose-500 text-white font-black text-xs rounded-xl shadow-lg hover:brightness-105 active:scale-97 transition-all cursor-pointer">🔓 تفويض ومسح الحركة مالياً</button>
              <button type="button" onClick={() => setIsPinModalOpen(false)} className="px-5 py-3 bg-neutral-900 border border-neutral-850 text-neutral-450 font-bold rounded-xl text-[11px] cursor-pointer">تراجع</button>
            </div>
          </form>
        </div>
      )}

      {/* SALES RETURN MODAL */}
      {isReturnModalOpen && activeShift && (
        <div className="fixed inset-0 z-[9900] bg-black/85 flex items-center justify-center p-3 overflow-y-auto animate-fade-in no-print">
          <form onSubmit={handleReturnSubmit} className="bg-bg-card border-2 border-brand-coral/40 rounded-3xl w-full max-w-md overflow-hidden flex flex-col shadow-2xl text-right shrink-0">
            <div className="p-5 border-b border-neutral-900 flex items-center gap-3 bg-red-950/10">
              <div className="w-9 h-9 rounded-xl bg-brand-coral/10 text-brand-coral border border-brand-coral/20 flex items-center justify-center">
                <RefreshCw size={18} className="animate-spin-slow" />
              </div>
              <div className="flex-grow">
                <h3 className="font-black text-white text-sm">تسجيل مرتجع مبيعات جديد</h3>
                <p className="text-[10px] text-neutral-400">إرجاع بضاعة مباعة للدرج: يزيد المخزون ويخصم المبلغ تلقائياً لضبط حساب الوردية.</p>
              </div>
              <button type="button" onClick={() => setIsReturnModalOpen(false)} className="text-neutral-500 hover:text-white"><X size={16} /></button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {/* Product selection */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-350 block">اختر المنتج المراد إرجاعه *</label>
                <select
                  required
                  value={returnProductId}
                  onChange={(e) => handleProductChange(e.target.value ? parseInt(e.target.value) : "")}
                  className="w-full bg-bg-input border border-neutral-850 px-3 py-2.5 rounded-xl text-white focus:outline-none focus:border-brand-coral"
                >
                  <option value="">-- اختر من قائمة المنتجات --</option>
                  {products
                    .filter(p => !p.is_deleted)
                    .map(p => (
                      <option key={p.id} value={p.id}>
                        {p.emoji} {p.name} ({p.price.toFixed(2)} {translatedCurrency}) - المخزن حالياً: {p.qty}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Return quantity */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-350 block">الكمية المرتجعة *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={returnQty}
                    onChange={(e) => handleQtyChange(parseInt(e.target.value) || 1)}
                    className="w-full bg-bg-input border border-neutral-850 px-3 py-2.5 rounded-xl text-white font-mono focus:outline-none focus:border-brand-coral"
                  />
                </div>

                {/* Refund amount */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-350 block">المبلغ المردود للعميل *</label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.01"
                      required
                      placeholder="0.00"
                      value={returnAmount}
                      onChange={(e) => setReturnAmount(e.target.value)}
                      className="w-full bg-bg-input border border-neutral-850 px-3 py-2.5 rounded-xl text-white font-mono focus:outline-none focus:border-brand-coral text-center"
                    />
                    <div className="absolute inset-y-0 left-3 flex items-center text-[10px] text-neutral-500 font-bold pointer-events-none">
                      {translatedCurrency}
                    </div>
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-350 block">طريقة رد وإرجاع القيمة المادية *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setReturnPaymentMethod("cash")}
                    className={`py-2 px-3 rounded-xl border text-center transition-all cursor-pointer font-bold ${
                      returnPaymentMethod === "cash"
                        ? "bg-brand-coral/10 border-brand-coral text-brand-coral"
                        : "bg-neutral-900 border-neutral-850 text-neutral-400 hover:text-white"
                    }`}
                  >
                    💵 نقدي من الدرج (كاش)
                  </button>
                  <button
                    type="button"
                    onClick={() => setReturnPaymentMethod("card")}
                    className={`py-2 px-3 rounded-xl border text-center transition-all cursor-pointer font-bold ${
                      returnPaymentMethod === "card"
                        ? "bg-blue-500/10 border-blue-500 text-blue-400"
                        : "bg-neutral-900 border-neutral-850 text-neutral-400 hover:text-white"
                    }`}
                  >
                    💳 بنكي / شبكة (شبكة مدى)
                  </button>
                </div>
              </div>

              {/* Reason */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-350 block">سبب الارتجاع (اختياري)</label>
                <input
                  type="text"
                  placeholder="مثال: البضاعة تالفة، عدم رغبة الزبون، مقاس غير مناسب..."
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  className="w-full bg-bg-input border border-neutral-850 px-3 py-2.5 rounded-xl text-white placeholder-neutral-650 focus:outline-none focus:border-brand-coral"
                />
              </div>

              <div className="bg-neutral-950/30 border border-neutral-900 p-3 rounded-xl leading-normal text-[10px] text-neutral-450 space-y-1">
                <p>💡 <span className="font-bold text-white">التأثير المحاسبي لعملية المرتجع:</span></p>
                <ul className="list-disc list-inside space-y-0.5">
                  <li>سيتم إعادة <span className="text-brand-emerald font-bold">+{returnQty}</span> من هذا المنتج إلى مخزونك تلقائياً وبدقة.</li>
                  <li>سيتم تسجيل حركة صرف عهدة بقيمة <span className="text-brand-coral font-bold">-{parseFloat(returnAmount || "0").toFixed(2)} {translatedCurrency}</span> لخصم رصيد الوردية دفترياً لمنع أي عجز مالي.</li>
                </ul>
              </div>
            </div>

            <div className="p-4 border-t border-neutral-900 bg-neutral-950/40 flex gap-2">
              <button type="submit" className="flex-grow py-3 bg-gradient-to-r from-brand-coral to-rose-500 text-white font-black text-xs rounded-xl shadow-lg hover:brightness-105 active:scale-97 transition-all cursor-pointer">🔄 اعتماد حركة المرتجع وزيادة المخزون</button>
              <button type="button" onClick={() => setIsReturnModalOpen(false)} className="px-5 py-3 bg-neutral-900 border border-neutral-850 text-neutral-450 font-bold rounded-xl text-[11px] cursor-pointer">إلغاء التراجع</button>
            </div>
          </form>
        </div>
      )}

      {/* CASH TRANSACTION & STATEMENT VOUCHER PRINT MODAL */}
      <CashVoucherModal
        isOpen={isVoucherModalOpen}
        onClose={() => setIsVoucherModalOpen(false)}
        transaction={selectedTxForPrint}
        statementTransactions={filteredTx}
        mode={voucherPrintMode}
        storeName={storeName}
        storeVat={storeVat}
        storeAddress={storeAddress}
        logoUrl={logoUrl}
        currency={currency}
        currentLang={currentLang}
        activeCashier={activeCashier}
        periodLabel={periodFilter === "today" ? "اليوم" : periodFilter === "week" ? "هذا الأسبوع" : periodFilter === "month" ? "هذا الشهر" : "كل الفترات"}
      />

    </div>
  );
};
