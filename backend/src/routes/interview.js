import { Router } from 'express';
import { getQuestions, evaluateAnswer, getUserReports } from '../services/interview.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

// GET /api/interview/questions?role=software-engineer
router.get('/questions', (req, res) => {
  const role = req.query.role || 'default';
  const questions = getQuestions(role);
  res.json({ role, questions });
});

// POST /api/interview/evaluate
router.post('/evaluate', optionalAuth, async (req, res, next) => {
  try {
    const { role, question, answer, userId } = req.body;
    if (!question || !answer) return res.status(400).json({ error: 'question and answer are required' });
    const effectiveUserId = req.user?.id || userId;
    const result = await evaluateAnswer({ role: role || 'General', question, answer, userId: effectiveUserId });
    res.json(result);
  } catch (err) { next(err); }
});

// GET /api/interview/reports/:userId
router.get('/reports/:userId', optionalAuth, async (req, res, next) => {
  try {
    const reports = await getUserReports(req.params.userId);
    res.json({ reports });
  } catch (err) { next(err); }
});

export default router;
