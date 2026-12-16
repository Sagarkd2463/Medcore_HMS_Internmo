import express from "express";

import {
  createInvoice,
  issueInvoice,
  getInvoices,
  getInvoiceById,
  createPayment,
  getPayments,
  createRefundRequest,
} from "../controller/billingController.js";

import { authUser } from "../middleware/authMiddleware.js";
import { tenantContext } from "../middleware/tenantMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

import {
  createInvoiceSchema,
  invoiceIdParamsSchema,
  invoiceListQuerySchema,
  createPaymentSchema,
  paymentIdParamsSchema,
  paymentListQuerySchema,
  createRefundSchema,
} from "../validations/billingValidation.js";

const router = express.Router();

const billingStaff = ["ACCOUNTANT", "HOSPITAL_ADMIN", "SUPER_ADMIN"];

const paymentStaff = ["ACCOUNTANT", "HOSPITAL_ADMIN"];

const invoiceReaders = [
  "ACCOUNTANT",
  "HOSPITAL_ADMIN",
  "SUPER_ADMIN",
  "PATIENT",
];

// All routes require authentication and tenant context.
router.use(authUser);
router.use(tenantContext);

router.post(
  "/invoices",
  allowRoles(...billingStaff),
  createInvoiceSchema,
  createInvoice,
);

router.patch(
  "/invoices/:invoiceId/issue",
  allowRoles(...billingStaff),
  invoiceIdParamsSchema,
  issueInvoice,
);

router.get(
  "/invoices",
  allowRoles(...invoiceReaders),
  invoiceListQuerySchema,
  getInvoices,
);

router.get(
  "/invoices/:invoiceId",
  allowRoles(...invoiceReaders),
  invoiceIdParamsSchema,
  getInvoiceById,
);

router.post(
  "/invoices/:invoiceId/payments",
  allowRoles(...paymentStaff),
  invoiceIdParamsSchema,
  createPaymentSchema,
  createPayment,
);

router.get(
  "/payments",
  allowRoles("ACCOUNTANT", "HOSPITAL_ADMIN", "SUPER_ADMIN", "PATIENT"),
  paymentListQuerySchema,
  getPayments,
);

router.post(
  "/payments/:paymentId/refunds",
  allowRoles(...paymentStaff),
  paymentIdParamsSchema,
  createRefundSchema,
  createRefundRequest,
);

export default router;
