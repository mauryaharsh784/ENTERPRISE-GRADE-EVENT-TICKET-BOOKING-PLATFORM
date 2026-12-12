import mongoose from 'mongoose';
import { EVENT_STATUS } from '../constants/statuses.js';

function toSlug(value) {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const eventSchema = new mongoose.Schema(
  {
    eventCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 160
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    venueName: {
      type: String,
      required: true,
      trim: true
    },
    venueAddress: {
      type: String,
      required: true,
      trim: true
    },
    city: {
      type: String,
      required: true,
      trim: true
    },
    state: {
      type: String,
      required: true,
      trim: true
    },
    country: {
      type: String,
      required: true,
      trim: true
    },
    latitude: {
      type: Number,
      default: null
    },
    longitude: {
      type: Number,
      default: null
    },
    location: {
      type: {
        type: String,
        enum: ['Point']
      },
      coordinates: {
        type: [Number],
        default: undefined
      }
    },
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    },
    ticketPrice: {
      type: Number,
      required: true,
      min: 0
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      trim: true
    },
    totalCapacity: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'totalCapacity must be an integer'
      }
    },
    availableSeats: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'availableSeats must be an integer'
      }
    },
    bannerUrl: {
      type: String,
      default: ''
    },
    bannerPublicId: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      enum: Object.values(EVENT_STATUS),
      default: EVENT_STATUS.PUBLISHED
    },
    isFeatured: {
      type: Boolean,
      default: false
    },
    isTrending: {
      type: Boolean,
      default: false
    },
    tags: {
      type: [String],
      default: []
    },
    bookingCount: {
      type: Number,
      default: 0
    },
    viewCount: {
      type: Number,
      default: 0
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  { timestamps: true }
);

eventSchema.pre('validate', function prepareEvent(next) {
  if (this.eventCode) {
    this.eventCode = this.eventCode.toUpperCase().trim();
  }
  if (!this.slug && this.title) {
    const codePart = this.eventCode ? `-${toSlug(this.eventCode)}` : '';
    this.slug = `${toSlug(this.title)}${codePart}`;
  }
  if (this.availableSeats === undefined || this.availableSeats === null) {
    this.availableSeats = this.totalCapacity;
  }
  if (
    typeof this.latitude === 'number' &&
    typeof this.longitude === 'number' &&
    Number.isFinite(this.latitude) &&
    Number.isFinite(this.longitude)
  ) {
    this.location = {
      type: 'Point',
      coordinates: [this.longitude, this.latitude]
    };
  }
  next();
});

eventSchema.index({ status: 1, startDate: 1 });
eventSchema.index({ category: 1, status: 1, startDate: 1 });
eventSchema.index({ city: 1, status: 1, startDate: 1 });
eventSchema.index({ ticketPrice: 1, status: 1 });
eventSchema.index({ organizer: 1, createdAt: -1 });
eventSchema.index({ isFeatured: 1, status: 1, startDate: 1 });
eventSchema.index({ isTrending: 1, bookingCount: -1 });
eventSchema.index({
  title: 'text',
  description: 'text',
  venueName: 'text',
  city: 'text',
  tags: 'text'
});
eventSchema.index({ location: '2dsphere' }, { sparse: true });

const Event = mongoose.model('Event', eventSchema);
export default Event;
