const mongoose = require('mongoose');

const JOB_TYPES = ['full-time', 'part-time', 'internship', 'contract', 'remote'];

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    jobType: {
      type: String,
      enum: JOB_TYPES,
      default: 'full-time',
    },
    salaryRange: {
      type: String,
      trim: true,
      default: 'Competitive',
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
    },
    requirements: {
      type: [String],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

jobSchema.index({ title: 1, company: 1 }, { unique: true });

const Job = mongoose.model('Job', jobSchema);

module.exports = { Job, JOB_TYPES };
