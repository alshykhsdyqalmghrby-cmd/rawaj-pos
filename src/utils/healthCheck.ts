// "الفحص والإصلاح": scans every section's records for broken or inconsistent data and,
// where a safe automatic fix exists, returns the corrected collections.
import type { Product, Sale, SaleReturn, StoreCustomer, Debt, CashTransaction, Employee, Shift, Settings } from "../types";
import type { EInvoice } from "../zatca/egs";
import { r2 } from "./controls";

export interface HealthData {
  products: Product[];
  sales: Sale[];
  returns: SaleReturn[];
  customers: StoreCustomer[];
  debts: Debt[];
  transactions: CashTransaction[];
  employees: Employee[];
  shifts: Shift[];
  einvoices: EInvoice[];
  settings: Settings;
}

export type Section = "sales" | "customers" | "stock" | "finance" | "hr" | "zatca" | "system";
export interface Issue {
  id: string;
  section: Section;
  level: "danger" | "warning" | "info";
  title: string;
  detail: string;
  count: number;
  examples: string[];
  fixLabel?: string;
  fix?: (d: HealthData) => Partial<HealthData>;
  action?: "retry_zatca" | "backup" | "open_page";
  page?: string; // where to look when there is no automatic fix
}

export const SECTION_AR: Record<Section, string> = {
  sales: "المبيعات", customers: "العملاء", stock: "المخزون", finance: "المالية", hr: "الموظفون", zatca: "الفوترة الإلكترونية", system: "النظام"
};

const bad = (n: unknown) => typeof n !== "number" || !isFinite(n);
const phoneOf = (s: Sale) => {
  if (s.customerPhone) return s.customerPhone.replace(/\D/g, "");
  const m = /\(([\d+\s]{6,})\)\s*$/.exec(s.customer || "");
  return m ? m[1].replace(/\D/g, "") : "";
};
const same = (a: string, b: string) => !!a && !!b && a.slice(-8) === b.slice(-8) && Math.min(a.length, b.length) >= 8;
const ex = <T,>(list: T[], f: (x: T) => string) => list.slice(0, 5).map(f);

export function debtStatus(d: Pick<Debt, "amount" | "paid">): Debt["status"] {
  if ((d.paid || 0) >= (d.amount || 0) - 0.005) return "paid";
  return (d.paid || 0) > 0 ? "partial" : "pending";
}

/** customers' order counts and totals rebuilt from the sales and returns that carry their phone */
export function recomputeCustomers(customers: StoreCustomer[], sales: Sale[], returns: SaleReturn[]): StoreCustomer[] {
  const byNum = new Map(sales.map((s) => [s.num, s]));
  return customers.map((c) => {
    const ph = (c.phone || "").replace(/\D/g, "");
    if (!ph) return c;
    const mine = sales.filter((s) => same(phoneOf(s), ph));
    if (!mine.length) return c;
    const refunded = returns.filter((r) => { const s = byNum.get(r.saleNum); return !!s && same(phoneOf(s), ph); }).reduce((a, r) => a + (r.refund || 0), 0);
    const dates = mine.map((s) => s.date).sort();
    return {
      ...c,
      totalOrders: mine.length,
      totalSpent: r2(mine.reduce((a, s) => a + (s.total || 0), 0) - refunded),
      lastPurchaseDate: dates[dates.length - 1] || c.lastPurchaseDate,
      firstVisitDate: c.firstVisitDate || dates[0] || ""
    };
  });
}

export function runHealthCheck(d: HealthData, opts: { lastBackupAt?: string | null } = {}): Issue[] {
  const out: Issue[] = [];
  const add = (i: Issue) => { if (i.count > 0) out.push(i); };
  const live = d.products.filter((p) => !p.is_deleted);
  const today = new Date().toISOString().slice(0, 10);

  // ---------------- stock
  const badPrice = live.filter((p) => bad(p.price) || p.price < 0 || bad(p.cost) || p.cost < 0);
  add({ id: "stock_bad_price", section: "stock", level: "danger", title: "أسعار أو تكلفة غير صالحة", detail: "منتجات سعرها أو تكلفتها فارغة أو سالبة، وده بيبوّظ الفواتير والأرباح.", count: badPrice.length, examples: ex(badPrice, (p) => p.name), fixLabel: "تصفير القيم غير الصالحة",
    fix: (x) => ({ products: x.products.map((p) => (badPrice.some((b) => b.id === p.id) ? { ...p, price: bad(p.price) || p.price < 0 ? 0 : p.price, cost: bad(p.cost) || p.cost < 0 ? 0 : p.cost } : p)) }) });

  const badQty = live.filter((p) => bad(p.qty));
  add({ id: "stock_bad_qty", section: "stock", level: "danger", title: "كميات غير صالحة", detail: "منتجات كميتها مش رقم.", count: badQty.length, examples: ex(badQty, (p) => p.name), fixLabel: "تحويلها إلى صفر",
    fix: (x) => ({ products: x.products.map((p) => (bad(p.qty) ? { ...p, qty: 0 } : p)) }) });

  const negQty = live.filter((p) => !bad(p.qty) && p.qty < 0);
  add({ id: "stock_negative", section: "stock", level: d.settings.allowNegStock ? "info" : "warning", title: "مخزون بالسالب", detail: "منتجات اتباعت أكتر من الموجود. الأفضل تعمل جرد أو تسوية، أو تصفّرها.", count: negQty.length, examples: ex(negQty, (p) => `${p.name} (${p.qty})`), fixLabel: "تصفير الكميات السالبة",
    fix: (x) => ({ products: x.products.map((p) => (!p.is_deleted && p.qty < 0 ? { ...p, qty: 0 } : p)) }) });

  const codes = new Map<string, Product[]>();
  live.forEach((p) => { const b = String(p.barcode || "").trim(); if (b) codes.set(b, [...(codes.get(b) || []), p]); });
  const dupCodes = [...codes.entries()].filter(([, l]) => l.length > 1);
  add({ id: "stock_dup_barcode", section: "stock", level: "warning", title: "باركود مكرر", detail: "أكتر من منتج بنفس الباركود، والكاشير هيختار أولهم بس. عدّل الباركود من صفحة المنتجات.", count: dupCodes.length, examples: dupCodes.slice(0, 5).map(([b, l]) => `${b}: ${l.map((p) => p.name).join(" / ")}`), page: "inventory" });

  const noName = live.filter((p) => !String(p.name || "").trim());
  add({ id: "stock_no_name", section: "stock", level: "warning", title: "منتجات بدون اسم", detail: "منتجات اسمها فاضي.", count: noName.length, examples: ex(noName, (p) => `#${p.id}`), fixLabel: "تسميتها مؤقتًا",
    fix: (x) => ({ products: x.products.map((p) => (!String(p.name || "").trim() ? { ...p, name: `صنف ${p.id}` } : p)) }) });

  const loss = live.filter((p) => !bad(p.price) && !bad(p.cost) && p.cost > 0 && p.price > 0 && p.cost > p.price);
  add({ id: "stock_loss", section: "stock", level: "warning", title: "بيع بخسارة", detail: "منتجات تكلفتها أعلى من سعر بيعها.", count: loss.length, examples: ex(loss, (p) => `${p.name}: تكلفة ${p.cost} > سعر ${p.price}`), page: "inventory" });

  const expired = live.filter((p) => p.expiryDate && p.expiryDate < today && (p.qty || 0) > 0);
  add({ id: "stock_expired", section: "stock", level: "warning", title: "منتجات منتهية الصلاحية في المخزون", detail: "اسحبها من الرفوف أو اعمل لها تسوية إتلاف.", count: expired.length, examples: ex(expired, (p) => `${p.name} (${p.expiryDate})`), page: "stock_adjust" });

  // ---------------- sales
  const nums = new Map<string, number>();
  d.sales.forEach((s) => nums.set(s.num, (nums.get(s.num) || 0) + 1));
  const dupNums = [...nums.entries()].filter(([, n]) => n > 1);
  add({ id: "sales_dup_num", section: "sales", level: "danger", title: "أرقام فواتير مكررة", detail: "رقم الفاتورة لازم يكون فريد (شرط من هيئة الزكاة). الفواتير الجديدة بقت تترقّم بشكل متصل، لكن في فواتير قديمة اتكرر رقمها.", count: dupNums.length, examples: dupNums.slice(0, 5).map(([n, c]) => `${n} × ${c}`), fixLabel: "إضافة لاحقة للأرقام المكررة القديمة",
    fix: (x) => { const seen = new Map<string, number>(); return { sales: x.sales.map((s) => { const k = (seen.get(s.num) || 0) + 1; seen.set(s.num, k); return k > 1 && !s.zatca ? { ...s, num: `${s.num}-${k}` } : s; }) }; } });

  const badTotals = d.sales.filter((s) => bad(s.total) || bad(s.tax) || bad(s.sub));
  add({ id: "sales_bad_total", section: "sales", level: "danger", title: "فواتير إجماليها غير صالح", detail: "فواتير فيها إجمالي أو ضريبة مش رقم، وبتبوّظ التقارير.", count: badTotals.length, examples: ex(badTotals, (s) => s.num), fixLabel: "إعادة حسابها من الأصناف",
    fix: (x) => ({ sales: x.sales.map((s) => {
      if (!(bad(s.total) || bad(s.tax) || bad(s.sub))) return s;
      const raw = s.items.reduce((a, i) => a + (Number(i.price) || 0) * (Number(i.qty) || 0), 0);
      const disc = bad(s.disc) ? 0 : s.disc, extra = bad(s.extra) ? 0 : s.extra;
      const rate = x.settings.taxRate || 0;
      const total = x.settings.priceIncludesTax ? raw - disc + extra : (raw - disc) * (1 + rate / 100) + extra;
      const sub = x.settings.priceIncludesTax ? (raw - disc) / (1 + rate / 100) : raw - disc;
      return { ...s, disc, extra, sub: r2(sub), tax: r2(total - extra - sub), total: r2(total) };
    }) }) });

  const orphanRet = d.returns.filter((r) => !nums.has(r.saleNum));
  add({ id: "sales_orphan_return", section: "sales", level: "info", title: "مرتجعات لفواتير غير موجودة", detail: "مرتجعات مربوطة برقم فاتورة مش موجود في السجل، غالبًا من نسخة احتياطية قديمة.", count: orphanRet.length, examples: ex(orphanRet, (r) => `${r.saleNum} — ${r.refund}`) });

  const over = d.returns.reduce((m, r) => m.set(r.saleNum, (m.get(r.saleNum) || 0) + (r.refund || 0)), new Map<string, number>());
  const overRet = [...over.entries()].filter(([n, v]) => { const s = d.sales.find((x) => x.num === n); return s && v > s.total + 0.01; });
  add({ id: "sales_over_return", section: "sales", level: "danger", title: "مرتجع أكبر من الفاتورة", detail: "إجمالي المرتجعات على فاتورة أكبر من قيمتها.", count: overRet.length, examples: overRet.slice(0, 5).map(([n, v]) => `${n}: ${r2(v)}`), page: "sales_docs" });

  const open = d.shifts.filter((s) => s.status === "open");
  add({ id: "sales_multi_shift", section: "sales", level: "warning", title: "أكتر من وردية مفتوحة", detail: "المفروض وردية واحدة مفتوحة في نفس الوقت. اقفل القديمة من صفحة الوردية.", count: open.length > 1 ? open.length : 0, examples: ex(open, (s) => `${s.cashierName} — ${s.openTime?.slice(0, 16).replace("T", " ")}`), page: "active_shift" });
  const stale = open.filter((s) => Date.now() - new Date(s.openTime).getTime() > 36 * 3600 * 1000);
  add({ id: "sales_stale_shift", section: "sales", level: "info", title: "وردية مفتوحة من أكتر من يوم ونص", detail: "اقفلها واعمل عدّ للدرج علشان تقارير الوردية تبقى صحيحة.", count: stale.length, examples: ex(stale, (s) => s.openTime?.slice(0, 10)), page: "active_shift" });

  // ---------------- customers
  const fixed = recomputeCustomers(d.customers, d.sales, d.returns);
  const drift = d.customers.filter((c, i) => fixed[i] !== c && (fixed[i].totalOrders !== c.totalOrders || Math.abs((fixed[i].totalSpent || 0) - (c.totalSpent || 0)) > 0.01));
  add({ id: "cust_stats", section: "customers", level: "info", title: "إحصائيات عملاء غير مطابقة", detail: "عدد الطلبات وإجمالي المشتريات مش مطابقين للفواتير الفعلية.", count: drift.length, examples: ex(drift, (c) => c.name), fixLabel: "إعادة الحساب من الفواتير",
    fix: (x) => ({ customers: recomputeCustomers(x.customers, x.sales, x.returns) }) });

  const phones = new Map<string, StoreCustomer[]>();
  d.customers.forEach((c) => { const p = (c.phone || "").replace(/\D/g, "").slice(-8); if (p.length >= 8) phones.set(p, [...(phones.get(p) || []), c]); });
  const dupPh = [...phones.values()].filter((l) => l.length > 1);
  add({ id: "cust_dup_phone", section: "customers", level: "warning", title: "عملاء مكررين بنفس الجوال", detail: "دمجهم بيجمع النقاط والإحصائيات في سجل واحد.", count: dupPh.length, examples: dupPh.slice(0, 5).map((l) => l.map((c) => c.name).join(" / ")), fixLabel: "دمج المكرر",
    fix: (x) => {
      const keep: StoreCustomer[] = []; const idx = new Map<string, number>();
      x.customers.forEach((c) => {
        const p = (c.phone || "").replace(/\D/g, "").slice(-8);
        if (p.length < 8 || !idx.has(p)) { if (p.length >= 8) idx.set(p, keep.length); keep.push({ ...c }); return; }
        const k = keep[idx.get(p)!];
        keep[idx.get(p)!] = { ...k, points: (k.points || 0) + (c.points || 0), vatNumber: k.vatNumber || c.vatNumber, email: k.email || c.email, notes: [k.notes, c.notes].filter(Boolean).join(" | ") || undefined };
      });
      return { customers: recomputeCustomers(keep, x.sales, x.returns) };
    } });

  const negPts = d.customers.filter((c) => bad(c.points ?? 0) || (c.points || 0) < 0);
  add({ id: "cust_neg_points", section: "customers", level: "warning", title: "نقاط ولاء سالبة", detail: "", count: negPts.length, examples: ex(negPts, (c) => c.name), fixLabel: "تصفيرها",
    fix: (x) => ({ customers: x.customers.map((c) => (bad(c.points ?? 0) || (c.points || 0) < 0 ? { ...c, points: 0 } : c)) }) });

  // ---------------- finance
  const badDebt = d.debts.filter((x) => bad(x.amount) || bad(x.paid) || x.paid > x.amount + 0.005 || x.status !== debtStatus(x));
  add({ id: "fin_debt_status", section: "finance", level: "warning", title: "ديون حالتها أو أرقامها غير صحيحة", detail: "مدفوع أكبر من المبلغ، أو الحالة (مسدد/جزئي/معلق) مش مطابقة للمدفوع.", count: badDebt.length, examples: ex(badDebt, (x) => `${x.debtorName}: ${x.paid}/${x.amount}`), fixLabel: "تصحيح الحالة والمبالغ",
    fix: (y) => ({ debts: y.debts.map((x) => { const amount = bad(x.amount) ? 0 : x.amount; const paid = Math.min(amount, bad(x.paid) ? 0 : x.paid); const n = { ...x, amount, paid }; return { ...n, status: debtStatus(n) }; }) }) });

  const badTx = d.transactions.filter((t) => bad(t.amount) || t.amount < 0);
  add({ id: "fin_bad_tx", section: "finance", level: "danger", title: "حركات خزينة غير صالحة", detail: "حركات مبلغها مش رقم أو بالسالب.", count: badTx.length, examples: ex(badTx, (t) => t.desc), fixLabel: "تحويل المبلغ لقيمة موجبة أو صفر",
    fix: (x) => ({ transactions: x.transactions.map((t) => (bad(t.amount) ? { ...t, amount: 0 } : t.amount < 0 ? { ...t, amount: Math.abs(t.amount) } : t)) }) });

  const overLimit = d.customers.filter((c) => (c.creditLimit || 0) > 0).map((c) => {
    const p8 = (c.phone || "").replace(/\D/g, "").slice(-8);
    const owed = d.debts.filter((x) => x.type === "customer" && p8.length >= 8 && (x.phone || "").replace(/\D/g, "").endsWith(p8)).reduce((a, x) => a + Math.max(0, x.amount - x.paid), 0);
    return { c, owed };
  }).filter((o) => o.owed > (o.c.creditLimit || 0) + 0.01);
  add({ id: "fin_over_limit", section: "finance", level: "warning", title: "عملاء تجاوزوا حد الائتمان", detail: "", count: overLimit.length, examples: overLimit.slice(0, 5).map((o) => `${o.c.name}: ${r2(o.owed)} / ${o.c.creditLimit}`), page: "debts" });

  // ---------------- hr
  const active = d.employees.filter((e) => e.active !== false);
  const pins = new Map<string, Employee[]>();
  active.forEach((e) => { if (e.pin) pins.set(e.pin, [...(pins.get(e.pin) || []), e]); });
  const dupPin = [...pins.values()].filter((l) => l.length > 1);
  add({ id: "hr_dup_pin", section: "hr", level: "danger", title: "رمز دخول مكرر بين موظفين", detail: "موظفين ليهم نفس الرمز، فالبرنامج مش هيعرف مين اللي داخل والصلاحيات هتتلخبط. غيّر الرمز من صفحة الموظفين.", count: dupPin.length, examples: dupPin.slice(0, 5).map((l) => l.map((e) => e.name).join(" / ")), page: "employees" });
  const noPin = active.filter((e) => !e.pin || String(e.pin).length < 4);
  add({ id: "hr_weak_pin", section: "hr", level: "warning", title: "موظفين رمزهم فاضي أو قصير", detail: "الرمز لازم يكون 4 أرقام على الأقل.", count: noPin.length, examples: ex(noPin, (e) => e.name), page: "employees" });
  const noSalary = active.filter((e) => !(e.monthlySalary || e.dailySalary));
  add({ id: "hr_no_salary", section: "hr", level: "info", title: "موظفين بدون راتب محدد", detail: "مش هيظهروا صح في مسير الرواتب.", count: noSalary.length, examples: ex(noSalary, (e) => e.name), page: "employees" });

  // ---------------- zatca
  if (d.settings.zatca?.enabled) {
    const rej = d.einvoices.filter((e) => e.status === "rejected");
    add({ id: "zatca_rejected", section: "zatca", level: "danger", title: "فواتير إلكترونية مرفوضة من الهيئة", detail: "افتح صفحة الفوترة الإلكترونية وشوف سبب الرفض. بعد ما تصلّح السبب، أصدر إشعار دائن وفاتورة جديدة.", count: rej.length, examples: ex(rej, (e) => e.id), page: "zatca" });
    const stuck = d.einvoices.filter((e) => e.status === "pending" && Date.now() - new Date(e.issuedAt).getTime() > 12 * 3600 * 1000);
    add({ id: "zatca_stuck", section: "zatca", level: "warning", title: "فواتير لم تُرسل للهيئة منذ أكثر من 12 ساعة", detail: "الفاتورة المبسطة لازم تتبلّغ للهيئة خلال 24 ساعة. اتأكد إن الإنترنت شغال واضغط إعادة الإرسال.", count: stuck.length, examples: ex(stuck, (e) => e.id), fixLabel: "إعادة الإرسال الآن", action: "retry_zatca" });
  }

  // ---------------- system
  const days = opts.lastBackupAt ? (Date.now() - new Date(opts.lastBackupAt).getTime()) / 86400000 : Infinity;
  add({ id: "sys_backup", section: "system", level: days === Infinity ? "warning" : "info", title: days === Infinity ? "لم تُحفظ نسخة احتياطية على هذا الجهاز" : `آخر نسخة احتياطية منذ ${Math.floor(days)} يوم`, detail: "المزامنة السحابية بتحفظ بياناتك، لكن الأحسن تحتفظ كمان بنسخة على جهازك كل أسبوع.", count: days > 7 ? 1 : 0, examples: [], fixLabel: "نسخة احتياطية الآن", action: "backup" });

  const order = { danger: 0, warning: 1, info: 2 };
  return out.sort((a, b) => order[a.level] - order[b.level]);
}
