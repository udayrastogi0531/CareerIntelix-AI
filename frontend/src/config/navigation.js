import {
  Activity,
  Award,
  Bot,
  Briefcase,
  Calendar,
  Code2,
  Compass,
  FileCheck2,
  FileCode2,
  FilePlus2,
  FileSearch,
  FileText,
  Gauge,
  GitBranch,
  Globe,
  History,
  LayoutDashboard,
  MailCheck,
  Map,
  MessagesSquare,
  Mic,
  Settings,
  Share2,
  Sparkles,
  UploadCloud,
  User
} from "lucide-react";

export const NAV_GROUPS = [
  {
    id: "overview",
    label: "Overview",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, badge: "OS", keywords: ["home", "overview", "stats", "goals"] },
      { to: "/onboarding", label: "Setup Wizard", icon: Settings, keywords: ["goals", "onboarding"] },
      { to: "/history", label: "Activity History", icon: History, keywords: ["logs", "past", "analyses"] }
    ]
  },
  {
    id: "resume",
    label: "Resume and ATS",
    items: [
      { to: "/resume", label: "Resume Hub", icon: FileText, keywords: ["resumes", "library", "versions"] },
      { to: "/builder", label: "Resume Studio", icon: FilePlus2, keywords: ["editor", "builder", "docx", "pdf"] },
      { to: "/ats", label: "ATS Analyzer", icon: FileCheck2, keywords: ["score", "keywords", "analyzer"] },
      { to: "/resume-upload", label: "Upload & OCR", icon: UploadCloud, keywords: ["import", "pdf", "scan", "parse"] },
      { to: "/templates", label: "Templates", icon: Award, keywords: ["themes", "design"] },
      { to: "/latex", label: "LaTeX Studio", icon: FileCode2, keywords: ["tex", "tectonic", "academic"] }
    ]
  },
  {
    id: "jobs",
    label: "Jobs and Applications",
    items: [
      { to: "/job-match", label: "Job Match", icon: FileSearch, keywords: ["jd", "gap analysis", "parse"] },
      { to: "/job-tracker", label: "Job Pipeline", icon: Briefcase, keywords: ["applications", "kanban", "status"] },
      { to: "/cover-letter", label: "Cover Letters", icon: MailCheck, keywords: ["letter", "tailor", "draft"] },
      { to: "/calendar", label: "Career Calendar", icon: Calendar, keywords: ["deadlines", "interviews", "ics", "reminders"] }
    ]
  },
  {
    id: "interview",
    label: "Interview and Communication",
    items: [
      { to: "/interview", label: "Mock Interview", icon: Mic, keywords: ["voice", "practice", "hr", "technical"] },
      { to: "/communication", label: "Comm. Coach", icon: Sparkles, keywords: ["speech", "grammar", "hinglish", "intro"] },
      { to: "/coach", label: "AI Career Coach", icon: MessagesSquare, keywords: ["rag", "chat", "advisor"] }
    ]
  },
  {
    id: "intelligence",
    label: "Career Intelligence",
    items: [
      { to: "/intelligence", label: "Career Twin", icon: Compass, keywords: ["unified profile", "knowledge graph", "twin"] },
      { to: "/readiness", label: "Readiness", icon: Gauge, keywords: ["score", "assessment", "benchmarks"] },
      { to: "/github", label: "GitHub Analysis", icon: GitBranch, keywords: ["repos", "code", "commits"] },
      { to: "/linkedin", label: "LinkedIn Audit", icon: Share2, keywords: ["profile", "headline", "about"] },
      { to: "/portfolio-studio", label: "Portfolio Studio", icon: Globe, keywords: ["public", "showcase", "slug", "website"] },
      { to: "/assistant", label: "Agentic Assistant", icon: Bot, keywords: ["agent", "workflow", "approval", "automation"] }
    ]
  },
  {
    id: "learning",
    label: "Learning and Practice",
    items: [
      { to: "/roadmap", label: "Roadmap", icon: Map, keywords: ["learning", "skills", "milestones"] },
      { to: "/coding", label: "Coding Arena", icon: Code2, keywords: ["dsa", "practice", "algorithms", "mentor"] }
    ]
  },
  {
    id: "account",
    label: "Account and Settings",
    items: [
      { to: "/profile", label: "Profile & Privacy", icon: User, keywords: ["settings", "account", "export", "delete", "extension"] }
    ]
  }
];

export const ROUTE_META = {
  "/dashboard": { title: "Career Command Center", group: "Overview" },
  "/onboarding": { title: "Guided Setup", group: "Overview" },
  "/history": { title: "Activity History", group: "Overview" },
  "/resume": { title: "Resume Hub", group: "Resume and ATS" },
  "/builder": { title: "AI Resume Studio", group: "Resume and ATS" },
  "/ats": { title: "ATS Score & Diagnostics", group: "Resume and ATS" },
  "/resume-upload": { title: "Document Import & OCR", group: "Resume and ATS" },
  "/templates": { title: "Resume Templates", group: "Resume and ATS" },
  "/latex": { title: "LaTeX Resume Studio", group: "Resume and ATS" },
  "/job-match": { title: "Job Match Intelligence", group: "Jobs and Applications" },
  "/job-tracker": { title: "Application Pipeline", group: "Jobs and Applications" },
  "/cover-letter": { title: "Cover Letter Generator", group: "Jobs and Applications" },
  "/calendar": { title: "Career Calendar & Reminders", group: "Jobs and Applications" },
  "/interview": { title: "AI Interview Studio", group: "Interview and Communication" },
  "/communication": { title: "Communication Coach", group: "Interview and Communication" },
  "/coach": { title: "RAG Career Coach", group: "Interview and Communication" },
  "/intelligence": { title: "Unified Profile & Career Twin", group: "Career Intelligence" },
  "/readiness": { title: "Career Readiness Assessment", group: "Career Intelligence" },
  "/github": { title: "GitHub Intelligence", group: "Career Intelligence" },
  "/linkedin": { title: "LinkedIn Profile Audit", group: "Career Intelligence" },
  "/portfolio-studio": { title: "Portfolio Studio", group: "Career Intelligence" },
  "/assistant": { title: "Controlled Career Assistant", group: "Career Intelligence" },
  "/roadmap": { title: "Personalized Learning Roadmap", group: "Learning and Practice" },
  "/coding": { title: "Coding Arena & Project Mentor", group: "Learning and Practice" },
  "/profile": { title: "Profile & Privacy Settings", group: "Account and Settings" }
};

export const QUICK_ACTIONS = [
  { id: "action-new-resume", title: "Create or Edit Resume", subtitle: "Open AI Resume Studio", to: "/builder", icon: FilePlus2 },
  { id: "action-upload-pdf", title: "Upload Resume PDF / DOCX", subtitle: "Extract text & run OCR", to: "/resume-upload", icon: UploadCloud },
  { id: "action-job-match", title: "Analyze Job Description", subtitle: "Compare skills & find gaps", to: "/job-match", icon: Sparkles },
  { id: "action-interview", title: "Start Mock Interview", subtitle: "Practice technical or HR round", to: "/interview", icon: Mic },
  { id: "action-coach", title: "Ask AI Career Coach", subtitle: "Grounded in your resumes & docs", to: "/coach", icon: MessagesSquare },
  { id: "action-readiness", title: "Check Readiness Score", subtitle: "Deterministic multi-signal benchmark", to: "/readiness", icon: Activity },
  { id: "action-latex", title: "Open LaTeX Studio", subtitle: "Compile classic academic resume PDF", to: "/latex", icon: Code2 }
];
