import axios from "axios";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { env } from "../config/env.js";
import { hashToken } from "../utils/urlValidator.js";

const createAuthError = (message, statusCode = 400, code = undefined) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  if (code) error.code = code;
  return error;
};

export const registerUser = async ({ name, email, password }) => {
  const normalizedEmail = String(email || "").toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw createAuthError("An account with this email address already exists. Please log in.", 400, "EMAIL_EXISTS");
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const token = crypto.randomBytes(32).toString("hex");
  const user = await User.create({
    name: String(name || "").trim(),
    email: normalizedEmail,
    password: hashedPassword,
    isVerified: false,
    verificationToken: hashToken(token),
    verificationTokenExpires: new Date(Date.now() + 24 * 60 * 60 * 1000)
  });

  return { user, token };
};

export const verifyEmailByToken = async ({ token }) => {
  const raw = String(token || "").trim();
  if (!raw) {
    throw createAuthError("Verification token is required", 400, "MISSING_TOKEN");
  }

  const hashed = hashToken(raw);
  const now = new Date();
  const user = await User.findOne({
    verificationToken: hashed,
    $or: [{ verificationTokenExpires: null }, { verificationTokenExpires: { $gt: now } }]
  });

  if (!user) {
    throw createAuthError("Verification token is invalid or has expired", 400, "INVALID_TOKEN");
  }

  user.isVerified = true;
  user.verificationToken = "";
  user.verificationTokenExpires = null;
  await user.save();

  return user;
};

export const createResendVerificationToken = async ({ email }) => {
  const normalizedEmail = String(email || "").toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });

  // Return null quietly for unknown or already-verified addresses to avoid
  // disclosing account existence or verification status on an unauthenticated route.
  if (!user || user.isVerified) {
    return { user: null, token: null };
  }

  const token = crypto.randomBytes(32).toString("hex");
  user.verificationToken = hashToken(token);
  user.verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await user.save();

  return { user, token };
};

export const loginUser = async ({ email, password }) => {
  const normalizedEmail = String(email || "").toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    throw createAuthError("Invalid email address or password", 401, "INVALID_CREDENTIALS");
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw createAuthError("Invalid email address or password", 401, "INVALID_CREDENTIALS");
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Email verification is opt-in (`REQUIRE_EMAIL_VERIFICATION=true`) because the
  // shared onboarding@resend.dev sender cannot deliver to arbitrary users until a
  // domain is verified in Resend. Enable it once RESEND_FROM_EMAIL is a verified
  // domain; otherwise every self-serve signup would be locked out.
  // ─────────────────────────────────────────────────────────────────────────
  if (env.requireEmailVerification && !user.isVerified) {
    throw createAuthError("Please verify your email address before logging in.", 403, "EMAIL_UNVERIFIED");
  }

  return buildAuthResponse(user);
};

export const createPasswordResetToken = async ({ email }) => {
  const normalizedEmail = String(email || "").toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });

  // Return empty result for unknown emails so callers return an identical
  // generic 200 response and never enable account enumeration.
  if (!user) {
    return { rawToken: null, user: null };
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const hashedToken = hashToken(rawToken);

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  return { rawToken, user };
};

export const validateResetToken = async ({ token }) => {
  const raw = String(token || "").trim();
  if (!raw) {
    throw createAuthError("Reset token is invalid or has expired", 400, "INVALID_TOKEN");
  }

  const hashedToken = hashToken(raw);
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() }
  });

  if (!user) {
    throw createAuthError("Reset token is invalid or has expired", 400, "INVALID_TOKEN");
  }

  return user;
};

export const resetPassword = async ({ token, newPassword }) => {
  if (String(newPassword || "").length < 8) {
    throw createAuthError("Password must be at least 8 characters long", 400, "WEAK_PASSWORD");
  }

  const user = await validateResetToken({ token });
  user.password = await bcrypt.hash(newPassword, 10);
  user.resetPasswordToken = "";
  user.resetPasswordExpires = null;
  await user.save();

  return buildAuthResponse(user);
};

export const buildAuthResponse = (user) => {
  const token = jwt.sign({ userId: user._id }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn
  });

  return {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role || "user",
      isVerified: user.isVerified
    },
    token
  };
};

let cachedGoogleCerts = { keys: [], expiresAt: 0 };

const getGoogleJwks = async (forceRefresh = false) => {
  if (!forceRefresh && cachedGoogleCerts.keys.length && Date.now() < cachedGoogleCerts.expiresAt) {
    return cachedGoogleCerts.keys;
  }

  const response = await axios.get("https://www.googleapis.com/oauth2/v3/certs", { timeout: 10000 });
  const keys = Array.isArray(response.data?.keys) ? response.data.keys : [];
  const maxAgeMatch = String(response.headers?.["cache-control"] || "").match(/max-age=(\d+)/i);
  const ttlMs = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) * 1000 : 3600 * 1000;
  cachedGoogleCerts = { keys, expiresAt: Date.now() + ttlMs };
  return keys;
};

export const createOAuthState = ({ provider, redirectUri }) =>
  jwt.sign(
    {
      purpose: "oauth_state",
      provider,
      redirectUri,
      nonce: crypto.randomBytes(16).toString("hex")
    },
    env.jwtSecret,
    { expiresIn: "10m" }
  );

export const verifyOAuthState = ({ state, provider }) => {
  if (!state) {
    throw createAuthError("Missing OAuth state parameter.", 400, "OAUTH_INVALID_STATE");
  }
  try {
    const decoded = jwt.verify(String(state), env.jwtSecret);
    if (decoded?.purpose !== "oauth_state" || decoded?.provider !== provider || !decoded?.redirectUri) {
      throw new Error("Invalid state claims");
    }
    return decoded;
  } catch {
    throw createAuthError("OAuth sign-in session expired or is invalid. Please try again.", 400, "OAUTH_INVALID_STATE");
  }
};

export const verifyGoogleIdToken = async (idToken, { jwks = null } = {}) => {
  const token = String(idToken || "").trim();
  if (!token) {
    throw createAuthError("Missing Google ID token.", 401, "OAUTH_INVALID_TOKEN");
  }

  const decodedComplete = jwt.decode(token, { complete: true });
  const kid = decodedComplete?.header?.kid;
  const alg = decodedComplete?.header?.alg;
  if (!kid || alg !== "RS256") {
    throw createAuthError("Unsupported or malformed Google ID token.", 401, "OAUTH_INVALID_TOKEN");
  }

  let keys = Array.isArray(jwks) ? jwks : await getGoogleJwks(false);
  let jwk = keys.find((k) => k.kid === kid);
  if (!jwk && !Array.isArray(jwks)) {
    keys = await getGoogleJwks(true);
    jwk = keys.find((k) => k.kid === kid);
  }
  if (!jwk) {
    throw createAuthError("Google signing key was not found.", 401, "OAUTH_INVALID_TOKEN");
  }

  const pem = crypto.createPublicKey({ key: jwk, format: "jwk" }).export({ type: "spki", format: "pem" });
  let payload;
  try {
    payload = jwt.verify(token, pem, {
      algorithms: ["RS256"],
      issuer: ["https://accounts.google.com", "accounts.google.com"]
    });
  } catch (err) {
    if (err?.name === "TokenExpiredError") {
      throw createAuthError("Google ID token has expired.", 401, "OAUTH_TOKEN_EXPIRED");
    }
    throw createAuthError("Invalid Google ID token signature.", 401, "OAUTH_INVALID_TOKEN");
  }

  if (!env.googleClientId || payload.aud !== env.googleClientId) {
    throw createAuthError("Google ID token audience mismatch.", 401, "OAUTH_AUDIENCE_MISMATCH");
  }
  if (!payload.email || payload.email_verified !== true || !payload.sub) {
    throw createAuthError("Google account must have a verified email address.", 401, "OAUTH_EMAIL_UNVERIFIED");
  }

  return payload;
};

export const findOrLinkOAuthUser = async ({ provider, subjectId, email, name, picture = "" }) => {
  const normalizedEmail = String(email || "").toLowerCase().trim();
  if (!normalizedEmail) {
    throw createAuthError("OAuth profile did not include an email address.", 400, "OAUTH_EMAIL_MISSING");
  }

  let user = await User.findOne({ email: normalizedEmail });
  if (user) {
    if (provider === "google") {
      if (user.googleId && user.googleId !== subjectId) {
        throw createAuthError("This email is already linked to a different Google account.", 409, "OAUTH_ACCOUNT_CONFLICT");
      }
      user.googleId = subjectId;
    }
    if (!user.isVerified) user.isVerified = true;
    if (picture && !user.profile?.photoUrl) {
      user.profile = { ...(user.profile?.toObject?.() || user.profile || {}), photoUrl: String(picture).trim() };
    }
    await user.save();
    return { ...buildAuthResponse(user), isNewUser: false };
  }

  const randomPassword = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10);
  const displayName = String(name || normalizedEmail.split("@")[0] || "CareerIntelix User").trim().slice(0, 80);
  user = await User.create({
    name: displayName,
    email: normalizedEmail,
    password: randomPassword,
    authProvider: provider,
    googleId: provider === "google" ? subjectId : "",
    isVerified: true,
    profile: picture ? { photoUrl: String(picture).trim() } : {}
  });

  return { ...buildAuthResponse(user), isNewUser: true };
};

