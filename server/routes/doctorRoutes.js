import express from "express";

import {
  createDoctor,
  getDoctors,
  getDoctor,
  updateDoctor,
  deleteDoctor,
} from "../controller/doctorController.js";

import {
  createDoctorSchema,
  updateDoctorSchema,
  doctorIdParamSchema,
  doctorQuerySchema,
  validateDoctorRequest,
} from "../validations/doctorValidation.js";

import { authUser } from "../middleware/authMiddleware.js";
import { tenantContext } from "../middleware/tenantMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// All doctor routes require authentication and tenant context.
router.use(authUser);
router.use(tenantContext);

// CREATE DOCTOR
router.post(
  "/",
  allowRoles("SUPER_ADMIN", "HOSPITAL_ADMIN"),
  createDoctorSchema,
  createDoctor,
);

// GET ALL DOCTORS
router.get(
  "/",
  allowRoles(
    "SUPER_ADMIN",
    "HOSPITAL_ADMIN",
    "DOCTOR",
    "NURSE",
    "RECEPTIONIST",
    "PATIENT",
  ),
  doctorQuerySchema,
  getDoctors,
);

// GET SINGLE DOCTOR
router.get(
  "/:doctorId",
  allowRoles(
    "SUPER_ADMIN",
    "HOSPITAL_ADMIN",
    "DOCTOR",
    "NURSE",
    "RECEPTIONIST",
    "PATIENT",
  ),
  doctorIdParamSchema,
  getDoctor,
);

// UPDATE DOCTOR
router.patch(
  "/:doctorId",
  allowRoles("SUPER_ADMIN", "HOSPITAL_ADMIN"),
  doctorIdParamSchema,
  updateDoctorSchema,
  updateDoctor,
);

// DELETE DOCTOR
router.delete(
  "/:doctorId",
  allowRoles("SUPER_ADMIN", "HOSPITAL_ADMIN"),
  doctorIdParamSchema,
  deleteDoctor,
);

export default router;
