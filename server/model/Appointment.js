import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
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

    // Hospital-local calendar date: YYYY-MM-DD
    appointmentDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },

    startTime: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):([0-5]\d)$/,
    },

    endTime: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):([0-5]\d)$/,
    },

    slotDurationMinutes: {
      type: Number,
      required: true,
      min: 5,
    },

    appointmentType: {
      type: String,
      enum: ["IN_PERSON", "VIDEO"],
      default: "IN_PERSON",
    },

    reason: {
      type: String,
      default: "",
      maxlength: 1000,
      trim: true,
    },

    status: {
      type: String,
      enum: [
        "BOOKED",
        "CONFIRMED",
        "CHECKED_IN",
        "IN_CONSULTATION",
        "COMPLETED",
        "CANCELLED",
        "NO_SHOW",
      ],
      default: "BOOKED",
    },

    cancellationReason: {
      type: String,
      default: "",
      maxlength: 500,
      trim: true,
    },

    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

// Hospital appointment listing
appointmentSchema.index({
  hospitalId: 1,
  appointmentDate: 1,
  status: 1,
});

// Doctor appointment listing
appointmentSchema.index({
  hospitalId: 1,
  doctorId: 1,
  appointmentDate: 1,
  startTime: 1,
});

// Patient appointment listing
appointmentSchema.index({
  hospitalId: 1,
  patientId: 1,
  appointmentDate: 1,
});

const Appointment = mongoose.model("Appointment", appointmentSchema);

export default Appointment;
