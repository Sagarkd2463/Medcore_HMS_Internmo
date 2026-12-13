import mongoose from "mongoose";

const medicineSchema = new mongoose.Schema(
  {
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },

    name: {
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

    brandName: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },

    category: {
      type: String,
      enum: [
        "ANTIBIOTIC",
        "ANALGESIC",
        "ANTACID",
        "ANTIHISTAMINE",
        "ANTIDIABETIC",
        "CARDIOVASCULAR",
        "VITAMIN",
        "OTHER",
      ],
      required: true,
    },

    strength: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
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

    manufacturer: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },

    unit: {
      type: String,
      enum: [
        "TABLET",
        "CAPSULE",
        "ML",
        "VIAL",
        "BOTTLE",
        "TUBE",
        "PACK",
        "OTHER",
      ],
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

    reorderLevel: {
      type: Number,
      min: 0,
      default: 10,
    },

    requiresPrescription: {
      type: Boolean,
      default: true,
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

medicineSchema.index(
  { hospitalId: 1, name: 1, strength: 1, dosageForm: 1 },
  { unique: true },
);

medicineSchema.index({
  hospitalId: 1,
  category: 1,
  isActive: 1,
});

const Medicine = mongoose.model("Medicine", medicineSchema);

export default Medicine;
