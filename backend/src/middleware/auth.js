import { verifyToken } from '../services/auth.js';
import { getUserById, sanitizeUser } from '../services/user.js';

/**
 * Require valid JWT Bearer token in Authorization header.
 * Attaches authenticated user object to req.user.
 */
export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    // Verify user exists in database
    const user = await getUserById(decoded.userId);
    if (!user) {
      return res.status(401).json({ error: 'User account no longer exists.' });
    }

    req.user = sanitizeUser(user);
    next();
  } catch (err) {
    res.status(err.status || 401).json({ error: err.message || 'Invalid authentication token' });
  }
}

/**
 * Optional authentication: attaches req.user if a valid token is present,
 * but allows the request to continue if not.
 */
export async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = verifyToken(token);
      const user = await getUserById(decoded.userId);
      if (user) {
        req.user = sanitizeUser(user);
      }
    }
  } catch {
    // Silently continue without authenticated user
    req.user = null;
  }
  next();
}
