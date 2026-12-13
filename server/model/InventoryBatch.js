import mongoose from "mongoose";

const inventoryBatchSchema = new mongoose.Schema(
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

    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
      required: true,
    },

    purchaseOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PurchaseOrder",
      required: true,
    },

    batchNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },

    receivedQuantity: {
      type: Number,
      required: true,
      min: 1,
    },

    availableQuantity: {
      type: Number,
      required: true,
      min: 0,
    },

    expiryDate: {
      type: Date,
      required: true,
    },

    purchasePrice: {
      type: Number,
      required: true,
      min: 0,
    },

    sellingPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: ["ACTIVE", "DEPLETED", "EXPIRED", "RECALLED"],
      default: "ACTIVE",
    },

    receivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    receivedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

inventoryBatchSchema.index(
  { hospitalId: 1, medicineId: 1, batchNumber: 1 },
  { unique: true },
);

inventoryBatchSchema.index({
  hospitalId: 1,
  expiryDate: 1,
  status: 1,
});

inventoryBatchSchema.index({
  hospitalId: 1,
  medicineId: 1,
  availableQuantity: 1,
});

const InventoryBatch = mongoose.model("InventoryBatch", inventoryBatchSchema);

export default InventoryBatch;
