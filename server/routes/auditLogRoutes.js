import express from "express";

import {
  getAuditLogs,
  getAuditLogById,
} from "../controller/auditLogController.js";

import { authUser } from "../middleware/authMiddleware.js";
import { tenantContext } from "../middleware/tenantMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

import {
  auditLogQuerySchema,
  auditLogIdParamsSchema,
} from "../validations/dashboardValidation.js";

const router = express.Router();

router.use(authUser);
router.use(tenantContext);

// Only authorized administrators can inspect audit logs.
router.use(allowRoles("SUPER_ADMIN", "HOSPITAL_ADMIN"));

router.get("/", auditLogQuerySchema, getAuditLogs);

router.get("/:logId", auditLogIdParamsSchema, getAuditLogById);

export default router;
