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

export async function downloadHtmlAsPdf(bodyHtml: string, filename: string, options: { isRtl?: boolean; extraStyles?: string } = {}): Promise<boolean> {
  const { isRtl = true, extraStyles = "" } = options;

  const existingFrame = document.getElementById("barq-pdf-export-frame");
  if (existingFrame) existingFrame.remove();

  const frame = document.createElement("iframe");
  frame.id = "barq-pdf-export-frame";
  frame.style.position = "fixed";
  frame.style.left = "0";
  frame.style.top = "0";
  frame.style.width = "820px";
  frame.style.height = "1131px"; // ~A4 ratio at the render width
  frame.style.border = "none";
  frame.style.opacity = "0";
  frame.style.pointerEvents = "none";
  frame.style.zIndex = "-10000";
  document.body.appendChild(frame);

  try {
    const frameDoc = frame.contentWindow?.document;
    if (!frameDoc) return false;

    frameDoc.open();
    frameDoc.write(`<!DOCTYPE html>
<html lang="${isRtl ? "ar" : "en"}" dir="${isRtl ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #ffffff; width: 780px; }
  body, div, p, span, table, td, th, h1, h2, h3 { font-family: Tahoma, Arial, sans-serif; color: #1e293b; }
  #pdf-root { padding: 20px; background: #ffffff; }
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
    if (!root) return false;

    await html2pdf()
      .set({
        margin: 10,
        filename,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff" },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }
      })
      .from(root)
      .save();
    return true;
  } catch (err) {
    console.error("[pdfExport] Failed to generate PDF:", err);
    return false;
  } finally {
    setTimeout(() => {
      try { frame.remove(); } catch (_) {}
    }, 500);
  }
}
