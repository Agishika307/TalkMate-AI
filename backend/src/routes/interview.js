import { Router } from 'express';
import multer from 'multer';
import {
  getQuestions,
  evaluateAnswer,
  getUserReports,
  extractTextFromPdfBuffer,
  generateResumeQuestions,
  evaluateInterviewSession,
} from '../services/interview.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }, // 8MB max PDF
});

// GET /api/interview/questions?role=software-engineer
router.get('/questions', (req, res) => {
  const role = req.query.role || 'default';
  const questions = getQuestions(role);
  res.json({ role, questions });
});

// POST /api/interview/resume-questions (supports PDF file upload or JSON)
router.post('/resume-questions', upload.single('resume'), async (req, res, next) => {
  try {
    const role = req.body?.role || 'Software Engineer';
    const level = req.body?.level || 'intermediate';
    let resumeText = req.body?.resumeText || '';

    if (req.file?.buffer) {
      resumeText = await extractTextFromPdfBuffer(req.file.buffer);
    } else if (req.body?.pdfBase64) {
      const base64Clean = req.body.pdfBase64.replace(/^data:application\/pdf;base64,/, '');
      const buf = Buffer.from(base64Clean, 'base64');
      resumeText = await extractTextFromPdfBuffer(buf);
    }

    const result = await generateResumeQuestions({ role, level, resumeText });
    res.json(result);
  } catch (err) { next(err); }
});

// POST /api/interview/evaluate-session
router.post('/evaluate-session', optionalAuth, async (req, res, next) => {
  try {
    const { role, level, qaList, userId } = req.body || {};
    if (!Array.isArray(qaList) || qaList.length === 0) {
      return res.status(400).json({ error: 'qaList is required' });
    }
    const effectiveUserId = req.user?.id || userId || null;
    const evaluation = await evaluateInterviewSession({
      role: role || 'General',
      level: level || 'intermediate',
      qaList,
      userId: effectiveUserId,
    });
    res.json(evaluation);
  } catch (err) { next(err); }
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
