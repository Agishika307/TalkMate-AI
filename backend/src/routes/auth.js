import { Router } from 'express';
import {
  getUserByEmail,
  getUserByGoogleId,
  createUser,
  linkGoogleAccount,
  setUserPassword,
  sanitizeUser,
} from '../services/user.js';
import {
  hashPassword,
  comparePassword,
  generateToken,
} from '../services/auth.js';
import { verifyGoogleIdToken } from '../services/googleAuth.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required' });
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = await getUserByEmail(cleanEmail);

    if (existing) {
      // If user signed up via Google but hasn't set a password yet, set it safely
      if (existing.google_id && !existing.password_hash) {
        const passwordHash = await hashPassword(password);
        const updated = await setUserPassword(existing.id, passwordHash);
        const token = generateToken(updated);
        return res.status(200).json({
          message: 'Password set and account linked successfully',
          token,
          user: sanitizeUser(updated),
        });
      }
      return res.status(409).json({ error: 'An account with this email is already registered. Please sign in.' });
    }

    const passwordHash = await hashPassword(password);
    const user = await createUser({
      name: name.trim(),
      email: cleanEmail,
      passwordHash,
    });

    const token = generateToken(user);
    res.status(201).json({
      message: 'Registered successfully',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
// Strictly requires password - never allows email-only login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Enforce email and password presence
    if (!email || !password) {
      return res.status(400).json({ error: 'Both email and password are required' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = await getUserByEmail(cleanEmail);

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Google-only account without password
    if (!user.password_hash) {
      if (user.google_id) {
        return res.status(400).json({
          error: 'This account was created with Google Sign-In. Please click "Continue with Google" to sign in.',
        });
      }
      return res.status(401).json({ error: 'Password not configured for this account. Please sign up or contact support.' });
    }

    const isMatch = await comparePassword(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = generateToken(user);
    return res.json({
      message: 'Login successful',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/google
// Securely verifies Google ID token or exchanges authorization code using Google public certs
router.post('/google', async (req, res, next) => {
  try {
    const { idToken, code, redirectUri } = req.body;
    if (!idToken && !code) {
      return res.status(400).json({ error: 'Google ID token (idToken) or authorization code (code) is required' });
    }

    // Cryptographic verification of token signature, expiration, issuer, audience
    let verified;
    try {
      if (idToken) {
        verified = await verifyGoogleIdToken(idToken);
      } else {
        const { verifyGoogleAuthCode } = await import('../services/googleAuth.js');
        verified = await verifyGoogleAuthCode(code, redirectUri);
      }
    } catch (verifyErr) {
      const status = verifyErr.status || 401;
      return res.status(status).json({ error: verifyErr.message });
    }

    const { sub, email, name, picture } = verified;

    // 1. Check if user already exists with this Google sub
    let user = await getUserByGoogleId(sub);
    if (user) {
      const token = generateToken(user);
      return res.json({
        message: 'Google sign-in successful',
        token,
        user: sanitizeUser({
          ...user,
          avatarUrl: user.avatar_url || user.image || picture,
        }),
      });
    }

    // 2. Account linking: Check if user exists with the verified Google email
    const existingByEmail = await getUserByEmail(email);
    if (existingByEmail) {
      // Safely link Google sub to existing user profile
      user = await linkGoogleAccount(existingByEmail.id, sub, picture, name);
      const token = generateToken(user);
      return res.json({
        message: 'Google account linked successfully',
        token,
        user: sanitizeUser({
          ...user,
          avatarUrl: user.avatar_url || user.image || picture,
        }),
      });
    }

    // 3. New user registration via Google
    user = await createUser({
      name,
      email,
      googleId: sub,
      avatarUrl: picture,
    });

    const token = generateToken(user);
    return res.status(201).json({
      message: 'Google registration successful',
      token,
      user: sanitizeUser({
        ...user,
        avatarUrl: user.avatar_url || user.image || picture,
      }),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
// Returns current authenticated user profile using JWT
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
