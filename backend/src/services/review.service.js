import mongoose from 'mongoose';
import Review from '../models/Review.js';
import Event from '../models/Event.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../utils/ApiError.js';

async function recomputeEventRating(eventId) {
  const stats = await Review.aggregate([
    { $match: { event: new mongoose.Types.ObjectId(eventId) } },
    {
      $group: {
        _id: '$event',
        averageRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 }
      }
    }
  ]);

  const avg = stats[0] ? Math.round(stats[0].averageRating * 10) / 10 : 0;
  const count = stats[0] ? stats[0].reviewCount : 0;

  await Event.findByIdAndUpdate(eventId, {
    averageRating: avg,
    reviewCount: count
  });

  return { averageRating: avg, reviewCount: count };
}

export async function getEventReviews(eventId) {
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw new ApiError(400, 'Invalid event ID', ERROR_CODES.VALIDATION_ERROR);
  }
  const [reviews, event] = await Promise.all([
    Review.find({ event: eventId })
      .populate('user', 'name avatarUrl')
      .sort({ createdAt: -1 })
      .lean(),
    Event.findById(eventId).select('averageRating reviewCount').lean()
  ]);

  if (!event) {
    throw new ApiError(404, 'Event not found', ERROR_CODES.NOT_FOUND);
  }

  return {
    reviews,
    averageRating: event.averageRating || 0,
    reviewCount: event.reviewCount || 0
  };
}

export async function submitEventReview(eventId, userId, { rating, title, comment }) {
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw new ApiError(400, 'Invalid event ID', ERROR_CODES.VALIDATION_ERROR);
  }
  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found', ERROR_CODES.NOT_FOUND);
  }

  const review = await Review.findOneAndUpdate(
    { user: userId, event: eventId },
    { $set: { rating, title: title || '', comment } },
    { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate('user', 'name avatarUrl');

  const stats = await recomputeEventRating(eventId);
  return { review, ...stats };
}
