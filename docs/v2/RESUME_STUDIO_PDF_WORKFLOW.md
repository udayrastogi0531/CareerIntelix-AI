# Resume Studio, Safe Upload & Real PDF Preview Architecture (V2.1 Upgrade)

**Date:** 2026-12-05
**Repository:** `CareerIntelix-AI` (`main`)

## 1. Overleaf-Style Dual-Pane Resume Studio (`/builder`)

- **Default Split Layout:** Resizable full-width, full-height dual-pane workspace (`42%` Form Editor / `58%` Real PDF Preview on `>=1024px` screens) with persisted ratio in `localStorage` (`careerintelix_studio_split_pct`) and keyboard-accessible vertical separator (`30%–65%`).
- **Layout Modes:** Users can switch seamlessly between `Split`, `Editor only`, and `PDF only`, or switch mobile/tablet views via dedicated `Editor`, `PDF Preview`, and `ATS & AI` tabs without horizontal scrolling.
- **Sticky Studio Toolbar:** Consolidates resume switcher, `New`, `Upload PDF / DOCX`, autosave status, live honest completeness badge (`0% · Empty` when blank — fixing the false `18%` baseline), `Design` drawer toggle, `Undo` / `Redo`, `Versions` history diff/restore, `Save`, `Compile PDF`, and `Download PDF`.
- **Two Distinct Preview & Export Tiers:**
  1. **Compiled PDF (Primary):** Calls `POST /api/latex/compile` (Tectonic sandboxed LaTeX compiler) and renders the actual PDF Blob via `PdfPreviewViewer` (`pdfjs-dist` v6.5.438 multi-page HiDPI `<canvas>`). Previewed PDF matches the downloaded PDF byte-for-byte with selectable vector text.
  2. **Draft Preview:** Instant live HTML draft paper approximation (`DraftResumePaper`) clearly labeled as an HTML layout approximation while editing.
- **Design & Typography Drawer (`TemplateDesignDrawer`):** Supports template engine selection (`ats-classic`, `modern-teal`, `compact-one-page`), paper size (`letterpaper`, `a4paper`), font size (`10pt`, `11pt`, `12pt`), margins, line spacing, section spacing, accent hex color, and accessible section reordering (`SortableSectionList`), persisted per resume in `designSettings`.

## 2. Safe Document Upload & Non-Destructive Import Workflow (`/resume-upload` & Studio Modal)

- **No Silent Overwrites:** `POST /api/resumes/upload` no longer falls back silently to `resumes[0]._id`. When `mode` is omitted without `resumeId`, or when `mode === "create"`, the backend always creates a new `Resume` record only after parsing succeeds.
- **Explicit Destination Choices (`ResumeImportModal`):**
  1. **Create New Resume (Default):** Assigns a cleaned or user-supplied title and leaves all existing resumes untouched.
  2. **Merge Missing Fields:** Requires explicit target selection, snapshots the target resume into `ResumeVersion` (`reason: "import"`, `"Before PDF merge"`) before modification, fills empty structured sections, and unions skills cleanly.
  3. **Replace Target Fields:** Requires explicit target selection plus checkbox confirmation in UI, snapshots the target resume (`"Before PDF replace"`) before replacing extracted sections.
- **Pre- & Post-Upload Inspection:** Keeps original PDF bytes private in browser session state for local preview in `PdfPreviewViewer` (`Original PDF` tab), alongside `Extracted Fields` (showing OCR vs Document Text Layer provenance) and `Raw Extracted Text`.

## 3. Genuine Multi-Page PDF Rendering (`PdfPreviewViewer` + `pdfjs-dist`)

- Replaces iframe-based PDF viewing and `html2canvas + jsPDF` rasterization in Resume Studio and LaTeX Studio (`/latex`) with `pdfjs-dist` + Vite static worker (`pdfjs-dist/build/pdf.worker.min.mjs?url`).
- Supports `Fit Width`, `Fit Page`, `60%–200%` zoom, page pagination (`Prev` / `Next` + `Page X / Y`), `New Tab`, `Download`, and fullscreen expansion on both desktop and mobile viewports without external CDN requests.
- Revokes all temporary `blob:` URLs cleanly and preserves the last valid compiled PDF beneath error alerts on LaTeX syntax failures.

## 4. Cold-Start Resilience for Isolated LaTeX Compiler (`careerintelix-latex`)

- Added `GET /api/latex/health` backed by `probeRemoteCompilerHealth()` (`GET /healthz` on the isolated Tectonic service).
- `compileWithRemoteService()` automatically detects transport / `502` / `503` / `504` sleep gateway responses (without masking compiler validation `4xx` or `LATEX_TIMEOUT` codes), wakes `/healthz`, and performs a single clean retry while the Studio displays staged status messages.
