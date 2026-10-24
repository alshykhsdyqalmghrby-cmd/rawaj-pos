/**
 * printEngine.ts - High-reliability thermal and system printing engine
 * Specifically optimized for POS thermal printers (58mm/80mm), USB printers,
 * network printers, and desktop browsers without blank pages or overflow clipping.
 */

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
