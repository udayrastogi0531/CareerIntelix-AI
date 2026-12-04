import { Router } from "express";
import {
  generatePortfolioController,
  getMyPortfolioController,
  getPublicPortfolioController,
  publishPortfolioController,
  saveMyPortfolioController,
  syncPortfolioController
} from "../controllers/portfolioController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = Router();

// Public showcase endpoint returns strictly non-PII opt-in published portfolios
router.get("/public/:slug", getPublicPortfolioController);

router.use(protect);
router.post("/generate", generatePortfolioController);
router.get("/me", getMyPortfolioController);
router.put("/me", saveMyPortfolioController);
router.post("/sync", syncPortfolioController);
router.post("/publish", publishPortfolioController);

export default router;
