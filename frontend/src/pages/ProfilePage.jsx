import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, Copy, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import ErrorBanner from "../components/ErrorBanner";

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isConnectExtensionMode = searchParams.get("connectExtension") === "1";
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [aiDataConsent, setAiDataConsent] = useState(true);
  const [extTokens, setExtTokens] = useState([]);
  const [extLabel, setExtLabel] = useState("Chrome Extension");
  const [newlyCreatedToken, setNewlyCreatedToken] = useState("");
  const [profile, setProfile] = useState({
    experienceLevel: "junior",
    targetRoles: "",
    targetIndustries: "",
    focusSkills: "",
    photoUrl: "",
    headline: "",
    bio: "",
    location: "",
    phone: "",
    linkedin: "",
    github: "",
    portfolio: "",
    skills: "",
    education: "",
    experience: "",
    careerGoal: ""
  });

  const recentActivity = stats?.recentActivityFeed || [];

  const normalizeList = (value) => {
    if (Array.isArray(value)) {
      return value.map((item) => String(item || "").trim()).filter(Boolean);
    }
    if (typeof value === "string") {
      return value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }
    return [];
  };

  useEffect(() => {
    Promise.all([
      api.get("/dashboard/stats"),
      api.get("/profile"),
      api.get("/auth/extension-tokens").catch(() => ({ data: { tokens: [] } }))
    ])
      .then(([statsRes, profileRes, tokRes]) => {
        setStats(statsRes.data.stats || null);
        setExtTokens(tokRes.data?.tokens || []);

        const personalization = profileRes.data.profile?.personalization || {};
        const profileFields = profileRes.data.profile?.profile || {};
        const prefs = profileRes.data.profile?.preferences || {};
        setAiDataConsent(prefs.aiDataConsent !== false);
        setProfile({
          experienceLevel: personalization.experienceLevel || "junior",
          targetRoles: normalizeList(personalization.targetRoles).join(", "),
          targetIndustries: normalizeList(personalization.targetIndustries).join(", "),
          focusSkills: normalizeList(personalization.focusSkills).join(", "),
          photoUrl: profileFields.photoUrl || "",
          headline: profileFields.headline || "",
          bio: profileFields.bio || "",
          location: profileFields.location || "",
          phone: profileFields.phone || "",
          linkedin: profileFields.linkedin || "",
          github: profileFields.github || "",
          portfolio: profileFields.portfolio || "",
          skills: (profileFields.skills || []).join(", "),
          education: (profileFields.education || []).join("\n"),
          experience: (profileFields.experience || []).join("\n"),
          careerGoal: profileFields.careerGoal || ""
        });
      })
      .catch((err) => setError(err.response?.data?.message || "Unable to load profile"));
  }, []);

  const saveProfile = async () => {
    setSaving(true);
    setError("");
    try {
      await api.patch("/profile", {
        personalization: {
          experienceLevel: profile.experienceLevel,
          targetRoles: normalizeList(profile.targetRoles),
          targetIndustries: normalizeList(profile.targetIndustries),
          focusSkills: normalizeList(profile.focusSkills)
        },
        profile: {
          photoUrl: profile.photoUrl,
          headline: profile.headline,
          bio: profile.bio,
          location: profile.location,
          phone: profile.phone,
          linkedin: profile.linkedin,
          github: profile.github,
          portfolio: profile.portfolio,
          skills: profile.skills,
          education: profile.education,
          experience: profile.experience,
          careerGoal: profile.careerGoal
        },
        preferences: {
          aiDataConsent
        }
      });
      toast.success("Profile saved successfully");
    } catch (err) {
      const msg = err.response?.data?.message || "Unable to save profile";
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const deleteAccount = async () => {
    const confirmed = window.confirm(
      "Permanently delete your account and all resumes, analyses, interviews, and saved data? This cannot be undone."
    );
    if (!confirmed) return;

    setDeleting(true);
    setError("");
    try {
      await api.delete("/profile");
      toast.success("Account deleted");
      logout();
      navigate("/auth");
    } catch (err) {
      const msg = err.response?.data?.message || "Unable to delete account";
      setError(msg);
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  };

  const userStats = stats?.userStats || {};

  return (
    <section className="min-h-[calc(100vh-130px)] text-white">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Account</p>
        <h1 className="mt-2 text-4xl font-extrabold">Profile</h1>
      </div>

      <ErrorBanner message={error} />

      <article className="premium-card">
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="h-20 w-20 overflow-hidden rounded-2xl border border-white/10 bg-white/5">
            {profile.photoUrl ? (
              <img src={profile.photoUrl} alt="Profile" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs text-slate-500">Photo</div>
            )}
          </div>
          <div>
            <p className="text-sm text-slate-400">Name</p>
            <p className="text-xl font-bold text-cyan-100">{user?.name || "-"}</p>
            <p className="mt-2 text-sm text-slate-400">Email</p>
            <p className="text-lg font-semibold text-cyan-100">{user?.email || "-"}</p>
          </div>
        </div>
      </article>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <article className="premium-card">
          <p className="text-sm text-slate-400">Total Resumes</p>
          <p className="text-3xl font-extrabold text-emerald-200">{userStats.totalResumes ?? 0}</p>
        </article>
        <article className="premium-card">
          <p className="text-sm text-slate-400">Average ATS Score</p>
          <p className="text-3xl font-extrabold text-violet-200">{userStats.avgATSScore ?? 0}%</p>
        </article>
        <article className="premium-card">
          <p className="text-sm text-slate-400">Interviews Taken</p>
          <p className="text-3xl font-extrabold text-cyan-200">{userStats.interviewsTaken ?? 0}</p>
        </article>
      </div>

      <article className="premium-card mt-6 space-y-4">
        <h2 className="text-xl font-bold text-cyan-100">Personalization</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">Experience Level</label>
            <select value={profile.experienceLevel} onChange={(e) => setProfile((p) => ({ ...p, experienceLevel: e.target.value }))}>
              <option value="student">Student</option>
              <option value="junior">Junior</option>
              <option value="mid">Mid</option>
              <option value="senior">Senior</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">Target Roles</label>
            <input value={profile.targetRoles} onChange={(e) => setProfile((p) => ({ ...p, targetRoles: e.target.value }))} placeholder="Frontend Developer, Fullstack Engineer" />
          </div>
          <div>
            <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">Target Industries</label>
            <input value={profile.targetIndustries} onChange={(e) => setProfile((p) => ({ ...p, targetIndustries: e.target.value }))} placeholder="SaaS, FinTech" />
          </div>
          <div>
            <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">Focus Skills</label>
            <input value={profile.focusSkills} onChange={(e) => setProfile((p) => ({ ...p, focusSkills: e.target.value }))} placeholder="React, Node.js" />
          </div>
        </div>
      </article>

      <article className="premium-card mt-6 space-y-4">
        <h2 className="text-xl font-bold text-cyan-100">Profile Details</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">Photo URL</label>
            <input value={profile.photoUrl} onChange={(e) => setProfile((p) => ({ ...p, photoUrl: e.target.value }))} placeholder="https://..." />
          </div>
          <div>
            <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">Headline</label>
            <input value={profile.headline} onChange={(e) => setProfile((p) => ({ ...p, headline: e.target.value }))} placeholder="Senior Product Designer" />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">Bio</label>
            <textarea rows={3} value={profile.bio} onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))} placeholder="Short professional bio" />
          </div>
          <div>
            <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">Location</label>
            <input value={profile.location} onChange={(e) => setProfile((p) => ({ ...p, location: e.target.value }))} placeholder="Mumbai, IN" />
          </div>
          <div>
            <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">Phone</label>
            <input value={profile.phone} onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))} placeholder="+91 90000 00000" />
          </div>
          <div>
            <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">LinkedIn</label>
            <input value={profile.linkedin} onChange={(e) => setProfile((p) => ({ ...p, linkedin: e.target.value }))} placeholder="https://linkedin.com/in/" />
          </div>
          <div>
            <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">GitHub</label>
            <input value={profile.github} onChange={(e) => setProfile((p) => ({ ...p, github: e.target.value }))} placeholder="https://github.com/" />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">Portfolio</label>
            <input value={profile.portfolio} onChange={(e) => setProfile((p) => ({ ...p, portfolio: e.target.value }))} placeholder="https://yourportfolio.com" />
          </div>
          <div>
            <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">Skills</label>
            <input value={profile.skills} onChange={(e) => setProfile((p) => ({ ...p, skills: e.target.value }))} placeholder="React, Node.js, Product" />
          </div>
          <div>
            <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">Career Goal</label>
            <input value={profile.careerGoal} onChange={(e) => setProfile((p) => ({ ...p, careerGoal: e.target.value }))} placeholder="Lead Product Designer" />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">Education</label>
            <textarea rows={3} value={profile.education} onChange={(e) => setProfile((p) => ({ ...p, education: e.target.value }))} placeholder="B.Tech, IIT Delhi (2018-2022)" />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs uppercase tracking-wider text-slate-400">Experience</label>
            <textarea rows={3} value={profile.experience} onChange={(e) => setProfile((p) => ({ ...p, experience: e.target.value }))} placeholder="Senior Designer, Acme (2022-present)" />
          </div>
        </div>
        <button type="button" className="btn-glow" onClick={saveProfile} disabled={saving}>
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </article>

      <article className="premium-card mt-6">
        <h2 className="text-xl font-bold text-cyan-100">Recent Activity</h2>
        <div className="mt-4 space-y-3">
          {recentActivity.length ? (
            recentActivity.map((item) => (
              <div key={item.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <div>
                  <p className="text-sm text-slate-200">{item.title}</p>
                  {item.detail && <p className="text-xs text-slate-400">{item.detail}</p>}
                </div>
                <span className="text-xs uppercase tracking-[0.2em] text-slate-400">
                  {item.timestamp ? new Date(item.timestamp).toLocaleDateString() : ""}
                </span>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-400">No recorded activity yet.</p>
          )}
        </div>
      </article>

      <article className="premium-card mt-6">
        <h2 className="text-xl font-bold text-cyan-100">Connected CareerIntelix Modules</h2>
        <p className="mt-1 text-xs text-slate-400">
          Sync external evidence and review your unified profile graph, readiness score, and roadmap.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to="/github" className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20">
            GitHub Intelligence
          </Link>
          <Link to="/linkedin" className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20">
            LinkedIn Import
          </Link>
          <Link to="/intelligence" className="rounded-lg border border-indigo-400/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/20">
            Unified Skill Graph
          </Link>
          <Link to="/readiness" className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20">
            Career Readiness
          </Link>
          <Link to="/roadmap" className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20">
            Learning Roadmap
          </Link>
        </div>
      </article>

      <article className={`premium-card mt-6 space-y-4 ${isConnectExtensionMode ? "border-2 border-cyan-400/60 ring-2 ring-cyan-400/20" : "border border-cyan-500/20"}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-cyan-300">
              {isConnectExtensionMode ? "Extension Authorization Flow" : "Browser Extension Access"}
            </p>
            <h2 className="text-lg font-bold text-cyan-100">Connect CareerIntelix Chrome Extension</h2>
            <p className="mt-1 text-xs text-slate-400">
              Authorize the Chrome extension with a revocable, least-privilege token scoped only to job capture, resume lookup, and match checks.
            </p>
          </div>
          {isConnectExtensionMode && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold text-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" /> Ready to Authorize
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={extLabel}
            onChange={(e) => setExtLabel(e.target.value)}
            placeholder="Device label (e.g. Chrome Laptop)"
            className="flex-1 min-w-[180px]"
          />
          <button
            type="button"
            onClick={async () => {
              try {
                const { data } = await api.post("/auth/extension-tokens", { label: extLabel });
                setNewlyCreatedToken(data.token || "");
                if (data.tokenRecord) setExtTokens((prev) => [data.tokenRecord, ...prev]);
                toast.success("Extension connection key ready — click Copy Connection Code!");
              } catch (err) {
                toast.error(err.response?.data?.message || "Failed to generate extension authorization");
              }
            }}
            className="rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
          >
            Authorize Chrome Extension
          </button>
        </div>
        {newlyCreatedToken && (
          <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3.5 text-xs text-emerald-100 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold">1-Click Connection Code (shown once — paste inside Extension Connect screen):</p>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(newlyCreatedToken);
                    toast.success("Connection code copied to clipboard");
                  } catch {
                    toast.info("Select and copy the key shown below");
                  }
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/30"
              >
                <Copy className="h-3 w-3" /> Copy Connection Code
              </button>
            </div>
            <code className="block break-all font-mono text-[11px]">{newlyCreatedToken}</code>
          </div>
        )}
        {extTokens.length > 0 && (
          <div className="space-y-2">
            {extTokens.map((tok) => (
              <div key={tok._id} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs">
                <div>
                  <span className="font-bold text-slate-200">{tok.label}</span>{" "}
                  <span className="font-mono text-slate-400">({tok.tokenPrefix}...)</span>
                  {tok.revokedAt && <span className="ml-2 text-rose-300 font-semibold">Revoked</span>}
                </div>
                {!tok.revokedAt && (
                  <button
                    type="button"
                    onClick={async () => {
                      await api.delete(`/auth/extension-tokens/${tok._id}`);
                      setExtTokens((prev) => prev.map((t) => (t._id === tok._id ? { ...t, revokedAt: new Date().toISOString() } : t)));
                      toast.info("Extension token revoked");
                    }}
                    className="text-rose-300 hover:text-rose-200 font-semibold"
                  >
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </article>

      <article className="premium-card mt-6 border border-cyan-500/20 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-cyan-300" />
          <h2 className="text-lg font-bold text-cyan-100">AI Processing Privacy &amp; Consent</h2>
        </div>
        <label className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5 text-xs text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={aiDataConsent}
            onChange={(e) => setAiDataConsent(e.target.checked)}
            className="!w-auto mt-0.5"
          />
          <span>
            Enable Gemini AI explanations, resume rewrite proposals, and interview feedback on my saved artifacts (deterministic ATS/match engines work offline without sending PII when unchecked; click <strong>Save Profile</strong> above to persist).
          </span>
        </label>
      </article>

      <article className="premium-card mt-6 border border-rose-500/25">
        <h2 className="text-lg font-bold text-rose-200">Data Portability & Account Management</h2>
        <p className="mt-1 text-xs text-slate-400">
          Download a full portable JSON archive of your profile and artifacts, or permanently erase your user record and every V1/V2 collection cleanly.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={exporting}
            onClick={async () => {
              setExporting(true);
              try {
                const { data } = await api.get("/profile/export");
                const blob = new Blob([JSON.stringify(data.exportBundle || data, null, 2)], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "careerintelix-data-export.json";
                a.click();
                URL.revokeObjectURL(url);
                toast.success("Full account data exported");
              } catch {
                toast.error("Data export failed");
              } finally {
                setExporting(false);
              }
            }}
            className="rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50"
          >
            {exporting ? "Exporting..." : "Download Full Data Export (JSON)"}
          </button>
          <button
            type="button"
            onClick={deleteAccount}
            disabled={deleting}
            className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
          >
            {deleting ? "Deleting account..." : "Delete Account & All Data"}
          </button>
        </div>
      </article>
    </section>
  );
}
