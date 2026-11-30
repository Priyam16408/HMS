import { Router } from "express";
import { getOverview } from "../controllers/dashboardController.js";
import { authenticate } from "../middlewares/authMiddleware.js";
import { authorize } from "../middlewares/authorize.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

router.get("/overview", authenticate, authorize("dashboard", "read"), asyncHandler(getOverview));

export default router;
