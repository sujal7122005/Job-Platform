const { Application } = require('../models/Application');
const { Job } = require('../models/Job');
const ApiError = require('../utils/ApiError');
const { uploadResumeBuffer, deleteResumeByPublicId } = require('./storage.service');

const JOB_PUBLIC_FIELDS = 'title company location jobType salaryRange isActive';

/**
 * Picks clean resume snapshot fields stored on an application.
 * @param {object} resume
 */
function buildResumeSnapshot(resume) {
  return {
    url: resume.url,
    publicId: resume.publicId,
    originalName: resume.originalName,
    mimeType: resume.mimeType,
    size: resume.size,
  };
}

/**
 * Submits a job application for an authenticated candidate.
 * Uses an attached resume file if provided, otherwise falls back to the candidate's saved resume.
 * @param {import('../models/User')} user
 * @param {{ jobId: string, coverLetter?: string }} input
 * @param {Express.Multer.File} [uploadedFile]
 */
async function submitApplication(user, { jobId, coverLetter }, uploadedFile) {
  const job = await Job.findOne({ _id: jobId, isActive: true });
  if (!job) {
    throw new ApiError(404, 'Job listing not found or is no longer active');
  }

  const existingApplication = await Application.findOne({
    candidate: user._id,
    job: jobId,
  });
  if (existingApplication) {
    throw new ApiError(409, 'You have already applied for this job');
  }

  if (!uploadedFile && !user.resume) {
    throw new ApiError(
      400,
      'Please upload your resume via POST /api/v1/users/resume or attach a resume file when applying'
    );
  }

  let newlyUploadedResume = null;
  if (uploadedFile) {
    newlyUploadedResume = await uploadResumeBuffer(uploadedFile);
  }

  const resumeToUse = newlyUploadedResume || user.resume;

  try {
    const application = await Application.create({
      candidate: user._id,
      job: job._id,
      resume: buildResumeSnapshot(resumeToUse),
      coverLetter: coverLetter || '',
    });

    if (newlyUploadedResume && !user.resume) {
      user.resume = newlyUploadedResume;
      await user.save();
    }

    await application.populate('job', JOB_PUBLIC_FIELDS);
    return application;
  } catch (err) {
    if (newlyUploadedResume) {
      await deleteResumeByPublicId(newlyUploadedResume.publicId);
    }
    if (err.code === 11000) {
      throw new ApiError(409, 'You have already applied for this job');
    }
    throw err;
  }
}

/**
 * Lists all applications submitted by the authenticated candidate.
 * @param {string} candidateId
 * @param {{ page: number, limit: number }} pagination
 */
async function getCandidateApplications(candidateId, { page, limit }) {
  const query = { candidate: candidateId };
  const skip = (page - 1) * limit;

  const [applications, total] = await Promise.all([
    Application.find(query)
      .populate('job', JOB_PUBLIC_FIELDS)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Application.countDocuments(query),
  ]);

  return {
    applications,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

/**
 * Retrieves a specific application owned by the authenticated candidate.
 * @param {string} candidateId
 * @param {string} applicationId
 */
async function getCandidateApplicationById(candidateId, applicationId) {
  const application = await Application.findOne({
    _id: applicationId,
    candidate: candidateId,
  }).populate('job', JOB_PUBLIC_FIELDS);

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  return application;
}

/**
 * Withdraws and removes a candidate's application from the database.
 * @param {string} candidateId
 * @param {string} applicationId
 */
async function withdrawCandidateApplication(candidateId, applicationId) {
  const application = await Application.findOneAndDelete({
    _id: applicationId,
    candidate: candidateId,
  }).populate('job', JOB_PUBLIC_FIELDS);

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  return application;
}

module.exports = {
  submitApplication,
  getCandidateApplications,
  getCandidateApplicationById,
  withdrawCandidateApplication,
};
