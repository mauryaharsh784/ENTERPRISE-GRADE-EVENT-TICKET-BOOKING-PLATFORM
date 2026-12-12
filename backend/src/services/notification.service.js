import Notification from '../models/Notification.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export async function createNotification(
  { userId, type, title, message, link = '', metadata = {} },
  session = null
) {
  const options = session ? { session } : {};
  const docs = await Notification.create(
    [
      {
        user: userId,
        type,
        title,
        message,
        link,
        metadata
      }
    ],
    options
  );
  return docs[0];
}

export async function getUserNotifications(userId, query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 20, maxLimit: 50 });
  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find({ user: userId }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments({ user: userId }),
    Notification.countDocuments({ user: userId, isRead: false })
  ]);

  return {
    notifications,
    unreadCount,
    meta: buildPaginationMeta({ page, limit, total })
  };
}

export async function markNotificationRead(userId, notificationId) {
  return Notification.findOneAndUpdate(
    { _id: notificationId, user: userId },
    { $set: { isRead: true } },
    { returnDocument: 'after' }
  );
}

export async function markAllNotificationsRead(userId) {
  await Notification.updateMany({ user: userId, isRead: false }, { $set: { isRead: true } });
  return { updated: true };
}
