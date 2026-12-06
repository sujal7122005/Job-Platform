const multer = require('multer');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

/**
 * Normalizes known Mongoose, JWT, and Multer errors into ApiError instances.
 * @param {Error & { code?: number|string, keyValue?: Record<string, unknown>, errors?: Record<string, { path: string, message: string }>, path?: string, value?: unknown }} err
 * @returns {ApiError}
 */
function normalizeError(err) {
  if (err instanceof ApiError) {
    return err;
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return new ApiError(400, `Resume file size cannot exceed ${env.maxFileSizeMb} MB`);
    }
    return new ApiError(400, err.message);
  }

  if (err.name === 'CastError') {
    return new ApiError(400, `Invalid ${err.path}: ${err.value}`);
  }

  if (err.code === 11000) {
    const fields = Object.keys(err.keyValue || {});
    const message = fields.length
      ? `Duplicate value for ${fields.join(', ')}`
      : 'Duplicate resource already exists';
    return new ApiError(409, message);
  }

  if (err.name === 'ValidationError' && err.errors) {
    const details = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return new ApiError(400, 'Database validation failed', details);
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return new ApiError(401, 'Invalid or expired authentication token');
  }

  return new ApiError(500, err.message || 'Internal server error');
}

/**
 * Handles unmatched routes with a 404 ApiError.
 */
function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Global Express error-handling middleware.
 */
function errorHandler(err, _req, res, _next) {
  const normalized = normalizeError(err);

  if (!env.isProduction && !env.isTest && normalized.statusCode >= 500) {
    console.error(err);
  }

  const response = {
    success: false,
    message: normalized.message,
  };

  if (normalized.errors.length > 0) {
    response.errors = normalized.errors;
  }

  if (!env.isProduction && !normalized.isOperational && err.stack) {
    response.stack = err.stack;
  }

  return res.status(normalized.statusCode).json(response);
}

module.exports = { notFoundHandler, errorHandler };
