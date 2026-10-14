import { getDb } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';
import { chat } from './aiCoach.js';

// ─── Get vocabulary notebook ──────────────────────────────────────────────────
export async function getUserWords(userId) {
  const db = getDb();
  const { rows } = await db.query(
    'SELECT * FROM vocabulary_words WHERE user_id = $1 ORDER BY created_at DESC',
    [userId]
  );
  return rows;
}

// ─── Save a word ──────────────────────────────────────────────────────────────
export async function addWord({ userId, word, meaning = null, exampleSentence = null }) {
  const db = getDb();
  const id = uuidv4();
  const { rows } = await db.query(
    `INSERT INTO vocabulary_words (id, user_id, word, meaning, example_sentence)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT DO NOTHING RETURNING *`,
    [id, userId, word, meaning || 'Key vocabulary from TalkMate AI', exampleSentence || 'Practiced in TalkMate AI']
  );
  return rows[0] ?? { id, userId, word };
}

// ─── Toggle mastered ──────────────────────────────────────────────────────────
export async function toggleMastery(wordId) {
  const db = getDb();
  const { rows } = await db.query(
    'UPDATE vocabulary_words SET mastered = NOT mastered WHERE id = $1 RETURNING *',
    [wordId]
  );
  if (!rows.length) throw Object.assign(new Error('Word not found'), { status: 404 });
  return rows[0];
}

// ─── Delete a word ────────────────────────────────────────────────────────────
export async function deleteWord(wordId) {
  const db = getDb();
  await db.query('DELETE FROM vocabulary_words WHERE id = $1', [wordId]);
}

// ─── Analyze a word via AI ────────────────────────────────────────────────────
export async function analyzeWord(word) {
  const prompt = `Analyze the English word "${word}" and respond ONLY in this exact JSON format (no markdown):
{
  "word": "${word}",
  "meaning": "clear definition in simple English",
  "pronunciation": "/phonetic/",
  "hindiTranslation": "Hindi translation",
  "synonyms": ["word1", "word2", "word3"],
  "antonyms": ["word1", "word2"],
  "exampleSentence": "A natural example sentence using the word."
}`;

  const result = await chat(prompt, [], 'vocabulary');
  const raw = result.fullResponse || result.conversational;

  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
  } catch {
    // fall through to default
  }

  return {
    word,
    meaning: `The word "${word}" used in English communication.`,
    pronunciation: `/${word.toLowerCase()}/`,
    hindiTranslation: 'अर्थ उपलब्ध नहीं',
    synonyms: ['similar', 'related', 'comparable'],
    antonyms: ['opposite'],
    exampleSentence: `She used the word "${word}" confidently in conversation.`,
  };
}
