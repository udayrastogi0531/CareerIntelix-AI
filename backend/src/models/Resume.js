import mongoose from "mongoose";

const experienceSchema = new mongoose.Schema(
  {
    company: { type: String, trim: true },
    role: { type: String, trim: true },
    startDate: { type: String, trim: true },
    endDate: { type: String, trim: true },
    description: { type: String, trim: true }
  },
  { _id: false }
);

const educationSchema = new mongoose.Schema(
  {
    institution: { type: String, trim: true },
    degree: { type: String, trim: true },
    fieldOfStudy: { type: String, trim: true },
    graduationYear: { type: String, trim: true }
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    description: { type: String, trim: true },
    technologies: [{ type: String, trim: true }]
  },
  { _id: false }
);

const certificationSchema = new mongoose.Schema(
  {
    credential: { type: String, trim: true },
    issuer: { type: String, trim: true },
    issueDate: { type: String, trim: true },
    expirationDate: { type: String, trim: true }
  },
  { _id: false }
);

const linkSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true },
    url: { type: String, trim: true }
  },
  { _id: false }
);

const achievementSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true },
    description: { type: String, trim: true },
    date: { type: String, trim: true }
  },
  { _id: false }
);

const publicationSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true },
    publisher: { type: String, trim: true },
    date: { type: String, trim: true },
    link: { type: String, trim: true }
  },
  { _id: false }
);

const volunteerSchema = new mongoose.Schema(
  {
    organization: { type: String, trim: true },
    role: { type: String, trim: true },
    date: { type: String, trim: true },
    description: { type: String, trim: true }
  },
  { _id: false }
);

const hackathonSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    project: { type: String, trim: true },
    date: { type: String, trim: true },
    award: { type: String, trim: true }
  },
  { _id: false }
);

const languageSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    level: { type: String, trim: true }
  },
  { _id: false }
);

const awardSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true },
    issuer: { type: String, trim: true },
    date: { type: String, trim: true }
  },
  { _id: false }
);

const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    fullName: { type: String, trim: true },
    email: { type: String, trim: true },
    phone: { type: String, trim: true },
    summary: { type: String, trim: true },
    skills: [{ type: String, trim: true }],
    experience: [experienceSchema],
    education: [educationSchema],
    projects: [projectSchema],
    certifications: [certificationSchema],
    links: [linkSchema],
    achievements: [achievementSchema],
    publications: [publicationSchema],
    volunteer: [volunteerSchema],
    hackathons: [hackathonSchema],
    languages: [languageSchema],
    awards: [awardSchema],
    parsedText: { type: String, default: "" },
    // Provenance of parsedText: read from the document's text layer, or
    // recognised from page images by OCR. Empty for records created by hand.
    parsedTextSource: { type: String, enum: ["", "text", "ocr"], default: "" },
    latexSource: { type: String, default: "" },
    templateId: { type: String, default: "ats-classic" },
    latexMode: {
      type: String,
      enum: ["auto", "manual"],
      default: "auto",
      // "auto" regenerates LaTeX from canonical data after AI edits;
      // "manual" preserves hand-edited LaTeX source.
    },
    lastCompiledAt: { type: Date },
    parentResumeId: { type: mongoose.Schema.Types.ObjectId, ref: "Resume", default: null },
    targetRole: { type: String, trim: true, default: "" },
    targetCompany: { type: String, trim: true, default: "" },
    sectionOrder: [{ type: String, trim: true }],
    designSettings: {
      paperSize: { type: String, enum: ["letterpaper", "a4paper"], default: "letterpaper" },
      fontSize: { type: String, enum: ["10pt", "11pt", "12pt"], default: "11pt" },
      margin: { type: String, enum: ["0.5in", "0.65in", "0.7in", "0.75in", "0.85in"], default: "0.7in" },
      lineSpacing: { type: String, enum: ["compact", "normal", "relaxed"], default: "normal" },
      sectionSpacing: { type: String, enum: ["2pt", "3pt", "4pt", "6pt"], default: "3pt" },
      accentColor: { type: String, trim: true, default: "" }
    }
  },
  { timestamps: true }
);

resumeSchema.index({ userId: 1, updatedAt: -1 });

export const Resume = mongoose.model("Resume", resumeSchema);
