import { Router } from 'express';
import { getUserById, getOrCreateUser, sanitizeUser } from '../services/user.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// GET /api/user/:userId - protected profile endpoint
router.get('/:userId', requireAuth, async (req, res, next) => {
  try {
    const user = await getUserById(req.params.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(sanitizeUser(user));
  } catch (err) { next(err); }
});

// POST /api/user/ensure — ensure user exists (guest / fallback session support)
router.post('/ensure', async (req, res, next) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: 'userId is required' });
    const user = await getOrCreateUser(userId);
    res.json(sanitizeUser(user));
  } catch (err) { next(err); }
});

export default router;
