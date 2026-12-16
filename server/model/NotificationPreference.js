import mongoose from "mongoose";

const notificationPreferenceSchema = new mongoose.Schema(
  {
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    channels: {
      inApp: {
        type: Boolean,
        default: true,
      },

      email: {
        type: Boolean,
        default: true,
      },
    },

    types: {
      appointment: {
        type: Boolean,
        default: true,
      },

      appointmentReminder: {
        type: Boolean,
        default: true,
      },

      labResult: {
        type: Boolean,
        default: true,
      },

      prescription: {
        type: Boolean,
        default: true,
      },

      payment: {
        type: Boolean,
        default: true,
      },

      medicalRecord: {
        type: Boolean,
        default: true,
      },

      system: {
        type: Boolean,
        default: true,
      },

      security: {
        type: Boolean,
        default: true,
      },
    },
  },
  { timestamps: true },
);

notificationPreferenceSchema.index(
  { hospitalId: 1, userId: 1 },
  { unique: true },
);

const NotificationPreference = mongoose.model(
  "NotificationPreference",
  notificationPreferenceSchema,
);

export default NotificationPreference;
