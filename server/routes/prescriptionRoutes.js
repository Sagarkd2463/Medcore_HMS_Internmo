import express from "express";

import {
  createPrescription,
  getPrescriptions,
  getPrescriptionById,
  updatePrescription,
  issuePrescription,
  cancelPrescription,
} from "../controller/prescriptionController.js";

import {
  validate,
  createPrescriptionSchema,
  updatePrescriptionSchema,
  cancelPrescriptionSchema,
  prescriptionParamsSchema,
  prescriptionListQuerySchema,
} from "../validations/prescriptionValidation.js";

import { authUser } from "../middleware/authMiddleware.js";
import { tenantContext } from "../middleware/tenantMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(authUser);
router.use(tenantContext);

// Doctor creates a prescription draft.
router.post(
  "/",
  allowRoles("DOCTOR"),
  createPrescriptionSchema,
  createPrescription,
);

// Doctor and patient view their authorized prescriptions.
router.get(
  "/",
  allowRoles("DOCTOR", "PATIENT"),
  prescriptionListQuerySchema,
  getPrescriptions,
);

// Get prescription details.
router.get(
  "/:prescriptionId",
  allowRoles("DOCTOR", "PATIENT"),
  prescriptionParamsSchema,
  getPrescriptionById,
);

// Update draft prescription.
router.patch(
  "/:prescriptionId",
  allowRoles("DOCTOR"),
  prescriptionParamsSchema,
  updatePrescriptionSchema,
  updatePrescription,
);

// Issue and lock prescription.
router.patch(
  "/:prescriptionId/issue",
  allowRoles("DOCTOR"),
  prescriptionParamsSchema,
  issuePrescription,
);

// Cancel prescription.
router.patch(
  "/:prescriptionId/cancel",
  allowRoles("DOCTOR"),
  prescriptionParamsSchema,
  cancelPrescriptionSchema,
  cancelPrescription,
);

export default router;
