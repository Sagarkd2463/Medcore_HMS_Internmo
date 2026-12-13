import mongoose from "mongoose";

const labSampleSchema = new mongoose.Schema(
  {
    sampleCode: {
      type: String,
      default: null,
    },

    collectedAt: {
      type: Date,
      default: null,
    },

    collectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  { _id: false },
);

const labResultSchema = new mongoose.Schema(
  {
    resultValue: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    unit: {
      type: String,
      trim: true,
      maxlength: 40,
      default: "",
    },

    referenceRange: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    interpretation: {
      type: String,
      enum: ["NORMAL", "LOW", "HIGH", "ABNORMAL", "CRITICAL", "NOT_APPLICABLE"],
      default: "NOT_APPLICABLE",
    },

    remarks: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    reportText: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: "",
    },

    enteredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    enteredAt: {
      type: Date,
      default: null,
    },

    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    verifiedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false },
);

const labOrderItemSchema = new mongoose.Schema(
  {
    labTestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LabTest",
      required: true,
    },

    testCode: {
      type: String,
      required: true,
    },

    testName: {
      type: String,
      required: true,
    },

    category: {
      type: String,
      required: true,
    },

    specimenType: {
      type: String,
      required: true,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: [
        "PENDING",
        "SAMPLE_COLLECTED",
        "PROCESSING",
        "COMPLETED",
        "VERIFIED",
        "CANCELLED",
      ],
      default: "PENDING",
    },

    sample: {
      type: labSampleSchema,
      default: () => ({}),
    },

    result: {
      type: labResultSchema,
      default: () => ({}),
    },
  },
  { timestamps: true },
);

const labOrderSchema = new mongoose.Schema(
  {
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },

    orderNumber: {
      type: String,
      required: true,
      trim: true,
    },

    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
    },

    medicalRecordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MedicalRecord",
      default: null,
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

    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: true,
    },

    orderedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    priority: {
      type: String,
      enum: ["ROUTINE", "URGENT", "STAT"],
      default: "ROUTINE",
    },

    clinicalNotes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    items: {
      type: [labOrderItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: "At least one laboratory test is required",
      },
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: [
        "ORDERED",
        "SAMPLE_COLLECTED",
        "PROCESSING",
        "PARTIALLY_COMPLETED",
        "COMPLETED",
        "VERIFIED",
        "CANCELLED",
      ],
      default: "ORDERED",
      index: true,
    },

    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
  },
);

labOrderSchema.index({ hospitalId: 1, orderNumber: 1 }, { unique: true });

labOrderSchema.index({
  hospitalId: 1,
  patientId: 1,
  createdAt: -1,
});

labOrderSchema.index({
  hospitalId: 1,
  doctorId: 1,
  createdAt: -1,
});

const LabOrder = mongoose.model("LabOrder", labOrderSchema);

export default LabOrder;
