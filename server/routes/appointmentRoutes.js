import express from "express";

import {
  createAppointment,
  getAppointments,
  getAppointment,
  cancelAppointment,
  updateAppointmentStatus,
} from "../controller/appointmentController.js";

import {
  createAppointmentSchema,
  appointmentQuerySchema,
  appointmentIdParamSchema,
  cancelAppointmentSchema,
  updateAppointmentStatusSchema,
  validateAppointmentRequest,
} from "../validations/appointmentValidation.js";

import { authUser } from "../middleware/authMiddleware.js";
import { tenantContext } from "../middleware/tenantMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Authentication and hospital tenant context
router.use(authUser);
router.use(tenantContext);

// CREATE APPOINTMENT
router.post(
  "/",
  allowRoles("SUPER_ADMIN", "HOSPITAL_ADMIN", "RECEPTIONIST", "PATIENT"),
  createAppointmentSchema,
  createAppointment,
);

// GET ALL APPOINTMENTS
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
  appointmentQuerySchema,
  getAppointments,
);

// GET SINGLE APPOINTMENT
router.get(
  "/:appointmentId",
  allowRoles(
    "SUPER_ADMIN",
    "HOSPITAL_ADMIN",
    "DOCTOR",
    "NURSE",
    "RECEPTIONIST",
    "PATIENT",
  ),
  appointmentIdParamSchema,
  getAppointment,
);

// CANCEL APPOINTMENT
router.patch(
  "/:appointmentId/cancel",
  allowRoles("SUPER_ADMIN", "HOSPITAL_ADMIN", "RECEPTIONIST", "PATIENT"),
  appointmentIdParamSchema,
  cancelAppointmentSchema,
  cancelAppointment,
);

// UPDATE APPOINTMENT STATUS
router.patch(
  "/:appointmentId/status",
  allowRoles("SUPER_ADMIN", "HOSPITAL_ADMIN", "RECEPTIONIST", "DOCTOR"),
  appointmentIdParamSchema,
  updateAppointmentStatusSchema,
  updateAppointmentStatus,
);

export default router;
