import * as eventService from '../services/event.service.js';
import { persistBannerFile } from '../middleware/upload.middleware.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getEvents = asyncHandler(async (req, res) => {
  const { events, meta } = await eventService.listAndSearchEvents(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Events fetched successfully',
    data: events,
    meta
  });
});

export const searchEvents = asyncHandler(async (req, res) => {
  const { events, meta } = await eventService.listAndSearchEvents(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Event search results',
    data: events,
    meta
  });
});

export const getFeaturedEvents = asyncHandler(async (req, res) => {
  const limit = Math.min(Number.parseInt(req.query.limit || '6', 10) || 6, 24);
  const events = await eventService.getFeaturedEvents(limit);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Featured events fetched successfully',
    data: events
  });
});

export const getTrendingEvents = asyncHandler(async (req, res) => {
  const limit = Math.min(Number.parseInt(req.query.limit || '6', 10) || 6, 24);
  const events = await eventService.getTrendingEvents(limit);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Trending events fetched successfully',
    data: events
  });
});

export const getPublicStats = asyncHandler(async (_req, res) => {
  const stats = await eventService.getPublicDiscoveryStats();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Platform discovery statistics fetched successfully',
    data: stats
  });
});

export const getEventById = asyncHandler(async (req, res) => {
  const event = await eventService.getEventById(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Event fetched successfully',
    data: event
  });
});

export const getSimilarEvents = asyncHandler(async (req, res) => {
  const events = await eventService.getSimilarEvents(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Similar events fetched successfully',
    data: events
  });
});

export const createEvent = asyncHandler(async (req, res) => {
  const bannerResult = await persistBannerFile(req.file);
  const event = await eventService.createEvent(req.body, req.user, bannerResult);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Event created successfully',
    data: event
  });
});

export const updateEvent = asyncHandler(async (req, res) => {
  const bannerResult = await persistBannerFile(req.file);
  const event = await eventService.updateEvent(req.params.id, req.body, req.user, bannerResult);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Event updated successfully',
    data: event
  });
});

export const deleteEvent = asyncHandler(async (req, res) => {
  const result = await eventService.deleteEvent(req.params.id, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Event deleted successfully',
    data: result
  });
});

export const addSeats = asyncHandler(async (req, res) => {
  const event = await eventService.addSeatsToEvent(req.params.id, req.body.seats, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Seats added successfully',
    data: event
  });
});
