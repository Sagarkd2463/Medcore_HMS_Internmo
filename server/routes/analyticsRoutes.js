import express from "express";

import { getAnalytics } from "../controller/analyticsController.js";

import { authUser } from "../middleware/authMiddleware.js";
import { tenantContext } from "../middleware/tenantMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

import { analyticsQuerySchema } from "../validations/dashboardValidation.js";

const router = express.Router();

router.use(authUser);
router.use(tenantContext);

const analyticsRoles = ["SUPER_ADMIN", "HOSPITAL_ADMIN", "ACCOUNTANT"];

router.get(
  "/:type",
  allowRoles(...analyticsRoles),
  analyticsQuerySchema,
  getAnalytics,
);

export default router;
