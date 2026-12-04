import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import ErrorBanner from "../components/ErrorBanner";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";

const scorePassword = (password = "") => {
  const val = String(password || "");
  let score = 0;
  if (val.length >= 8) score += 1;
  if (val.length >= 12) score += 1;
  if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score += 1;
  if (/\d/.test(val) && /[^A-Za-z0-9]/.test(val)) score += 1;
  const labels = ["Very Weak", "Weak", "Fair", "Good", "Strong"];
  return { score, label: labels[score] || "Weak" };
};

const AuthPage = () => {
  const { isAuthenticated, login, register, setSession } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const oauthHandledRef = useRef(false);
  const [mode, setMode] = useState("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [aiConsent, setAiConsent] = useState(true);
  const [successMsg, setSuccessMsg] = useState("");
  const [oauthProviders, setOauthProviders] = useState([]);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: ""
  });

  useEffect(() => {
    api
      .get("/auth/oauth/providers")
      .then((res) => setOauthProviders(res.data?.providers || []))
      .catch(() => setOauthProviders([]));
  }, []);

  useEffect(() => {
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const oauthError = searchParams.get("error");
    if (oauthError) {
      setError("Google Sign-In was cancelled or denied.");
      return;
    }
    if (!code || !state || oauthHandledRef.current) return;
    oauthHandledRef.current = true;
    setLoading(true);
    setError("");
    api
      .post("/auth/oauth/google/callback", { code, state })
      .then(({ data }) => {
        if (data?.token && data?.user) {
          if (typeof setSession === "function") {
            setSession(data.user, data.token);
          } else {
            localStorage.setItem("career_copilot_token", data.token);
            localStorage.setItem("career_copilot_user", JSON.stringify(data.user));
          }
          navigate("/dashboard", { replace: true });
        } else {
          setError("OAuth login succeeded without an application session.");
        }
      })
      .catch((err) => {
        setError(err.response?.data?.message || "Google Sign-In failed.");
        navigate("/auth", { replace: true });
      })
      .finally(() => setLoading(false));
  }, [searchParams, navigate, setSession]);

  const passwordStrength = useMemo(() => scorePassword(form.password), [form.password]);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const onChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setLoading(true);

    if (mode === "register") {
      if (form.password !== form.confirmPassword) {
        setError("Passwords do not match");
        setLoading(false);
        return;
      }
    }

    try {
      if (mode === "login") {
        await login({ email: form.email, password: form.password });
        navigate("/dashboard", { replace: true });
      } else {
        await register({
          name: form.name,
          email: form.email,
          password: form.password
        });
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#020617] px-6 py-12 text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(0,255,255,0.15),transparent_50%)]" />
      <div className="pointer-events-none absolute -left-16 top-24 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-16 h-72 w-72 rounded-full bg-cyan-300/10 blur-3xl" />

      <div className="relative z-10 w-full max-w-5xl grid-cols-1 gap-10 md:grid md:grid-cols-2">
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="hidden md:flex md:flex-col md:justify-center"
        >
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">CareerIntelix AI</p>
          <h1 className="mt-4 text-5xl font-extrabold leading-tight text-white">Welcome to your new interview edge.</h1>
          <p className="mt-5 max-w-md text-slate-300">
            Unlock resume intelligence, smarter job targeting, and AI interview prep with a premium workflow.
          </p>
          <div className="mt-8 space-y-4 text-sm text-slate-300">
            <p className="rounded-lg border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">Real-time ATS analysis and skill-gap clarity.</p>
            <p className="rounded-lg border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">Job matching that blends AI reasoning with logic.</p>
            <p className="rounded-lg border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">Mock interviews that actually improve your answers.</p>
          </div>
        </motion.section>

        <motion.section
          key={mode}
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.35 }}
          className="rounded-2xl border border-white/15 bg-white/5 p-7 shadow-[0_24px_80px_rgba(2,6,23,0.6)] backdrop-blur-xl md:p-8"
        >
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-2xl font-bold">{mode === "login" ? "Welcome Back" : "Create Account"}</h2>
            <div className="rounded-full border border-white/15 bg-slate-900/60 px-2 py-1 text-xs text-cyan-300">Secure Auth</div>
          </div>

          <div className="mb-7 grid grid-cols-2 rounded-xl border border-white/10 bg-slate-900/50 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
                setSuccessMsg("");
              }}
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition duration-300 ${
                mode === "login" ? "bg-cyan-400 text-slate-900" : "text-slate-300 hover:bg-white/5"
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
                setSuccessMsg("");
              }}
              className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition duration-300 ${
                mode === "register" ? "bg-cyan-400 text-slate-900" : "text-slate-300 hover:bg-white/5"
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            {mode === "register" && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                <label className="mb-2 block text-sm font-medium text-slate-300">Full Name</label>
                <input
                  name="name"
                  placeholder="John Doe"
                  value={form.name}
                  onChange={onChange}
                  required
                  className="w-full rounded-xl border border-white/15 bg-[#0f172a] px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition duration-300 focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/25"
                />
              </motion.div>
            )}

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">Email</label>
              <input
                name="email"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={onChange}
                required
                className="w-full rounded-xl border border-white/15 bg-[#0f172a] px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition duration-300 focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/25"
              />
              {mode === "register" && form.password && (
                <div className="mt-2 space-y-1">
                  <div className="grid grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-1 rounded-full ${
                          passwordStrength.score >= step
                            ? passwordStrength.score >= 3
                              ? "bg-emerald-400"
                              : "bg-amber-400"
                            : "bg-white/10"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-300">
                    Password Strength: <span className="font-bold text-cyan-300">{passwordStrength.label}</span>
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">Password</label>
              <input
                name="password"
                type="password"
                placeholder="Enter your password"
                value={form.password}
                onChange={onChange}
                required
                className="w-full rounded-xl border border-white/15 bg-[#0f172a] px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition duration-300 focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/25"
              />
              {mode === "register" && form.password && (
                <div className="mt-2 space-y-1">
                  <div className="grid grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-1 rounded-full ${
                          passwordStrength.score >= step
                            ? passwordStrength.score >= 3
                              ? "bg-emerald-400"
                              : "bg-amber-400"
                            : "bg-white/10"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-300">
                    Password Strength: <span className="font-bold text-cyan-300">{passwordStrength.label}</span>
                  </p>
                </div>
              )}
            </div>

            {mode === "register" && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                <label className="mb-2 block text-sm font-medium text-slate-300">Confirm Password</label>
                <input
                  name="confirmPassword"
                  type="password"
                  placeholder="Confirm your password"
                  value={form.confirmPassword}
                  onChange={onChange}
                  required
                  className="w-full rounded-xl border border-white/15 bg-[#0f172a] px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition duration-300 focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/25"
                />
              </motion.div>
            )}

            {mode === "login" && (
              <div className="flex items-center justify-between text-xs text-slate-400">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-white/20 bg-slate-900 text-cyan-300"
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={() => navigate("/forgot-password")}
                  className="text-cyan-300 hover:text-cyan-200"
                >
                  Forgot password?
                </button>
              </div>
            )}

            {mode === "register" && (
              <label className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={aiConsent}
                  onChange={(e) => setAiConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/20 bg-slate-900 text-cyan-300"
                />
                <span>
                  I consent to CareerIntelix AI processing submitted resumes, job descriptions, and practice transcripts to generate deterministic diagnostics and optional Gemini AI feedback (never selling data or training public models). Review{" "}
                  <Link to="/privacy" className="font-semibold text-cyan-300 underline hover:text-cyan-200">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
            )}

            <ErrorBanner message={error} />
            {successMsg && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
                {successMsg}
              </div>
            )}

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={loading}
              className="mt-2 w-full rounded-xl bg-cyan-400 px-6 py-3 font-bold text-slate-900 shadow-[0_0_26px_rgba(34,211,238,0.35)] transition duration-300 hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "AI analyzing..." : mode === "login" ? "Login" : "Create Account"}
            </motion.button>
          </form>

          {oauthProviders.length > 0 && (
            <div className="mt-5 border-t border-white/10 pt-4 space-y-2">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold text-center">
                Single Sign-On (OAuth)
              </p>
              <div className="grid grid-cols-2 gap-2">
                {oauthProviders.map((prov) => (
                  <button
                    key={prov.id}
                    type="button"
                    disabled={!prov.configured}
                    onClick={async () => {
                      try {
                        const { data } = await api.get(`/auth/oauth/${prov.id}`);
                        if (data?.authUrl) window.location.assign(data.authUrl);
                      } catch (err) {
                        setError(err.response?.data?.message || `${prov.label} SSO unavailable`);
                      }
                    }}
                    className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10 disabled:opacity-45"
                    title={prov.configured ? `Continue with ${prov.label}` : `${prov.label} OAuth client credentials not configured`}
                  >
                    {prov.label} {prov.configured ? "SSO" : "(Unconfigured)"}
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="mt-5 text-center text-sm text-slate-400">
            {mode === "login" ? "New here? " : "Already registered? "}
            <button
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
              }}
              className="font-semibold text-cyan-300 transition hover:text-cyan-200"
            >
              {mode === "login" ? "Create an account" : "Sign in"}
            </button>
          </p>
        </motion.section>
      </div>
    </main>
  );
}

export default AuthPage;
