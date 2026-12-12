import mongoose from 'mongoose';

const platformSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'GLOBAL',
      unique: true
    },
    platformName: {
      type: String,
      default: 'Eventify',
      trim: true
    },
    supportEmail: {
      type: String,
      default: 'support@eventify.com',
      trim: true
    },
    bookingReservationMinutes: {
      type: Number,
      default: 15,
      min: 5,
      max: 60
    },
    platformFeePercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 30
    },
    allowOrganizerApplications: {
      type: Boolean,
      default: true
    },
    featuredBannerTitle: {
      type: String,
      default: 'Discover Extraordinary Live Experiences'
    },
    featuredBannerSubtitle: {
      type: String,
      default: 'Concerts, tech summits, workshops, and curated festivals near you.'
    },
    maintenanceMode: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

const PlatformSetting = mongoose.model('PlatformSetting', platformSettingSchema);
export default PlatformSetting;
