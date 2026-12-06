const env = require('../config/env');

const AUTH_COOKIE_NAME = 'token';
const DEFAULT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Parses a duration string like "7d", "12h", "30m", or "60s" into milliseconds.
 * Falls back to 7 days if the format is unrecognized.
 * @param {string} duration
 * @returns {number}
 */
function parseDurationToMs(duration) {
  const match = String(duration || '').trim().match(/^(\d+)([smhd])$/i);
  if (!match) {
    return DEFAULT_MAX_AGE_MS;
  }

  const value = Number(match[1]);
  const unitMs = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  return value * unitMs[match[2].toLowerCase()];
}

/**
 * Returns shared cookie options for setting and clearing the auth JWT cookie.
 */
function getAuthCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: parseDurationToMs(env.jwtExpiresIn),
  };
}

/**
 * Attaches the signed JWT as an HttpOnly browser cookie.
 * @param {import('express').Response} res
 * @param {string} token
 */
function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
}

/**
 * Clears the auth JWT cookie from the browser.
 * @param {import('express').Response} res
 */
function clearAuthCookie(res) {
  const { maxAge: _maxAge, ...clearOptions } = getAuthCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, clearOptions);
}

module.exports = {
  AUTH_COOKIE_NAME,
  setAuthCookie,
  clearAuthCookie,
};
