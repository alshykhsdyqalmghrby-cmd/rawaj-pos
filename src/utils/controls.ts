// Owner/manager switches for every section: which pages are on, and how each section behaves.
import type { Settings } from "../types";

export interface ControlSettings {
  disabledPages: string[];
  sales: {
    maxEmpDiscount: number; // highest manual discount % an employee may give (100 = no limit)
    allowCredit: boolean; // "آجل" button at the cashier
    defaultCreditLimit: number; // per customer, 0 = no limit
    returnDays: number; // returns allowed within N days of the invoice (0 = always)
    blockExpired: boolean; // refuse adding expired products to the cart
    empReturns: boolean; // employees may issue returns
  };
  loyalty: {
    enabled: boolean;
    pointsPerUnit: number; // points earned per 1 currency unit paid
    pointValue: number; // currency value of one point when redeemed
    minRedeem: number; // smallest number of points that can be redeemed
  };
  stock: {
    lowStockDefault: number; // used when a product has no minimum quantity of its own
    expiryDays: number; // warn this many days before expiry when the product has no own value
  };
  notify: { lowStock: boolean; expiry: boolean; debts: boolean; suspended: boolean };
}

export const DEFAULT_CONTROLS: ControlSettings = {
  disabledPages: [],
  sales: { maxEmpDiscount: 100, allowCredit: true, defaultCreditLimit: 0, returnDays: 0, blockExpired: false, empReturns: true },
  loyalty: { enabled: false, pointsPerUnit: 1, pointValue: 0.05, minRedeem: 100 },
  stock: { lowStockDefault: 5, expiryDays: 30 },
  notify: { lowStock: true, expiry: true, debts: true, suspended: true }
};

/** settings.controls merged over the defaults, so older stores get every key */
export function controlsOf(s: Pick<Settings, "controls" | "lowStockAlert"> | null | undefined): ControlSettings {
  const c = (s?.controls || {}) as Partial<ControlSettings>;
  const d = DEFAULT_CONTROLS;
  return {
    disabledPages: Array.isArray(c.disabledPages) ? c.disabledPages : [],
    sales: { ...d.sales, ...(c.sales || {}) },
    loyalty: { ...d.loyalty, ...(c.loyalty || {}) },
    stock: { ...d.stock, lowStockDefault: s?.lowStockAlert ?? d.stock.lowStockDefault, ...(c.stock || {}) },
    notify: { ...d.notify, ...(c.notify || {}) }
  };
}

/** pages that can never be switched off, so the owner can always get back in */
export const LOCKED_PAGES = ["dashboard", "settings", "control_center", "support", "pricing_plans"];

export const pageEnabled = (c: ControlSettings, page: string) => LOCKED_PAGES.includes(page) || !c.disabledPages.includes(page);

export const r2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;

/** what a customer still owes on open customer debts, matched by phone (last 8 digits) or name */
export function customerBalance(debts: { type: string; debtorName: string; phone?: string; amount: number; paid: number }[], name: string, phone: string) {
  const p8 = (phone || "").replace(/\D/g, "").slice(-8);
  return r2(
    debts
      .filter((d) => d.type === "customer" && ((p8.length >= 8 && (d.phone || "").replace(/\D/g, "").endsWith(p8)) || (!p8 && name && d.debtorName === name)))
      .reduce((a, d) => a + Math.max(0, (d.amount || 0) - (d.paid || 0)), 0)
  );
}
