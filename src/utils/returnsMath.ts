import type { Product, Sale, SaleReturn } from "../types";

export const REFUND_TX_PREFIX = "[مرتجع مبيعات]";
export const isRefundTx = (desc?: string) => !!desc && desc.startsWith(REFUND_TX_PREFIX);

/** Money effect of a set of returns: refund incl. tax, the tax share of it, and the cost of goods coming back. */
export function summarizeReturns(returns: SaleReturn[], sales: Sale[], products: Product[]) {
  const saleByNum = new Map<string, Sale>(sales.map((s) => [String(s.num), s]));
  const costById = new Map<number, number>(products.map((p) => [p.id, p.cost || 0]));
  let refund = 0, tax = 0, cogs = 0, units = 0;
  for (const r of returns) {
    const credited = r.method === "credit" ? r.refund : r.refund; // store credit is still a reversal of revenue
    refund += credited;
    const sale = saleByNum.get(String(r.saleNum));
    if (sale && sale.total > 0) tax += credited * (sale.tax / sale.total);
    for (const it of r.items) { cogs += (costById.get(it.id) || 0) * it.qty; units += it.qty; }
  }
  return { refund, tax, cogs, units };
}

/** Returns that fall in a calendar day (local time). */
export const sameDay = (iso: string, d: Date) => new Date(iso).toDateString() === d.toDateString();
