import mongoose from "mongoose";

const stockTransactionSchema = new mongoose.Schema(
  {
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },

    medicineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Medicine",
      required: true,
    },

    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryBatch",
      required: true,
    },

    type: {
      type: String,
      enum: [
        "PURCHASE_RECEIPT",
        "DISPENSE",
        "ADJUSTMENT_IN",
        "ADJUSTMENT_OUT",
        "EXPIRY_WRITE_OFF",
        "RETURN",
      ],
      required: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    referenceModel: {
      type: String,
      enum: ["PurchaseOrder", "DispenseRecord", "InventoryBatch"],
      default: null,
    },

    reason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true },
);

stockTransactionSchema.index({
  hospitalId: 1,
  medicineId: 1,
  createdAt: -1,
});

stockTransactionSchema.index({
  hospitalId: 1,
  batchId: 1,
  createdAt: -1,
});

const StockTransaction = mongoose.model(
  "StockTransaction",
  stockTransactionSchema,
);

export default StockTransaction;
