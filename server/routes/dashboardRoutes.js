import express from "express";

import { getDashboard } from "../controller/dashboardController.js";

import { authUser } from "../middleware/authMiddleware.js";
import { tenantContext } from "../middleware/tenantMiddleware.js";

import { dashboardQuerySchema } from "../validations/dashboardValidation.js";

const router = express.Router();

router.use(authUser);
router.use(tenantContext);

router.get("/", dashboardQuerySchema, getDashboard);

export default router;
