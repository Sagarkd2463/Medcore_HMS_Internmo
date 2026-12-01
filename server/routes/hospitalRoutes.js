import express from "express";

import {
  createHospital,
  getAllHospitals,
  getHospitalById,
  getMyHospital,
  updateHospital,
  updateMyHospital,
  updateHospitalStatus,
  updateSubscriptionStatus,
  deleteHospital,
} from "../controller/hospitalController.js";

import { authUser } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// All routes require authentication.
router.use(authUser);

// Current hospital
router.get("/my-hospital", allowRoles("HOSPITAL_ADMIN"), getMyHospital);

router.patch("/my-hospital", allowRoles("HOSPITAL_ADMIN"), updateMyHospital);

// Super admin hospital management
router.post("/", allowRoles("SUPER_ADMIN"), createHospital);

router.get("/", allowRoles("SUPER_ADMIN"), getAllHospitals);

router.get(
  "/:id",
  allowRoles("SUPER_ADMIN", "HOSPITAL_ADMIN"),
  getHospitalById,
);

router.patch(
  "/:id",
  allowRoles("SUPER_ADMIN", "HOSPITAL_ADMIN"),
  updateHospital,
);

// Hospital status management
router.patch("/:id/status", allowRoles("SUPER_ADMIN"), updateHospitalStatus);

// Subscription management
router.patch(
  "/:id/subscription",
  allowRoles("SUPER_ADMIN"),
  updateSubscriptionStatus,
);

// Soft delete
router.delete("/:id", allowRoles("SUPER_ADMIN"), deleteHospital);

export default router;
