const { resumeUpload } = require('../config/multer');
const ApiError = require('../utils/ApiError');

/**
 * Parses a single 'resume' file upload into req.file using Multer memoryStorage.
 * @param {boolean} [required=true] - Whether a missing file should fail with 400.
 * @returns {import('express').RequestHandler}
 */
function uploadResumeMiddleware(required = true) {
  const singleUpload = resumeUpload.single('resume');

  return (req, res, next) => {
    singleUpload(req, res, (err) => {
      if (err) {
        return next(err);
      }

      if (required && !req.file) {
        return next(new ApiError(400, 'Resume file is required (form-data field name: "resume")'));
      }

      return next();
    });
  };
}

module.exports = { uploadResumeMiddleware };
