import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  BarChart3,
  Clock,
  Mic,
  MicOff,
  Pause,
  Play,
  Send,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../api/client";
import ErrorBanner from "../components/ErrorBanner";
import { isSpeechRecognitionSupported, isSpeechSynthesisSupported, speakText, startDictation, stopSpeaking } from "../utils/voiceSpeech";

const INTERVIEW_MODES = [
  { id: "behavioral", label: "Behavioral (STAR)" },
  { id: "technical", label: "Technical Deep Dive" },
  { id: "hr", label: "HR & Culture Fit" },
  { id: "resume", label: "Resume Grill" },
  { id: "job", label: "Target JD Match" },
  { id: "viva", label: "Academic Viva / Project Defense" },
  { id: "campus", label: "Campus Placement Prep" },
  { id: "system_design", label: "System Design Architecture" },
  { id: "custom", label: "Custom Focus" }
];

const STATE_BADGES = {
  INITIALIZING: "border-slate-400/30 bg-slate-500/10 text-slate-200",
  READY: "border-cyan-400/35 bg-cyan-500/15 text-cyan-200",
  AI_SPEAKING: "border-indigo-400/35 bg-indigo-500/15 text-indigo-200",
  LISTENING: "border-rose-400/40 bg-rose-500/15 text-rose-200",
  TRANSCRIBING: "border-amber-400/35 bg-amber-500/15 text-amber-200",
  EVALUATING: "border-violet-400/40 bg-violet-500/15 text-violet-200",
  GENERATING_FOLLOWUP: "border-cyan-400/40 bg-cyan-500/15 text-cyan-200",
  PAUSED: "border-amber-400/35 bg-amber-500/15 text-amber-200",
  COMPLETED: "border-emerald-400/40 bg-emerald-500/15 text-emerald-200",
  ERROR: "border-rose-500/40 bg-rose-500/15 text-rose-200"
};

export default function InterviewPage() {
  const [searchParams] = useSearchParams();
  const [resumes, setResumes] = useState([]);
  const [jobDescriptions, setJobDescriptions] = useState([]);
  const [capabilities, setCapabilities] = useState(null);
  const [resumeId, setResumeId] = useState("");
  const [jobDescriptionId, setJobDescriptionId] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [interviewMode, setInterviewMode] = useState("behavioral");
  const [difficulty, setDifficulty] = useState("adaptive");
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [language, setLanguage] = useState("English");

  const [session, setSession] = useState(null);
  const [studioState, setStudioState] = useState("READY");
  const [activeIndex, setActiveIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [turnFeedbacks, setTurnFeedbacks] = useState({});
  const [error, setError] = useState("");
  const [generating, setGenerating] = useState(false);
  const [submittingTurn, setSubmittingTurn] = useState(false);
  const [submittingAll, setSubmittingAll] = useState(false);

  const [listeningIndex, setListeningIndex] = useState(-1);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [micLevels, setMicLevels] = useState([18, 28, 22, 34, 26, 20, 30, 18]);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const recognitionRef = useRef(null);
  const timerRef = useRef(null);
  const audioCleanupRef = useRef(null);

  const speechSupported = isSpeechRecognitionSupported();
  const ttsSupported = isSpeechSynthesisSupported();

  useEffect(() => {
    api
      .get("/resumes")
      .then(({ data }) => {
        const list = data?.resumes || [];
        setResumes(list);
        if (list[0]?._id) setResumeId(list[0]._id);
      })
      .catch(() => setError("Unable to load resumes"));

    api.get("/interviews/capabilities").then(({ data }) => setCapabilities(data?.capabilities || null)).catch(() => {});
    api.get("/job/descriptions").then(({ data }) => setJobDescriptions(data?.descriptions || [])).catch(() => {});

    const sessionIdParam = searchParams.get("sessionId");
    const companyParam = searchParams.get("company");
    const roleParam = searchParams.get("role");
    const modeParam = searchParams.get("mode");
    if (companyParam) setCompany(companyParam);
    if (roleParam) setRole(roleParam);
    if (modeParam && INTERVIEW_MODES.some((m) => m.id === modeParam)) setInterviewMode(modeParam);
    if (sessionIdParam) {
      api
        .get(`/interviews/${sessionIdParam}`)
        .then(({ data }) => {
          if (data?.session) {
            setSession(data.session);
            setAnswers(data.session.answers || []);
            setStudioState(data.session.state || "READY");
          }
        })
        .catch(() => {});
    }
    return () => {
      stopSpeaking();
      if (timerRef.current) clearInterval(timerRef.current);
      recognitionRef.current?.stop?.();
      audioCleanupRef.current?.();
    };
  }, [searchParams]);

  useEffect(() => {
    if (listeningIndex === -1) {
      if (timerRef.current) clearInterval(timerRef.current);
      audioCleanupRef.current?.();
      audioCleanupRef.current = null;
      return;
    }
    timerRef.current = setInterval(() => setElapsedSec((prev) => prev + 1), 1000);

    let cancelled = false;
    let rafId = 0;
    const startAudioMeter = async () => {
      try {
        if (!navigator?.mediaDevices?.getUserMedia) return;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const ctx = new AudioCtx();
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 32;
        src.connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          if (cancelled) return;
          analyser.getByteFrequencyData(dataArray);
          const bars = Array.from({ length: 8 }, (_, idx) => {
            const val = dataArray[idx * 2] ?? 0;
            return Math.max(14, Math.min(100, Math.round((val / 255) * 100)));
          });
          setMicLevels(bars);
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
        audioCleanupRef.current = () => {
          cancelAnimationFrame(rafId);
          stream.getTracks().forEach((t) => t.stop());
          ctx.close().catch(() => {});
        };
      } catch {
        // Headless/restricted environments fall back cleanly without breaking speech input
      }
    };
    startAudioMeter();

    return () => {
      cancelled = true;
      if (timerRef.current) clearInterval(timerRef.current);
      audioCleanupRef.current?.();
      audioCleanupRef.current = null;
    };
  }, [listeningIndex]);

  const generate = async () => {
    setGenerating(true);
    setStudioState("INITIALIZING");
    setError("");
    try {
      const { data } = await api.post("/interviews/generate", {
        resumeId,
        company: company.trim(),
        role: role.trim(),
        interviewMode,
        difficulty,
        durationMinutes: Number(durationMinutes),
        language,
        jobDescriptionId: jobDescriptionId || undefined
      });
      const created = data.session;
      setSession(created);
      setAnswers((created?.questions || []).map(() => ""));
      setTurnFeedbacks({});
      setActiveIndex(0);
      setStudioState(created?.state || "READY");
      if (autoSpeak && ttsSupported && created?.questions?.[0]) {
        speakText(created.questions[0], {
          onStart: () => setStudioState("AI_SPEAKING"),
          onEnd: () => setStudioState("READY")
        });
      }
    } catch (err) {
      setStudioState("ERROR");
      setError(err.response?.data?.message || "Unable to generate interview");
    } finally {
      setGenerating(false);
    }
  };

  const toggleMic = (idx) => {
    if (listeningIndex === idx) {
      recognitionRef.current?.stop?.();
      setListeningIndex(-1);
      setStudioState("READY");
      return;
    }
    if (!speechSupported) {
      toast.info("Browser speech dictation unavailable — type your response directly.");
      return;
    }
    stopSpeaking();
    setElapsedSec(0);
    const langCode = language === "Hindi" ? "hi-IN" : "en-US";
    const instance = startDictation({
      lang: langCode,
      onStart: () => {
        setListeningIndex(idx);
        setStudioState("LISTENING");
      },
      onTranscript: (text) => {
        setAnswers((prev) => {
          const copy = [...prev];
          copy[idx] = text;
          return copy;
        });
      },
      onEnd: () => {
        setListeningIndex(-1);
        setStudioState("READY");
      },
      onError: () => {
        setListeningIndex(-1);
        setStudioState("READY");
      }
    });
    recognitionRef.current = instance;
  };

  const handleEvaluateTurn = async (idx, finishSession = false) => {
    if (!session) return;
    const transcript = String(answers[idx] || "").trim();
    if (!transcript) {
      toast.error("Please record or type an answer before evaluating.");
      return;
    }
    setSubmittingTurn(true);
    setStudioState("EVALUATING");
    setError("");
    try {
      const { data } = await api.post(`/interviews/${session._id}/turn`, {
        questionIndex: idx,
        question: session.questions[idx],
        transcript,
        durationSec: elapsedSec || Math.max(15, transcript.split(/\s+/).length * 0.45),
        finishSession
      });
      setSession(data.session);
      setTurnFeedbacks((prev) => ({ ...prev, [idx]: data.turn }));
      setStudioState(data.session?.state || "READY");
      toast.success(`Turn ${idx + 1} evaluated (${data.turn?.rubricScore ?? "—"}/10)`);
    } catch (err) {
      setStudioState("ERROR");
      setError(err.response?.data?.message || "Unable to evaluate interview turn");
    } finally {
      setSubmittingTurn(false);
    }
  };

  const submitAllAnswers = async () => {
    if (!session) return;
    setSubmittingAll(true);
    setStudioState("EVALUATING");
    setError("");
    try {
      const { data } = await api.post(`/interviews/${session._id}/evaluate`, { answers });
      setSession(data.session);
      setStudioState("COMPLETED");
      toast.success("Full interview evaluation completed");
    } catch (err) {
      setStudioState("ERROR");
      setError(err.response?.data?.message || "Evaluation failed");
    } finally {
      setSubmittingAll(false);
    }
  };

  const togglePause = async () => {
    if (!session) return;
    const nextState = studioState === "PAUSED" ? "READY" : "PAUSED";
    try {
      const { data } = await api.post(`/interviews/${session._id}/state`, { state: nextState });
      setSession(data.session);
      setStudioState(nextState);
    } catch {
      setStudioState(nextState);
    }
  };

  const questions = session?.questions || [];
  const currentQuestion = questions[activeIndex] || "";
  const activeTurn = turnFeedbacks[activeIndex] || (session?.turns || []).find((t) => t.turnIndex === activeIndex);

  return (
    <section className="mx-auto max-w-6xl space-y-6 pb-12 text-white">
      <div className="glass flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-cyan-400/20 p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">Real-Time Interview Studio</p>
          <h1 className="mt-1 font-heading text-3xl font-bold">AI Voice &amp; Adaptive Interview Coach</h1>
          <p className="mt-1 text-sm text-slate-300">
            Turn-based Web Speech &amp; adaptive follow-up coaching. Scores reflect transcript substance, WPM pace, and filler density only — never emotion or accent.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${STATE_BADGES[studioState] || STATE_BADGES.READY}`}>
            State: {studioState}
          </span>
          {session?._id && (
            <Link
              to={`/interview/${session._id}/results`}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-cyan-400/35 bg-cyan-500/15 px-3.5 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
            >
              <BarChart3 className="h-3.5 w-3.5" /> Analytics Report
            </Link>
          )}
        </div>
      </div>

      <ErrorBanner message={error} />

      {!session && (
        <div className="glass space-y-5 rounded-3xl border border-white/10 p-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Select Resume *</label>
              <select value={resumeId} onChange={(e) => setResumeId(e.target.value)} className="!rounded-xl !py-2.5 text-sm">
                {resumes.map((r) => (
                  <option key={r._id} value={r._id}>{r.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Optional Saved Job Description</label>
              <select value={jobDescriptionId} onChange={(e) => setJobDescriptionId(e.target.value)} className="!rounded-xl !py-2.5 text-sm">
                <option value="">None (use Resume + Role/Company)</option>
                {jobDescriptions.map((jd) => (
                  <option key={jd._id} value={jd._id}>
                    {jd.title || "JD"}{jd.company ? ` @ ${jd.company}` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Target Company *</label>
              <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g., Stripe" className="!rounded-xl !py-2.5 text-sm" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Target Role *</label>
              <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g., Backend Engineer" className="!rounded-xl !py-2.5 text-sm" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Interview Mode (9)</label>
              <select value={interviewMode} onChange={(e) => setInterviewMode(e.target.value)} className="!rounded-xl !py-2 text-xs">
                {INTERVIEW_MODES.map((m) => (
                  <option key={m.id} value={m.id}>{m.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Difficulty</label>
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="!rounded-xl !py-2 text-xs">
                <option value="adaptive">Adaptive Curve</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Duration (mins)</label>
              <select value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className="!rounded-xl !py-2 text-xs">
                <option value={10}>10 mins</option>
                <option value={20}>20 mins</option>
                <option value={30}>30 mins</option>
                <option value={45}>45 mins</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Language</label>
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className="!rounded-xl !py-2 text-xs">
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
                <option value="Hinglish">Hinglish</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-xs">
            <span>
              Voice Adapter: <strong className="text-cyan-200">{capabilities?.defaultAdapter || "web_speech"}</strong> ·{" "}
              {speechSupported ? "Microphone dictation supported" : "Text fallback active (mic unsupported in environment)"}
            </span>
            <label className="inline-flex items-center gap-2 text-slate-300">
              <input type="checkbox" checked={autoSpeak} onChange={(e) => setAutoSpeak(e.target.checked)} className="!w-auto" />
              Read questions aloud (TTS)
            </label>
          </div>

          <button
            type="button"
            onClick={generate}
            disabled={generating || !resumeId || !company.trim() || !role.trim()}
            className="btn-glow w-full py-3 text-sm font-semibold disabled:opacity-50"
          >
            {generating ? "Generating Interview Questions..." : "Generate Interview Questions"}
          </button>
        </div>
      )}

      {!!session && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <div className="glass rounded-3xl border border-white/10 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-sm font-semibold text-white">Questions ({questions.length})</h2>
                <button
                  type="button"
                  onClick={togglePause}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/10"
                >
                  {studioState === "PAUSED" ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                  {studioState === "PAUSED" ? "Resume" : "Pause"}
                </button>
              </div>
              <div className="space-y-2">
                {questions.map((q, idx) => {
                  const done = Boolean(turnFeedbacks[idx] || (session.turns || []).some((t) => t.turnIndex === idx));
                  return (
                    <button
                      key={`${idx}-${q.slice(0, 12)}`}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`w-full rounded-2xl border p-3 text-left text-xs transition ${
                        activeIndex === idx
                          ? "border-cyan-400/50 bg-cyan-500/15 text-white"
                          : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-cyan-300">Q{idx + 1}</span>
                        {done && <span className="text-[10px] font-bold text-emerald-300">Evaluated</span>}
                      </div>
                      <p className="mt-1 line-clamp-2">{q}</p>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={submitAllAnswers}
                disabled={submittingAll || answers.some((a) => !String(a || "").trim())}
                className="w-full rounded-2xl border border-emerald-400/35 bg-emerald-500/15 py-2.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-40"
              >
                {submittingAll ? "Finalizing Session..." : "Submit All & Finalize Evaluation"}
              </button>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-8">
            <div className="glass rounded-3xl border border-cyan-400/20 p-6 space-y-4">
              {/* Interview Room Header: Connection state, Progress, Timer, Speaking/Listening meter */}
              <div className="rounded-2xl border border-white/10 bg-slate-950/55 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          studioState === "LISTENING"
                            ? "bg-rose-400 animate-pulse"
                            : studioState === "AI_SPEAKING"
                            ? "bg-indigo-400 animate-pulse"
                            : studioState === "PAUSED"
                            ? "bg-amber-400"
                            : "bg-emerald-400"
                        }`}
                      />
                      {studioState === "LISTENING"
                        ? "Microphone Listening"
                        : studioState === "AI_SPEAKING"
                        ? "AI Reading Question"
                        : studioState === "EVALUATING"
                        ? "Evaluating Response..."
                        : studioState === "PAUSED"
                        ? "Session Paused"
                        : speechSupported
                        ? "WebSpeech Connected"
                        : "Typed Interview Mode"}
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-300">
                      Gemini Live WS: {capabilities?.liveEnabled ? "Enabled" : "Off (Turn-Based Mode)"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-cyan-200">
                      {String(Math.floor(elapsedSec / 60)).padStart(2, "0")}:{String(elapsedSec % 60).padStart(2, "0")}
                    </span>
                    {listeningIndex === activeIndex && (
                      <div aria-label="Live Microphone Activity" className="flex h-5 items-end gap-0.5 px-1">
                        {micLevels.map((lvl, bIdx) => (
                          <span
                            key={bIdx}
                            className="w-1 rounded-full bg-rose-400 transition-all duration-100"
                            style={{ height: `${Math.max(20, lvl)}%` }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-indigo-400 transition-all duration-300"
                    style={{ width: `${Math.round(((activeIndex + 1) / Math.max(1, questions.length)) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                  Question {activeIndex + 1} of {questions.length} · {session.questionMeta?.[activeIndex]?.difficulty || "Adaptive"}
                </span>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-300">
                    <Clock className="h-3 w-3 text-cyan-300" /> {elapsedSec}s
                  </span>
                  {ttsSupported && (
                    <button
                      type="button"
                      onClick={() =>
                        studioState === "AI_SPEAKING"
                          ? (stopSpeaking(), setStudioState("READY"))
                          : speakText(currentQuestion, {
                              onStart: () => setStudioState("AI_SPEAKING"),
                              onEnd: () => setStudioState("READY")
                            })
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/10"
                    >
                      {studioState === "AI_SPEAKING" ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                      {studioState === "AI_SPEAKING" ? "Stop Audio" : "Speak"}
                    </button>
                  )}
                </div>
              </div>

              <h2 className="font-heading text-lg font-semibold text-white">{currentQuestion}</h2>

              <div className="rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs">
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                  <span className="font-semibold uppercase tracking-wider text-cyan-300">Live Transcript Capture</span>
                  <span>{String(answers[activeIndex] || "").trim().split(/\s+/).filter(Boolean).length} words captured</span>
                </div>
                <p className="text-slate-200 min-h-[20px]">
                  {answers[activeIndex]?.trim()
                    ? answers[activeIndex]
                    : listeningIndex === activeIndex
                    ? "Listening... speak clearly into your microphone."
                    : "Click Start Mic Dictation or type your response below."}
                </p>
              </div>

              <textarea
                rows={6}
                value={answers[activeIndex] || ""}
                onChange={(e) =>
                  setAnswers((prev) => {
                    const copy = [...prev];
                    copy[activeIndex] = e.target.value;
                    return copy;
                  })
                }
                placeholder="Respond via microphone or type a structured STAR answer..."
                className="!rounded-2xl text-sm"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => toggleMic(activeIndex)}
                  className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-semibold transition ${
                    listeningIndex === activeIndex
                      ? "border-rose-400/50 bg-rose-500/20 text-rose-200"
                      : "border-cyan-400/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
                  }`}
                >
                  {listeningIndex === activeIndex ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  {listeningIndex === activeIndex ? "Stop Mic" : "Start Mic Dictation"}
                </button>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={submittingTurn}
                    onClick={() => handleEvaluateTurn(activeIndex, activeIndex === questions.length - 1)}
                    className="btn-glow inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {submittingTurn ? "Evaluating Turn..." : "Evaluate Turn"}
                  </button>
                </div>
              </div>
            </div>

            {activeTurn && (
              <div className="glass rounded-3xl border border-emerald-400/25 bg-emerald-500/5 p-5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-heading text-sm font-bold text-emerald-200">
                    <Trophy className="h-4 w-4" /> Turn Feedback ({activeTurn.rubricScore}/10)
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] text-slate-200">
                    {activeTurn.wpm || 0} WPM · {activeTurn.fillerCount || 0} filler words
                  </span>
                </div>
                <p className="text-slate-200">{activeTurn.feedback}</p>
                {activeTurn.followUpQuestion && (
                  <div className="rounded-2xl border border-cyan-400/25 bg-cyan-500/10 p-3">
                    <p className="flex items-center gap-1 font-semibold text-cyan-200">
                      <Zap className="h-3.5 w-3.5" /> Suggested Adaptive Follow-Up
                    </p>
                    <p className="mt-1 text-slate-100">{activeTurn.followUpQuestion}</p>
                  </div>
                )}
              </div>
            )}

            {session?.evaluation?.overallScore != null && (
              <div className="glass flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-cyan-400/30 p-5">
                <div className="flex items-center gap-3">
                  <Sparkles className="h-6 w-6 text-cyan-300" />
                  <div>
                    <p className="text-xs uppercase tracking-wider text-slate-400">Session Score</p>
                    <p className="font-heading text-2xl font-bold text-white">{session.evaluation.overallScore} / 10</p>
                  </div>
                </div>
                <Link
                  to={`/interview/${session._id}/results`}
                  className="btn-glow px-5 py-2.5 text-xs font-semibold"
                >
                  Open Detailed Analytics &amp; Export
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
