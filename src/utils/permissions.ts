import type { Employee } from "../types";

export const PERMISSION_PAGES: { key: string; ar: string; en: string }[] = [
  { key: "dashboard", ar: "لوحة التحكم", en: "Dashboard" },
  { key: "invoices", ar: "الفواتير", en: "Invoices" },
  { key: "customers", ar: "العملاء", en: "Customers" },
  { key: "expenses", ar: "المصروفات والإيرادات", en: "Expenses & income" },
  { key: "pos", ar: "الكاشير والبيع", en: "POS" },
  { key: "suspended", ar: "الفواتير المعلقة", en: "Held invoices" },
  { key: "scale", ar: "الميزان والموزونات", en: "Scale" },
  { key: "active_shift", ar: "الوردية", en: "Shift" },
  { key: "inventory", ar: "المخزون", en: "Inventory" },
  { key: "offers_marketing", ar: "العروض والعملاء", en: "Offers & customers" },
  { key: "reports", ar: "التقارير", en: "Reports" },
  { key: "insights", ar: "الذكاء التجاري", en: "Insights" },
  { key: "sales_docs", ar: "المرتجعات وعروض الأسعار", en: "Returns & quotes" },
  { key: "stocktake", ar: "الجرد", en: "Stocktake" },
  { key: "statement", ar: "كشف حساب عميل", en: "Statement" },
  { key: "audit", ar: "سجل العمليات", en: "Audit log" },
  { key: "branches", ar: "الفروع والمزامنة", en: "Branches & sync" },
  { key: "employees", ar: "الموظفون", en: "Employees" },
  { key: "suppliers", ar: "الموردون والمشتريات", en: "Suppliers" },
  { key: "unified_payments", ar: "المدفوعات والمصروفات", en: "Payments" },
  { key: "debts", ar: "الديون", en: "Debts" },
  { key: "cashbox", ar: "الصندوق والخزينة", en: "Cashbox" },
  { key: "settings", ar: "الإعدادات", en: "Settings" },
  { key: "support", ar: "الدعم", en: "Support" },
  { key: "pricing_plans", ar: "خطط الاشتراك", en: "Plans" },
  { key: "cases", ar: "القضايا", en: "Cases" },
  { key: "sessions", ar: "الجلسات", en: "Hearings" },
  { key: "recipes", ar: "وصفات التصنيع", en: "Recipes" },
  { key: "production", ar: "أوامر الإنتاج", en: "Production" },
  { key: "accounts", ar: "دليل الحسابات", en: "Chart of accounts" },
  { key: "journal", ar: "قيود اليومية", en: "Journal" },
  { key: "projects", ar: "المشاريع", en: "Projects" },
  { key: "milestones", ar: "متابعة المشاريع", en: "Milestones" },
  { key: "patients", ar: "المرضى", en: "Patients" },
  { key: "appointments", ar: "المواعيد", en: "Appointments" },
  { key: "trial_balance", ar: "ميزان المراجعة", en: "Trial balance" },
  { key: "quotes", ar: "عروض الأسعار", en: "Quotes" },
  { key: "ledger", ar: "دفتر الأستاذ", en: "General ledger" },
  { key: "income_statement", ar: "قائمة الدخل", en: "Income statement" },
  { key: "balance_sheet", ar: "الميزانية العمومية", en: "Balance sheet" },
  { key: "credit_invoices", ar: "الفواتير الضريبية (نقدي/آجل)", en: "Tax invoices" },
  { key: "installments", ar: "الأقساط", en: "Installments" },
  { key: "aging", ar: "أعمار الديون", en: "Aging" },
  { key: "purchase_orders", ar: "أوامر الشراء", en: "Purchase orders" },
  { key: "purchase_returns", ar: "مرتجع المشتريات", en: "Purchase returns" },
  { key: "stock_adjust", ar: "تسويات المخزون", en: "Stock adjustments" },
  { key: "stock_moves", ar: "حركة الأصناف", en: "Stock movements" },
  { key: "stock_valuation", ar: "تقييم المخزون", en: "Stock valuation" },
  { key: "payroll", ar: "مسير الرواتب", en: "Payroll" },
  { key: "leaves", ar: "الإجازات", en: "Leaves" },
  { key: "zatca", ar: "الفوترة الإلكترونية (هيئة الزكاة)", en: "E-invoicing (ZATCA)" },
  { key: "control_center", ar: "مركز التحكم (تشغيل الأقسام والفحص)", en: "Control center" },
  { key: "invoice_settings", ar: "ضبط الفاتورة", en: "Invoice setup" }
];

export type AccessRole = "owner" | "manager" | "cashier" | "accountant" | "stock" | "lawyer" | "secretary" | "engineer" | "siteSupervisor" | "doctor" | "clinicReception" | "custom";

const ALL = PERMISSION_PAGES.map((p) => p.key);

export const ROLE_PRESETS: Record<AccessRole, { ar: string; en: string; pages: string[] }> = {
  owner: { ar: "مالك (كل الصلاحيات)", en: "Owner", pages: ALL },
  manager: { ar: "مدير", en: "Manager", pages: ALL.filter((k) => !["pricing_plans", "settings"].includes(k)) },
  cashier: { ar: "كاشير", en: "Cashier", pages: ["dashboard", "pos", "invoices", "customers", "suspended", "active_shift", "scale", "support"] },
  accountant: { ar: "محاسب", en: "Accountant", pages: ["dashboard", "invoices", "expenses", "customers", "reports", "insights", "sales_docs", "statement", "audit", "debts", "cashbox", "unified_payments", "suppliers", "accounts", "journal", "trial_balance", "ledger", "income_statement", "balance_sheet", "credit_invoices", "installments", "aging", "purchase_orders", "purchase_returns", "stock_valuation", "payroll", "support"] },
  stock: { ar: "أمين مخزن", en: "Stock keeper", pages: ["dashboard", "inventory", "stocktake", "stock_adjust", "stock_moves", "stock_valuation", "suppliers", "purchase_orders", "purchase_returns", "branches", "scale", "support"] },
  lawyer: { ar: "محامٍ", en: "Lawyer", pages: ["dashboard", "cases", "sessions", "customers", "invoices", "statement", "expenses", "support"] },
  secretary: { ar: "سكرتارية", en: "Secretary", pages: ["dashboard", "cases", "sessions", "customers", "support"] },
  engineer: { ar: "مهندس", en: "Engineer", pages: ["dashboard", "projects", "milestones", "quotes", "customers", "invoices", "statement", "suppliers", "support"] },
  siteSupervisor: { ar: "مشرف موقع", en: "Site supervisor", pages: ["dashboard", "projects", "milestones", "suppliers", "support"] },
  doctor: { ar: "طبيب", en: "Doctor", pages: ["dashboard", "patients", "appointments", "invoices", "support"] },
  clinicReception: { ar: "استقبال العيادة", en: "Reception", pages: ["dashboard", "patients", "appointments", "invoices", "customers", "support"] },
  custom: { ar: "مخصص", en: "Custom", pages: [] }
};

export function employeePages(emp: Employee | null | undefined): string[] | null {
  if (!emp) return null; // null = owner / unrestricted
  if (emp.accessRole === "custom") return emp.perms || [];
  if (emp.accessRole && ROLE_PRESETS[emp.accessRole as AccessRole]) return ROLE_PRESETS[emp.accessRole as AccessRole].pages;
  // Employees created before permissions existed keep full access until a role is assigned
  return emp.perms && emp.perms.length ? emp.perms : null;
}

const LEGACY_DOC_PAGES = ["sales_docs", "stocktake", "statement", "audit"];
export function canAccess(pages: string[] | null, page: string): boolean {
  if (pages === null || pages.includes(page)) return true;
  // employees saved before the hubs existed may hold the old "documents" grant
  return pages.includes("documents") && LEGACY_DOC_PAGES.includes(page);
}

export async function hashPin(pin: string): Promise<string> {
  try {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`barq:${pin}`));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return `plain:${pin}`;
  }
}
