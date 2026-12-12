import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: 'Rating must be an integer between 1 and 5'
      }
    },
    title: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ''
    },
    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 1000
    }
  },
  { timestamps: true }
);

reviewSchema.index({ user: 1, event: 1 }, { unique: true });
reviewSchema.index({ event: 1, createdAt: -1 });

const Review = mongoose.model('Review', reviewSchema);
export default Review;
