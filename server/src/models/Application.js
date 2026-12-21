// One internship or job application, with the history of its status changes.
import mongoose from 'mongoose';

export const STATUSES = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'];

const statusChangeSchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    at: { type: Date, required: true, default: Date.now },
  },
  { _id: false },
);

const applicationSchema = new mongoose.Schema(
  {
    company: { type: String, required: [true, 'Company is required'], trim: true, maxlength: [100, 'Company is too long'] },
    role: { type: String, required: [true, 'Role is required'], trim: true, maxlength: [100, 'Role is too long'] },
    link: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (v) => v === '' || /^https?:\/\/\S+$/i.test(v),
        message: 'Link must start with http:// or https://',
      },
    },
    status: { type: String, enum: { values: STATUSES, message: `Status must be one of: ${STATUSES.join(', ')}` }, default: 'Saved' },
    appliedOn: { type: Date, default: null },
    deadline: { type: Date, default: null },
    followUpOn: { type: Date, default: null },
    notes: { type: String, trim: true, default: '', maxlength: [2000, 'Notes are too long'] },
    history: { type: [statusChangeSchema], default: [] },
  },
  { timestamps: true },
);

// A deadline before the application date is almost always a typing mistake.
applicationSchema.pre('validate', function checkDates(next) {
  if (this.appliedOn && this.deadline && this.deadline < this.appliedOn) {
    this.invalidate('deadline', 'Deadline cannot be before the applied date');
  }
  next();
});

// Record every status change. 'save' hooks run after validation, so only valid statuses are recorded.
applicationSchema.pre('save', function recordStatus(next) {
  if (this.isNew || this.isModified('status')) this.history.push({ status: this.status, at: new Date() });
  next();
});

applicationSchema.index({ status: 1, deadline: 1 });

export const Application = mongoose.model('Application', applicationSchema);
