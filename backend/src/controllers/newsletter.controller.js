import NewsletterSubscriber from '../models/NewsletterSubscriber.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const normalizedEmail = req.body.email.toLowerCase().trim();
  const existing = await NewsletterSubscriber.findOne({ email: normalizedEmail });

  if (existing && existing.status === 'SUBSCRIBED') {
    return sendSuccess(res, {
      statusCode: 200,
      message: 'You are already subscribed to Eventify updates',
      data: { subscribed: true, alreadySubscribed: true }
    });
  }

  await NewsletterSubscriber.findOneAndUpdate(
    { email: normalizedEmail },
    { $set: { email: normalizedEmail, status: 'SUBSCRIBED' } },
    { upsert: true, returnDocument: 'after' }
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Subscribed to Eventify weekly picks and presale alerts',
    data: { subscribed: true, alreadySubscribed: false }
  });
});
