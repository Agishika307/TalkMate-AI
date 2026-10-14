import { Router } from 'express';
import { getUserById, getOrCreateUser } from '../services/user.js';

const router = Router();

// GET /api/user/:userId
router.get('/:userId', async (req, res, next) => {
  try {
    const user = await getUserById(req.params.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) { next(err); }
});

// POST /api/user/ensure  — ensure user exists (used for guest sessions)
router.post('/ensure', async (req, res, next) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: 'userId is required' });
    const user = await getOrCreateUser(userId);
    res.json(user);
  } catch (err) { next(err); }
});

export default router;
