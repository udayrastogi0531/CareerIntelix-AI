/**
 * OCR for scanned PDFs: the fallback itself, and the process boundary it uses.
 *
 * OCR is the only place where the server turns attacker-supplied bytes into a
 * child process, so these tests cover both what the feature returns and what a
 * hostile scan or a misconfigured host can make it do.
 */
import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import fs from "node:fs/promises";
import path from "node:path";

process.env.NODE_ENV = "test";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/ocr_test";
process.env.JWT_SECRET = "ocr-test-secret-0123456789";
process.env.GEMINI_API_KEY = "invalid-test-key";

const { extractDocumentText, documentLimits } = await import("../src/services/documentParser.js");
const { probeOcrTooling, resetOcrProbe, ocrPdf, runProcess } = await import("../src/services/ocrService.js");
const { env } = await import("../src/config/env.js");
const { buildPdf, buildScannedPdf, buildDocx } = await import("./helpers/documents.js");

const PDF = "application/pdf";
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const code = (expected) => (error) => {
  assert.equal(error.code, expected, `expected ${expected}, got ${error.code}: ${error.message}`);
  return true;
};

const clearConfig = () => {
  env.ocrEnabled = true;
  env.ocrTesseractBin = "";
  env.ocrLang = "eng";
  resetOcrProbe();
};

afterEach(clearConfig);

const engineAvailable = async () => {
  const probe = await probeOcrTooling();
  return probe.available;
};

test("a text-layer PDF never pays for OCR", async () => {
  const result = await extractDocumentText(
    { buffer: buildPdf({ text: "Grace Hopper, COBOL, 1959" }), mimeType: PDF },
    {
      timeoutMs: 30000,
      ocrRunner: () => {
        throw new Error("OCR must not run when the text layer has content");
      }
    }
  );

  assert.equal(result.ocr, false);
  assert.match(result.text, /Grace Hopper/);
});

test("a DOCX is never OCR'd, even when it carries almost no text", async () => {
  // An image-only Word file has no readable text; OCR only speaks PDF.
  await assert.rejects(
    extractDocumentText(
      { buffer: buildDocx({ text: " " }), mimeType: DOCX },
      {
        timeoutMs: 30000,
        ocrRunner: () => {
          throw new Error("OCR must never run for DOCX");
        }
      }
    ),
    code("DOCUMENT_NO_TEXT")
  );
});

test("a scanned PDF is read by OCR and the result is marked as OCR text", async (t) => {
  if (!(await engineAvailable())) return t.skip("tesseract is not installed on this host");

  const buffer = await buildScannedPdf({ lines: ["ADA LOVELACE", "Backend Engineer 2019"] });
  const result = await extractDocumentText({ buffer, mimeType: PDF }, { timeoutMs: 30000 });

  assert.equal(result.ocr, true);
  assert.equal(result.ocrPages, 1);
  assert.match(result.text, /LOVELACE/i, `OCR text was: ${JSON.stringify(result.text)}`);
  assert.ok(result.text.length < documentLimits.maxTextChars);
});

test("OCR noise that is not text is rejected instead of stored", async () => {
  await assert.rejects(
    extractDocumentText(
      { buffer: buildPdf({ noText: true }), mimeType: PDF },
      {
        ocrRunner: async () => ({ text: "  ...  \n-- --\n| | |\n", pages: 1, ocrPages: 1 })
      }
    ),
    code("DOCUMENT_NO_TEXT")
  );
});

test("OCR failures never echo document content", async () => {
  const marker = "SECRETMARKER-QRSTU";
  const { OcrError } = await import("../src/services/ocrService.js");

  await assert.rejects(
    extractDocumentText(
      { buffer: buildPdf({ noText: true }), mimeType: PDF },
      {
        ocrRunner: async () => {
          throw new OcrError(`engine tripped on ${marker}`, "OCR_FAILED", 422);
        }
      }
    ),
    (error) => {
      assert.equal(error.code, "OCR_FAILED");
      assert.ok(!String(error.message).includes(marker), "OCR error leaked document content");
      return true;
    }
  );
});

test("an unrecognised OCR failure is reported as a safe OCR error", async () => {
  await assert.rejects(
    extractDocumentText(
      { buffer: buildPdf({ noText: true }), mimeType: PDF },
      {
        ocrRunner: async () => {
          throw new Error("ENOENT /home/user/.secrets spill");
        }
      }
    ),
    (error) => {
      assert.equal(error.code, "OCR_FAILED");
      assert.ok(!/secrets/i.test(error.message), "internal path leaked into the client message");
      return true;
    }
  );
});

test("a host without Tesseract reports OCR as unavailable, not as a broken upload", async () => {
  env.ocrTesseractBin = path.join(os.tmpdir(), "definitely-no-tesseract-here");
  resetOcrProbe();

  await assert.rejects(
    extractDocumentText({ buffer: buildPdf({ noText: true }), mimeType: PDF }, { timeoutMs: 30000 }),
    (error) => {
      assert.equal(error.code, "OCR_UNAVAILABLE");
      assert.equal(error.statusCode, 503);
      assert.match(error.message, /Tesseract/i);
      return true;
    }
  );
});

test("OCR can be switched off without touching the parser", async () => {
  env.ocrEnabled = false;

  await assert.rejects(
    extractDocumentText({ buffer: buildPdf({ noText: true }), mimeType: PDF }, { timeoutMs: 30000 }),
    code("OCR_DISABLED")
  );
});

test("OCR language and binary settings cannot smuggle extra arguments", async () => {
  env.ocrLang = "eng --user-words=/etc/passwd";
  await assert.rejects(ocrPdf(buildPdf({ noText: true })), code("OCR_CONFIG_INVALID"));

  env.ocrLang = "eng";
  env.ocrTesseractBin = "tesseract; rm -rf /";
  resetOcrProbe();
  await assert.rejects(ocrPdf(buildPdf({ noText: true })), code("OCR_CONFIG_INVALID"));
});

test("OCR honours the page ceiling", async (t) => {
  if (!(await engineAvailable())) return t.skip("tesseract is not installed on this host");

  const buffer = await buildScannedPdf({ pages: 4 });
  const result = await ocrPdf(buffer, { maxPages: 1, timeoutMs: 60000 });

  assert.equal(result.pages, 4, "the document's real page count is still reported");
  assert.equal(result.ocrPages, 1, "only the capped number of pages is rendered");
});

test("a page that declares an enormous canvas is clamped, not allocated", async (t) => {
  if (!(await engineAvailable())) return t.skip("tesseract is not installed on this host");

  // 20000x20000 pt would be a 400-megapixel canvas (1.6 GB of RGBA).
  const buffer = buildPdf({ noText: true, mediaBox: [0, 0, 20000, 20000] });
  const started = Date.now();
  await assert.rejects(
    extractDocumentText({ buffer, mimeType: PDF }, { timeoutMs: 60000, ocrTimeoutMs: 45000 }),
    code("DOCUMENT_NO_TEXT")
  );
  assert.ok(Date.now() - started < 45000, "the clamped render must still finish");
});

test("OCR leaves no files behind in the temp directory", async () => {
  const before = new Set(await fs.readdir(os.tmpdir()));
  if (await engineAvailable()) {
    const buffer = await buildScannedPdf({ lines: ["GRACE HOPPER", "COBOL COMPILER PIONEER", "US NAVY 1943"] });
    await extractDocumentText({ buffer, mimeType: PDF }, { timeoutMs: 30000 });
  }

  const created = (await fs.readdir(os.tmpdir())).filter((entry) => !before.has(entry));
  assert.deepEqual(
    created.filter((entry) => /ocr|tess|page-\d+|scan/i.test(entry)),
    [],
    `OCR must not stage images on disk: ${created.join(",")}`
  );
});

// ---------------------------------------------------------------------------
// The child-process boundary itself
// ---------------------------------------------------------------------------

test("a runaway OCR process is killed at its deadline", async () => {
  const started = Date.now();
  await assert.rejects(
    runProcess(process.execPath, ["-e", "setTimeout(() => {}, 60000)"], { timeoutMs: 400 }),
    code("OCR_TIMEOUT")
  );
  assert.ok(Date.now() - started < 5000, "the deadline must be enforced promptly, not awaited");
});

test("a failing OCR process is reported without its stderr", async () => {
  await assert.rejects(
    runProcess(process.execPath, ["-e", "process.stderr.write('LEAKMARKER'); process.exit(3)"], { timeoutMs: 5000 }),
    (error) => {
      assert.equal(error.code, "OCR_FAILED");
      assert.ok(!String(error.message).includes("LEAKMARKER"));
      return true;
    }
  );
});

test("OCR output is capped so one page cannot exhaust memory", async () => {
  await assert.rejects(
    runProcess(process.execPath, ["-e", "process.stdout.write('x'.repeat(4 * 1024 * 1024))"], {
      timeoutMs: 10000,
      maxStdoutBytes: 64 * 1024
    }),
    code("OCR_OUTPUT_TOO_LARGE")
  );
});

test("a missing OCR binary is an availability problem, not a parse error", async () => {
  await assert.rejects(
    runProcess(path.join(os.tmpdir(), "no-such-ocr-binary"), ["--version"], { timeoutMs: 5000 }),
    (error) => {
      assert.equal(error.code, "OCR_UNAVAILABLE");
      assert.equal(error.statusCode, 503);
      return true;
    }
  );
});

test("the OCR child only inherits an allow-listed environment", async () => {
  const previous = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "key-that-must-not-reach-the-child";
  try {
    const { stdout } = await runProcess(
      process.execPath,
      ["-e", "process.stdout.write(JSON.stringify({ key: process.env.GEMINI_API_KEY ?? null }))"],
      { timeoutMs: 10000 }
    );
    assert.deepEqual(JSON.parse(stdout), { key: null });
  } finally {
    process.env.GEMINI_API_KEY = previous;
  }
});
