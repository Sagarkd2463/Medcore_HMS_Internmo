import mongoose from "mongoose";

const prescriptionItemSchema = new mongoose.Schema(
  {
    medicineName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    genericName: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },

    strength: {
      type: String,
      trim: true,
      maxlength: 50,
      default: "",
    },

    dosageForm: {
      type: String,
      enum: [
        "TABLET",
        "CAPSULE",
        "SYRUP",
        "INJECTION",
        "CREAM",
        "DROPS",
        "INHALER",
        "OTHER",
      ],
      required: true,
    },

    dose: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    route: {
      type: String,
      enum: [
        "ORAL",
        "TOPICAL",
        "INHALATION",
        "INJECTION",
        "OPHTHALMIC",
        "OTIC",
        "OTHER",
      ],
      required: true,
    },

    frequency: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    durationDays: {
      type: Number,
      required: true,
      min: 1,
      max: 365,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    instructions: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    refillsAllowed: {
      type: Number,
      min: 0,
      max: 12,
      default: 0,
    },

    refillsUsed: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  { _id: true },
);

const prescriptionSchema = new mongoose.Schema(
  {
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },

    medicalRecordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MedicalRecord",
      required: true,
    },

    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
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

    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      required: true,
    },

    prescriptionNumber: {
      type: String,
      required: true,
      trim: true,
    },

    items: {
      type: [prescriptionItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: "At least one medicine is required",
      },
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    validUntil: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: ["DRAFT", "ISSUED", "CANCELLED"],
      default: "DRAFT",
      index: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    signedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    signedAt: {
      type: Date,
      default: null,
    },

    issuedAt: {
      type: Date,
      default: null,
    },

    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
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
  },
  { timestamps: true },
);

// One prescription per medical record.
prescriptionSchema.index(
  { hospitalId: 1, medicalRecordId: 1 },
  { unique: true },
);

prescriptionSchema.index({
  hospitalId: 1,
  patientId: 1,
  createdAt: -1,
});

prescriptionSchema.index({
  hospitalId: 1,
  doctorId: 1,
  createdAt: -1,
});

prescriptionSchema.index(
  { hospitalId: 1, prescriptionNumber: 1 },
  { unique: true },
);

const Prescription = mongoose.model("Prescription", prescriptionSchema);

export default Prescription;
