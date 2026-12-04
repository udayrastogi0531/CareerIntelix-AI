# CareerIntelix AI Chrome Extension — Local Unpacked Installation Guide

1. Open Google Chrome or Microsoft Edge and navigate to `chrome://extensions`.
2. Toggle **Developer mode** ON in the top-right corner.
3. Click **Load unpacked** and select `d:\Careeier Copilot GEN\extension`.
4. Open the CareerIntelix AI web app, go to **Profile & Privacy Settings -> Browser Extension Tokens**, generate a scoped `ciext_...` token, and paste it into the extension popup (`API Origin` + `Scoped Extension Token` -> **Save Token**).
5. To build a distributable ZIP package locally, run `node package-extension.mjs` inside `extension/`.
