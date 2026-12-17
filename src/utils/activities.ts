import { HUBS, Hub } from "./hubs";

export type ActivityKey = "food" | "retail" | "factory" | "legal" | "accounting" | "construction" | "engineering" | "medical" | "other";
export interface Activity { key: ActivityKey; storeType: string; emoji: string; ar: string; en: string; descAr: string; toolsAr: string[] }

export const ACTIVITIES: Activity[] = [
  { key: "food", storeType: "مطعم / كافيه", emoji: "🍔", ar: "مطعم / كافيه", en: "Restaurant / cafe", descAr: "كاشير سريع، أصناف ومكوّنات، ورديات", toolsAr: ["كاشير", "الأصناف", "الورديات", "المصروفات"] },
  { key: "retail", storeType: "سوبرماركت / بقالة", emoji: "🛒", ar: "سوبرماركت / بقالة / تجزئة", en: "Retail / grocery", descAr: "كاشير وباركود وميزان ومخزون وموردين", toolsAr: ["كاشير", "ميزان", "مخزون", "موردون"] },
  { key: "factory", storeType: "مصنع / ورشة", emoji: "🏭", ar: "مصنع / ورشة إنتاج", en: "Factory / workshop", descAr: "وصفات التصنيع وأوامر الإنتاج وتكلفة الدفعة", toolsAr: ["وصفات التصنيع", "أوامر الإنتاج", "مخزون خامات", "محاسبة"] },
  { key: "legal", storeType: "مكتب محاماة", emoji: "⚖️", ar: "مكتب محاماة", en: "Law office", descAr: "القضايا والجلسات والأتعاب والموكلين", toolsAr: ["القضايا", "الجلسات", "الأتعاب والتحصيل", "الموكلون"] },
  { key: "accounting", storeType: "مكتب محاسبة", emoji: "📒", ar: "مكتب محاسبة / خدمات مالية", en: "Accounting office", descAr: "دليل الحسابات والقيود وميزان المراجعة", toolsAr: ["دليل الحسابات", "قيود اليومية", "ميزان المراجعة", "العملاء"] },
  { key: "construction", storeType: "مقاولات وإنشاءات", emoji: "🏗️", ar: "شركة مقاولات", en: "Contracting company", descAr: "مشاريع ومراحل تنفيذ ودفعات ومستخلصات وموردين", toolsAr: ["المشاريع", "المتابعة والمراحل", "الموردون", "المالية"] },
  { key: "engineering", storeType: "مكتب هندسي", emoji: "📐", ar: "مكتب هندسي / استشارات", en: "Engineering office", descAr: "مشاريع تصميم واستشارات وأتعاب ومراحل", toolsAr: ["المشاريع", "المتابعة", "الأتعاب", "العملاء"] },
  { key: "medical", storeType: "عيادة / مركز طبي", emoji: "🩺", ar: "عيادة / مركز طبي", en: "Clinic / medical center", descAr: "ملفات المرضى والمواعيد والفواتير", toolsAr: ["المرضى", "المواعيد", "الفواتير", "التقارير"] },
  { key: "other", storeType: "أخرى", emoji: "🏪", ar: "نشاط آخر", en: "Other", descAr: "كل الأدوات الأساسية", toolsAr: ["كاشير", "مخزون", "تقارير"] }
];

export function activityKey(storeType: string): ActivityKey {
  const s = storeType || "";
  if (/محاماة|محام|قانون/.test(s)) return "legal";
  if (/مصنع|ورشة|تصنيع/.test(s)) return "factory";
  if (/محاسب/.test(s)) return "accounting";
  if (/مقاول|إنشاء|انشاء/.test(s)) return "construction";
  if (/هندس/.test(s)) return "engineering";
  if (/عياد|طبي|دكتور|مستشفى|مركز صحي/.test(s)) return "medical";
  if (/مطعم|كافيه|كافية/.test(s)) return "food";
  if (/سوبر|بقالة|صيدلية|إلكترون|ملابس|عطور|تجزئة/.test(s)) return "retail";
  return "other";
}
export const activityOf = (storeType: string): Activity => ACTIVITIES.find((a) => a.key === activityKey(storeType)) || ACTIVITIES[ACTIVITIES.length - 1];

const LEGAL_HUB: Hub = { key: "legal", ar: "القضايا", en: "Cases", icon: "legal", pages: ["cases", "sessions"] };
// contracting has no cashier screen, so its invoices get their own section at the top of the menu
const INVOICES_HUB: Hub = { key: "tax_invoices", ar: "الفواتير", en: "Invoices", icon: "invoices", pages: ["credit_invoices"] };
const FACTORY_HUB: Hub = { key: "factory", ar: "الإنتاج", en: "Production", icon: "factory", pages: ["recipes", "production"] };
const ACCOUNTING_HUB: Hub = { key: "accounting", ar: "المحاسبة", en: "Accounting", icon: "accounting", pages: ["accounts", "journal", "ledger", "trial_balance", "income_statement", "balance_sheet"] };
const PROJECTS_HUB: Hub = { key: "projects", ar: "المشاريع", en: "Projects", icon: "projects", pages: ["projects", "milestones"] };
const CLINIC_HUB: Hub = { key: "clinic", ar: "المرضى والمواعيد", en: "Patients", icon: "clinic", pages: ["patients", "appointments"] };
const QUOTES_HUB: Hub = { key: "quotes", ar: "عروض أسعار المشاريع", en: "Project Quotes", icon: "quotes", pages: ["quotes"] };
/** Generic product-based price-quote tool (search products, build a quote, print/share/convert to invoice).
 *  Used by every activity except "construction" (which has its own BOQ-style QUOTES_HUB for project work). */
const PRODUCT_QUOTES_HUB: Hub = { key: "product_quotes", ar: "عروض أسعار المنتجات", en: "Product Quotes", icon: "quotes", pages: ["product_quotes"] };

const base = (key: string) => HUBS.find((h) => h.key === key) as Hub;
const withPages = (key: string, pages: string[]): Hub => ({ ...base(key), pages });

/** the sidebar for one activity: only the tools that business uses */
export function hubsFor(storeType: string): Hub[] {
  const list = hubsForActivity(storeType);
  if (list.some((h) => h.key === "accounting")) return list;
  const i = list.findIndex((h) => h.key === "finance");
  const out = list.slice();
  out.splice(i >= 0 ? i + 1 : out.length - 1, 0, ACCOUNTING_HUB);
  return out;
}

function hubsForActivity(storeType: string): Hub[] {
  switch (activityKey(storeType)) {
    case "legal":
      return [base("dashboard"), LEGAL_HUB, withPages("sales", ["invoices", "sales_docs"]), PRODUCT_QUOTES_HUB, withPages("customers", ["customers", "statement"]), withPages("finance", ["expenses", "cashbox", "debts", "credit_invoices", "installments", "aging"]), ACCOUNTING_HUB, base("hr"), withPages("reports", ["reports", "audit"]), base("system")];
    case "accounting":
      return [base("dashboard"), ACCOUNTING_HUB, withPages("sales", ["invoices", "sales_docs"]), PRODUCT_QUOTES_HUB, withPages("customers", ["customers", "statement"]), withPages("finance", ["expenses", "cashbox", "debts", "credit_invoices", "installments", "aging"]), base("hr"), withPages("reports", ["reports", "insights", "audit"]), base("system")];
    case "construction":
      return [base("dashboard"), INVOICES_HUB, PROJECTS_HUB, QUOTES_HUB, base("purchases"), withPages("customers", ["customers", "statement"]), withPages("finance", ["expenses", "cashbox", "debts", "installments", "aging", "unified_payments"]), base("hr"), withPages("reports", ["reports", "audit"]), base("system")];
    case "engineering":
      // Engineering offices get the same project-style quote tool as construction
      // (scope of work / execution duration / payment terms / validity, BOQ-style
      // columns) rather than the generic product-search quote, since their quotes
      // are for design/consulting work on a project, not off-the-shelf items.
      return [base("dashboard"), PROJECTS_HUB, QUOTES_HUB, withPages("sales", ["invoices", "sales_docs"]), withPages("customers", ["customers", "statement"]), withPages("finance", ["expenses", "cashbox", "debts", "credit_invoices", "installments", "aging"]), base("hr"), withPages("reports", ["reports", "audit"]), base("system")];
    case "medical":
      return [base("dashboard"), CLINIC_HUB, withPages("sales", ["invoices", "sales_docs"]), PRODUCT_QUOTES_HUB, withPages("finance", ["expenses", "cashbox", "debts", "credit_invoices", "installments", "aging"]), base("hr"), withPages("reports", ["reports", "audit"]), base("system")];
    case "factory": {
      const all = HUBS.slice();
      const i = all.findIndex((h) => h.key === "stock");
      all.splice(i + 1, 0, FACTORY_HUB);
      const j = all.findIndex((h) => h.key === "finance");
      all.splice(j + 1, 0, ACCOUNTING_HUB);
      const k = all.findIndex((h) => h.key === "sales");
      all.splice(k + 1, 0, PRODUCT_QUOTES_HUB);
      return all;
    }
    default: {
      const all = HUBS.slice();
      const i = all.findIndex((h) => h.key === "sales");
      all.splice(i + 1, 0, PRODUCT_QUOTES_HUB);
      return all;
    }
  }
}

export const hubOfIn = (hubs: Hub[], page: string): Hub | undefined => hubs.find((h) => h.pages.includes(page));

/**
 * Every sidebar hub from every business activity, merged into one list, with each
 * hub's pages unioned (so a hub that looks different per activity — e.g. "sales"
 * — exposes every page any activity gives it). Used for the super-admin account so
 * they can open every tool in the program (law office, engineering/contracting,
 * clinic, factory, accounting, retail...) regardless of their own store's activity,
 * instead of being limited to just the hubs for their configured storeType.
 */
export function allHubsCombined(): Hub[] {
  const map = new Map<string, Hub>();
  for (const a of ACTIVITIES) {
    for (const h of hubsFor(a.storeType)) {
      const existing = map.get(h.key);
      if (!existing) {
        map.set(h.key, { ...h, pages: [...h.pages] });
      } else {
        for (const p of h.pages) if (!existing.pages.includes(p)) existing.pages.push(p);
      }
    }
  }
  const order = ["dashboard", "sales", "product_quotes", "quotes", "customers", "stock", "purchases", "legal", "accounting", "projects", "clinic", "factory", "finance", "hr", "reports", "system"];
  const ordered = order.filter((k) => map.has(k)).map((k) => map.get(k)!);
  const rest = [...map.keys()].filter((k) => !order.includes(k)).map((k) => map.get(k)!);
  return [...ordered, ...rest];
}
