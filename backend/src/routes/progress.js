import { Router } from 'express';
import { getUserProgress, getLeaderboard } from '../services/progress.js';

const router = Router();

// GET /api/progress/:userId
router.get('/:userId', async (req, res, next) => {
  try {
    const data = await getUserProgress(req.params.userId);
    if (!data) return res.status(404).json({ error: 'User not found' });
    res.json(data);
  } catch (err) { next(err); }
});

// GET /api/progress/leaderboard/top
router.get('/leaderboard/top', async (req, res, next) => {
  try {
    const leaderboard = await getLeaderboard();
    res.json({ leaderboard });
  } catch (err) { next(err); }
});

export default router;
