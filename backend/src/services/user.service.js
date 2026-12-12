import mongoose from 'mongoose';
import User from '../models/User.js';
import Event from '../models/Event.js';
import OrganizerApplication from '../models/OrganizerApplication.js';
import { ORGANIZER_APPLICATION_STATUS, ROLES } from '../constants/roles.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../utils/ApiError.js';

export async function getUserProfile(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found', ERROR_CODES.NOT_FOUND);
  }
  return user.toJSON();
}

export async function updateUserProfile(userId, updates) {
  const allowed = {};
  if (updates.name !== undefined) allowed.name = updates.name;
  if (updates.phone !== undefined) allowed.phone = updates.phone;
  if (updates.bio !== undefined) allowed.bio = updates.bio;
  if (updates.avatarUrl !== undefined) allowed.avatarUrl = updates.avatarUrl;
  if (updates.organizationName !== undefined) allowed.organizationName = updates.organizationName;
  if (updates.notificationPreferences !== undefined) {
    allowed.notificationPreferences = updates.notificationPreferences;
  }

  const user = await User.findByIdAndUpdate(userId, { $set: allowed }, { returnDocument: 'after', runValidators: true });
  if (!user) {
    throw new ApiError(404, 'User not found', ERROR_CODES.NOT_FOUND);
  }
  return user.toJSON();
}

export async function recordRecentlyViewed(userId, eventId) {
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw new ApiError(400, 'Invalid event ID', ERROR_CODES.VALIDATION_ERROR);
  }
  const eventExists = await Event.exists({ _id: eventId });
  if (!eventExists) {
    throw new ApiError(404, 'Event not found', ERROR_CODES.NOT_FOUND);
  }

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(404, 'User not found', ERROR_CODES.NOT_FOUND);
    }

    const filtered = (user.recentlyViewedEvents || []).filter(
      (entry) => entry.event.toString() !== eventId.toString()
    );
    filtered.unshift({ event: eventId, viewedAt: new Date() });
    user.recentlyViewedEvents = filtered.slice(0, 12);

    try {
      await user.save();
      await Event.findByIdAndUpdate(eventId, { $inc: { viewCount: 1 } });
      return user.recentlyViewedEvents;
    } catch (error) {
      if (error?.name === 'VersionError' && attempt < 3) {
        continue;
      }
      throw error;
    }
  }
}

export async function getRecentlyViewed(userId) {
  const user = await User.findById(userId).populate({
    path: 'recentlyViewedEvents.event',
    populate: { path: 'category', select: 'name slug color' }
  });
  if (!user) {
    throw new ApiError(404, 'User not found', ERROR_CODES.NOT_FOUND);
  }

  return (user.recentlyViewedEvents || [])
    .filter((item) => item.event !== null)
    .map((item) => ({
      viewedAt: item.viewedAt,
      event: item.event
    }));
}

export async function submitOrganizerApplication(user, payload) {
  if (user.role === ROLES.ORGANIZER || user.role === ROLES.ADMIN) {
    throw new ApiError(409, 'You already have organizer or admin privileges', ERROR_CODES.CONFLICT);
  }

  const pending = await OrganizerApplication.findOne({
    user: user._id,
    status: ORGANIZER_APPLICATION_STATUS.PENDING
  });
  if (pending) {
    throw new ApiError(
      409,
      'You already have a pending organizer application',
      ERROR_CODES.CONFLICT
    );
  }

  return OrganizerApplication.create({
    user: user._id,
    ...payload
  });
}

export async function getMyOrganizerApplications(userId) {
  return OrganizerApplication.find({ user: userId }).sort({ createdAt: -1 }).lean();
}
