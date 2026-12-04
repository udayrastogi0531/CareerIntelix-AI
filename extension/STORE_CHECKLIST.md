# Chrome Web Store Release Readiness Checklist (CareerIntelix AI)

- [x] Manifest V3 (`manifest_version: 3`) with explicit minimal permissions (`activeTab`, `scripting`, `storage`, `sidePanel`).
- [x] Zero broad `<all_urls>` host permissions and zero background content scripts.
- [x] Strictly user-triggered extraction on button click; zero silent scraping or auto-apply automation.
- [x] Scoped, revocable `ciext_...` backend authentication tokens hashed at rest with SHA-256.
- [x] Automated unit tests (`extension/tests/extractor.test.mjs`) and deterministic ZIP packager (`extension/package-extension.mjs`).
- [ ] Configure production API HTTPS origin inside `host_permissions` before submitting Store ZIP.
- [ ] Prepare 1280x800 promotional screenshots and support email on Chrome Web Store Developer Dashboard.
