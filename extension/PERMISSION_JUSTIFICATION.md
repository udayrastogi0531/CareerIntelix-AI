# Chrome Web Store Permission Justification — CareerIntelix AI Copilot

- `activeTab`: Grants temporary read access to the currently active browser tab ONLY when the user explicitly clicks the toolbar popup or Side Panel extraction button. Avoids broad site-wide `<all_urls>` access.
- `scripting`: Executes the one-shot job-description reader (`content-extractor` function) strictly on click inside the user-selected tab.
- `storage`: Stores the user's configured CareerIntelix API base URL and revocable `ciext_...` extension token locally in `chrome.storage.local`.
- `sidePanel`: Enables docking CareerIntelix AI controls alongside the active job posting inside Chrome's native Side Panel.
- `host_permissions`: Restricted strictly to configured CareerIntelix backend API origins (no third-party job site wildcard permissions).
