import Ticket from '../models/Ticket.js';
import { env } from '../config/env.js';
import { TICKET_STATUS } from '../constants/statuses.js';
import { createHmacSignature, generateOpaqueToken } from '../utils/crypto.js';

export function buildSignedQrPayload(ticketCode, eventId) {
  const rawString = `${ticketCode}|${eventId.toString()}`;
  const signature = createHmacSignature(rawString, env.qrSigningSecret);
  // Contains only opaque identifiers and HMAC signature — never PII or secrets
  const qrPayload = JSON.stringify({
    t: ticketCode,
    e: eventId.toString(),
    s: signature
  });
  return { qrPayload, qrSignature: signature };
}

export async function issueTicketsForBooking({ booking, event, user }, session = null) {
  const existing = await Ticket.find({ booking: booking._id }).session(session || null);
  if (existing.length > 0) {
    return existing;
  }

  const docs = [];
  for (let i = 0; i < booking.quantity; i += 1) {
    const ticketCode = `TKT-${generateOpaqueToken(4).toUpperCase()}-${i + 1}`;
    const { qrPayload, qrSignature } = buildSignedQrPayload(ticketCode, event._id);
    docs.push({
      ticketCode,
      booking: booking._id,
      event: event._id,
      user: user._id || user,
      attendeeName: user.name || 'Attendee',
      attendeeEmail: user.email || 'attendee@eventify.local',
      qrPayload,
      qrSignature,
      status: TICKET_STATUS.VALID
    });
  }

  const options = session ? { session } : {};
  return Ticket.insertMany(docs, options);
}
