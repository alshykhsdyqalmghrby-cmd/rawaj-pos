/**
 * pdfExport.ts - Generates a real, downloadable PDF file from HTML content and
 * saves it to the user's device (not just opening a print dialog). Used for
 * documents the user needs as an actual file to attach elsewhere (e.g. WhatsApp):
 * quotes, statements, invoices.
 *
 * Renders the content inside a hidden, isolated iframe (same pattern as the
 * proven print engine) rather than appending it to the live app DOM: the app's
 * own global CSS, animations and transforms can otherwise shift or collapse an
 * off-screen element's layout, which produced blank PDF captures.
 */
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

/**
 * Renders bodyHtml into a hidden iframe and returns the resulting PDF as a
 * Blob (no save/download side-effect - the caller decides what to do with
 * the bytes: write them to disk, or hand them to the OS share sheet).
 */
async function renderHtmlToPdfBlob(bodyHtml: string, options: { isRtl?: boolean; extraStyles?: string } = {}): Promise<Blob | null> {
  const { isRtl = true, extraStyles = "" } = options;

  const existingFrame = document.getElementById("barq-pdf-export-frame");
  if (existingFrame) existingFrame.remove();

  const frame = document.createElement("iframe");
  frame.id = "barq-pdf-export-frame";
  frame.style.position = "fixed";
  frame.style.left = "0";
  frame.style.top = "0";
  // Content width matches the PRINT page exactly: A4 (210mm) minus the same
  // 14mm margin used by printHtmlDocument's `@page { margin: 14mm }`, at
  // 96dpi => ~688px. Rendering at that width (with html2pdf's own 14mm page
  // margin below) means every flex column gets the same proportions here as
  // it does in the real print output, instead of two different layouts that
  // drift apart on long text/columns.
  const PAGE_MARGIN_MM = 14;
  const CONTENT_WIDTH_PX = 688;
  frame.style.width = `${CONTENT_WIDTH_PX}px`;
  frame.style.height = "973px"; // ~A4 ratio at the render width
  frame.style.border = "none";
  frame.style.opacity = "0";
  frame.style.pointerEvents = "none";
  frame.style.zIndex = "-10000";
  document.body.appendChild(frame);

  try {
    const frameDoc = frame.contentWindow?.document;
    if (!frameDoc) return null;

    frameDoc.open();
    frameDoc.write(`<!DOCTYPE html>
<html lang="${isRtl ? "ar" : "en"}" dir="${isRtl ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #ffffff; width: ${CONTENT_WIDTH_PX}px; direction: ${isRtl ? "rtl" : "ltr"}; }
  body, div, p, span, table, td, th, h1, h2, h3 { font-family: Tahoma, Arial, sans-serif; color: #1e293b; }
  #pdf-root { padding: 0; background: #ffffff; }
  ${extraStyles}
</style>
</head>
<body>
  <div id="pdf-root">${bodyHtml}</div>
</body>
</html>`);
    frameDoc.close();

    // Give the iframe a tick to parse and lay out the document before capture.
    await new Promise((resolve) => setTimeout(resolve, 150));

    const root = frameDoc.getElementById("pdf-root");
    if (!root) return null;

    // Wait for images (the store logo) so they are measured and drawn at their styled size.
    await Promise.all(Array.from(frameDoc.images).map((img) => (img.complete ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = () => r(null); }))));
    frame.style.height = `${Math.max(973, root.scrollHeight + 20)}px`;

    // Capture the element INSIDE the iframe. (html2pdf.js copied it into the main
    // window first, which dropped every style written in the iframe <head>: logos
    // came out full-page and headers lost their layout in saved/WhatsApp PDFs.)
    const SCALE = 2;
    const canvas = await html2canvas(root, { scale: SCALE, useCORS: true, backgroundColor: "#ffffff", windowWidth: CONTENT_WIDTH_PX, logging: false });

    // A4 page geometry in CSS px at the render width.
    const pageWmm = 210, pageHmm = 297;
    const contentWmm = pageWmm - 2 * PAGE_MARGIN_MM, contentHmm = pageHmm - 2 * PAGE_MARGIN_MM;
    const pxPerMm = CONTENT_WIDTH_PX / contentWmm;
    const pageHpx = Math.floor(contentHmm * pxPerMm);

    // Safe places to cut: bottoms of table rows and blocks, so a page never splits a line in half.
    const rootTop = root.getBoundingClientRect().top;
    const cuts = Array.from(root.querySelectorAll("tr, .doc-tr, .doc-row, [class*='row'], .qd-totals, .qd-meta, .qd-header, .doc-notes, p, li, h1, h2, h3"))
      .map((el) => Math.round((el as HTMLElement).getBoundingClientRect().bottom - rootTop))
      .filter((y) => y > 0)
      .sort((x, y) => x - y);
    const totalH = Math.ceil(canvas.height / SCALE);
    const slices: [number, number][] = [];
    let start = 0;
    while (start < totalH - 2) {
      let end = Math.min(totalH, start + pageHpx);
      if (end < totalH) {
        const safe = cuts.filter((y) => y > start + pageHpx * 0.5 && y <= end).pop();
        if (safe) end = safe;
      }
      slices.push([start, end]);
      start = end;
    }

    const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
    slices.forEach(([y0, y1], i) => {
      const part = document.createElement("canvas");
      part.width = canvas.width;
      part.height = Math.max(1, Math.round((y1 - y0) * SCALE));
      const ctx = part.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, part.width, part.height);
      ctx.drawImage(canvas, 0, Math.round(y0 * SCALE), canvas.width, part.height, 0, 0, part.width, part.height);
      if (i > 0) pdf.addPage();
      pdf.addImage(part.toDataURL("image/jpeg", 0.95), "JPEG", PAGE_MARGIN_MM, PAGE_MARGIN_MM, contentWmm, (y1 - y0) / pxPerMm);
    });
    const blob: Blob = pdf.output("blob");
    return blob;
  } catch (err) {
    console.error("[pdfExport] Failed to generate PDF:", err);
    return null;
  } finally {
    setTimeout(() => {
      try { frame.remove(); } catch (_) {}
    }, 500);
  }
}


/**
 * File names that survive WhatsApp / Windows sharing. Arabic names reach WhatsApp
 * garbled ("Ø¹Ø±Ø¶..."), so known document words become English and any other
 * Arabic (customer names) is written in Latin letters.
 */
const AR_WORDS: [RegExp, string][] = [
  [/عرض\s*سعر|عرض\s*الاسعار|عرض\s*أسعار/g, "Quote"],
  [/فاتورة/g, "Invoice"],
  [/كشف[-\s]*حساب/g, "Statement"],
  [/سند/g, "Voucher"],
  [/عقد/g, "Contract"],
  [/عميل/g, "Customer"]
];
const AR_LATIN: Record<string, string> = {
  "ا": "a", "أ": "a", "إ": "e", "آ": "a", "ء": "", "ؤ": "o", "ئ": "e", "ب": "b", "ت": "t", "ث": "th", "ج": "j", "ح": "h", "خ": "kh", "د": "d", "ذ": "th",
  "ر": "r", "ز": "z", "س": "s", "ش": "sh", "ص": "s", "ض": "d", "ط": "t", "ظ": "z", "ع": "a", "غ": "gh", "ف": "f", "ق": "q", "ك": "k", "ل": "l",
  "م": "m", "ن": "n", "ه": "h", "ة": "a", "و": "w", "ي": "y", "ى": "a", "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9"
};
export function safePdfName(name: string): string {
  let n = String(name || "document").replace(/\.pdf$/i, "");
  for (const [re, en] of AR_WORDS) n = n.replace(re, en);
  n = n.replace(/[\u0600-\u06FF]/g, (ch) => (ch in AR_LATIN ? AR_LATIN[ch] : ""));
  n = n.replace(/[^\x20-\x7E]/g, "").replace(/[\\/:*?"<>|]/g, "").replace(/\s{2,}/g, " ").replace(/(\s*-\s*){2,}/g, " - ").trim().replace(/^[-\s]+|[-\s]+$/g, "");
  return `${n || "document"}.pdf`;
}

function triggerBrowserDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export async function downloadHtmlAsPdf(bodyHtml: string, filename: string, options: { isRtl?: boolean; extraStyles?: string } = {}): Promise<boolean> {
  const blob = await renderHtmlToPdfBlob(bodyHtml, options);
  if (!blob) return false;
  triggerBrowserDownload(blob, safePdfName(filename));
  return true;
}

/**
 * Shares the generated PDF through the device's native share sheet (so the
 * customer's name reaches WhatsApp etc. as the real attached file name, and
 * the message text + PDF travel together as ONE action) when the browser
 * supports the Web Share API with files; otherwise falls back to a plain
 * download so the user can still attach the file by hand.
 */
export async function shareOrDownloadPdf(
  bodyHtml: string,
  filename: string,
  text: string,
  options: { isRtl?: boolean; extraStyles?: string } = {}
): Promise<"shared" | "downloaded" | "cancelled" | "failed"> {
  const blob = await renderHtmlToPdfBlob(bodyHtml, options);
  if (!blob) return "failed";

  try {
    const file = new File([blob], safePdfName(filename), { type: "application/pdf" });
    const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
    if (nav.canShare && nav.share && nav.canShare({ files: [file] })) {
      await nav.share({ files: [file], text });
      return "shared";
    }
  } catch (err: any) {
    if (err?.name === "AbortError") return "cancelled";
    // fall through to the download fallback below
  }

  triggerBrowserDownload(blob, safePdfName(filename));
  return "downloaded";
}
