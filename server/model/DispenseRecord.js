import mongoose from "mongoose";

const batchAllocationSchema = new mongoose.Schema(
  {
    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryBatch",
      required: true,
    },

    batchNumber: {
      type: String,
      required: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    sellingPrice: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false },
);

const dispensedItemSchema = new mongoose.Schema(
  {
    prescriptionItemId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    medicineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Medicine",
      required: true,
    },

    medicineName: {
      type: String,
      required: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    allocations: {
      type: [batchAllocationSchema],
      required: true,
    },

    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: true },
);

const dispenseRecordSchema = new mongoose.Schema(
  {
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },

    dispenseNumber: {
      type: String,
      required: true,
    },

    prescriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Prescription",
      required: true,
    },

    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },

    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },

    pharmacistId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    items: {
      type: [dispensedItemSchema],
      required: true,
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: ["DISPENSED", "REVERSED"],
      default: "DISPENSED",
    },

    dispensedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

dispenseRecordSchema.index(
  { hospitalId: 1, dispenseNumber: 1 },
  { unique: true },
);

dispenseRecordSchema.index({
  hospitalId: 1,
  prescriptionId: 1,
  createdAt: -1,
});

dispenseRecordSchema.index({
  hospitalId: 1,
  patientId: 1,
  createdAt: -1,
});

const DispenseRecord = mongoose.model("DispenseRecord", dispenseRecordSchema);

export default DispenseRecord;
