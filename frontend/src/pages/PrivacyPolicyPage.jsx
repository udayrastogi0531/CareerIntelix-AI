import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import BrandLogo from "../components/BrandLogo";

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-6 py-12 text-slate-200">
      <div className="mb-8 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2 text-xs font-medium text-cyan-300 hover:text-cyan-200">
          <ArrowLeft className="h-4 w-4" /> Back to CareerIntelix AI
        </Link>
        <BrandLogo />
      </div>

      <article className="glass space-y-6 rounded-3xl border border-white/10 p-8">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-7 w-7 text-cyan-300" />
          <div>
            <h1 className="font-heading text-2xl font-bold text-white">Privacy & Data Handling Policy</h1>
            <p className="text-xs text-slate-400">CareerIntelix AI Platform · Effective 2026</p>
          </div>
        </div>

        <section className="space-y-2 text-sm leading-relaxed text-slate-300">
          <h2 className="font-heading text-base font-semibold text-white">1. Data You Control</h2>
          <p>
            CareerIntelix AI stores only account credentials (hashed passwords), structured resumes, parsed job descriptions,
            tracked applications, interview transcripts, roadmaps, and knowledge documents you explicitly upload or connect.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-300">
          <h2 className="font-heading text-base font-semibold text-white">2. User-Authorized Profile Signals</h2>
          <p>
            GitHub analysis reads strictly public GitHub API metadata for the username you supply. LinkedIn insights analyze
            text or structured fields that you manually provide or export; we never scrape restricted profile pages or store
            third-party session cookies.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-300">
          <h2 className="font-heading text-base font-semibold text-white">3. Evidence-Bound AI Processing</h2>
          <p>
            When AI suggestions, cover letters, or interview evaluations are requested, relevant resume and job context are sent
            to Google Gemini API models configured by the server administrator. Prompt payloads apply strict sanitization and
            anti-fabrication guardrails.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-300">
          <h2 className="font-heading text-base font-semibold text-white">4. Export & Permanent Deletion</h2>
          <p>
            You may export or permanently delete your account, uploaded knowledge documents, resumes, and derived snapshots
            at any time from Profile & Privacy Settings. Cascade deletion removes all user-owned child collections.
          </p>
        </section>
      </article>
    </main>
  );
}
