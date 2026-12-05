import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  Award,
  Briefcase,
  Code2,
  Columns2,
  Eye,
  FileCode2,
  FileDown,
  FileText,
  FileUp,
  FolderGit2,
  GraduationCap,
  History,
  Layers,
  Loader2,
  PanelLeft,
  PanelRight,
  Plus,
  RefreshCw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Undo2,
  Redo2,
  UserCheck
} from "lucide-react";
import { api } from "../api/client";
import ErrorBanner from "../components/ErrorBanner";
import Skeleton from "../components/Skeleton";
import DraftResumePaper from "../components/studio/DraftResumePaper";
import PdfPreviewViewer from "../components/studio/PdfPreviewViewer";
import ResumeImportModal from "../components/studio/ResumeImportModal";
import StudioDiagnosticsRail from "../components/studio/StudioDiagnosticsRail";
import TemplateDesignDrawer from "../components/studio/TemplateDesignDrawer";
import VersionCompareModal from "../components/studio/VersionCompareModal";
import { estimateStudioDiagnostics } from "../utils/localAtsEstimator";

const initialExperience = { company: "", role: "", startDate: "", endDate: "", description: "" };
const initialEducation = { institution: "", degree: "", fieldOfStudy: "", graduationYear: "" };
const initialProject = { name: "", description: "", technologies: "" };
const initialCertification = { credential: "", issuer: "", issueDate: "", expirationDate: "" };
const initialLink = { label: "", url: "" };
const initialAchievement = { title: "", description: "", date: "" };
const initialPublication = { title: "", publisher: "", date: "", link: "" };
const initialVolunteer = { organization: "", role: "", date: "", description: "" };
const initialHackathon = { name: "", project: "", date: "", award: "" };
const initialLanguage = { name: "", level: "" };
const initialAward = { title: "", issuer: "", date: "" };

const toneOptions = ["Professional", "FAANG-ready", "Startup-focused", "Fresher", "Executive"];
const SPLIT_STORAGE_KEY = "careerintelix_studio_split_pct";
const DRAFT_STORAGE_KEY = "resume_builder_draft";

const EDITOR_TABS = [
  { key: "basic", label: "Basics", Icon: UserCheck },
  { key: "skills", label: "Summary & Skills", Icon: Code2 },
  { key: "experience", label: "Experience", Icon: Briefcase },
  { key: "projects", label: "Projects", Icon: FolderGit2 },
  { key: "education", label: "Education", Icon: GraduationCap },
  { key: "more", label: "More Sections", Icon: Award }
];

const DEFAULT_SECTION_ORDER = [
  "summary",
  "skills",
  "experience",
  "projects",
  "education",
  "certifications",
  "achievements"
];

const DEFAULT_DESIGN_SETTINGS = {
  paperSize: "letterpaper",
  fontSize: "11pt",
  margin: "0.7in",
  lineSpacing: "normal",
  sectionSpacing: "3pt",
  accentColor: ""
};

const normalizeTemplateId = (id) => {
  if (id === "modern") return "modern-teal";
  if (id === "classic") return "ats-classic";
  if (id === "minimal") return "compact-one-page";
  if (["ats-classic", "modern-teal", "compact-one-page"].includes(id)) return id;
  return "ats-classic";
};

const emptyFormState = () => ({
  title: "",
  fullName: "",
  email: "",
  phone: "",
  summary: "",
  skills: "",
  experience: [{ ...initialExperience }],
  education: [{ ...initialEducation }],
  projects: [{ ...initialProject }],
  certifications: [{ ...initialCertification }],
  links: [{ ...initialLink }],
  achievements: [{ ...initialAchievement }],
  publications: [{ ...initialPublication }],
  volunteer: [{ ...initialVolunteer }],
  hackathons: [{ ...initialHackathon }],
  languages: [{ ...initialLanguage }],
  awards: [{ ...initialAward }]
});

const base64ToPdfBlob = (base64) => {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: "application/pdf" });
};

export default function ResumeBuilderPage() {
  const [searchParams] = useSearchParams();
  const [resumes, setResumes] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(true);
  const [deletingResumeId, setDeletingResumeId] = useState("");
  const [editingResumeId, setEditingResumeId] = useState("");
  const [error, setError] = useState("");

  // Form & editing history
  const [form, setForm] = useState(emptyFormState);
  const [template, setTemplate] = useState("ats-classic");
  const [designSettings, setDesignSettings] = useState(DEFAULT_DESIGN_SETTINGS);
  const [sectionOrder, setSectionOrder] = useState(DEFAULT_SECTION_ORDER);
  const [activeTab, setActiveTab] = useState("basic");
  const [moreSubTab, setMoreSubTab] = useState("certifications");
  const [rewriteTone, setRewriteTone] = useState("Professional");
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [autosaveStatus, setAutosaveStatus] = useState("Saved");

  // Layout & Drawers
  const [layoutMode, setLayoutMode] = useState("split"); // "split" | "editor" | "pdf"
  const [previewKind, setPreviewKind] = useState("compiled"); // "compiled" | "draft"
  const [mobilePane, setMobilePane] = useState("edit"); // "edit" | "preview" | "diagnostics"
  const [splitPct, setSplitPct] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(SPLIT_STORAGE_KEY));
      if (Number.isFinite(saved) && saved >= 30 && saved <= 65) return saved;
    } catch {
      // ignore
    }
    return 42;
  });
  const [designDrawerOpen, setDesignDrawerOpen] = useState(false);
  const [diagnosticsDrawerOpen, setDiagnosticsDrawerOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  // Diagnostics & Job Tailoring
  const [quickJobDescription, setQuickJobDescription] = useState("");

  // Real PDF Compilation state
  const [compiledPdfBlob, setCompiledPdfBlob] = useState(null);
  const [compiledPageCount, setCompiledPageCount] = useState(0);
  const [compileDurationMs, setCompileDurationMs] = useState(0);
  const [compilingPdf, setCompilingPdf] = useState(false);
  const [compileStatusMessage, setCompileStatusMessage] = useState("");
  const [compileError, setCompileError] = useState("");
  const [compiledSourceTex, setCompiledSourceTex] = useState("");

  const splitContainerRef = useRef(null);
  const draggingSplitRef = useRef(false);
  const autosaveTimerRef = useRef(null);

  const diagnostics = useMemo(
    () => estimateStudioDiagnostics(form, quickJobDescription),
    [form, quickJobDescription]
  );

  const hydrateFormFromResume = useCallback((resume) => {
    if (!resume) return;
    setTemplate(normalizeTemplateId(resume.templateId));
    setSectionOrder(
      Array.isArray(resume.sectionOrder) && resume.sectionOrder.length
        ? resume.sectionOrder
        : DEFAULT_SECTION_ORDER
    );
    setDesignSettings({
      ...DEFAULT_DESIGN_SETTINGS,
      ...(resume.designSettings || {})
    });
    setUndoStack([]);
    setRedoStack([]);
    setForm({
      title: resume.title || "",
      fullName: resume.fullName || "",
      email: resume.email || "",
      phone: resume.phone || "",
      summary: resume.summary || "",
      skills: Array.isArray(resume.skills) ? resume.skills.join(", ") : "",
      experience:
        Array.isArray(resume.experience) && resume.experience.length
          ? resume.experience
          : [{ ...initialExperience }],
      education:
        Array.isArray(resume.education) && resume.education.length
          ? resume.education
          : [{ ...initialEducation }],
      projects:
        Array.isArray(resume.projects) && resume.projects.length
          ? resume.projects.map((item) => ({
              ...item,
              technologies: Array.isArray(item.technologies)
                ? item.technologies.join(", ")
                : item.technologies || ""
            }))
          : [{ ...initialProject }],
      certifications:
        Array.isArray(resume.certifications) && resume.certifications.length
          ? resume.certifications
          : [{ ...initialCertification }],
      links:
        Array.isArray(resume.links) && resume.links.length ? resume.links : [{ ...initialLink }],
      achievements:
        Array.isArray(resume.achievements) && resume.achievements.length
          ? resume.achievements
          : [{ ...initialAchievement }],
      publications:
        Array.isArray(resume.publications) && resume.publications.length
          ? resume.publications
          : [{ ...initialPublication }],
      volunteer:
        Array.isArray(resume.volunteer) && resume.volunteer.length
          ? resume.volunteer
          : [{ ...initialVolunteer }],
      hackathons:
        Array.isArray(resume.hackathons) && resume.hackathons.length
          ? resume.hackathons
          : [{ ...initialHackathon }],
      languages:
        Array.isArray(resume.languages) && resume.languages.length
          ? resume.languages
          : [{ ...initialLanguage }],
      awards:
        Array.isArray(resume.awards) && resume.awards.length ? resume.awards : [{ ...initialAward }]
    });
    setCompiledSourceTex(resume.latexSource || "");
    setCompiledPdfBlob(null);
    setCompileError("");
  }, []);

  const loadResumes = useCallback(async () => {
    try {
      const [resumeRes, templateRes] = await Promise.all([
        api.get("/resumes"),
        api.get("/latex/templates").catch(() => ({ data: { templates: [] } }))
      ]);
      const nextResumes = resumeRes.data.resumes || [];
      setResumes(nextResumes);
      if (templateRes.data?.templates?.length) {
        setTemplates(templateRes.data.templates);
      }

      const queryTemplateId = searchParams.get("templateId");
      if (queryTemplateId) {
        setTemplate(normalizeTemplateId(queryTemplateId));
      }

      if (!nextResumes.length) {
        setEditingResumeId("");
        return [];
      }

      const queryResumeId = searchParams.get("resumeId");
      if (queryResumeId && nextResumes.some((r) => r._id === queryResumeId)) {
        setEditingResumeId(queryResumeId);
        return nextResumes;
      }

      setEditingResumeId((prev) =>
        nextResumes.some((r) => r._id === prev) ? prev : nextResumes[0]._id
      );
      return nextResumes;
    } finally {
      setListLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    loadResumes().catch(() => {
      setError("Unable to load resumes");
    });
  }, [loadResumes]);

  useEffect(() => {
    if (!editingResumeId) return;
    let cancelled = false;
    api
      .get(`/resumes/${editingResumeId}`)
      .then(({ data }) => {
        if (!cancelled && data?.resume) {
          hydrateFormFromResume(data.resume);
        }
      })
      .catch(() => {
        if (!cancelled) setError("Unable to load resume details");
      });
    return () => {
      cancelled = true;
    };
  }, [editingResumeId, hydrateFormFromResume]);

  // Restore offline local draft only when creating a fresh un-persisted resume
  useEffect(() => {
    if (editingResumeId || listLoading) return;
    if (resumes.length > 0) return;
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.title || parsed.fullName || parsed.summary || parsed.skills)) {
        setForm((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    }
  }, [editingResumeId, listLoading, resumes.length]);

  useEffect(() => {
    setAutosaveStatus("Drafting...");
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(form));
        setAutosaveStatus(editingResumeId ? "Synced" : "Local draft");
      } catch {
        setAutosaveStatus("Unsaved");
      }
    }, 650);
    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, [form, editingResumeId]);

  // Split pane mouse drag resize
  useEffect(() => {
    const onMove = (event) => {
      if (!draggingSplitRef.current || !splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      if (!rect.width) return;
      const nextPct = Math.round(Math.min(65, Math.max(30, ((event.clientX - rect.left) / rect.width) * 100)));
      setSplitPct(nextPct);
    };
    const onUp = () => {
      if (!draggingSplitRef.current) return;
      draggingSplitRef.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      try {
        localStorage.setItem(SPLIT_STORAGE_KEY, String(splitPct));
      } catch {
        // ignore
      }
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [splitPct]);

  // History helpers
  const pushHistorySnapshot = (snapshot) => {
    setUndoStack((prev) => [...prev.slice(-24), snapshot]);
    setRedoStack([]);
  };

  const handleUndo = () => {
    if (!undoStack.length) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev.slice(-24), form]);
    setForm(previous);
  };

  const handleRedo = () => {
    if (!redoStack.length) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev.slice(-24), form]);
    setForm(next);
  };

  const startNewResume = () => {
    setEditingResumeId("");
    setForm(emptyFormState());
    setCompiledPdfBlob(null);
    setCompileError("");
    setError("");
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    toast.info("Started a fresh resume draft");
  };

  const buildResumePayload = () => ({
    ...form,
    title: form.title?.trim() || form.fullName?.trim() || "Untitled Resume",
    sectionOrder,
    designSettings,
    templateId: normalizeTemplateId(template),
    skills: String(form.skills || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    projects: (form.projects || []).map((p) => ({
      name: String(p.name || "").trim(),
      description: String(p.description || "").trim(),
      technologies: String(p.technologies || "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    }))
  });

  const saveResume = async (e, { forceNew = false, silent = false } = {}) => {
    if (e?.preventDefault) e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const payload = buildResumePayload();
      let savedResume = null;
      if (!forceNew && editingResumeId) {
        const { data } = await api.put(`/resumes/${editingResumeId}`, {
          ...payload,
          saveVersion: true,
          versionLabel: "Studio save"
        });
        savedResume = data?.resume;
        if (!silent) toast.success("Resume saved (snapshot recorded)");
      } else {
        const { data } = await api.post("/resumes", payload);
        savedResume = data?.resume;
        if (savedResume?._id) {
          setEditingResumeId(savedResume._id);
        }
        if (!silent) toast.success("New resume created");
      }
      await loadResumes();
      return savedResume;
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to save resume";
      setError(msg);
      if (!silent) toast.error(msg);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteResume = async (idToDelete) => {
    const targetId = idToDelete || editingResumeId;
    if (!targetId) return;
    if (!window.confirm("Delete this resume? Related analyses and version snapshots will be removed.")) {
      return;
    }
    setDeletingResumeId(targetId);
    try {
      await api.delete(`/resumes/${targetId}`);
      toast.success("Resume deleted");
      if (targetId === editingResumeId) {
        setEditingResumeId("");
        setForm(emptyFormState());
        setCompiledPdfBlob(null);
      }
      await loadResumes();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete resume");
    } finally {
      setDeletingResumeId("");
    }
  };

  const syncFromProfile = async () => {
    try {
      const { data } = await api.get("/profile");
      const user = data?.user || {};
      const skillsArray = Array.isArray(user.skills) ? user.skills : [];
      setForm((prev) => {
        pushHistorySnapshot(prev);
        return {
          ...prev,
          fullName: prev.fullName || user.name || "",
          email: prev.email || user.email || "",
          phone: prev.phone || user.phone || "",
          summary: prev.summary || user.headline || "",
          skills: prev.skills || skillsArray.join(", ")
        };
      });
      toast.success("Profile fields synced into editor");
    } catch {
      toast.error("Unable to load profile details");
    }
  };

  // Real PDF typesetting via Tectonic backend compiler
  const compileResumePdf = async ({ autoDownload = false } = {}) => {
    setCompilingPdf(true);
    setCompileError("");
    setPreviewKind("compiled");
    setMobilePane((prev) => (prev === "diagnostics" ? prev : "preview"));

    let targetId = editingResumeId;
    try {
      // Persist current edits first so compiled PDF matches editor 100%
      setCompileStatusMessage("Saving changes & checking compiler...");
      const saved = await saveResume(null, { silent: true });
      if (saved?._id) targetId = saved._id;

      // Wake check on isolated compiler service (handles Render Free cold sleep cleanly)
      try {
        const { data: health } = await api.get("/latex/health", { timeout: 25000 });
        if (health && !health.ok && health.remoteConfigured) {
          setCompileStatusMessage("Waking up isolated document compiler...");
        }
      } catch {
        // Proceed cleanly to compile which also retries on cold start
      }

      setCompileStatusMessage("Compiling typeset PDF via Tectonic...");
      const compileBody = targetId
        ? { resumeId: targetId, templateId: normalizeTemplateId(template) }
        : { source: "" };

      const { data } = await api.post("/latex/compile", compileBody, { timeout: 95000 });
      const blob = base64ToPdfBlob(data.pdfBase64);
      setCompiledPdfBlob(blob);
      setCompiledPageCount(data.pageCount || 1);
      setCompileDurationMs(data.durationMs || 0);
      setCompiledSourceTex(data.source || "");
      setCompileStatusMessage("");
      toast.success(`Compiled PDF ready (${data.durationMs ? `${(data.durationMs / 1000).toFixed(1)}s` : "ready"})`);

      if (autoDownload) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${(form.title || "resume").replace(/\s+/g, "-").toLowerCase()}.pdf`;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      }
      return blob;
    } catch (err) {
      const payload = err?.response?.data || {};
      const message =
        payload.code === "LATEX_COMPILER_UNAVAILABLE" || payload.code === "LATEX_LOCAL_DISABLED"
          ? "The remote PDF compiler is offline right now. Use Draft Preview or Export DOCX."
          : payload.message || "PDF compilation failed.";
      setCompileError(message);
      setCompileStatusMessage("");
      toast.error(message);
      return null;
    } finally {
      setCompilingPdf(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (compiledPdfBlob) {
      const url = URL.createObjectURL(compiledPdfBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(form.title || "resume").replace(/\s+/g, "-").toLowerCase()}.pdf`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      return;
    }
    await compileResumePdf({ autoDownload: true });
  };

  const handleExportDocx = async () => {
    try {
      const { exportResumeToDocx } = await import("../utils/docxExport");
      await exportResumeToDocx({
        ...form,
        skills: String(form.skills || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      });
      toast.success("DOCX downloaded");
    } catch {
      toast.error("Unable to export DOCX right now");
    }
  };

  const onFieldChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => {
      pushHistorySnapshot(prev);
      return { ...prev, [name]: value };
    });
  };

  const onArrayChange = (key, index, field, value) => {
    setForm((prev) => {
      pushHistorySnapshot(prev);
      const copy = [...prev[key]];
      copy[index] = { ...copy[index], [field]: value };
      return { ...prev, [key]: copy };
    });
  };

  const addItem = (key, emptyItem) => {
    setForm((prev) => {
      pushHistorySnapshot(prev);
      return { ...prev, [key]: [...prev[key], { ...emptyItem }] };
    });
  };

  const removeItem = (key, index, emptyFallback) => {
    setForm((prev) => {
      pushHistorySnapshot(prev);
      const next = prev[key].filter((_, idx) => idx !== index);
      return { ...prev, [key]: next.length ? next : [{ ...emptyFallback }] };
    });
  };

  const rewriteWithTone = (text) => {
    if (!String(text || "").trim()) return text;
    const replacements = {
      Professional: ["worked on", "delivered"],
      "FAANG-ready": ["worked on", "engineered"],
      "Startup-focused": ["worked on", "shipped"],
      Fresher: ["worked on", "supported"],
      Executive: ["worked on", "spearheaded"]
    };
    const [from, to] = replacements[rewriteTone] || replacements.Professional;
    return String(text).replace(new RegExp(from, "gi"), to);
  };

  const convertToStar = (text) => {
    const sentences = String(text || "")
      .split(".")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!sentences.length) return text;
    const s = sentences[0] || "";
    const t = sentences[1] || s;
    const a = sentences[2] || t;
    const r = sentences[3] || a;
    return `Situation: ${s}. Task: ${t}. Action: ${a}. Result: ${r}.`;
  };

  const handoffToStudio = () => {
    if (quickJobDescription.trim()) {
      localStorage.setItem("latex_studio_job", quickJobDescription.trim());
    }
  };

  if (listLoading) {
    return (
      <section className="space-y-4 py-6">
        <Skeleton className="h-14 w-full" />
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-[520px] w-full" />
          <Skeleton className="h-[520px] w-full" />
        </div>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-3 text-slate-100">
      {/* Compact Sticky Studio Toolbar */}
      <header className="sticky top-[57px] z-30 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-800/90 bg-[#111827]/95 px-3.5 py-2.5 backdrop-blur-xl shadow-lg">
        {/* Left: Resume Picker & Safe Upload */}
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <select
            aria-label="Select resume"
            value={editingResumeId}
            onChange={(e) => setEditingResumeId(e.target.value)}
            className="w-full max-w-[11rem] sm:w-56 sm:max-w-none rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
          >
            {!editingResumeId && <option value="">Unsaved Draft</option>}
            {resumes.map((r) => (
              <option key={r._id} value={r._id}>
                {r.title || "Untitled Resume"}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={startNewResume}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            title="Create blank resume"
          >
            <Plus className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden sm:inline">New</span>
          </button>

          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
          >
            <FileUp className="h-3.5 w-3.5" />
            <span>Upload PDF / DOCX</span>
          </button>

          <span className="hidden xl:inline-flex items-center rounded-full border border-slate-700/80 bg-slate-900/70 px-2.5 py-0.5 text-[11px] text-slate-400">
            {autosaveStatus}
          </span>
        </div>

        {/* Right: Diagnostics, Drawers, Layout, Save, Compile & Export */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDiagnosticsDrawerOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
              diagnostics.heuristicScore === 0
                ? "border-slate-700 bg-slate-900 text-slate-300"
                : diagnostics.heuristicScore >= 75
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                : "border-amber-500/40 bg-amber-500/10 text-amber-200"
            }`}
            title="Open live ATS & Completeness diagnostics"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {diagnostics.heuristicScore === 0 ? "0% · Empty" : `${diagnostics.heuristicScore}% Match`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setDesignDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden md:inline">Design</span>
          </button>

          <button
            type="button"
            onClick={handleUndo}
            disabled={!undoStack.length}
            aria-label="Undo edit"
            className="rounded-xl border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-35"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={!redoStack.length}
            aria-label="Redo edit"
            className="rounded-xl border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-35"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>

          {editingResumeId && (
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <History className="h-3.5 w-3.5 text-cyan-400" />
              <span className="hidden xl:inline">Versions</span>
            </button>
          )}

          {/* Desktop Layout Toggle */}
          <div className="hidden lg:flex items-center rounded-xl border border-slate-700 bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setLayoutMode("editor")}
              aria-label="Editor only layout"
              className={`rounded-lg p-1.5 ${layoutMode === "editor" ? "bg-blue-600/30 text-cyan-300" : "text-slate-400 hover:text-white"}`}
            >
              <PanelLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode("split")}
              aria-label="Split workspace layout"
              className={`rounded-lg p-1.5 ${layoutMode === "split" ? "bg-blue-600/30 text-cyan-300" : "text-slate-400 hover:text-white"}`}
            >
              <Columns2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode("pdf")}
              aria-label="PDF preview only layout"
              className={`rounded-lg p-1.5 ${layoutMode === "pdf" ? "bg-blue-600/30 text-cyan-300" : "text-slate-400 hover:text-white"}`}
            >
              <PanelRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={(e) => saveResume(e)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5 text-cyan-400" />}
            <span>{editingResumeId ? "Save" : "Save New"}</span>
          </button>

          <button
            type="button"
            onClick={() => compileResumePdf({ autoDownload: false })}
            disabled={compilingPdf}
            className="btn-glow inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs disabled:opacity-60"
          >
            {compilingPdf ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            <span>{compilingPdf ? "Compiling..." : "Compile PDF"}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={compilingPdf}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Download PDF</span>
          </button>
        </div>
      </header>

      <ErrorBanner message={error} />

      {/* Mobile / Tablet Pane Switcher (< 1024px) */}
      <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-[#111827] p-1 lg:hidden">
        {[
          { id: "edit", label: "Editor", Icon: FileText },
          { id: "preview", label: "PDF Preview", Icon: Eye },
          { id: "diagnostics", label: "ATS & AI", Icon: Sparkles }
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setMobilePane(id);
              if (id === "diagnostics") setDiagnosticsDrawerOpen(true);
            }}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              mobilePane === id
                ? "bg-blue-600/25 text-cyan-200 ring-1 ring-cyan-400/35"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Overleaf-Style Full-Height Resizable Split Workspace */}
      <div
        ref={splitContainerRef}
        className="flex flex-col lg:flex-row lg:h-[calc(100vh-146px)] lg:min-h-[600px] gap-2"
      >
        {/* LEFT PANE: Structured Form Editor (~42%) */}
        {layoutMode !== "pdf" && (
          <div
            style={layoutMode === "split" ? { width: undefined, "--studio-left": `${splitPct}%` } : undefined}
            className={`${mobilePane === "edit" ? "flex" : "hidden lg:flex"} ${
              layoutMode === "split" ? "lg:w-[var(--studio-left)]" : "lg:w-full"
            } min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-[#111827]/90`}
          >
            {/* Editor section tabs */}
            <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-800 px-3 py-2">
              {EDITOR_TABS.map(({ key, label, Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    activeTab === key
                      ? "bg-blue-600/25 text-cyan-200 ring-1 ring-cyan-400/35"
                      : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {/* Scrollable editor body */}
            <form onSubmit={saveResume} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
              {activeTab === "basic" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-white">Document &amp; Contact Information</h2>
                    <button
                      type="button"
                      onClick={syncFromProfile}
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-cyan-300 hover:bg-slate-800"
                    >
                      Sync from Profile
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">Resume Version Title</label>
                      <input
                        name="title"
                        value={form.title}
                        onChange={onFieldChange}
                        placeholder="e.g., Backend Engineer 2026"
                        className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">Full Name</label>
                      <input
                        name="fullName"
                        value={form.fullName}
                        onChange={onFieldChange}
                        placeholder="Jane Doe"
                        className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">Email</label>
                      <input
                        name="email"
                        value={form.email}
                        onChange={onFieldChange}
                        placeholder="jane@example.com"
                        className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-400">Phone</label>
                      <input
                        name="phone"
                        value={form.phone}
                        onChange={onFieldChange}
                        placeholder="+1 555 010 2030"
                        className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-slate-800 pt-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-300">Portfolio &amp; Profile Links</span>
                      <button
                        type="button"
                        onClick={() => addItem("links", initialLink)}
                        className="text-xs font-semibold text-cyan-400 hover:underline"
                      >
                        + Add Link
                      </button>
                    </div>
                    {form.links.map((link, idx) => (
                      <div key={`link-${idx}`} className="grid gap-2 sm:grid-cols-5">
                        <input
                          value={link.label}
                          onChange={(e) => onArrayChange("links", idx, "label", e.target.value)}
                          placeholder="Label (GitHub)"
                          className="sm:col-span-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
                        />
                        <input
                          value={link.url}
                          onChange={(e) => onArrayChange("links", idx, "url", e.target.value)}
                          placeholder="https://github.com/username"
                          className="sm:col-span-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => removeItem("links", idx, initialLink)}
                          className="rounded-xl border border-slate-700 px-2 py-1.5 text-xs text-slate-400 hover:text-rose-300"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "skills" && (
                <div className="space-y-4">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-300">Professional Summary</label>
                      <div className="flex items-center gap-1.5">
                        <select
                          aria-label="Rewrite tone"
                          value={rewriteTone}
                          onChange={(e) => setRewriteTone(e.target.value)}
                          className="w-auto rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200"
                        >
                          {toneOptions.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({ ...prev, summary: rewriteWithTone(prev.summary) }))
                          }
                          className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-200"
                        >
                          Polish Action Verbs
                        </button>
                      </div>
                    </div>
                    <textarea
                      name="summary"
                      rows={5}
                      value={form.summary}
                      onChange={onFieldChange}
                      placeholder="Concise 2–3 sentence summary highlighting scope, measurable impact, and core systems..."
                      className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs text-white leading-relaxed"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                      Technical &amp; Domain Skills (comma-separated)
                    </label>
                    <textarea
                      name="skills"
                      rows={3}
                      value={form.skills}
                      onChange={onFieldChange}
                      placeholder="TypeScript, Node.js, React, PostgreSQL, Docker, AWS"
                      className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs text-white"
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {["TypeScript", "React", "Node.js", "Python", "PostgreSQL", "Docker", "AWS", "System Design"].map((sk) => (
                        <button
                          key={sk}
                          type="button"
                          onClick={() => {
                            const list = String(form.skills || "").split(",").map((s) => s.trim()).filter(Boolean);
                            if (!list.some((item) => item.toLowerCase() === sk.toLowerCase())) {
                              setForm((prev) => ({ ...prev, skills: [...list, sk].join(", ") }));
                            }
                          }}
                          className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[11px] text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200"
                        >
                          + {sk}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "experience" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-white">Work Experience</h2>
                    <button
                      type="button"
                      onClick={() => addItem("experience", initialExperience)}
                      className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-200"
                    >
                      + Add Experience
                    </button>
                  </div>
                  {form.experience.map((exp, idx) => (
                    <div key={`exp-${idx}`} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-cyan-300">Role {idx + 1}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onArrayChange("experience", idx, "description", convertToStar(exp.description))}
                            className="rounded-lg border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300 hover:text-white"
                          >
                            Format as STAR
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem("experience", idx, initialExperience)}
                            className="text-xs text-rose-400 hover:text-rose-300"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <input
                          value={exp.role}
                          onChange={(e) => onArrayChange("experience", idx, "role", e.target.value)}
                          placeholder="Job Title (e.g., Senior Backend Engineer)"
                          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                        />
                        <input
                          value={exp.company}
                          onChange={(e) => onArrayChange("experience", idx, "company", e.target.value)}
                          placeholder="Company"
                          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                        />
                        <input
                          value={exp.startDate}
                          onChange={(e) => onArrayChange("experience", idx, "startDate", e.target.value)}
                          placeholder="Start Date (e.g., Jan 2023)"
                          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                        />
                        <input
                          value={exp.endDate}
                          onChange={(e) => onArrayChange("experience", idx, "endDate", e.target.value)}
                          placeholder="End Date (e.g., Present)"
                          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <textarea
                        rows={4}
                        value={exp.description}
                        onChange={(e) => onArrayChange("experience", idx, "description", e.target.value)}
                        placeholder="One impact bullet per line. Include action verb + system + quantified outcome..."
                        className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                      />
                    </div>
                  ))}
                </div>
              )}

              {activeTab === "projects" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-white">Projects</h2>
                    <button
                      type="button"
                      onClick={() => addItem("projects", initialProject)}
                      className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-200"
                    >
                      + Add Project
                    </button>
                  </div>
                  {form.projects.map((proj, idx) => (
                    <div key={`proj-${idx}`} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-cyan-300">Project {idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => removeItem("projects", idx, initialProject)}
                          className="text-xs text-rose-400 hover:text-rose-300"
                        >
                          Remove
                        </button>
                      </div>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <input
                          value={proj.name}
                          onChange={(e) => onArrayChange("projects", idx, "name", e.target.value)}
                          placeholder="Project Name"
                          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                        />
                        <input
                          value={proj.technologies}
                          onChange={(e) => onArrayChange("projects", idx, "technologies", e.target.value)}
                          placeholder="Tech stack (React, FastAPI, Redis)"
                          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <textarea
                        rows={3}
                        value={proj.description}
                        onChange={(e) => onArrayChange("projects", idx, "description", e.target.value)}
                        placeholder="What problem it solved and measurable metrics..."
                        className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                      />
                    </div>
                  ))}
                </div>
              )}

              {activeTab === "education" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-white">Education</h2>
                    <button
                      type="button"
                      onClick={() => addItem("education", initialEducation)}
                      className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-200"
                    >
                      + Add Education
                    </button>
                  </div>
                  {form.education.map((edu, idx) => (
                    <div key={`edu-${idx}`} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-cyan-300">Education {idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => removeItem("education", idx, initialEducation)}
                          className="text-xs text-rose-400 hover:text-rose-300"
                        >
                          Remove
                        </button>
                      </div>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <input
                          value={edu.institution}
                          onChange={(e) => onArrayChange("education", idx, "institution", e.target.value)}
                          placeholder="Institution"
                          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                        />
                        <input
                          value={edu.degree}
                          onChange={(e) => onArrayChange("education", idx, "degree", e.target.value)}
                          placeholder="Degree (e.g., B.S.)"
                          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                        />
                        <input
                          value={edu.fieldOfStudy}
                          onChange={(e) => onArrayChange("education", idx, "fieldOfStudy", e.target.value)}
                          placeholder="Field of Study"
                          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                        />
                        <input
                          value={edu.graduationYear}
                          onChange={(e) => onArrayChange("education", idx, "graduationYear", e.target.value)}
                          placeholder="Graduation Year"
                          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === "more" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: "certifications", label: "Certifications" },
                      { id: "achievements", label: "Achievements" },
                      { id: "publications", label: "Publications" },
                      { id: "awards", label: "Awards" },
                      { id: "languages", label: "Languages" }
                    ].map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setMoreSubTab(sub.id)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                          moreSubTab === sub.id
                            ? "bg-blue-600/25 text-cyan-200 ring-1 ring-cyan-400/35"
                            : "border border-slate-700 text-slate-300"
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>

                  {moreSubTab === "certifications" && (
                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() => addItem("certifications", initialCertification)}
                        className="text-xs font-semibold text-cyan-400 hover:underline"
                      >
                        + Add Certification
                      </button>
                      {form.certifications.map((item, idx) => (
                        <div key={`cert-${idx}`} className="grid gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3 sm:grid-cols-3">
                          <input
                            value={item.credential}
                            onChange={(e) => onArrayChange("certifications", idx, "credential", e.target.value)}
                            placeholder="Credential"
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                          />
                          <input
                            value={item.issuer}
                            onChange={(e) => onArrayChange("certifications", idx, "issuer", e.target.value)}
                            placeholder="Issuer"
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                          />
                          <input
                            value={item.issueDate}
                            onChange={(e) => onArrayChange("certifications", idx, "issueDate", e.target.value)}
                            placeholder="Year"
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {moreSubTab === "achievements" && (
                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() => addItem("achievements", initialAchievement)}
                        className="text-xs font-semibold text-cyan-400 hover:underline"
                      >
                        + Add Achievement
                      </button>
                      {form.achievements.map((item, idx) => (
                        <div key={`ach-${idx}`} className="grid gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3 sm:grid-cols-2">
                          <input
                            value={item.title}
                            onChange={(e) => onArrayChange("achievements", idx, "title", e.target.value)}
                            placeholder="Title"
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                          />
                          <input
                            value={item.description}
                            onChange={(e) => onArrayChange("achievements", idx, "description", e.target.value)}
                            placeholder="Outcome or rank"
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {moreSubTab === "publications" && (
                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() => addItem("publications", initialPublication)}
                        className="text-xs font-semibold text-cyan-400 hover:underline"
                      >
                        + Add Publication
                      </button>
                      {form.publications.map((item, idx) => (
                        <div key={`pub-${idx}`} className="grid gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3 sm:grid-cols-3">
                          <input
                            value={item.title}
                            onChange={(e) => onArrayChange("publications", idx, "title", e.target.value)}
                            placeholder="Title"
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                          />
                          <input
                            value={item.publisher}
                            onChange={(e) => onArrayChange("publications", idx, "publisher", e.target.value)}
                            placeholder="Venue / Publisher"
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                          />
                          <input
                            value={item.date}
                            onChange={(e) => onArrayChange("publications", idx, "date", e.target.value)}
                            placeholder="Year"
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {moreSubTab === "awards" && (
                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() => addItem("awards", initialAward)}
                        className="text-xs font-semibold text-cyan-400 hover:underline"
                      >
                        + Add Award
                      </button>
                      {form.awards.map((item, idx) => (
                        <div key={`awd-${idx}`} className="grid gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3 sm:grid-cols-3">
                          <input
                            value={item.title}
                            onChange={(e) => onArrayChange("awards", idx, "title", e.target.value)}
                            placeholder="Award"
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                          />
                          <input
                            value={item.issuer}
                            onChange={(e) => onArrayChange("awards", idx, "issuer", e.target.value)}
                            placeholder="Issuer"
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                          />
                          <input
                            value={item.date}
                            onChange={(e) => onArrayChange("awards", idx, "date", e.target.value)}
                            placeholder="Year"
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {moreSubTab === "languages" && (
                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() => addItem("languages", initialLanguage)}
                        className="text-xs font-semibold text-cyan-400 hover:underline"
                      >
                        + Add Language
                      </button>
                      {form.languages.map((item, idx) => (
                        <div key={`lang-${idx}`} className="grid gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3 sm:grid-cols-2">
                          <input
                            value={item.name}
                            onChange={(e) => onArrayChange("languages", idx, "name", e.target.value)}
                            placeholder="Language"
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                          />
                          <input
                            value={item.level}
                            onChange={(e) => onArrayChange("languages", idx, "level", e.target.value)}
                            placeholder="Proficiency (Fluent / Native)"
                            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Footer Actions inside Editor */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-4 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => saveResume(e, { forceNew: true })}
                    disabled={loading}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 font-medium text-slate-200 hover:bg-slate-800"
                  >
                    <Layers className="h-3.5 w-3.5 text-cyan-400" /> Save as New Copy
                  </button>
                  <button
                    type="button"
                    onClick={handleExportDocx}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 font-medium text-slate-200 hover:bg-slate-800"
                  >
                    <FileDown className="h-3.5 w-3.5" /> Export DOCX
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {editingResumeId && (
                    <Link
                      to={`/latex?resumeId=${editingResumeId}&templateId=${template}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 font-medium text-cyan-300 hover:bg-slate-800"
                    >
                      <FileCode2 className="h-3.5 w-3.5" /> LaTeX Code
                    </Link>
                  )}
                  {editingResumeId && (
                    <button
                      type="button"
                      onClick={() => handleDeleteResume(editingResumeId)}
                      disabled={deletingResumeId === editingResumeId}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {deletingResumeId === editingResumeId ? "Deleting..." : "Delete"}
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>
        )}

        {/* DRAGGABLE RESIZE GUTTER (Desktop split only) */}
        {layoutMode === "split" && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize editor and preview panels"
            aria-valuenow={splitPct}
            aria-valuemin={30}
            aria-valuemax={65}
            tabIndex={0}
            onMouseDown={() => {
              draggingSplitRef.current = true;
              document.body.style.cursor = "col-resize";
              document.body.style.userSelect = "none";
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") setSplitPct((p) => Math.max(30, p - 2));
              if (e.key === "ArrowRight") setSplitPct((p) => Math.min(65, p + 2));
            }}
            className="hidden lg:flex w-2 shrink-0 cursor-col-resize items-center justify-center rounded-full bg-slate-800/70 hover:bg-cyan-400/50 transition-colors"
            title="Drag to resize editor and PDF preview"
          >
            <div className="h-10 w-0.5 rounded-full bg-slate-500" />
          </div>
        )}

        {/* RIGHT PANE: Real PDF Preview & Instant Draft (~58%) */}
        {layoutMode !== "editor" && (
          <div
            className={`${mobilePane === "preview" ? "flex" : "hidden lg:flex"} flex-1 min-w-0 flex-col gap-2 overflow-hidden`}
          >
            {/* Preview mode sub-bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#111827]/90 px-3 py-1.5 text-xs">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPreviewKind("compiled")}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    previewKind === "compiled"
                      ? "bg-blue-600/25 text-cyan-200 ring-1 ring-cyan-400/35"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Compiled PDF {compiledPageCount ? `(${compiledPageCount}p)` : ""}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewKind("draft")}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    previewKind === "draft"
                      ? "bg-blue-600/25 text-cyan-200 ring-1 ring-cyan-400/35"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Draft Preview
                </button>
              </div>

              <div className="flex items-center gap-3 text-[11px] text-slate-400">
                {compileDurationMs > 0 && <span>Tectonic {(compileDurationMs / 1000).toFixed(1)}s</span>}
                {editingResumeId && (
                  <Link to={`/ats?resumeId=${editingResumeId}`} className="text-cyan-300 hover:underline">
                    Full ATS Report
                  </Link>
                )}
              </div>
            </div>

            <div className="min-h-[540px] flex-1 overflow-hidden">
              {previewKind === "compiled" ? (
                <PdfPreviewViewer
                  file={compiledPdfBlob}
                  title={form.title ? `${form.title}.pdf` : "Compiled Resume PDF"}
                  fileName={`${(form.title || "resume").replace(/\s+/g, "-").toLowerCase()}.pdf`}
                  loading={compilingPdf}
                  statusMessage={compileStatusMessage}
                  error={compileError}
                  onRetry={() => compileResumePdf({ autoDownload: false })}
                  onDownload={handleDownloadPdf}
                  onPageCountChange={setCompiledPageCount}
                />
              ) : (
                <DraftResumePaper
                  form={form}
                  template={template}
                  designSettings={designSettings}
                  sectionOrder={sectionOrder}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Diagnostics & AI Drawer */}
      {diagnosticsDrawerOpen && (
        <aside
          aria-label="ATS Diagnostics and Job Tailoring"
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-slate-800 bg-[#0B1120] p-5 text-slate-100 shadow-2xl overflow-y-auto"
        >
          <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">Live Studio Intelligence</p>
              <h2 className="text-base font-bold text-white">ATS &amp; Completeness Diagnostics</h2>
            </div>
            <button
              type="button"
              onClick={() => setDiagnosticsDrawerOpen(false)}
              className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-white/5"
            >
              Close
            </button>
          </div>
          <StudioDiagnosticsRail
            diagnostics={diagnostics}
            jobText={quickJobDescription}
            onJobTextChange={setQuickJobDescription}
            canUndo={undoStack.length > 0}
            canRedo={redoStack.length > 0}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onOpenCompare={() => setCompareOpen(true)}
            onExportDocx={handleExportDocx}
            onExportPdf={handleDownloadPdf}
            exportingPdf={compilingPdf}
            resumeId={editingResumeId}
            onHandoffToStudio={handoffToStudio}
          />
          {compiledSourceTex && editingResumeId && (
            <div className="mt-4 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-400">
              Want line-by-line AI diff tailoring inside LaTeX?{" "}
              <Link
                to={`/latex?resumeId=${editingResumeId}&templateId=${template}`}
                onClick={handoffToStudio}
                className="font-semibold text-cyan-300 hover:underline"
              >
                Launch LaTeX AI Diff Mode
              </Link>
            </div>
          )}
        </aside>
      )}

      {/* Design & Typography Drawer */}
      <TemplateDesignDrawer
        open={designDrawerOpen}
        onClose={() => setDesignDrawerOpen(false)}
        template={template}
        onTemplateChange={(id) => setTemplate(normalizeTemplateId(id))}
        templates={templates}
        designSettings={designSettings}
        onDesignChange={setDesignSettings}
        sectionOrder={sectionOrder}
        onSectionOrderChange={setSectionOrder}
        onResetDefaults={() => {
          setTemplate("ats-classic");
          setDesignSettings(DEFAULT_DESIGN_SETTINGS);
          setSectionOrder(DEFAULT_SECTION_ORDER);
        }}
      />

      {/* Safe Upload & Original PDF Comparison Modal */}
      <ResumeImportModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        resumes={resumes}
        activeResumeId={editingResumeId}
        onImported={async (imported) => {
          await loadResumes();
          if (imported?._id) {
            setEditingResumeId(imported._id);
            hydrateFormFromResume(imported);
          }
        }}
      />

      {/* Version History & Diff Modal */}
      {compareOpen && editingResumeId && (
        <VersionCompareModal
          resumeId={editingResumeId}
          currentLatex={compiledSourceTex}
          onClose={() => setCompareOpen(false)}
          onRestored={(restored) => {
            hydrateFormFromResume(restored);
            toast.success("Resume restored cleanly");
          }}
        />
      )}
    </section>
  );
}
