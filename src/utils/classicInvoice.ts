// "الفاتورة الكلاسيكية": the A4 tax-invoice design the owner approved (invoice 154, THE RED LION):
// logo in the middle, Arabic name / activity / VAT on the right, English on the left, a meta line,
// customer lines, a tall ruled item table, a 4-column totals box, the paid row with the amount in
// words, red terms and the address + QR footer. Used for POS A4 invoices, credit (B2B) invoices,
// credit/debit notes and contracting/project progress invoices, with each store's own logo and data.
import QRCode from "qrcode";
import type { Settings } from "../types";
import type { EInvoice } from "../zatca/egs";
import { r2 } from "./controls";
import { printHtmlDocument } from "./printEngine";
import { downloadHtmlAsPdf } from "./pdfExport";

export interface CILine { name: string; notes?: string[]; qty: number; unit: string; price: number } // price excludes VAT
export interface CIDoc {
  title: string; // فاتورة ضريبية / فاتورة ضريبية مبسطة / إشعار دائن / فاتورة مستخلص …
  number: string; date: Date | string; payment: string;
  customer?: string; customerVat?: string; customerPhone?: string; customerAddress?: string;
  lines: CILine[];
  discount?: number; extra?: number; // discount is before VAT, extra is after VAT (as in the POS)
  taxRate: number;
  // when given, these stored figures are printed as they are (so print = what ZATCA received)
  sub?: number; vat?: number; total?: number;
  paid?: number;
  qr?: string; // ZATCA Phase 2 QR text (base64 TLV). When missing a Phase 1 TLV QR is built
  ref?: string; // e.g. "مرجع: فاتورة D2AA0-000012" for credit/debit notes
  reason?: string;
}
export interface CISeller { nameAr: string; nameEn?: string; activityAr?: string; activityEn?: string; vat?: string; cr?: string; address?: string; phone?: string; logo?: string; terms?: string[]; layout?: CILayout }

/** what the owner chose to show on the printed invoice (ضبط الفاتورة). The tax-required parts — seller name,
 *  VAT number, invoice type/number/date, items, VAT amount, totals and the QR — are always printed. */
export interface CILayout {
  logo: boolean; english: boolean; activity: boolean; cr: boolean;
  customerLines: boolean; unitCol: boolean; summaryCounts: boolean; discountExtra: boolean;
  words: boolean; terms: boolean; footer: boolean; signature: boolean; fullPage: boolean;
  itemLabel: string; accent: "classic" | "black" | "green" | "red" | "navy";
}
export const DEFAULT_LAYOUT: CILayout = {
  logo: true, english: true, activity: true, cr: true, customerLines: true, unitCol: true, summaryCounts: true, discountExtra: true,
  words: true, terms: true, footer: true, signature: false, fullPage: true, itemLabel: "اسم المادة", accent: "classic"
};
export const layoutOf = (s: Partial<Settings> | undefined): CILayout => ({ ...DEFAULT_LAYOUT, ...((s?.invoiceLayout as Partial<CILayout>) || {}) });
const ACCENTS: Record<CILayout["accent"], { ar: string; en: string; vat: string }> = {
  classic: { ar: "#5b21b6", en: "#1d4ed8", vat: "#1e3a8a" }, black: { ar: "#111", en: "#111", vat: "#333" },
  green: { ar: "#065f46", en: "#047857", vat: "#064e3b" }, red: { ar: "#b91c1c", en: "#b91c1c", vat: "#7f1d1d" }, navy: { ar: "#1e3a5f", en: "#1e3a5f", vat: "#0f172a" }
};

export const sellerFromSettings = (s: Settings): CISeller => ({
  nameAr: s.storeName || "",
  nameEn: s.storeNameEn || "",
  activityAr: s.invoiceActivityAr ?? s.businessSpecialty ?? "",
  activityEn: s.invoiceActivityEn || "",
  vat: s.vatNum || "",
  cr: s.crNumber || "",
  address: s.address || "",
  phone: s.storePhone || "",
  logo: s.logoUrl || "",
  terms: s.invoiceTermsAr && s.invoiceTermsAr.length ? s.invoiceTermsAr : undefined,
  layout: layoutOf(s)
});

const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
const money = (n: number) => (Number.isFinite(n) ? n : 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const qtyFmt = (n: number) => (Number.isFinite(n) ? n : 0).toLocaleString("en-US", { maximumFractionDigits: 3 });

// ---------------------------------------------------------------- amount in Arabic words
const ONES = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"];
const TENS = ["", "", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
const HUND = ["", "مائة", "مائتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"];
const under1000 = (n: number) => {
  const p: string[] = [];
  if (n >= 100) { p.push(HUND[Math.floor(n / 100)]); n %= 100; }
  if (n >= 20) p.push(n % 10 ? `${ONES[n % 10]} و${TENS[Math.floor(n / 10)]}` : TENS[Math.floor(n / 10)]);
  else if (n) p.push(ONES[n]);
  return p.join(" و");
};
// 3-10 take the plural (آلاف), 11-99 the accusative singular (ألفاً), 100+ the plain singular (ألف)
const group = (n: number, one: string, two: string, few: string, many: string) =>
  n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? `${under1000(n)} ${few}` : n % 100 >= 11 && n % 100 <= 99 ? `${under1000(n)} ${many}اً` : `${under1000(n)} ${many}`;
export function arabicWords(n: number): string {
  n = Math.floor(Math.abs(n));
  if (!n) return "صفر";
  const parts: string[] = [];
  const mil = Math.floor(n / 1e6), th = Math.floor((n % 1e6) / 1000), rest = n % 1000;
  if (mil) parts.push(group(mil, "مليون", "مليونان", "ملايين", "مليون"));
  if (th) parts.push(group(th, "ألف", "ألفان", "آلاف", "ألف"));
  if (rest) parts.push(under1000(rest));
  return parts.join(" و");
}
export function tafqeet(amount: number, currency = "ريال سعودي"): string {
  const sar = Math.floor(Math.abs(amount)), hal = Math.round((Math.abs(amount) - sar) * 100);
  const cur = /ريال|SAR|ر\.س/.test(currency) ? "ريالاً سعودياً" : currency;
  return `${arabicWords(sar)} ${cur}${hal ? ` و${arabicWords(hal)} هللة` : ""} لا غير`;
}

// ---------------------------------------------------------------- Phase 1 QR (seller, VAT no, time, total, VAT)
function tlv(tag: number, value: string): number[] {
  const b = Array.from(new TextEncoder().encode(value));
  return [tag, b.length, ...b];
}
export function phase1Qr(seller: string, vat: string, iso: string, total: number, tax: number): string {
  const bytes = [...tlv(1, seller), ...tlv(2, vat), ...tlv(3, iso), ...tlv(4, total.toFixed(2)), ...tlv(5, tax.toFixed(2))];
  let bin = ""; bytes.forEach((x) => (bin += String.fromCharCode(x)));
  return btoa(bin);
}

export interface CIResult { body: string; styles: string; head: string; totals: { sub: number; vat: number; total: number } }

export async function classicInvoiceHtml(seller: CISeller, d: CIDoc, currency = "ريال"): Promise<CIResult> {
  const gross = d.lines.reduce((a, l) => a + l.qty * l.price, 0);
  const disc = d.discount || 0, extra = d.extra || 0;
  const sub = d.sub ?? r2(gross - disc);
  const vat = d.vat ?? r2((sub * d.taxRate) / 100);
  const total = d.total ?? r2(sub + vat + extra);
  const paid = d.paid ?? total;
  const date = typeof d.date === "string" ? new Date(d.date) : d.date;
  const dateStr = isNaN(date.getTime()) ? String(d.date) : `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, "0")}/${String(date.getDate()).padStart(2, "0")}`;
  const qrText = d.qr || phase1Qr(seller.nameAr || seller.nameEn || "", seller.vat || "", isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString(), total, vat);
  let qrImg = "";
  try { qrImg = await QRCode.toDataURL(qrText, { margin: 1, width: 240, errorCorrectionLevel: "M" }); } catch { /* print without QR */ }

  const L = seller.layout || DEFAULT_LAYOUT;
  const A = ACCENTS[L.accent] || ACCENTS.classic;
  const unitTd = (v: string) => (L.unitCol ? `<td>${v}</td>` : "");
  const rows = d.lines.map((l) => `<tr>
      <td class="ci-name"><b>${esc(l.name)}</b>${(l.notes || []).filter(Boolean).map((n) => `<div class="ci-note">${esc(n)}</div>`).join("")}</td>
      <td>${qtyFmt(l.qty)}</td>${unitTd(esc(l.unit || ""))}<td>${money(l.price)}</td><td>${money(l.qty * l.price)}</td></tr>`).join("");
  const termList = L.terms ? (seller.terms || []).filter((t) => t.trim()) : [];
  const terms = termList.map((t, i, all) => `<div class="${i === all.length - 1 && all.length > 1 ? "ci-big" : ""}">${i + 1}- ${esc(t)}</div>`).join("");
  const showLogo = L.logo && !!seller.logo, showEn = L.english && !!seller.nameEn;
  const cr = L.cr ? seller.cr : "";
  const qtySum = d.lines.reduce((a, l) => a + l.qty, 0);

  const body = `<div class="ci">
  <div class="ci-hdr">
    <div class="ci-ar">${esc(seller.nameAr)}${L.activity && seller.activityAr ? `<div class="ci-act">${esc(seller.activityAr)}</div>` : ""}
      ${seller.vat ? `<div class="ci-vat">الرقم الضريبي : ${esc(seller.vat)}</div>` : ""}${cr ? `<div class="ci-vat">س . ت : ${esc(cr)}</div>` : ""}</div>
    <div class="ci-logo">${showLogo ? `<img src="${esc(seller.logo)}" alt="">` : ""}</div>
    <div class="ci-en">${showEn ? esc(seller.nameEn) : ""}${showEn && L.activity && seller.activityEn ? `<div class="ci-act">${esc(seller.activityEn)}</div>` : ""}
      ${showEn && seller.vat ? `<div class="ci-vat">VAT No: ${esc(seller.vat)}</div>` : ""}${showEn && cr ? `<div class="ci-vat">CR: ${esc(cr)}</div>` : ""}</div>
  </div>
  <div class="ci-meta">
    <div><b>التاريخ:</b> ${esc(dateStr)}</div><div><b>نوع الفاتورة :</b> <b class="ci-type">${esc(d.title)}</b></div>
    <div><b>رقم الفاتورة :</b> <span class="ci-num">${esc(d.number)}</span></div><div><b>طريقة الدفع:</b> <span class="ci-red">${esc(d.payment)}</span></div>
  </div>
  <div class="ci-who">
    <div>المطلوب من السيد: ${esc(d.customer || "")}</div><div>الرقم الضريبي للعميل : ${esc(d.customerVat || "—")}</div>
    ${L.customerLines ? `<div>هاتف العميل : ${esc(d.customerPhone || "")}</div><div>عنوان العميل : ${esc(d.customerAddress || "")}</div>` : ""}
    ${d.ref ? `<div class="ci-ref">${esc(d.ref)}${d.reason ? ` — السبب: ${esc(d.reason)}` : ""}</div>` : ""}
  </div>
  <table class="ci-items"><thead><tr><th>${esc(L.itemLabel || "اسم المادة")}</th><th>الكمية</th>${L.unitCol ? "<th>الوحدة</th>" : ""}<th>السعر</th><th>النهائي</th></tr></thead>
    <tbody>${rows}${L.fullPage ? `<tr class="ci-fill"><td></td><td></td>${unitTd("")}<td></td><td></td></tr>` : ""}</tbody></table>
  ${L.fullPage ? `<div class="ci-gap"></div>` : ""}
  <div class="ci-sum">
    ${L.summaryCounts ? `<div><b>مجموع الكميات:</b><span>${qtyFmt(qtySum)}</span></div>` : "<div></div>"}${L.discountExtra || disc ? `<div><b>الحسم:</b><span>${money(disc)}</span></div>` : "<div></div>"}
    <div><b>ضريبة القيمة المضافة ${d.taxRate}%</b><span>${money(vat)}</span></div><div><b>الإجمالي قبل الضريبة:</b><span>${money(sub)}</span></div>
    ${L.summaryCounts ? `<div><b>عدد البنود:</b><span>${d.lines.length}</span></div>` : "<div></div>"}${L.discountExtra || extra ? `<div><b>الإضافة:</b><span>${money(extra)}</span></div>` : "<div></div>"}
    <div></div><div><b>الإجمالي شامل الضريبة:</b><span class="ci-net">${money(total)}</span></div>
  </div>
  ${L.words ? `<div class="ci-pay"><div><b>الدفعة :</b></div><div>${money(paid)}</div><div>${esc(tafqeet(paid, currency))}</div><div><b>المتبقي :</b></div><div>${money(r2(total - paid))}</div></div>` : ""}
  ${terms ? `<div class="ci-terms">${terms}</div>` : ""}
  ${L.signature ? `<div class="ci-sign"><div>توقيع المستلم: ..............................</div><div>ختم وتوقيع المؤسسة: ..............................</div></div>` : ""}
  <div class="ci-foot"><span>${L.footer ? `العنوان : ${esc(seller.address || "")}${seller.phone ? ` &nbsp;/&nbsp; جوال ${esc(seller.phone)}` : ""}` : ""}</span>${qrImg ? `<img class="ci-qr" src="${qrImg}" alt="QR">` : ""}</div>
</div>`;

  const styles = `
  @page{size:A4;margin:10mm 9mm}
  .ci{font-family:Cairo,Tajawal,Tahoma,Arial,sans-serif !important;color:#111;font-size:10.5pt;${L.fullPage ? "min-height:272mm;" : ""}display:flex;flex-direction:column}
  .ci-sign{display:flex;justify-content:space-between;margin-top:6mm;font-weight:700;font-size:10pt}
  .ci *{font-family:inherit !important}
  .ci-hdr{display:grid;grid-template-columns:1fr 34mm 1fr;align-items:center;gap:4mm;padding-bottom:2mm}
  .ci-ar{color:${A.ar};font-weight:700;font-size:15pt;line-height:1.45;text-align:right}
  .ci-en{color:${A.en};font-weight:700;font-size:13pt;line-height:1.5;text-align:left;direction:ltr}
  .ci-act{font-size:11.5pt}
  .ci-ar .ci-vat,.ci-en .ci-vat{color:${A.vat};font-size:11pt}
  .ci-logo{text-align:center}.ci-logo img{max-width:32mm;max-height:32mm;object-fit:contain}
  .ci-meta>div{white-space:nowrap}
  .ci-meta{display:grid;grid-template-columns:1fr 1.7fr 1.1fr 1fr;gap:2mm;font-size:9.5pt;padding:2mm 4mm 1.5mm;border-bottom:1.5px solid #111;margin:0 10mm}
  .ci-type{font-size:11pt}.ci-red{color:#c00;font-weight:700}.ci-num{color:#c00;font-size:13pt;font-weight:700}
  .ci-who{display:grid;grid-template-columns:1fr 1fr;font-size:10pt;font-weight:700;padding:2mm 0;margin:0 10mm 3mm}
  .ci-who>div{padding:1mm 0}.ci-ref{grid-column:1/-1;color:#c00}
  table.ci-items{width:100%;border-collapse:collapse;border:1.2px solid #555;${L.fullPage ? "flex:1" : "margin-bottom:2mm"}}
  table.ci-items th{background:#e5e7eb;font-weight:400;font-size:9.5pt;border:1px solid #777;padding:1.5mm}
  table.ci-items td{border-left:1px solid #777;border-right:1px solid #777;text-align:center;vertical-align:top;padding:1.6mm 1.5mm;font-size:10pt}
  table.ci-items td.ci-name{text-align:right;width:46%}
  .ci-note{font-size:9pt;color:#333;margin-top:1mm;line-height:1.5;font-weight:400}
  tr.ci-fill td{height:100%}
  .ci-gap{border:1.2px solid #555;height:8mm;margin:2mm 0}
  .ci-sum{border:1.2px solid #555;display:grid;grid-template-columns:repeat(4,1fr);font-size:9.5pt}
  .ci-sum>div{padding:2mm 3mm;display:flex;justify-content:space-between;gap:2mm;white-space:nowrap}
  .ci-net{color:#c00;font-weight:700;font-size:13pt}
  .ci-pay{display:grid;grid-template-columns:20mm 26mm 1fr 20mm 22mm;border:1px solid #1d4ed8;margin-top:2mm;font-size:9pt;color:#1d4ed8}
  .ci-pay>div{padding:1.5mm 2mm;border-left:1px solid #1d4ed8;text-align:center}.ci-pay>div:last-child{border-left:0}
  .ci-terms{border:1.2px solid #c00;margin-top:2mm;padding:1.5mm 3mm;color:#c00;font-weight:700;font-size:9.5pt;line-height:1.75}
  .ci-terms .ci-big{font-size:12pt}
  .ci-foot{display:flex;justify-content:space-between;align-items:center;border:1.2px solid #555;margin-top:2mm;padding:1.5mm 4mm;font-weight:700;font-size:11pt}
  .ci-qr{width:22mm;height:22mm}
  `;
  const head = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700&display=swap">`;
  return { body, styles, head, totals: { sub, vat, total } };
}

const UNIT_AR: Record<string, string> = { piece: "حبة", pc: "حبة", pcs: "حبة", kg: "كجم", g: "جم", m: "م", m2: "م2", sqm: "م2", m3: "م3", l: "لتر", box: "كرتون", carton: "كرتون", set: "طقم", meter: "م", unit: "وحدة" };
export const unitAr = (u?: string) => (u ? UNIT_AR[u.trim().toLowerCase()] || u : "حبة");

/** lines from a POS sale: shelf prices may include VAT, the invoice shows them before VAT */
export function saleLines(items: { name: string; qty: number; price: number; unit?: string; taxRate?: number }[], inclusive: boolean, rate: number): CILine[] {
  return items.map((it) => {
    const r = typeof it.taxRate === "number" ? it.taxRate : rate;
    return { name: it.name, qty: it.qty, unit: unitAr(it.unit), price: inclusive ? it.price / (1 + r / 100) : it.price };
  });
}

export async function printClassicInvoice(seller: CISeller, d: CIDoc, currency?: string) {
  const r = await classicInvoiceHtml(seller, d, currency);
  printHtmlDocument(r.body, { title: `${d.title} ${d.number}`, isRtl: true, extraStyles: r.styles, head: r.head });
  return r;
}
export async function downloadClassicInvoicePdf(seller: CISeller, d: CIDoc, currency?: string) {
  const r = await classicInvoiceHtml(seller, d, currency);
  return downloadHtmlAsPdf(r.body, `invoice-${d.number}.pdf`, { isRtl: true, extraStyles: r.styles });
}

const PAY_AR: Record<string, string> = { "10": "نقدي", "30": "آجل", "42": "تحويل بنكي", "48": "بطاقة", "1": "أخرى" };
const PAY_KEY: Record<string, string> = { cash: "نقدي", card: "بطاقة", transfer: "تحويل بنكي", credit: "آجل", mixed: "مختلط" };
/** print any signed e-invoice / credit note / debit note from its stored record */
export function printEInvoice(settings: Settings, e: EInvoice, extra: Partial<CIDoc> = {}) {
  const p = e.print;
  const title = e.kind === "credit" ? "إشعار دائن" : e.kind === "debit" ? "إشعار مدين" : e.profile === "standard" ? "فاتورة ضريبية" : "فاتورة ضريبية مبسطة";
  const lines = p?.lines?.length ? p.lines : [{ name: `إجمالي ${title}`, qty: 1, unit: "", price: r2(e.total - e.vat) }];
  return printClassicInvoice(sellerFromSettings(settings), {
    title, number: e.id, date: e.issuedAt, payment: PAY_AR[p?.payment || ""] || PAY_KEY[p?.payment || ""] || "",
    customer: p?.buyer, customerVat: p?.buyerVat, lines, taxRate: settings.taxRate ?? 15,
    sub: p?.sub ?? r2(e.total - e.vat), vat: e.vat, total: e.total, paid: e.kind === "credit" ? 0 : e.total, qr: e.qr,
    ref: e.billingRef ? `مرجع: الفاتورة ${e.billingRef}` : undefined, reason: p?.reason, ...extra
  }, settings.currency);
}

/** ready-made terms per activity; nothing is printed until the owner picks or writes some */
export const TERMS_BY_ACTIVITY: Record<string, { ar: string; terms: string[] }[]> = {
  construction: [
    { ar: "شروط المقاولات", terms: ["تُصرف الدفعات حسب نسبة الإنجاز المعتمدة.", "أي أعمال إضافية خارج نطاق العقد تُحسب بأمر تغيير مستقل.", "يتم الاستلام الابتدائي بمحضر موقّع من الطرفين."] },
    { ar: "ضمان التنفيذ", terms: ["ضمان على الأعمال المنفذة لمدة سنة من تاريخ الاستلام.", "الضمان لا يشمل سوء الاستخدام أو التعديلات من الغير."] }
  ],
  factory: [
    { ar: "شروط الاستلام", terms: ["يجب معاينة البضاعة عند الاستلام والتأكد من مطابقتها.", "لا تُقبل أي شكوى بعد الاستلام أو التركيب."] },
    { ar: "ضمان المنتج", terms: ["ضمان على عيوب التصنيع حسب المدة المتفق عليها.", "الضمان لا يشمل الكسر أو سوء الاستخدام."] },
    { ar: "شتر وألمنيوم", terms: ["ضمان المحرك 5 سنوات، وضمان الشرائح 10 سنوات ضد تغيّر اللون والصدأ والتآكل، من تاريخ التركيب.", "الضمان لا يشمل الكسر أو سوء الاستخدام أو العبث بالمحرك والتمديدات.", "يجب معاينة الشباك وتجربته عند التركيب، ولا تُقبل أي شكوى بعد الاستلام إلا ضمن شروط الضمان."] }
  ],
  retail: [
    { ar: "سياسة الاسترجاع", terms: ["الاسترجاع خلال 7 أيام بالفاتورة والتغليف الأصلي.", "الاستبدال خلال 14 يومًا للمنتجات غير المستخدمة."] }
  ],
  food: [{ ar: "شكر", terms: ["شكرًا لزيارتكم، نسعد بخدمتكم دائمًا."] }],
  engineering: [{ ar: "شروط الخدمة", terms: ["تُسلَّم المخططات بعد سداد الدفعة المستحقة.", "التعديلات بعد الاعتماد النهائي تُحسب بشكل مستقل."] }],
  legal: [{ ar: "شروط الأتعاب", terms: ["الأتعاب غير مستردة بعد بدء العمل على القضية.", "الرسوم الحكومية لا تشمل الأتعاب وتُدفع من العميل."] }],
  accounting: [{ ar: "شروط الخدمة", terms: ["الخدمة مبنية على صحة المستندات المقدمة من العميل.", "تُدفع الأتعاب الشهرية مقدمًا."] }],
  medical: [{ ar: "ملاحظات", terms: ["المبالغ المدفوعة غير مستردة بعد تقديم الخدمة."] }],
  other: [{ ar: "شروط عامة", terms: ["يجب مراجعة الفاتورة عند الاستلام."] }]
};
