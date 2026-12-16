import express from "express";

import {
  getNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
  getNotificationPreferences,
  updateNotificationPreferences,
} from "../controller/notificationController.js";

import { authUser } from "../middleware/authMiddleware.js";
import { tenantContext } from "../middleware/tenantMiddleware.js";

import {
  notificationIdParamsSchema,
  notificationListQuerySchema,
  notificationPreferenceSchema,
} from "../validations/notificationValidation.js";

const router = express.Router();

router.use(authUser);
router.use(tenantContext);

// Get all notifications
router.get("/", notificationListQuerySchema, getNotifications);

// Get unread notification count
router.get("/unread-count", getUnreadCount);

// Mark all notifications as read
router.patch("/read-all", markAllNotificationsRead);

// Mark one notification as read
router.patch(
  "/:notificationId/read",
  notificationIdParamsSchema,
  markNotificationRead,
);

// Get notification preferences
router.get("/preferences", getNotificationPreferences);

// Update notification preferences
router.patch(
  "/preferences",
  notificationPreferenceSchema,
  updateNotificationPreferences,
);

export default router;
