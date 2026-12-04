import { Router } from "express";
import { searchWorkspaceController } from "../controllers/searchController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(protect);
router.get("/", searchWorkspaceController);

export default router;
