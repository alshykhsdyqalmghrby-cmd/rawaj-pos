/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef } from "react";
import { 
  X, 
  Printer, 
  FileText, 
  CheckCircle2, 
  ArrowDownLeft, 
  ArrowUpRight, 
  Coins, 
  Calendar, 
  User, 
  Building2, 
  ShieldCheck,
  CreditCard,
  Banknote,
  Share2
} from "lucide-react";
import { CashTransaction } from "../types";
import { LanguageCode, getTranslatedCurrency } from "../translations";
import { numberToArabicWords } from "../utils/tafqeet";
import { printReceiptElement } from "../utils/printEngine";

interface CashVoucherModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction?: CashTransaction | null;
  statementTransactions?: CashTransaction[];
  mode: "single" | "statement";
  storeName: string;
  storeVat?: string;
  storeAddress?: string;
  logoUrl?: string;
  currency: string;
  currentLang?: LanguageCode;
  activeCashier?: string;
  periodLabel?: string;
}

export const CashVoucherModal: React.FC<CashVoucherModalProps> = ({
  isOpen,
  onClose,
  transaction,
  statementTransactions = [],
  mode = "single",
  storeName = "رواج",
  storeVat = "",
  storeAddress = "",
  logoUrl = "",
  currency = "SAR",
  currentLang = "ar",
  activeCashier = "أمين الصندوق",
  periodLabel = "كل الفترات"
}) => {
  if (!isOpen) return null;

  const translatedCurrency = getTranslatedCurrency(currency, currentLang);
  const isRtl = currentLang === "ar";

  const isInflow = transaction ? (transaction.type === "in" || transaction.type === "debt_collect") : true;
  const voucherTitle = isInflow 
    ? (isRtl ? "سند قبض نقدية" : "Cash Receipt Voucher")
    : (isRtl ? "سند صرف نقدية" : "Payment / Expense Voucher");

  const voucherSubTitle = isInflow
    ? (isRtl ? "إيصال استلام مالي رسمي معتمد" : "Official Cash Receipt Slip")
    : (isRtl ? "إذن صرف نفقات ومصروفات معتمد" : "Official Cash Payment Voucher");

  const handlePrint = () => {
    printReceiptElement("cash-voucher-print-target");
  };

  // Statement calculations
  const totalIn = statementTransactions
    .filter(t => (t.type === "in" || t.type === "debt_collect") && t.isBank !== true)
    .reduce((sum, t) => sum + t.amount, 0);

  const totalBank = statementTransactions
    .filter(t => (t.type === "in" || t.type === "debt_collect") && t.isBank === true)
    .reduce((sum, t) => sum + t.amount, 0);

  const totalOut = statementTransactions
    .filter(t => t.type === "out" || t.type === "salary" || t.type === "supplier_pay")
    .reduce((sum, t) => sum + t.amount, 0);

  const netBalance = totalIn - totalOut;

  return (
    <div className="fixed inset-0 z-[9950] bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in select-none">
      <div 
        className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col border border-slate-200 my-auto text-slate-900"
        dir={isRtl ? "rtl" : "ltr"}
      >
        {/* Modal Action Header (Screen only) */}
        <div className="p-4 bg-slate-50 text-slate-800 flex justify-between items-center no-print">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isInflow ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"}`}>
              {mode === "single" ? (
                isInflow ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />
              ) : (
                <FileText size={20} className="text-amber-400" />
              )}
            </div>
            <div>
              <h3 className="font-black text-sm text-slate-800">
                {mode === "single" ? voucherTitle : (isRtl ? "كشف حركة الخزينة الشامل" : "Cash Movement Statement")}
              </h3>
              <p className="text-[10px] text-slate-600">
                {mode === "single" ? voucherSubTitle : (isRtl ? `الفترة المحددة: ${periodLabel}` : `Period: ${periodLabel}`)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="bg-brand-primary hover:bg-brand-primary/90 text-slate-800 text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
            >
              <Printer size={15} />
              <span>{isRtl ? "طباعة فورية" : "Print Now"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-600 hover:text-slate-800 p-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Voucher & Statement Body */}
        <div className="p-6 overflow-y-auto max-h-[75vh] bg-slate-50/50">
          <div 
            id="cash-voucher-print-target"
            className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-w-[80mm] sm:max-w-none mx-auto text-slate-900 font-sans"
            style={{ color: "#000000" }}
          >
            {/* Header: Store Info */}
            <div className="text-center border-b-2 border-slate-900 pb-4 mb-4">
              {logoUrl ? (
                <img src={logoUrl} alt={storeName} className="h-12 max-w-[140px] mx-auto object-contain mb-2" />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-slate-50 text-slate-800 flex items-center justify-center font-black text-lg mx-auto mb-2 shadow-xs">
                  ⚡
                </div>
              )}
              <h2 className="text-base font-black text-slate-950 uppercase tracking-tight">{storeName}</h2>
              {storeVat && (
                <p className="text-[11px] font-bold text-slate-700 mt-0.5">
                  {isRtl ? `الرقم الضريبي: ${storeVat}` : `VAT No: ${storeVat}`}
                </p>
              )}
              {storeAddress && (
                <p className="text-[10px] text-slate-600 font-medium">{storeAddress}</p>
              )}
            </div>

            {mode === "single" && transaction ? (
              /* SINGLE TRANSACTION VOUCHER */
              <div className="space-y-4">
                {/* Voucher Title Badge */}
                <div className="text-center py-2 px-3 rounded-xl bg-slate-100 border border-slate-300">
                  <span className={`text-sm font-black block ${isInflow ? "text-emerald-700" : "text-rose-700"}`}>
                    {voucherTitle}
                  </span>
                  <span className="text-[10px] font-bold text-slate-600 block mt-0.5">
                    {isRtl ? `رقم السند: VCH-${transaction.id}` : `Voucher Ref: VCH-${transaction.id}`}
                  </span>
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 p-3 rounded-xl border border-slate-200 font-bold">
                  <div>
                    <span className="text-slate-500 block text-[10px]">{isRtl ? "التاريخ والوقت:" : "Date & Time:"}</span>
                    <span className="text-slate-900 font-mono">
                      {transaction.date} {new Date().toLocaleTimeString(isRtl ? "ar-SA" : "en-US", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">{isRtl ? "المسؤول / الكاشير:" : "Cashier:"}</span>
                    <span className="text-slate-900">{transaction.cashier || activeCashier}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">{isRtl ? "طريقة الدفع:" : "Payment Method:"}</span>
                    <span className="text-slate-900">
                      {transaction.paymentMethod === "cash" 
                        ? (isRtl ? "نقداً (كاش)" : "Cash") 
                        : transaction.paymentMethod === "card" 
                          ? (isRtl ? "شبكة مدى / بطاقة" : "Card") 
                          : transaction.paymentMethod === "transfer" 
                            ? (isRtl ? "تحويل بنكي" : "Bank Transfer") 
                            : (isRtl ? "نقداً" : "Cash")}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">{isRtl ? "الوردية الموصولة:" : "Shift ID:"}</span>
                    <span className="text-slate-900 font-mono">
                      {transaction.shiftId ? `SHF-${String(transaction.shiftId).slice(-6)}` : (isRtl ? "عامة" : "General")}
                    </span>
                  </div>
                </div>

                {/* Prominent Amount Box */}
                <div className="border-2 border-slate-900 rounded-2xl p-4 text-center bg-slate-50/80">
                  <span className="text-xs text-slate-600 font-black block mb-1">
                    {isInflow 
                      ? (isRtl ? "المبلغ المستلم المقبوض" : "Amount Received")
                      : (isRtl ? "المبلغ المصروف المدفوع" : "Amount Paid")}
                  </span>
                  <div className="text-3xl font-black font-mono tracking-tight text-slate-950 ltr flex items-center justify-center gap-1.5">
                    <span>{transaction.amount.toFixed(2)}</span>
                    <span className="text-sm font-bold">{translatedCurrency}</span>
                  </div>
                  {/* Tafqeet in Arabic Words */}
                  <div className="mt-2.5 pt-2 border-t border-dashed border-slate-300 text-xs font-bold text-slate-800 leading-normal">
                    {numberToArabicWords(transaction.amount, translatedCurrency)}
                  </div>
                </div>

                {/* Description & Statement */}
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-black text-slate-500 block mb-1">
                    {isRtl ? "البيان وتفاصيل الحركة:" : "Description / Reason:"}
                  </span>
                  <p className="text-xs font-bold text-slate-900 leading-relaxed whitespace-pre-wrap">
                    {transaction.desc}
                  </p>
                </div>

                {/* Signatures & Approvals */}
                <div className="border-t-2 border-slate-900 pt-4 mt-6">
                  <div className="grid grid-cols-2 gap-4 text-center text-[10px] font-bold">
                    <div className="space-y-8">
                      <span className="text-slate-600 block">
                        {isInflow 
                          ? (isRtl ? "توقيع الدافع / المستلم:" : "Receiver Signature:")
                          : (isRtl ? "توقيع المستلم للدفعة:" : "Beneficiary Signature:")}
                      </span>
                      <div className="border-b border-dotted border-slate-400 w-3/4 mx-auto pb-1" />
                    </div>
                    <div className="space-y-8">
                      <span className="text-slate-600 block">
                        {isRtl ? "أمين الصندوق / المحاسب:" : "Cashier / Accountant:"}
                      </span>
                      <div className="border-b border-dotted border-slate-400 w-3/4 mx-auto pb-1" />
                    </div>
                  </div>

                  <div className="text-center mt-6 text-[9px] text-slate-500 font-bold">
                    <span>{isRtl ? "نظام رواج لإدارة نقاط البيع والمالية" : "RAWAJ - Official POS Slip"}</span>
                  </div>
                </div>
              </div>
            ) : (
              /* STATEMENT REPORT */
              <div className="space-y-4">
                <div className="text-center py-2 px-3 rounded-xl bg-slate-100 border border-slate-300">
                  <span className="text-sm font-black text-slate-950 block">
                    {isRtl ? "كشف حساب حركة الصندوق والخزينة" : "Cash Movement Statement"}
                  </span>
                  <span className="text-[10px] font-bold text-slate-600 block mt-0.5">
                    {isRtl ? `الفترة: ${periodLabel} · عدد الحركات: ${statementTransactions.length}` : `Period: ${periodLabel} · Records: ${statementTransactions.length}`}
                  </span>
                </div>

                {/* Summary Totals Box */}
                <div className="grid grid-cols-2 gap-2 text-xs font-bold bg-slate-50 p-3 rounded-xl border border-slate-300">
                  <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-200">
                    <span className="text-[10px] text-emerald-800 block">{isRtl ? "إجمالي واردات الكاش:" : "Cash Inflows:"}</span>
                    <span className="text-base font-black text-emerald-950 font-mono">+{totalIn.toFixed(2)} {translatedCurrency}</span>
                  </div>
                  <div className="p-2 bg-rose-50 rounded-lg border border-rose-200">
                    <span className="text-[10px] text-rose-800 block">{isRtl ? "إجمالي المنصرفات:" : "Cash Outflows:"}</span>
                    <span className="text-base font-black text-rose-950 font-mono">−{totalOut.toFixed(2)} {translatedCurrency}</span>
                  </div>
                  <div className="p-2 bg-blue-50 rounded-lg border border-blue-200">
                    <span className="text-[10px] text-blue-800 block">{isRtl ? "مبيعات شبكة/بنكية:" : "Card & Bank:"}</span>
                    <span className="text-base font-black text-blue-950 font-mono">+{totalBank.toFixed(2)} {translatedCurrency}</span>
                  </div>
                  <div className="p-2 bg-slate-50 text-slate-800 rounded-lg">
                    <span className="text-[10px] text-slate-600 block">{isRtl ? "صافي رصيد الصندوق:" : "Net Cash Balance:"}</span>
                    <span className="text-base font-black font-mono">{netBalance.toFixed(2)} {translatedCurrency}</span>
                  </div>
                </div>

                {/* Statement Table */}
                <div className="overflow-x-auto border border-slate-300 rounded-xl">
                  <table className="w-full text-right text-[10px]">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-300 font-black text-slate-800">
                        <th className="p-2">#</th>
                        <th className="p-2">{isRtl ? "الحركة والبيان" : "Desc"}</th>
                        <th className="p-2 text-center">{isRtl ? "المبلغ" : "Amount"}</th>
                        <th className="p-2 text-center">{isRtl ? "التاريخ" : "Date"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-bold">
                      {statementTransactions.slice().reverse().map((t, idx) => {
                        const isPlus = t.type === "in" || t.type === "debt_collect";
                        return (
                          <tr key={t.id} className="hover:bg-slate-50">
                            <td className="p-2 text-slate-500 font-mono">{idx + 1}</td>
                            <td className="p-2 text-slate-900">
                              <div>{t.desc}</div>
                              <span className="text-[8px] text-slate-500">
                                {isPlus ? (t.isBank ? (isRtl ? "بنكي" : "Bank") : (isRtl ? "كاش" : "Cash")) : (isRtl ? "صرف" : "Out")}
                              </span>
                            </td>
                            <td className={`p-2 text-center font-mono font-black ${isPlus ? "text-emerald-700" : "text-rose-700"}`}>
                              {isPlus ? "+" : "−"}{t.amount.toFixed(2)}
                            </td>
                            <td className="p-2 text-center text-slate-600 font-mono">{t.date}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Signatures */}
                <div className="border-t-2 border-slate-900 pt-4 mt-6">
                  <div className="grid grid-cols-2 gap-4 text-center text-[10px] font-bold">
                    <div className="space-y-6">
                      <span className="text-slate-600 block">{isRtl ? "إعداد المحاسب المسؤول:" : "Prepared By:"}</span>
                      <div className="border-b border-dotted border-slate-400 w-3/4 mx-auto pb-1" />
                    </div>
                    <div className="space-y-6">
                      <span className="text-slate-600 block">{isRtl ? "اعتماد الإدارة العامة:" : "Manager Approval:"}</span>
                      <div className="border-b border-dotted border-slate-400 w-3/4 mx-auto pb-1" />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Bottom Footer (Screen only) */}
        <div className="p-4 bg-slate-100 border-t border-slate-200 flex justify-between items-center no-print">
          <span className="text-[11px] text-slate-600 font-bold">
            {isRtl ? "🖨️ طباعة مهيأة للورق الحراري 80mm و 58mm و A4" : "Formatted for 80mm/58mm thermal & A4"}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold px-4 py-2 rounded-xl transition-all cursor-pointer"
            >
              {isRtl ? "إغلاق" : "Close"}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="bg-brand-primary hover:bg-brand-primary/90 text-slate-800 text-xs font-black px-5 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
            >
              <Printer size={15} />
              <span>{isRtl ? "طباعة السند" : "Print Voucher"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
