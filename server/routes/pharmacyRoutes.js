import express from "express";

import {
  createMedicine,
  getMedicines,
  updateMedicine,
  createSupplier,
  getSuppliers,
  createPurchaseOrder,
  getPurchaseOrders,
  receivePurchaseOrder,
  getInventoryBatches,
  getInventorySummary,
  adjustInventory,
  dispensePrescription,
  getDispenseRecords,
} from "../controller/pharmacyController.js";

import {
  createMedicineSchema,
  updateMedicineSchema,
  medicineListQuerySchema,
  createSupplierSchema,
  createPurchaseOrderSchema,
  purchaseOrderListQuerySchema,
  receivePurchaseOrderSchema,
  inventoryListQuerySchema,
  stockAdjustmentSchema,
  dispensePrescriptionSchema,
  medicineParamsSchema,
  purchaseOrderParamsSchema,
  batchParamsSchema,
  prescriptionParamsSchema,
} from "../validations/pharmacyValidation.js";

import { authUser } from "../middleware/authMiddleware.js";
import { tenantContext } from "../middleware/tenantMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(authUser);
router.use(tenantContext);

router.post(
  "/medicines",
  allowRoles("HOSPITAL_ADMIN", "SUPER_ADMIN"),
  createMedicineSchema,
  createMedicine,
);

router.get(
  "/medicines",
  allowRoles("DOCTOR", "PHARMACIST", "HOSPITAL_ADMIN", "SUPER_ADMIN"),
  medicineListQuerySchema,
  getMedicines,
);

router.patch(
  "/medicines/:medicineId",
  allowRoles("HOSPITAL_ADMIN", "SUPER_ADMIN"),
  medicineParamsSchema,
  updateMedicineSchema,
  updateMedicine,
);

router.post(
  "/suppliers",
  allowRoles("HOSPITAL_ADMIN", "SUPER_ADMIN"),
  createSupplierSchema,
  createSupplier,
);

router.get(
  "/suppliers",
  allowRoles("PHARMACIST", "HOSPITAL_ADMIN", "SUPER_ADMIN"),
  getSuppliers,
);

router.post(
  "/purchase-orders",
  allowRoles("PHARMACIST", "HOSPITAL_ADMIN", "SUPER_ADMIN"),
  createPurchaseOrderSchema,
  createPurchaseOrder,
);

router.get(
  "/purchase-orders",
  allowRoles("PHARMACIST", "HOSPITAL_ADMIN", "SUPER_ADMIN"),
  purchaseOrderListQuerySchema,
  getPurchaseOrders,
);

router.post(
  "/purchase-orders/:purchaseOrderId/receive",
  allowRoles("PHARMACIST", "HOSPITAL_ADMIN"),
  purchaseOrderParamsSchema,
  receivePurchaseOrderSchema,
  receivePurchaseOrder,
);

router.get(
  "/inventory/batches",
  allowRoles("PHARMACIST", "HOSPITAL_ADMIN", "SUPER_ADMIN"),
  inventoryListQuerySchema,
  getInventoryBatches,
);

router.get(
  "/inventory/summary",
  allowRoles("PHARMACIST", "HOSPITAL_ADMIN", "SUPER_ADMIN"),
  getInventorySummary,
);

router.post(
  "/inventory/batches/:batchId/adjustments",
  allowRoles("HOSPITAL_ADMIN", "SUPER_ADMIN"),
  batchParamsSchema,
  stockAdjustmentSchema,
  adjustInventory,
);

router.post(
  "/prescriptions/:prescriptionId/dispense",
  allowRoles("PHARMACIST"),
  prescriptionParamsSchema,
  dispensePrescriptionSchema,
  dispensePrescription,
);

router.get(
  "/dispensations",
  allowRoles("PHARMACIST", "HOSPITAL_ADMIN", "SUPER_ADMIN", "PATIENT"),
  getDispenseRecords,
);

export default router;
