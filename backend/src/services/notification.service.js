import Notification from '../models/Notification.js';

export async function createNotification({ userId, type, title, message, link = '', metadata = {} }, session = null) {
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
