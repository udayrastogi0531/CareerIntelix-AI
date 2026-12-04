export const runManualDomExtraction = () => {
  const pickText = (selector) => {
    const el = document.querySelector(selector);
    return String(el?.textContent || "").replace(/\s+/g, " ").trim();
  };

  const title =
    pickText("h1") ||
    String(document.title || "")
      .split(/[|\-–]/)
      .map((s) => s.trim())
      .filter(Boolean)[0] ||
    "Untitled Role";

  const companyMeta =
    document.querySelector('meta[property="og:site_name"]')?.getAttribute("content") ||
    pickText('[data-company], .company-name, [class*="company"]');

  const mainEl =
    document.querySelector("main") ||
    document.querySelector("article") ||
    document.querySelector('[role="main"]') ||
    document.body;

  const rawText = String(mainEl?.innerText || mainEl?.textContent || "")
    .replace(/\r/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 15000);

  return {
    title: title.slice(0, 140),
    company: String(companyMeta || "").trim().slice(0, 120),
    rawText,
    jobUrl: /^https?:\/\//i.test(window.location.href) ? window.location.href : "",
    warnings: rawText.length < 80 ? ["Extracted text is short; review before submitting."] : []
  };
};
