import mongoose from 'mongoose';
import { ORGANIZER_APPLICATION_STATUS } from '../constants/roles.js';

const organizerApplicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    organizationName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120
    },
    businessEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      required: true,
      trim: true
    },
    website: {
      type: String,
      trim: true,
      default: ''
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 1000
    },
    status: {
      type: String,
      enum: Object.values(ORGANIZER_APPLICATION_STATUS),
      default: ORGANIZER_APPLICATION_STATUS.PENDING
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    reviewedAt: {
      type: Date,
      default: null
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { timestamps: true }
);

organizerApplicationSchema.index({ user: 1, status: 1 });
organizerApplicationSchema.index({ status: 1, createdAt: -1 });

const OrganizerApplication = mongoose.model('OrganizerApplication', organizerApplicationSchema);
export default OrganizerApplication;
