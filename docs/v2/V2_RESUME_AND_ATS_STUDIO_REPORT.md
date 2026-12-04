# CareerIntelix AI — V2 Resume & ATS Studio Report

## 1. 3-Panel Studio (`ResumeBuilderPage.jsx`)
- Upgraded builder into a 3-panel authoring studio with drag-and-drop (`@dnd-kit`) and accessible keyboard up/down section reordering (`SortableSectionList.jsx`).
- **Live Client-Side Diagnostics (`localAtsEstimator.js`):** Real-time heuristic keyword, section completeness, and page-overflow metrics plus Undo/Redo history stack (`StudioDiagnosticsRail.jsx`).
- **Snapshot Comparison & 1-Click Forking:** `VersionCompareModal.jsx` inspects diffs and restores snapshots cleanly; `POST /api/resumes/:resumeId/fork` clones base resumes with `parentResumeId` and `"fork"` version entries so master resumes stay untouched when tailoring for specific jobs.
- **Multi-Format Exports:** Print/PDF rendering plus native `.docx` generation via open-source `docx` (`docxExport.js`).

## 2. Document Upload & ATS Report Upgrades
- `ResumeUploadPage.jsx`: Displays real upload progress feedback and explicit OCR extraction provenance notices.
- `ResumeAnalyzerPage.jsx`: Adds one-click downloadable Markdown ATS diagnostic reports and transparent scoring disclosures.
