import axios from "axios";
import crypto from "crypto";
import { asyncHandler } from "../utils/asyncHandler.js";
import { env } from "../config/env.js";
import { ExtensionToken } from "../models/ExtensionToken.js";
import {
  createOAuthState,
  createPasswordResetToken,
  createResendVerificationToken,
  findOrLinkOAuthUser,
  loginUser,
  registerUser,
  resetPassword,
  validateResetToken,
  verifyEmailByToken,
  verifyGoogleIdToken,
  verifyOAuthState,
  buildAuthResponse
} from "../services/authService.js";
import { sendEmail } from "../utils/emailSender.js";
import { escapeHtml, hashToken } from "../utils/urlValidator.js";

// Phase 1 & 2: Signup & Email Verification Trigger
export const signup = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error("Name, email, and password are required");
  }

  if (String(password).length < 8) {
    res.status(400);
    throw new Error("Password must be at least 8 characters long");
  }

  const { user, token } = await registerUser({ name, email, password });
  const verifyUrl = `${env.clientUrl}/verify-email?token=${token}`;

  // Send real-time verification email via Resend
  let emailDispatched = false;
  try {
    await sendEmail({
      to: email,
      subject: "Verify Your Email Address — CareerIntelix AI ✉️",
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
          <h2 style="color: #0ea5e9; font-weight: 800; margin-bottom: 20px;">Welcome to CareerIntelix AI! 🎉</h2>
          <p style="color: #334155; font-size: 14px; line-height: 1.6; margin-bottom: 24px;">
            Thank you for registering, ${escapeHtml(name)}! Please verify your email address to unlock your personal career dashboard and AI scoring engines:
          </p>
          <div style="margin: 30px 0; text-align: center;">
            <a href="${verifyUrl}" style="display: inline-block; padding: 14px 28px; font-size: 14px; font-weight: bold; color: #ffffff; background-color: #0ea5e9; text-decoration: none; border-radius: 8px; box-shadow: 0 4px 12px rgba(14, 165, 233, 0.25);">Verify Email Address</a>
          </div>
          <p style="color: #64748b; font-size: 12px; line-height: 1.5; margin-top: 20px; border-t: 1px solid #f1f5f9; pt-16;">
            If the button above does not work, copy and paste this URL into your browser:<br/>
            <a href="${verifyUrl}" style="color: #0ea5e9;">${verifyUrl}</a>
          </p>
          <p style="color: #475569; font-size: 13px; line-height: 1.6; margin-top: 24px;">
            Best regards,<br/><strong>The CareerIntelix AI Team</strong>
          </p>
        </div>
      `
    });
    emailDispatched = true;
  } catch (err) {
    console.error("Signup verification email failed to dispatch:", err.message);
  }

  const authPayload = buildAuthResponse(user);
  res.status(201).json({
    success: true,
    emailDispatched,
    message: emailDispatched
      ? "Registration successful! Check your inbox for the verification link."
      : "Registration successful, but the verification email could not be sent. Use \"Resend verification\" once email delivery is configured.",
    ...authPayload
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error("Email and password are required");
  }

  const authPayload = await loginUser({ email, password });
  res.json({ success: true, ...authPayload });
});

// Phase 2: verify account controller
export const verifyEmailController = asyncHandler(async (req, res) => {
  const { token } = req.query;

  const user = await verifyEmailByToken({ token });

  // Send beautiful onboarding Welcome email after successful verification
  try {
    await sendEmail({
      to: user.email,
      subject: "Your Account is Verified! Let's get you Apply-Ready 🚀",
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
          <h2 style="color: #10b981; font-weight: 800; margin-bottom: 20px;">Email Verified Successfully! 🎉</h2>
          <p style="color: #334155; font-size: 14px; line-height: 1.6;">
            Congratulations, ${escapeHtml(user.name)}! Your account is now fully verified. You can now log in and access your personal career suite:
          </p>
          <div style="background-color: #f8fafc; border-left: 4px solid #0ea5e9; padding: 15px; margin: 24px 0; border-radius: 4px;">
            <p style="margin: 0; font-size: 13px; color: #475569; font-weight: bold;">Unlock your unified Career Cockpit:</p>
            <ul style="margin: 8px 0 0 0; padding-left: 20px; font-size: 13px; color: #475569; line-height: 1.6;">
              <li>Upload resume PDF & scan ATS parser keywords.</li>
              <li>Toggle skills focus & industry verticals.</li>
              <li>Bridge target gaps week-by-week.</li>
              <li>Train in voice simulated interviews.</li>
            </ul>
          </div>
          <div style="margin: 30px 0; text-align: center;">
            <a href="${env.clientUrl}/auth" style="display: inline-block; padding: 14px 28px; font-size: 14px; font-weight: bold; color: #ffffff; background-color: #10b981; text-decoration: none; border-radius: 8px; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.25);">Login to Dashboard</a>
          </div>
          <p style="color: #475569; font-size: 13px; line-height: 1.6; margin-top: 24px;">
            Best regards,<br/><strong>The CareerIntelix AI Team</strong>
          </p>
        </div>
      `
    });
  } catch (err) {
    console.error("Welcome verification follow-up failed to send:", err.message);
  }

  res.json({
    success: true,
    message: "Email verified successfully! You can now log in."
  });
});

// Phase 2: Resend Verification Controller
export const resendVerificationController = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email) {
    res.status(400);
    throw new Error("Email is required");
  }

  const { user, token } = await createResendVerificationToken({ email });
  if (user && token) {
    const verifyUrl = `${env.clientUrl}/verify-email?token=${token}`;
    try {
      await sendEmail({
        to: user.email,
        subject: "Verify Your Email Address — CareerIntelix AI ✉️",
        html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
          <h2 style="color: #0ea5e9; font-weight: 800; margin-bottom: 20px;">Email Verification</h2>
          <p style="color: #334155; font-size: 14px; line-height: 1.6; margin-bottom: 24px;">
            You requested a new verification link. Please click the button below to verify your email address:
          </p>
          <div style="margin: 30px 0; text-align: center;">
            <a href="${verifyUrl}" style="display: inline-block; padding: 14px 28px; font-size: 14px; font-weight: bold; color: #ffffff; background-color: #0ea5e9; text-decoration: none; border-radius: 8px;">Verify Email Address</a>
          </div>
          <p style="color: #334155; font-size: 14px; line-height: 1.6; margin-top: 24px;">
            Best regards,<br/><strong>The CareerIntelix AI Team</strong>
          </p>
        </div>
      `
      });
    } catch (err) {
      console.error("Resend verification email failed to dispatch:", err.message);
    }
  }

  res.json({
    success: true,
    message: "If an unverified account exists for that email address, a fresh verification link has been dispatched."
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    res.status(400);
    throw new Error("Email is required");
  }

  const { rawToken, user } = await createPasswordResetToken({ email });
  if (rawToken && user) {
    const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`;

    // Send real-time password-reset email via Resend
    try {
      await sendEmail({
        to: user.email,
        subject: "Reset Your CareerIntelix AI Password 🔑",
        html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
          <h2 style="color: #0ea5e9; font-weight: 800; margin-bottom: 20px;">Password Reset Request</h2>
          <p style="color: #334155; font-size: 14px; line-height: 1.6; margin-bottom: 24px;">
            We received a request to reset your CareerIntelix AI password. Click the button below to proceed:
          </p>
          <div style="margin: 30px 0; text-align: center;">
            <a href="${resetUrl}" style="display: inline-block; padding: 14px 28px; font-size: 14px; font-weight: bold; color: #ffffff; background-color: #0ea5e9; text-decoration: none; border-radius: 8px; box-shadow: 0 4px 12px rgba(14, 165, 233, 0.25);">Reset Password</a>
          </div>
          <p style="color: #64748b; font-size: 12px; line-height: 1.5; margin-top: 20px;">
            If you did not make this request, you can safely ignore this email. This link is secure and expires in 1 hour.
          </p>
          <p style="color: #475569; font-size: 13px; line-height: 1.6; margin-top: 24px;">
            Best regards,<br/><strong>The CareerIntelix AI Team</strong>
          </p>
        </div>
      `
      });
    } catch (emailErr) {
      // Never log raw reset tokens/URLs or trigger different HTTP status on delivery failures.
      console.error("Forgot password email failed to dispatch:", emailErr.message);
    }
  }

  res.json({
    success: true,
    message: "If an account exists for that email address, a password reset link has been sent."
  });
});

export const validateResetPassword = asyncHandler(async (req, res) => {
  const { token } = req.params;
  await validateResetToken({ token });
  res.json({ success: true, valid: true });
});

export const resetPasswordController = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) {
    res.status(400);
    throw new Error("Token and password are required");
  }

  const authPayload = await resetPassword({ token, newPassword: password });
  const userEmail = authPayload.user?.email;

  // Phase 1: Password Reset confirmation notification
  if (userEmail) {
    try {
      await sendEmail({
        to: userEmail,
        subject: "Your Password was Successfully Updated 🛡️",
        html: `
          <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
            <h2 style="color: #10b981; font-weight: 800; margin-bottom: 20px;">Password Reset Confirmed</h2>
            <p style="color: #334155; font-size: 14px; line-height: 1.6;">
              Hello,
            </p>
            <p style="color: #334155; font-size: 14px; line-height: 1.6;">
              This email confirms that your CareerIntelix AI password was successfully changed. You can now securely log back in using your new credentials.
            </p>
            <div style="margin: 30px 0; text-align: center;">
              <a href="${env.clientUrl}/auth" style="display: inline-block; padding: 14px 28px; font-size: 14px; font-weight: bold; color: #ffffff; background-color: #10b981; text-decoration: none; border-radius: 8px;">Login to Account</a>
            </div>
            <p style="color: #64748b; font-size: 12px; line-height: 1.5; margin-top: 20px;">
              If you did not perform this change, please contact our support team immediately.
            </p>
            <p style="color: #475569; font-size: 13px; line-height: 1.6; margin-top: 24px;">
              Best regards,<br/><strong>The CareerIntelix AI Team</strong>
            </p>
          </div>
        `
      });
    } catch (err) {
      console.error("Password reset confirmation email failed to send:", err.message);
    }
  }

  res.json({ success: true, ...authPayload });
});

export const oauthProvidersController = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    providers: [
      {
        id: "google",
        label: "Google",
        configured: Boolean(env.googleClientId && env.googleClientSecret)
      },
      {
        id: "github",
        label: "GitHub",
        configured: Boolean(env.githubOauthClientId && env.githubOauthClientSecret)
      }
    ]
  });
});

const resolveAllowedClientOrigin = (req) => {
  const cleanDefault = String(env.clientUrl || "http://localhost:5180").replace(/\/+$/, "");
  const origin = String(req.headers.origin || "").replace(/\/+$/, "");
  if (!origin) return cleanDefault;
  const configured = new Set(
    [cleanDefault, ...String(env.allowedOrigins || "").split(",")]
      .map((item) => item.trim().replace(/\/+$/, ""))
      .filter(Boolean)
  );
  if (configured.has(origin)) return origin;
  if (env.nodeEnv !== "production" && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/i.test(origin)) return origin;
  return cleanDefault;
};

export const oauthStartController = asyncHandler(async (req, res) => {
  const provider = String(req.params.provider || "").toLowerCase();
  if (!["google", "github"].includes(provider)) {
    res.status(404);
    throw new Error("Unsupported OAuth provider");
  }

  const configured =
    provider === "google"
      ? Boolean(env.googleClientId && env.googleClientSecret)
      : Boolean(env.githubOauthClientId && env.githubOauthClientSecret);

  if (!configured) {
    res.status(501);
    const err = new Error(`${provider === "google" ? "Google" : "GitHub"} OAuth SSO is not configured on this server.`);
    err.code = "OAUTH_NOT_CONFIGURED";
    throw err;
  }

  const clientOrigin = resolveAllowedClientOrigin(req);
  const redirectUri = `${clientOrigin}/auth`;
  const state = createOAuthState({ provider, redirectUri });
  if (provider === "google") {
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(env.googleClientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=openid%20email%20profile&state=${encodeURIComponent(state)}&prompt=select_account`;
    return res.json({ success: true, provider, authUrl, state });
  }
  const authUrl = `https://github.com/login/oauth/authorize?client_id=${encodeURIComponent(env.githubOauthClientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=read:user%20user:email&state=${encodeURIComponent(state)}`;
  return res.json({ success: true, provider, authUrl, state });
});

export const oauthCallbackController = asyncHandler(async (req, res) => {
  const provider = String(req.params.provider || "").toLowerCase();
  if (provider !== "google") {
    res.status(404);
    throw new Error("Unsupported OAuth callback provider");
  }

  if (!env.googleClientId || !env.googleClientSecret) {
    res.status(501);
    const err = new Error("Google OAuth SSO is not configured on this server.");
    err.code = "OAUTH_NOT_CONFIGURED";
    throw err;
  }

  const { code, state, credential } = req.body || {};
  let idToken = String(credential || "").trim();

  if (!idToken) {
    if (!code) {
      res.status(400);
      throw new Error("Authorization code is required.");
    }
    const decodedState = verifyOAuthState({ state, provider: "google" });
    try {
      const formBody = new URLSearchParams({
        code: String(code),
        client_id: env.googleClientId,
        client_secret: env.googleClientSecret,
        redirect_uri: decodedState.redirectUri,
        grant_type: "authorization_code"
      });
      const tokenResp = await axios.post("https://oauth2.googleapis.com/token", formBody.toString(), {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        timeout: 10000
      });
      idToken = String(tokenResp.data?.id_token || "").trim();
    } catch {
      res.status(401);
      throw new Error("Failed to exchange Google authorization code.");
    }
  }

  const claims = await verifyGoogleIdToken(idToken);
  const authPayload = await findOrLinkOAuthUser({
    provider: "google",
    subjectId: claims.sub,
    email: claims.email,
    name: claims.name,
    picture: claims.picture || ""
  });

  res.json({ success: true, ...authPayload });
});

export const listExtensionTokensController = asyncHandler(async (req, res) => {
  const tokens = await ExtensionToken.find({ userId: req.user.id })
    .sort({ createdAt: -1 })
    .limit(20)
    .select("label tokenPrefix lastUsedAt revokedAt expiresAt createdAt");
  res.json({ success: true, tokens });
});

export const createExtensionTokenController = asyncHandler(async (req, res) => {
  const label = String(req.body?.label || "Chrome Extension").trim().slice(0, 80) || "Chrome Extension";
  const rawToken = `ciext_${crypto.randomBytes(24).toString("hex")}`;
  const tokenPrefix = rawToken.slice(0, 12);
  const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);

  const created = await ExtensionToken.create({
    userId: req.user.id,
    label,
    tokenHash: hashToken(rawToken),
    tokenPrefix,
    expiresAt
  });

  res.status(201).json({
    success: true,
    token: rawToken,
    tokenRecord: {
      _id: created._id,
      label: created.label,
      tokenPrefix: created.tokenPrefix,
      expiresAt: created.expiresAt,
      createdAt: created.createdAt
    }
  });
});

export const revokeExtensionTokenController = asyncHandler(async (req, res) => {
  const tokenDoc = await ExtensionToken.findOne({ _id: req.params.tokenId, userId: req.user.id });
  if (!tokenDoc) {
    res.status(404);
    throw new Error("Extension token not found");
  }
  tokenDoc.revokedAt = new Date();
  await tokenDoc.save();
  res.json({ success: true, message: "Extension token revoked" });
});
