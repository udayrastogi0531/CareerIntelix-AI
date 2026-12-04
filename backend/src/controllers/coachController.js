import { asyncHandler } from "../utils/asyncHandler.js";
import { CareerReadinessAssessment } from "../models/CareerReadinessAssessment.js";
import { CoachMessage } from "../models/CoachMessage.js";
import { CoachThread } from "../models/CoachThread.js";
import { JobDescription } from "../models/JobDescription.js";
import { LearningRoadmap } from "../models/LearningRoadmap.js";
import { Resume } from "../models/Resume.js";
import { UnifiedProfileSnapshot } from "../models/UnifiedProfileSnapshot.js";
import { User } from "../models/User.js";
import { careerCoachReplyWithAI, streamCoachReplyWithAI } from "../services/aiService.js";
import { retrieveKnowledge, syncCuratedKnowledge } from "../services/knowledgeService.js";

const buildCoachExecutionContext = async ({ userId, question, resumeId, jobDescriptionId, threadId = null }) => {
  const historyQuery = threadId ? { userId, threadId } : { userId };
  const [user, resume, job, recentMessages, unifiedSnap, readiness, roadmap] = await Promise.all([
    User.findById(userId).select("name personalization stats"),
    resumeId
      ? Resume.findOne({ _id: resumeId, userId }).select("summary skills title")
      : Resume.findOne({ userId }).sort({ updatedAt: -1 }).select("summary skills title"),
    jobDescriptionId
      ? JobDescription.findOne({ _id: jobDescriptionId, userId }).select("title company parsed")
      : Promise.resolve(null),
    CoachMessage.find(historyQuery)
      .sort({ createdAt: -1 })
      .limit(6)
      .select("role content createdAt"),
    UnifiedProfileSnapshot.findOne({ userId })
      .sort({ createdAt: -1 })
      .select("connectedProfileCount availableSources topEvidencedSkills claimedWithoutProjectEvidence"),
    CareerReadinessAssessment.findOne({ userId })
      .sort({ createdAt: -1 })
      .select("targetRole overallScore insufficientEvidence excludedDimensions dimensions"),
    LearningRoadmap.findOne({ userId, isActive: true })
      .sort({ createdAt: -1 })
      .select("title targetRole completionPercent milestones")
  ]);

  let retrieval = { sources: [], retrieval: "none" };
  try {
    await syncCuratedKnowledge();
  } catch (error) {
    console.warn("[COACH] Curated knowledge sync failed:", error.message);
  }
  try {
    retrieval = await retrieveKnowledge(userId, question);
  } catch (error) {
    console.warn("[COACH] Retrieval failed:", error.message);
  }

  const history = [...recentMessages].reverse().map((m) => ({ role: m.role, content: m.content }));
  const pendingMilestones = Array.isArray(roadmap?.milestones)
    ? roadmap.milestones
        .filter((m) => m.status !== "completed")
        .slice(0, 5)
        .map((m) => ({ skill: m.skill, title: m.title, status: m.status, priority: m.priority }))
    : [];

  return {
    retrieval,
    aiContext: {
      sources: retrieval.sources,
      history,
      user: {
        name: user?.name,
        personalization: user?.personalization || {},
        stats: user?.stats || {},
        resumeSummary: resume?.summary || "",
        resumeSkills: resume?.skills || [],
        unifiedProfile: unifiedSnap
          ? {
              connectedProfileCount: unifiedSnap.connectedProfileCount,
              availableSources: unifiedSnap.availableSources,
              topEvidencedSkills: (unifiedSnap.topEvidencedSkills || []).slice(0, 12),
              claimedWithoutProjectEvidence: (unifiedSnap.claimedWithoutProjectEvidence || []).slice(0, 8)
            }
          : null,
        careerReadiness: readiness
          ? {
              targetRole: readiness.targetRole,
              overallScore: readiness.overallScore,
              insufficientEvidence: readiness.insufficientEvidence,
              weakDimensions: (readiness.dimensions || [])
                .filter((d) => d.score < 70)
                .map((d) => ({ label: d.label, score: d.score })),
              excludedDimensions: readiness.excludedDimensions || []
            }
          : null,
        activeRoadmap: roadmap
          ? {
              title: roadmap.title,
              targetRole: roadmap.targetRole,
              completionPercent: roadmap.completionPercent,
              pendingMilestones
            }
          : null,
        activeJob: job
          ? {
              title: job.title,
              company: job.company,
              requiredSkills: job.parsed?.requiredSkills || []
            }
          : null
      }
    }
  };
};

const formatRetrievalSources = (sources = []) =>
  sources.map((source) => ({
    title: source.title,
    url: source.url,
    kind: source.kind,
    score: source.score,
    excerpt: String(source.content || "").slice(0, 240)
  }));

const updateThreadMetadata = async (thread, previewText, addedMessages = 2) => {
  if (!thread) return;
  thread.messageCount = (thread.messageCount || 0) + addedMessages;
  thread.lastMessagePreview = String(previewText || "").slice(0, 240);
  thread.lastMessageAt = new Date();
  await thread.save();
};

const validateQuestion = (body) => {
  const question = String(body?.message || "").trim();
  if (!question) {
    throw Object.assign(new Error("message is required"), { statusCode: 400 });
  }
  if (question.length > 4000) {
    throw Object.assign(new Error("message must be 4,000 characters or fewer"), { statusCode: 400 });
  }
  return question;
};

export const coachChatController = asyncHandler(async (req, res) => {
  const { resumeId, jobDescriptionId, threadId } = req.body || {};
  const question = validateQuestion(req.body);

  let thread = null;
  if (threadId) {
    thread = await CoachThread.findOne({ _id: threadId, userId: req.user.id });
    if (!thread) {
      res.status(404);
      throw new Error("Coach thread not found");
    }
  }

  const { retrieval, aiContext } = await buildCoachExecutionContext({
    userId: req.user.id,
    question,
    resumeId,
    jobDescriptionId,
    threadId: thread?._id || null
  });

  const result = await careerCoachReplyWithAI(question, aiContext);

  await CoachMessage.create([
    { userId: req.user.id, threadId: thread?._id || null, role: "user", content: question },
    {
      userId: req.user.id,
      threadId: thread?._id || null,
      role: "assistant",
      content: result.answer,
      actions: result.actions,
      citations: result.citations.map((citation) => ({
        title: citation.title,
        url: citation.url,
        quote: citation.quote
      })),
      retrieval: retrieval.retrieval
    }
  ]);

  if (thread) {
    await updateThreadMetadata(thread, result.answer, 2);
  }

  res.json({
    success: true,
    result: {
      ...result,
      threadId: thread?._id || null,
      retrieval: retrieval.retrieval,
      sources: formatRetrievalSources(retrieval.sources)
    }
  });
});

export const coachHistoryController = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 40, 100);
  const query = { userId: req.user.id };
  if (req.query.threadId) {
    query.threadId = req.query.threadId;
  }
  const messages = await CoachMessage.find(query)
    .sort({ createdAt: -1 })
    .limit(limit)
    .select("role content actions citations retrieval threadId createdAt");

  res.json({ success: true, messages: messages.reverse() });
});

export const clearCoachHistoryController = asyncHandler(async (req, res) => {
  await CoachMessage.deleteMany({ userId: req.user.id });
  await CoachThread.updateMany({ userId: req.user.id }, { $set: { messageCount: 0, lastMessagePreview: "" } });
  res.json({ success: true, message: "Coach history cleared" });
});

export const listCoachThreadsController = asyncHandler(async (req, res) => {
  const includeArchived = req.query.archived === "true";
  const q = String(req.query.q || "").trim().toLowerCase();
  const filter = { userId: req.user.id };
  if (!includeArchived) {
    filter.archived = false;
  }

  let threads = await CoachThread.find(filter)
    .sort({ pinned: -1, lastMessageAt: -1 })
    .limit(60)
    .lean();

  if (q) {
    threads = threads.filter(
      (thread) =>
        thread.title.toLowerCase().includes(q) ||
        String(thread.lastMessagePreview || "").toLowerCase().includes(q)
    );
  }

  res.json({ success: true, threads });
});

export const createCoachThreadController = asyncHandler(async (req, res) => {
  const title = String(req.body?.title || "").trim().slice(0, 120) || "New Career Thread";
  const thread = await CoachThread.create({
    userId: req.user.id,
    title,
    pinned: Boolean(req.body?.pinned),
    lastMessageAt: new Date()
  });

  res.status(201).json({ success: true, thread });
});

export const updateCoachThreadController = asyncHandler(async (req, res) => {
  const thread = await CoachThread.findOne({ _id: req.params.threadId, userId: req.user.id });
  if (!thread) {
    res.status(404);
    throw new Error("Coach thread not found");
  }

  if (req.body?.title !== undefined) {
    const cleanTitle = String(req.body.title || "").trim().slice(0, 120);
    if (!cleanTitle) {
      res.status(400);
      throw new Error("Thread title cannot be empty");
    }
    thread.title = cleanTitle;
  }
  if (req.body?.archived !== undefined) {
    thread.archived = Boolean(req.body.archived);
  }
  if (req.body?.pinned !== undefined) {
    thread.pinned = Boolean(req.body.pinned);
  }

  await thread.save();
  res.json({ success: true, thread });
});

export const deleteCoachThreadController = asyncHandler(async (req, res) => {
  const thread = await CoachThread.findOneAndDelete({ _id: req.params.threadId, userId: req.user.id });
  if (!thread) {
    res.status(404);
    throw new Error("Coach thread not found");
  }
  await CoachMessage.deleteMany({ userId: req.user.id, threadId: thread._id });
  res.json({ success: true, message: "Coach thread deleted" });
});

export const listThreadMessagesController = asyncHandler(async (req, res) => {
  const thread = await CoachThread.findOne({ _id: req.params.threadId, userId: req.user.id });
  if (!thread) {
    res.status(404);
    throw new Error("Coach thread not found");
  }
  const limit = Math.min(Number(req.query.limit) || 60, 150);
  const messages = await CoachMessage.find({ userId: req.user.id, threadId: thread._id })
    .sort({ createdAt: 1 })
    .limit(limit)
    .select("role content actions citations retrieval threadId createdAt");

  res.json({ success: true, thread, messages });
});

export const streamThreadChatController = asyncHandler(async (req, res) => {
  const question = validateQuestion(req.body);
  const { resumeId, jobDescriptionId } = req.body || {};

  const thread = await CoachThread.findOne({ _id: req.params.threadId, userId: req.user.id });
  if (!thread) {
    res.status(404);
    throw new Error("Coach thread not found");
  }

  const { retrieval, aiContext } = await buildCoachExecutionContext({
    userId: req.user.id,
    question,
    resumeId,
    jobDescriptionId,
    threadId: thread._id
  });

  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  if (typeof res.flushHeaders === "function") {
    res.flushHeaders();
  }

  const abortController = new AbortController();
  const handleClose = () => {
    abortController.abort();
  };
  req.on("close", handleClose);

  const sendEvent = (event, payload) => {
    if (res.writableEnded) return;
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  sendEvent("meta", {
    threadId: String(thread._id),
    retrieval: retrieval.retrieval,
    sources: formatRetrievalSources(retrieval.sources)
  });

  try {
    const streamed = await streamCoachReplyWithAI(question, aiContext, {
      abortSignal: abortController.signal,
      onChunk: (delta) => {
        sendEvent("chunk", { text: delta });
      }
    });

    if (streamed.answer) {
      await CoachMessage.create([
        { userId: req.user.id, threadId: thread._id, role: "user", content: question },
        {
          userId: req.user.id,
          threadId: thread._id,
          role: "assistant",
          content: streamed.answer,
          actions: streamed.actions,
          citations: streamed.citations.map((c) => ({
            title: c.title,
            url: c.url,
            quote: c.quote
          })),
          retrieval: retrieval.retrieval
        }
      ]);
      await updateThreadMetadata(thread, streamed.answer, 2);
    }

    sendEvent("done", {
      threadId: String(thread._id),
      answer: streamed.answer,
      actions: streamed.actions,
      citations: streamed.citations,
      retrieval: retrieval.retrieval,
      sources: formatRetrievalSources(retrieval.sources),
      aborted: streamed.aborted
    });
  } catch (error) {
    sendEvent("error", {
      code: error?.code || "STREAM_FAILED",
      message: error?.message || "Coach streaming failed"
    });
  } finally {
    req.off("close", handleClose);
    if (!res.writableEnded) {
      res.end();
    }
  }
});
