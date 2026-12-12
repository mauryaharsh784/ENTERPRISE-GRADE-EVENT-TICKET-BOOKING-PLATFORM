import mongoose from 'mongoose';
import Wishlist from '../models/Wishlist.js';
import Event from '../models/Event.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../utils/ApiError.js';

export async function getUserWishlist(userId) {
  const items = await Wishlist.find({ user: userId })
    .populate({
      path: 'event',
      populate: { path: 'category', select: 'name slug color icon' }
    })
    .sort({ createdAt: -1 })
    .lean();

  return items.filter((item) => item.event !== null);
}

export async function toggleWishlist(userId, eventId) {
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw new ApiError(400, 'Invalid event ID', ERROR_CODES.VALIDATION_ERROR);
  }
  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found', ERROR_CODES.NOT_FOUND);
  }

  const existing = await Wishlist.findOne({ user: userId, event: eventId });
  if (existing) {
    await Wishlist.deleteOne({ _id: existing._id });
    return { wishlisted: false, eventId };
  }

  await Wishlist.create({ user: userId, event: eventId });
  return { wishlisted: true, eventId };
}

export async function removeFromWishlist(userId, eventId) {
  await Wishlist.deleteOne({ user: userId, event: eventId });
  return { wishlisted: false, eventId };
}
