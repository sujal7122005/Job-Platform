const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { uploadResumeBuffer, deleteResumeByPublicId } = require('./storage.service');

/**
 * Uploads or replaces the authenticated candidate's resume on Cloudinary.
 * @param {string} userId
 * @param {Express.Multer.File} file
 */
async function uploadCandidateResume(userId, file) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'Candidate not found');
  }

  const previousPublicId = user.resume?.publicId;
  const uploadedResume = await uploadResumeBuffer(file);

  try {
    user.resume = uploadedResume;
    await user.save();
  } catch (err) {
    await deleteResumeByPublicId(uploadedResume.publicId);
    throw err;
  }

  if (previousPublicId && previousPublicId !== uploadedResume.publicId) {
    await deleteResumeByPublicId(previousPublicId);
  }

  return user.resume;
}

/**
 * Fetches the candidate's uploaded resume metadata.
 * @param {string} userId
 */
async function getCandidateResume(userId) {
  const user = await User.findById(userId).select('resume');
  if (!user) {
    throw new ApiError(404, 'Candidate not found');
  }

  if (!user.resume) {
    throw new ApiError(404, 'No resume uploaded yet');
  }

  return user.resume;
}

module.exports = { uploadCandidateResume, getCandidateResume };
