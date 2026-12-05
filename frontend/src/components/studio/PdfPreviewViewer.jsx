import { useEffect, useMemo, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Maximize2,
  Minimize2,
  RefreshCw,
  ZoomIn,
  ZoomOut
} from "lucide-react";

if (typeof window !== "undefined" && pdfjsLib?.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

const decodeBase64ToBytes = (base64) => {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

const normalizeToBytesAndBlob = async (file, base64) => {
  if (file instanceof Blob) {
    const buffer = await file.arrayBuffer();
    return { bytes: new Uint8Array(buffer), blob: file };
  }
  if (file instanceof Uint8Array) {
    return { bytes: file, blob: new Blob([file], { type: "application/pdf" }) };
  }
  if (file instanceof ArrayBuffer) {
    const bytes = new Uint8Array(file);
    return { bytes, blob: new Blob([bytes], { type: "application/pdf" }) };
  }
  if (typeof base64 === "string" && base64.trim()) {
    const bytes = decodeBase64ToBytes(base64.trim());
    return { bytes, blob: new Blob([bytes], { type: "application/pdf" }) };
  }
  return { bytes: null, blob: null };
};

export default function PdfPreviewViewer({
  file = null,
  base64 = "",
  title = "Compiled PDF",
  fileName = "resume.pdf",
  loading = false,
  statusMessage = "",
  error = "",
  onRetry = null,
  onDownload = null,
  onPageCountChange = null,
  compactToolbar = false,
  className = ""
}) {
  const containerRef = useRef(null);
  const pageRefs = useRef([]);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [fitMode, setFitMode] = useState("width");
  const [zoom, setZoom] = useState(1);
  const [containerSize, setContainerSize] = useState({ width: 640, height: 780 });
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState("");
  const [fullscreen, setFullscreen] = useState(false);
  const [activeBlob, setActiveBlob] = useState(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        setContainerSize({ width: rect.width, height: rect.height || 720 });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fullscreen]);

  useEffect(() => {
    let cancelled = false;
    let loadingTask = null;
    let loadedDoc = null;

    const loadPdf = async () => {
      if (!file && !base64) {
        setPdfDoc(null);
        setNumPages(0);
        setActiveBlob(null);
        setRenderError("");
        return;
      }

      setRendering(true);
      setRenderError("");
      try {
        const { bytes, blob } = await normalizeToBytesAndBlob(file, base64);
        if (cancelled) return;
        setActiveBlob(blob);

        if (!bytes || bytes.length < 5) {
          setPdfDoc(null);
          setNumPages(0);
          return;
        }

        loadingTask = pdfjsLib.getDocument({ data: bytes });
        loadedDoc = await loadingTask.promise;
        if (cancelled) {
          loadedDoc.destroy?.();
          return;
        }

        setPdfDoc(loadedDoc);
        setNumPages(loadedDoc.numPages || 1);
        setCurrentPage(1);
        onPageCountChange?.(loadedDoc.numPages || 1);
      } catch (err) {
        if (!cancelled) {
          setPdfDoc(null);
          setNumPages(0);
          setRenderError(err?.message || "Unable to render PDF document.");
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    };

    loadPdf();

    return () => {
      cancelled = true;
      loadingTask?.destroy?.();
      loadedDoc?.destroy?.();
    };
  }, [file, base64, onPageCountChange]);

  useEffect(() => {
    if (!pdfDoc || !numPages) return undefined;
    let cancelled = false;
    const activeTasks = [];

    const renderAllPages = async () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const availableWidth = Math.max(220, containerSize.width - 64);
      const availableHeight = Math.max(320, containerSize.height - 48);

      for (let pageNumber = 1; pageNumber <= numPages; pageNumber += 1) {
        if (cancelled) return;
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        let cssScale = zoom;
        if (fitMode === "width") {
          cssScale = (availableWidth / baseViewport.width) * zoom;
        } else if (fitMode === "page") {
          const widthScale = availableWidth / baseViewport.width;
          const heightScale = availableHeight / baseViewport.height;
          cssScale = Math.min(widthScale, heightScale) * zoom;
        }
        cssScale = Math.max(0.45, Math.min(3.0, cssScale));

        const viewport = page.getViewport({ scale: cssScale });
        const canvas = pageRefs.current[pageNumber - 1];
        if (!canvas) continue;

        const ctx = canvas.getContext("2d");
        if (!ctx) continue;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const renderContext = {
          canvasContext: ctx,
          viewport,
          transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined
        };

        const renderTask = page.render(renderContext);
        activeTasks.push(renderTask);
        try {
          await renderTask.promise;
        } catch (err) {
          if (err?.name !== "RenderingCancelledException" && !cancelled) {
            setRenderError("PDF canvas rendering interrupted.");
          }
        }
        page.cleanup?.();
      }
    };

    renderAllPages();

    return () => {
      cancelled = true;
      for (const task of activeTasks) {
        try {
          task.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [pdfDoc, numPages, fitMode, zoom, containerSize]);

  const effectiveZoomLabel = useMemo(() => `${Math.round(zoom * 100)}%`, [zoom]);

  const scrollToPage = (nextPage) => {
    const clamped = Math.max(1, Math.min(numPages || 1, nextPage));
    setCurrentPage(clamped);
    const canvas = pageRefs.current[clamped - 1];
    canvas?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleOpenNewTab = () => {
    if (!activeBlob) return;
    const url = URL.createObjectURL(activeBlob);
    window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  const handleDownload = () => {
    if (onDownload) {
      onDownload();
      return;
    }
    if (!activeBlob) return;
    const url = URL.createObjectURL(activeBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-2xl border border-slate-800/80 bg-[#0B1120] ${
        fullscreen ? "fixed inset-3 z-50 shadow-2xl" : "h-full"
      } ${className}`}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#111827]/90 px-3 py-2 text-xs text-slate-200">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
          <span className="truncate font-semibold">{title}</span>
          {numPages > 0 && (
            <div className="ml-1 flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/70 px-1.5 py-0.5">
              <button
                type="button"
                onClick={() => scrollToPage(currentPage - 1)}
                disabled={currentPage <= 1}
                aria-label="Previous PDF page"
                className="rounded p-0.5 hover:bg-white/10 disabled:opacity-35"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-1 font-mono text-[11px] tabular-nums">
                {currentPage} / {numPages}
              </span>
              <button
                type="button"
                onClick={() => scrollToPage(currentPage + 1)}
                disabled={currentPage >= numPages}
                aria-label="Next PDF page"
                className="rounded p-0.5 hover:bg-white/10 disabled:opacity-35"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setFitMode("width");
              setZoom(1);
            }}
            className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
              fitMode === "width" && zoom === 1
                ? "bg-blue-600/25 text-cyan-300 ring-1 ring-cyan-400/35"
                : "border border-slate-700/80 text-slate-300 hover:bg-white/5"
            }`}
          >
            Fit Width
          </button>
          {!compactToolbar && (
            <button
              type="button"
              onClick={() => {
                setFitMode("page");
                setZoom(1);
              }}
              className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                fitMode === "page" && zoom === 1
                  ? "bg-blue-600/25 text-cyan-300 ring-1 ring-cyan-400/35"
                  : "border border-slate-700/80 text-slate-300 hover:bg-white/5"
              }`}
            >
              Fit Page
            </button>
          )}

          <div className="flex items-center rounded-lg border border-slate-700/80 bg-slate-900/70">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out"
              className="p-1 text-slate-300 hover:bg-white/5"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="px-1.5 font-mono text-[11px] tabular-nums">{effectiveZoomLabel}</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.0, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in"
              className="p-1 text-slate-300 hover:bg-white/5"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          {activeBlob && (
            <>
              <button
                type="button"
                onClick={handleOpenNewTab}
                title="Open PDF in new browser tab"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 px-2 py-1 text-[11px] text-slate-200 hover:bg-white/5"
              >
                <ExternalLink className="h-3 w-3" />
                <span className="hidden sm:inline">New Tab</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                title="Download PDF"
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600/25 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 ring-1 ring-cyan-400/35 hover:bg-blue-600/35"
              >
                <Download className="h-3 w-3" />
                <span className="hidden sm:inline">Download</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setFullscreen((prev) => !prev)}
            aria-label={fullscreen ? "Exit PDF fullscreen" : "Fullscreen PDF"}
            className="rounded-lg border border-slate-700/80 p-1 text-slate-300 hover:bg-white/5"
          >
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Status banner when compiling over an existing PDF */}
      {(loading || rendering) && (
        <div className="flex items-center gap-2 border-b border-cyan-500/20 bg-cyan-500/10 px-3 py-1.5 text-xs text-cyan-200">
          <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
          <span>{statusMessage || (loading ? "Compiling typeset PDF..." : "Rendering PDF pages...")}</span>
        </div>
      )}

      {/* Viewport */}
      <div ref={containerRef} className="relative flex-1 overflow-auto bg-[#0F172A] p-4 sm:p-6">
        {(error || renderError) && !pdfDoc ? (
          <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center text-sm text-rose-100">
            <AlertTriangle className="h-8 w-8 text-rose-400" />
            <p className="mt-3 font-semibold">PDF Preview Unavailable</p>
            <p className="mt-1 text-xs text-rose-200/85">{error || renderError}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/20 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-500/30"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Retry Compilation
              </button>
            )}
          </div>
        ) : !pdfDoc && (loading || rendering) ? (
          <div className="mx-auto max-w-[600px] space-y-4">
            <div className="skeleton aspect-[1/1.29] w-full rounded-xl" />
          </div>
        ) : !pdfDoc ? (
          <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 p-8 text-center">
            <FileText className="h-9 w-9 text-slate-500" />
            <p className="mt-3 text-sm font-semibold text-slate-200">No Compiled PDF Yet</p>
            <p className="mt-1 text-xs text-slate-400">
              Click <span className="font-semibold text-cyan-300">Compile PDF</span> to typeset a real vector PDF with selectable text, or switch to Draft Preview while editing.
            </p>
            {onRetry && (
              <button type="button" onClick={onRetry} className="btn-glow mt-4 text-xs">
                Compile PDF Now
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-5">
            {Array.from({ length: numPages }, (_, idx) => (
              <div
                key={`pdf-page-${idx + 1}`}
                className="relative max-w-full overflow-hidden rounded-sm bg-white shadow-[0_18px_50px_rgba(2,6,23,0.65)] ring-1 ring-slate-200/20"
              >
                <canvas
                  ref={(el) => {
                    pageRefs.current[idx] = el;
                  }}
                  aria-label={`Resume PDF page ${idx + 1}`}
                  className="block max-w-full h-auto"
                />
                <span className="pointer-events-none absolute bottom-2 right-2 rounded bg-slate-900/75 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                  Page {idx + 1}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
