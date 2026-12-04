import { runManualDomExtraction } from "./content-extractor.js";
import { isApprovedApiOrigin } from "./extractor-core.js";

const storageGet = (keys) =>
  new Promise((resolve) => {
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      chrome.storage.local.get(keys, resolve);
    } else {
      resolve({});
    }
  });

const storageSet = (obj) =>
  new Promise((resolve) => {
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      chrome.storage.local.set(obj, resolve);
    } else {
      resolve();
    }
  });

const apiBaseInput = document.getElementById("apiBase");
const webBaseInput = document.getElementById("webBase");
const extTokenInput = document.getElementById("extToken");
const connectCodeInput = document.getElementById("connectCodeInput");
const connectCard = document.getElementById("connectCard");
const connectionBadge = document.getElementById("connectionBadge");
const disconnectBtn = document.getElementById("disconnectBtn");
const resumeSelect = document.getElementById("resumeSelect");
const jobTitleInput = document.getElementById("jobTitle");
const companyInput = document.getElementById("companyName");
const jobDescInput = document.getElementById("jobDescription");
const matchResultCard = document.getElementById("matchResultCard");
const matchScoreValue = document.getElementById("matchScoreValue");
const missingSkillsBox = document.getElementById("missingSkillsBox");
const recommendationsBox = document.getElementById("recommendationsBox");
const statusBox = document.getElementById("statusBox");

let capturedUrl = "";

const setStatus = (msg, isError = false) => {
  statusBox.textContent = msg;
  statusBox.className = isError ? "status error" : "status";
};

const getValidatedApiBase = () => {
  const raw = apiBaseInput.value.trim().replace(/\/+$/, "");
  if (!isApprovedApiOrigin(raw)) {
    throw new Error("API origin must use HTTPS (or localhost/127.0.0.1 in development).");
  }
  return raw;
};

const authHeaders = () => {
  const token = extTokenInput.value.trim();
  if (!token) throw new Error("Connect your CareerIntelix AI account first.");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };
};

const updateConnectionUi = (connected, label = "Connected") => {
  if (connected) {
    connectCard.style.display = "none";
    disconnectBtn.style.display = "inline-block";
    connectionBadge.textContent = label;
    connectionBadge.className = "badge connected";
  } else {
    connectCard.style.display = "flex";
    disconnectBtn.style.display = "none";
    connectionBadge.textContent = "Disconnected";
    connectionBadge.className = "badge";
  }
};

const openTargetUrl = async (targetUrl) => {
  if (typeof chrome !== "undefined" && chrome.tabs?.create) {
    await chrome.tabs.create({ url: targetUrl });
  } else {
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  }
};

const loadResumesList = async () => {
  try {
    const base = getValidatedApiBase();
    const [resumesResp, profResp] = await Promise.all([
      fetch(`${base}/resumes`, { headers: authHeaders() }),
      fetch(`${base}/profile`, { headers: authHeaders() }).catch(() => null)
    ]);
    const data = await resumesResp.json();
    if (!resumesResp.ok) throw new Error(data.message || "Could not authenticate extension session.");

    let accountLabel = "Connected";
    if (profResp?.ok) {
      const profJson = await profResp.json().catch(() => ({}));
      const firstName = String(profJson?.profile?.name || "").trim().split(/\s+/)[0];
      if (firstName) accountLabel = `Connected · ${firstName}`;
    }
    updateConnectionUi(true, accountLabel);

    const list = data.resumes || [];
    resumeSelect.innerHTML = "";
    if (!list.length) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "No saved resumes found";
      resumeSelect.appendChild(opt);
      setStatus("Connected, but no saved resumes exist in this workspace yet.");
      return;
    }
    for (const r of list) {
      const opt = document.createElement("option");
      opt.value = r._id;
      opt.textContent = r.title || "Untitled Resume";
      resumeSelect.appendChild(opt);
    }
    setStatus(`Connected: loaded ${list.length} resume(s) ready for instant job matching.`);
  } catch (err) {
    updateConnectionUi(false);
    setStatus(err.message || "Failed to connect extension.", true);
  }
};

storageGet(["apiBase", "webBase", "extToken"]).then((cfg) => {
  if (cfg.apiBase) apiBaseInput.value = cfg.apiBase;
  if (cfg.webBase) webBaseInput.value = cfg.webBase;
  if (cfg.extToken) {
    extTokenInput.value = cfg.extToken;
    loadResumesList();
  } else {
    updateConnectionUi(false);
  }
});

document.getElementById("connectAccountBtn")?.addEventListener("click", async () => {
  const webBase = (webBaseInput.value.trim() || "http://localhost:5180").replace(/\/+$/, "");
  await openTargetUrl(`${webBase}/profile?connectExtension=1`);
  setStatus("Opened CareerIntelix Profile in browser. Authorize & paste your Connection Key above.");
});

document.getElementById("connectConfirmBtn")?.addEventListener("click", async () => {
  try {
    const pasted = connectCodeInput.value.trim();
    if (!pasted.startsWith("ciext_")) {
      throw new Error("Enter a valid CareerIntelix extension key (starts with ciext_).");
    }
    extTokenInput.value = pasted;
    await storageSet({
      apiBase: getValidatedApiBase(),
      webBase: (webBaseInput.value.trim() || "http://localhost:5180").replace(/\/+$/, ""),
      extToken: pasted
    });
    connectCodeInput.value = "";
    await loadResumesList();
  } catch (err) {
    setStatus(err.message || "Unable to connect key.", true);
  }
});

disconnectBtn?.addEventListener("click", async () => {
  extTokenInput.value = "";
  await storageSet({ extToken: "" });
  resumeSelect.innerHTML = '<option value="">Connect account to load resumes...</option>';
  matchResultCard.style.display = "none";
  updateConnectionUi(false);
  setStatus("Extension signed out locally. Reconnect anytime from CareerIntelix Profile.");
});

document.getElementById("saveConfig")?.addEventListener("click", async () => {
  try {
    const validatedApi = getValidatedApiBase();
    await storageSet({
      apiBase: validatedApi,
      webBase: webBaseInput.value.trim().replace(/\/+$/, ""),
      extToken: extTokenInput.value.trim()
    });
    setStatus("Saved Developer/Self-Hosted configuration locally.");
  } catch (err) {
    setStatus(err.message || "Invalid configuration.", true);
  }
});

document.getElementById("loadResumesBtn")?.addEventListener("click", loadResumesList);

document.getElementById("openSidePanel")?.addEventListener("click", async () => {
  if (typeof chrome !== "undefined" && chrome.tabs && chrome.sidePanel?.open) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.windowId) {
      await chrome.sidePanel.open({ windowId: tab.windowId });
    }
  }
});

document.getElementById("extractBtn")?.addEventListener("click", async () => {
  try {
    if (typeof chrome === "undefined" || !chrome.tabs) {
      const fallback = runManualDomExtraction();
      jobTitleInput.value = fallback.title || "";
      companyInput.value = fallback.company || "";
      jobDescInput.value = fallback.rawText || "";
      capturedUrl = fallback.jobUrl || "";
      setStatus("Captured active page job text. Ready to Analyze Match or Save Job.");
      return;
    }

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error("No active browser tab selected.");

    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const pick = (sel) => String(document.querySelector(sel)?.textContent || "").replace(/\s+/g, " ").trim();
        const main = document.querySelector("main, article, [role='main']") || document.body;
        return {
          title: pick("h1") || document.title || "",
          company: document.querySelector('meta[property="og:site_name"]')?.getAttribute("content") || "",
          rawText: String(main?.innerText || "").trim().slice(0, 15000),
          jobUrl: window.location.href
        };
      }
    });

    jobTitleInput.value = result?.title || "";
    companyInput.value = result?.company || "";
    jobDescInput.value = result?.rawText || "";
    capturedUrl = result?.jobUrl || "";
    setStatus("Captured active tab job text. Click Analyze Match or Save Job.");
  } catch (err) {
    setStatus(err.message || "Unable to inspect active tab.", true);
  }
});

document.getElementById("analyzeBtn")?.addEventListener("click", async () => {
  try {
    const resumeId = resumeSelect.value;
    if (!resumeId) throw new Error("Connect your account and select a target resume first.");
    if (!jobDescInput.value.trim()) throw new Error("Extract or paste job requirements first.");

    const base = getValidatedApiBase();
    const response = await fetch(`${base}/analysis/job-match`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        resumeId,
        jobDescription: jobDescInput.value.trim(),
        useAI: false
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Analysis request failed.");

    const res = data.result || {};
    const score = res.match_percentage ?? res.match_score ?? res.overallScore ?? res.score ?? 0;
    const missing = Array.isArray(res.missing_skills) ? res.missing_skills : [];

    matchResultCard.style.display = "flex";
    matchScoreValue.textContent = `${score}% Fit`;
    missingSkillsBox.innerHTML = "";

    if (missing.length) {
      missing.slice(0, 8).forEach((skill) => {
        const chip = document.createElement("span");
        chip.className = "chip";
        chip.textContent = `Gap: ${skill}`;
        missingSkillsBox.appendChild(chip);
      });
    } else {
      const okChip = document.createElement("span");
      okChip.className = "badge connected";
      okChip.textContent = "All core detected skills covered";
      missingSkillsBox.appendChild(okChip);
    }

    recommendationsBox.textContent =
      res.recommendation ||
      (missing.length
        ? `Prioritize highlighting or building projects with: ${missing.slice(0, 4).join(", ")}.`
        : "Strong keyword alignment. Review your Resume Studio bullets before applying.");

    setStatus(`Deterministic Job Match Score: ${score}% (${missing.length} missing skills detected).`);
  } catch (err) {
    setStatus(err.message || "Match analysis failed.", true);
  }
});

document.getElementById("saveJobBtn")?.addEventListener("click", async () => {
  try {
    const base = getValidatedApiBase();
    const response = await fetch(`${base}/jobs`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        company: companyInput.value.trim() || "Captured Company",
        role: jobTitleInput.value.trim() || "Captured Role",
        status: "saved",
        jobUrl: capturedUrl,
        description: jobDescInput.value.trim().slice(0, 5000)
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Could not save job application.");
    setStatus("Saved to CareerIntelix Job Pipeline (status: saved).");
  } catch (err) {
    setStatus(err.message || "Save failed.", true);
  }
});

document.getElementById("tailorResumeBtn")?.addEventListener("click", async () => {
  const webBase = (webBaseInput.value.trim() || "http://localhost:5180").replace(/\/+$/, "");
  const params = new URLSearchParams();
  if (resumeSelect.value) params.set("resumeId", resumeSelect.value);
  await openTargetUrl(`${webBase}/builder${params.toString() ? `?${params.toString()}` : ""}`);
});

document.getElementById("interviewHandoffBtn")?.addEventListener("click", async () => {
  const webBase = (webBaseInput.value.trim() || "http://localhost:5180").replace(/\/+$/, "");
  const params = new URLSearchParams();
  if (companyInput.value.trim()) params.set("company", companyInput.value.trim());
  if (jobTitleInput.value.trim()) params.set("role", jobTitleInput.value.trim());
  params.set("mode", "job");
  await openTargetUrl(`${webBase}/interview?${params.toString()}`);
});
