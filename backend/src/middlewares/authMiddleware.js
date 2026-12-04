import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { ExtensionToken } from "../models/ExtensionToken.js";
import { User } from "../models/User.js";
import { hashToken } from "../utils/urlValidator.js";

const isExtensionScopedRequestAllowed = (req, scopes = []) => {
  const url = String(req.originalUrl || req.url || "").split("?")[0];
  const method = String(req.method || "GET").toUpperCase();
  const has = (scope) => !scopes?.length || scopes.includes(scope);

  if (method === "GET") {
    if (url === "/api/profile" || url === "/api/resumes" || /^\/api\/resumes\/[0-9a-f]{24}$/i.test(url) || url === "/api/jobs") {
      return has("extension:read");
    }
    return false;
  }

  if (method === "POST") {
    if (url === "/api/jobs") return has("extension:job-write");
    if (url === "/api/analysis/job-match" || url === "/api/job/parse") return has("extension:match");
  }

  return false;
};

export const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.split(" ")[1] : null;

  if (!token) {
    res.status(401);
    return next(new Error("Not authorized, token missing"));
  }

  if (token.startsWith("ciext_")) {
    try {
      const record = await ExtensionToken.findOne({
        tokenHash: hashToken(token),
        revokedAt: null,
        expiresAt: { $gt: new Date() }
      });
      if (!record) {
        res.status(401);
        return next(new Error("Extension token is invalid, expired, or revoked"));
      }
      if (!isExtensionScopedRequestAllowed(req, record.scopes)) {
        res.status(403);
        const err = new Error("Extension token scope does not permit this operation.");
        err.code = "EXTENSION_SCOPE_DENIED";
        return next(err);
      }
      record.lastUsedAt = new Date();
      await record.save();
      req.user = { id: String(record.userId), viaExtensionToken: true, extensionScopes: record.scopes || [] };
      return next();
    } catch {
      res.status(401);
      return next(new Error("Not authorized, token invalid"));
    }
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    req.user = { id: decoded.userId };
    return next();
  } catch {
    res.status(401);
    return next(new Error("Not authorized, token invalid"));
  }
};

export const requireAdmin = async (req, res, next) => {
  if (!req.user?.id) {
    res.status(401);
    return next(new Error("Authentication required"));
  }
  try {
    const user = await User.findById(req.user.id).select("role");
    if (!user || user.role !== "admin") {
      res.status(403);
      const err = new Error("Administrator privileges are required for this operation.");
      err.code = "ADMIN_ACCESS_REQUIRED";
      return next(err);
    }
    req.user.role = user.role;
    return next();
  } catch (err) {
    return next(err);
  }
};
