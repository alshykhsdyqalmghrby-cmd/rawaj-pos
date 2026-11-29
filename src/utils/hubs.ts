// One place per job: each sidebar entry is a "hub" whose pages show as tabs on top of the content.
export interface Hub { key: string; ar: string; en: string; icon: string; pages: string[] }

export const HUBS: Hub[] = [
  { key: "dashboard", ar: "لوحة التحكم", en: "Dashboard", icon: "dashboard", pages: ["dashboard"] },
  { key: "sales", ar: "المبيعات", en: "Sales", icon: "pos", pages: ["pos", "invoices", "suspended", "sales_docs", "active_shift"] },
  { key: "customers", ar: "العملاء", en: "Customers", icon: "customers", pages: ["customers", "statement", "offers_marketing"] },
  { key: "stock", ar: "المخزون", en: "Inventory", icon: "inventory", pages: ["inventory", "stocktake", "branches", "scale"] },
  { key: "purchases", ar: "المشتريات والموردون", en: "Purchases", icon: "suppliers", pages: ["suppliers"] },
  { key: "finance", ar: "المالية", en: "Finance", icon: "expenses", pages: ["expenses", "cashbox", "debts", "unified_payments"] },
  { key: "hr", ar: "الموظفون", en: "Employees", icon: "employees", pages: ["employees"] },
  { key: "reports", ar: "التقارير", en: "Reports", icon: "reports", pages: ["reports", "insights", "audit"] },
  { key: "system", ar: "النظام", en: "System", icon: "settings", pages: ["settings", "support", "pricing_plans"] }
];

export const PAGE_LABEL: Record<string, { ar: string; en: string }> = {
  dashboard: { ar: "لوحة التحكم", en: "Dashboard" },
  pos: { ar: "الكاشير", en: "POS" },
  invoices: { ar: "الفواتير", en: "Invoices" },
  suspended: { ar: "المعلّقة", en: "Held" },
  sales_docs: { ar: "المرتجعات والفاتورة الإلكترونية", en: "Returns & e-invoice" },
  product_quotes: { ar: "عروض الأسعار", en: "Quotes" },
  active_shift: { ar: "الوردية", en: "Shift" },
  customers: { ar: "العملاء", en: "Customers" },
  statement: { ar: "كشف حساب عميل", en: "Statement" },
  offers_marketing: { ar: "العروض والحملات", en: "Offers & campaigns" },
  inventory: { ar: "المنتجات", en: "Products" },
  stocktake: { ar: "الجرد", en: "Stocktake" },
  branches: { ar: "الفروع والمزامنة", en: "Branches & sync" },
  scale: { ar: "الميزان", en: "Scale" },
  suppliers: { ar: "الموردون والمشتريات", en: "Suppliers" },
  expenses: { ar: "المصروفات والإيرادات", en: "Expenses & income" },
  cashbox: { ar: "الخزينة والسندات", en: "Cashbox" },
  debts: { ar: "الديون والذمم", en: "Debts" },
  unified_payments: { ar: "المدفوعات والتحليل المالي", en: "Payments & analysis" },
  employees: { ar: "الموظفون", en: "Employees" },
  reports: { ar: "التقارير", en: "Reports" },
  insights: { ar: "الذكاء التجاري", en: "Insights" },
  audit: { ar: "سجل العمليات", en: "Audit log" },
  settings: { ar: "الإعدادات", en: "Settings" },
  support: { ar: "الدعم", en: "Support" },
  pricing_plans: { ar: "الاشتراك", en: "Plans" },
  cases: { ar: "القضايا", en: "Cases" },
  sessions: { ar: "الجلسات", en: "Hearings" },
  projects: { ar: "المشاريع", en: "Projects" },
  milestones: { ar: "متابعة المشاريع", en: "Milestones" },
  patients: { ar: "المرضى", en: "Patients" },
  appointments: { ar: "المواعيد", en: "Appointments" },
  quotes: { ar: "عروض الأسعار", en: "Quotes" },
  recipes: { ar: "وصفات التصنيع", en: "Recipes" },
  production: { ar: "أوامر الإنتاج", en: "Production orders" },
  accounts: { ar: "دليل الحسابات", en: "Chart of accounts" },
  journal: { ar: "قيود اليومية", en: "Journal" },
  trial_balance: { ar: "ميزان المراجعة", en: "Trial balance" }
};

export const hubOf = (page: string): Hub | undefined => HUBS.find((h) => h.pages.includes(page));

/** pages of DocumentsView that are shown as their own page, with the tabs each one exposes */
export const DOC_PAGES: Record<string, string[]> = {
  sales_docs: ["returns", "einvoice"],
  product_quotes: ["quotes"],
  stocktake: ["stocktake"],
  statement: ["statement"],
  audit: ["audit"]
};
