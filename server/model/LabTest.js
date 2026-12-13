import mongoose from "mongoose";

const labTestSchema = new mongoose.Schema(
  {
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },

    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 30,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    category: {
      type: String,
      enum: [
        "HEMATOLOGY",
        "BIOCHEMISTRY",
        "MICROBIOLOGY",
        "PATHOLOGY",
        "IMMUNOLOGY",
        "OTHER",
      ],
      required: true,
    },

    specimenType: {
      type: String,
      enum: ["BLOOD", "URINE", "STOOL", "SWAB", "SPUTUM", "TISSUE", "OTHER"],
      required: true,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    preparationInstructions: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    turnaroundHours: {
      type: Number,
      min: 1,
      max: 720,
      default: 24,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    isDeleted: {
      type: Boolean,
      default: false,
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
  },
  { timestamps: true },
);

labTestSchema.index({ hospitalId: 1, code: 1 }, { unique: true });

labTestSchema.index({
  hospitalId: 1,
  category: 1,
  isActive: 1,
});

labTestSchema.index({
  hospitalId: 1,
  name: 1,
});

const LabTest = mongoose.model("LabTest", labTestSchema);

export default LabTest;
