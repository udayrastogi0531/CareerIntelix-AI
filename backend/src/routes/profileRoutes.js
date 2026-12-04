import { Router } from "express";
import {
  deleteProfileController,
  exportProfileController,
  getProfileController,
  updateProfileController
} from "../controllers/profileController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(protect);
router.get("/", getProfileController);
router.get("/export", exportProfileController);
router.patch("/", updateProfileController);
router.delete("/", deleteProfileController);

export default router;
