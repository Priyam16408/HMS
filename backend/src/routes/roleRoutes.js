import { Router } from "express";
import { getDepartments, getPermissions, getRoles, patchRole, postRole } from "../controllers/roleController.js";
import { authenticate } from "../middlewares/authMiddleware.js";
import { authorize } from "../middlewares/authorize.js";
import { requireHospitalScope } from "../middlewares/requireHospitalScope.js";
import { validate } from "../middlewares/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createRoleSchema, updateRoleSchema } from "../validators/roleValidators.js";

const router = Router();

router.use(authenticate);
router.get("/permissions", authorize("roles", "read"), requireHospitalScope, asyncHandler(getPermissions));
router.get("/departments", authorize("departments", "read"), asyncHandler(getDepartments));
router.get("/", authorize("roles", "read"), requireHospitalScope, asyncHandler(getRoles));
router.post("/", authorize("roles", "create"), requireHospitalScope, validate(createRoleSchema), asyncHandler(postRole));
router.patch("/:roleId", authorize("roles", "update"), requireHospitalScope, validate(updateRoleSchema), asyncHandler(patchRole));

export default router;
