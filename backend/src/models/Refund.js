import mongoose from 'mongoose';
import { REFUND_STATUS } from '../constants/statuses.js';

const refundSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true
    },
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      default: null
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    currency: {
      type: String,
      default: 'INR'
    },
    razorpayRefundId: {
      type: String,
      default: ''
    },
    reason: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      enum: Object.values(REFUND_STATUS),
      default: REFUND_STATUS.PENDING
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    processedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

refundSchema.index({ booking: 1 }, { unique: true });
refundSchema.index({ status: 1, createdAt: -1 });

const Refund = mongoose.model('Refund', refundSchema);
export default Refund;
