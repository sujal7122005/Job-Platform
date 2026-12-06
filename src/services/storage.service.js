const crypto = require('crypto');
const path = require('path');
const { Readable } = require('stream');
const { cloudinary, ensureCloudinaryConfigured } = require('../config/cloudinary');
const ApiError = require('../utils/ApiError');

const RESUME_FOLDER = 'job-portal/resumes';

/**
 * Streams an in-memory Multer resume buffer to Cloudinary as a raw file.
 * @param {Express.Multer.File} file
 * @returns {Promise<{ url: string, publicId: string, originalName: string, mimeType: string, size: number, uploadedAt: Date }>}
 */
function uploadResumeBuffer(file) {
  ensureCloudinaryConfigured();

  const ext = path.extname(file.originalname || '').toLowerCase() || '.pdf';
  const publicId = `${crypto.randomUUID()}${ext}`;

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: RESUME_FOLDER,
        resource_type: 'raw',
        public_id: publicId,
        use_filename: false,
      },
      (error, result) => {
        if (error || !result) {
          return reject(
            new ApiError(502, error?.message || 'Failed to upload resume to Cloudinary')
          );
        }

        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          originalName: file.originalname,
          mimeType: file.mimetype,
          size: file.size,
          uploadedAt: new Date(),
        });
      }
    );

    uploadStream.end(file.buffer);
  });
}

/**
 * Deletes an existing resume asset from Cloudinary by publicId.
 * Ignores missing/already-deleted assets so replacement stays resilient.
 * @param {string | undefined} publicId
 * @returns {Promise<void>}
 */
async function deleteResumeByPublicId(publicId) {
  if (!publicId) return;

  try {
    ensureCloudinaryConfigured();
    await cloudinary.uploader.destroy(publicId, { resource_type: 'raw' });
  } catch {
    // Best-effort cleanup; do not block user operations if old asset removal fails.
  }
}

/**
 * Fetches a stored resume file from Cloudinary as a Node Readable stream.
 * Uses a signed Cloudinary download URL when publicId is available so downloads
 * succeed even when public PDF delivery is restricted on the Cloudinary account.
 * @param {string} url
 * @param {string} [publicId]
 * @returns {Promise<{ stream: import('stream').Readable, contentType: string | null, contentLength: string | null }>}
 */
async function fetchResumeStream(url, publicId) {
  const candidates = [];

  if (publicId) {
    ensureCloudinaryConfigured();
    candidates.push(
      cloudinary.utils.private_download_url(publicId, undefined, {
        resource_type: 'raw',
        type: 'upload',
      })
    );
  }

  if (url) {
    candidates.push(url);
  }

  let lastStatus = 0;
  let lastReason = '';

  for (const targetUrl of candidates) {
    const response = await fetch(targetUrl);
    if (response.ok && response.body) {
      return {
        stream: Readable.fromWeb(response.body),
        contentType: response.headers.get('content-type'),
        contentLength: response.headers.get('content-length'),
      };
    }

    lastStatus = response.status;
    lastReason = response.headers.get('x-cld-error') || response.statusText || '';
  }

  const detail = lastReason ? ` (${lastStatus}: ${lastReason})` : lastStatus ? ` (${lastStatus})` : '';
  throw new ApiError(502, `Failed to download resume from Cloudinary${detail}`);
}

module.exports = { uploadResumeBuffer, deleteResumeByPublicId, fetchResumeStream };
