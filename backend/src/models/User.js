import mongoose from 'mongoose';
import { ROLES, USER_STATUS } from '../constants/roles.js';

const recentlyViewedSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true
    },
    viewedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.CUSTOMER
    },
    status: {
      type: String,
      enum: Object.values(USER_STATUS),
      default: USER_STATUS.ACTIVE
    },
    isEmailVerified: {
      type: Boolean,
      default: false
    },
    phone: {
      type: String,
      trim: true,
      default: ''
    },
    avatarUrl: {
      type: String,
      default: ''
    },
    bio: {
      type: String,
      maxlength: 500,
      default: ''
    },
    organizationName: {
      type: String,
      trim: true,
      default: ''
    },
    tokenVersion: {
      type: Number,
      default: 0
    },
    refreshTokenHash: {
      type: String,
      select: false,
      default: null
    },
    emailVerificationTokenHash: {
      type: String,
      select: false,
      default: null
    },
    emailVerificationExpires: {
      type: Date,
      default: null
    },
    resetPasswordTokenHash: {
      type: String,
      select: false,
      default: null
    },
    resetPasswordExpires: {
      type: Date,
      default: null
    },
    recentlyViewedEvents: {
      type: [recentlyViewedSchema],
      default: []
    },
    notificationPreferences: {
      email: { type: Boolean, default: true },
      inApp: { type: Boolean, default: true }
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.refreshTokenHash;
        delete ret.emailVerificationTokenHash;
        delete ret.resetPasswordTokenHash;
        delete ret.__v;
        return ret;
      }
    }
  }
);

userSchema.index({ role: 1, status: 1 });

const User = mongoose.model('User', userSchema);
export default User;
