import { spawn } from "node:child_process";
import { Worker } from "node:worker_threads";
import { env } from "../config/env.js";

/**
 * OCR for image-only (scanned) PDFs.
 *
 * A scanned resume has no text layer, so the PDF parser legitimately finds
 * nothing. Recovering the text means rendering pages to images and running them
 * through Tesseract. Both halves are treated as hostile work:
 *
 *   - rasterising happens in a worker thread with a capped heap and a deadline,
 *     because a PDF page is a program, not a picture;
 *   - OCR runs as a child process with fixed argv, no shell, a restricted
 *     environment, a wall-clock kill and capped output, because Tesseract is
 *     parsing attacker-supplied pixels;
 *   - pages, pixels, characters and total time are bounded, and the images
 *     travel over stdin/stdout so nothing is written to disk to leak or clean
 *     up.
 *
 * The result is still untrusted text: callers normalise and validate it before
 * storing it (`documentParser`). Nothing here follows links, executes document
 * actions or trusts the document's declared page size.
 */

/** OCR text below this many letters/digits is noise, not a resume. */
export const OCR_MIN_MEANINGFUL_CHARS = 12;

export class OcrError extends Error {
  constructor(message, code = "OCR_FAILED", statusCode = 422) {
    super(message);
    this.name = "OcrError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

const LIMITS = {
  // Scans are short documents. Five pages is enough for a resume and bounds the
  // worst case to five Tesseract runs.
  maxPages: 5,
  // 2x of 72dpi ≈ 144dpi, which is the lower end of what Tesseract expects.
  scale: 2,
  // A page may declare any MediaBox; this caps the canvas at ~6 megapixels
  // (24 MB of RGBA) regardless of what it claims.
  maxPixelsPerPage: 6_000_000,
  maxChars: 120_000,
  timeoutMs: 30_000,
  rasterTimeoutMs: 15_000,
  perPageTimeoutMs: 20_000,
  maxStdoutBytes: 2 * 1024 * 1024,
  maxPngBytes: 8 * 1024 * 1024,
  totalPngBytes: 32 * 1024 * 1024,
  probeTimeoutMs: 5_000,
  // One raster worker at a time; the caller already holds the parse slot.
  workerHeapMb: 192
};

export const ocrLimits = { ...LIMITS };

const LANGUAGE_PATTERN = /^[a-z]{3}(\+[a-z]{3})*$/;
const BINARY_PATTERN = /^[\w./\\: -]+$/;

const outputText = (text) => String(text ?? "").replace(/\r\n?/g, "\n");

const language = () => {
  const value = String(env.ocrLang || "eng").trim().toLowerCase();
  if (!LANGUAGE_PATTERN.test(value)) {
    // The language is a CLI argument. Anything but a whitelisted code is refused
    // so it can never become an option (`--user-words=...`) or a path.
    throw new OcrError("The OCR language configuration is invalid.", "OCR_CONFIG_INVALID", 500);
  }
  return value;
};

const binary = () => {
  const value = String(env.ocrTesseractBin || "tesseract").trim();
  if (!BINARY_PATTERN.test(value)) {
    throw new OcrError("The OCR binary configuration is invalid.", "OCR_CONFIG_INVALID", 500);
  }
  return value;
};

/**
 * The child gets a small allow-list of variables instead of the whole
 * environment, so API keys and connection strings cannot leak into a process
 * that is parsing untrusted pixels.
 */
const childEnvironment = () => {
  const allowed = [
    "PATH",
    "Path",
    "PATHEXT",
    "SystemRoot",
    "SYSTEMROOT",
    "WINDIR",
    "windir",
    "TEMP",
    "TMP",
    "TMPDIR",
    "HOME",
    "LANG",
    "LC_ALL",
    "TESSDATA_PREFIX"
  ];
  const result = {};
  for (const key of allowed) {
    if (process.env[key]) result[key] = process.env[key];
  }
  return result;
};

/**
 * Run one command with fixed argv: never through a shell, never with
 * document-derived arguments, killed on its deadline, with capped stdout.
 */
export const runProcess = (command, args, { input, timeoutMs, maxStdoutBytes = LIMITS.maxStdoutBytes } = {}) =>
  new Promise((resolve, reject) => {
    let child;
    try {
      child = spawn(command, args, {
        shell: false,
        windowsHide: true,
        stdio: ["pipe", "pipe", "pipe"],
        env: childEnvironment()
      });
    } catch {
      reject(new OcrError("The OCR engine could not be started.", "OCR_UNAVAILABLE", 503));
      return;
    }

    let stdoutBytes = 0;
    let stderrBytes = 0;
    const stdoutChunks = [];
    let settled = false;
    let timedOut = false;
    let overflowed = false;

    const finish = (handler, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (child.exitCode === null && !child.killed) {
        try {
          child.kill("SIGKILL");
        } catch {
          /* already gone */
        }
      }
      handler(value);
    };

    const timer = setTimeout(() => {
      timedOut = true;
      finish(reject, new OcrError("Reading that scan took too long.", "OCR_TIMEOUT", 422));
    }, timeoutMs);
    timer.unref?.();

    child.stdout.on("data", (chunk) => {
      if (overflowed) return;
      stdoutBytes += chunk.length;
      if (stdoutBytes > maxStdoutBytes) {
        // Tesseract output is document-driven; a page of noise must not be able
        // to spend unbounded memory building a string.
        overflowed = true;
        finish(reject, new OcrError("The scan produced too much text to keep.", "OCR_OUTPUT_TOO_LARGE", 422));
        return;
      }
      stdoutChunks.push(chunk);
    });

    child.stderr.on("data", (chunk) => {
      // Progress noise ("Estimating resolution as 246") — counted, never logged
      // and never forwarded to the client.
      stderrBytes += chunk.length;
      if (stderrBytes > 64 * 1024) child.stderr.destroy();
    });

    child.on("error", (error) => {
      const missing = error?.code === "ENOENT";
      finish(
        reject,
        missing
          ? new OcrError("The OCR engine is not installed on this server.", "OCR_UNAVAILABLE", 503)
          : new OcrError("The OCR engine could not be started.", "OCR_UNAVAILABLE", 503)
      );
    });

    child.on("close", (code) => {
      if (timedOut || overflowed) return;
      if (code !== 0) {
        finish(reject, new OcrError("The text in that scan could not be read.", "OCR_FAILED", 422));
        return;
      }
      finish(resolve, { stdout: Buffer.concat(stdoutChunks).toString("utf8"), stderrBytes });
    });

    if (input) {
      child.stdin.on("error", () => {
        /* the child may exit before reading stdin; close is authoritative */
      });
      child.stdin.end(input);
    } else {
      child.stdin.end();
    }
  });

let probePromise = null;

/**
 * Probe the engine once per process. Availability is a property of the host, so
 * repeating the check on every upload would only add latency.
 */
export const probeOcrTooling = async () => {
  if (!probePromise) {
    probePromise = (async () => {
      try {
        const command = binary();
        const version = await runProcess(command, ["--version"], { timeoutMs: LIMITS.probeTimeoutMs });
        const firstLine = outputText(version.stdout).split("\n")[0].trim();

        let languages = [];
        try {
          const list = await runProcess(command, ["--list-langs"], { timeoutMs: LIMITS.probeTimeoutMs });
          languages = outputText(list.stdout)
            .split("\n")
            .slice(1)
            .map((line) => line.trim().toLowerCase())
            .filter((line) => LANGUAGE_PATTERN.test(line));
        } catch {
          // `--list-langs` is missing on very old builds; OCR still works.
          languages = [];
        }

        return {
          available: true,
          version: firstLine,
          languages,
          language: env.ocrLang || "eng"
        };
      } catch (error) {
        // A bad configuration is not an absent engine: report it as such so the
        // operator fixes the setting instead of installing Tesseract twice.
        if (error?.code === "OCR_CONFIG_INVALID") throw error;
        return {
          available: false,
          reason: error?.code || "OCR_UNAVAILABLE",
          detail: error?.message || "OCR engine not found"
        };
      }
    })();
  }
  return probePromise;
};

/** Test hook: forget the cached probe result. */
export const resetOcrProbe = () => {
  probePromise = null;
};

const rasterUrl = new URL("./ocrRasterWorker.js", import.meta.url);

const runRasterWorker = (payload, { timeoutMs }) =>
  new Promise((resolve, reject) => {
    const worker = new Worker(rasterUrl, {
      workerData: payload,
      resourceLimits: { maxOldGenerationSizeMb: LIMITS.workerHeapMb, maxYoungGenerationSizeMb: 32 },
      stdout: true,
      stderr: true
    });

    worker.stdout?.resume();
    worker.stderr?.resume();

    let settled = false;
    let timer = null;
    const finish = (handler, value) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      handler(value);
      worker.terminate().catch(() => {});
    };

    timer = setTimeout(() => {
      finish(reject, new OcrError("Rendering that scan took too long.", "OCR_TIMEOUT", 422));
    }, timeoutMs);
    timer.unref?.();

    worker.once("message", (message) => {
      if (message?.ok) finish(resolve, message.result);
      else finish(reject, new OcrError("The scan could not be rendered.", "OCR_FAILED", 422));
    });
    worker.once("error", (error) => {
      const code = String(error?.code || "");
      if (code === "ERR_WORKER_OUT_OF_MEMORY" || error?.name === "RangeError") {
        finish(reject, new OcrError("That scan is too large to process safely.", "OCR_TOO_COMPLEX", 422));
        return;
      }
      finish(reject, new OcrError("The scan could not be rendered.", "OCR_FAILED", 422));
    });
    worker.once("exit", () => {
      finish(reject, new OcrError("The scan could not be rendered.", "OCR_FAILED", 422));
    });
  });

/** OCR a single page image (PNG bytes) and return raw text. */
export const ocrImage = async (png, { timeoutMs = LIMITS.perPageTimeoutMs } = {}) => {
  const args = ["stdin", "stdout", "-l", language(), "--psm", "3"];
  const { stdout } = await runProcess(binary(), args, { input: png, timeoutMs });
  return outputText(stdout);
};

/**
 * OCR a PDF. Pages are rasterised first (worker) and then read one at a time
 * (child process), so the whole operation shares a single deadline.
 */
export const ocrPdf = async (
  buffer,
  { maxPages = LIMITS.maxPages, timeoutMs = LIMITS.timeoutMs, scale = LIMITS.scale, maxChars = LIMITS.maxChars } = {}
) => {
  if (!env.ocrEnabled) {
    throw new OcrError("OCR is disabled on this server.", "OCR_DISABLED", 503);
  }

  // Validate OCR binary and language configuration before probing host tooling.
  binary();
  language();

  const probe = await probeOcrTooling();
  if (!probe.available) {
    throw new OcrError(
      "That PDF looks scanned and this server has no OCR engine. Install Tesseract or upload a text PDF.",
      "OCR_UNAVAILABLE",
      503
    );
  }

  const deadline = Date.now() + timeoutMs;
  const remaining = () => deadline - Date.now();

  let rasterised;
  try {
    rasterised = await runRasterWorker(
      {
        buffer,
        maxPages: Math.min(maxPages, LIMITS.maxPages),
        scale: Math.min(scale, LIMITS.scale),
        maxPixelsPerPage: LIMITS.maxPixelsPerPage
      },
      { timeoutMs: Math.max(1, Math.min(remaining(), LIMITS.rasterTimeoutMs)) }
    );
  } catch (error) {
    if (error instanceof OcrError) throw error;
    throw new OcrError("The scan could not be rendered.", "OCR_FAILED", 422);
  }

  const pages = Array.isArray(rasterised?.pages) ? rasterised.pages : [];
  const chunks = [];
  let budget = Math.min(maxChars, LIMITS.maxChars);
  let totalBytes = 0;

  for (const page of pages) {
    if (budget <= 0) break;
    if (remaining() <= 0) {
      throw new OcrError("Reading that scan took too long.", "OCR_TIMEOUT", 422);
    }
    if (!page?.png || page.png.byteLength === 0) continue;
    if (page.png.byteLength > LIMITS.maxPngBytes) continue;

    totalBytes += page.png.byteLength;
    if (totalBytes > LIMITS.totalPngBytes) break;

    const text = await ocrImage(page.png, { timeoutMs: Math.max(1, Math.min(remaining(), LIMITS.perPageTimeoutMs)) });
    if (!text.trim()) continue;

    const slice = text.slice(0, budget);
    budget -= slice.length;
    chunks.push(slice);
  }

  return {
    text: chunks.join("\n\n"),
    pages: rasterised?.pageCount ?? null,
    ocrPages: pages.length,
    truncated: budget <= 0
  };
};

/** Number of characters that carry meaning; OCR noise has very few. */
export const countMeaningfulChars = (text) => (String(text || "").match(/[A-Za-z0-9]/g) || []).length;
