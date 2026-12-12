import mongoose from 'mongoose';
import QRCode from 'qrcode';
import Ticket from '../models/Ticket.js';
import { env } from '../config/env.js';
import { ROLES } from '../constants/roles.js';
import { TICKET_STATUS } from '../constants/statuses.js';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../utils/ApiError.js';
import { createHmacSignature, generateOpaqueToken, timingSafeCompareHex } from '../utils/crypto.js';
import { generateTicketPdfBuffer } from './pdf.service.js';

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

export async function getMyTickets(userId) {
  return Ticket.find({ user: userId })
    .populate('event', 'title eventCode startDate endDate venueName city state bannerUrl status')
    .populate('booking', 'bookingReference totalAmount status paymentStatus')
    .sort({ createdAt: -1 })
    .lean();
}

async function loadAuthorizedTicket(ticketId, actor) {
  if (!mongoose.Types.ObjectId.isValid(ticketId)) {
    throw new ApiError(400, 'Invalid ticket ID', ERROR_CODES.VALIDATION_ERROR);
  }

  const ticket = await Ticket.findById(ticketId)
    .populate('event')
    .populate('booking', 'bookingReference quantity totalAmount status');

  if (!ticket) {
    throw new ApiError(404, 'Ticket not found', ERROR_CODES.NOT_FOUND);
  }

  const isOwner = ticket.user.toString() === actor._id.toString();
  const isEventOrganizer =
    ticket.event && ticket.event.organizer.toString() === actor._id.toString();
  const isAdmin = actor.role === ROLES.ADMIN;

  if (!isOwner && !isEventOrganizer && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to access this ticket', ERROR_CODES.FORBIDDEN);
  }

  return ticket;
}

export async function getTicketWithQr(ticketId, actor) {
  const ticket = await loadAuthorizedTicket(ticketId, actor);
  const qrCodeDataUrl = await QRCode.toDataURL(ticket.qrPayload, {
    width: 240,
    margin: 2
  });
  return { ticket, qrCodeDataUrl };
}

export async function getTicketPdf(ticketId, actor) {
  const ticket = await loadAuthorizedTicket(ticketId, actor);
  const buffer = await generateTicketPdfBuffer({
    ticket,
    event: ticket.event,
    booking: ticket.booking
  });
  return { ticket, buffer };
}

export async function verifyAndRedeemTicket({ ticketCode, qrSignature, redeem = false }, actor) {
  const ticket = await Ticket.findOne({ ticketCode: ticketCode.toUpperCase().trim() }).populate(
    'event'
  );
  if (!ticket) {
    throw new ApiError(404, 'Ticket not found', ERROR_CODES.NOT_FOUND);
  }

  const isEventOrganizer =
    ticket.event && ticket.event.organizer.toString() === actor._id.toString();
  if (!isEventOrganizer && actor.role !== ROLES.ADMIN) {
    throw new ApiError(
      403,
      'Only the event organizer or platform admin can verify this ticket',
      ERROR_CODES.FORBIDDEN
    );
  }

  const expectedSig = createHmacSignature(
    `${ticket.ticketCode}|${ticket.event._id.toString()}`,
    env.qrSigningSecret
  );
  if (!timingSafeCompareHex(expectedSig, qrSignature) || !timingSafeCompareHex(ticket.qrSignature, qrSignature)) {
    throw new ApiError(400, 'Invalid ticket QR signature', ERROR_CODES.VALIDATION_ERROR);
  }

  if (ticket.status === TICKET_STATUS.CANCELLED) {
    throw new ApiError(409, 'This ticket has been cancelled', ERROR_CODES.CONFLICT);
  }

  if (ticket.status === TICKET_STATUS.USED) {
    throw new ApiError(409, 'Ticket has already been redeemed', ERROR_CODES.TICKET_ALREADY_USED);
  }

  if (!redeem) {
    return { valid: true, redeemed: false, ticket };
  }

  const updated = await Ticket.findOneAndUpdate(
    { _id: ticket._id, status: TICKET_STATUS.VALID },
    {
      $set: {
        status: TICKET_STATUS.USED,
        checkedInAt: new Date(),
        checkedInBy: actor._id
      }
    },
    { returnDocument: 'after' }
  ).populate('event', 'title eventCode startDate venueName');

  if (!updated) {
    throw new ApiError(409, 'Ticket has already been redeemed', ERROR_CODES.TICKET_ALREADY_USED);
  }

  return { valid: true, redeemed: true, ticket: updated };
}
