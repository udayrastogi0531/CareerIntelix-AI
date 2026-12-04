import { Link } from "react-router-dom";
import { ArrowLeft, FileText } from "lucide-react";
import BrandLogo from "../components/BrandLogo";

export default function TermsOfServicePage() {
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
          <FileText className="h-7 w-7 text-cyan-300" />
          <div>
            <h1 className="font-heading text-2xl font-bold text-white">Terms of Service & Responsible Use</h1>
            <p className="text-xs text-slate-400">CareerIntelix AI Platform · Effective 2026</p>
          </div>
        </div>

        <section className="space-y-2 text-sm leading-relaxed text-slate-300">
          <h2 className="font-heading text-base font-semibold text-white">1. Decision-Support Nature</h2>
          <p>
            ATS compatibility scores, job match percentages, career readiness indices, and mock interview evaluations are
            structured heuristic and AI-assisted guidance tools. They do not guarantee interview invitations, employer
            shortlisting, or hiring outcomes.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-300">
          <h2 className="font-heading text-base font-semibold text-white">2. Resume Accuracy & Verification</h2>
          <p>
            CareerIntelix AI warns when AI rewrite proposals introduce new skills or numeric metrics not present in your source
            material. You remain responsible for reviewing and confirming the factual accuracy of every exported resume,
            portfolio, and cover letter.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-300">
          <h2 className="font-heading text-base font-semibold text-white">3. Acceptable Use</h2>
          <p>
            Do not upload malicious executables, attempt automated scraping through URL import endpoints, bypass rate limits,
            or submit third-party confidential data without authorization.
          </p>
        </section>
      </article>
    </main>
  );
}
