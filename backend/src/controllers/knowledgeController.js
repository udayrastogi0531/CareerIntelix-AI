import { asyncHandler } from "../utils/asyncHandler.js";
import { DOCX_MIME, PDF_MIME, TEXT_MIME, extractDocumentText } from "../services/documentParser.js";
import {
  deleteUserDocument,
  ingestUserDocument,
  listUserDocuments,
  reindexUserKnowledge,
  syncCuratedKnowledge
} from "../services/knowledgeService.js";

export const listDocumentsController = asyncHandler(async (req, res) => {
  const documents = await listUserDocuments(req.user.id);
  res.json({ success: true, documents });
});

export const ingestDocumentController = asyncHandler(async (req, res) => {
  const { title, text, url } = req.body || {};
  if (!title || !text) {
    res.status(400);
    throw new Error("title and text are required");
  }

  const document = await ingestUserDocument(req.user.id, { title, text, url });
  res.status(201).json({ success: true, document });
});

export const uploadKnowledgeDocumentController = asyncHandler(async (req, res) => {
  if (!req.file?.buffer) {
    res.status(400);
    throw new Error("A PDF, DOCX, or TXT file is required.");
  }

  const mimeType = String(req.file.mimetype || "").toLowerCase();
  let text;
  if (mimeType === TEXT_MIME) {
    text = req.file.buffer.toString("utf8");
  } else if (mimeType === PDF_MIME || mimeType === DOCX_MIME) {
    const parsed = await extractDocumentText({
      buffer: req.file.buffer,
      mimeType,
      filename: req.file.originalname,
      maxBytes: 5 * 1024 * 1024
    });
    text = parsed.text;
  } else {
    res.status(400);
    throw new Error("Only PDF, DOCX, or TXT files are supported.");
  }

  const fallbackTitle = String(req.file.originalname || "Uploaded Reference").replace(/\.[^.]+$/, "");
  const title = String(req.body?.title || fallbackTitle || "Uploaded Reference").trim().slice(0, 200);
  const document = await ingestUserDocument(req.user.id, {
    title,
    text,
    url: req.body?.url || ""
  });

  res.status(201).json({ success: true, document });
});

export const deleteDocumentController = asyncHandler(async (req, res) => {
  await deleteUserDocument(req.user.id, req.params.documentId);
  res.json({ success: true, message: "Document deleted" });
});

export const syncCuratedController = asyncHandler(async (req, res) => {
  const result = await syncCuratedKnowledge();
  res.json({ success: true, result });
});

export const reindexKnowledgeController = asyncHandler(async (req, res) => {
  const result = await reindexUserKnowledge(req.user.id);
  res.json({ success: true, result });
});
