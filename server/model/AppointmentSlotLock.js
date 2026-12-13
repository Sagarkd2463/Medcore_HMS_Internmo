import mongoose from "mongoose";

const appointmentSlotLockSchema = new mongoose.Schema(
  {
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
    },

    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
    },

    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },

    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },

    // Example: 2026-12-10T09:00
    // Represents one occupied minute in hospital-local time.
    slotKey: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

// A doctor cannot have two appointments during the same minute.
appointmentSlotLockSchema.index(
  {
    hospitalId: 1,
    doctorId: 1,
    slotKey: 1,
  },
  {
    unique: true,
  },
);

// A patient cannot have overlapping appointments.
appointmentSlotLockSchema.index(
  {
    hospitalId: 1,
    patientId: 1,
    slotKey: 1,
  },
  {
    unique: true,
  },
);

// Efficiently release locks when an appointment is cancelled.
appointmentSlotLockSchema.index({
  appointmentId: 1,
});

const AppointmentSlotLock = mongoose.model(
  "AppointmentSlotLock",
  appointmentSlotLockSchema,
);

export default AppointmentSlotLock;
