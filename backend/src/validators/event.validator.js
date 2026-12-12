import { z } from 'zod';
import { EVENT_STATUS } from '../constants/statuses.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const SAFE_LOCAL_UPLOAD_PATH_REGEX = /^\/uploads\/[a-zA-Z0-9][a-zA-Z0-9_-]*\.(?:jpe?g|png|webp|avif)$/i;

export function isSafeBannerUrl(val) {
  if (!val) return true;
  if (val.includes('..') || val.startsWith('//')) {
    return false;
  }
  if (SAFE_LOCAL_UPLOAD_PATH_REGEX.test(val)) {
    return true;
  }
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const safeBannerUrlSchema = z
  .string()
  .trim()
  .refine(isSafeBannerUrl, {
    message: 'Banner URL must be a valid HTTP/HTTPS URL or generated /uploads image path'
  });

export const createEventSchema = z
  .object({
    eventCode: z.string().trim().min(3, 'Event code is required').max(40),
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(160),
    description: z.string().trim().min(10, 'Description must be at least 10 characters'),
    category: z.string().regex(objectIdRegex, 'Valid category ID is required'),
    venueName: z.string().trim().min(2, 'Venue name is required').max(140),
    venueAddress: z.string().trim().min(4, 'Venue address is required').max(250),
    city: z.string().trim().min(2, 'City is required').max(80),
    state: z.string().trim().min(2, 'State is required').max(80),
    country: z.string().trim().min(2, 'Country is required').max(80),
    latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
    longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    ticketPrice: z.coerce.number().min(0, 'Ticket price cannot be negative'),
    currency: z.string().trim().max(5).optional(),
    totalCapacity: z.coerce.number().int('Capacity must be an integer').min(1, 'Capacity must be at least 1'),
    bannerUrl: safeBannerUrlSchema.optional(),
    status: z.enum(Object.values(EVENT_STATUS)).optional(),
    isFeatured: z.coerce.boolean().optional(),
    isTrending: z.coerce.boolean().optional(),
    tags: z.union([z.array(z.string().trim()), z.string()]).optional()
  })
  .refine((data) => data.endDate > data.startDate, {
    message: 'End date must be after start date',
    path: ['endDate']
  });

export const updateEventSchema = z
  .object({
    eventCode: z.string().trim().min(3).max(40).optional(),
    title: z.string().trim().min(3).max(160).optional(),
    description: z.string().trim().min(10).optional(),
    category: z.string().regex(objectIdRegex, 'Valid category ID is required').optional(),
    venueName: z.string().trim().min(2).max(140).optional(),
    venueAddress: z.string().trim().min(4).max(250).optional(),
    city: z.string().trim().min(2).max(80).optional(),
    state: z.string().trim().min(2).max(80).optional(),
    country: z.string().trim().min(2).max(80).optional(),
    latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
    longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    ticketPrice: z.coerce.number().min(0).optional(),
    bannerUrl: safeBannerUrlSchema.optional(),
    status: z.enum(Object.values(EVENT_STATUS)).optional(),
    isFeatured: z.coerce.boolean().optional(),
    isTrending: z.coerce.boolean().optional(),
    tags: z.union([z.array(z.string().trim()), z.string()]).optional()
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return data.endDate > data.startDate;
      }
      return true;
    },
    { message: 'End date must be after start date', path: ['endDate'] }
  );

export const addSeatsSchema = z.object({
  seats: z.coerce
    .number()
    .int('Seats to add must be an integer')
    .min(1, 'Must add at least 1 seat')
    .max(50000)
});
