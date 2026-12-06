const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

/**
 * Signs a JWT for an authenticated candidate.
 * @param {import('../models/User')} user
 * @returns {string}
 */
function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      tokenVersion: user.tokenVersion ?? 0,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
    }
  );
}

/**
 * Registers a new candidate account.
 * @param {{ name: string, email: string, password: string, phone?: string }} input
 */
async function registerCandidate(input) {
  const existingUser = await User.findOne({ email: input.email });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({
    name: input.name,
    email: input.email,
    password: input.password,
    phone: input.phone || '',
  });

  const token = signAuthToken(user);
  return { user: user.toJSON(), token };
}

/**
 * Authenticates a candidate using email and password.
 * @param {{ email: string, password: string }} input
 */
async function loginCandidate(input) {
  const user = await User.findOne({ email: input.email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isPasswordValid = await user.comparePassword(input.password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = signAuthToken(user);
  return { user: user.toJSON(), token };
}

/**
 * Revokes all active JWTs for a candidate by incrementing tokenVersion.
 * @param {string} userId
 */
async function logoutCandidate(userId) {
  if (!userId) return;
  await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
}

module.exports = { registerCandidate, loginCandidate, logoutCandidate };
