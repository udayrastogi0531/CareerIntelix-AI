# CareerIntelix AI — Algorithms & Structured Pseudocode Specification

**Scope:** Language-Independent Algorithmic Specifications of All Core Implemented Modules  
**Constraint:** All weights, thresholds, formulas, and logic match verified repository behavior cleanly expressed in structured pseudocode (zero implementation language syntax).

---

## Algorithm 1 — User Registration & Verification Token Generation
- **Objective:** Register a unique candidate account using salted password hashing and SHA-256 verification tokens without leaking plaintext tokens.
- **Input:** `name`, `email`, `password` (min 8 chars, mixed case + digit/symbol), `requireEmailVerification` flag.
- **Output:** Stored user identity and signed session JWT (or verification-pending notice).
- **Preconditions:** Valid email syntax; password meets policy; unique lowercase email not present in `users`.
- **Processing Steps:** Trim and lowercase email; reject duplicates (`409`); hash password with bcrypt work factor 10; generate 20 random bytes -> hex `rawToken`; compute `hashedToken = SHA256(rawToken)`; persist user with 24-hour `verificationTokenExpires`; dispatch verification email; issue session token if verification is not enforced.
```pseudocode
ALGORITHM RegisterUser(name, email, password, requireVerification):
  normalizedEmail <- LOWERCASE(TRIM(email))
  IF UserExists(normalizedEmail) THEN RETURN ConflictError(409)
  IF NOT MeetsPasswordPolicy(password) THEN RETURN ValidationError(400)
  passwordHash <- BCRYPT_HASH(password, rounds=10)
  rawToken <- RANDOM_HEX(bytes=20)
  hashedToken <- SHA256_HEX(rawToken)
  expiresAt <- NOW() + 24_HOURS
  user <- CREATE_USER(name, normalizedEmail, passwordHash, hashedToken, expiresAt, isVerified=FALSE)
  SEND_VERIFICATION_EMAIL(normalizedEmail, rawToken)
  IF requireVerification THEN RETURN PendingVerificationResponse
  sessionJwt <- SIGN_JWT(user.id)
  RETURN { user, sessionJwt }
```
- **Error Handling:** Returns `409` on duplicate email, `400` on invalid input, logs sanitized mail warning on missing mailer key.
- **Complexity:** Time $O(1)$ plus bcrypt key-stretching cost; Space $O(1)$.
- **Limitations:** Relies on configured verified mail domain (`RESEND_FROM_EMAIL`) for external user inbox delivery.

---

## Algorithm 2 — User Authentication & Non-Enumerating Password Recovery
- **Objective:** Authenticate credentials cleanly and manage forgot/reset token flows without revealing whether an account email exists.
- **Input:** Login `{email, password}` OR Reset request `{email}` OR Reset confirm `{rawToken, newPassword}`.
- **Output:** Signed JWT on valid login; generic `HTTP 200` status on forgot/resend; updated password hash on single-use reset consumption.
```pseudocode
ALGORITHM AuthenticateAndRecover(email, password, rawToken, newPassword):
  IF MODE == LOGIN THEN
    user <- FIND_USER(LOWERCASE(email))
    IF user IS NULL OR NOT BCRYPT_VERIFY(password, user.passwordHash) THEN
      RETURN UnauthorizedError(401)
    IF requireVerification AND NOT user.isVerified THEN RETURN ForbiddenError(403)
    RETURN SIGN_JWT(user.id)
  ELSE IF MODE == FORGOT_PASSWORD THEN
    user <- FIND_USER(LOWERCASE(email))
    IF user EXISTS THEN
      raw <- RANDOM_HEX(bytes=24)
      user.resetToken <- SHA256_HEX(raw)
      user.resetExpires <- NOW() + 1_HOUR
      SAVE(user)
      SEND_RESET_EMAIL(user.email, raw)
    RETURN GenericSuccess(200, "If an account matches, instructions have been sent.")
  ELSE IF MODE == RESET_PASSWORD THEN
    digest <- SHA256_HEX(rawToken)
    user <- FIND_USER_WHERE(resetToken == digest AND resetExpires > NOW())
    IF user IS NULL THEN RETURN BadRequestError(400, "INVALID_TOKEN")
    user.passwordHash <- BCRYPT_HASH(newPassword, rounds=10)
    user.resetToken <- EMPTY; user.resetExpires <- NULL
    SAVE(user)
    RETURN SIGN_JWT(user.id)
```
- **Complexity:** Time $O(1)$ indexed database lookup + bcrypt hash; Space $O(1)$.
- **Limitations:** Does not maintain a server-side token revocation list for active short-lived JWTs prior to expiry.

---

## Algorithm 3 — Uploaded Resume Validation (Signature & Zip-Bomb Defense)
- **Objective:** Reject spoofed extensions, malformed PDFs, and compressed DOCX XML bombs prior to parser execution.
- **Input:** Uploaded memory `buffer`, MIME type header, file byte size (`<= 8 MB`).
- **Output:** Verified format label (`PDF` or `DOCX`) or explicit rejection error (`400` / `413` / `422`).
```pseudocode
ALGORITHM ValidateDocumentUpload(buffer, mimeType):
  IF SIZE(buffer) == 0 OR SIZE(buffer) > 8_MB THEN RETURN PayloadError(413)
  IF mimeType == PDF_MIME THEN
    IF NOT STARTS_WITH_BYTES(buffer, "%PDF-") THEN RETURN SignatureError(400)
    RETURN "PDF"
  ELSE IF mimeType == DOCX_MIME THEN
    IF NOT STARTS_WITH_BYTES(buffer, ZIP_PK_HEADER) THEN RETURN SignatureError(400)
    entries <- INSPECT_ZIP_CENTRAL_DIRECTORY(buffer)
    IF COUNT(entries) > MAX_ZIP_ENTRIES OR SUM_UNCOMPRESSED(entries) > MAX_INFLATED_BYTES THEN
      RETURN SecurityError(422, "DOCUMENT_TOO_COMPLEX")
    RETURN "DOCX"
  ELSE RETURN TypeError(400)
```
- **Complexity:** Time $O(K)$ where $K$ is central directory entries; Space $O(N)$ buffered file size ($\le 8$ MB).
- **Limitations:** Checks ZIP structure headers rather than deep XML entity resolution outside `mammoth`.

---

## Algorithm 4 — PDF Text-Layer Extraction
- **Objective:** Extract embedded digital text strings cleanly from verified PDF streams.
- **Input:** Verified PDF byte buffer.
- **Output:** Raw extracted text string and non-empty text character indicator.
```pseudocode
ALGORITHM ExtractPdfText(buffer):
  document <- OPEN_PDF_STREAM(buffer)
  textAccumulator <- ""
  FOR EACH page IN document.pages DO
    pageStrings <- READ_PDF_TEXT_OPERATORS(page)
    textAccumulator <- CONCAT(textAccumulator, JOIN(pageStrings, " "), NEWLINE)
  cleaned <- STRIP_CONTROL_CHARS(textAccumulator)
  RETURN { text: cleaned, charCount: LENGTH(TRIM(cleaned)) }
```
- **Complexity:** Time $O(P)$ linear in PDF pages $P$ and stream objects; Space $O(T)$ extracted characters.
- **Limitations:** Scanned image-only PDFs contain zero text operators and yield empty strings (triggering Algorithm 6).

---

## Algorithm 5 — DOCX Text Extraction
- **Objective:** Parse Office Open XML document body paragraphs into clean UTF-8 resume text.
- **Input:** Archive-verified DOCX byte buffer.
- **Output:** Extracted plain text string.
```pseudocode
ALGORITHM ExtractDocxText(buffer):
  xmlStream <- EXTRACT_ENTRY(buffer, "word/document.xml")
  rawText <- MAMMOTH_RAW_TEXT(xmlStream)
  cleaned <- STRIP_CONTROL_CHARS(NORMALIZE_LINEBREAKS(rawText))
  IF LENGTH(TRIM(cleaned)) < 15 THEN RETURN Error(422, "DOCUMENT_NO_TEXT")
  RETURN { text: cleaned, source: "text" }
```
- **Complexity:** Time $O(S)$ linear in XML byte length; Space $O(S)$.
- **Limitations:** Embedded images inside `.docx` slides/shapes are not sent to Tesseract OCR (explicit design boundary).

---

## Algorithm 6 — Scanned PDF OCR Fallback
- **Objective:** Recover text safely from scanned image-only PDFs via bounded canvas rasterization and sanitized Tesseract CLI calls.
- **Input:** PDF byte buffer when digital text extraction yields insufficient readable text (`< 30` chars).
- **Output:** OCR-recovered text labeled `parsedTextSource = "ocr"` or explicit `OCR_DISABLED` / `DOCUMENT_NO_TEXT`.
```pseudocode
ALGORITHM ProcessOcrFallback(pdfBuffer, ocrEnabled, maxPages):
  IF NOT ocrEnabled THEN RETURN ServiceError(503, "OCR_DISABLED")
  IF NOT BINARY_AVAILABLE("tesseract") THEN RETURN ServiceError(503, "OCR_UNAVAILABLE")
  pdfDoc <- LOAD_PDFJS(pdfBuffer)
  pageLimit <- MIN(pdfDoc.numPages, maxPages)
  results <- []
  FOR pageNum FROM 1 TO pageLimit DO
    viewport <- COMPUTE_BOUNDED_VIEWPORT(pageNum, maxCanvasPixels)
    pngBuffer <- RASTERIZE_IN_ISOLATED_WORKER(pdfDoc, pageNum, viewport)
    langFlag <- WHITELIST_MATCH(configuredOcrLang, /^[a-z_+]+$/)
    ocrText <- EXEC_NO_SHELL("tesseract", ["stdin", "stdout", "-l", langFlag], stdin=pngBuffer, timeout=30s)
    APPEND(results, ocrText)
  combined <- NORMALIZE_TEXT(JOIN(results, NEWLINE))
  IF ALPHANUMERIC_COUNT(combined) < 20 THEN RETURN Error(422, "DOCUMENT_NO_TEXT")
  RETURN { text: combined, source: "ocr", ocrPagesProcessed: pageLimit }
```
- **Complexity:** Time $O(P_{capped} \cdot W \cdot H)$; Space $O(W \cdot H)$ clamped per page raster.
- **Limitations:** Latency rises linearly with page count; pages beyond ceiling are skipped cleanly.

---

## Algorithm 7 — Text Normalization & Control-Byte Sanitization
- **Objective:** Canonicalize whitespace, remove binary noise, and prevent parser/delimiter artifacts prior to downstream NLP.
- **Input:** Arbitrary raw extracted string $T$.
- **Output:** Normalized text string $T'$.
```pseudocode
ALGORITHM NormalizeDocumentText(T):
  T1 <- REPLACE_ALL(T, "\r\n", "\n")
  T2 <- STRIP_CONTROL_BYTES(T1, range=[\x00-\x08, \x0B, \x0C, \x0E-\x1F])
  T3 <- COLLAPSE_MULTI_SPACES_AND_TABS(T2)
  T4 <- COLLAPSE_EXCESSIVE_NEWLINES(T3, max=2)
  RETURN TRIM(T4)
```
- **Complexity:** Time $O(|T|)$; Space $O(|T|)$.

---

## Algorithm 8 — Resume Section Identification & Structuring
- **Objective:** Map raw extracted resume text lines into canonical structured fields (contact info, headings, experience, education, skills, projects).
- **Input:** Normalized multi-line resume text $T'$.
- **Output:** Candidate structured field object supporting builder editing and deterministic scoring.
```pseudocode
ALGORITHM IdentifyResumeSections(normalizedText):
  lines <- SPLIT_LINES(normalizedText)
  emailMatch <- REGEX_FIRST(normalizedText, EMAIL_PATTERN)
  phoneMatch <- REGEX_FIRST(normalizedText, PHONE_PATTERN)
  currentSection <- "summary"
  buckets <- MAP_EMPTY()
  FOR EACH line IN lines DO
    heading <- MATCH_SECTION_SYNONYM(LOWERCASE(line), ["summary", "skills", "experience", "education", "projects", "certifications", "achievements"])
    IF heading IS NOT NULL THEN currentSection <- heading; CONTINUE
    APPEND(buckets[currentSection], line)
  skills <- EXTRACT_CANONICAL_SKILLS(CONCAT(buckets["skills"], normalizedText))
  RETURN { email: emailMatch, phone: phoneMatch, skills, sections: buckets }
```
- **Complexity:** Time $O(L \cdot H)$ for $L$ lines and $H$ heading patterns; Space $O(L)$.

---

## Algorithm 9 — Canonical Technical Skill Extraction
- **Objective:** Detect normalized skills cleanly without false-positive substring collisions (e.g., matching "C" or "Go" inside unrelated words).
- **Input:** Arbitrary text $T$ and curated dictionary $D$ mapping aliases to canonical names.
- **Output:** Deduplicated list of canonical skills.
- **Formula:** Longest-alias-first word-boundary matching: $\text{match}(a, T) = \text{boundary\_before}(a) \land \text{exact\_ci}(a, T) \land \text{boundary\_after}(a)$.
```pseudocode
ALGORITHM ExtractCanonicalSkills(text, Dictionary):
  lowerText <- LOWERCASE(text)
  sortedAliases <- SORT_BY_LENGTH_DESC(ALL_ALIASES(Dictionary))
  foundCanonical <- ORDERED_SET()
  FOR EACH alias IN sortedAliases DO
    IF MATCHES_WITH_TOKEN_BOUNDARIES(lowerText, alias) THEN
      canonical <- Dictionary[alias].canonicalName
      ADD(foundCanonical, canonical)
  RETURN TO_LIST(foundCanonical)
```
- **Complexity:** Time $O(|D| \cdot |T|)$; Space $O(|D|)$.
- **Limitations:** Unrecognized emerging tools absent from `skillDictionary.js` are captured separately in JD general keywords rather than canonical skill tags.

---

## Algorithm 10 — Deterministic ATS Score Calculation
- **Objective:** Produce a 100% reproducible, explainable 0–100 ATS score alongside SHA-256 input verification.
- **Input:** Canonical `resume`, optional `parsedJob`, and `DEFAULT_ATS_WEIGHTS`.
- **Output:** Overall integer `score`, 9-dimension breakdown, warnings, recommendations, and `inputHash`.
- **Exact Repository Weights ($w_i$):**
  `required_skills`: $0.28$, `keyword_coverage`: $0.20$, `experience_alignment`: $0.15$, `preferred_skills`: $0.08$, `role_alignment`: $0.08$, `section_completeness`: $0.06$, `formatting`: $0.06$, `achievement_evidence`: $0.05$, `education_alignment`: $0.04$.
- **Mathematical Formula:**
  $$\text{Applicable} = \{ i \mid \text{score}_i \neq \text{null} \}, \quad W_{\text{total}} = \sum_{i \in \text{Applicable}} w_i$$
  $$\text{OverallATS} = \text{round}\left( \frac{\sum_{i \in \text{Applicable}} (\text{score}_i \cdot w_i)}{W_{\text{total}}} \right)$$
```pseudocode
ALGORITHM ComputeDeterministicATS(resume, parsedJob, weights):
  text <- FLATTEN_RESUME(resume)
  rSkills <- COLLECT_SKILLS(resume)
  dims <- EMPTY_MAP()
  IF parsedJob != NULL THEN
    dims.required_skills <- SCORE_SKILL_MATCH(parsedJob.requiredSkills, rSkills)
    dims.keyword_coverage <- SCORE_KEYWORD_RATIO(parsedJob.keywords, text)
    dims.preferred_skills <- SCORE_SKILL_MATCH(parsedJob.preferredSkills, rSkills)
    dims.experience_alignment <- SCORE_EXPERIENCE(resume, parsedJob.experience)
    dims.role_alignment <- SCORE_ROLE_OVERLAP(resume, parsedJob.title)
    dims.education_alignment <- SCORE_EDUCATION(resume, parsedJob.education)
  ELSE
    dims.experience_alignment <- SCORE_EXPERIENCE(resume, EMPTY)
  dims.section_completeness <- SCORE_SECTIONS(resume)
  dims.formatting <- SCORE_FORMATTING_WARNINGS(resume, text)
  dims.achievement_evidence <- SCORE_ACHIEVEMENTS(resume)
  applicable <- FILTER(dims, d -> d.score != NULL)
  totalW <- SUM(weights[k] for k in applicable)
  overall <- ROUND(SUM(dims[k].score * weights[k] for k in applicable) / totalW)
  inputHash <- SHA256_HEX(CANONICAL_JSON(text, rSkills, parsedJob, weights, ENGINE_VERSION))
  RETURN { overall, breakdown: NORMALIZED(dims, totalW), inputHash }
```
- **Complexity:** Time $O(|T| + |K_{jd}| + |D|)$; Space $O(|T|)$.
- **Limitations:** Deterministic heuristic compatibility indicator — not an empirical vendor-specific parser prediction or hiring probability.

---

## Algorithm 11 — Job Description Parsing
- **Objective:** Convert raw or fetched posting text into structured sections, experience years, education rank, required/preferred skills, and non-stopword keywords.
- **Input:** Raw JD text $J$ and metadata (`sourceType`, `url`).
- **Output:** Structured `parsedJob` object.
```pseudocode
ALGORITHM ParseJobDescription(rawText, sourceMeta):
  lines <- SPLIT_NONEMPTY_LINES(NORMALIZE(rawText))
  title <- EXTRACT_TITLE_FROM_HEAD(lines)
  sections <- SEGMENT_BY_SYNONYM_HEADERS(lines, ["required", "preferred", "responsibilities", "education", "benefits", "summary"])
  reqSkills <- ExtractCanonicalSkills(CONCAT(sections.required, sections.responsibilities))
  prefSkills <- FILTER(ExtractCanonicalSkills(sections.preferred), s -> s NOT IN reqSkills)
  expReq <- EXTRACT_MIN_YEARS_REGEX(rawText)
  eduReq <- EXTRACT_DEGREE_RANK(CONCAT(sections.education, rawText))
  keywords <- TOP_TF_NONSTOPWORDS(rawText, excludeStopwords=TRUE, include=reqSkills + prefSkills, limit=50)
  RETURN { title, sections, reqSkills, prefSkills, expReq, eduReq, keywords }
```
- **Complexity:** Time $O(L + |D| \cdot |J|)$; Space $O(|J|)$.

---

## Algorithm 12 & 13 — Deterministic Job Matching & Missing Skills Detection
- **Objective:** Compute weighted match percentage and map explicit evidence lines and missing skills to curated learning resources.
- **Weights ($w_i$):** `required_skills`: $0.55$, `keywords`: $0.20$, `preferred_skills`: $0.10$, `experience`: $0.10$, `role`: $0.05$.
- **Mathematical Formula:**
  $$\text{Match\%} = \text{round}\left( \frac{\sum_{i \in \text{Active}} (\text{score}_i \cdot w_i)}{\sum_{i \in \text{Active}} w_i} \right)$$
  $$G_{\text{critical}} = \text{sort}_{\text{freq}(s, JD) \downarrow}(S_{\text{req}} \setminus S_{\text{res}})$$
```pseudocode
ALGORITHM ComputeJobMatchAndGaps(resume, parsedJob):
  rSkills <- COLLECT_SKILLS(resume); lines <- RESUME_LINES(resume)
  reqMatch <- MATCH_SETS(parsedJob.requiredSkills, rSkills)
  prefMatch <- MATCH_SETS(parsedJob.preferredSkills, rSkills)
  kwCov <- REQUIREMENT_COVERAGE(parsedJob.keywords[0..40], FLATTEN(resume))
  dims <- FILTER_NON_NULL([
    ("required_skills", PERCENT(reqMatch.matched, reqMatch.total), 0.55),
    ("keywords", PERCENT(kwCov.passed, kwCov.total), 0.20),
    ("preferred_skills", PERCENT(prefMatch.matched, prefMatch.total), 0.10),
    ("experience", SCORE_EXPERIENCE(resume, parsedJob.experience).score, 0.10),
    ("role", SCORE_ROLE_OVERLAP(resume, parsedJob.title), 0.05)
  ])
  totalW <- SUM(d.weight for d in dims)
  matchPct <- ROUND(SUM(d.score * d.weight for d in dims) / totalW)
  criticalGaps <- TOP_6_BY_JD_FREQUENCY(reqMatch.missing, parsedJob.rawText)
  reqMatrix <- MAP_REQUIREMENTS_TO_RESUME_EVIDENCE(parsedJob.requirements, lines)
  RETURN { matchPct, matched: reqMatch.matched, missing: reqMatch.missing, criticalGaps, reqMatrix }
```
- **Complexity:** Time $O(R_{rows} \cdot L)$; Space $O(L + R_{rows})$.

---

## Algorithm 14 — Human-Approved Resume Improvement & Fabrication Detection
- **Objective:** Generate targeted rewrite proposals for an explicit action (`tailor_to_job`, `improve_bullet`, `improve_summary`, `improve_projects`, `missing_keywords`, `fix_formatting`, `explain_latex`, `shorten_one_page`) while flagging any invented numbers or unverified skills.
- **Input:** `resume`, `action`, optional `selectedText`, `jobDescription`, `latexLog`.
- **Output:** Normalized proposal diffs carrying explicit `fabricationRisk` booleans and warnings.
```pseudocode
ALGORITHM GenerateAndVerifyProposals(resume, action, selectedText, jobDesc, latexLog):
  knownText <- CONCAT(RESUME_JSON(resume), selectedText)
  knownNumbers <- EXTRACT_NUMERIC_TOKENS(knownText)
  knownSkills <- SET(ExtractCanonicalSkills(knownText))
  prompt <- BUILD_ACTION_PROMPT(action, untrusted("resume", resume), untrusted("selection", selectedText), untrusted("jd", jobDesc))
  rawJson <- VALIDATE_JSON_SCHEMA(CALL_GEMINI_JSON(prompt), { proposals: ARRAY })
  FOR EACH p IN rawJson.proposals DO
    IF p.section == "note" THEN p.fabricationRisk <- FALSE; CONTINUE
    newNums <- EXTRACT_NUMERIC_TOKENS(p.after) MINUS knownNumbers
    newSkills <- ExtractCanonicalSkills(p.after) MINUS knownSkills
    p.fabricationRisk <- (SIZE(newNums) > 0 OR SIZE(newSkills) > 0)
    IF p.fabricationRisk THEN APPEND_WARNING(p, newNums, newSkills)
  RETURN { proposals, warnings }
```
- **Complexity:** Time $O(|P| \cdot |D|)$ post-LLM; Space $O(|P|)$.

---

## Algorithm 15 — Tailored Cover Letter Generation & Claim Verification
- **Objective:** Draft a tone-controlled cover letter (`professional`, `concise`, `technical`, `enthusiastic`, 180–400 words target) grounded in resume + JD, flagging novel unverified numbers or unverified skills.
```pseudocode
ALGORITHM GenerateVerifiedCoverLetter(resume, jobDesc, tone, role, company):
  safeTone <- VALIDATE_ENUM(tone, ["professional", "concise", "technical", "enthusiastic"], default="professional")
  raw <- VALIDATE_JSON_SCHEMA(CALL_GEMINI_JSON(COVER_LETTER_PROMPT), { letter: NONEMPTY_STRING })
  IF WORD_COUNT(raw.letter) < 100 THEN RETURN ProviderError(502, "AI_INVALID_RESPONSE")
  knownNums <- EXTRACT_NUMERIC_TOKENS(RESUME_JSON(resume)) UNION EXTRACT_NUMERIC_TOKENS(jobDesc)
  newNums <- EXTRACT_NUMERIC_TOKENS(raw.letter) MINUS knownNums
  resumeSkills <- SET(ExtractCanonicalSkills(RESUME_JSON(resume)))
  newSkills <- ExtractCanonicalSkills(raw.letter) MINUS resumeSkills
  warnings <- BUILD_CLAIM_WARNINGS(newNums, newSkills)
  PERSIST_COVER_LETTER(userId, raw.letter, warnings)
  RETURN { letter: raw.letter, highlights: raw.highlights, warnings }
```

---

## Algorithm 16 & 17 — Interview Question Generation & Rubric Evaluation
- **Objective:** Generate 5 progression-tiered questions (`2 Easy`, `2 Medium`, `1 Hard`) tied to resume evidence, then score candidate answers on `0–10` per question and overall rubric.
```pseudocode
ALGORITHM MockInterviewLifecycle(resume, company, role, mode, answers):
  // Phase 1: Question Generation
  qPayload <- VALIDATE_JSON_SCHEMA(CALL_GEMINI_JSON(INTERVIEW_GEN_PROMPT), { questions: ARRAY })
  validQuestions <- FILTER(qPayload.questions, q -> LENGTH(q.question) > 8)[0..4]
  IF LENGTH(validQuestions) != 5 THEN RETURN ProviderError(502, "AI_INVALID_RESPONSE")
  session <- SAVE_INTERVIEW_SESSION(validQuestions)
  // Phase 2: Answer Evaluation
  evalPayload <- VALIDATE_JSON_SCHEMA(CALL_GEMINI_JSON(INTERVIEW_EVAL_PROMPT(validQuestions, answers)), { score: NUMBER })
  overallScore <- CLAMP(ROUND(evalPayload.score), 0, 10)
  perQuestion <- MAP(evalPayload.per_question, item -> { score: CLAMP(ROUND(item.score), 0, 10), strengths, improvements })
  UPDATE_SESSION_AND_TRACK_ACTIVITY(session, overallScore, perQuestion)
  RETURN session
```

---

## Algorithm 18, 19 & 20 — Embedding Generation, Similarity Calculation & RAG Retrieval
- **Objective:** Chunk curated and user-owned documents, generate vectors via `text-embedding-004` when available, retrieve top-K chunks strictly isolated to `userId` or curated `userId=null`, and fall back transparently to lexical coverage when embeddings are unavailable.
- **Cosine Similarity Formula:**
  $$\text{sim}_{\cos}(q, c) = \frac{\sum_{j=1}^{d} q_j c_j}{\sqrt{\sum_{j=1}^{d} q_j^2} \cdot \sqrt{\sum_{j=1}^{d} c_j^2}}$$
- **Hybrid Chunk Score Formula:**
  $$\text{Score}(q, c) = \begin{cases} 0.7 \cdot \max(0, \text{sim}_{\cos}(q_{\text{vec}}, c_{\text{vec}})) + 0.3 \cdot \text{LexicalCov}(q, c), & \text{if embeddings available} \\ \text{LexicalCov}(q, c), & \text{otherwise} \end{cases}$$
```pseudocode
ALGORITHM RetrieveUserScopedKnowledge(userId, query, k=5):
  candidates <- FIND_CHUNKS_WHERE(userId IS NULL OR userId == req.userId)
  queryTerms <- TOKENIZE_NONSTOPWORDS(query)
  queryVector <- NULL; mode <- "lexical"
  TRY
    queryVector <- CALL_GEMINI_EMBEDDING("text-embedding-004", query)
  CATCH EmbeddingError
    queryVector <- NULL
  FOR EACH chunk IN candidates DO
    lexScore <- COUNT(t IN queryTerms WHERE t IN chunk.tokens) / MAX(1, SIZE(queryTerms))
    IF queryVector != NULL AND chunk.embedded THEN
      vecScore <- MAX(0, COSINE_SIMILARITY(queryVector, chunk.embedding))
      chunk.finalScore <- 0.7 * vecScore + 0.3 * lexScore
      mode <- "vector+lexical"
    ELSE
      chunk.finalScore <- lexScore
  ranked <- TOP_K_SORTED_DESC(candidates, chunk.finalScore, k)
  RETURN { retrieval: mode, sources: ranked }
```
- **Complexity:** Time $O(C \cdot d + C \log C)$ for $C$ user-visible chunks of dimension $d$; Space $O(C)$.
- **Limitations:** In-app linear scan scales cleanly for thousands of chunks; large multi-million-chunk deployments should enable Atlas `$vectorSearch`.

---

## Algorithm 21 — Grounded Career Coach Response Generation
- **Objective:** Generate contextual advice incorporating the user's unified profile summary, readiness assessment, active roadmap milestones, bounded last 6 conversation turns, and RAG citations.
```pseudocode
ALGORITHM GenerateGroundedCoachReply(userId, question, resumeId, jdId):
  profileCtx <- FETCH_COMPACT_CONTEXT(userId, resumeId, jdId, UnifiedSnap, Readiness, Roadmap)
  historyTurns <- REVERSE(FIND_LAST_N_COACH_MSGS(userId, limit=6))
  retrieval <- RetrieveUserScopedKnowledge(userId, question)
  prompt <- BUILD_COACH_PROMPT(
    untrusted("user_context", profileCtx),
    untrusted("conversation_history", historyTurns),
    untrusted("retrieved_sources", retrieval.sources),
    untrusted("question", question)
  )
  reply <- VALIDATE_JSON_SCHEMA(CALL_GEMINI_JSON(prompt), { answer: NONEMPTY_STRING })
  mappedCitations <- MAP_BRACKET_CITATIONS(reply.citations, retrieval.sources)
  SAVE_USER_AND_ASSISTANT_TURNS(userId, question, reply.answer, mappedCitations, retrieval.retrieval)
  RETURN { answer: reply.answer, actions: reply.actions, citations: mappedCitations, retrieval: retrieval.retrieval }
```

---

## Algorithm 22 & 23 — LaTeX Compilation & Resume Version Management
- **Objective:** Escape untrusted resume fields, forbid shell-escape TeX macros, compile via remote container or local binary, and preserve immutable restore snapshots.
```pseudocode
ALGORITHM CompileAndVersionLatex(userId, resume, latexSource, createVersion):
  IF BYTE_SIZE(latexSource) > MAX_SOURCE_BYTES THEN RETURN Error(413)
  FOR EACH cmd IN ["\\write18", "\\input", "\\include", "\\openout", "\\immediate"] DO
    IF CONTAINS(latexSource, cmd) THEN RETURN Error(400, "LATEX_FORBIDDEN_COMMAND")
  IF createVersion THEN SAVE_SNAPSHOT(ResumeVersion, resume, latexSource)
  IF IS_CONFIGURED(LATEX_COMPILE_URL) THEN
    pdfBytes <- HTTP_POST_BEARER(LATEX_COMPILE_URL, { source: latexSource }, timeout=45s)
  ELSE IF LATEX_ALLOW_LOCAL == TRUE THEN
    pdfBytes <- SPAWN_LOCAL_TECTONIC(tempWorkDir, latexSource)
  ELSE RETURN ServiceError(503, "LATEX_LOCAL_DISABLED")
  CLEANUP_TEMP_DIR(tempWorkDir)
  RETURN { pdfBase64: BASE64(pdfBytes), pageCount: COUNT_PDF_PAGES(pdfBytes) }
```

---

## Algorithm 24 — Multiplatform Professional Profile Analysis (GitHub + LinkedIn -> Skill Graph)
- **Objective:** Synthesize public GitHub repository metadata, consent-verified LinkedIn PDF/text exports, resume evidence, mock interviews, and completed roadmap milestones into a canonical provenance-tagged skill graph.
```pseudocode
ALGORITHM SynthesizeUnifiedProfile(userId):
  resumes <- FIND_RESUMES(userId)
  githubSnap <- FIND_GITHUB_SNAPSHOT(userId)
  linkedinSnap <- FIND_LINKEDIN_SNAPSHOT(userId)
  interviews <- FIND_EVALUATED_INTERVIEWS(userId)
  roadmap <- FIND_ACTIVE_ROADMAP(userId)
  graphMap <- EMPTY_MAP()
  FOR EACH s IN COLLECT_RESUME_SKILLS(resumes) DO ADD_OBS(graphMap, s, "resume-reported")
  IF githubSnap != NULL THEN
    FOR EACH s IN githubSnap.skillEvidence DO ADD_OBS(graphMap, s.skill, "repository-supported")
  IF linkedinSnap != NULL THEN
    FOR EACH s IN linkedinSnap.skills DO ADD_OBS(graphMap, s, "profile-reported")
  FOR EACH m IN roadmap.completedMilestones DO ADD_OBS(graphMap, m.skill, "learning-milestone")
  FOR EACH entry IN graphMap DO
    hasIndependentProof <- INTERSECTS(entry.sources, ["repository-supported", "interview-assessed", "learning-milestone"])
    IF SIZE(entry.sources) >= 2 AND hasIndependentProof THEN entry.strength <- "multi-source-evidenced"
    ELSE IF hasIndependentProof THEN entry.strength <- "project-or-practice-backed"
    ELSE IF SIZE(entry.sources) >= 2 THEN entry.strength <- "cross-reported"
    ELSE entry.strength <- "single-source"
  PERSIST(UnifiedProfileSnapshot)
```

---

## Algorithm 25 — Career Readiness Score Calculation
- **Objective:** Compute an explainable readiness percentage across up to 6 career dimensions, enforcing strict missing-data neutrality (`<2` dimensions triggers `insufficientEvidence: true`).
- **Exact Repository Weights (`DEFAULT_READINESS_WEIGHTS`):**
  `job_compatibility`: $0.25$, `resume_quality`: $0.20$, `technical_skill_coverage`: $0.20$, `project_evidence`: $0.15$, `professional_profile_completeness`: $0.10$, `interview_performance`: $0.10$.
- **Mathematical Formula:**
  $$\text{OverallReadiness} = \begin{cases} \text{null} \; (\text{insufficientEvidence}=\text{true}), & |\text{ActiveDims}| < 2 \\ \text{round}\left( \sum_{k \in \text{ActiveDims}} s_k \cdot \frac{w_k}{\sum_{j \in \text{ActiveDims}} w_j} \right), & |\text{ActiveDims}| \ge 2 \end{cases}$$
```pseudocode
ALGORITHM ComputeCareerReadiness(signals, weights):
  active <- []; excluded <- []
  EVALUATE_OR_EXCLUDE(active, excluded, "resume_quality", signals.latestResumeOrAts, 0.20)
  EVALUATE_OR_EXCLUDE(active, excluded, "job_compatibility", signals.latestJobMatch, 0.25)
  EVALUATE_OR_EXCLUDE(active, excluded, "technical_skill_coverage", signals.unifiedSkillGraph, 0.20)
  EVALUATE_OR_EXCLUDE(active, excluded, "project_evidence", signals.projectsAndGithub, 0.15)
  EVALUATE_OR_EXCLUDE(active, excluded, "professional_profile_completeness", signals.profileAndLinkedin, 0.10)
  EVALUATE_OR_EXCLUDE(active, excluded, "interview_performance", signals.evaluatedInterviews, 0.10)
  IF LENGTH(active) < 2 THEN
    RETURN { overallScore: NULL, insufficientEvidence: TRUE, active, excluded }
  activeWeightSum <- SUM(d.weight for d in active)
  weightedSum <- 0
  FOR EACH d IN active DO
    d.normalizedWeight <- d.weight / activeWeightSum
    weightedSum <- weightedSum + d.score * d.normalizedWeight
  RETURN { overallScore: CLAMP(ROUND(weightedSum), 0, 100), insufficientEvidence: FALSE, active, excluded }
```

---

## Algorithm 26 — Personalized Skill Roadmap Generation & Progress Preservation
- **Objective:** Convert JD/profile skill gaps into a week-scheduled learning roadmap while preserving historical user completion status and evidence notes across regenerations.
```pseudocode
ALGORITHM GenerateLearningRoadmap(userId, targetRole, hoursPerWeek):
  priorActive <- FIND_ACTIVE_ROADMAP(userId)
  priorBySkill <- INDEX_MILESTONES_BY_CANONICAL_SKILL(priorActive)
  missingSkills <- COLLECT_RANKED_GAPS(userId)
  newMilestones <- []
  weekCursor <- 1
  FOR EACH gapSkill IN missingSkills DO
    estHours <- ESTIMATE_STUDY_HOURS(gapSkill)
    weeks <- CEIL(estHours / MAX(2, hoursPerWeek))
    prior <- priorBySkill[CANONICAL(gapSkill)]
    milestone <- CREATE_MILESTONE(
      skill=gapSkill,
      timeline="Week " + weekCursor + "-" + (weekCursor + weeks - 1),
      status=(prior != NULL ? prior.status : "not_started"),
      userConfirmed=(prior != NULL ? prior.userConfirmed : FALSE),
      evidenceNote=(prior != NULL ? prior.evidenceNote : ""),
      resource=LOOKUP_FREE_RESOURCE(gapSkill)
    )
    APPEND(newMilestones, milestone)
    weekCursor <- weekCursor + weeks
  DEACTIVATE_PREVIOUS_ROADMAPS(userId)
  completionPct <- ROUND(COUNT(m.status == "completed") / MAX(1, SIZE(newMilestones)) * 100)
  RETURN SAVE_ACTIVE_ROADMAP(newMilestones, completionPct)
```
