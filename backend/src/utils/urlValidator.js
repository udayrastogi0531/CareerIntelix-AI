import crypto from "crypto";

/**
 * Escapes HTML special characters to prevent reflected or stored XSS when
 * user-controlled values are interpolated into email or HTML templates.
 */
export const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/**
 * SHA-256 hex digest for single-use credential tokens persisted in MongoDB.
 */
export const hashToken = (rawToken) =>
  crypto.createHash("sha256").update(String(rawToken || "")).digest("hex");

/**
 * Validates and normalizes external URLs. Rejects non-HTTP(S) schemes such as
 * `javascript:`, `data:`, or `vbscript:` to mitigate stored XSS sinks.
 */
export const sanitizeExternalUrl = (
  value,
  { fieldName = "url", allowBlank = true, allowBareHandle = false, maxLength = 500 } = {}
) => {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) {
    if (allowBlank) return "";
    throw Object.assign(new Error(`${fieldName} is required`), {
      statusCode: 400,
      code: "INVALID_URL"
    });
  }

  if (trimmed.length > maxLength) {
    throw Object.assign(new Error(`${fieldName} exceeds maximum length of ${maxLength} characters`), {
      statusCode: 400,
      code: "INVALID_URL"
    });
  }

  // Reject dangerous or unknown URI schemes explicitly before URL parsing.
  if (allowBareHandle && !trimmed.includes(":")) {
    if (/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(trimmed)) {
      return trimmed;
    }
    throw Object.assign(new Error(`${fieldName} must be a valid handle or http(s) URL`), {
      statusCode: 400,
      code: "INVALID_URL"
    });
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw Object.assign(new Error(`${fieldName} must be a valid http:// or https:// URL`), {
      statusCode: 400,
      code: "INVALID_URL"
    });
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw Object.assign(new Error(`${fieldName} must use http:// or https://`), {
      statusCode: 400,
      code: "INVALID_URL"
    });
  }

  return trimmed;
};
