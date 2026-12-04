# CareerIntelix AI — V2 Chrome Extension Report

## 1. Architecture & Permissions (`extension/`)
- **Manifest V3 (`extension/manifest.json`):** Declares `manifest_version: 3` with strict minimal permissions (`activeTab`, `scripting`, `storage`, `sidePanel`) and localhost backend API origin `host_permissions`. Zero broad `<all_urls>` grants and zero automatic background `content_scripts`.
- **On-Demand Extraction (`extractor-core.js`, `content-extractor.js`):** Captures active job page `title`, `company`, `rawText`, and validated `jobUrl` strictly when the user clicks **Extract Active Job Page**. Never automates job submissions or multi-page scraping.
- **UI Surfaces (`popup.html/js`, `sidepanel.html/js`):** Supports saving API origin + scoped token, extracting & editing JD fields, running **Analyze Match** (`POST /api/job/analyze`), and clicking **Save to Tracker** (`POST /api/jobs` `status: "saved"`).

## 2. Scoped Token Auth, Packaging & Documentation
- Web Profile issues revocable `ciext_...` tokens hashed via SHA-256 (`ExtensionToken` model, `/api/auth/extension-tokens`).
- Automated ZIP packager (`extension/package-extension.mjs`) outputs reproducible `extension/careerintelix-extension-v2.zip`.
- Verified via `node --test extension/tests/extractor.test.mjs` (`2/2` pass) and accompanied by `INSTALL_GUIDE.md`, `TESTING_GUIDE.md`, `STORE_CHECKLIST.md`, `PERMISSION_JUSTIFICATION.md`, and `PRIVACY_POLICY_DRAFT.md`.
