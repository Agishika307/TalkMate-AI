import { Router } from 'express';
import {
  getUserWords,
  addWord,
  toggleMastery,
  deleteWord,
  analyzeWord,
  getVocabularyLibrary,
  getVocabularyCategories,
  getWordOfTheDay,
  explainWordWithAi,
  compareWordsWithAi,
  generateVocabQuiz,
} from '../services/vocabulary.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

// GET /api/vocabulary/explore?search=&category=&difficulty=&page=1&limit=24
router.get('/explore', async (req, res, next) => {
  try {
    const { search, category, difficulty, page, limit } = req.query;
    const result = await getVocabularyLibrary({ search, category, difficulty, page, limit });
    res.json(result);
  } catch (err) { next(err); }
});

// GET /api/vocabulary/categories
router.get('/categories', async (req, res, next) => {
  try {
    const meta = await getVocabularyCategories();
    res.json(meta);
  } catch (err) { next(err); }
});

// GET /api/vocabulary/daily
router.get('/daily', async (req, res, next) => {
  try {
    const word = await getWordOfTheDay();
    res.json(word);
  } catch (err) { next(err); }
});

// POST /api/vocabulary/ai/explain
router.post('/ai/explain', async (req, res, next) => {
  try {
    const { word, level } = req.body || {};
    const result = await explainWordWithAi(word, level);
    res.json(result);
  } catch (err) { next(err); }
});

// POST /api/vocabulary/ai/compare
router.post('/ai/compare', async (req, res, next) => {
  try {
    const { word1, word2 } = req.body || {};
    const result = await compareWordsWithAi(word1, word2);
    res.json(result);
  } catch (err) { next(err); }
});

// POST /api/vocabulary/ai/quiz
router.post('/ai/quiz', async (req, res, next) => {
  try {
    const { category, difficulty, count } = req.body || {};
    const quiz = await generateVocabQuiz({ category, difficulty, count });
    res.json(quiz);
  } catch (err) { next(err); }
});

// GET /api/vocabulary/notebook?userId=xxx
router.get('/notebook', optionalAuth, async (req, res, next) => {
  try {
    const userId = req.user?.id || req.query.userId || 'guest_user';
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
router.post('/save/:word', optionalAuth, async (req, res, next) => {
  try {
    const userId = req.user?.id || req.query.userId || req.body?.userId || 'guest_user';
    const { meaning, hindiTranslation, exampleSentence } = req.body || {};
    const word = await addWord({
      userId,
      word: req.params.word,
      meaning,
      hindiTranslation,
      exampleSentence,
    });
    res.status(201).json({ status: 'saved', word });
  } catch (err) { next(err); }
});

// GET /api/vocabulary/:userId
router.get('/:userId', optionalAuth, async (req, res, next) => {
  try {
    const words = await getUserWords(req.params.userId);
    res.json({ words });
  } catch (err) { next(err); }
});

// POST /api/vocabulary
router.post('/', optionalAuth, async (req, res, next) => {
  try {
    const { userId, word, meaning, hindiTranslation, exampleSentence } = req.body;
    if (!word) return res.status(400).json({ error: 'word is required' });
    const effectiveUserId = req.user?.id || userId || 'guest_user';
    const saved = await addWord({
      userId: effectiveUserId,
      word,
      meaning,
      hindiTranslation,
      exampleSentence,
    });
    res.status(201).json(saved);
  } catch (err) { next(err); }
});

// PATCH /api/vocabulary/:wordId/master
router.patch('/:wordId/master', optionalAuth, async (req, res, next) => {
  try {
    const word = await toggleMastery(req.params.wordId);
    res.json(word);
  } catch (err) { next(err); }
});

// DELETE /api/vocabulary/:wordId
router.delete('/:wordId', optionalAuth, async (req, res, next) => {
  try {
    const userId = req.user?.id || req.query.userId || req.body?.userId || null;
    await deleteWord(req.params.wordId, userId);
    res.json({ message: 'Word deleted successfully', wordId: req.params.wordId });
  } catch (err) { next(err); }
});

export default router;
