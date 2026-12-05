import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  FileCheck2,
  FileText,
  FileUp,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  X
} from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { api } from "../../api/client";
import PdfPreviewViewer from "./PdfPreviewViewer";

const MAX_BYTES = 8 * 1024 * 1024;

const cleanTitleFromFile = (name = "") =>
  String(name)
    .replace(/\.(pdf|docx)$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 90) || "Imported Resume";

export default function ResumeImportModal({
  open = true,
  embedded = false,
  onClose = null,
  resumes = [],
  activeResumeId = "",
  onImported = null
}) {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [mode, setMode] = useState("create");
  const [targetResumeId, setTargetResumeId] = useState(activeResumeId || "");
  const [customTitle, setCustomTitle] = useState("");
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorBanner, setErrorBanner] = useState(null);
  const [parsedResume, setParsedResume] = useState(null);
  const [inspectTab, setInspectTab] = useState("fields");

  useEffect(() => {
    if (!resumes.length) {
      setMode("create");
      setTargetResumeId("");
      return;
    }
    if (!targetResumeId || !resumes.some((r) => r._id === targetResumeId)) {
      setTargetResumeId(activeResumeId || resumes[0]._id);
    }
  }, [resumes, activeResumeId, targetResumeId]);

  const targetResume = useMemo(
    () => resumes.find((item) => item._id === targetResumeId) || null,
    [resumes, targetResumeId]
  );

  const isPdfFile = Boolean(
    selectedFile &&
      (selectedFile.type === "application/pdf" || /\.pdf$/i.test(selectedFile.name || ""))
  );

  if (!embedded && !open) return null;

  const validateAndSelectFile = (file) => {
    setErrorBanner(null);
    if (!file) return;
    const isAllowed =
      file.type === "application/pdf" ||
      file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      /\.(pdf|docx)$/i.test(file.name || "");

    if (!isAllowed) {
      setErrorBanner({
        title: "Unsupported file format",
        detail: "Please select a .pdf or .docx resume file."
      });
      return;
    }
    if (file.size === 0) {
      setErrorBanner({
        title: "Empty file",
        detail: "The selected file contains 0 bytes. Export a fresh PDF or DOCX and try again."
      });
      return;
    }
    if (file.size > MAX_BYTES) {
      setErrorBanner({
        title: "File exceeds 8 MB limit",
        detail: `Selected file is ${(file.size / (1024 * 1024)).toFixed(1)} MB. Please compress or export a text PDF under 8 MB.`
      });
      return;
    }

    setSelectedFile(file);
    setParsedResume(null);
    if (!customTitle.trim()) {
      setCustomTitle(cleanTitleFromFile(file.name));
    }
    if (/\.pdf$/i.test(file.name || "")) {
      setInspectTab("pdf");
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error("Select a PDF or DOCX file first");
      return;
    }
    if (mode !== "create" && !targetResumeId) {
      toast.error("Select a target resume");
      return;
    }
    if (mode === "replace" && !confirmOverwrite) {
      toast.error("Please confirm replacing existing resume fields");
      return;
    }

    const payload = new FormData();
    payload.append("resume", selectedFile);
    payload.append("mode", mode);
    if (mode === "create") {
      payload.append("title", customTitle.trim() || cleanTitleFromFile(selectedFile.name));
    } else if (targetResumeId) {
      payload.append("resumeId", targetResumeId);
    }

    setUploading(true);
    setProgress(15);
    setErrorBanner(null);
    try {
      const { data } = await api.post("/resumes/upload", payload, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 65000,
        onUploadProgress: (evt) => {
          if (evt.total) {
            setProgress(Math.min(92, Math.round((evt.loaded / evt.total) * 100)));
          }
        }
      });
      setProgress(100);
      const imported = data?.resume;
      if (imported?._id) {
        setParsedResume(imported);
        setInspectTab("fields");
        toast.success(
          mode === "create"
            ? "Imported into a brand-new resume"
            : mode === "replace"
            ? "Replaced fields (snapshot saved)"
            : "Merged fields safely (snapshot saved)"
        );
        onImported?.(imported, { mode, originalFile: selectedFile });
      }
    } catch (err) {
      const code = err?.response?.data?.code;
      const serverMsg = err?.response?.data?.message;
      let title = "Upload could not be completed";
      let detail = serverMsg || "Verify the file is valid and try again.";

      if (code === "OCR_DISABLED" || err?.response?.status === 503) {
        title = "Scanned PDF OCR is unavailable on this host";
        detail =
          serverMsg ||
          "This file appears to be an image-only scan, and server OCR is disabled. Export a text-based PDF/DOCX or copy your text manually into Resume Studio.";
      } else if (code === "DOCUMENT_NO_TEXT") {
        title = "No selectable text found";
        detail = serverMsg;
      } else if (code === "DOCUMENT_TOO_LARGE" || err?.response?.status === 413) {
        title = "Document too large";
        detail = serverMsg || "Maximum upload size is 8 MB.";
      }
      setErrorBanner({ title, detail, code });
      toast.error(title);
    } finally {
      setUploading(false);
    }
  };

  const handleCopyText = async () => {
    if (!parsedResume?.parsedText) return;
    try {
      await navigator.clipboard.writeText(parsedResume.parsedText);
      toast.success("Extracted text copied");
    } catch {
      toast.error("Unable to copy to clipboard");
    }
  };

  const innerContent = (
    <div className="space-y-5">
      {/* Header for modal mode */}
      {!embedded && (
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-400">
              Safe Document Import
            </p>
            <h2 className="mt-1 text-xl font-bold text-white">Upload PDF or DOCX Resume</h2>
            <p className="mt-1 text-xs text-slate-400">
              Your existing resumes stay safe. Inspect the original PDF, extracted fields, and choose Create, Replace, or Merge explicitly.
            </p>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close import dialog"
              className="rounded-xl border border-slate-700 p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Import Destination Strategy */}
      <div className="rounded-2xl border border-slate-800 bg-[#0F172A]/80 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Import Destination
          </span>
          {resumes.length > 0 && (
            <span className="text-[11px] text-slate-400">
              Defaults to creating a new resume so existing versions are never overwritten silently.
            </span>
          )}
        </div>

        <div className={`grid gap-2.5 ${resumes.length > 0 ? "sm:grid-cols-3" : "grid-cols-1"}`}>
          <button
            type="button"
            onClick={() => {
              setMode("create");
              setConfirmOverwrite(false);
            }}
            className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
              mode === "create"
                ? "border-cyan-400/60 bg-blue-600/15 text-white"
                : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700"
            }`}
          >
            <Plus className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
            <div>
              <p className="text-xs font-bold">Create New Resume</p>
              <p className="mt-0.5 text-[11px] text-slate-400">Adds a fresh record without touching existing resumes.</p>
            </div>
          </button>

          {resumes.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => {
                  setMode("merge");
                  setConfirmOverwrite(false);
                }}
                className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                  mode === "merge"
                    ? "border-cyan-400/60 bg-blue-600/15 text-white"
                    : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700"
                }`}
              >
                <Layers className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <div>
                  <p className="text-xs font-bold">Merge Missing Fields</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">Keeps filled sections, unions skills, snapshots first.</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode("replace")}
                className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                  mode === "replace"
                    ? "border-amber-400/70 bg-amber-500/15 text-white"
                    : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700"
                }`}
              >
                <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <p className="text-xs font-bold">Replace Target Fields</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">Saves an automatic backup version before overwriting.</p>
                </div>
              </button>
            </>
          )}
        </div>

        {mode === "create" ? (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">New Resume Title</label>
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="e.g., Backend Engineer — Imported PDF"
              className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs text-white"
            />
          </div>
        ) : (
          <div className="space-y-2.5">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Target Resume</label>
              <select
                value={targetResumeId}
                onChange={(e) => setTargetResumeId(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs text-white"
              >
                {resumes.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.title || "Untitled Resume"}
                  </option>
                ))}
              </select>
            </div>
            {mode === "replace" && (
              <label className="flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-100 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmOverwrite}
                  onChange={(e) => setConfirmOverwrite(e.target.checked)}
                  className="mt-0.5 h-4 w-4 w-auto rounded"
                />
                <span>
                  Confirm replacing structured fields in{" "}
                  <strong>{targetResume?.title || "selected resume"}</strong>. A backup snapshot will be saved automatically in Version History.
                </span>
              </label>
            )}
          </div>
        )}
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          validateAndSelectFile(e.dataTransfer.files?.[0]);
        }}
        className={`rounded-2xl border-2 border-dashed p-6 text-center transition ${
          isDragging
            ? "border-cyan-400 bg-cyan-500/10"
            : "border-slate-700 bg-slate-900/40 hover:border-slate-600"
        }`}
      >
        <FileUp className="mx-auto h-8 w-8 text-cyan-400" />
        <p className="mt-2.5 text-sm font-semibold text-white">
          {selectedFile ? selectedFile.name : "Drag and drop a PDF or DOCX resume"}
        </p>
        <p className="mt-1 text-xs text-slate-400">
          {selectedFile
            ? `${(selectedFile.size / 1024).toFixed(1)} KB · Original stays private in browser session`
            : "Supports PDF (text layer or OCR) and DOCX up to 8 MB"}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700 disabled:opacity-50"
          >
            {selectedFile ? "Choose Different File" : "Choose File"}
          </button>
          {selectedFile && (
            <button
              type="button"
              onClick={handleUpload}
              disabled={uploading || (mode === "replace" && !confirmOverwrite)}
              className="btn-glow inline-flex items-center gap-2 px-4 py-2 text-xs disabled:opacity-50"
            >
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              {uploading ? `Extracting (${progress}%)` : "Upload & Extract Resume"}
            </button>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept="application/pdf,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={(e) => validateAndSelectFile(e.target.files?.[0])}
        />
        {uploading && (
          <div className="mx-auto mt-4 max-w-sm">
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
              <div className="h-full bg-cyan-400 transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}
      </div>

      {/* Error Recovery */}
      {errorBanner && (
        <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 text-xs text-rose-100">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <div className="space-y-1.5">
              <p className="font-semibold text-rose-200">{errorBanner.title}</p>
              <p className="text-rose-100/85">{errorBanner.detail}</p>
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  navigate("/builder");
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 font-semibold text-white hover:bg-rose-500/30"
              >
                Open Studio for Manual Entry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inspection Viewer: Original PDF vs Extracted Fields vs Raw Text */}
      {(selectedFile || parsedResume) && (
        <div className="rounded-2xl border border-slate-800 bg-[#0F172A]/80 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              {isPdfFile && (
                <button
                  type="button"
                  onClick={() => setInspectTab("pdf")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    inspectTab === "pdf"
                      ? "bg-blue-600/25 text-cyan-200 ring-1 ring-cyan-400/35"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Original PDF
                </button>
              )}
              {parsedResume && (
                <>
                  <button
                    type="button"
                    onClick={() => setInspectTab("fields")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      inspectTab === "fields"
                        ? "bg-blue-600/25 text-cyan-200 ring-1 ring-cyan-400/35"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Extracted Fields
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectTab("raw")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      inspectTab === "raw"
                        ? "bg-blue-600/25 text-cyan-200 ring-1 ring-cyan-400/35"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Raw Extracted Text
                  </button>
                </>
              )}
            </div>

            {parsedResume && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200">
                <CheckCircle2 className="h-3 w-3" />
                {parsedResume.parsedTextSource === "ocr" ? "OCR Extracted (Verify Fields)" : "Document Text Layer"}
              </span>
            )}
          </div>

          {inspectTab === "pdf" && isPdfFile && (
            <div className="h-[420px]">
              <PdfPreviewViewer
                file={selectedFile}
                title={`Original Upload: ${selectedFile.name}`}
                fileName={selectedFile.name}
                compactToolbar
              />
            </div>
          )}

          {inspectTab === "fields" && parsedResume && (
            <div className="p-4 space-y-4 text-xs">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">Name / Title</span>
                  <p className="mt-1 font-semibold text-white">{parsedResume.fullName || parsedResume.title || "—"}</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">Email</span>
                  <p className="mt-1 font-semibold text-white">{parsedResume.email || "Not detected"}</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">Phone</span>
                  <p className="mt-1 font-semibold text-white">{parsedResume.phone || "Not detected"}</p>
                </div>
              </div>

              {parsedResume.summary && (
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">Detected Summary</span>
                  <p className="mt-1 text-slate-200 leading-relaxed">{parsedResume.summary}</p>
                </div>
              )}

              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                <span className="text-[10px] uppercase tracking-wider text-slate-400">
                  Detected Skills ({parsedResume.skills?.length || 0})
                </span>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {parsedResume.skills?.length ? (
                    parsedResume.skills.map((skill) => (
                      <span key={skill} className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] text-cyan-200">
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-400">No canonical skills extracted automatically — add them in the editor.</span>
                  )}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3 text-[11px]">
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <p className="text-slate-400">Experience items</p>
                  <p className="mt-1 text-base font-bold text-white">{parsedResume.experience?.length || 0}</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <p className="text-slate-400">Education items</p>
                  <p className="mt-1 text-base font-bold text-white">{parsedResume.education?.length || 0}</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <p className="text-slate-400">Project items</p>
                  <p className="mt-1 text-base font-bold text-white">{parsedResume.projects?.length || 0}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose?.();
                    navigate(`/builder?resumeId=${parsedResume._id}`);
                  }}
                  className="btn-glow inline-flex items-center gap-1.5 text-xs"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Edit in Resume Studio
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose?.();
                    navigate(`/ats?resumeId=${parsedResume._id}`);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700"
                >
                  <FileCheck2 className="h-3.5 w-3.5 text-cyan-400" />
                  Run ATS Analysis
                </button>
              </div>
            </div>
          )}

          {inspectTab === "raw" && parsedResume && (
            <div className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Extracted plain text ({parsedResume.parsedText?.length || 0} chars)</span>
                <button
                  type="button"
                  onClick={handleCopyText}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/5"
                >
                  <ClipboardCopy className="h-3.5 w-3.5" /> Copy Text
                </button>
              </div>
              <pre className="max-h-64 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-300 whitespace-pre-wrap">
                {parsedResume.parsedText || "No extracted text recorded."}
              </pre>
            </div>
          )}
        </div>
      )}

      {!isPdfFile && selectedFile && !parsedResume && !errorBanner && (
        <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-xs text-slate-300">
          <AlertTriangle className="h-4 w-4 text-amber-400" />
          <span>DOCX files are parsed server-side on upload. Click &ldquo;Upload &amp; Extract Resume&rdquo; above to inspect extracted fields.</span>
        </div>
      )}
    </div>
  );

  if (embedded) return innerContent;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 sm:p-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Import PDF or DOCX Resume"
    >
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-800 bg-[#111827] p-5 sm:p-6 shadow-2xl">
        {innerContent}
      </div>
    </div>
  );
}
