import express from "express";

import {
  createMedicalRecord,
  getMedicalRecords,
  getMedicalRecord,
  updateMedicalRecord,
  signMedicalRecord,
  createMedicalRecordAddendum,
  getMedicalRecordAddenda,
} from "../controller/medicalRecordController.js";

import {
  createMedicalRecordSchema,
  updateMedicalRecordSchema,
  medicalRecordIdParamSchema,
  medicalRecordQuerySchema,
  createMedicalRecordAddendumSchema,
  validateMedicalRecordRequest,
} from "../validations/medicalRecordValidation.js";

import { authUser } from "../middleware/authMiddleware.js";
import { tenantContext } from "../middleware/tenantMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(authUser);
router.use(tenantContext);

// CREATE MEDICAL RECORD
router.post(
  "/",
  allowRoles("DOCTOR"),
  createMedicalRecordSchema,
  createMedicalRecord,
);

// GET ALL MEDICAL RECORDS
router.get(
  "/",
  allowRoles("DOCTOR", "PATIENT"),
  medicalRecordQuerySchema,
  getMedicalRecords,
);

// GET ADDENDA FOR A RECORD
router.get(
  "/:recordId/addenda",
  allowRoles("DOCTOR", "PATIENT"),
  medicalRecordIdParamSchema,
  getMedicalRecordAddenda,
);

// CREATE ADDENDUM
router.post(
  "/:recordId/addenda",
  allowRoles("DOCTOR"),
  medicalRecordIdParamSchema,
  createMedicalRecordAddendumSchema,
  createMedicalRecordAddendum,
);

// SIGN MEDICAL RECORD
router.patch(
  "/:recordId/sign",
  allowRoles("DOCTOR"),
  medicalRecordIdParamSchema,
  signMedicalRecord,
);

// UPDATE DRAFT MEDICAL RECORD
router.patch(
  "/:recordId",
  allowRoles("DOCTOR"),
  medicalRecordIdParamSchema,
  updateMedicalRecordSchema,
  updateMedicalRecord,
);

// GET SINGLE MEDICAL RECORD
router.get(
  "/:recordId",
  allowRoles("DOCTOR", "PATIENT"),
  medicalRecordIdParamSchema,
  getMedicalRecord,
);

export default router;
