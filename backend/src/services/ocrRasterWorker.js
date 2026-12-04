import { parentPort, workerData } from "node:worker_threads";

/**
 * Rasteriser for scanned PDFs.
 *
 * Runs only inside a worker thread owned by `ocrService`: the parent caps its
 * heap and terminates it on a deadline, exactly like the text-extraction
 * parser. Rendering is the same class of hostile workload as parsing (a page of
 * vector operators can describe an enormous canvas), so nothing here may write
 * files, spawn processes or touch the network — it returns PNG bytes and the
 * parent hands those to the OCR binary.
 */

console.log = () => {};
console.info = () => {};
console.debug = () => {};
console.warn = () => {};

const { buffer, maxPages, scale, maxPixelsPerPage } = workerData;

const rasterise = async () => {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const { createCanvas } = await import("@napi-rs/canvas");
  const { createRequire } = await import("node:module");
  const path = await import("node:path");
  const { pathToFileURL } = await import("node:url");

  // Base-14 fonts and CJK CMaps are shipped with pdfjs-dist. Without the font
  // data pdf.js silently paints nothing, which would make every scan look
  // blank, so they are resolved from the installed package rather than the
  // network or a user-supplied path.
  const require = createRequire(import.meta.url);
  const distRoot = path.dirname(require.resolve("pdfjs-dist/package.json"));
  const standardFontDataUrl = pathToFileURL(path.join(distRoot, "standard_fonts", path.sep)).href;
  const cMapUrl = pathToFileURL(path.join(distRoot, "cmaps", path.sep)).href;

  const task = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    // No script execution inside the document, no network font fetching, and
    // no console chatter driven by the file.
    isEvalSupported: false,
    disableFontFace: false,
    useSystemFonts: false,
    disableAutoFetch: true,
    disableStream: true,
    verbosity: 0,
    stopAtErrors: false,
    standardFontDataUrl,
    cMapUrl,
    cMapPacked: true
  });

  const document = await task.promise;
  const pageCount = document.numPages;
  const pages = [];

  try {
    const limit = Math.min(pageCount, maxPages);
    for (let pageNumber = 1; pageNumber <= limit; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const base = page.getViewport({ scale: 1 });
      // A page may declare any MediaBox at all. Clamp the scale so one page can
      // never ask for a canvas larger than the pixel budget.
      const rawArea = Math.max(1, base.width * base.height);
      const effectiveScale = Math.min(scale, Math.sqrt(maxPixelsPerPage / rawArea));
      const viewport = page.getViewport({ scale: effectiveScale });

      const width = Math.max(1, Math.ceil(viewport.width));
      const height = Math.max(1, Math.ceil(viewport.height));
      const canvas = createCanvas(width, height);
      const context = canvas.getContext("2d");
      // Scans are scanned on white paper; an unpainted canvas is transparent and
      // tesseract reads transparent regions as black.
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);

      await page.render({ canvasContext: context, viewport }).promise;
      const png = canvas.toBuffer("image/png");
      pages.push({ pageNumber, width, height, png: new Uint8Array(png) });

      page.cleanup();
    }
  } finally {
    await document.destroy().catch(() => {});
  }

  return { pages, pageCount };
};

try {
  const result = await rasterise();
  parentPort.postMessage({ ok: true, result });
} catch (error) {
  parentPort.postMessage({
    ok: false,
    error: {
      name: error?.name,
      code: error?.code,
      // Never forward the message: pdf.js quotes document content in it.
      message: String(error?.message || "rasterise failed").slice(0, 300)
    }
  });
}
