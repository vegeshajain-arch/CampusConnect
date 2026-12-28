import mongoose from 'mongoose';

export const ANNOUNCEMENT_CATEGORIES = [
  'General',
  'Opportunity',
  'Event',
  'Academic',
  'Deadline',
  'Maintenance',
];

export const ANNOUNCEMENT_PRIORITIES = ['Normal', 'Important', 'Urgent'];

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Announcement title is required'],
      trim: true,
      maxlength: [180, 'Title cannot exceed 180 characters'],
    },
    description: {
      type: String,
      required: [true, 'Announcement description is required'],
      trim: true,
      maxlength: [4000, 'Description cannot exceed 4000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Announcement category is required'],
      enum: {
        values: ANNOUNCEMENT_CATEGORIES,
        message: 'Invalid announcement category',
      },
      default: 'General',
    },
    priority: {
      type: String,
      required: [true, 'Announcement priority is required'],
      enum: {
        values: ANNOUNCEMENT_PRIORITIES,
        message: 'Priority must be Normal, Important, or Urgent',
      },
      default: 'Normal',
    },
    expiryDate: {
      type: Date,
      required: [true, 'Expiry date is required'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

announcementSchema.index({ expiryDate: 1, priority: 1 });
announcementSchema.index({ category: 1, expiryDate: 1 });
announcementSchema.index({ createdAt: -1 });

const Announcement = mongoose.model('Announcement', announcementSchema);

export default Announcement;
