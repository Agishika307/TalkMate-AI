import { Router } from 'express';
import { getUserWords, addWord, toggleMastery, deleteWord, analyzeWord } from '../services/vocabulary.js';

const router = Router();

// GET /api/vocabulary/notebook?userId=xxx
router.get('/notebook', async (req, res, next) => {
  try {
    const userId = req.query.userId || 'guest_user';
    const words = await getUserWords(userId);
    res.json({ words });
  } catch (err) { next(err); }
});

// GET /api/vocabulary/analyze/:word
router.get('/analyze/:word', async (req, res, next) => {
  try {
    const result = await analyzeWord(req.params.word);
    res.json(result);
  } catch (err) { next(err); }
});

// POST /api/vocabulary/save/:word?userId=xxx
router.post('/save/:word', async (req, res, next) => {
  try {
    const userId = req.query.userId || req.body.userId || 'guest_user';
    const word = await addWord({ userId, word: req.params.word });
    res.status(201).json({ status: 'saved', word });
  } catch (err) { next(err); }
});

// GET /api/vocabulary/:userId  (notebook by userId path param)
router.get('/:userId', async (req, res, next) => {
  try {
    const words = await getUserWords(req.params.userId);
    res.json({ words });
  } catch (err) { next(err); }
});

// POST /api/vocabulary  (full word object)
router.post('/', async (req, res, next) => {
  try {
    const { userId, word, meaning, exampleSentence } = req.body;
    if (!word) return res.status(400).json({ error: 'word is required' });
    const saved = await addWord({ userId: userId || 'guest_user', word, meaning, exampleSentence });
    res.status(201).json(saved);
  } catch (err) { next(err); }
});

// PATCH /api/vocabulary/:wordId/master
router.patch('/:wordId/master', async (req, res, next) => {
  try {
    const word = await toggleMastery(req.params.wordId);
    res.json(word);
  } catch (err) { next(err); }
});

// DELETE /api/vocabulary/:wordId
router.delete('/:wordId', async (req, res, next) => {
  try {
    await deleteWord(req.params.wordId);
    res.json({ message: 'Word deleted successfully' });
  } catch (err) { next(err); }
});

export default router;
