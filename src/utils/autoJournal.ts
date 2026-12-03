// Builds double-entry journal entries automatically from the store's day-to-day operations,
// the way Daftra posts sales, purchases, payments and payroll without the owner writing entries.
// Nothing here is stored: entries are recomputed from the source records, so editing or
// deleting a record can never leave a stale or duplicated entry behind.
import type { Sale, PurchaseOrder, CashTransaction, Product, Debt, SaleReturn } from "../types";
import type { Account, JournalEntry, JournalLine } from "./bizTypes";
import type { ErpData } from "./erpTypes";

export const AUTO = {
  cash: "1101",
  bank: "1102",
  ar: "1201",
  advances: "1202",
  inventory: "1301",
  ap: "2101",
  vat: "2201",
  salariesPayable: "2301",
  sales: "4101",
  otherIncome: "4301",
  cogs: "5101",
  salaries: "5201",
  general: "5203",
  stockLoss: "5301"
};

interface Src {
  accounts: Account[];
  sales: Sale[];
  returns: SaleReturn[];
  purchases: PurchaseOrder[];
  transactions: CashTransaction[];
  products: Product[];
  debts: Debt[];
  erp: ErpData;
}

const r2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;
const day = (d: string) => (d || "").slice(0, 10);

export function buildAutoJournal(src: Src): JournalEntry[] {
  const idOf = new Map(src.accounts.map((a) => [a.code, a.id]));
  const costOf = new Map(src.products.map((p) => [p.id, Number(p.cost) || 0]));
  const out: JournalEntry[] = [];
  let seq = 0;
  const push = (date: string, memo: string, source: string, pairs: [string, number, number][]) => {
    const lines: JournalLine[] = [];
    for (const [code, d, c] of pairs) {
      const accountId = idOf.get(code);
      const debit = r2(d), credit = r2(c);
      if (!accountId || (debit <= 0 && credit <= 0)) continue;
      lines.push({ accountId, debit, credit });
    }
    const dt = lines.reduce((a, l) => a + l.debit, 0), ct = lines.reduce((a, l) => a + l.credit, 0);
    if (lines.length < 2 || Math.abs(dt - ct) > 0.02) return;
    out.push({ id: -(++seq), date: day(date), memo, lines, auto: true, source });
  };

  // 1) Sales: revenue + VAT against customers; the cash receipt (below) clears the customer.
  for (const s of src.sales) {
    const total = Number(s.total) || 0;
    if (total <= 0) continue;
    const tax = Math.max(0, Number(s.tax) || 0);
    push(s.date, `مبيعات فاتورة ${s.num} — ${s.customer || ""}`.trim(), "sale", [
      [AUTO.ar, total, 0],
      [AUTO.sales, 0, total - tax],
      [AUTO.vat, 0, tax]
    ]);
    const cogs = (s.items || []).reduce((a, it) => a + (costOf.get(it.id) || 0) * (Number(it.qty) || 0), 0);
    if (cogs > 0) push(s.date, `تكلفة مبيعات فاتورة ${s.num}`, "cogs", [[AUTO.cogs, cogs, 0], [AUTO.inventory, 0, cogs]]);
  }

  // 2) Sales returns recorded against an invoice
  for (const r of src.returns) {
    const refund = Number(r.refund) || 0;
    if (refund <= 0) continue;
    const sale = src.sales.find((s) => s.num === r.saleNum);
    const ratio = sale && sale.total > 0 ? (Number(sale.tax) || 0) / sale.total : 0;
    const tax = refund * ratio;
    push(r.date, `مرتجع مبيعات فاتورة ${r.saleNum}`, "sale_return", [
      [AUTO.sales, refund - tax, 0],
      [AUTO.vat, tax, 0],
      [AUTO.ar, 0, refund]
    ]);
    const cost = (r.items || []).reduce((a, it) => a + (costOf.get(it.id) || 0) * (Number(it.qty) || 0), 0);
    if (cost > 0) push(r.date, `إرجاع تكلفة مرتجع ${r.saleNum}`, "cogs", [[AUTO.inventory, cost, 0], [AUTO.cogs, 0, cost]]);
  }

  // 3) Credit (deferred) invoices
  for (const inv of src.erp.creditInvoices) {
    if (inv.cancelled || inv.total <= 0) continue;
    push(inv.date, `فاتورة آجلة ${inv.num} — ${inv.customer}`, "credit_invoice", [
      [AUTO.ar, inv.total, 0],
      [AUTO.sales, 0, inv.total - inv.tax],
      [AUTO.vat, 0, inv.tax]
    ]);
    const cogs = inv.items.reduce((a, it) => a + (it.cost || 0) * it.qty, 0);
    if (cogs > 0) push(inv.date, `تكلفة فاتورة آجلة ${inv.num}`, "cogs", [[AUTO.cogs, cogs, 0], [AUTO.inventory, 0, cogs]]);
  }

  // 4) Customer debts entered by hand (not created by a credit invoice) = goods/services sold on credit
  const invoiceDebtIds = new Set(src.erp.creditInvoices.map((i) => i.debtId));
  for (const d of src.debts) {
    if (d.type !== "customer" || invoiceDebtIds.has(d.id) || !(d.amount > 0)) continue;
    push(d.date, `ذمة عميل: ${d.debtorName}${d.desc ? " — " + d.desc : ""}`, "customer_debt", [[AUTO.ar, d.amount, 0], [AUTO.sales, 0, d.amount]]);
  }

  // Supplier debts typed in by hand (purchases create their own, which carry the invoice number)
  for (const d of src.debts) {
    if (d.type !== "supplier" || !(d.amount > 0)) continue;
    if (src.purchases.some((p) => p.suppName === d.debtorName && (d.desc || "").includes(p.num))) continue;
    push(d.date, `ذمة مورد: ${d.debtorName}${d.desc ? " — " + d.desc : ""}`, "supplier_debt", [[AUTO.inventory, d.amount, 0], [AUTO.ap, 0, d.amount]]);
  }

  // 5) Purchases and purchase returns
  for (const p of src.purchases) {
    if (!(p.total > 0)) continue;
    push(p.date, `فاتورة شراء ${p.num} — ${p.suppName}`, "purchase", [[AUTO.inventory, p.total, 0], [AUTO.ap, 0, p.total]]);
  }
  for (const r of src.erp.purchaseReturns) {
    if (!(r.total > 0)) continue;
    push(r.date, `مرتجع مشتريات ${r.num} — ${r.suppName}`, "purchase_return", [[AUTO.ap, r.total, 0], [AUTO.inventory, 0, r.total]]);
  }

  // 6) Stock adjustments
  for (const a of src.erp.stockAdjustments) {
    const v = Math.abs(a.qty) * (a.cost || 0);
    if (v <= 0) continue;
    if (a.qty < 0) push(a.date, `تسوية مخزون (${a.name})`, "stock_adj", [[AUTO.stockLoss, v, 0], [AUTO.inventory, 0, v]]);
    else push(a.date, `زيادة مخزون (${a.name})`, "stock_adj", [[AUTO.inventory, v, 0], [AUTO.otherIncome, 0, v]]);
  }

  // 7) Payroll accrual: gross salary expense, advances recovered, net payable
  for (const run of src.erp.payrollRuns) {
    if (run.status === "draft") continue;
    const gross = run.rows.reduce((a, r) => a + r.base + r.housing + r.transport + r.overtime + r.bonus - r.absence - r.otherDed, 0);
    const adv = run.rows.reduce((a, r) => a + r.advances, 0);
    const net = run.rows.reduce((a, r) => a + r.net, 0);
    push(run.approvedAt || run.paidAt || `${run.month}-28`, `مسير رواتب ${run.month}`, "payroll", [[AUTO.salaries, gross, 0], [AUTO.advances, 0, adv], [AUTO.salariesPayable, 0, net]]);
  }

  // 8) Cash and bank movements
  for (const t of src.transactions) {
    const amt = Number(t.amount) || 0;
    if (amt <= 0) continue;
    const desc = t.desc || "";
    const money = t.isBank || t.paymentMethod === "card" || t.paymentMethod === "transfer" ? AUTO.bank : AUTO.cash;
    if (desc.startsWith("[رصيد افتتاحي للدرج]")) continue; // drawer float moves inside the cashbox, not income
    switch (t.type) {
      case "in":
        if (desc.startsWith("مبيعات الفاتورة")) push(t.date, desc, "receipt", [[money, amt, 0], [AUTO.ar, 0, amt]]);
        else if (desc.startsWith("[مرتجع مشتريات]")) push(t.date, desc, "receipt", [[money, amt, 0], [AUTO.ap, 0, amt]]);
        else push(t.date, desc, "receipt", [[money, amt, 0], [AUTO.otherIncome, 0, amt]]);
        break;
      case "out":
        if (desc.startsWith("[مرتجع مبيعات]")) {
          // a return booked against an invoice already reversed revenue; a quick till return did not
          if (/فاتورة رقم/.test(desc)) push(t.date, desc, "payment", [[AUTO.ar, amt, 0], [money, 0, amt]]);
          else push(t.date, desc, "payment", [[AUTO.sales, amt, 0], [money, 0, amt]]);
        } else if (desc.startsWith("[سلفة رواتب]")) push(t.date, desc, "payment", [[AUTO.advances, amt, 0], [money, 0, amt]]);
        else push(t.date, desc, "payment", [[AUTO.general, amt, 0], [money, 0, amt]]);
        break;
      case "salary":
        if (desc.startsWith("[مسير رواتب]")) push(t.date, desc, "payment", [[AUTO.salariesPayable, amt, 0], [money, 0, amt]]);
        else push(t.date, desc, "payment", [[AUTO.salaries, amt, 0], [money, 0, amt]]);
        break;
      case "supplier_pay":
        push(t.date, desc, "payment", [[AUTO.ap, amt, 0], [money, 0, amt]]);
        break;
      case "debt_collect":
        push(t.date, desc, "receipt", [[money, amt, 0], [/سلفة موظف/.test(desc) ? AUTO.advances : AUTO.ar, 0, amt]]);
        break;
    }
  }

  return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
