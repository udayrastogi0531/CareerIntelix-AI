const ACTION_VERBS = new Set([
  "architected", "automated", "built", "created", "delivered", "designed", "developed",
  "engineered", "improved", "implemented", "launched", "led", "migrated", "optimized",
  "reduced", "refactored", "scaled", "shipped", "streamlined", "tested"
]);

const normalizeWords = (text) =>
  String(text || "")
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .filter((w) => w.length > 1);

export const estimateStudioDiagnostics = (form = {}, jobText = "") => {
  const skillsList = String(form.skills || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const experienceLines = (form.experience || [])
    .map((item) => String(item?.description || "").trim())
    .filter(Boolean);

  const projectLines = (form.projects || [])
    .map((item) => String(item?.description || "").trim())
    .filter(Boolean);

  const allBullets = [...experienceLines, ...projectLines]
    .flatMap((block) => block.split(/\n+/))
    .map((line) => line.trim())
    .filter((line) => line.length > 5);

  const strongVerbBullets = allBullets.filter((line) => {
    const first = normalizeWords(line)[0];
    return ACTION_VERBS.has(first);
  }).length;

  const quantifiedBullets = allBullets.filter((line) => /\d+%|\$\d+|\d+\s*(ms|s|x|k|users|requests|hrs|hours)/i.test(line)).length;

  const resumeBlob = [
    form.title,
    form.fullName,
    form.summary,
    form.skills,
    ...experienceLines,
    ...projectLines,
    ...(form.education || []).map((e) => `${e.degree || ""} ${e.institution || ""}`)
  ]
    .filter(Boolean)
    .join(" ");

  const wordCount = resumeBlob.trim() ? resumeBlob.trim().split(/\s+/).length : 0;
  const estimatedPages = Math.max(1, Number((wordCount / 460).toFixed(1)));
  const overflowWarning = wordCount > 520;

  let completeness = 0;
  if (form.fullName?.trim()) completeness += 15;
  if (form.email?.trim()) completeness += 10;
  if (String(form.summary || "").trim().length >= 60) completeness += 15;
  if (skillsList.length >= 5) completeness += 20;
  else completeness += skillsList.length * 3;
  if (experienceLines.length > 0) completeness += 20;
  if ((form.education || []).some((e) => e.institution?.trim() || e.degree?.trim())) completeness += 10;
  if (projectLines.length > 0) completeness += 10;

  const impactBonus = allBullets.length
    ? Math.min(15, Math.round(((strongVerbBullets + quantifiedBullets) / (allBullets.length * 2)) * 15))
    : 0;
  const heuristicScore = Math.min(100, Math.round(completeness * 0.85 + impactBonus));

  // Optional JD alignment preview
  const jdWords = [...new Set(normalizeWords(jobText).filter((w) => w.length >= 3))];
  const resumeWordSet = new Set(normalizeWords(resumeBlob));
  const matchedKeywords = jdWords.filter((w) => resumeWordSet.has(w));
  const missingKeywords = jdWords.filter((w) => !resumeWordSet.has(w)).slice(0, 12);
  const jdMatchPreview = jdWords.length ? Math.round((matchedKeywords.length / jdWords.length) * 100) : null;

  return {
    heuristicScore,
    wordCount,
    estimatedPages,
    overflowWarning,
    skillsCount: skillsList.length,
    bulletCount: allBullets.length,
    strongVerbBullets,
    quantifiedBullets,
    jdMatchPreview,
    matchedKeywordsCount: matchedKeywords.length,
    missingKeywords
  };
};
