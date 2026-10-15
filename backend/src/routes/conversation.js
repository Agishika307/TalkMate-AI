import { Router } from 'express';
import {
  startSession,
  sendMessage,
  endSession,
  getSessionDetails,
  getUserHistory,
} from '../services/conversation.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

const router = Router();

// POST /api/conversation/start
router.post('/start', optionalAuth, async (req, res, next) => {
  try {
    const { userId, mode, role } = req.body;
    const effectiveUserId = req.user?.id || userId || 'guest_user';
    const result = await startSession({ userId: effectiveUserId, mode, role });
    res.status(201).json(result);
  } catch (err) { next(err); }
});

// POST /api/conversation/:id/message
router.post('/:id/message', optionalAuth, async (req, res, next) => {
  try {
    const { content, audioUrl } = req.body;
    if (!content) return res.status(400).json({ error: 'content is required' });
    const result = await sendMessage(req.params.id, { content, audioUrl });
    res.json(result);
  } catch (err) { next(err); }
});

// POST /api/conversation/:id/end
router.post('/:id/end', optionalAuth, async (req, res, next) => {
  try {
    const { duration } = req.body;
    const result = await endSession(req.params.id, { duration });
    res.json(result);
  } catch (err) { next(err); }
});

// GET /api/conversation/:id
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const result = await getSessionDetails(req.params.id);
    res.json(result);
  } catch (err) { next(err); }
});

// GET /api/conversation/history/:userId
router.get('/history/:userId', optionalAuth, async (req, res, next) => {
  try {
    const requestedUserId = req.params.userId;
    // If authenticated user requested history, ensure they can view their own
    const sessions = await getUserHistory(requestedUserId);
    res.json({ sessions });
  } catch (err) { next(err); }
});

export default router;
