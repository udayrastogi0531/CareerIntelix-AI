# CareerIntelix AI Chrome Extension — Testing Guide

1. Run unit tests for DOM job-posting extraction and MV3 manifest boundaries:
   `node --test extension/tests/extractor.test.mjs`
2. Open any public career page in Chrome.
3. Click the **CareerIntelix AI Copilot** toolbar icon and click **Extract Active Job Page**.
4. Confirm title, company, and requirements populate ONLY after clicking Extract.
5. Click **Analyze Match** to run deterministic ATS fit or **Save to Tracker** to create a `saved` draft inside `/job-tracker`.
6. Verify revoking the token inside Profile immediately returns HTTP `401` on subsequent extension API calls.
