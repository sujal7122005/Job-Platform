const jwt = require('jsonwebtoken');
const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const { setAuthCookie, clearAuthCookie } = require('../utils/authCookie');
const { extractToken } = require('../middlewares/auth.middleware');
const authService = require('../services/auth.service');

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerCandidate(req.body);
  setAuthCookie(res, result.token);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Candidate registered successfully',
    data: result,
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginCandidate(req.body);
  setAuthCookie(res, result.token);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Login successful',
    data: result,
  });
});

const logout = asyncHandler(async (req, res) => {
  const token = extractToken(req);
  if (token) {
    try {
      const decoded = jwt.verify(token, env.jwtSecret);
      await authService.logoutCandidate(decoded.sub);
    } catch {
      // Even if the token is already expired or invalid, still clear the browser cookie.
    }
  }

  clearAuthCookie(res);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logged out successfully',
    data: null,
  });
});

const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Candidate profile fetched successfully',
    data: { user: req.user.toJSON() },
  });
});

module.exports = { register, login, logout, getMe };
