import Coupon from '../models/Coupon.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../utils/ApiError.js';

export async function validateAndCalculateCoupon({ code, eventId, subtotalAmount }) {
  if (!code) {
    return { coupon: null, discountAmount: 0 };
  }

  const normalized = code.toUpperCase().trim();
  const now = new Date();
  const coupon = await Coupon.findOne({ code: normalized, isActive: true });

  if (!coupon) {
    throw new ApiError(400, 'Invalid or inactive promo code', ERROR_CODES.VALIDATION_ERROR);
  }
  if (coupon.validFrom && coupon.validFrom > now) {
    throw new ApiError(400, 'Promo code is not active yet', ERROR_CODES.VALIDATION_ERROR);
  }
  if (coupon.validUntil < now) {
    throw new ApiError(400, 'Promo code has expired', ERROR_CODES.VALIDATION_ERROR);
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(400, 'Promo code usage limit reached', ERROR_CODES.VALIDATION_ERROR);
  }
  if (coupon.event && coupon.event.toString() !== eventId.toString()) {
    throw new ApiError(400, 'Promo code is not valid for this event', ERROR_CODES.VALIDATION_ERROR);
  }
  if (subtotalAmount < coupon.minOrderAmount) {
    throw new ApiError(
      400,
      `Minimum order amount of ${coupon.minOrderAmount} required for this promo code`,
      ERROR_CODES.VALIDATION_ERROR
    );
  }

  let discountAmount = 0;
  if (coupon.discountType === 'PERCENTAGE') {
    discountAmount = Math.round((subtotalAmount * coupon.discountValue) / 100);
    if (coupon.maxDiscountAmount !== null) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
    }
  } else {
    discountAmount = coupon.discountValue;
  }

  discountAmount = Math.min(discountAmount, subtotalAmount);
  return { coupon, discountAmount };
}
