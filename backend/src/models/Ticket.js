import mongoose from 'mongoose';
import { TICKET_STATUS } from '../constants/statuses.js';

const ticketSchema = new mongoose.Schema(
  {
    ticketCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    attendeeName: {
      type: String,
      required: true,
      trim: true
    },
    attendeeEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    qrPayload: {
      type: String,
      required: true
    },
    qrSignature: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: Object.values(TICKET_STATUS),
      default: TICKET_STATUS.VALID
    },
    checkedInAt: {
      type: Date,
      default: null
    },
    checkedInBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  { timestamps: true }
);

ticketSchema.index({ booking: 1 });
ticketSchema.index({ event: 1, status: 1 });
ticketSchema.index({ user: 1, createdAt: -1 });

const Ticket = mongoose.model('Ticket', ticketSchema);
export default Ticket;
