import * as wishlistService from '../services/wishlist.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getWishlist = asyncHandler(async (req, res) => {
  const items = await wishlistService.getUserWishlist(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Wishlist fetched successfully',
    data: items
  });
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const result = await wishlistService.toggleWishlist(req.user._id, req.params.eventId);
  return sendSuccess(res, {
    statusCode: 200,
    message: result.wishlisted ? 'Added to wishlist' : 'Removed from wishlist',
    data: result
  });
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const result = await wishlistService.removeFromWishlist(req.user._id, req.params.eventId);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Removed from wishlist',
    data: result
  });
});
