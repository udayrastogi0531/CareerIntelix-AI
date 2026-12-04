import { useEffect, useState } from "react";
import { History, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { api } from "../../api/client";
import Modal from "../ui/Modal";

export default function VersionCompareModal({ open, onClose, resumeId, currentForm, onRestored }) {
  const [versions, setVersions] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(false);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    if (!open || !resumeId) return;
    setLoading(true);
    api
      .get(`/resumes/${resumeId}/versions`)
      .then(({ data }) => {
        const list = data?.versions || [];
        setVersions(list);
        if (list[0]?._id) {
          setSelectedId(list[0]._id);
        } else {
          setSelectedId("");
          setSnapshot(null);
        }
      })
      .catch(() => {
        setVersions([]);
      })
      .finally(() => setLoading(false));
  }, [open, resumeId]);

  useEffect(() => {
    if (!open || !resumeId || !selectedId) return;
    api
      .get(`/resumes/${resumeId}/versions/${selectedId}`)
      .then(({ data }) => {
        setSnapshot(data?.version?.snapshot || null);
      })
      .catch(() => setSnapshot(null));
  }, [open, resumeId, selectedId]);

  const handleRestore = async () => {
    if (!resumeId || !selectedId) return;
    setRestoring(true);
    try {
      const { data } = await api.post(`/resumes/${resumeId}/versions/${selectedId}/restore`);
      toast.success("Resume restored to selected snapshot");
      onRestored?.(data?.resume);
      onClose?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to restore snapshot");
    } finally {
      setRestoring(false);
    }
  };

  const snapSkills = Array.isArray(snapshot?.skills) ? snapshot.skills.join(", ") : String(snapshot?.skills || "");

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Compare Resume Versions"
      subtitle="Inspect saved snapshots side by side against your active draft before restoring."
      maxWidth="max-w-4xl"
    >
      {loading ? (
        <p className="py-8 text-center text-xs text-slate-400">Loading saved snapshots...</p>
      ) : versions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 py-10 text-center text-xs text-slate-400">
          <History className="mx-auto mb-2 h-6 w-6 text-slate-500" />
          No version history saved yet for this resume. Click &ldquo;Save Snapshot&rdquo; when updating your resume.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="max-w-md !rounded-xl !py-2 text-xs"
            >
              {versions.map((ver) => (
                <option key={ver._id} value={ver._id}>
                  {ver.label || "Snapshot"} ({ver.reason}) · {new Date(ver.createdAt).toLocaleString()}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={!selectedId || restoring}
              onClick={handleRestore}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {restoring ? "Restoring..." : "Restore This Version"}
            </button>
          </div>

          {snapshot && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs">
                <p className="font-semibold uppercase tracking-wider text-slate-400">Selected Snapshot</p>
                <div>
                  <span className="font-semibold text-slate-300">Summary:</span>
                  <p className="mt-1 whitespace-pre-wrap text-slate-200">{snapshot.summary || "—"}</p>
                </div>
                <div>
                  <span className="font-semibold text-slate-300">Skills:</span>
                  <p className="mt-1 text-slate-200">{snapSkills || "—"}</p>
                </div>
                <p className="text-slate-400">
                  Experience entries: {(snapshot.experience || []).length} · Projects: {(snapshot.projects || []).length}
                </p>
              </div>

              <div className="space-y-3 rounded-2xl border border-cyan-400/25 bg-cyan-500/5 p-4 text-xs">
                <p className="font-semibold uppercase tracking-wider text-cyan-300">Current Working Draft</p>
                <div>
                  <span className="font-semibold text-slate-300">Summary:</span>
                  <p className="mt-1 whitespace-pre-wrap text-slate-100">{currentForm?.summary || "—"}</p>
                </div>
                <div>
                  <span className="font-semibold text-slate-300">Skills:</span>
                  <p className="mt-1 text-slate-100">{currentForm?.skills || "—"}</p>
                </div>
                <p className="text-slate-400">
                  Experience entries: {(currentForm?.experience || []).filter((e) => e.company || e.role).length} · Projects:{" "}
                  {(currentForm?.projects || []).filter((p) => p.name || p.description).length}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
