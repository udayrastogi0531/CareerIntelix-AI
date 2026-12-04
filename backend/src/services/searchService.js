import mongoose from "mongoose";
import { Resume } from "../models/Resume.js";
import { JobDescription } from "../models/JobDescription.js";
import { JobApplication } from "../models/JobApplication.js";
import { InterviewSession } from "../models/InterviewSession.js";
import { LearningRoadmap } from "../models/LearningRoadmap.js";
import { KnowledgeChunk } from "../models/KnowledgeChunk.js";

const escapeRegExp = (value) => String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildSafeRegex = (query) => new RegExp(escapeRegExp(query), "i");

export const searchUserWorkspace = async (userId, rawQuery = "", { limit = 20 } = {}) => {
  const query = String(rawQuery || "").trim().slice(0, 120);
  if (query.length < 2) {
    return {
      query,
      total: 0,
      results: [],
      counts: {
        resumes: 0,
        jobDescriptions: 0,
        applications: 0,
        interviews: 0,
        roadmaps: 0,
        documents: 0
      }
    };
  }

  const regex = buildSafeRegex(query);
  const perModelLimit = Math.max(3, Math.min(10, Math.ceil(Number(limit || 20) / 3)));

  const [resumes, jobDescriptions, applications, interviews, roadmaps, knowledgeDocs] = await Promise.all([
    Resume.find({
      userId,
      $or: [{ title: regex }, { fullName: regex }, { summary: regex }, { skills: regex }]
    })
      .sort({ updatedAt: -1 })
      .limit(perModelLimit)
      .select("_id title fullName targetRole updatedAt")
      .lean(),

    JobDescription.find({
      userId,
      $or: [{ title: regex }, { company: regex }, { location: regex }, { rawText: regex }]
    })
      .sort({ updatedAt: -1 })
      .limit(perModelLimit)
      .select("_id title company location updatedAt")
      .lean(),

    JobApplication.find({
      userId,
      $or: [{ company: regex }, { role: regex }, { status: regex }, { notes: regex }]
    })
      .sort({ updatedAt: -1 })
      .limit(perModelLimit)
      .select("_id company role status updatedAt")
      .lean(),

    InterviewSession.find({
      userId,
      $or: [{ role: regex }, { company: regex }, { interviewMode: regex }, { questions: regex }]
    })
      .sort({ updatedAt: -1 })
      .limit(perModelLimit)
      .select("_id role company interviewMode evaluation.overallScore updatedAt")
      .lean(),

    LearningRoadmap.find({
      userId,
      $or: [{ targetRole: regex }, { "milestones.skill": regex }]
    })
      .sort({ updatedAt: -1 })
      .limit(perModelLimit)
      .select("_id targetRole completionPercent isActive updatedAt")
      .lean(),

    KnowledgeChunk.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(String(userId)),
          $or: [{ title: regex }, { content: regex }]
        }
      },
      {
        $group: {
          _id: "$documentId",
          title: { $first: "$title" },
          updatedAt: { $max: "$updatedAt" }
        }
      },
      { $sort: { updatedAt: -1 } },
      { $limit: perModelLimit }
    ])
  ]);

  const results = [
    ...resumes.map((item) => ({
      id: String(item._id),
      type: "resume",
      title: item.title || item.fullName || "Untitled Resume",
      subtitle: item.fullName ? `Resume · ${item.fullName}` : "Resume",
      to: `/builder?resumeId=${item._id}`,
      updatedAt: item.updatedAt
    })),
    ...jobDescriptions.map((item) => ({
      id: String(item._id),
      type: "job-description",
      title: item.title || "Parsed Job Description",
      subtitle: item.company ? `${item.company}${item.location ? ` · ${item.location}` : ""}` : "Job Description",
      to: `/job-match?jobDescriptionId=${item._id}`,
      updatedAt: item.updatedAt
    })),
    ...applications.map((item) => ({
      id: String(item._id),
      type: "application",
      title: `${item.role || "Role"} at ${item.company || "Company"}`,
      subtitle: `Application · ${item.status || "saved"}`,
      to: `/job-tracker?highlight=${item._id}`,
      updatedAt: item.updatedAt
    })),
    ...interviews.map((item) => ({
      id: String(item._id),
      type: "interview",
      title: item.role || `${item.interviewMode || "Mock"} Interview`,
      subtitle: [item.company, item.interviewMode, item.evaluation?.overallScore != null ? `${item.evaluation.overallScore}/10` : null]
        .filter(Boolean)
        .join(" · "),
      to: `/interview?sessionId=${item._id}`,
      updatedAt: item.updatedAt
    })),
    ...roadmaps.map((item) => ({
      id: String(item._id),
      type: "roadmap",
      title: item.targetRole ? `Roadmap: ${item.targetRole}` : "Learning Roadmap",
      subtitle: `${item.completionPercent ?? 0}% complete${item.isActive ? " · Active" : ""}`,
      to: "/roadmap",
      updatedAt: item.updatedAt
    })),
    ...knowledgeDocs.map((item) => ({
      id: String(item._id),
      type: "document",
      title: item.title || "Knowledge Document",
      subtitle: "Coach RAG Reference",
      to: "/coach",
      updatedAt: item.updatedAt
    }))
  ]
    .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0))
    .slice(0, Number(limit || 20));

  return {
    query,
    total: results.length,
    counts: {
      resumes: resumes.length,
      jobDescriptions: jobDescriptions.length,
      applications: applications.length,
      interviews: interviews.length,
      roadmaps: roadmaps.length,
      documents: knowledgeDocs.length
    },
    results
  };
};
