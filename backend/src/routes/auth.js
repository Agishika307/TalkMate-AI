import { Router } from 'express';
import { getUserByEmail, createUser, getOrCreateUser } from '../services/user.js';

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
// Seamlessly signs in or automatically creates account if first time
router.post('/google', async (req, res, next) => {
  try {
    const { email, name, avatarUrl, googleId } = req.body;
    if (!email) return res.status(400).json({ error: 'Google email is required' });

    let user = await getUserByEmail(email);
    if (!user) {
      // Auto-register new Google user
      user = await createUser({
        name: name || email.split('@')[0],
        email,
        googleId,
        avatarUrl,
      });
    }

    return res.json({
      message: 'Google authentication successful',
      user: {
        ...user,
        avatarUrl: avatarUrl || user.image || null,
      },
    });
  } catch (err) { next(err); }
});

export default router;
