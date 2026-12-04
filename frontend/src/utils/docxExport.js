import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";

const sectionHeading = (text) =>
  new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 220, after: 80 },
    children: [new TextRun({ text: String(text || ""), bold: true, size: 24 })]
  });

const textParagraph = (text) =>
  new Paragraph({
    spacing: { after: 80 },
    children: [new TextRun({ text: String(text || ""), size: 21 })]
  });

export const exportResumeDocx = async (form = {}, filename = "resume.docx") => {
  const children = [
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      children: [new TextRun({ text: form.fullName || form.title || "Resume", bold: true, size: 32 })]
    }),
    new Paragraph({
      spacing: { after: 180 },
      children: [
        new TextRun({
          text: [form.email, form.phone].filter(Boolean).join("  |  "),
          size: 20,
          color: "475569"
        })
      ]
    })
  ];

  if (form.summary?.trim()) {
    children.push(sectionHeading("Professional Summary"), textParagraph(form.summary.trim()));
  }

  const skills = String(form.skills || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (skills.length) {
    children.push(sectionHeading("Skills"), textParagraph(skills.join(" · ")));
  }

  const validExperience = (form.experience || []).filter((e) => e.company || e.role || e.description);
  if (validExperience.length) {
    children.push(sectionHeading("Experience"));
    for (const item of validExperience) {
      children.push(
        new Paragraph({
          spacing: { before: 100, after: 40 },
          children: [
            new TextRun({ text: `${item.role || "Role"}${item.company ? ` — ${item.company}` : ""}`, bold: true, size: 22 }),
            ...(item.startDate || item.endDate
              ? [new TextRun({ text: `  (${item.startDate || ""} – ${item.endDate || "Present"})`, size: 19, color: "64748B" })]
              : [])
          ]
        })
      );
      if (item.description) children.push(textParagraph(item.description));
    }
  }

  const validProjects = (form.projects || []).filter((p) => p.name || p.description);
  if (validProjects.length) {
    children.push(sectionHeading("Projects"));
    for (const proj of validProjects) {
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 40 },
          children: [
            new TextRun({ text: proj.name || "Project", bold: true, size: 22 }),
            ...(proj.technologies ? [new TextRun({ text: ` (${proj.technologies})`, size: 19, color: "64748B" })] : [])
          ]
        })
      );
      if (proj.description) children.push(textParagraph(proj.description));
    }
  }

  const validEducation = (form.education || []).filter((e) => e.institution || e.degree);
  if (validEducation.length) {
    children.push(sectionHeading("Education"));
    for (const edu of validEducation) {
      children.push(
        textParagraph(
          `${edu.degree || ""} ${edu.fieldOfStudy ? `in ${edu.fieldOfStudy}` : ""} — ${edu.institution || ""} ${edu.graduationYear ? `(${edu.graduationYear})` : ""}`.trim()
        )
      );
    }
  }

  const validCerts = (form.certifications || []).filter((c) => c.credential || c.issuer);
  if (validCerts.length) {
    children.push(sectionHeading("Certifications"));
    for (const cert of validCerts) {
      children.push(textParagraph(`${cert.credential || ""}${cert.issuer ? ` · ${cert.issuer}` : ""}${cert.issueDate ? ` (${cert.issueDate})` : ""}`));
    }
  }

  const doc = new Document({ sections: [{ children }] });
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename.endsWith(".docx") ? filename : `${filename}.docx`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
};
