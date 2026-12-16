import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
      index: true,
    },

    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    type: {
      type: String,
      enum: [
        "APPOINTMENT",
        "APPOINTMENT_REMINDER",
        "LAB_RESULT",
        "PRESCRIPTION",
        "PAYMENT",
        "MEDICAL_RECORD",
        "SYSTEM",
        "SECURITY",
      ],
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    // Store references, not sensitive medical information.
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    channels: {
      inApp: {
        enabled: {
          type: Boolean,
          default: true,
        },

        status: {
          type: String,
          enum: ["DELIVERED", "DISABLED"],
          default: "DELIVERED",
        },
      },

      email: {
        enabled: {
          type: Boolean,
          default: false,
        },

        status: {
          type: String,
          enum: ["PENDING", "SENT", "FAILED", "SKIPPED", "DISABLED"],
          default: "DISABLED",
        },

        sentAt: {
          type: Date,
          default: null,
        },

        error: {
          type: String,
          default: "",
          maxlength: 500,
        },
      },
    },

    readAt: {
      type: Date,
      default: null,
      index: true,
    },

    // Prevent duplicate notifications for the same event.
    dedupeKey: {
      type: String,
      default: undefined,
    },
  },
  { timestamps: true },
);

notificationSchema.index({
  hospitalId: 1,
  recipientId: 1,
  createdAt: -1,
});

notificationSchema.index({
  hospitalId: 1,
  recipientId: 1,
  readAt: 1,
});

notificationSchema.index(
  {
    hospitalId: 1,
    recipientId: 1,
    dedupeKey: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      dedupeKey: { $type: "string" },
    },
  },
);

const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;
