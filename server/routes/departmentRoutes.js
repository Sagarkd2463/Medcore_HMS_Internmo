import express from "express";

import {
  createDepartment,
  getDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
} from "../controller/departmentController.js";

import {
  createDepartmentSchema,
  departmentIdParamSchema,
  departmentQuerySchema,
  updateDepartmentSchema,
} from "../validations/departmentValidation.js";

import { authUser } from "../middleware/authMiddleware.js";

import { allowRoles } from "../middleware/roleMiddleware.js";

import { tenantContext } from "../middleware/tenantMiddleware.js";

const router = express.Router();

// All department routes require authentication
router.use(authUser);

// Resolve hospital context for tenant isolation
router.use(tenantContext);

// Create department
router.post(
  "/",
  allowRoles("SUPER_ADMIN", "HOSPITAL_ADMIN"),
  createDepartmentSchema,
  createDepartment,
);

// Get all departments
router.get(
  "/",
  allowRoles(
    "SUPER_ADMIN",
    "HOSPITAL_ADMIN",
    "DOCTOR",
    "NURSE",
    "RECEPTIONIST",
  ),
  departmentQuerySchema,
  getDepartments,
);

// Get department by ID
router.get(
  "/:departmentId",
  allowRoles(
    "SUPER_ADMIN",
    "HOSPITAL_ADMIN",
    "DOCTOR",
    "NURSE",
    "RECEPTIONIST",
  ),
  departmentIdParamSchema,
  getDepartmentById,
);

// Update department
router.patch(
  "/:departmentId",
  allowRoles("SUPER_ADMIN", "HOSPITAL_ADMIN"),
  departmentIdParamSchema,
  updateDepartmentSchema,
  updateDepartment,
);

// Soft delete department
router.delete(
  "/:departmentId",
  allowRoles("SUPER_ADMIN", "HOSPITAL_ADMIN"),
  departmentIdParamSchema,
  deleteDepartment,
);

export default router;
