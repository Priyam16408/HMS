import { Router } from "express";
import { forgotPassword, getMe, login, logout, performPasswordReset, registerHospital } from "../controllers/authController.js";
import { authRateLimit } from "../middlewares/authRateLimit.js";
import { authenticate } from "../middlewares/authMiddleware.js";
import { validate } from "../middlewares/validate.js";
import {
  forgotPasswordSchema,
  loginSchema,
  registerHospitalSchema,
  resetPasswordSchema
} from "../validators/authValidators.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

router.post("/register", authRateLimit, validate(registerHospitalSchema), asyncHandler(registerHospital));
router.post("/login", authRateLimit, validate(loginSchema), asyncHandler(login));
router.post("/logout", authenticate, asyncHandler(logout));
router.get("/me", authenticate, asyncHandler(getMe));
router.post("/forgot-password", authRateLimit, validate(forgotPasswordSchema), asyncHandler(forgotPassword));
router.post("/reset-password", authRateLimit, validate(resetPasswordSchema), asyncHandler(performPasswordReset));

export default router;
