import * as userService from '../services/user.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getProfile = asyncHandler(async (req, res) => {
  const user = await userService.getUserProfile(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile fetched successfully',
    data: user
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateUserProfile(req.user._id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile updated successfully',
    data: user
  });
});

export const getRecentlyViewed = asyncHandler(async (req, res) => {
  const events = await userService.getRecentlyViewed(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Recently viewed events fetched',
    data: events
  });
});

export const recordRecentlyViewed = asyncHandler(async (req, res) => {
  const entries = await userService.recordRecentlyViewed(req.user._id, req.params.eventId);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Recently viewed recorded',
    data: entries
  });
});

export const submitOrganizerApplication = asyncHandler(async (req, res) => {
  const application = await userService.submitOrganizerApplication(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Organizer application submitted successfully',
    data: application
  });
});

export const getMyOrganizerApplications = asyncHandler(async (req, res) => {
  const apps = await userService.getMyOrganizerApplications(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Organizer applications fetched',
    data: apps
  });
});
