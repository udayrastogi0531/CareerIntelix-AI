export const extractJobPostingFromDocument = (doc, url = "") => {
  if (!doc) {
    return { title: "", company: "", rawText: "", jobUrl: String(url || ""), warnings: ["No active document found."] };
  }

  const pickText = (selector) => {
    try {
      const el = doc.querySelector(selector);
      return String(el?.textContent || "").replace(/\s+/g, " ").trim();
    } catch {
      return "";
    }
  };

  const title =
    pickText("h1") ||
    String(doc.title || "")
      .split(/[|\-–]/)
      .map((s) => s.trim())
      .filter(Boolean)[0] ||
    "Untitled Role";

  const companyMeta =
    doc.querySelector?.('meta[property="og:site_name"]')?.getAttribute?.("content") ||
    pickText('[data-company], .company-name, [class*="company"]');

  const mainEl =
    doc.querySelector?.("main") ||
    doc.querySelector?.("article") ||
    doc.querySelector?.('[role="main"]') ||
    doc.body;

  const rawText = String(mainEl?.innerText || mainEl?.textContent || "")
    .replace(/\r/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 15000);

  const warnings = [];
  if (rawText.length < 80) {
    warnings.push("Extracted text is short. Verify or paste complete job requirements before analyzing.");
  }

  return {
    title: title.slice(0, 140),
    company: String(companyMeta || "").trim().slice(0, 120),
    rawText,
    jobUrl: /^https?:\/\//i.test(String(url || "")) ? String(url) : "",
    warnings
  };
};

export const isApprovedApiOrigin = (rawUrl = "") => {
  try {
    const parsed = new URL(String(rawUrl || "").trim());
    if (parsed.protocol === "https:") return Boolean(parsed.hostname);
    if (parsed.protocol === "http:" && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
};
