import jwt from 'jsonwebtoken';
import { serialize, parse } from 'cookie';

const JWT_SECRET = process.env.JWT_SECRET || 'somali-library-secret-key';
const TOKEN_NAME = 'somali_library_token';
const MAX_AGE = 60 * 60 * 24 * 7; // 1 week

/**
 * Generate a JWT token for a user
 * @param {Object} user - User object
 * @returns {string} JWT token
 */
export function generateToken(user) {
  const payload = {
    id: user._id || user.id,
    email: user.email,
    role: user.role,
  };

  return jwt.sign(payload, JWT_SECRET, { expiresIn: MAX_AGE });
}

/**
 * Verify a JWT token
 * @param {string} token - JWT token
 * @returns {Object|null} Decoded token payload or null if invalid
 */
export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

/**
 * Set a JWT token in cookies
 * @param {Object} res - Response object
 * @param {string} token - JWT token
 */
export function setTokenCookie(res, token) {
  const cookie = serialize(TOKEN_NAME, token, {
    maxAge: MAX_AGE,
    expires: new Date(Date.now() + MAX_AGE * 1000),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    sameSite: 'strict',
  });

  res.setHeader('Set-Cookie', cookie);
}

/**
 * Remove the token cookie
 * @param {Object} res - Response object
 */
export function removeTokenCookie(res) {
  const cookie = serialize(TOKEN_NAME, '', {
    maxAge: -1,
    path: '/',
  });

  res.setHeader('Set-Cookie', cookie);
}

/**
 * Get the token from cookies
 * @param {Object} req - Request object
 * @returns {string|null} Token or null if not found
 */
export function getTokenFromCookies(req) {
  // Skip during static generation
  if (typeof window === 'undefined' && process.env.NEXT_PHASE === 'phase-production-build') {
    return null;
  }

  try {
    // For API Routes
    if (req.cookies) {
      return req.cookies[TOKEN_NAME];
    }

    // For Pages
    if (req.headers && req.headers.cookie) {
      const cookies = parse(req.headers.cookie || '');
      return cookies[TOKEN_NAME];
    }
  } catch (error) {
    console.error('Error getting token from cookies:', error);
  }

  return null;
}

/**
 * Get the current user from the request
 * @param {Object} req - Request object
 * @returns {Object|null} User object or null if not authenticated
 */
export function getCurrentUser(req) {
  const token = getTokenFromCookies(req);

  if (!token) {
    return null;
  }

  const decodedToken = verifyToken(token);
  return decodedToken;
}

/**
 * Check if the current user is authenticated
 * @param {Object} req - Request object
 * @returns {boolean} True if authenticated, false otherwise
 */
export function isAuthenticated(req) {
  // Skip during static generation
  if (typeof window === 'undefined' && process.env.NEXT_PHASE === 'phase-production-build') {
    return false;
  }

  try {
    return getCurrentUser(req) !== null;
  } catch (error) {
    console.error('Error checking authentication:', error);
    return false;
  }
}

/**
 * Check if the current user is an admin
 * @param {Object} req - Request object
 * @returns {boolean} True if admin, false otherwise
 */
export function isAdmin(req) {
  // Skip during static generation
  if (typeof window === 'undefined' && process.env.NEXT_PHASE === 'phase-production-build') {
    return false;
  }

  try {
    const user = getCurrentUser(req);
    return user !== null && user.role === 'admin';
  } catch (error) {
    console.error('Error checking admin status:', error);
    return false;
  }
}
