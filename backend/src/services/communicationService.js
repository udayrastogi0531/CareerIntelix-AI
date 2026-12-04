import { CommunicationSession } from "../models/CommunicationSession.js";
import { evaluateCommunicationWithAI } from "./aiService.js";
import { trackActivity } from "./activityService.js";

const FILLER_WORDS = ["um", "uh", "like", "you know", "actually", "basically", "so yeah", "kind of"];

export const SCENARIO_PROMPTS = [
  {
    id: "self_intro",
    label: "Self-Introduction (60-90s)",
    prompt: "Tell me about yourself, your core engineering strengths, and what kind of role you are targeting next."
  },
  {
    id: "hr_practice",
    label: "HR Behavioral Fit",
    prompt: "Describe a time you handled a tight deadline or disagreement within a team while keeping delivery on track."
  },
  {
    id: "star_story",
    label: "STAR Achievement Story",
    prompt: "Walk me through a project you built or improved using Situation, Task, Action, and measurable Result."
  },
  {
    id: "technical_explanation",
    label: "Explain Technical Architecture Simply",
    prompt: "Explain one backend or system design decision you made to a non-specialist stakeholder."
  }
];

export const analyzeTranscriptDelivery = (transcript, durationSec = 0) => {
  const raw = String(transcript || "").trim();
  const words = raw ? raw.split(/\s+/).filter(Boolean) : [];
  const lower = raw.toLowerCase();

  const fillerBreakdown = {};
  let fillerCount = 0;
  for (const phrase of FILLER_WORDS) {
    const regex = new RegExp(`\\b${phrase.replace(/\s+/g, "\\s+")}\\b`, "g");
    const hits = (lower.match(regex) || []).length;
    if (hits > 0) {
      fillerBreakdown[phrase] = hits;
      fillerCount += hits;
    }
  }

  const safeDuration = Number(durationSec) > 0 ? Number(durationSec) : Math.max(15, words.length * 0.45);
  const wpm = words.length ? Math.round((words.length / safeDuration) * 60) : 0;

  return {
    wordCount: words.length,
    wpm,
    fillerCount,
    fillerBreakdown
  };
};

export const practiceCommunication = async (
  userId,
  { scenario = "self_intro", languageMode = "English", prompt = "", transcript = "", durationSec = 0 } = {}
) => {
  const cleanTranscript = String(transcript || "").trim();
  if (cleanTranscript.length < 15) {
    throw Object.assign(new Error("Please provide a slightly longer response transcript (at least 15 characters)."), {
      statusCode: 400
    });
  }

  const safeScenario = ["self_intro", "hr_practice", "star_story", "technical_explanation", "custom"].includes(scenario)
    ? scenario
    : "self_intro";
  const safeLanguage = ["English", "Hindi", "Hinglish"].includes(languageMode) ? languageMode : "English";

  const metrics = analyzeTranscriptDelivery(cleanTranscript, durationSec);
  const evaluation = await evaluateCommunicationWithAI({
    scenario: safeScenario,
    languageMode: safeLanguage,
    prompt: String(prompt || "").trim().slice(0, 1000),
    transcript: cleanTranscript.slice(0, 8000)
  });

  const session = await CommunicationSession.create({
    userId,
    scenario: safeScenario,
    languageMode: safeLanguage,
    prompt: String(prompt || "").trim().slice(0, 1000),
    transcript: cleanTranscript.slice(0, 8000),
    durationSec: Number(durationSec || 0),
    metrics,
    evaluation
  });

  await trackActivity(userId, "COMMUNICATION", {
    sessionId: session._id,
    scenario: safeScenario,
    clarityScore: evaluation.clarityScore
  }).catch(() => {});

  return session;
};

export const listCommunicationSessions = async (userId) => {
  return CommunicationSession.find({ userId }).sort({ createdAt: -1 }).limit(30);
};

export const deleteCommunicationSession = async (userId, sessionId) => {
  const deleted = await CommunicationSession.findOneAndDelete({ _id: sessionId, userId });
  if (!deleted) {
    throw Object.assign(new Error("Communication session not found"), { statusCode: 404 });
  }
  return { deleted: true };
};
