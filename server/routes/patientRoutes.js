import express from "express";

import {
  createPatient,
  getAllPatients,
  getPatientById,
  getPatientByCode,
  updatePatient,
  activatePatient,
  deactivatePatient,
  deletePatient,
} from "../controller/patientController.js";

import { authUser } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// All routes require authentication.
router.use(authUser);

// Allowed hospital staff
router.use(allowRoles("HOSPITAL_ADMIN", "DOCTOR", "NURSE", "RECEPTIONIST"));

// CREATE PATIENT
router.post("/", createPatient);

// GET ALL PATIENTS
router.get("/", getAllPatients);

// GET PATIENT BY CODE
// Keep this before /:id.
router.get("/code/:patientCode", getPatientByCode);

// GET PATIENT BY ID
router.get("/:id", getPatientById);

// UPDATE PATIENT
router.patch("/:id", updatePatient);

// ACTIVATE PATIENT
router.patch("/:id/activate", activatePatient);

// DEACTIVATE PATIENT
router.patch("/:id/deactivate", deactivatePatient);

// SOFT DELETE PATIENT
router.delete("/:id", deletePatient);

export default router;
