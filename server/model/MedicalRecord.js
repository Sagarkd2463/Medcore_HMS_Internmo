import mongoose from "mongoose";

const allergySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    reaction: {
      type: String,
      default: "",
      trim: true,
    },

    severity: {
      type: String,
      enum: ["MILD", "MODERATE", "SEVERE", "UNKNOWN"],
      default: "UNKNOWN",
    },
  },
  { _id: false },
);

const medicalHistorySchema = new mongoose.Schema(
  {
    pastMedicalConditions: {
      type: [String],
      default: [],
    },

    surgicalHistory: {
      type: [String],
      default: [],
    },

    familyHistory: {
      type: String,
      default: "",
    },

    socialHistory: {
      type: String,
      default: "",
    },

    allergies: {
      type: [allergySchema],
      default: [],
    },
  },
  { _id: false },
);

const vitalsSchema = new mongoose.Schema(
  {
    heightCm: {
      type: Number,
      min: 0,
      default: null,
    },

    weightKg: {
      type: Number,
      min: 0,
      default: null,
    },

    temperatureC: {
      type: Number,
      min: 25,
      max: 45,
      default: null,
    },

    bloodPressure: {
      systolic: {
        type: Number,
        min: 1,
        max: 300,
        default: null,
      },

      diastolic: {
        type: Number,
        min: 1,
        max: 200,
        default: null,
      },
    },

    pulseBpm: {
      type: Number,
      min: 1,
      max: 300,
      default: null,
    },

    respiratoryRate: {
      type: Number,
      min: 1,
      max: 100,
      default: null,
    },

    oxygenSaturation: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
  },
  { _id: false },
);

const diagnosisSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    code: {
      type: String,
      default: "",
      trim: true,
    },

    type: {
      type: String,
      enum: ["PRIMARY", "SECONDARY"],
      default: "SECONDARY",
    },

    notes: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { _id: false },
);

const medicalRecordSchema = new mongoose.Schema(
  {
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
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

    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
    },

    visitDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },

    chiefComplaint: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    historyOfPresentIllness: {
      type: String,
      default: "",
      maxlength: 3000,
      trim: true,
    },

    medicalHistory: {
      type: medicalHistorySchema,
      default: () => ({}),
    },

    vitals: {
      type: vitalsSchema,
      default: () => ({}),
    },

    physicalExamination: {
      type: String,
      default: "",
      maxlength: 5000,
      trim: true,
    },

    diagnoses: {
      type: [diagnosisSchema],
      default: [],
    },

    clinicalAssessment: {
      type: String,
      default: "",
      maxlength: 5000,
      trim: true,
    },

    treatmentPlan: {
      type: String,
      default: "",
      maxlength: 5000,
      trim: true,
    },

    followUpDate: {
      type: String,
      default: null,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },

    status: {
      type: String,
      enum: ["DRAFT", "SIGNED"],
      default: "DRAFT",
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
  },
  {
    timestamps: true,
  },
);

// One original EMR per appointment.
medicalRecordSchema.index(
  {
    hospitalId: 1,
    appointmentId: 1,
  },
  {
    unique: true,
  },
);

medicalRecordSchema.index({
  hospitalId: 1,
  patientId: 1,
  visitDate: -1,
});

medicalRecordSchema.index({
  hospitalId: 1,
  doctorId: 1,
  visitDate: -1,
});

const MedicalRecord = mongoose.model("MedicalRecord", medicalRecordSchema);

export default MedicalRecord;
