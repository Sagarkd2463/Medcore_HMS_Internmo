import express from "express";

import {
  createLabTest,
  getLabTests,
  updateLabTest,
  updateLabTestStatus,
  createLabOrder,
  getLabOrders,
  getLabOrderById,
  collectLabSample,
  startLabProcessing,
  enterLabResult,
  verifyLabResult,
  cancelLabOrder,
} from "../controller/labController.js";

import {
  createLabTestSchema,
  updateLabTestSchema,
  updateLabTestStatusSchema,
  labTestListQuerySchema,
  createLabOrderSchema,
  labOrderListQuerySchema,
  collectSampleSchema,
  enterLabResultSchema,
  cancelLabOrderSchema,
  labTestParamsSchema,
  labOrderParamsSchema,
  labOrderItemParamsSchema,
} from "../validations/labValidation.js";

import { authUser } from "../middleware/authMiddleware.js";
import { tenantContext } from "../middleware/tenantMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(authUser);
router.use(tenantContext);

// Create laboratory test.
router.post(
  "/tests",
  allowRoles("HOSPITAL_ADMIN", "SUPER_ADMIN"),
  createLabTestSchema,
  createLabTest,
);

// Get available laboratory tests.
router.get(
  "/tests",
  allowRoles("DOCTOR", "LAB_TECHNICIAN", "HOSPITAL_ADMIN", "SUPER_ADMIN"),
  labTestListQuerySchema,
  getLabTests,
);

// Update laboratory test.
router.patch(
  "/tests/:testId",
  allowRoles("HOSPITAL_ADMIN", "SUPER_ADMIN"),
  labTestParamsSchema,
  updateLabTestSchema,
  updateLabTest,
);

// Activate/deactivate test.
router.patch(
  "/tests/:testId/status",
  allowRoles("HOSPITAL_ADMIN", "SUPER_ADMIN"),
  labTestParamsSchema,
  updateLabTestStatusSchema,
  updateLabTestStatus,
);

// Doctor creates a lab order.
router.post(
  "/orders",
  allowRoles("DOCTOR"),
  createLabOrderSchema,
  createLabOrder,
);

// Get laboratory orders.
router.get(
  "/orders",
  allowRoles(
    "DOCTOR",
    "LAB_TECHNICIAN",
    "PATIENT",
    "HOSPITAL_ADMIN",
    "SUPER_ADMIN",
  ),
  labOrderListQuerySchema,
  getLabOrders,
);

// Get order details.
router.get(
  "/orders/:orderId",
  allowRoles(
    "DOCTOR",
    "LAB_TECHNICIAN",
    "PATIENT",
    "HOSPITAL_ADMIN",
    "SUPER_ADMIN",
  ),
  labOrderParamsSchema,
  getLabOrderById,
);

router.patch(
  "/orders/:orderId/items/:itemId/sample",
  allowRoles("LAB_TECHNICIAN"),
  labOrderItemParamsSchema,
  collectSampleSchema,
  collectLabSample,
);

router.patch(
  "/orders/:orderId/items/:itemId/processing",
  allowRoles("LAB_TECHNICIAN"),
  labOrderItemParamsSchema,
  startLabProcessing,
);

router.patch(
  "/orders/:orderId/items/:itemId/result",
  allowRoles("LAB_TECHNICIAN"),
  labOrderItemParamsSchema,
  enterLabResultSchema,
  enterLabResult,
);

router.patch(
  "/orders/:orderId/items/:itemId/verify",
  allowRoles("DOCTOR"),
  labOrderItemParamsSchema,
  verifyLabResult,
);

router.patch(
  "/orders/:orderId/cancel",
  allowRoles("DOCTOR"),
  labOrderParamsSchema,
  cancelLabOrderSchema,
  cancelLabOrder,
);

export default router;
