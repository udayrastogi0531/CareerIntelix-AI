import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Clock, MessageSquare, Mic, MicOff, Send, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "../api/client";
import ErrorBanner from "../components/ErrorBanner";
import LoadingSkeleton from "../components/LoadingSkeleton";
import { isSpeechRecognitionSupported, startDictation } from "../utils/voiceSpeech";

export default function CommunicationCoachPage() {
  const [prompts, setPrompts] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [scenario, setScenario] = useState("self_intro");
  const [languageMode, setLanguageMode] = useState("English");
  const [customPrompt, setCustomPrompt] = useState("");
  const [transcript, setTranscript] = useState("");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [activeResult, setActiveResult] = useState(null);
  const [error, setError] = useState("");
  const recognitionRef = useRef(null);
  const timerRef = useRef(null);
  const speechSupported = isSpeechRecognitionSupported();

  useEffect(() => {
    Promise.all([
      api.get("/communication/prompts").catch(() => ({ data: { prompts: [] } })),
      api.get("/communication").catch(() => ({ data: { sessions: [] } }))
    ])
      .then(([pRes, sRes]) => {
        const promptList = pRes.data?.prompts || [];
        setPrompts(promptList);
        if (promptList[0]?.prompt) setCustomPrompt(promptList[0].prompt);
        setSessions(sRes.data?.sessions || []);
      })
      .finally(() => setLoading(false));

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      recognitionRef.current?.stop?.();
    };
  }, []);

  useEffect(() => {
    if (!listening) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => setElapsedSec((p) => p + 1), 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [listening]);

  const handleScenarioChange = (nextScenario) => {
    setScenario(nextScenario);
    const match = prompts.find((p) => p.id === nextScenario);
    if (match?.prompt) setCustomPrompt(match.prompt);
  };

  const toggleMic = () => {
    if (listening) {
      recognitionRef.current?.stop?.();
      setListening(false);
      return;
    }
    if (!speechSupported) {
      toast.info("Browser microphone recognition unavailable; type or paste transcript below.");
      return;
    }
    setElapsedSec(0);
    recognitionRef.current = startDictation({
      lang: languageMode === "Hindi" ? "hi-IN" : "en-US",
      onStart: () => setListening(true),
      onTranscript: (text) => setTranscript(text),
      onEnd: () => setListening(false),
      onError: () => setListening(false)
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (transcript.trim().length < 15) {
      toast.error("Please record or enter at least 15 characters.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const { data } = await api.post("/communication/practice", {
        scenario,
        languageMode,
        prompt: customPrompt,
        transcript: transcript.trim(),
        durationSec: elapsedSec
      });
      setActiveResult(data.session);
      setSessions((prev) => [data.session, ...prev]);
      toast.success("Communication coaching feedback ready");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to evaluate communication transcript");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/communication/${id}`);
      setSessions((prev) => prev.filter((s) => s._id !== id));
      if (activeResult?._id === id) setActiveResult(null);
    } catch {
      toast.error("Failed to remove session");
    }
  };

  if (loading) return <LoadingSkeleton lines={5} />;

  return (
    <section className="mx-auto max-w-6xl space-y-6 pb-12 text-white">
      <header className="glass rounded-3xl border border-cyan-400/20 p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">Structured Clarity &amp; Delivery Coach</p>
        <h1 className="mt-1 font-heading text-3xl font-bold">AI Communication Coach</h1>
        <p className="mt-1 text-sm text-slate-300">
          Practice self-introductions, HR stories, STAR answers, and technical explanations in English, Hindi, or Hinglish. Measures structure, grammar, clarity, WPM pace, and filler frequency cleanly — never guessing accent or pronunciation scores.
        </p>
      </header>

      <ErrorBanner message={error} />

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="glass space-y-4 rounded-3xl border border-white/10 p-6 lg:col-span-7">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Practice Scenario</label>
              <select
                value={scenario}
                onChange={(e) => handleScenarioChange(e.target.value)}
                className="!rounded-xl !py-2 text-xs"
              >
                {(prompts.length ? prompts : [
                  { id: "self_intro", label: "Self-Introduction" },
                  { id: "hr_practice", label: "HR Practice" },
                  { id: "star_story", label: "STAR Story" },
                  { id: "technical_explanation", label: "Technical Explanation" }
                ]).map((p) => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
                <option value="custom">Custom Prompt</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">Coaching Language</label>
              <select
                value={languageMode}
                onChange={(e) => setLanguageMode(e.target.value)}
                className="!rounded-xl !py-2 text-xs"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
                <option value="Hinglish">Hinglish</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Practice Prompt</label>
            <input
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="Prompt question you are practicing..."
              className="!rounded-xl !py-2 text-xs"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label className="font-semibold text-slate-300">Response Transcript</label>
              <span className="flex items-center gap-1 text-slate-400">
                <Clock className="h-3 w-3 text-cyan-300" /> {elapsedSec}s elapsed
              </span>
            </div>
            <textarea
              rows={6}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Click Start Mic or type your response clearly..."
              className="!rounded-2xl text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={toggleMic}
              className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-semibold ${
                listening
                  ? "border-rose-400/50 bg-rose-500/20 text-rose-200"
                  : "border-cyan-400/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              {listening ? "Stop Recording" : speechSupported ? "Start Mic" : "Mic Unavailable (Use Text)"}
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="btn-glow inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {submitting ? "Evaluating Clarity..." : "Evaluate Communication"}
            </button>
          </div>
        </form>

        <div className="space-y-4 lg:col-span-5">
          {activeResult ? (
            <div className="glass space-y-4 rounded-3xl border border-emerald-400/25 p-5 text-xs">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 font-heading text-sm font-bold text-emerald-200">
                  <Sparkles className="h-4 w-4" /> Coaching Evaluation
                </h2>
                <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px]">
                  {activeResult.metrics?.wpm || 0} WPM · {activeResult.metrics?.fillerCount || 0} fillers
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <p className="text-[10px] uppercase text-slate-400">Clarity Score</p>
                  <p className="mt-0.5 font-heading text-xl font-bold text-white">{activeResult.evaluation?.clarityScore ?? "—"} / 10</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <p className="text-[10px] uppercase text-slate-400">Structure Score</p>
                  <p className="mt-0.5 font-heading text-xl font-bold text-white">{activeResult.evaluation?.structureScore ?? "—"} / 10</p>
                </div>
              </div>

              <p className="leading-relaxed text-slate-200">{activeResult.evaluation?.coachingSummary}</p>

              {activeResult.evaluation?.improvedRewrite && (
                <div className="rounded-2xl border border-cyan-400/25 bg-cyan-500/10 p-3">
                  <p className="font-semibold text-cyan-200">Polished Rewrite ({activeResult.languageMode})</p>
                  <p className="mt-1 leading-relaxed text-slate-100">{activeResult.evaluation.improvedRewrite}</p>
                </div>
              )}

              {activeResult.evaluation?.grammarNotes?.length > 0 && (
                <ul className="space-y-1 text-slate-300">
                  {activeResult.evaluation.grammarNotes.map((n, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" />
                      <span>{n}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="glass rounded-3xl border border-dashed border-white/15 p-8 text-center text-xs text-slate-400">
              <MessageSquare className="mx-auto mb-2 h-7 w-7 text-cyan-300/70" />
              Submit a transcript to receive structured clarity scores, grammar notes, vocabulary upgrades, and pace telemetry.
            </div>
          )}

          {sessions.length > 0 && (
            <div className="glass rounded-3xl border border-white/10 p-5 space-y-2.5 text-xs">
              <h3 className="font-heading text-sm font-semibold text-white">Recent Practice Sessions</h3>
              <div className="max-h-60 space-y-2 overflow-y-auto">
                {sessions.map((item) => (
                  <div
                    key={item._id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveResult(item)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate font-semibold text-slate-100">
                        {item.scenario} · {item.languageMode}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Clarity {item.evaluation?.clarityScore ?? "—"}/10 · {new Date(item.createdAt).toLocaleDateString()}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item._id)}
                      aria-label="Delete session"
                      className="text-rose-400 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
