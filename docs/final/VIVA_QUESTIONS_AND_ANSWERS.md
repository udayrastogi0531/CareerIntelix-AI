# CareerIntelix AI — Viva Voce Questions & Answers (20 Technical Q&A)

1. **Q: Why did you compute ATS and Career Readiness deterministically instead of asking Gemini for a numeric score?**  
   **A:** LLMs are probabilistic (`temperature > 0` or model updates shift numbers across identical inputs) and lack rubric traceability. `atsEngine.js` and `readinessService.js` compute deterministic scores, emit SHA-256 `inputHash`, exclude missing dimensions cleanly, and constrain Gemini solely to structured JSON narrative explanation.

2. **Q: How does CareerIntelix AI handle missing data in Career Readiness?**  
   **A:** Instead of treating uncompleted mock interviews or unlinked GitHub/LinkedIn accounts as `0%`, `computeDeterministicReadiness` puts absent signals in `excludedDimensions`, renormalizes active weights to `1.0000`, and refuses scoring altogether (`insufficientEvidence: true, overallScore: null`) if fewer than 2 evidence dimensions exist.

3. **Q: Why did you reject automated LinkedIn profile URL scraping?**  
   **A:** Credentialed/headless scraping violates platform Terms of Service, fails behind anti-bot/CAPTCHA gates, and endangers user credentials. `linkedinService.js` strictly enforces explicit consent and accepts LinkedIn's official user-exported PDF or pasted/edited profile fields, returning `400 LINKEDIN_URL_ONLY_UNSUPPORTED` on bare URLs.

4. **Q: How does your Resume Copilot prevent AI resume hallucination?**  
   **A:** `aiService.js normalizeProposals` compares generated `after` text against known resume text using both numeric regex extraction (`collectKnownNumbers`) and canonical technical skill extraction (`extractSkills`), flagging `fabricationRisk: true` and injecting explicit warnings for human approval before modifying any resume.

5. **Q: How are user-uploaded Knowledge Base documents isolated in RAG?**  
   **A:** Every user chunk stores `userId`, and `retrieveKnowledge` filters strictly by `{ $or: [{ userId: null }, { userId }] }`. Cross-user deletes return `404`. Automated tests in `phase9_ai_rag.test.js` verify User A cannot retrieve or delete User B's private documents.

6. **Q: What happens when the Gemini embedding API fails or quota is exhausted?**  
   **A:** In RAG (`knowledgeService.js`), `embedText` throws `AiProviderError` and retrieval falls back explicitly to `lexical` term matching while labeling `"retrieval": "lexical"`. For generative endpoints (`aiService.js`), `classifyProviderFailure` classifies HTTP `429` before auth errors and fails closed with `AI_RATE_LIMITED` / `AI_AUTH_FAILED` instead of faking scores.

7. **Q: How do you protect `/api/job/fetch` against Server-Side Request Forgery (SSRF)?**  
   **A:** `ssrfGuard.js` validates `http`/`https` schemes, blocks internal hostnames (`localhost`, metadata hosts), resolves DNS to inspect IPs against loopback/private/link-local/multicast CIDR ranges, and uses pinned IP socket lookup so DNS rebinding cannot bypass the check (`ssrfGuard.test.js`).

8. **Q: How do you protect untrusted user resume text during LaTeX compilation?**  
   **A:** `resumeService.js` / `latexService.js` escape TeX control sequences ( verified by `\textbackslash{}input` integration test) before insertion, reject forbidden commands (`\write18`, `\openout`, `\input`, `\include`) in `validateLatexSource`, and support an isolated read-only/zero-egress `Tectonic` container (`latex-compiler/`).

9. **Q: How were XSS vulnerabilities eliminated across the application?**  
   **A:** Zero `dangerouslySetInnerHTML` calls remain in frontend React code (`CareerCoachPage` and `latexHighlight.js` render JSX nodes). Backend portfolio HTML escapes all fields (`escapeHtml`), checks URL schemes (`http`/`https`), and attaches strict CSP (`default-src 'none'`) + `nosniff`.

10. **Q: How are password reset and email verification tokens secured?**  
    **A:** Both store only SHA-256 digests (`hashToken`) in MongoDB alongside expiration timestamps, invalidate on single use, and return generic identical HTTP `200` messages to block user enumeration (`security.test.js`).

11. **Q: What happens when a user deletes their account via Profile Settings?**  
    **A:** `DELETE /api/profile` (`deleteUserAccount` in `profileService.js`) runs atomic `deleteMany({ userId })` across all 15 child Mongoose collections plus `User.deleteOne`, leaving zero orphaned records.

12. **Q: Why did you choose Tectonic instead of full TeX Live on the main Node host?**  
    **A:** TeX Live requires multi-gigabyte images. `Tectonic 0.17.0` is a single fast Rust binary that runs cleanly in an isolated read-only container (`latex-compiler/`) or `.tools/` locally without inflating the Express API image.

13. **Q: How does `DocumentParser` resist malformed uploads or archive bombs?**  
    **A:** `pdfSecurityMiddleware.js` validates file magic bytes (`%PDF-`, `PK` zip headers), and `documentParser.js` bounds DOCX entry counts and decompressed inflation ratios (`DOCUMENT_TOO_COMPLEX`), rejecting zip bombs safely before full extraction.

14. **Q: How do you ensure Resume Builder updates don't silently duplicate resumes?**  
    **A:** `ResumeBuilderPage.jsx` tracks `editingResumeId`: saving calls `PUT /api/resumes/:id` in place while dedicated **Save as New Copy** (`POST`) and **New Blank Resume** actions give explicit user control.

15. **Q: How does `RoadmapPage` avoid wiping progress when users adjust weekly hours or regenerate?**  
    **A:** `roadmapService.js` matches existing milestones by normalized canonical skill key and carries forward `status`, `userConfirmed`, `completedAt`, and `evidenceNote` onto newly generated roadmaps.

16. **Q: What empirical accuracy did your academic benchmark measure?**  
    **A:** Running `npm run evaluate:academic` on the synthetic labeled benchmark dataset yielded Precision = `0.88`, Recall = `1.0`, F1 = `0.9362` on JD required skills, `100%` (3/3) ATS reproducibility & monotonic separation, and `100%` (6/6, `MRR@5=1.0`) curated RAG lexical Top-3 accuracy.

17. **Q: How does Coach conversation memory remain safe against long-prompt bloat or injection?**  
    **A:** `coachController.js` bounds retrieval to the last `6` persisted `CoachMessage` entries for `req.user.id`, truncates per-turn content cleanly, and wraps it inside `<untrusted_conversation_history>` delimiters with explicit anti-instruction rules.

18. **Q: What CI quality gates guard the repository?**  
    **A:** `.github/workflows/ci.yml` executes backend ESLint + `148` Node tests plus frontend ESLint, `9` Vitest + React Testing Library tests, and the Vite production bundle build.

19. **Q: What production vulnerabilities remain in `npm audit --omit=dev` and why?**  
    **A:** Backend has `1` moderate (`qs` transitive inside Express) with zero high/critical; Frontend has `2` (`react-router` open-redirect/ReDoS requiring major `react-router-dom@7.18.7` upgrade), intentionally deferred to preserve React Router v6 API stability.

20. **Q: What are the top priority items in CareerIntelix v2?**  
    **A:** Activating hosted `/u/:slug` HTML portfolios from the existing sanitized API, supporting direct PDF/DOCX uploads into user RAG Knowledge Base, visual token-diff modals for Copilot, multi-turn adaptive interviews, and MongoDB Atlas Vector Search (`CAREERINTELIX_V2_FEATURE_ROADMAP.md`).
