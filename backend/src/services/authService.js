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

