const path = require('path');
const multer = require('multer');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.doc', '.docx']);
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/x-pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  // Postman / Windows / curl often send application/octet-stream for binary uploads when MIME isn't specified
  'application/octet-stream',
]);

/**
 * Multer file filter allowing only PDF, DOC, and DOCX resume files.
 */
function resumeFileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();
  const isAllowedExt = ALLOWED_EXTENSIONS.has(ext);
  const isAllowedMime = ALLOWED_MIME_TYPES.has(mime);

  if (!isAllowedExt || !isAllowedMime) {
    return cb(new ApiError(400, 'Only PDF, DOC, and DOCX resume files are allowed'));
  }

  return cb(null, true);
}

const resumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.maxFileSizeBytes,
    files: 1,
  },
  fileFilter: resumeFileFilter,
});

module.exports = { resumeUpload };
