import { Router } from "express";
import { deleteUser, getUserById, getUsers, patchUser, postUser } from "../controllers/userController.js";
import { authenticate } from "../middlewares/authMiddleware.js";
import { authorize } from "../middlewares/authorize.js";
import { validate } from "../middlewares/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createUserSchema, updateUserSchema, userListQuerySchema } from "../validators/userValidators.js";

const router = Router();

router.use(authenticate);
router.get("/", authorize("users", "read"), validate(userListQuerySchema, "query"), asyncHandler(getUsers));
router.get("/:userId", authorize("users", "read"), asyncHandler(getUserById));
router.post("/", authorize("users", "create"), validate(createUserSchema), asyncHandler(postUser));
router.patch("/:userId", authorize("users", "update"), validate(updateUserSchema), asyncHandler(patchUser));
router.delete("/:userId", authorize("users", "delete"), asyncHandler(deleteUser));

export default router;
