import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'talkmate_jwt_dev_secret_key_change_in_production_2026';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * Hash a plain text password using bcrypt.
 * @param {string} password
 * @returns {Promise<string>}
 */
export async function hashPassword(password) {
  if (!password || typeof password !== 'string') {
    throw new Error('Password must be a non-empty string');
  }
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

/**
 * Compare plain text password against bcrypt hash.
 * @param {string} password
 * @param {string} hash
 * @returns {Promise<boolean>}
 */
export async function comparePassword(password, hash) {
  if (!password || !hash) return false;
  return bcrypt.compare(password, hash);
}

/**
 * Generate a signed JWT for an authenticated user.
 * @param {object} user
 * @returns {string}
 */
export function generateToken(user) {
  if (!user || !user.id) {
    throw new Error('Cannot generate token: user ID is missing');
  }
  return jwt.sign(
    {
      userId: user.id,
      email: user.email || null,
      name: user.name || null,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

/**
 * Verify and decode a JWT.
 * @param {string} token
 * @returns {object} decoded payload
 */
export function verifyToken(token) {
  if (!token) {
    const err = new Error('Authentication token required');
    err.status = 401;
    throw err;
  }
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    const error = new Error('Invalid or expired authentication token');
    error.status = 401;
    throw error;
  }
}

/**
 * Remove sensitive credentials (such as password_hash) before returning user to client.
 * @param {object} user
 * @returns {object}
 */
export function sanitizeUser(user) {
  if (!user) return null;
  const { password_hash, ...safeUser } = user;
  return safeUser;
}
