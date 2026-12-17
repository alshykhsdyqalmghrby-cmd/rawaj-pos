/**
 * printEngine.ts - High-reliability thermal and system printing engine
 * Specifically optimized for POS thermal printers (58mm/80mm), USB printers,
 * network printers, and desktop browsers without blank pages or overflow clipping.
 */

/**
 * Selectable print/PDF "designs" for quotes and statements. Only the accent
 * color, header-text color and zebra-stripe tint change between templates -
 * layout, borders and typography scale stay identical so every template is
 * equally legible and equally reliable through the html2canvas PDF path.
 */
export interface DocTemplate { key: string; name: string; accent: string; headerText: string; stripe: string; border: string }
export const DOC_TEMPLATES: DocTemplate[] = [
  { key: "teal", name: "كلاسيكي", accent: "#0f766e", headerText: "#ffffff", stripe: "#f8fafc", border: "#64748b" },
  { key: "navy", name: "كحلي أنيق", accent: "#1e3a5f", headerText: "#ffffff", stripe: "#f1f5f9", border: "#64748b" },
  { key: "burgundy", name: "عنابي فخم", accent: "#7c2d3a", headerText: "#ffffff", stripe: "#fdf2f4", border: "#78716c" },
  { key: "charcoal", name: "رمادي داكن", accent: "#27272a", headerText: "#ffffff", stripe: "#f8fafc", border: "#52525b" },
  { key: "gold", name: "ذهبي فاخر", accent: "#92722a", headerText: "#ffffff", stripe: "#fdfbf3", border: "#a8a29e" }
];
export function getDocTemplate(key?: string): DocTemplate {
  return DOC_TEMPLATES.find((t) => t.key === key) || DOC_TEMPLATES[0];
}

export function docStylesFor(template: DocTemplate = DOC_TEMPLATES[0]): string {
  return `
  body { font-family: "Calibri", Tahoma, Arial, sans-serif; color: #1e293b; }
  .doc-hd { display: flex; align-items: center; justify-content: space-between; gap: 14px; border-bottom: 3px solid ${template.accent}; padding-bottom: 14px; margin-bottom: 16px; }
  .doc-hd-logo { width: 56px; height: 56px; min-width: 56px; display: flex; align-items: center; justify-content: center; }
  .doc-hd img { max-width: 100%; max-height: 100%; object-fit: contain; }
  .doc-hd h1 { font-size: 19px; margin: 0; }
  .doc-meta { font-size: 12.5px; margin: 4px 0; line-height: 1.6; }
  .doc-notes { font-size: 12px; margin-top: 16px; color: #475569; }
`;
}

/**
 * DOC_TABLE_STYLES - Default (teal) "Excel-like" table styling for A4 documents.
 * Kept as a named export for any call site that hasn't adopted templates.
 */
export const DOC_TABLE_STYLES = docStylesFor();

/**
 * Excel-like "table" built from flexbox rows/cells with every style applied
 * INLINE (border, background, padding) rather than via a stylesheet.
 * html2canvas (used for the PDF-download path) notoriously fails to render
 * real <table> borders/backgrounds correctly even though normal browser
 * printing handles them fine - using divs with inline styles sidesteps that
 * entirely, and renders identically for both printing and PDF export.
 */
export interface DocTableColumn { label: string; flex?: number; numeric?: boolean }
export interface DocFooterCell { text: string; flex?: number; grand?: boolean }

function docCell(text: string, flex: number, extra: string, numeric: boolean, borderColor: string): string {
  return `<div style="padding:8px 9px;font-size:12.5px;border:1px solid ${borderColor};box-sizing:border-box;overflow-wrap:break-word;flex:${flex} 1 0;text-align:${numeric ? "center" : "right"};${extra}">${text}</div>`;
}

export function renderDocTable(columns: DocTableColumn[], rows: string[][], footerRows: DocFooterCell[][] = [], template: DocTemplate = DOC_TEMPLATES[0]): string {
  const head = `<div style="display:flex;width:100%;">${columns.map((c) => docCell(c.label, c.flex ?? 1, `background:${template.accent};color:${template.headerText};font-weight:700;text-align:center;border-color:${template.accent};`, true, template.accent)).join("")}</div>`;
  const body = rows.map((r, i) => {
    const bg = i % 2 === 1 ? `background:${template.stripe};` : "";
    return `<div style="display:flex;width:100%;">${r.map((cellText, ci) => docCell(cellText, columns[ci]?.flex ?? 1, bg, !!columns[ci]?.numeric, template.border)).join("")}</div>`;
  }).join("");
  const foot = footerRows.map((fr) => `<div style="display:flex;width:100%;">${fr.map((c) => docCell(c.text, c.flex ?? 1, `font-weight:700;font-size:13.5px;${c.grand ? `background:${template.accent};color:${template.headerText};` : `background:${template.stripe};`}`, true, c.grand ? template.accent : template.border)).join("")}</div>`).join("");
  return `<div style="width:100%;margin-top:14px;">${head}${body}${foot}</div>`;
}

/**
 * printHtmlDocument - Prints a full standalone HTML document (quotes, statements,
 * invoices, A4 reports) using the SAME hidden-iframe mechanism as printReceiptElement,
 * instead of window.open()+document.write(), which Electron can treat as a raw file
 * download rather than opening a print dialog.
 *
 * `bodyHtml` should be just the inner body markup (no <html>/<head>/<body> tags) and
 * any <style> rules specific to this document can be passed via `extraStyles`.
 */
export function printHtmlDocument(bodyHtml: string, options: { title?: string; isRtl?: boolean; extraStyles?: string; head?: string } = {}): boolean {
  const { title = "طباعة", isRtl = true, extraStyles = "", head = "" } = options;
  try {
    const existingFrame = document.getElementById("barq-doc-print-frame");
    if (existingFrame) existingFrame.remove();

    const printFrame = document.createElement("iframe");
    printFrame.id = "barq-doc-print-frame";
    printFrame.style.position = "fixed";
    printFrame.style.right = "0";
    printFrame.style.bottom = "0";
    printFrame.style.width = "0";
    printFrame.style.height = "0";
    printFrame.style.border = "none";
    printFrame.style.opacity = "0";
    printFrame.style.pointerEvents = "none";
    printFrame.style.zIndex = "-9999";

    document.body.appendChild(printFrame);

    const frameDoc = printFrame.contentWindow?.document;
    if (!frameDoc) {
      console.warn("[printEngine] Unable to access frame document for document print");
      return false;
    }

    frameDoc.open();
    frameDoc.write(`<!DOCTYPE html>
<html lang="${isRtl ? "ar" : "en"}" dir="${isRtl ? "rtl" : "ltr"}">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  ${head}
  <style>
    @page { size: A4; margin: 14mm; }
    *, *::before, *::after { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body { margin: 0 !important; padding: 0 !important; background: #ffffff !important; color: #1e293b !important; font-family: Tahoma, Arial, sans-serif !important; direction: ${isRtl ? "rtl" : "ltr"} !important; }
    body { padding: 0 !important; }
    ${extraStyles}
  </style>
</head>
<body>
  ${bodyHtml}
</body>
</html>`);
    frameDoc.close();

    // wait for web fonts and images (logo, QR) so the first print isn't missing them
    const ready = Promise.race([
      Promise.all([
        (frameDoc as any).fonts?.ready ?? Promise.resolve(),
        ...Array.from(frameDoc.images).map((img) => (img.complete ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = () => r(null); })))
      ]),
      new Promise((r) => setTimeout(r, 2500))
    ]);
    ready.then(() => setTimeout(() => {
      try {
        const win = printFrame.contentWindow;
        if (win) { win.focus(); win.print(); }
      } catch (printErr) {
        console.warn("[printEngine] Document frame print exception:", printErr);
      }
      setTimeout(() => {
        try { if (printFrame && printFrame.parentNode) printFrame.parentNode.removeChild(printFrame); } catch (_) {}
      }, 3000);
    }, 150));

    return true;
  } catch (err) {
    console.error("[printEngine] printHtmlDocument error:", err);
    return false;
  }
}

/**
 * Detailed A4 "تفصيل" invoice layout - built to match the classic building-materials/
 * factory-style tax invoice used across Saudi retail (bilingual header with CR + VAT
 * under each name, invoice meta bar, customer box, itemized table with a real unit
 * column such as م2/مط/كجم, a totals grid with discount/addition/VAT, a paid/remaining
 * row with the amount spelled out in Arabic words, and numbered return-policy terms).
 * Reused for factory/materials invoices as well as grocery & restaurant tax invoices
 * so every store type can print the same ZATCA-friendly layout.
 */
export interface FactoryInvoiceItem { name: string; qty: number; unit: string; price: number }
export interface FactoryInvoiceData {
  sellerNameAr: string; sellerNameEn?: string;
  crNumber?: string; vatNumber?: string;
  invoiceNo: string | number; invoiceTypeAr: string; paymentMethodAr: string; dateStr: string;
  customerName?: string; customerPhone?: string; customerAddress?: string; customerVatNumber?: string;
  items: FactoryInvoiceItem[];
  discount: number; addition: number; taxRate: number;
  paidAmount: number; totalWords: string;
  address?: string; phone?: string;
  termsAr?: string[];
  currency: string;
}
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
const fnum = (n: number) => (Number.isFinite(n) ? n : 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function factoryInvoiceHtml(d: FactoryInvoiceData): { body: string; styles: string } {
  const subtotal = d.items.reduce((a, it) => a + it.qty * it.price, 0);
  const taxable = Math.max(0, subtotal - (d.discount || 0) + (d.addition || 0));
  const taxAmount = (taxable * (d.taxRate || 0)) / 100;
  const grandTotal = taxable + taxAmount;
  const remaining = Math.max(0, grandTotal - (d.paidAmount || 0));
  const itemCount = d.items.length;
  const qtyTotal = d.items.reduce((a, it) => a + it.qty, 0);

  const rows = d.items.map((it) => `
    <div class="fi-row">
      <div class="fi-c fi-c-name">${esc(it.name)}</div>
      <div class="fi-c fi-c-num">${fnum(it.qty)}</div>
      <div class="fi-c fi-c-num">${esc(it.unit || "-")}</div>
      <div class="fi-c fi-c-num">${fnum(it.price)}</div>
      <div class="fi-c fi-c-num fi-strong">${fnum(it.qty * it.price)}</div>
    </div>`).join("");

  const terms = (d.termsAr && d.termsAr.length ? d.termsAr : [
    "يجب معاينة البضاعة المستلمة والتأكد منها، ولا تُقبل أي شكوى بعد الاستلام أو التركيب."
  ]).map((t, i) => `<span class="fi-term"><b>${i + 1}-</b> ${esc(t)}</span>`).join("");

  const body = `
  <div class="fi-hd">
    <div class="fi-hd-side fi-hd-en">
      ${d.sellerNameEn ? `<div class="fi-hd-name-en">${esc(d.sellerNameEn)}</div>` : ""}
      ${d.crNumber ? `<div class="fi-hd-sub">س.ت : ${esc(d.crNumber)}</div>` : ""}
    </div>
    <div class="fi-hd-side fi-hd-ar">
      <div class="fi-hd-name-ar">${esc(d.sellerNameAr)}</div>
      ${d.vatNumber ? `<div class="fi-hd-sub">الرقم الضريبي : ${esc(d.vatNumber)}</div>` : ""}
    </div>
  </div>
  <div class="fi-metabar">
    <div><b>التاريخ:</b> ${esc(d.dateStr)}</div>
    <div><b>نوع الفاتورة:</b> ${esc(d.invoiceTypeAr)}</div>
    <div class="fi-no"><b>رقم الفاتورة:</b> <span>${esc(d.invoiceNo)}</span></div>
    <div><b>طريقة الدفع:</b> ${esc(d.paymentMethodAr)}</div>
  </div>
  <div class="fi-custbox">
    <div><b>المطلوب من السيد:</b> ${esc(d.customerName || "-")}</div>
    <div><b>هاتف العميل:</b> ${esc(d.customerPhone || "-")}</div>
    <div><b>عنوان العميل:</b> ${esc(d.customerAddress || "-")}</div>
    <div><b>الرقم الضريبي للعميل:</b> ${esc(d.customerVatNumber || "-")}</div>
  </div>
  <div class="fi-table">
    <div class="fi-row fi-head">
      <div class="fi-c fi-c-name">اسم المادة</div>
      <div class="fi-c fi-c-num">الكمية</div>
      <div class="fi-c fi-c-num">الوحدة</div>
      <div class="fi-c fi-c-num">السعر</div>
      <div class="fi-c fi-c-num">النهائي</div>
    </div>
    ${rows}
  </div>
  <div class="fi-totals">
    <div class="fi-tcell"><span>مجموع الكميات</span><b>${fnum(qtyTotal)}</b></div>
    <div class="fi-tcell"><span>الحسم</span><b>${fnum(d.discount || 0)}</b></div>
    <div class="fi-tcell"><span>ضريبة القيمة المضافة ${d.taxRate}%</span><b>${fnum(taxAmount)}</b></div>
    <div class="fi-tcell"><span>عدد البنود</span><b>${itemCount}</b></div>
    <div class="fi-tcell"><span>الإضافة</span><b>${fnum(d.addition || 0)}</b></div>
    <div class="fi-tcell"><span>إجمالي الفاتورة</span><b>${fnum(grandTotal)}</b></div>
  </div>
  <div class="fi-net">
    <div class="fi-net-cell"><span>الدفعة</span><b>${fnum(d.paidAmount || 0)}</b></div>
    <div class="fi-net-cell"><span>المتبقي</span><b>${fnum(remaining)}</b></div>
    <div class="fi-net-cell fi-net-grand"><span>صافي الفاتورة</span><b>${fnum(grandTotal)} ${esc(d.currency)}</b></div>
  </div>
  <div class="fi-words">${esc(d.totalWords)}</div>
  <div class="fi-terms">${terms}</div>
  ${d.address || d.phone ? `<div class="fi-footer">${[d.address, d.phone ? `جوال: ${d.phone}` : ""].filter(Boolean).map(esc).join(" — ")}</div>` : ""}
  `;

  const styles = `
  .fi-hd{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #1e3a5f;padding-bottom:10px;margin-bottom:10px;}
  .fi-hd-side{flex:1;}
  .fi-hd-en{text-align:left;}
  .fi-hd-ar{text-align:right;}
  .fi-hd-name-en{font-size:15px;font-weight:800;color:#1e3a5f;}
  .fi-hd-name-ar{font-size:17px;font-weight:900;color:#1e3a5f;}
  .fi-hd-sub{font-size:12px;font-weight:800;color:#1e293b;margin-top:4px;}
  .fi-metabar{display:flex;flex-wrap:wrap;gap:14px;justify-content:space-between;font-size:12px;font-weight:700;border:1px solid #cbd5e1;border-radius:8px;padding:8px 12px;margin-bottom:8px;}
  .fi-no span{color:#c0392b;font-weight:900;font-size:14px;}
  .fi-custbox{display:grid;grid-template-columns:1fr 1fr;gap:4px 18px;font-size:12px;font-weight:700;border:1px solid #cbd5e1;border-radius:8px;padding:8px 12px;margin-bottom:12px;}
  .fi-table{border:1px solid #334155;border-radius:4px;overflow:hidden;margin-bottom:10px;}
  .fi-row{display:flex;width:100%;}
  .fi-head{background:#1e3a5f;color:#fff;font-weight:800;}
  .fi-c{padding:7px 8px;font-size:12px;border-bottom:1px solid #cbd5e1;border-right:1px solid #cbd5e1;box-sizing:border-box;}
  .fi-c:last-child{border-right:none;}
  .fi-c-name{flex:3;text-align:right;}
  .fi-c-num{flex:1;text-align:center;}
  .fi-strong{font-weight:800;}
  .fi-totals{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:8px;}
  .fi-tcell{border:1px solid #cbd5e1;border-radius:6px;padding:6px 10px;display:flex;justify-content:space-between;font-size:12px;font-weight:700;}
  .fi-net{display:grid;grid-template-columns:1fr 1fr 1.4fr;gap:6px;margin-bottom:6px;}
  .fi-net-cell{border:1px solid #cbd5e1;border-radius:6px;padding:7px 10px;display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:800;}
  .fi-net-grand{background:#fdecea;border-color:#c0392b;color:#c0392b;font-size:14px;}
  .fi-words{font-size:11.5px;font-weight:700;color:#334155;border:1px dashed #94a3b8;border-radius:6px;padding:6px 10px;margin-bottom:10px;}
  .fi-terms{display:flex;flex-direction:column;gap:3px;color:#c0392b;font-size:10.5px;font-weight:700;margin-bottom:10px;}
  .fi-footer{text-align:center;font-size:11px;font-weight:800;border-top:1px solid #cbd5e1;padding-top:8px;}
  `;
  return { body, styles };
}

export function printReceiptElement(elementId: string = "receipt-print-target"): boolean {
  try {
    const targetElement = document.getElementById(elementId);
    if (!targetElement) {
      console.warn(`[printEngine] Target element #${elementId} not found, falling back to window.print()`);
      window.print();
      return true;
    }

    // Clean up any existing print frame
    const existingFrame = document.getElementById("barq-receipt-print-frame");
    if (existingFrame) {
      existingFrame.remove();
    }

    // Create a hidden, isolated iframe for reliable printing
    const printFrame = document.createElement("iframe");
    printFrame.id = "barq-receipt-print-frame";
    printFrame.style.position = "fixed";
    printFrame.style.right = "0";
    printFrame.style.bottom = "0";
    printFrame.style.width = "0";
    printFrame.style.height = "0";
    printFrame.style.border = "none";
    printFrame.style.opacity = "0";
    printFrame.style.pointerEvents = "none";
    printFrame.style.zIndex = "-9999";
    
    document.body.appendChild(printFrame);

    const frameDoc = printFrame.contentWindow?.document;
    if (!frameDoc) {
      console.warn("[printEngine] Unable to access frame document, falling back to window.print()");
      window.print();
      return true;
    }

    // Clone receipt content
    const receiptClone = targetElement.cloneNode(true) as HTMLElement;
    
    // Remove any interactive or no-print buttons from inside the clone
    receiptClone.querySelectorAll(".no-print, button, form").forEach(el => el.remove());

    const receiptHtml = receiptClone.innerHTML;
    const isRtl = targetElement.getAttribute("dir") === "rtl" || targetElement.classList.contains("rtl") || true;

    frameDoc.open();
    frameDoc.write(`<!DOCTYPE html>
<html lang="${isRtl ? "ar" : "en"}" dir="${isRtl ? "rtl" : "ltr"}">
<head>
  <meta charset="utf-8" />
  <title>فاتورة إلكترونية</title>
  <style>
    @page {
      size: auto;
      margin: 2mm 0mm;
    }
    *, *::before, *::after {
      box-sizing: border-box;
      color: #000000 !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0 !important;
      padding: 3mm 4mm !important;
      width: 100% !important;
      max-width: 80mm !important;
      background: #ffffff !important;
      color: #000000 !important;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans Arabic", "Cairo", Arial, sans-serif !important;
      font-size: 11.5px !important;
      line-height: 1.55 !important;
      letter-spacing: 0.01em !important;
      direction: ${isRtl ? "rtl" : "ltr"} !important;
      -webkit-font-smoothing: antialiased;
    }
    .no-print, .print\\:hidden {
      display: none !important;
    }
    /* Proportionate line spacing for invoices */
    p, span, div {
      line-height: 1.55 !important;
    }
    /* Structure & Grid layout overrides for print */
    .grid {
      display: flex !important;
      flex-wrap: wrap !important;
      width: 100% !important;
    }
    .grid-cols-12 {
      display: flex !important;
      width: 100% !important;
    }
    .col-span-5 {
      width: 40% !important;
      flex: 0 0 40% !important;
    }
    .col-span-2 {
      width: 18% !important;
      flex: 0 0 18% !important;
    }
    .col-span-3 {
      width: 24% !important;
      flex: 0 0 24% !important;
    }
    .flex {
      display: flex !important;
    }
    .justify-between {
      justify-content: space-between !important;
    }
    .items-center {
      align-items: center !important;
    }
    .text-center {
      text-align: center !important;
    }
    .text-start {
      text-align: ${isRtl ? "right" : "left"} !important;
    }
    .text-end {
      text-align: ${isRtl ? "left" : "right"} !important;
    }
    .font-black {
      font-weight: 900 !important;
    }
    .font-bold {
      font-weight: 700 !important;
    }
    .font-mono {
      font-family: monospace, monospace !important;
    }
    .border-b {
      border-bottom: 1px solid #000000 !important;
    }
    .border-b-2 {
      border-bottom: 2px solid #000000 !important;
    }
    .border-t {
      border-top: 1px solid #000000 !important;
    }
    .border-t-2 {
      border-top: 2px solid #000000 !important;
    }
    .border-dashed {
      border-style: dashed !important;
    }
    .truncate {
      overflow: visible !important;
      text-overflow: clip !important;
      white-space: normal !important;
    }
    img {
      max-width: 100% !important;
      height: auto !important;
      display: block !important;
      margin: 0 auto !important;
    }
    .receipt-totals-box, .receipt-grand-total {
      border-color: #000000 !important;
      background: transparent !important;
      page-break-inside: avoid !important;
    }
    /* Ensure high contrast price and line items */
    .receipt-item-row {
      padding: 3px 0 !important;
      border-bottom: 0.5px dashed #666666 !important;
      page-break-inside: avoid !important;
    }
    .receipt-item-price {
      font-weight: 900 !important;
      color: #000000 !important;
    }
  </style>
</head>
<body>
  <div id="receipt-print-wrapper">
    ${receiptHtml}
  </div>
</body>
</html>`);
    frameDoc.close();

    // Give browser small timeout to parse HTML and trigger print
    setTimeout(() => {
      try {
        const win = printFrame.contentWindow;
        if (win) {
          win.focus();
          win.print();
        } else {
          window.print();
        }
      } catch (printErr) {
        console.warn("[printEngine] Frame print exception, falling back to window.print():", printErr);
        window.print();
      }

      // Cleanup after 3 seconds
      setTimeout(() => {
        try {
          if (printFrame && printFrame.parentNode) {
            printFrame.parentNode.removeChild(printFrame);
          }
        } catch (_) {}
      }, 3000);
    }, 250);

    return true;
  } catch (err) {
    console.error("[printEngine] Global print error:", err);
    window.print();
    return false;
  }
}
