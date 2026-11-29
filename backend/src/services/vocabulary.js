import { getDb } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';
import { generateAiText } from './aiCoach.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// In-memory fallback for user notebook
const inMemoryVocabulary = new Map();

// In-memory cache for the global vocabulary library
let vocabLibraryCache = [];
try {
  const datasetPath = path.join(__dirname, '..', 'data', 'vocabularyDataset.json');
  if (fs.existsSync(datasetPath)) {
    const raw = fs.readFileSync(datasetPath, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      vocabLibraryCache = parsed;
    }
  }
} catch (err) {
  console.warn('[Vocabulary] Could not preload vocabularyDataset.json:', err.message);
}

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

// ─── Translate any English word/phrase to Devanagari Hindi ───────────────────
async function translateToHindi(text) {
  const clean = (text || '').trim();
  if (!clean) return null;

  // 1. Try Google Translate GTX endpoint (free, fast, no API key)
  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=hi&dt=t&q=${encodeURIComponent(clean)}`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (res.ok) {
      const data = await res.json();
      const translated = Array.isArray(data?.[0])
        ? data[0].map((part) => part?.[0] || '').join('').trim()
        : null;
      if (translated && translated.toLowerCase() !== clean.toLowerCase()) {
        return translated;
      }
    }
  } catch {
    // Fallback to MyMemory
  }

  // 2. Try MyMemory Translation API
  try {
    const res = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=en|hi`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (res.ok) {
      const data = await res.json();
      const translated = data?.responseData?.translatedText?.trim();
      if (translated && translated.toLowerCase() !== clean.toLowerCase()) {
        return translated;
      }
    }
  } catch {
    // Ignore
  }

  return null;
}

// ─── Analyze a word via Library, AI, or Dictionary ─────────────────────────────
export async function analyzeWord(word) {
  const rawWord = (word || '').trim();
  const clean = rawWord.toLowerCase();

  // 1. Check common typos
  const correctedWord = COMMON_TYPOS[clean] || clean;
  const isTypo = correctedWord !== clean;

  // 2. Check our rich local Vocabulary Library first
  const libMatch = vocabLibraryCache.find(
    (item) => item.word && item.word.trim().toLowerCase() === correctedWord
  );
  if (libMatch) {
    return {
      word: libMatch.word,
      searchedWord: rawWord,
      didYouMean: isTypo ? correctedWord : null,
      meaning: libMatch.englishDefinition,
      pronunciation: libMatch.pronunciation || `/${libMatch.word}/`,
      partOfSpeech: libMatch.partOfSpeech,
      hindiTranslation: libMatch.hindiMeaning,
      romanMeaning: libMatch.romanMeaning,
      synonyms: libMatch.synonyms || [],
      antonyms: libMatch.antonyms || [],
      exampleSentence: libMatch.exampleSentence,
      exampleHindi: libMatch.exampleHindi,
      difficulty: libMatch.difficulty,
      category: libMatch.category,
    };
  }

  // 3. Check Curated Dictionary
  if (CURATED_DICT[correctedWord]) {
    const item = CURATED_DICT[correctedWord];
    return {
      word: correctedWord,
      searchedWord: rawWord,
      didYouMean: isTypo ? correctedWord : null,
      ...item,
    };
  }

  // 4. Try Free Dictionary API + Live Hindi Translation in parallel
  const [dictRes, hindiWord] = await Promise.all([
    fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(correctedWord)}`, {
      signal: AbortSignal.timeout(4500),
    }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    translateToHindi(correctedWord),
  ]);

  if (dictRes && Array.isArray(dictRes) && dictRes[0]) {
    const first = dictRes[0];
    const meaningObj = first?.meanings?.[0];
    const def = meaningObj?.definitions?.[0];

    return {
      word: first?.word || correctedWord,
      searchedWord: rawWord,
      didYouMean: isTypo ? correctedWord : null,
      meaning: def?.definition || `Definition of ${correctedWord} in English.`,
      pronunciation: first?.phonetic || `/${correctedWord}/`,
      partOfSpeech: meaningObj?.partOfSpeech || 'noun',
      hindiTranslation: hindiWord || `${correctedWord} (अंग्रेजी संदर्भ: ${meaningObj?.partOfSpeech || 'शब्द'})`,
      synonyms: (meaningObj?.synonyms || []).slice(0, 5),
      antonyms: (meaningObj?.antonyms || []).slice(0, 3),
      exampleSentence: def?.example || `Practice using "${correctedWord}" in your daily English speech.`,
    };
  }

  // 5. Fallback response (still includes real Hindi translation if available)
  return {
    word: correctedWord,
    searchedWord: rawWord,
    didYouMean: isTypo ? correctedWord : null,
    meaning: `Definition and conversational usage of the word "${correctedWord}".`,
    pronunciation: `/${correctedWord}/`,
    hindiTranslation: hindiWord || `${correctedWord} (अंग्रेजी शब्द)`,
    synonyms: ['related', 'contextual'],
    antonyms: [],
    exampleSentence: `Practice pronouncing and using "${correctedWord}" in your daily conversations.`,
  };
}

// ─── Explore Vocabulary Library (Paginated, Searchable, Filtered) ──────────────
export async function getVocabularyLibrary({
  search = '',
  category = 'All',
  difficulty = 'All',
  page = 1,
  limit = 24,
} = {}) {
  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 24));
  const offset = (safePage - 1) * safeLimit;
  const q = (search || '').trim();
  const cat = (category || 'All').trim();
  const diff = (difficulty || 'All').trim();

  try {
    const db = getDb();
    const conditions = [];
    const params = [];

    if (q) {
      params.push(`%${q}%`);
      const pIdx = params.length;
      conditions.push(
        `(word ILIKE $${pIdx} OR hindi_meaning ILIKE $${pIdx} OR roman_meaning ILIKE $${pIdx} OR english_definition ILIKE $${pIdx})`
      );
    }
    if (cat && cat !== 'All') {
      params.push(cat);
      conditions.push(`LOWER(category) = LOWER($${params.length})`);
    }
    if (diff && diff !== 'All') {
      params.push(diff);
      conditions.push(`LOWER(difficulty) = LOWER($${params.length})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await db.query(
      `SELECT COUNT(*)::int AS total FROM vocabulary_library ${whereClause}`,
      params
    );
    const total = countRes.rows[0]?.total || 0;

    if (total > 0 || (q || cat !== 'All' || diff !== 'All')) {
      const dataParams = [...params, safeLimit, offset];
      const { rows } = await db.query(
        `SELECT id, word,
                hindi_meaning AS "hindiMeaning",
                roman_meaning AS "romanMeaning",
                english_definition AS "englishDefinition",
                part_of_speech AS "partOfSpeech",
                synonyms, antonyms,
                example_sentence AS "exampleSentence",
                example_hindi AS "exampleHindi",
                difficulty, category, pronunciation
         FROM vocabulary_library
         ${whereClause}
         ORDER BY word ASC
         LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
        dataParams
      );

      if (rows.length > 0 || total > 0) {
        return {
          items: rows,
          total,
          page: safePage,
          limit: safeLimit,
          totalPages: Math.max(1, Math.ceil(total / safeLimit)),
        };
      }
    }
  } catch (err) {
    console.warn('[Vocabulary] DB explore unavailable, using in-memory library:', err.message);
  }

  // In-memory fallback filtering & pagination
  let filtered = vocabLibraryCache;
  if (q) {
    const lowerQ = q.toLowerCase();
    filtered = filtered.filter(
      (item) =>
        (item.word && item.word.toLowerCase().includes(lowerQ)) ||
        (item.hindiMeaning && item.hindiMeaning.toLowerCase().includes(lowerQ)) ||
        (item.romanMeaning && item.romanMeaning.toLowerCase().includes(lowerQ)) ||
        (item.englishDefinition && item.englishDefinition.toLowerCase().includes(lowerQ))
    );
  }
  if (cat && cat !== 'All') {
    const lowerCat = cat.toLowerCase();
    filtered = filtered.filter((item) => item.category && item.category.toLowerCase() === lowerCat);
  }
  if (diff && diff !== 'All') {
    const lowerDiff = diff.toLowerCase();
    filtered = filtered.filter((item) => item.difficulty && item.difficulty.toLowerCase() === lowerDiff);
  }

  const sorted = [...filtered].sort((a, b) => (a.word || '').localeCompare(b.word || ''));
  const total = sorted.length;
  const items = sorted.slice(offset, offset + safeLimit);

  return {
    items,
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.max(1, Math.ceil(total / safeLimit)),
  };
}

// ─── Get Filter Metadata (Categories & Difficulty Counts) ─────────────────────
export async function getVocabularyCategories() {
  const categories = new Set();
  vocabLibraryCache.forEach((item) => {
    if (item.category) categories.add(item.category);
  });
  return {
    categories: ['All', ...Array.from(categories).sort()],
    difficulties: ['All', 'Beginner', 'Intermediate', 'Advanced'],
    totalWords: vocabLibraryCache.length,
  };
}

// ─── Word of the Day (Deterministic Daily Pick) ────────────────────────────────
export async function getWordOfTheDay() {
  const todayStr = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  let hash = 0;
  for (let i = 0; i < todayStr.length; i++) {
    hash = (hash * 31 + todayStr.charCodeAt(i)) >>> 0;
  }

  try {
    const db = getDb();
    const { rows: countRows } = await db.query('SELECT COUNT(*)::int AS total FROM vocabulary_library');
    const total = countRows[0]?.total || 0;
    if (total > 0) {
      const idx = hash % total;
      const { rows } = await db.query(
        `SELECT id, word,
                hindi_meaning AS "hindiMeaning",
                roman_meaning AS "romanMeaning",
                english_definition AS "englishDefinition",
                part_of_speech AS "partOfSpeech",
                synonyms, antonyms,
                example_sentence AS "exampleSentence",
                example_hindi AS "exampleHindi",
                difficulty, category, pronunciation
         FROM vocabulary_library
         ORDER BY word ASC
         LIMIT 1 OFFSET $1`,
        [idx]
      );
      if (rows[0]) {
        return { date: todayStr, ...rows[0] };
      }
    }
  } catch (err) {
    console.warn('[Vocabulary] DB Word of the Day unavailable, using cache:', err.message);
  }

  if (vocabLibraryCache.length === 0) {
    return {
      date: todayStr,
      word: 'articulate',
      hindiMeaning: 'स्पष्ट रूप से व्यक्त करना / सुवक्ता',
      romanMeaning: 'spasht roop se vyakt karna',
      englishDefinition: 'Able to express thoughts and ideas clearly and effectively.',
      partOfSpeech: 'adjective',
      synonyms: ['eloquent', 'fluent', 'coherent'],
      antonyms: ['inarticulate', 'unclear'],
      exampleSentence: 'An articulate speaker captures the attention of the audience.',
      exampleHindi: 'एक सुवक्ता दर्शकों का ध्यान आसानी से आकर्षित कर लेता है।',
      difficulty: 'Intermediate',
      category: 'Communication',
      pronunciation: '/ɑːrˈtɪkjələt/',
    };
  }

  const idx = hash % vocabLibraryCache.length;
  return { date: todayStr, ...vocabLibraryCache[idx] };
}

// ─── Helper to parse JSON from AI output safely ───────────────────────────────
function extractJsonFromAi(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

// ─── AI Feature 1: Explain any word in simple English & Hindi ─────────────────
export async function explainWordWithAi(word, level = 'intermediate') {
  const cleanWord = (word || '').trim();
  if (!cleanWord) {
    const err = new Error('word is required');
    err.status = 400;
    throw err;
  }

  const baseInfo = await analyzeWord(cleanWord);

  const prompt = `You are an English-to-Hindi vocabulary coach for Indian learners (level: ${level}).
Explain the English word "${cleanWord}" clearly.
Return ONLY a valid JSON object with these exact keys:
{
  "word": "${cleanWord}",
  "simpleEnglish": "A very simple 1-2 sentence explanation in easy English",
  "hindiExplanation": "Clear explanation in simple Hindi (Devanagari) + Hinglish meaning",
  "dailyConversationUse": "How and when Indians can use this word naturally in daily conversation or office/interviews",
  "exampleDialogue": "A short 2-line realistic dialogue showing the word in action",
  "synonyms": ["synonym1", "synonym2", "synonym3"],
  "antonyms": ["antonym1", "antonym2"],
  "relatedWords": ["related1", "related2", "related3"]
}`;

  try {
    const raw = await generateAiText(prompt);
    const parsed = extractJsonFromAi(raw);
    if (parsed && parsed.simpleEnglish && parsed.hindiExplanation) {
      return {
        ...baseInfo,
        ...parsed,
        aiPowered: true,
      };
    }
  } catch (err) {
    console.warn('[Vocabulary AI Explain] Fallback used:', err.message);
  }

  // Deterministic high-quality fallback
  return {
    ...baseInfo,
    word: baseInfo.word || cleanWord,
    simpleEnglish: baseInfo.meaning || `The word "${cleanWord}" is used to express a clear idea in English.`,
    hindiExplanation: `${baseInfo.hindiTranslation || cleanWord}${baseInfo.romanMeaning ? ` (${baseInfo.romanMeaning})` : ''} — ${baseInfo.exampleHindi || 'इसे दैनिक अंग्रेजी बातचीत में आत्मविश्वास से उपयोग किया जाता है।'}`,
    dailyConversationUse: `Use "${baseInfo.word || cleanWord}" in ${baseInfo.category || 'daily'} conversations, emails, or interviews to sound more natural and expressive.`,
    exampleDialogue: `A: How did you find today's session?\nB: ${baseInfo.exampleSentence || `Using "${cleanWord}" here makes the sentence much clearer!`}`,
    relatedWords: (baseInfo.synonyms && baseInfo.synonyms.length > 0) ? baseInfo.synonyms.slice(0, 4) : ['fluent', 'articulate', 'expressive'],
    aiPowered: false,
  };
}

// ─── AI Feature 2: Compare two confusing/similar words ────────────────────────
export async function compareWordsWithAi(word1, word2) {
  const w1 = (word1 || '').trim();
  const w2 = (word2 || '').trim();
  if (!w1 || !w2) {
    const err = new Error('Both word1 and word2 are required');
    err.status = 400;
    throw err;
  }

  const prompt = `You are an expert English-to-Hindi vocabulary teacher.
Compare the two words "${w1}" and "${w2}" and explain their difference clearly for an Indian English learner.
Return ONLY a valid JSON object with these exact keys:
{
  "word1": "${w1}",
  "word2": "${w2}",
  "keyDifferenceEnglish": "Clear explanation of the difference in simple English",
  "keyDifferenceHindi": "दोनों शब्दों के बीच का अंतर सरल हिंदी में समझाएं",
  "word1Example": "A clear sentence using ${w1}",
  "word2Example": "A clear sentence using ${w2}",
  "memoryTrick": "A short, memorable trick in English/Hinglish so the learner never confuses them again"
}`;

  try {
    const raw = await generateAiText(prompt);
    const parsed = extractJsonFromAi(raw);
    if (parsed && parsed.keyDifferenceEnglish && parsed.keyDifferenceHindi) {
      return { ...parsed, aiPowered: true };
    }
  } catch (err) {
    console.warn('[Vocabulary AI Compare] Fallback used:', err.message);
  }

  const [info1, info2] = await Promise.all([analyzeWord(w1), analyzeWord(w2)]);
  return {
    word1: info1.word || w1,
    word2: info2.word || w2,
    keyDifferenceEnglish: `"${w1}" (${info1.partOfSpeech || 'word'}) means: ${info1.meaning}. On the other hand, "${w2}" (${info2.partOfSpeech || 'word'}) means: ${info2.meaning}.`,
    keyDifferenceHindi: `"${w1}" का अर्थ है: ${info1.hindiTranslation}। जबकि "${w2}" का अर्थ है: ${info2.hindiTranslation}।`,
    word1Example: info1.exampleSentence,
    word2Example: info2.exampleSentence,
    memoryTrick: `Remember: "${w1}" = ${info1.hindiTranslation}, while "${w2}" = ${info2.hindiTranslation}.`,
    aiPowered: false,
  };
}

// ─── AI Feature 3: Generate Vocabulary Practice Quiz ──────────────────────────
export async function generateVocabQuiz({ category = 'All', difficulty = 'All', count = 5 } = {}) {
  const safeCount = Math.min(10, Math.max(3, parseInt(count, 10) || 5));

  // Filter candidate words from our rich library
  let pool = vocabLibraryCache;
  if (category && category !== 'All') {
    const c = category.toLowerCase();
    const catPool = pool.filter((item) => item.category && item.category.toLowerCase() === c);
    if (catPool.length >= 4) pool = catPool;
  }
  if (difficulty && difficulty !== 'All') {
    const d = difficulty.toLowerCase();
    const diffPool = pool.filter((item) => item.difficulty && item.difficulty.toLowerCase() === d);
    if (diffPool.length >= 4) pool = diffPool;
  }

  if (pool.length < 4) pool = vocabLibraryCache;

  // Shuffle and pick target words
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, safeCount);

  const questions = selected.map((target, idx) => {
    const distractors = vocabLibraryCache
      .filter((w) => w.word.toLowerCase() !== target.word.toLowerCase())
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);

    const askHindi = idx % 2 === 0;
    if (askHindi) {
      const options = [
        target.hindiMeaning,
        ...distractors.map((d) => d.hindiMeaning),
      ].sort(() => Math.random() - 0.5);

      return {
        id: `q_${idx + 1}`,
        word: target.word,
        question: `What is the Hindi meaning of "${target.word}" (${target.partOfSpeech || 'word'})?`,
        options,
        correctAnswer: target.hindiMeaning,
        explanation: `"${target.word}" means "${target.hindiMeaning}" (${target.englishDefinition}). Example: ${target.exampleSentence}`,
      };
    }

    const options = [
      target.englishDefinition,
      ...distractors.map((d) => d.englishDefinition),
    ].sort(() => Math.random() - 0.5);

    return {
      id: `q_${idx + 1}`,
      word: target.word,
      question: `Choose the correct definition for "${target.word}":`,
      options,
      correctAnswer: target.englishDefinition,
      explanation: `"${target.word}" (${target.hindiMeaning}) means: ${target.englishDefinition}`,
    };
  });

  return {
    category,
    difficulty,
    totalQuestions: questions.length,
    questions,
  };
}
