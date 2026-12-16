import {
  getNotificationsService,
  getUnreadNotificationCountService,
  markNotificationReadService,
  markAllNotificationsReadService,
  getNotificationPreferencesService,
  updateNotificationPreferencesService,
} from "../services/notificationService.js";

// Get notifications
export const getNotifications = async (req, res) => {
  const result = await getNotificationsService({
    hospitalId: req.hospitalId,
    userId: req.user._id,
    query: req.validatedQuery,
  });

  res.status(200).json({
    success: true,
    message: "Notifications fetched successfully",
    data: result.notifications,
    pagination: result.pagination,
    unreadCount: result.unreadCount,
  });
};

// Get unread count
export const getUnreadCount = async (req, res) => {
  const count = await getUnreadNotificationCountService({
    hospitalId: req.hospitalId,
    userId: req.user._id,
  });

  res.status(200).json({
    success: true,
    message: "Unread notification count fetched",
    data: {
      unreadCount: count,
    },
  });
};

// Mark one notification as read
export const markNotificationRead = async (req, res) => {
  const notification = await markNotificationReadService({
    hospitalId: req.hospitalId,
    userId: req.user._id,
    notificationId: req.validatedParams.notificationId,
  });

  res.status(200).json({
    success: true,
    message: "Notification marked as read",
    data: notification,
  });
};

// Mark all notifications as read
export const markAllNotificationsRead = async (req, res) => {
  const result = await markAllNotificationsReadService({
    hospitalId: req.hospitalId,
    userId: req.user._id,
  });

  res.status(200).json({
    success: true,
    message: "All notifications marked as read",
    data: result,
  });
};

// Get notification preferences
export const getNotificationPreferences = async (req, res) => {
  const preferences = await getNotificationPreferencesService({
    hospitalId: req.hospitalId,
    userId: req.user._id,
  });

  res.status(200).json({
    success: true,
    message: "Notification preferences fetched",
    data: preferences,
  });
};

// Update notification preferences
export const updateNotificationPreferences = async (req, res) => {
  const preferences = await updateNotificationPreferencesService({
    hospitalId: req.hospitalId,
    userId: req.user._id,
    data: req.validatedBody,
  });

  res.status(200).json({
    success: true,
    message: "Notification preferences updated",
    data: preferences,
  });
};
