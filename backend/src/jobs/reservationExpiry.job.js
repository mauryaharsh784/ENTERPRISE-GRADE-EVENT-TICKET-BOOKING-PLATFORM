import { releaseExpiredBookings } from '../services/booking.service.js';
import { logger } from '../utils/logger.js';

let intervalHandle = null;

export function startReservationExpiryJob(intervalMs = 60 * 1000) {
  if (intervalHandle) return intervalHandle;

  intervalHandle = setInterval(async () => {
    try {
      const released = await releaseExpiredBookings();
      if (released > 0) {
        logger.info('Released expired payment reservations', { count: released });
      }
    } catch (err) {
      logger.error('Reservation expiry job failed', { error: err.message });
    }
  }, intervalMs);

  return intervalHandle;
}

export function stopReservationExpiryJob() {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
}
