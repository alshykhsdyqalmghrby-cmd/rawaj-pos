/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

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
  StoreCustomer,
  SaleReturn,
  Quote,
  StockTake,
  AuditEntry
} from "../types";
import { safeStorage } from "./storage";

/** Collections that live outside the original backup call sites; kept current by App so every backup includes them. */
let backupExtras: { returns: SaleReturn[]; quotes: Quote[]; stockTakes: StockTake[]; auditLog: AuditEntry[]; biz?: any; erp?: any; einvoices?: any[] } = { returns: [], quotes: [], stockTakes: [], auditLog: [] };
export function setBackupExtras(extras: typeof backupExtras): void {
  backupExtras = extras;
}

export function createStoreBackupPayload(params: {
  tenantId?: string;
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
  offers?: SpecialOffer[];
  customers?: StoreCustomer[];
}): StoreBackupData {
  return {
    version: "2.5.0",
    app: "RAWAJ_POS",
    backupDate: new Date().toISOString(),
    tenantId: params.tenantId,
    storeName: params.settings.storeName || "متجري",
    products: params.products || [],
    sales: params.sales || [],
    suspended: params.suspended || [],
    debts: params.debts || [],
    employees: params.employees || [],
    attendance: params.attendance || [],
    suppliers: params.suppliers || [],
    purchases: params.purchases || [],
    transactions: params.transactions || [],
    shifts: params.shifts || [],
    customReports: params.customReports || [],
    offers: params.offers || [],
    customers: params.customers || [],
    returns: backupExtras.returns,
    quotes: backupExtras.quotes,
    stockTakes: backupExtras.stockTakes,
    auditLog: backupExtras.auditLog,
    biz: backupExtras.biz,
    erp: backupExtras.erp,
    einvoices: backupExtras.einvoices,
    settings: params.settings,
    customNavLabels: params.customNavLabels || {},
    selectedStickers: params.selectedStickers || []
  };
}

export function downloadBackupJsonFile(backupData: StoreBackupData, filenamePrefix = "barq_pos_backup"): void {
  try {
    const jsonStr = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const dateStr = new Date().toISOString().split("T")[0];
    const safeStore = (backupData.storeName || "store").replace(/[\s/\\:*?"<>|]+/g, "_");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filenamePrefix}_${safeStore}_${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    try { localStorage.setItem(`nx_last_backup_${localStorage.getItem("nx_active_tenant") || ""}`, new Date().toISOString()); } catch { /* private mode */ }
  } catch (err) {
    console.error("Failed to download backup file:", err);
    throw err;
  }
}

export function validateAndParseBackup(jsonStringOrObj: string | any): {
  valid: boolean;
  data?: StoreBackupData;
  error?: string;
  summary?: {
    productsCount: number;
    salesCount: number;
    debtsCount: number;
    employeesCount: number;
    suppliersCount: number;
    purchasesCount: number;
    shiftsCount: number;
    storeName: string;
    backupDate: string;
  };
} {
  try {
    let parsed = typeof jsonStringOrObj === "string" ? JSON.parse(jsonStringOrObj) : jsonStringOrObj;

    // Handle nested wrapping if any
    if (parsed.data && typeof parsed.data === "object" && (parsed.data.products || parsed.data.settings)) {
      parsed = parsed.data;
    }

    if (!parsed || typeof parsed !== "object") {
      return { valid: false, error: "محتوى النسخة الاحتياطية غير صالح أو فارغ (Invalid JSON Object)" };
    }

    // Products array check
    const products: Product[] = Array.isArray(parsed.products) ? parsed.products : [];
    const sales: Sale[] = Array.isArray(parsed.sales) ? parsed.sales : [];
    const debts: Debt[] = Array.isArray(parsed.debts) ? parsed.debts : [];
    const suspended: SuspendedInvoice[] = Array.isArray(parsed.suspended) ? parsed.suspended : [];
    const employees: Employee[] = Array.isArray(parsed.employees) ? parsed.employees : [];
    const attendance: AttendanceLog[] = Array.isArray(parsed.attendance) ? parsed.attendance : [];
    const suppliers: Supplier[] = Array.isArray(parsed.suppliers) ? parsed.suppliers : [];
    const purchases: PurchaseOrder[] = Array.isArray(parsed.purchases) ? parsed.purchases : [];
    const transactions: CashTransaction[] = Array.isArray(parsed.transactions) ? parsed.transactions : [];
    const shifts: Shift[] = Array.isArray(parsed.shifts) ? parsed.shifts : [];
    const customReports: AppNotification[] = Array.isArray(parsed.customReports) ? parsed.customReports : [];

    const rawSettings = parsed.settings && typeof parsed.settings === "object" ? parsed.settings : {};
    const settings: Settings = {
      taxRate: typeof rawSettings.taxRate === "number" ? rawSettings.taxRate : 15,
      storeName: rawSettings.storeName || parsed.storeName || "متجري",
      vatNum: rawSettings.vatNum || "300000000000003",
      cashierName: rawSettings.cashierName || "المسؤول",
      address: rawSettings.address || "المملكة العربية السعودية",
      lowStockAlert: typeof rawSettings.lowStockAlert === "number" ? rawSettings.lowStockAlert : 5,
      storeType: rawSettings.storeType || "أخرى",
      allowNegStock: !!rawSettings.allowNegStock,
      currency: rawSettings.currency || "ر.س",
      priceIncludesTax: rawSettings.priceIncludesTax !== false,
      language: rawSettings.language || "ar",
      bankName: rawSettings.bankName,
      bankAccount: rawSettings.bankAccount,
      iban: rawSettings.iban,
      paymentInstructions: rawSettings.paymentInstructions,
      stealthAdminMode: !!rawSettings.stealthAdminMode,
      countryCode: rawSettings.countryCode,
      countryNameAr: rawSettings.countryNameAr,
      countryNameEn: rawSettings.countryNameEn,
      taxAuthorityNameAr: rawSettings.taxAuthorityNameAr,
      taxAuthorityNameEn: rawSettings.taxAuthorityNameEn,
      paymentGatewayNameAr: rawSettings.paymentGatewayNameAr,
      paymentGatewayNameEn: rawSettings.paymentGatewayNameEn,
      hasWeightedProducts: !!rawSettings.hasWeightedProducts,
      qrCodeType: rawSettings.qrCodeType,
      customQrImage: rawSettings.customQrImage,
      customQrUrl: rawSettings.customQrUrl,
      customQrTitle: rawSettings.customQrTitle
    };

    const cleanBackup: StoreBackupData = {
      version: parsed.version || "2.5.0",
      app: "RAWAJ_POS",
      backupDate: parsed.backupDate || new Date().toISOString(),
      tenantId: parsed.tenantId,
      storeName: settings.storeName,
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
      offers: Array.isArray(parsed.offers) ? parsed.offers : [],
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      returns: Array.isArray(parsed.returns) ? parsed.returns : [],
      quotes: Array.isArray(parsed.quotes) ? parsed.quotes : [],
      stockTakes: Array.isArray(parsed.stockTakes) ? parsed.stockTakes : [],
      auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
      settings,
      customNavLabels: parsed.customNavLabels || {},
      selectedStickers: parsed.selectedStickers || []
    };

    return {
      valid: true,
      data: cleanBackup,
      summary: {
        productsCount: products.length,
        salesCount: sales.length,
        debtsCount: debts.length,
        employeesCount: employees.length,
        suppliersCount: suppliers.length,
        purchasesCount: purchases.length,
        shiftsCount: shifts.length,
        storeName: cleanBackup.storeName || "متجري",
        backupDate: cleanBackup.backupDate
      }
    };
  } catch (err: any) {
    return {
      valid: false,
      error: `فشل قراءة وفحص كود النسخة الاحتياطية: ${err.message || "صيغة غير صحيحة"}`
    };
  }
}

// Local Instant Snapshots Manager
const SNAPSHOTS_KEY_PREFIX = "nx_snapshots_t";

export function getLocalSnapshots(tenantId: string): StoreSnapshot[] {
  try {
    const key = `${SNAPSHOTS_KEY_PREFIX}_${tenantId}`;
    const raw = safeStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveLocalSnapshot(tenantId: string, backupData: StoreBackupData, title?: string): StoreSnapshot {
  try {
    const key = `${SNAPSHOTS_KEY_PREFIX}_${tenantId}`;
    const current = getLocalSnapshots(tenantId);
    
    const newSnapshot: StoreSnapshot = {
      id: `snap-${Date.now()}`,
      title: title || `نقطة حفظ تلقائية (${new Date().toLocaleTimeString("ar-SA")})`,
      timestamp: new Date().toISOString(),
      productsCount: backupData.products.length,
      salesCount: backupData.sales.length,
      debtsCount: backupData.debts.length,
      data: backupData
    };

    // Keep up to latest 10 snapshots
    const updated = [newSnapshot, ...current].slice(0, 10);
    safeStorage.setItem(key, JSON.stringify(updated));
    return newSnapshot;
  } catch (err) {
    console.warn("Failed to save local snapshot:", err);
    throw err;
  }
}

export function deleteLocalSnapshot(tenantId: string, snapshotId: string): StoreSnapshot[] {
  try {
    const key = `${SNAPSHOTS_KEY_PREFIX}_${tenantId}`;
    const current = getLocalSnapshots(tenantId);
    const updated = current.filter(s => s.id !== snapshotId);
    safeStorage.setItem(key, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

/** most recent backup on this device: a downloaded file or a local snapshot */
export function lastBackupAt(tenantId: string): string | null {
  let best: string | null = null;
  try { best = localStorage.getItem(`nx_last_backup_${tenantId}`); } catch { /* ignore */ }
  const snap = getLocalSnapshots(tenantId)[0]?.timestamp;
  if (snap && (!best || snap > best)) best = snap;
  return best;
}
