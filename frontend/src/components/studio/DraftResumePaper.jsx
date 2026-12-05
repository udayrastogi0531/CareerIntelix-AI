import { FileText } from "lucide-react";

const hasText = (v) => Boolean(String(v || "").trim());

const splitBullets = (text) =>
  String(text || "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);

export default function DraftResumePaper({ form, template = "ats-classic", designSettings = {}, sectionOrder = [] }) {
  const accentColor =
    designSettings?.accentColor ||
    (template === "modern-teal" ? "#0f766e" : template === "compact-one-page" ? "#1e3a8a" : "#111827");
  const isSerif = template === "ats-classic";
  const fontSizeClass =
    designSettings?.fontSize === "10pt"
      ? "text-[12.5px]"
      : designSettings?.fontSize === "12pt"
      ? "text-[14.5px]"
      : "text-[13.5px]";
  const marginPad =
    designSettings?.margin === "0.5in"
      ? "p-7"
      : designSettings?.margin === "0.85in"
      ? "p-11"
      : "p-9";
  const paperMaxW = designSettings?.paperSize === "a4paper" ? "max-w-[794px]" : "max-w-[816px]";

  const skillsList = String(form?.skills || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const experienceList = (form?.experience || []).filter(
    (item) => hasText(item.role) || hasText(item.company) || hasText(item.description)
  );
  const educationList = (form?.education || []).filter(
    (item) => hasText(item.institution) || hasText(item.degree) || hasText(item.fieldOfStudy)
  );
  const projectList = (form?.projects || []).filter(
    (item) => hasText(item.name) || hasText(item.description) || hasText(item.technologies)
  );
  const certList = (form?.certifications || []).filter((item) => hasText(item.credential) || hasText(item.issuer));
  const linkList = (form?.links || []).filter((item) => hasText(item.label) || hasText(item.url));
  const achList = (form?.achievements || []).filter((item) => hasText(item.title) || hasText(item.description));

  const isEmpty =
    !hasText(form?.fullName) &&
    !hasText(form?.summary) &&
    !skillsList.length &&
    !experienceList.length &&
    !educationList.length &&
    !projectList.length;

  const contactItems = [
    hasText(form?.email) ? form.email.trim() : "",
    hasText(form?.phone) ? form.phone.trim() : "",
    ...linkList.map((l) => l.label || l.url)
  ].filter(Boolean);

  const renderSection = (key) => {
    switch (key) {
      case "summary":
        if (!hasText(form?.summary)) return null;
        return (
          <section key="summary" className="mt-4">
            <h2 className="border-b pb-0.5 text-xs font-bold uppercase tracking-wider" style={{ color: accentColor, borderColor: accentColor }}>
              Professional Summary
            </h2>
            <p className="mt-1.5 leading-relaxed text-slate-800 whitespace-pre-line">{form.summary}</p>
          </section>
        );
      case "skills":
        if (!skillsList.length) return null;
        return (
          <section key="skills" className="mt-4">
            <h2 className="border-b pb-0.5 text-xs font-bold uppercase tracking-wider" style={{ color: accentColor, borderColor: accentColor }}>
              Skills
            </h2>
            <p className="mt-1.5 leading-relaxed text-slate-800">{skillsList.join(" · ")}</p>
          </section>
        );
      case "experience":
        if (!experienceList.length) return null;
        return (
          <section key="experience" className="mt-4">
            <h2 className="border-b pb-0.5 text-xs font-bold uppercase tracking-wider" style={{ color: accentColor, borderColor: accentColor }}>
              Experience
            </h2>
            <div className="mt-2 space-y-3">
              {experienceList.map((item, idx) => (
                <div key={`exp-${idx}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-bold text-slate-900">
                      {item.role || "Role"}
                      {item.company ? <span className="font-normal text-slate-700"> | {item.company}</span> : null}
                    </p>
                    {(item.startDate || item.endDate) && (
                      <span className="text-xs text-slate-600">
                        {[item.startDate, item.endDate].filter(Boolean).join(" — ")}
                      </span>
                    )}
                  </div>
                  {hasText(item.description) && (
                    <ul className="mt-1 list-disc pl-5 space-y-0.5 text-slate-800">
                      {splitBullets(item.description).map((bullet, bIdx) => (
                        <li key={bIdx}>{bullet}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      case "projects":
        if (!projectList.length) return null;
        return (
          <section key="projects" className="mt-4">
            <h2 className="border-b pb-0.5 text-xs font-bold uppercase tracking-wider" style={{ color: accentColor, borderColor: accentColor }}>
              Projects
            </h2>
            <div className="mt-2 space-y-2.5">
              {projectList.map((item, idx) => (
                <div key={`proj-${idx}`}>
                  <p className="font-bold text-slate-900">
                    {item.name || "Project"}
                    {item.technologies ? <span className="font-normal italic text-slate-600"> ({item.technologies})</span> : null}
                  </p>
                  {hasText(item.description) && (
                    <ul className="mt-1 list-disc pl-5 space-y-0.5 text-slate-800">
                      {splitBullets(item.description).map((bullet, bIdx) => (
                        <li key={bIdx}>{bullet}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      case "education":
        if (!educationList.length) return null;
        return (
          <section key="education" className="mt-4">
            <h2 className="border-b pb-0.5 text-xs font-bold uppercase tracking-wider" style={{ color: accentColor, borderColor: accentColor }}>
              Education
            </h2>
            <div className="mt-2 space-y-1.5">
              {educationList.map((item, idx) => (
                <div key={`edu-${idx}`} className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-slate-900">
                    <span className="font-bold">{[item.degree, item.fieldOfStudy].filter(Boolean).join(" in ") || item.institution}</span>
                    {item.degree && item.institution ? `, ${item.institution}` : ""}
                  </p>
                  {item.graduationYear && <span className="text-xs text-slate-600">{item.graduationYear}</span>}
                </div>
              ))}
            </div>
          </section>
        );
      case "certifications":
        if (!certList.length) return null;
        return (
          <section key="certifications" className="mt-4">
            <h2 className="border-b pb-0.5 text-xs font-bold uppercase tracking-wider" style={{ color: accentColor, borderColor: accentColor }}>
              Certifications
            </h2>
            <ul className="mt-1.5 list-disc pl-5 space-y-0.5 text-slate-800">
              {certList.map((item, idx) => (
                <li key={`cert-${idx}`}>
                  {[item.credential, item.issuer].filter(Boolean).join(" — ")}
                  {item.issueDate ? ` (${item.issueDate})` : ""}
                </li>
              ))}
            </ul>
          </section>
        );
      case "achievements":
        if (!achList.length) return null;
        return (
          <section key="achievements" className="mt-4">
            <h2 className="border-b pb-0.5 text-xs font-bold uppercase tracking-wider" style={{ color: accentColor, borderColor: accentColor }}>
              Achievements
            </h2>
            <ul className="mt-1.5 list-disc pl-5 space-y-0.5 text-slate-800">
              {achList.map((item, idx) => (
                <li key={`ach-${idx}`}>{[item.title, item.description].filter(Boolean).join(" — ")}</li>
              ))}
            </ul>
          </section>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-800/80 bg-[#0B1120]">
      <div className="flex items-center justify-between border-b border-slate-800 bg-[#111827]/90 px-3 py-2 text-[11px] text-slate-300">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <FileText className="h-3.5 w-3.5 text-amber-400" />
          Draft Preview (Instant HTML layout — compile for final Tectonic PDF)
        </span>
        <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-400">
          {designSettings?.paperSize === "a4paper" ? "A4" : "US Letter"} · {designSettings?.fontSize || "11pt"}
        </span>
      </div>

      <div className="flex-1 overflow-auto bg-[#0F172A] p-4 sm:p-6">
        <div
          className={`mx-auto ${paperMaxW} min-h-[780px] rounded-sm bg-white ${marginPad} text-slate-900 shadow-[0_18px_50px_rgba(2,6,23,0.6)] ${fontSizeClass} ${
            isSerif ? "font-serif" : "font-sans"
          }`}
        >
          {isEmpty ? (
            <div className="flex h-[500px] flex-col items-center justify-center text-center text-slate-500">
              <FileText className="h-10 w-10 text-slate-300" />
              <p className="mt-3 text-base font-semibold text-slate-700">Your resume draft is empty</p>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Start typing in the editor on the left or click Upload PDF / DOCX to import an existing resume.
              </p>
            </div>
          ) : (
            <>
              <header>
                <h1 className="text-2xl font-bold tracking-tight text-slate-950">
                  {form.fullName || form.title || "Your Name"}
                </h1>
                {contactItems.length > 0 && (
                  <p className="mt-1 text-xs text-slate-600">{contactItems.join("  |  ")}</p>
                )}
              </header>
              {sectionOrder.map((key) => renderSection(key))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
