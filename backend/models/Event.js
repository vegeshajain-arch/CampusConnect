import mongoose from 'mongoose';

export const EVENT_CATEGORIES = [
  'Workshop',
  'Seminar',
  'Hackathon',
  'Cultural',
  'Sports',
  'Competition',
  'Tech Talk',
  'Other',
];

export const EVENT_STATUSES = ['Upcoming', 'Ongoing', 'Completed', 'Cancelled'];

const isValidOptionalHttpUrl = (value) => {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: [180, 'Title cannot exceed 180 characters'],
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Event category is required'],
      enum: {
        values: EVENT_CATEGORIES,
        message: 'Invalid event category',
      },
    },
    image: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: isValidOptionalHttpUrl,
        message: 'Event image must be a valid http:// or https:// URL',
      },
    },
    imagePublicId: {
      type: String,
      trim: true,
      default: '',
    },
    imageMeta: {
      format: { type: String, default: '' },
      width: { type: Number, default: null },
      height: { type: Number, default: null },
      bytes: { type: Number, default: null },
      originalName: { type: String, default: '' },
    },
    venue: {
      type: String,
      required: [true, 'Event venue is required'],
      trim: true,
      maxlength: [180, 'Venue cannot exceed 180 characters'],
    },
    eventDate: {
      type: Date,
      required: [true, 'Event date is required'],
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      trim: true,
      maxlength: [20, 'Start time cannot exceed 20 characters'],
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      trim: true,
      maxlength: [20, 'End time cannot exceed 20 characters'],
    },
    registrationDeadline: {
      type: Date,
      required: [true, 'Registration deadline is required'],
    },
    maxParticipants: {
      type: Number,
      required: [true, 'Maximum participants limit is required'],
      min: [1, 'Maximum participants must be at least 1'],
      max: [100000, 'Maximum participants cannot exceed 100,000'],
    },
    registeredCount: {
      type: Number,
      min: [0, 'Registered count cannot be negative'],
      default: 0,
    },
    organizer: {
      type: String,
      required: [true, 'Organizer name is required'],
      trim: true,
      maxlength: [140, 'Organizer cannot exceed 140 characters'],
    },
    status: {
      type: String,
      enum: {
        values: EVENT_STATUSES,
        message: 'Status must be Upcoming, Ongoing, Completed, or Cancelled',
      },
      default: 'Upcoming',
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

eventSchema.index({ status: 1, eventDate: 1 });
eventSchema.index({ category: 1, status: 1 });
eventSchema.index({ registrationDeadline: 1 });
eventSchema.index(
  { imagePublicId: 1 },
  { partialFilterExpression: { imagePublicId: { $type: 'string', $gt: '' } } }
);
eventSchema.index({ title: 'text', venue: 'text', organizer: 'text' });

const Event = mongoose.model('Event', eventSchema);

export default Event;
