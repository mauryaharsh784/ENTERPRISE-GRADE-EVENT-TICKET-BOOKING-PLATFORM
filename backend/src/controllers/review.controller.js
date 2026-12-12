import * as reviewService from '../services/review.service.js';
import * as waitlistService from '../services/waitlist.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getEventReviews = asyncHandler(async (req, res) => {
  const data = await reviewService.getEventReviews(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Reviews fetched successfully',
    data
  });
});

export const submitEventReview = asyncHandler(async (req, res) => {
  const data = await reviewService.submitEventReview(req.params.id, req.user._id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Review submitted successfully',
    data
  });
});

export const joinWaitlist = asyncHandler(async (req, res) => {
  const entry = await waitlistService.joinEventWaitlist(req.params.id, req.user._id);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Added to event waitlist',
    data: entry
  });
});
