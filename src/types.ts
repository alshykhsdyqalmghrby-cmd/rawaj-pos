/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const normalizeBarcode = (barcode: string | number | undefined | null): string => {
  if (barcode === undefined || barcode === null) return "";
  return String(barcode)
    .trim()
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d).toString())
    .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶٧٨٩".indexOf(d).toString())
    .toLowerCase();
};

export interface Product {
  id: number;
  name: string;
  barcode: string;
  category: string;
  emoji: string;
  price: number;
  cost: number;
  qty: number;
  minQty: number;
  desc?: string;
  taxRate?: number; // Override rate (e.g. 15, 5, 0)
  taxClassId?: string; // Associated tax class
  is_deleted?: boolean;
  productionDate?: string; // Production date (YYYY-MM-DD)
  expiryDate?: string; // Expiry date (YYYY-MM-DD)
  alertBeforeDays?: number; // Warning period in days before expiry
  isWeighted?: boolean; // True if product is sold by weight / kg
  unit?: "piece" | "kg" | "g" | string; // e.g. "kg" (كجم) / "piece" (حبة)
  tareWeight?: number; // Tare weight of container
  scalePlu?: string; // Scale PLU number
}

export interface TaxClass {
  id: string;
  name: string;
  rate: number;
  desc?: string;
  color: string;
}

export interface InvoiceItem {
  id: number;
  name: string;
  emoji: string;
  price: number;
  qty: number;
  maxQty: number;
  taxRate?: number;
  taxClassId?: string;
  isWeighted?: boolean;
  unit?: string; // "كجم" / "kg" / "حبة"
  scaleWeight?: number;
}

export interface Sale {
  num: string;
  customer: string;
  customerVat?: string; // Optional customer's organization tax number
  customerOrg?: string; // Optional customer's organization name
  method: string;
  items: InvoiceItem[];
  sub: number;
  disc: number;
  tax: number;
  extra: number;
  total: number;
  date: string; // ISO String
  cashier: string;
  paidAmount?: number; // Customer's paid amount
  changeAmount?: number; // Change amount returned
  shiftId?: number; // Linked shift ID
}

export interface SuspendedInvoice {
  id: number;
  customer: string;
  customerVat?: string;
  customerOrg?: string;
  items: InvoiceItem[];
  disc: number;
  extra: number;
  date: string; // ISO String
}

export interface DebtPayment {
  amount: number;
  date: string;
  note?: string;
}

export interface Debt {
  id: number;
  type: "customer" | "employee" | "supplier";
  debtorName: string;
  phone?: string;
  amount: number;
  paid: number;
  desc?: string;
  dueDate?: string;
  status: "paid" | "partial" | "pending";
  date: string; // ISO String
  payments?: DebtPayment[];
}

export interface Employee {
  id: number;
  name: string;
  pin: string;
  role?: string;
  phone?: string;
  dailySalary?: number;
  monthlySalary?: number;
  housing?: number;
  transport?: number;
  shiftStart?: string; // YYYY-MM-DD or standard time string e.g. "08:00"
  shiftEnd?: string;   // standard time string e.g. "17:00"
  workDays?: string;   // e.g. "5" or "6"
  grace?: number;      // grace period in minutes
  notes?: string;
  joinDate?: string;
  active?: boolean;
}

export interface AttendanceLog {
  id: number;
  empId: number;
  empName: string;
  type: "in" | "out";
  time: string; // ISO String
  auto?: boolean;
}

export interface DailyShiftLog {
  empId: number;
  empName: string;
  date: string; // YYYY-MM-DD
  checkIn: string; // Time string HH:MM
  checkOut: string; // Time string HH:MM
  hoursWorked: number;
  lateMinutes: number;
  shiftStart: string;
  shiftEnd: string;
  auto?: boolean;
}

export interface Supplier {
  id: number;
  name: string;
  company?: string;
  phone?: string;
  email?: string;
  vat?: string;
  payTerms?: number; // Days of payment
  address?: string;
  products?: string;
  createdAt: string;
}

export interface PurchaseOrder {
  id: number;
  suppId: number;
  suppName: string;
  num: string;
  total: number;
  paid: number;
  balance: number;
  notes?: string;
  date: string; // YYYY-MM-DD
  status: "paid" | "partial" | "pending";
}

export interface CashTransaction {
  id: number;
  type: "in" | "out" | "salary" | "supplier_pay" | "debt_collect";
  desc: string;
  amount: number;
  date: string; // YYYY-MM-DD
  paymentMethod?: "cash" | "card" | "transfer" | "mixed";
  isBank?: boolean;
  cashier?: string;
  shiftId?: number; // Linked shift ID
}

export interface Shift {
  id: number;
  isOpen: boolean;
  openTime: string;
  closeTime?: string;
  expectedEndTime?: string; // Time when shift will be handed over (e.g. "18:00" or ISO string)
  handoverDurationHours?: number; // e.g. 8 hours
  handoverAlertDismissed?: boolean; // Set to true when cashier acknowledges or extends
  startingCash: number;
  expectedCash?: number;
  countedCash?: number;
  discrepancy?: number;
  cashierName: string;
  status: "open" | "closed";
}

export interface Settings {
  taxRate: number;
  storeName: string;
  vatNum: string;
  cashierName: string;
  address: string;
  lowStockAlert: number;
  storeType: string;
  allowNegStock: boolean;
  currency: string;
  priceIncludesTax: boolean;
  language?: string;
  bankName?: string;
  bankAccount?: string;
  iban?: string;
  paymentInstructions?: string;
  stealthAdminMode?: boolean;
  countryCode?: string;
  countryNameAr?: string;
  countryNameEn?: string;
  taxAuthorityNameAr?: string;
  taxAuthorityNameEn?: string;
  paymentGatewayNameAr?: string;
  paymentGatewayNameEn?: string;
  hasWeightedProducts?: boolean;
  // Store Logo
  logoUrl?: string; // Base64 data URL or chosen image
  showLogoOnReceipt?: boolean;
  // Date & Time Customization
  timezone?: string; // "auto" | "Asia/Riyadh" | "Africa/Cairo" | "Asia/Dubai" | etc.
  timeOffsetHours?: number; // -12 to +12 hours manual shift
  dateFormatType?: "gregorian" | "hijri" | "both";
  timeFormatType?: "12h" | "24h";
  // Auto Backup Preference
  autoBackupOnExit?: boolean; // Auto-download backup on logout/exit
  productCardTheme?: "light" | "vibrant_light" | "dark";
  // Store Custom QR Code Settings
  qrCodeType?: "zatca_auto" | "custom_image" | "custom_link";
  customQrImage?: string; // base64 DataURL or image URL
  customQrUrl?: string; // Custom website, payment link, or data
  customQrTitle?: string; // Custom label under the QR code
}

export interface Account {
  phone: string;
  code: string;
  tenantId: string;
  storeName: string;
  storeType: string;
  createdAt: string;
  email: string;
  trialStartDate: string;
  trialEndDate: string;
  isSubscribed: boolean;
  subscriptionExpiresAt?: string;
  subscriptionStatus?: string;
  isTrialExpired?: boolean;
  suspended?: boolean;
  hasWeightedProducts?: boolean;
  logoUrl?: string;
  tier?: string;
  licenseCode?: string;
  amountPaid?: number;
}

export interface MarketerPromoCode {
  id: string;
  code: string;            // e.g. "AHMED50" or "BARQ-MKT-01"
  marketerName: string;    // e.g. "أحمد المحمدي"
  marketerPhone: string;   // e.g. "01001234567"
  discountPercent: number; // e.g. 10, 20, 30, 50, 100
  commissionPercent: number; // e.g. 15% commission for marketer
  maxUses: number;         // e.g. 100 or 0 for unlimited
  usedCount: number;       // e.g. 5
  planType: "all" | "monthly" | "yearly" | "lifetime";
  createdAt: string;
  active: boolean;
}

export interface AppNotification {
  id: string;
  type: "warning" | "info" | "success" | "danger";
  title: string;
  message: string;
  timestamp: string;
  icon: string;
}

export interface StoreBackupData {
  version: string;
  app: string;
  backupDate: string;
  tenantId?: string;
  storeName?: string;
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
  customReports?: AppNotification[];
  settings: Settings;
  customNavLabels?: Record<string, { icon: string; name: string }>;
  selectedStickers?: string[];
}

export interface StoreSnapshot {
  id: string;
  title: string;
  timestamp: string;
  productsCount: number;
  salesCount: number;
  debtsCount: number;
  data: StoreBackupData;
}
