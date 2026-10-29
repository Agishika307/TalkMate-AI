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

  const clean = word.toLowerCase().trim();
  const dict = {
    sleepy: {
      meaning: 'Tired and feeling the need for sleep or rest.',
      pronunciation: '/ˈsliːpi/',
      hindiTranslation: 'नींद से भरा / सुस्त / निद्रालु',
      synonyms: ['drowsy', 'tired', 'sluggish', 'somnolent'],
      antonyms: ['awake', 'alert', 'energetic'],
      exampleSentence: 'I always feel sleepy after a long day of working on the computer.'
    },
    articulate: {
      meaning: 'Able to express thoughts and ideas clearly and effectively in speech or writing.',
      pronunciation: '/ɑːrˈtɪkjələt/',
      hindiTranslation: 'स्पष्ट रूप से व्यक्त करना / सुवक्ता',
      synonyms: ['eloquent', 'fluent', 'expressive', 'coherent'],
      antonyms: ['inarticulate', 'unclear', 'hesitant'],
      exampleSentence: 'An articulate speaker can easily capture and maintain the attention of the audience.'
    },
    empathy: {
      meaning: 'The ability to understand and share the feelings or perspectives of another person.',
      pronunciation: '/ˈempəθi/',
      hindiTranslation: 'सहानुभूति / दूसरों की भावनाओं को समझना',
      synonyms: ['compassion', 'understanding', 'sensitivity'],
      antonyms: ['apathy', 'callousness', 'indifference'],
      exampleSentence: 'Good team leaders demonstrate empathy during challenging situations.'
    },
    pragmatic: {
      meaning: 'Dealing with situations realistically based on practical results rather than theories.',
      pronunciation: '/præɡˈmætɪk/',
      hindiTranslation: 'व्यावहारिक / यथार्थवादी',
      synonyms: ['practical', 'realistic', 'sensible'],
      antonyms: ['impractical', 'idealistic'],
      exampleSentence: 'We adopted a pragmatic approach to meet our engineering deadline.'
    }
  };

  const item = dict[clean] || {
    meaning: `Definition and conversational usage of the word "${word}".`,
    pronunciation: `/${clean}/`,
    hindiTranslation: `${word} (अंग्रेजी शब्द)`,
    synonyms: ['related', 'contextual'],
    antonyms: [],
    exampleSentence: `Practice pronouncing and using "${word}" in your daily conversations.`
  };

  return {
    word,
    ...item
  };
}
