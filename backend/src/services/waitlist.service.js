import mongoose from 'mongoose';
import Waitlist from '../models/Waitlist.js';
import Event from '../models/Event.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../utils/ApiError.js';

export async function joinEventWaitlist(eventId, userId) {
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw new ApiError(400, 'Invalid event ID', ERROR_CODES.VALIDATION_ERROR);
  }
  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found', ERROR_CODES.NOT_FOUND);
  }
  if (event.availableSeats > 0) {
    throw new ApiError(409, 'Seats are currently available; you can book directly.', ERROR_CODES.CONFLICT);
  }

  const entry = await Waitlist.findOneAndUpdate(
    { user: userId, event: eventId },
    { $setOnInsert: { user: userId, event: eventId } },
    { returnDocument: 'after', upsert: true }
  );
  return entry;
}
