import { Router } from "express";
import {
  downloadPatientDocument,
  getPatientById,
  getPatientDocuments,
  getPatientVisits,
  getPatients,
  postPatientDocument,
  patchPatient,
  postPatient,
  removePatientDocument,
  removePatient
} from "../controllers/patientController.js";
import { authenticate } from "../middlewares/authMiddleware.js";
import { authorize } from "../middlewares/authorize.js";
import { validate } from "../middlewares/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { patientDocumentUpload } from "../middlewares/patientDocumentUpload.js";
import {
  createPatientSchema,
  paginationQuerySchema,
  patientListQuerySchema,
  updatePatientSchema
} from "../validators/patientValidators.js";

const router = Router();

router.use(authenticate);
router.get("/", authorize("patients", "read"), validate(patientListQuerySchema, "query"), asyncHandler(getPatients));
router.post("/", authorize("patients", "create"), validate(createPatientSchema), asyncHandler(postPatient));
router.get("/:patientId/documents", authorize("patients", "read"), asyncHandler(getPatientDocuments));
router.post("/:patientId/documents", authorize("patients", "update"), patientDocumentUpload.single("file"), asyncHandler(postPatientDocument));
router.get("/:patientId/documents/:documentId/download", authorize("patients", "read"), asyncHandler(downloadPatientDocument));
router.delete("/:patientId/documents/:documentId", authorize("patients", "update"), asyncHandler(removePatientDocument));
router.get("/:patientId/visits", authorize("patients", "read"), validate(paginationQuerySchema, "query"), asyncHandler(getPatientVisits));
router.get("/:patientId", authorize("patients", "read"), asyncHandler(getPatientById));
router.patch("/:patientId", authorize("patients", "update"), validate(updatePatientSchema), asyncHandler(patchPatient));
router.delete("/:patientId", authorize("patients", "delete"), asyncHandler(removePatient));

export default router;
