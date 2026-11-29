import type { Product, Branch } from "../types";

export const MAIN_BRANCH_ID = "main";

const othersSum = (p: Product) => Object.values(p.branchQty || {}).reduce((a, b) => a + (b || 0), 0);

/** Stock of a product in one branch. Main branch = total minus what sits in the other branches. */
export function branchStock(p: Product, branchId: string): number {
  if (!branchId || branchId === MAIN_BRANCH_ID) return (p.qty || 0) - othersSum(p);
  return p.branchQty?.[branchId] || 0;
}

/** Change stock in a branch (sale = negative, return = positive). Total quantity always moves with it. */
export function applyBranchDelta(p: Product, branchId: string, delta: number, floorAtZero = true): Product {
  const qty = floorAtZero ? Math.max(0, (p.qty || 0) + delta) : (p.qty || 0) + delta;
  if (!branchId || branchId === MAIN_BRANCH_ID) return { ...p, qty };
  const cur = p.branchQty?.[branchId] || 0;
  const next = Math.max(0, cur + delta); // never push a branch below zero; the rest comes out of main implicitly
  return { ...p, qty, branchQty: { ...(p.branchQty || {}), [branchId]: next } };
}

/** Move units between branches; the total quantity does not change. */
export function transferStock(p: Product, from: string, to: string, qty: number): Product {
  if (from === to || qty <= 0) return p;
  const bq = { ...(p.branchQty || {}) };
  if (from !== MAIN_BRANCH_ID) bq[from] = Math.max(0, (bq[from] || 0) - qty);
  if (to !== MAIN_BRANCH_ID) bq[to] = (bq[to] || 0) + qty;
  return { ...p, branchQty: bq };
}

/** Set a branch's stock to a counted number (stocktake). */
export function setBranchCount(p: Product, branchId: string, counted: number): Product {
  return applyBranchDelta(p, branchId, counted - branchStock(p, branchId), false);
}

export const allBranches = (list?: Branch[]): Branch[] => [{ id: MAIN_BRANCH_ID, name: "الفرع الرئيسي" }, ...(list || [])];
