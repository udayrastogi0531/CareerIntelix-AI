import mongoose from "mongoose";

const portfolioSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },
    published: { type: Boolean, default: false, index: true },
    displayName: { type: String, trim: true, default: "" },
    headline: { type: String, trim: true, default: "" },
    bio: { type: String, trim: true, default: "" },
    location: { type: String, trim: true, default: "" },
    theme: {
      type: String,
      enum: ["cyber", "minimal", "emerald", "indigo"],
      default: "cyber"
    },
    accentColor: { type: String, trim: true, default: "#22d3ee" },
    showEmail: { type: Boolean, default: false },
    showPhone: { type: Boolean, default: false },
    publicEmail: { type: String, trim: true, default: "" },
    publicPhone: { type: String, trim: true, default: "" },
    showProjects: { type: Boolean, default: true },
    showSkills: { type: Boolean, default: true },
    showExperience: { type: Boolean, default: true },
    showEducation: { type: Boolean, default: true },
    showLinks: { type: Boolean, default: true },
    showGithub: { type: Boolean, default: true },
    skills: [{ type: String, trim: true }],
    projects: [
      {
        title: { type: String, trim: true },
        summary: { type: String, trim: true },
        techStack: [{ type: String, trim: true }],
        url: { type: String, trim: true, default: "" }
      }
    ],
    experience: [
      {
        role: { type: String, trim: true },
        company: { type: String, trim: true },
        period: { type: String, trim: true },
        highlight: { type: String, trim: true }
      }
    ],
    education: [
      {
        degree: { type: String, trim: true },
        institution: { type: String, trim: true },
        year: { type: String, trim: true }
      }
    ],
    links: [
      {
        label: { type: String, trim: true },
        url: { type: String, trim: true }
      }
    ],
    githubSummary: {
      username: { type: String, trim: true, default: "" },
      publicRepos: { type: Number, default: 0 },
      topLanguages: [{ type: String, trim: true }]
    },
    sourceResumeId: { type: mongoose.Schema.Types.ObjectId, ref: "Resume", default: null },
    lastPublishedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

export const Portfolio = mongoose.model("Portfolio", portfolioSchema);
