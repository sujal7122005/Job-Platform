const { v2: cloudinary } = require('cloudinary');
const env = require('./env');
const ApiError = require('../utils/ApiError');

cloudinary.config({
  cloud_name: env.cloudinary.cloudName,
  api_key: env.cloudinary.apiKey,
  api_secret: env.cloudinary.apiSecret,
  secure: true,
});

/**
 * Ensures real Cloudinary credentials are configured before attempting uploads.
 */
function ensureCloudinaryConfigured() {
  const { cloudName, apiKey, apiSecret } = env.cloudinary;
  const isMissing =
    !cloudName ||
    !apiKey ||
    !apiSecret ||
    cloudName.startsWith('your_cloudinary_') ||
    apiKey.startsWith('your_cloudinary_') ||
    apiSecret.startsWith('your_cloudinary_');

  if (isMissing) {
    throw new ApiError(
      500,
      'Cloudinary credentials are not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env'
    );
  }
}

module.exports = { cloudinary, ensureCloudinaryConfigured };
