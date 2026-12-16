import Notification from "../model/Notification.js";
import NotificationPreference from "../model/NotificationPreference.js";
import User from "../model/User.js";
import sendEmail from "../utils/sendEmail.js";

// Map notification types to preference fields.
const preferenceTypeMap = {
  APPOINTMENT: "appointment",
  APPOINTMENT_REMINDER: "appointmentReminder",
  LAB_RESULT: "labResult",
  PRESCRIPTION: "prescription",
  PAYMENT: "payment",
  MEDICAL_RECORD: "medicalRecord",
  SYSTEM: "system",
  SECURITY: "security",
};

// Default notification preferences.
const defaultPreferences = {
  channels: {
    inApp: true,
    email: true,
  },

  types: {
    appointment: true,
    appointmentReminder: true,
    labResult: true,
    prescription: true,
    payment: true,
    medicalRecord: true,
    system: true,
    security: true,
  },
};

// Create notification
export const createNotificationService = async ({
  hospitalId,
  recipientId,
  type,
  title,
  message,
  data = {},
  dedupeKey,
}) => {
  const preference = await NotificationPreference.findOne({
    hospitalId,
    userId: recipientId,
  });

  const preferenceKey = preferenceTypeMap[type];

  const typeEnabled = preference?.types?.[preferenceKey] ?? true;

  const inAppEnabled = (preference?.channels?.inApp ?? true) && typeEnabled;

  const emailEnabled = (preference?.channels?.email ?? true) && typeEnabled;

  // No notification channels are enabled.
  if (!inAppEnabled && !emailEnabled) {
    return null;
  }

  let notification;

  try {
    notification = await Notification.create({
      hospitalId,
      recipientId,
      type,
      title,
      message,
      data,

      dedupeKey,

      channels: {
        inApp: {
          enabled: inAppEnabled,
          status: inAppEnabled ? "DELIVERED" : "DISABLED",
        },

        email: {
          enabled: emailEnabled,
          status: emailEnabled ? "PENDING" : "DISABLED",
        },
      },
    });
  } catch (error) {
    // A duplicate event should not create another notification.
    if (error.code === 11000 && dedupeKey) {
      return Notification.findOne({
        hospitalId,
        recipientId,
        dedupeKey,
      });
    }

    throw error;
  }

  // Email delivery is independent of in-app delivery.
  if (emailEnabled) {
    try {
      const user = await User.findById(recipientId).select("name email");

      if (!user?.email) {
        throw new Error("Recipient email is unavailable");
      }

      const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";

      await sendEmail({
        to: user.email,

        subject: `MedCore HMS - ${title}`,

        text: `${message}\n\nPlease sign in to your hospital portal to view more information.\n\n${clientUrl}`,
      });

      notification.channels.email.status = "SENT";

      notification.channels.email.sentAt = new Date();

      notification.channels.email.error = "";
    } catch (error) {
      notification.channels.email.status = "FAILED";

      notification.channels.email.error = error.message.slice(0, 500);
    }

    await notification.save();
  }

  return notification;
};

// Send a notification to multiple users.
export const notifyUsersService = async ({
  hospitalId,
  recipientIds,
  type,
  title,
  message,
  data = {},
  dedupeKeyPrefix,
}) => {
  const uniqueRecipientIds = [...new Set(recipientIds.map(String))];

  const results = await Promise.allSettled(
    uniqueRecipientIds.map((recipientId) =>
      createNotificationService({
        hospitalId,
        recipientId,
        type,
        title,
        message,
        data,

        dedupeKey: dedupeKeyPrefix
          ? `${dedupeKeyPrefix}:${recipientId}`
          : undefined,
      }),
    ),
  );

  return results;
};

// Get notifications
export const getNotificationsService = async ({
  hospitalId,
  userId,
  query,
}) => {
  const { page, limit, unreadOnly, type } = query;

  const filter = {
    hospitalId,
    recipientId: userId,
  };

  if (unreadOnly) {
    filter.readAt = null;
  }

  if (type) {
    filter.type = type;
  }

  const skip = (page - 1) * limit;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),

    Notification.countDocuments(filter),

    Notification.countDocuments({
      hospitalId,
      recipientId: userId,
      readAt: null,
    }),
  ]);

  return {
    notifications,

    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },

    unreadCount,
  };
};

// Get unread notification count
export const getUnreadNotificationCountService = async ({
  hospitalId,
  userId,
}) => {
  return Notification.countDocuments({
    hospitalId,
    recipientId: userId,
    readAt: null,
  });
};

// Mark one notification as read
export const markNotificationReadService = async ({
  hospitalId,
  userId,
  notificationId,
}) => {
  const notification = await Notification.findOneAndUpdate(
    {
      _id: notificationId,
      hospitalId,
      recipientId: userId,
      readAt: null,
    },
    {
      $set: {
        readAt: new Date(),
      },
    },
    {
      returnDocument: "after",
    },
  );

  if (!notification) {
    const existing = await Notification.exists({
      _id: notificationId,
      hospitalId,
      recipientId: userId,
    });

    if (!existing) {
      throw new Error("Notification not found");
    }

    // Already read.
    return Notification.findOne({
      _id: notificationId,
      hospitalId,
      recipientId: userId,
    });
  }

  return notification;
};

// Mark all notifications as read
export const markAllNotificationsReadService = async ({
  hospitalId,
  userId,
}) => {
  const result = await Notification.updateMany(
    {
      hospitalId,
      recipientId: userId,
      readAt: null,
    },
    {
      $set: {
        readAt: new Date(),
      },
    },
  );

  return {
    modifiedCount: result.modifiedCount,
  };
};

// Get notification preferences
export const getNotificationPreferencesService = async ({
  hospitalId,
  userId,
}) => {
  const preference = await NotificationPreference.findOne({
    hospitalId,
    userId,
  }).lean();

  if (!preference) {
    return defaultPreferences;
  }

  return {
    channels: {
      ...defaultPreferences.channels,
      ...preference.channels,
    },

    types: {
      ...defaultPreferences.types,
      ...preference.types,
    },
  };
};

// Update notification preferences
export const updateNotificationPreferencesService = async ({
  hospitalId,
  userId,
  data,
}) => {
  let preference = await NotificationPreference.findOne({
    hospitalId,
    userId,
  });

  if (!preference) {
    preference = new NotificationPreference({
      hospitalId,
      userId,
    });
  }

  if (data.channels) {
    Object.assign(preference.channels, data.channels);
  }

  if (data.types) {
    Object.assign(preference.types, data.types);
  }

  await preference.save();

  return preference;
};

// Appointment booked
export const notifyAppointmentBooked = async ({
  hospitalId,
  recipientIds,
  appointmentId,
  appointmentDate,
  startTime,
}) => {
  return notifyUsersService({
    hospitalId,
    recipientIds,

    type: "APPOINTMENT",

    title: "Appointment Confirmed",

    message: `Your appointment is scheduled for ${appointmentDate} at ${startTime}.`,

    data: {
      resourceType: "APPOINTMENT",
      resourceId: appointmentId,
    },

    dedupeKeyPrefix: `appointment-booked:${appointmentId}`,
  });
};

// Appointment reminder
export const notifyAppointmentReminder = async ({
  hospitalId,
  recipientId,
  appointmentId,
  appointmentDate,
  startTime,
}) => {
  return createNotificationService({
    hospitalId,
    recipientId,

    type: "APPOINTMENT_REMINDER",

    title: "Appointment Reminder",

    message: `Reminder: You have an appointment on ${appointmentDate} at ${startTime}.`,

    data: {
      resourceType: "APPOINTMENT",
      resourceId: appointmentId,
    },

    dedupeKey: `appointment-reminder:${appointmentId}:${recipientId}`,
  });
};

// Lab result available
export const notifyLabResultAvailable = async ({
  hospitalId,
  recipientId,
  labOrderId,
}) => {
  return createNotificationService({
    hospitalId,
    recipientId,

    type: "LAB_RESULT",

    title: "Laboratory Result Available",

    message:
      "A new laboratory result is available. Sign in to your patient portal to view it securely.",

    data: {
      resourceType: "LAB_ORDER",
      resourceId: labOrderId,
    },

    dedupeKey: `lab-result:${labOrderId}:${recipientId}`,
  });
};

// Prescription issued
export const notifyPrescriptionIssued = async ({
  hospitalId,
  recipientId,
  prescriptionId,
}) => {
  return createNotificationService({
    hospitalId,
    recipientId,

    type: "PRESCRIPTION",

    title: "Prescription Issued",

    message:
      "Your doctor has issued a prescription. Sign in to your patient portal to view it.",

    data: {
      resourceType: "PRESCRIPTION",
      resourceId: prescriptionId,
    },

    dedupeKey: `prescription-issued:${prescriptionId}:${recipientId}`,
  });
};

// Payment received
export const notifyPaymentReceived = async ({
  hospitalId,
  recipientId,
  paymentId,
}) => {
  return createNotificationService({
    hospitalId,
    recipientId,

    type: "PAYMENT",

    title: "Payment Received",

    message:
      "Your payment has been recorded successfully. Sign in to your patient portal to view the receipt.",

    data: {
      resourceType: "PAYMENT",
      resourceId: paymentId,
    },

    dedupeKey: `payment-received:${paymentId}:${recipientId}`,
  });
};

// Medical record signed
export const notifyMedicalRecordSigned = async ({
  hospitalId,
  recipientId,
  medicalRecordId,
}) => {
  return createNotificationService({
    hospitalId,
    recipientId,

    type: "MEDICAL_RECORD",

    title: "Medical Record Updated",

    message:
      "A medical record has been finalized and is available in your patient portal.",

    data: {
      resourceType: "MEDICAL_RECORD",
      resourceId: medicalRecordId,
    },

    dedupeKey: `medical-record-signed:${medicalRecordId}:${recipientId}`,
  });
};
