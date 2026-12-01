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
import html2pdf from "html2pdf.js";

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

    const blob: Blob = await html2pdf()
      .set({
        margin: PAGE_MARGIN_MM,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff", windowWidth: CONTENT_WIDTH_PX },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }
      })
      .from(root)
      .outputPdf("blob");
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
  triggerBrowserDownload(blob, filename);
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
    const file = new File([blob], filename, { type: "application/pdf" });
    const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
    if (nav.canShare && nav.share && nav.canShare({ files: [file] })) {
      await nav.share({ files: [file], text });
      return "shared";
    }
  } catch (err: any) {
    if (err?.name === "AbortError") return "cancelled";
    // fall through to the download fallback below
  }

  triggerBrowserDownload(blob, filename);
  return "downloaded";
}
