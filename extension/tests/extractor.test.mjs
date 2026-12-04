import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { extractJobPostingFromDocument, isApprovedApiOrigin } from "../extractor-core.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("extractJobPostingFromDocument extracts title, company, URL, and warns cleanly when short", () => {
  const mockDoc = {
    title: "Staff Backend Engineer - Stripe | Careers",
    querySelector(sel) {
      if (sel === "h1") return { textContent: "Staff Backend Engineer" };
      if (sel.includes("og:site_name")) {
        return { getAttribute: () => "Stripe" };
      }
      if (sel === "main") {
        return {
          innerText:
            "We are hiring a Staff Backend Engineer proficient in Node.js, PostgreSQL, Redis, Docker, and Kubernetes to scale distributed financial APIs."
        };
      }
      return null;
    }
  };

  const result = extractJobPostingFromDocument(mockDoc, "https://stripe.com/jobs/123");
  assert.equal(result.title, "Staff Backend Engineer");
  assert.equal(result.company, "Stripe");
  assert.equal(result.jobUrl, "https://stripe.com/jobs/123");
  assert.match(result.rawText, /Kubernetes/);
  assert.equal(result.warnings.length, 0);

  const shortResult = extractJobPostingFromDocument(
    { title: "Home", querySelector: () => null, body: { innerText: "Hello" } },
    "chrome://extensions"
  );
  assert.equal(shortResult.jobUrl, "");
  assert.equal(shortResult.warnings.length, 1);
});

test("manifest.json follows Manifest V3 minimal permission boundaries", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8"));
  assert.equal(manifest.manifest_version, 3);
  assert.ok(!manifest.permissions.includes("<all_urls>"));
  assert.ok(manifest.permissions.includes("activeTab"));
  assert.equal(manifest.content_scripts, undefined);
  for (const hp of manifest.host_permissions || []) {
    assert.ok(!hp.startsWith("http://*"), `Wildcard insecure host permission disallowed: ${hp}`);
    assert.ok(!hp.startsWith("https://*"), `Wildcard all-https host permission disallowed: ${hp}`);
  }
  assert.equal(isApprovedApiOrigin("https://api.careerintelix.example/api"), true);
  assert.equal(isApprovedApiOrigin("http://localhost:5000/api"), true);
  assert.equal(isApprovedApiOrigin("http://evil.example.com/api"), false);
});
