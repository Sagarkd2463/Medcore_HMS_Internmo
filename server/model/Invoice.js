import mongoose from "mongoose";

const invoiceItemSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["CONSULTATION", "LABORATORY", "PHARMACY", "OTHER"],
      required: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 250,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    discountPrice: {
      type: Number,
      default: 0,
      min: 0,
    },

    taxRateBps: {
      type: Number,
      default: 0,
      min: 0,
      max: 10000,
    },

    subtotalPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    taxableAmountPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    taxAmountPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    sourceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
  },
  { _id: true },
);

const invoiceSchema = new mongoose.Schema(
  {
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },

    invoiceNumber: {
      type: String,
      required: true,
      trim: true,
    },

    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
      index: true,
    },

    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      default: null,
    },

    items: {
      type: [invoiceItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: "Invoice must contain at least one item",
      },
    },

    subtotalPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    discountTotalPrice: {
      type: Number,
      default: 0,
      min: 0,
    },

    taxTotalPrice: {
      type: Number,
      default: 0,
      min: 0,
    },

    grandTotalPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    amountPaidPrice: {
      type: Number,
      default: 0,
      min: 0,
    },

    amountRefundedPrice: {
      type: Number,
      default: 0,
      min: 0,
    },

    status: {
      type: String,
      enum: ["DRAFT", "ISSUED", "PARTIALLY_PAID", "PAID", "VOID", "REFUNDED"],
      default: "DRAFT",
      index: true,
    },

    dueDate: {
      type: Date,
      default: null,
    },

    issuedAt: {
      type: Date,
      default: null,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    voidedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    voidReason: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true },
);

invoiceSchema.index({ hospitalId: 1, invoiceNumber: 1 }, { unique: true });

invoiceSchema.index({
  hospitalId: 1,
  patientId: 1,
  createdAt: -1,
});

invoiceSchema.index({
  hospitalId: 1,
  status: 1,
  createdAt: -1,
});

const Invoice = mongoose.model("Invoice", invoiceSchema);

export default Invoice;
