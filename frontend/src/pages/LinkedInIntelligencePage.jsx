import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  BriefcaseBusiness,
  CheckCircle2,
  FileText,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../api/client";
import EmptyState from "../components/EmptyState";
import ErrorBanner from "../components/ErrorBanner";
import LoadingSkeleton from "../components/LoadingSkeleton";
import SectionHeader from "../components/SectionHeader";

export default function LinkedInIntelligencePage() {
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState("pdf"); // "pdf" | "text" | "edit"
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [profileUrl, setProfileUrl] = useState("");
  const [pdfFile, setPdfFile] = useState(null);
  const [rawText, setRawText] = useState("");
  const [editForm, setEditForm] = useState({
    headline: "",
    about: "",
    skills: "",
    certifications: "",
    projects: ""
  });

  const syncEditForm = (snap) => {
    if (!snap) return;
    setEditForm({
      headline: snap.headline || "",
      about: snap.about || "",
      skills: (snap.skills || []).join(", "),
      certifications: (snap.certifications || []).join(", "),
      projects: (snap.projects || []).join(", ")
    });
    if (snap.profileUrl) setProfileUrl(snap.profileUrl);
    if (snap.consentAccepted) setConsentAccepted(true);
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/linkedin/profile").catch(() => ({ data: { snapshot: null } })),
      api.get("/profile").catch(() => ({ data: { profile: null } }))
    ])
      .then(([liRes, profRes]) => {
        if (!active) return;
        const snap = liRes.data?.snapshot || null;
        setSnapshot(snap);
        syncEditForm(snap);
        if (!snap && profRes.data?.profile?.profile?.linkedin) {
          setProfileUrl(profRes.data.profile.profile.linkedin);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleImportPdf = async (e) => {
    e.preventDefault();
    if (!consentAccepted) {
      setError("Please acknowledge consent before importing LinkedIn profile data.");
      return;
    }
    if (!pdfFile) {
      setError("Select a LinkedIn 'Save to PDF' file first.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("profilePdf", pdfFile);
      formData.append("consentAccepted", "true");
      if (profileUrl.trim()) formData.append("profileUrl", profileUrl.trim());
      formData.append("useAI", "true");

      const { data } = await api.post("/linkedin/import-pdf", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setSnapshot(data.snapshot);
      syncEditForm(data.snapshot);
      setPdfFile(null);
      toast.success("LinkedIn PDF imported and analyzed");
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to import LinkedIn PDF";
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAnalyzeText = async (e) => {
    e.preventDefault();
    if (!consentAccepted) {
      setError("Please acknowledge consent before analyzing LinkedIn profile data.");
      return;
    }
    if (!rawText.trim()) {
      setError("Paste your LinkedIn profile text (Headline, About, Experience, Skills).");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const { data } = await api.post("/linkedin/analyze", {
        consentAccepted: true,
        profileUrl: profileUrl.trim(),
        rawText: rawText.trim(),
        useAI: true
      });
      setSnapshot(data.snapshot);
      syncEditForm(data.snapshot);
      toast.success("LinkedIn text analyzed and persisted");
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to analyze LinkedIn profile text";
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveStructuredEdits = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    setError("");
    try {
      const payload = {
        profileUrl: profileUrl.trim(),
        headline: editForm.headline,
        about: editForm.about,
        skills: editForm.skills,
        certifications: editForm.certifications,
        projects: editForm.projects,
        useAI: false
      };
      const endpoint = snapshot ? api.put("/linkedin/profile", payload) : api.post("/linkedin/analyze", {
        consentAccepted,
        ...payload
      });
      const { data } = await endpoint;
      setSnapshot(data.snapshot);
      syncEditForm(data.snapshot);
      toast.success("LinkedIn profile fields updated");
    } catch (err) {
      const msg = err.response?.data?.message || "Unable to update LinkedIn fields";
      setError(msg);
      toast.error(msg);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    setError("");
    try {
      await api.delete("/linkedin/profile");
      setSnapshot(null);
      setEditForm({ headline: "", about: "", skills: "", certifications: "", projects: "" });
      toast.success("LinkedIn snapshot deleted");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete snapshot");
    }
  };

  const exportLinkedInAudit = () => {
    if (!snapshot) return;
    const blob = new Blob([JSON.stringify({
      exportedAt: new Date().toISOString(),
      headline: snapshot.headline,
      skills: snapshot.skills,
      assessment: snapshot.assessment,
      aiRecommendations: snapshot.aiRecommendations
    }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "careerintelix-linkedin-audit.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("LinkedIn audit exported as JSON");
  };

  const assessment = snapshot?.assessment || {};
  const consistency = assessment.resumeConsistency || {};
  const ai = snapshot?.aiRecommendations || { available: false };

  return (
    <section className="min-h-[calc(100vh-130px)] text-white max-w-6xl mx-auto py-4 space-y-6">
      <SectionHeader
        eyebrow="Multiplatform Intelligence"
        title="LinkedIn Profile Analyzer"
        subtitle="Import your LinkedIn 'Save to PDF' export or authorized profile text—no scraping or credential automation—and cross-check alignment with your resume."
        className="mb-2"
      />

      <ErrorBanner message={error} />

      <div className="premium-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "pdf", label: "Upload LinkedIn PDF" },
              { id: "text", label: "Paste Profile Text" },
              { id: "edit", label: "Structured Edit / Review" }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition border ${
                  mode === tab.id
                    ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                    : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {snapshot && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={exportLinkedInAudit}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
              >
                Export Audit JSON
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Stored Snapshot
              </button>
            </div>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="li-url" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-400">
              LinkedIn Profile URL (Reference Only — Not Scraped)
            </label>
            <input
              id="li-url"
              type="url"
              value={profileUrl}
              onChange={(e) => setProfileUrl(e.target.value)}
              placeholder="https://www.linkedin.com/in/your-handle"
              className="w-full"
            />
          </div>
          <label className="flex items-start gap-2.5 rounded-xl border border-cyan-400/20 bg-cyan-500/5 p-3 text-xs text-slate-200 cursor-pointer self-end">
            <input
              type="checkbox"
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-cyan-400"
            />
            <span>
              I confirm I am providing my own authorized LinkedIn PDF export or text. CareerIntelix AI never scrapes authenticated LinkedIn pages.
            </span>
          </label>
        </div>

        {mode === "pdf" && (
          <form onSubmit={handleImportPdf} className="space-y-4 border-t border-white/10 pt-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                className="flex-1 text-sm"
              />
              <button
                type="submit"
                disabled={submitting}
                className="btn-glow inline-flex items-center justify-center gap-2 px-6 py-3 text-sm disabled:opacity-50"
              >
                <UploadCloud className="h-4 w-4" />
                {submitting ? "Importing PDF..." : "Import & Analyze PDF"}
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Tip: On LinkedIn, click Resources / More → Save to PDF on your own profile, then upload that PDF here.
            </p>
          </form>
        )}

        {mode === "text" && (
          <form onSubmit={handleAnalyzeText} className="space-y-4 border-t border-white/10 pt-4">
            <textarea
              rows={6}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste your LinkedIn Headline, About, Experience, Education, Skills, and Certifications here..."
              className="w-full"
            />
            <button
              type="submit"
              disabled={submitting}
              className="btn-glow inline-flex items-center gap-2 px-6 py-3 text-sm disabled:opacity-50"
            >
              <FileText className="h-4 w-4" />
              {submitting ? "Analyzing..." : "Analyze Pasted Profile"}
            </button>
          </form>
        )}

        {mode === "edit" && (
          <form onSubmit={handleSaveStructuredEdits} className="space-y-4 border-t border-white/10 pt-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">Headline</label>
                <input
                  value={editForm.headline}
                  onChange={(e) => setEditForm((p) => ({ ...p, headline: e.target.value }))}
                  placeholder="Backend Software Engineer | Node.js & Distributed Systems"
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">About</label>
                <textarea
                  rows={4}
                  value={editForm.about}
                  onChange={(e) => setEditForm((p) => ({ ...p, about: e.target.value }))}
                  placeholder="Summary of experience, technical domain, and measurable outcomes..."
                />
              </div>
              <div>
                <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">Skills (comma-separated)</label>
                <input
                  value={editForm.skills}
                  onChange={(e) => setEditForm((p) => ({ ...p, skills: e.target.value }))}
                  placeholder="Node.js, TypeScript, PostgreSQL, Docker"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">Certifications</label>
                <input
                  value={editForm.certifications}
                  onChange={(e) => setEditForm((p) => ({ ...p, certifications: e.target.value }))}
                  placeholder="AWS Certified Developer"
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">Featured Projects</label>
                <input
                  value={editForm.projects}
                  onChange={(e) => setEditForm((p) => ({ ...p, projects: e.target.value }))}
                  placeholder="CareerIntelix AI, Real-time Telemetry Service"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingEdit}
              className="btn-glow inline-flex items-center gap-2 px-6 py-3 text-sm disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {savingEdit ? "Saving..." : "Save Reviewed Profile & Re-evaluate"}
            </button>
          </form>
        )}
      </div>

      {loading && <LoadingSkeleton rows={4} />}

      {!loading && !snapshot && (
        <EmptyState
          icon={BriefcaseBusiness}
          title="No LinkedIn profile imported yet"
          description="Upload your LinkedIn PDF export or paste profile text above to compute completeness, role alignment, and cross-platform consistency with your resume."
        />
      )}

      {!loading && snapshot && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <article className="premium-card p-5">
              <p className="text-xs uppercase tracking-wider text-slate-400">Internal Completeness Score</p>
              <p className="mt-2 text-3xl font-black text-cyan-200">{assessment.internalCompletenessScore ?? 0}%</p>
              <p className="mt-1 text-[11px] text-slate-400">
                {assessment.label || "Internal Profile Assessment (not an official LinkedIn score)"}
              </p>
            </article>
            <article className="premium-card p-5">
              <p className="text-xs uppercase tracking-wider text-slate-400">Target Role Alignment</p>
              <p className="mt-2 text-3xl font-black text-emerald-200">{assessment.targetRoleAlignment ?? 0}%</p>
              <p className="mt-1 text-xs text-slate-400">Source: {snapshot.sourceType?.toUpperCase()}</p>
            </article>
            <article className="premium-card p-5">
              <p className="text-xs uppercase tracking-wider text-slate-400">Resume Consistency Overlap</p>
              <p className="mt-2 text-3xl font-black text-violet-200">
                {consistency.available ? `${consistency.score ?? 0}%` : "N/A"}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {consistency.available ? `Compared with "${consistency.resumeTitle}"` : "Create a resume to compare"}
              </p>
            </article>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <article className="premium-card p-6 space-y-3">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-cyan-300" /> Section Completeness Audit
              </h3>
              <div className="space-y-2">
                {(assessment.checks || []).map((check) => (
                  <div key={check.key} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs">
                    <span className="text-slate-200">{check.label}</span>
                    <span className={check.present ? "text-emerald-300 font-semibold" : "text-amber-300 font-semibold"}>
                      {check.present ? `Complete (+${check.weight})` : `Missing (${check.weight} pts)`}
                    </span>
                  </div>
                ))}
              </div>
            </article>

            <article className="premium-card p-6 space-y-3">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-300" /> Cross-Platform Consistency & Skills
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {(snapshot.skills || []).map((skill) => (
                  <span key={skill} className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-0.5 text-xs text-cyan-200">
                    {skill}
                  </span>
                ))}
                {!(snapshot.skills || []).length && <p className="text-xs text-slate-400">No skills extracted yet.</p>}
              </div>
              {!!(consistency.notes || []).length && (
                <ul className="mt-3 space-y-1.5 border-t border-white/10 pt-3 text-xs text-slate-300">
                  {consistency.notes.map((note, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <AlertCircle className="h-3.5 w-3.5 text-amber-300 mt-0.5 flex-shrink-0" />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          </div>

          <article className="premium-card p-6 space-y-3">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-violet-300" /> AI Profile Recommendations
            </h3>
            {ai.available ? (
              <div className="grid gap-4 md:grid-cols-2 text-xs text-slate-300">
                <div>
                  <p className="font-bold uppercase text-cyan-300 mb-1.5">Headline & About Suggestions</p>
                  <ul className="space-y-1">
                    {[...(ai.headline_suggestions || []), ...(ai.about_suggestions || [])].map((s, idx) => (
                      <li key={idx}>• {s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-bold uppercase text-emerald-300 mb-1.5">Experience & Consistency Notes</p>
                  <ul className="space-y-1">
                    {[...(ai.experience_suggestions || []), ...(ai.consistency_recommendations || [])].map((s, idx) => (
                      <li key={idx}>• {s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <p className="text-xs text-amber-200">
                Deterministic completeness & consistency checks above succeeded. Generative suggestions unavailable ({ai.code || "UNAVAILABLE"}: {ai.message || "Configure valid Gemini credentials to enable AI feedback."}).
              </p>
            )}
          </article>
        </motion.div>
      )}
    </section>
  );
}
