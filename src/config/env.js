const dotenv = require('dotenv');

dotenv.config();

/**
 * Reads a required environment variable unless running under Jest tests.
 * @param {string} key
 * @param {string} [testFallback]
 * @returns {string}
 */
function requireEnv(key, testFallback = '') {
  const value = process.env[key];
  if (value && value.trim() !== '') {
    return value.trim();
  }

  if (process.env.NODE_ENV === 'test' && testFallback) {
    return testFallback;
  }

  throw new Error(`Missing required environment variable: ${key}`);
}

const maxFileSizeMb = Number(process.env.MAX_FILE_SIZE_MB) || 5;

const env = Object.freeze({
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  mongodbUri: requireEnv('MONGODB_URI', 'mongodb://localhost:27017/job_application_portal_test'),
  jwtSecret: requireEnv('JWT_SECRET', 'test_jwt_secret_key'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  maxFileSizeMb,
  maxFileSizeBytes: maxFileSizeMb * 1024 * 1024,
  cloudinary: Object.freeze({
    cloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    apiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
    apiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
  }),
});

module.exports = env;
