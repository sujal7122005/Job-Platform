const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { AUTH_COOKIE_NAME } = require('../utils/authCookie');

/**
 * Extracts a JWT from either the Authorization Bearer header or the auth cookie.
 * @param {import('express').Request} req
 * @returns {string}
 */
function extractToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const bearerToken = authHeader.slice(7).trim();
    if (bearerToken) {
      return bearerToken;
    }
  }

  return (req.cookies && req.cookies[AUTH_COOKIE_NAME]) || '';
}

/**
 * Verifies the JWT from cookie or Bearer header and attaches the user to req.user.
 */
const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in.');
  }

  const decoded = jwt.verify(token, env.jwtSecret);
  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new ApiError(401, 'User associated with this token no longer exists');
  }

  const currentVersion = user.tokenVersion ?? 0;
  const tokenVersion = decoded.tokenVersion ?? 0;
  if (tokenVersion !== currentVersion) {
    throw new ApiError(401, 'Session has been logged out. Please log in again.');
  }

  req.user = user;
  next();
});

module.exports = { authenticate, extractToken };
