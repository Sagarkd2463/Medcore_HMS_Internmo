import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },

    invoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Invoice",
      required: true,
      index: true,
    },

    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },

    paymentNumber: {
      type: String,
      required: true,
      trim: true,
    },

    amountPrice: {
      type: Number,
      required: true,
      min: 1,
    },

    method: {
      type: String,
      enum: ["CASH", "CARD", "UPI", "BANK_TRANSFER", "RAZORPAY"],
      required: true,
    },

    status: {
      type: String,
      enum: ["PENDING", "SUCCESS", "FAILED", "PARTIALLY_REFUNDED", "REFUNDED"],
      default: "PENDING",
      index: true,
    },

    transactionReference: {
      type: String,
      trim: true,
      default: undefined,
    },

    provider: {
      type: String,
      enum: ["MANUAL", "RAZORPAY"],
      default: "MANUAL",
    },

    providerOrderId: {
      type: String,
      default: null,
    },

    providerPaymentId: {
      type: String,
      default: null,
    },

    idempotencyKey: {
      type: String,
      required: true,
      trim: true,
    },

    refundRequestedPrice: {
      type: Number,
      default: 0,
      min: 0,
    },

    refundedAmountPrice: {
      type: Number,
      default: 0,
      min: 0,
    },

    receivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    paidAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

paymentSchema.index({ hospitalId: 1, paymentNumber: 1 }, { unique: true });

paymentSchema.index({ hospitalId: 1, idempotencyKey: 1 }, { unique: true });

paymentSchema.index(
  { hospitalId: 1, transactionReference: 1 },
  {
    unique: true,
    partialFilterExpression: {
      transactionReference: { $type: "string" },
    },
  },
);

paymentSchema.index({
  hospitalId: 1,
  invoiceId: 1,
  createdAt: -1,
});

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
