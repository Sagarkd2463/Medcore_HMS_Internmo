import mongoose from "mongoose";
import Invoice from "../model/Invoice.js";
import Payment from "../model/Payment.js";
import Refund from "../model/Refund.js";
import {
  calculateInvoiceTotals,
  calculateItem,
  generateNumber,
  getPatientForUser,
  validateInvoiceReferences,
} from "../utils/helper.js";

// Create invoice
export const createInvoiceService = async ({ hospitalId, userId, data }) => {
  await validateInvoiceReferences({
    hospitalId,
    patientId: data.patientId,
    appointmentId: data.appointmentId,
  });

  const items = data.items.map(calculateItem);

  const totals = calculateInvoiceTotals(items);

  if (totals.grandTotalPrice <= 0) {
    throw new Error("Invoice total must be greater than zero");
  }

  const invoice = await Invoice.create({
    hospitalId,

    invoiceNumber: generateNumber("INV"),

    patientId: data.patientId,

    appointmentId: data.appointmentId || null,

    items,

    ...totals,

    status: "DRAFT",

    dueDate: data.dueDate || null,

    createdBy: userId,
  });

  return invoice;
};

// Issue invoice
export const issueInvoiceService = async ({ hospitalId, invoiceId }) => {
  const invoice = await Invoice.findOne({
    _id: invoiceId,
    hospitalId,
  });

  if (!invoice) {
    throw new Error("Invoice not found");
  }

  if (invoice.status !== "DRAFT") {
    throw new Error("Only draft invoices can be issued");
  }

  if (invoice.grandTotalPrice <= 0) {
    throw new Error("Invalid invoice amount");
  }

  invoice.status = "ISSUED";
  invoice.issuedAt = new Date();

  await invoice.save();

  return invoice;
};

// Get invoice list
export const getInvoicesService = async ({
  hospitalId,
  userId,
  role,
  query,
}) => {
  const { page, limit, status, patientId } = query;

  const filter = { hospitalId };

  if (role === "PATIENT") {
    const patient = await getPatientForUser(userId, hospitalId);

    filter.patientId = patient._id;

    // Patients must not see draft invoices.
    filter.status = {
      $in: ["ISSUED", "PARTIALLY_PAID", "PAID", "REFUNDED"],
    };
  } else {
    if (status) filter.status = status;
    if (patientId) filter.patientId = patientId;
  }

  const skip = (page - 1) * limit;

  const [invoices, total] = await Promise.all([
    Invoice.find(filter)
      .populate("patientId", "patientCode")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    Invoice.countDocuments(filter),
  ]);

  return {
    invoices,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get invoice by ID
export const getInvoiceByIdService = async ({
  hospitalId,
  invoiceId,
  userId,
  role,
}) => {
  const filter = {
    _id: invoiceId,
    hospitalId,
  };

  if (role === "PATIENT") {
    const patient = await getPatientForUser(userId, hospitalId);

    filter.patientId = patient._id;

    filter.status = {
      $in: ["ISSUED", "PARTIALLY_PAID", "PAID", "REFUNDED"],
    };
  }

  const invoice = await Invoice.findOne(filter)
    .populate("patientId", "patientCode")
    .populate("createdBy", "name email");

  if (!invoice) {
    throw new Error("Invoice not found");
  }

  return invoice;
};

// Record a manual payment
export const createPaymentService = async ({
  hospitalId,
  invoiceId,
  userId,
  data,
}) => {
  const session = await mongoose.startSession();

  let result;

  try {
    await session.withTransaction(async () => {
      // Check for an existing request.
      const existingPayment = await Payment.findOne({
        hospitalId,
        idempotencyKey: data.idempotencyKey,
      }).session(session);

      if (existingPayment) {
        if (existingPayment.invoiceId.toString() !== invoiceId.toString()) {
          throw new Error("Idempotency key already used for another invoice");
        }

        result = existingPayment;
        return;
      }

      const invoice = await Invoice.findOne({
        _id: invoiceId,
        hospitalId,
      }).session(session);

      if (!invoice) {
        throw new Error("Invoice not found");
      }

      if (!["ISSUED", "PARTIALLY_PAID"].includes(invoice.status)) {
        throw new Error("Invoice is not available for payment");
      }

      const balanceDue = invoice.grandTotalPrice - invoice.amountPaidPrice;

      if (data.amountPrice > balanceDue) {
        throw new Error("Payment exceeds outstanding invoice amount");
      }

      // This endpoint records payments already received manually.
      // Razorpay payments must use verified gateway callbacks.
      const payment = new Payment({
        hospitalId,

        invoiceId,

        patientId: invoice.patientId,

        paymentNumber: generateNumber("PAY"),

        amountPaise: data.amountPaise,

        method: data.method,

        status: "SUCCESS",

        provider: "MANUAL",

        transactionReference: data.transactionReference || undefined,

        idempotencyKey: data.idempotencyKey,

        receivedBy: userId,

        paidAt: new Date(),
      });

      await payment.save({ session });

      invoice.amountPaidPrice += data.amountPrice;

      invoice.status =
        invoice.amountPaidPrice === invoice.grandTotalPrice
          ? "PAID"
          : "PARTIALLY_PAID";

      await invoice.save({ session });

      result = payment;
    });

    return result;
  } finally {
    await session.endSession();
  }
};

// Get payment history
export const getPaymentsService = async ({
  hospitalId,
  userId,
  role,
  query,
}) => {
  const { page, limit, invoiceId, patientId, status } = query;

  const filter = { hospitalId };

  if (role === "PATIENT") {
    const patient = await getPatientForUser(userId, hospitalId);

    filter.patientId = patient._id;
  } else {
    if (patientId) filter.patientId = patientId;
  }

  if (invoiceId) filter.invoiceId = invoiceId;
  if (status) filter.status = status;

  const skip = (page - 1) * limit;

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .populate("invoiceId", "invoiceNumber grandTotalPaise")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    Payment.countDocuments(filter),
  ]);

  return {
    payments,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Create a refund request
export const createRefundRequestService = async ({
  hospitalId,
  paymentId,
  userId,
  amountPrice,
  reason,
}) => {
  const session = await mongoose.startSession();

  let result;

  try {
    await session.withTransaction(async () => {
      const payment = await Payment.findOne({
        _id: paymentId,
        hospitalId,
      }).session(session);

      if (!payment) {
        throw new Error("Payment not found");
      }

      if (!["SUCCESS", "PARTIALLY_REFUNDED"].includes(payment.status)) {
        throw new Error("Only successful payments can be refunded");
      }

      const refundableAmount =
        payment.amountPrice -
        payment.refundedAmountPrice -
        payment.refundRequestedPrice;

      if (amountPrice > refundableAmount) {
        throw new Error("Refund exceeds refundable amount");
      }

      payment.refundRequestedPrice += amountPrice;

      await payment.save({ session });

      const refund = new Refund({
        hospitalId,

        paymentId: payment._id,

        invoiceId: payment.invoiceId,

        amountPrice,

        reason,

        status: "REQUESTED",

        requestedBy: userId,
      });

      await refund.save({ session });

      result = refund;
    });

    return result;
  } finally {
    await session.endSession();
  }
};
