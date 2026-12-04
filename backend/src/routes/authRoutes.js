import { Router } from "express";
import {
  createExtensionTokenController,
  forgotPassword,
  listExtensionTokensController,
  login,
  oauthCallbackController,
  oauthProvidersController,
  oauthStartController,
  resendVerificationController,
  resetPasswordController,
  revokeExtensionTokenController,
  signup,
  validateResetPassword,
  verifyEmailController
} from "../controllers/authController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.get("/reset-password/:token", validateResetPassword);
router.post("/reset-password", resetPasswordController);
router.get("/verify-email", verifyEmailController);
router.post("/resend-verification", resendVerificationController);

router.get("/oauth/providers", oauthProvidersController);
router.get("/oauth/:provider", oauthStartController);
router.post("/oauth/:provider/callback", oauthCallbackController);

router.get("/extension-tokens", protect, listExtensionTokensController);
router.post("/extension-tokens", protect, createExtensionTokenController);
router.delete("/extension-tokens/:tokenId", protect, revokeExtensionTokenController);

export default router;
