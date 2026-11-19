import { getDb } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';
import { chat } from './aiCoach.js';

// In-memory fallback for serverless resilience
const inMemoryVocabulary = new Map();

const COMMON_TYPOS = {
  pressimist: 'pessimist',
  pesimist: 'pessimist',
  pessemist: 'pessimist',
  optimiss: 'optimist',
  enviroment: 'environment',
  goverment: 'government',
  definately: 'definitely',
  definitly: 'definitely',
  seperate: 'separate',
  untill: 'until',
  recieved: 'received',
  recieve: 'receive',
  neccessary: 'necessary',
  succesful: 'successful',
  truely: 'truly',
  grammer: 'grammar',
  occurred: 'occurred',
  occured: 'occurred',
  pronounciation: 'pronunciation',
  articulat: 'articulate',
  resiliant: 'resilient',
  empaty: 'empathy',
  pragmetick: 'pragmatic',
};

const CURATED_DICT = {
  pessimist: {
    meaning: 'A person who habitually expects the worst outcome or views situations negatively.',
    pronunciation: '/ˈpesɪmɪst/',
    hindiTranslation: 'निराशावादी (Nirashawadi)',
    synonyms: ['cynic', 'defeatist', 'skeptic', 'doubter'],
    antonyms: ['optimist', 'idealist', 'dreamer'],
    exampleSentence: "Don't be such a pessimist; setbacks are simply learning opportunities.",
  },
  optimist: {
    meaning: 'A person who tends to be hopeful and confident about the future or the success of something.',
    pronunciation: '/ˈɒptɪmɪst/',
    hindiTranslation: 'आशावादी (Aashawadi)',
    synonyms: ['positive thinker', 'idealist', 'dreamer'],
    antonyms: ['pessimist', 'cynic', 'defeatist'],
    exampleSentence: 'An optimist sees opportunity in every difficulty.',
  },
  sleepy: {
    meaning: 'Tired and feeling the need for sleep or rest.',
    pronunciation: '/ˈsliːpi/',
    hindiTranslation: 'नींद से भरा / सुस्त / निद्रालु',
    synonyms: ['drowsy', 'tired', 'sluggish', 'somnolent'],
    antonyms: ['awake', 'alert', 'energetic'],
    exampleSentence: 'I always feel sleepy after a long day of working on the computer.',
  },
  articulate: {
    meaning: 'Able to express thoughts and ideas clearly and effectively in speech or writing.',
    pronunciation: '/ɑːrˈtɪkjələt/',
    hindiTranslation: 'स्पष्ट रूप से व्यक्त करना / सुवक्ता',
    synonyms: ['eloquent', 'fluent', 'expressive', 'coherent'],
    antonyms: ['inarticulate', 'unclear', 'hesitant'],
    exampleSentence: 'An articulate speaker can easily capture and maintain the attention of the audience.',
  },
  empathy: {
    meaning: 'The ability to understand and share the feelings or perspectives of another person.',
    pronunciation: '/ˈempəθi/',
    hindiTranslation: 'सहानुभूति / दूसरों की भावनाओं को समझना',
    synonyms: ['compassion', 'understanding', 'sensitivity'],
    antonyms: ['apathy', 'callousness', 'indifference'],
    exampleSentence: 'Good team leaders demonstrate empathy during challenging situations.',
  },
  pragmatic: {
    meaning: 'Dealing with situations realistically based on practical results rather than theories.',
    pronunciation: '/præɡˈmætɪk/',
    hindiTranslation: 'व्यावहारिक / यथार्थवादी',
    synonyms: ['practical', 'realistic', 'sensible'],
    antonyms: ['impractical', 'idealistic'],
    exampleSentence: 'We adopted a pragmatic approach to meet our engineering deadline.',
  },
  resilient: {
    meaning: 'Able to recover quickly from difficult conditions, failures, or emotional setbacks.',
    pronunciation: '/rɪˈzɪliənt/',
    hindiTranslation: 'लचीला / कठिनाइयों से उबरने वाला',
    synonyms: ['tough', 'tenacious', 'adaptable', 'buoyant'],
    antonyms: ['fragile', 'vulnerable', 'weak'],
    exampleSentence: 'The startup team remained resilient through product pivots.',
  },
};

// ─── Get vocabulary notebook ──────────────────────────────────────────────────
export async function getUserWords(userId) {
  try {
    const db = getDb();
    const { rows } = await db.query(
      `SELECT id, user_id, word, meaning,
              COALESCE(hindi_translation, '') as "hindiTranslation",
              COALESCE(example_sentence, '') as "exampleSentence",
              mastered, created_at
       FROM vocabulary_words
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );
    inMemoryVocabulary.set(userId, rows);
    return rows;
  } catch (err) {
    console.warn('[Vocabulary] DB unavailable, returning in-memory notebook:', err.message);
    return inMemoryVocabulary.get(userId) || [];
  }
}

// ─── Save a word ──────────────────────────────────────────────────────────────
export async function addWord({ userId, word, meaning = null, hindiTranslation = null, exampleSentence = null }) {
  const cleanWord = (word || '').trim();
  if (!cleanWord) {
    const err = new Error('Word is required');
    err.status = 400;
    throw err;
  }
  const cleanUserId = userId || 'guest_user';

  // 1. Case-insensitive duplicate check in DB or in-memory
  let isDuplicate = false;
  try {
    const db = getDb();
    const { rows } = await db.query(
      'SELECT id, word FROM vocabulary_words WHERE user_id = $1 AND LOWER(TRIM(word)) = LOWER($2)',
      [cleanUserId, cleanWord]
    );
    if (rows.length > 0) isDuplicate = true;
  } catch {
    const inMemList = inMemoryVocabulary.get(cleanUserId) || [];
    if (inMemList.some((w) => w.word && w.word.trim().toLowerCase() === cleanWord.toLowerCase())) {
      isDuplicate = true;
    }
  }

  if (isDuplicate) {
    const err = new Error('This word is already in your vocabulary.');
    err.status = 409;
    err.code = 'DUPLICATE_WORD';
    throw err;
  }

  const id = uuidv4();
  const entry = {
    id,
    user_id: cleanUserId,
    word: cleanWord,
    meaning: meaning || 'Key vocabulary from TalkMate AI',
    hindi_translation: hindiTranslation || null,
    hindiTranslation: hindiTranslation || null,
    example_sentence: exampleSentence || 'Practiced in TalkMate AI',
    exampleSentence: exampleSentence || 'Practiced in TalkMate AI',
    mastered: false,
    created_at: new Date().toISOString(),
  };

  try {
    const db = getDb();
    const { rows } = await db.query(
      `INSERT INTO vocabulary_words (id, user_id, word, meaning, hindi_translation, example_sentence)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, user_id, word, meaning,
                 COALESCE(hindi_translation, '') as "hindiTranslation",
                 COALESCE(example_sentence, '') as "exampleSentence",
                 mastered, created_at`,
      [id, cleanUserId, cleanWord, entry.meaning, entry.hindi_translation, entry.example_sentence]
    );
    const saved = rows[0] ?? entry;
    const existing = inMemoryVocabulary.get(cleanUserId) || [];
    inMemoryVocabulary.set(cleanUserId, [saved, ...existing.filter((w) => w.id !== id)]);
    return saved;
  } catch (err) {
    if (err.code === '23505') {
      const dupErr = new Error('This word is already in your vocabulary.');
      dupErr.status = 409;
      dupErr.code = 'DUPLICATE_WORD';
      throw dupErr;
    }
    console.warn('[Vocabulary] DB unavailable, saving in-memory:', err.message);
    const existing = inMemoryVocabulary.get(cleanUserId) || [];
    inMemoryVocabulary.set(cleanUserId, [entry, ...existing]);
    return entry;
  }
}

// ─── Toggle mastered ──────────────────────────────────────────────────────────
export async function toggleMastery(wordId) {
  try {
    const db = getDb();
    const { rows } = await db.query(
      'UPDATE vocabulary_words SET mastered = NOT mastered WHERE id = $1 RETURNING *',
      [wordId]
    );
    if (!rows.length) throw Object.assign(new Error('Word not found'), { status: 404 });
    return rows[0];
  } catch (err) {
    console.warn('[Vocabulary] DB toggleMastery failed:', err.message);
    return { id: wordId, mastered: true };
  }
}

// ─── Delete a word (user-scoped) ──────────────────────────────────────────────
export async function deleteWord(wordId, userId = null) {
  try {
    const db = getDb();
    if (userId) {
      await db.query('DELETE FROM vocabulary_words WHERE id = $1 AND user_id = $2', [wordId, userId]);
    } else {
      await db.query('DELETE FROM vocabulary_words WHERE id = $1', [wordId]);
    }
  } catch (err) {
    console.warn('[Vocabulary] DB deleteWord failed:', err.message);
  }

  // Also remove from in-memory store
  if (userId) {
    const list = inMemoryVocabulary.get(userId) || [];
    inMemoryVocabulary.set(userId, list.filter((w) => w.id !== wordId));
  } else {
    for (const [uid, list] of inMemoryVocabulary.entries()) {
      inMemoryVocabulary.set(uid, list.filter((w) => w.id !== wordId));
    }
  }

  return true;
}

// ─── Analyze a word via AI or Curated Dictionary ──────────────────────────────
export async function analyzeWord(word) {
  const rawWord = (word || '').trim();
  const clean = rawWord.toLowerCase();

  // 1. Check common typos
  const correctedWord = COMMON_TYPOS[clean] || clean;
  const isTypo = correctedWord !== clean;

  // 2. Check Curated Dictionary
  if (CURATED_DICT[correctedWord]) {
    const item = CURATED_DICT[correctedWord];
    return {
      word: correctedWord,
      searchedWord: rawWord,
      didYouMean: isTypo ? correctedWord : null,
      ...item,
    };
  }

  // 3. Try Free Dictionary API
  try {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(correctedWord)}`, {
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const data = await res.json();
      const first = data?.[0];
      const meaningObj = first?.meanings?.[0];
      const def = meaningObj?.definitions?.[0];

      return {
        word: first?.word || correctedWord,
        searchedWord: rawWord,
        didYouMean: isTypo ? correctedWord : null,
        meaning: def?.definition || `Definition of ${correctedWord} in English.`,
        pronunciation: first?.phonetic || `/${correctedWord}/`,
        hindiTranslation: `${correctedWord} (अंग्रेजी संदर्भ: ${meaningObj?.partOfSpeech || 'शब्द'})`,
        synonyms: (meaningObj?.synonyms || []).slice(0, 5),
        antonyms: (meaningObj?.antonyms || []).slice(0, 3),
        exampleSentence: def?.example || `Practice using "${correctedWord}" in your daily English speech.`,
      };
    }
  } catch {
    // Continue to fallback
  }

  // 4. Fallback response
  return {
    word: correctedWord,
    searchedWord: rawWord,
    didYouMean: isTypo ? correctedWord : null,
    meaning: `Definition and conversational usage of the word "${correctedWord}".`,
    pronunciation: `/${correctedWord}/`,
    hindiTranslation: `${correctedWord} (अंग्रेजी शब्द)`,
    synonyms: ['related', 'contextual'],
    antonyms: [],
    exampleSentence: `Practice pronouncing and using "${correctedWord}" in your daily conversations.`,
  };
}
