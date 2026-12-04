import { useEffect, useRef, useState } from "react";
import { FileUp, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import EmptyState from "../components/EmptyState";
import SectionHeader from "../components/SectionHeader";

export default function ResumeUploadPage() {
  const navigate = useNavigate();
  const [resumes, setResumes] = useState([]);
  const [resumeId, setResumeId] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [parsedResume, setParsedResume] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    api.get("/resumes")
      .then(({ data }) => {
        const items = data.resumes || [];
        setResumes(items);
        if (items[0]?._id) {
          setResumeId(items[0]._id);
        }
      })
      .catch(() => {
        toast.error("Unable to load resumes");
      });
  }, []);

  const uploadFile = async (file) => {
    if (!file) {
      return;
    }

    const payload = new FormData();
    payload.append("resume", file);
    if (resumeId) {
      payload.append("resumeId", resumeId);
    }

    setUploading(true);
    setUploadProgress(15);
    setParsedResume(null);
    try {
      const { data } = await api.post("/resumes/upload", payload, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadProgress(Math.min(95, Math.round((evt.loaded / evt.total) * 100)));
          }
        }
      });
      setUploadProgress(100);
      toast.success("Resume uploaded and parsed successfully");
      if (data?.resume?._id) {
        setParsedResume(data.resume);
      }
    } catch (error) {
      const message = error?.response?.data?.message || "Resume upload failed";
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  const onDrop = async (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    await uploadFile(file);
  };

  return (
    <section className="min-h-[calc(100vh-130px)] text-white">
      <SectionHeader
        eyebrow="Upload Module"
        title="Upload Resume"
        subtitle="Drag and drop PDF or DOCX to parse text and update your resume profile."
        className="mb-8"
      />

      <article className="premium-card space-y-4">
        {!resumes.length && (
          <EmptyState
            icon={FileUp}
            title="No resumes yet"
            description="Upload a resume to create your first profile. We will parse it and populate your builder instantly."
            ctaLabel="Open Resume Builder"
            href="/builder"
          />
        )}

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-300">Target Resume</label>
          <select value={resumeId} onChange={(e) => setResumeId(e.target.value)} disabled={!resumes.length}>
            {resumes.map((resume) => (
              <option key={resume._id} value={resume._id}>
                {resume.title || "Untitled Resume"}
              </option>
            ))}
          </select>
        </div>

        <div
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
          className={`rounded-xl border-2 border-dashed p-8 text-center transition ${
            isDragging ? "border-cyan-300 bg-cyan-500/10" : "border-cyan-500/35 bg-slate-900/30"
          }`}
        >
          <p className="text-lg font-semibold text-cyan-100">Drop PDF or DOCX here</p>
          <p className="mt-2 text-sm text-slate-400">Max file size 8MB</p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="btn-glow mt-4 disabled:opacity-60"
          >
            {uploading ? "Uploading..." : "Choose File"}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept="application/pdf,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(event) => uploadFile(event.target.files?.[0])}
          />
          {uploading && (
            <div className="mx-auto mt-4 max-w-xs">
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full bg-cyan-400 transition-all" style={{ width: `${uploadProgress}%` }} />
              </div>
              <p className="mt-1 text-xs text-slate-300">Uploading &amp; parsing document... {uploadProgress}%</p>
            </div>
          )}
        </div>

        {parsedResume && (
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-semibold text-emerald-200">
                <CheckCircle2 className="h-4 w-4" />
                <span>Parsed &ldquo;{parsedResume.title || "Uploaded Resume"}&rdquo;</span>
              </div>
              <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] uppercase tracking-wider text-slate-200">
                Source: {parsedResume.parsedTextSource === "ocr" ? "OCR Fallback (Verify fields carefully)" : "Document Text Layer"}
              </span>
            </div>
            {parsedResume.skills?.length > 0 && (
              <p className="text-slate-200">
                <span className="font-semibold text-slate-300">Detected Skills:</span> {parsedResume.skills.slice(0, 15).join(", ")}
              </p>
            )}
            {parsedResume.parsedText && (
              <p className="line-clamp-3 rounded-xl border border-white/10 bg-slate-950/50 p-3 text-slate-300">
                {parsedResume.parsedText.slice(0, 420)}
              </p>
            )}
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate(`/builder?resumeId=${parsedResume._id}`)}
                className="btn-glow px-4 py-2 text-xs font-semibold"
              >
                Review &amp; Edit in Resume Studio
              </button>
              <Link
                to={`/ats?resumeId=${parsedResume._id}`}
                className="rounded-2xl border border-white/15 bg-white/5 px-4 py-2 font-semibold text-slate-200 hover:bg-white/10"
              >
                Run Deterministic ATS Scan
              </Link>
            </div>
          </div>
        )}
      </article>
    </section>
  );
}
