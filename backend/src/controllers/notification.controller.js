import * as notificationService from '../services/notification.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getNotifications = asyncHandler(async (req, res) => {
  const { notifications, unreadCount, meta } = await notificationService.getUserNotifications(
    req.user._id,
    req.query
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Notifications fetched successfully',
    data: { notifications, unreadCount },
    meta
  });
});

export const markRead = asyncHandler(async (req, res) => {
  const updated = await notificationService.markNotificationRead(req.user._id, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Notification marked as read',
    data: updated
  });
});

export const markAllRead = asyncHandler(async (req, res) => {
  await notificationService.markAllNotificationsRead(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'All notifications marked as read'
  });
});
