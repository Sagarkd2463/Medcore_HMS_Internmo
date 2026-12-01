import express from "express";

import {
  getMyProfile,
  updateMyProfile,
  getAllUsers,
  getUserById,
  updateUserRole,
  activateUser,
  deactivateUser,
  deleteUser,
} from "../controller/userController.js";
import { authUser } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// All routes require authentication
router.use(authUser);

// Current user's profile
router.get("/me", getMyProfile);
router.patch("/me", updateMyProfile);

// User management
router.get("/", allowRoles("SUPER_ADMIN", "HOSPITAL_ADMIN"), getAllUsers);

router.get("/:id", allowRoles("SUPER_ADMIN", "HOSPITAL_ADMIN"), getUserById);

// Role management
router.patch(
  "/:id/role",
  allowRoles("SUPER_ADMIN", "HOSPITAL_ADMIN"),
  updateUserRole,
);

// Account status
router.patch(
  "/:id/activate",
  allowRoles("SUPER_ADMIN", "HOSPITAL_ADMIN"),
  activateUser,
);

router.patch(
  "/:id/deactivate",
  allowRoles("SUPER_ADMIN", "HOSPITAL_ADMIN"),
  deactivateUser,
);

// Delete user
router.delete("/:id", allowRoles("SUPER_ADMIN", "HOSPITAL_ADMIN"), deleteUser);

export default router;
