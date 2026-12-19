/** Hand-over from an accepted quote (عرض السعر) to the tax-invoice form.
 *  Quotes keep their prices before VAT; the invoice form converts them if the store enters prices with VAT. */
import type { Quote } from "./bizTypes";

export const QUOTE_TO_INVOICE_KEY = "nx_invoice_from_quote";

export interface QuoteInvoicePrefill {
  quoteId: number;
  quoteNo: string;
  customer: string;
  phone?: string;
  lines: { name: string; qty: number; price: number; unit?: string; notes?: string }[]; // price before VAT
  discount: number; // before VAT
  notes?: string;
}

/** Item text = the description column; the other filled columns (length, width, notes…) go under it as its note.
 *  A column that is clearly the unit ("الوحدة") becomes the line's unit. */
export function prefillFromQuote(q: Quote, cols: string[], descCol: string): QuoteInvoicePrefill {
  const unitCol = cols.find((c) => /^(ال)?وحد|unit/i.test(c.trim()));
  const lines = q.items
    .filter((it) => it.qty > 0 && (String(it.cells[descCol] || "").trim() || it.price > 0))
    .map((it) => {
      const extra = cols
        .filter((c) => c !== descCol && c !== unitCol && String(it.cells[c] || "").trim())
        .map((c) => `${c}: ${String(it.cells[c]).trim()}`)
        .join(" — ");
      return {
        name: String(it.cells[descCol] || "").trim() || "بند",
        qty: it.qty,
        price: it.price,
        unit: unitCol ? String(it.cells[unitCol] || "").trim() || undefined : undefined,
        notes: extra || undefined
      };
    });
  return {
    quoteId: q.id,
    quoteNo: q.no,
    customer: q.client,
    phone: q.clientPhone,
    lines,
    discount: q.discount || 0,
    notes: [`حسب عرض السعر رقم ${q.no}`, q.paymentTerms ? `شروط الدفع: ${q.paymentTerms}` : ""].filter(Boolean).join(" — ")
  };
}

export function takeQuotePrefill(): QuoteInvoicePrefill | null {
  try {
    const raw = sessionStorage.getItem(QUOTE_TO_INVOICE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(QUOTE_TO_INVOICE_KEY);
    const p = JSON.parse(raw);
    return p && Array.isArray(p.lines) ? (p as QuoteInvoicePrefill) : null;
  } catch {
    return null;
  }
}
