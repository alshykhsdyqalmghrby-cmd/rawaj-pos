// Data for the industry modules (law office, factory, accounting). Stored together under one key.
export type CaseStatus = "open" | "pending" | "won" | "lost" | "closed";
export interface CasePayment { id: number; date: string; amount: number; note?: string }
export interface CaseCost { id: number; date: string; desc: string; amount: number }
export interface CaseNote { id: number; date: string; text: string }
export interface LegalCase { id: number; no: string; title: string; client: string; clientPhone?: string; opponent?: string; court?: string; type: string; stage?: string; priority?: "normal" | "high"; lawyerId?: number; lawyerName?: string; status: CaseStatus; fee: number; paid: number; opened: string; notes?: string; payments?: CasePayment[]; costs?: CaseCost[]; timeline?: CaseNote[] }
export interface LegalSession { id: number; caseId: number; date: string; time?: string; place?: string; note?: string; done: boolean; outcome?: string }
export interface RecipeItem { productId: number; name: string; qty: number }
export interface Recipe { id: number; name: string; outputProductId: number; outputName: string; outputQty: number; items: RecipeItem[]; extraCost: number }
export interface ProdOrder { id: number; recipeId: number; recipeName: string; batches: number; date: string; status: "planned" | "done"; cost: number; note?: string }
export type AccountType = "asset" | "liability" | "equity" | "revenue" | "expense";
export interface Account { id: number; code: string; name: string; type: AccountType }
export interface JournalLine { accountId: number; debit: number; credit: number }
export interface JournalEntry { id: number; date: string; memo: string; lines: JournalLine[]; auto?: boolean; source?: string }
export type ProjectStatus = "planned" | "active" | "completed" | "cancelled";
export interface ProjectPayment { id: number; date: string; amount: number; note?: string; invoice?: { id: string; qr?: string; profile?: "simplified" | "standard" } } // invoice: the tax invoice issued for this payment
export interface ProjectCost { id: number; date: string; desc: string; amount: number }
export interface ProjectNote { id: number; date: string; text: string }
export interface Milestone { id: number; projectId: number; date: string; time?: string; title: string; done: boolean; note?: string }
export interface Project { id: number; no: string; title: string; client: string; clientPhone?: string; location?: string; type: string; stage?: string; priority?: "normal" | "high"; managerId?: number; managerName?: string; status: ProjectStatus; budget: number; paid: number; opened: string; notes?: string; payments?: ProjectPayment[]; costs?: ProjectCost[]; timeline?: ProjectNote[] }

export interface Patient { id: number; name: string; phone?: string; age?: string; notes?: string; createdAt: string }
export interface Appointment { id: number; patientId: number; date: string; time?: string; reason?: string; doctorId?: number; doctorName?: string; done: boolean; diagnosis?: string; fee?: number; paid?: boolean }

export type QuoteStatus = "draft" | "sent" | "accepted" | "rejected";
export interface QuoteItem { id: number; cells: Record<string, string>; qty: number; price: number }
export interface Quote {
  id: number; no: string; client: string; clientPhone?: string; clientEmail?: string; project?: string; location?: string; date: string; items: QuoteItem[]; discount?: number; notes?: string; status: QuoteStatus;
  // Fields for the richer "professional" quote layout (نبذة عنا / نطاق العمل / مدة التنفيذ / شروط الدفع / صلاحية العرض),
  // modeled after the printed quote template used by engineering & contracting offices. Optional so older
  // saved quotes (which predate these fields) still load and print fine with the fallback defaults.
  aboutUs?: string; scopeOfWork?: string; duration?: string; paymentTerms?: string; validityDays?: number;
  // Set once the office has converted this accepted quote into a real project
  // (and its billing/payments, tracked on the project itself). Keeps the quote
  // list from offering the conversion action twice on the same quote.
  convertedProjectId?: number;
  // Set once a tax invoice was issued from this accepted quote (its number), so it isn't invoiced twice by mistake.
  convertedInvoiceNo?: string;
}

export interface BizData { cases: LegalCase[]; sessions: LegalSession[]; recipes: Recipe[]; prodOrders: ProdOrder[]; accounts: Account[]; journal: JournalEntry[]; projects: Project[]; milestones: Milestone[]; patients: Patient[]; appointments: Appointment[]; quotes: Quote[] }

export const EMPTY_BIZ: BizData = { cases: [], sessions: [], recipes: [], prodOrders: [], accounts: [], journal: [], projects: [], milestones: [], patients: [], appointments: [], quotes: [] };

export const DEFAULT_ACCOUNTS: Omit<Account, "id">[] = [
  { code: "1101", name: "الصندوق", type: "asset" },
  { code: "1102", name: "البنك", type: "asset" },
  { code: "1201", name: "العملاء (ذمم مدينة)", type: "asset" },
  { code: "1202", name: "سلف الموظفين", type: "asset" },
  { code: "1301", name: "المخزون", type: "asset" },
  { code: "2101", name: "الموردون (ذمم دائنة)", type: "liability" },
  { code: "2201", name: "ضريبة القيمة المضافة", type: "liability" },
  { code: "2301", name: "رواتب مستحقة", type: "liability" },
  { code: "3101", name: "رأس المال", type: "equity" },
  { code: "3201", name: "الأرباح المحتجزة", type: "equity" },
  { code: "4101", name: "إيرادات المبيعات", type: "revenue" },
  { code: "4201", name: "إيرادات خدمات", type: "revenue" },
  { code: "4301", name: "إيرادات أخرى", type: "revenue" },
  { code: "5101", name: "تكلفة البضاعة المباعة", type: "expense" },
  { code: "5201", name: "رواتب وأجور", type: "expense" },
  { code: "5202", name: "إيجار", type: "expense" },
  { code: "5203", name: "مصروفات عمومية", type: "expense" },
  { code: "5301", name: "خسائر وتسويات المخزون", type: "expense" }
];
