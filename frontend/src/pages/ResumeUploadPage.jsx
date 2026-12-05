import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "../api/client";
import SectionHeader from "../components/SectionHeader";
import ResumeImportModal from "../components/studio/ResumeImportModal";

export default function ResumeUploadPage() {
  const [resumes, setResumes] = useState([]);

  const fetchResumes = () => {
    api
      .get("/resumes")
      .then(({ data }) => {
        setResumes(data.resumes || []);
      })
      .catch(() => {
        toast.error("Unable to load resumes");
      });
  };

  useEffect(() => {
    fetchResumes();
  }, []);

  return (
    <section className="min-h-[calc(100vh-130px)] space-y-6 pb-12 text-white">
      <SectionHeader
        eyebrow="Safe Document Import"
        title="Upload & Inspect Resume"
        subtitle="Upload a PDF or DOCX to preview the original file, verify extracted fields, and choose explicitly whether to create a new resume, merge, or replace."
      />

      <article className="premium-card">
        <ResumeImportModal
          embedded
          resumes={resumes}
          onImported={() => {
            fetchResumes();
          }}
        />
      </article>
    </section>
  );
}
