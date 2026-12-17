// Data for the Daftra-style ERP modules: credit sales & installments, purchase orders & returns,
// stock adjustments, payroll and leaves. Stored together under the tenant key "erp".

export interface DocLine { productId: number; name: string; qty: number; price: number; cost: number; unit?: string; notes?: string } // productId < 0 = a typed-in service line (no stock)

/** فاتورة بيع آجلة: stock leaves now, the customer pays later (tracked through a linked customer Debt). */
export interface CreditInvoice {
  id: number;
  num: string;
  customer: string;
  phone?: string;
  vat?: string;
  date: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  items: DocLine[];
  discount: number; // amount
  taxRate: number; // %
  sub: number; // after discount, before tax
  tax: number;
  total: number;
  debtId: number;
  notes?: string;
  cancelled?: boolean;
  zatca?: { id: string; qr: string; profile: "simplified" | "standard" };
  buyer?: { street?: string; building?: string; district?: string; city?: string; postal?: string };
  payment?: "cash" | "transfer" | "card" | "credit"; // how it was paid; missing = credit (older invoices)
}

export interface InstallmentRow { n: number; due: string; amount: number; paid: number; paidDate?: string }
/** خطة تقسيط على دين عميل (عادة فاتورة آجلة). Payments go through the debt so the cash and journal stay in one place. */
export interface InstallmentPlan {
  id: number;
  debtId: number;
  customer: string;
  phone?: string;
  ref?: string; // invoice number
  total: number;
  down: number;
  count: number;
  every: "month" | "week";
  start: string; // first due date
  rows: InstallmentRow[];
  createdAt: string;
  notes?: string;
}

export type PRStatus = "draft" | "sent" | "received" | "cancelled";
/** أمر شراء: requested from a supplier; on receipt it becomes a real purchase invoice and stock goes up. */
export interface PurchaseRequest {
  id: number;
  num: string;
  suppId: number;
  suppName: string;
  date: string;
  expected?: string;
  items: DocLine[];
  total: number;
  status: PRStatus;
  notes?: string;
  purchaseNum?: string;
}

/** مرتجع مشتريات */
export interface PurchaseReturn {
  id: number;
  num: string;
  suppId: number;
  suppName: string;
  purchaseNum?: string;
  date: string;
  items: DocLine[];
  total: number;
  settle: "cash" | "credit"; // cash = supplier refunds cash, credit = reduces what we owe
  reason?: string;
}

export type AdjReason = "damaged" | "expired" | "lost" | "count_gain" | "use" | "other";
/** تسوية مخزون (تالف / منتهي / فقد / زيادة / استهلاك داخلي) */
export interface StockAdjustment {
  id: number;
  date: string;
  productId: number;
  name: string;
  qty: number; // signed: negative removes stock
  cost: number; // unit cost at the time
  reason: AdjReason;
  note?: string;
  by?: string;
}

export interface PayrollRow {
  empId: number;
  name: string;
  base: number;
  housing: number;
  transport: number;
  overtime: number;
  bonus: number;
  absence: number; // deduction
  otherDed: number; // deduction (GOSI / penalties ...)
  advances: number; // deducted from open salary advances
  net: number;
  daysPresent?: number;
  lateMinutes?: number;
}
/** مسير رواتب شهري */
export interface PayrollRun {
  id: number;
  month: string; // YYYY-MM
  rows: PayrollRow[];
  status: "draft" | "approved" | "paid";
  createdAt: string;
  approvedAt?: string;
  paidAt?: string;
  note?: string;
}

export type LeaveType = "annual" | "sick" | "unpaid" | "emergency" | "other";
export interface LeaveRequest {
  id: number;
  empId: number;
  empName: string;
  type: LeaveType;
  from: string;
  to: string;
  days: number;
  status: "pending" | "approved" | "rejected";
  note?: string;
  createdAt: string;
}

export interface ErpData {
  creditInvoices: CreditInvoice[];
  installmentPlans: InstallmentPlan[];
  purchaseRequests: PurchaseRequest[];
  purchaseReturns: PurchaseReturn[];
  stockAdjustments: StockAdjustment[];
  payrollRuns: PayrollRun[];
  leaves: LeaveRequest[];
  annualLeaveDays: number;
}

export const EMPTY_ERP: ErpData = {
  creditInvoices: [],
  installmentPlans: [],
  purchaseRequests: [],
  purchaseReturns: [],
  stockAdjustments: [],
  payrollRuns: [],
  leaves: [],
  annualLeaveDays: 21
};

export const ADJ_REASON_AR: Record<AdjReason, string> = {
  damaged: "تالف",
  expired: "منتهي الصلاحية",
  lost: "فقد / عجز",
  count_gain: "زيادة جرد",
  use: "استهلاك داخلي",
  other: "أخرى"
};

export const LEAVE_AR: Record<LeaveType, string> = {
  annual: "سنوية",
  sick: "مرضية",
  unpaid: "بدون راتب",
  emergency: "اضطرارية",
  other: "أخرى"
};
