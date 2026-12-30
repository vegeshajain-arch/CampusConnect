import mongoose from 'mongoose';

export const OPPORTUNITY_CATEGORIES = [
  'Internships',
  'Hackathons',
  'Coding Competitions',
  'Case Competitions',
  'Scholarships',
  'Workshops',
  'Other Opportunities',
];

export const OPPORTUNITY_MODES = ['Online', 'Offline', 'Hybrid'];

const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const opportunitySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Opportunity title is required'],
      trim: true,
      maxlength: [180, 'Title cannot exceed 180 characters'],
    },
    organisation: {
      type: String,
      required: [true, 'Organisation name is required'],
      trim: true,
      maxlength: [140, 'Organisation cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: OPPORTUNITY_CATEGORIES,
        message: 'Invalid opportunity category',
      },
    },
    location: {
      type: String,
      trim: true,
      maxlength: [140, 'Location cannot exceed 140 characters'],
      default: 'Remote',
    },
    mode: {
      type: String,
      required: [true, 'Mode is required'],
      enum: {
        values: OPPORTUNITY_MODES,
        message: 'Mode must be Online, Offline, or Hybrid',
      },
    },
    stipendOrPrize: {
      type: String,
      trim: true,
      maxlength: [120, 'Stipend or prize cannot exceed 120 characters'],
      default: '',
    },
    deadline: {
      type: Date,
      required: [true, 'Application deadline is required'],
    },
    applicationUrl: {
      type: String,
      required: [true, 'Application URL is required'],
      trim: true,
      validate: {
        validator: isValidHttpUrl,
        message: 'Application URL must be a valid http:// or https:// URL',
      },
    },
    sourceName: {
      type: String,
      required: [true, 'Source name is required'],
      trim: true,
      maxlength: [80, 'Source name cannot exceed 80 characters'],
      default: 'CampusConnect Admin',
    },
    externalId: {
      type: String,
      trim: true,
      default: null,
    },
    lastVerifiedAt: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: {
        values: ['Active', 'Expired'],
        message: 'Status must be Active or Expired',
      },
      default: 'Active',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isManuallyEdited: {
      type: Boolean,
      default: false,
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

// Search, filtering, and deadline sorting indexes
opportunitySchema.index({ title: 'text', organisation: 'text', description: 'text' });
opportunitySchema.index({ category: 1, status: 1, deadline: 1 });
opportunitySchema.index({ deadline: 1 });
opportunitySchema.index(
  { sourceName: 1, externalId: 1 },
  {
    unique: true,
    partialFilterExpression: { externalId: { $type: 'string' } },
  }
);

const Opportunity = mongoose.model('Opportunity', opportunitySchema);

export default Opportunity;
