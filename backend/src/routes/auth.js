import { Router } from 'express';
import {
  getUserByEmail,
  getUserByGoogleId,
  createUser,
  linkGoogleAccount,
  getOrCreateUser,
} from '../services/user.js';
import { verifyGoogleIdToken } from '../services/googleAuth.js';

const router = Router();

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, email } = req.body;
    if (!name || !email) return res.status(400).json({ error: 'Name and email are required' });

    const existing = await getUserByEmail(email);
    if (existing) return res.status(409).json({ error: 'Email already registered', user: existing });

    const user = await createUser({ name, email });
    res.status(201).json({ message: 'Registered successfully', user });
  } catch (err) { next(err); }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, userId } = req.body;

    // Login by email
    if (email) {
      const user = await getUserByEmail(email);
      if (!user) return res.status(404).json({ error: 'Account not found with this email. Please sign up first.' });
      return res.json({ message: 'Login successful', user });
    }

    // Login / auto-create by userId (guest support)
    if (userId) {
      const user = await getOrCreateUser(userId);
      return res.json({ message: 'Login successful', user });
    }

    return res.status(400).json({ error: 'Provide email or userId' });
  } catch (err) { next(err); }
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
      return res.json({
        message: 'Google sign-in successful',
        user: {
          ...user,
          avatarUrl: user.avatar_url || user.image || picture,
        },
      });
    }

    // 2. Account linking: Check if user exists with the verified Google email
    const existingByEmail = await getUserByEmail(email);
    if (existingByEmail) {
      // Safely link Google sub to existing user profile
      user = await linkGoogleAccount(existingByEmail.id, sub, picture, name);
      return res.json({
        message: 'Google account linked successfully',
        user: {
          ...user,
          avatarUrl: user.avatar_url || user.image || picture,
        },
      });
    }

    // 3. New user registration via Google
    user = await createUser({
      name,
      email,
      googleId: sub,
      avatarUrl: picture,
    });

    return res.status(201).json({
      message: 'Google registration successful',
      user: {
        ...user,
        avatarUrl: user.avatar_url || user.image || picture,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
