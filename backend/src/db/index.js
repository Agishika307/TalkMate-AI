import 'dotenv/config';
import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let pool = null;
let initPromise = null;
let tablesCreated = false;

export function getDb() {
  if (!pool) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL environment variable is not configured');
    }
    const isLocalDb =
      process.env.DATABASE_URL.includes('localhost') ||
      process.env.DATABASE_URL.includes('127.0.0.1');

    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: isLocalDb ? false : { rejectUnauthorized: false },
      max: process.env.NODE_ENV === 'production' ? 5 : 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 8000,
    });

    pool.on('error', (err) => {
      console.error('[PostgreSQL] Unexpected client error:', err.message);
    });
  }
  return pool;
}

export async function initDb() {
  if (!process.env.DATABASE_URL) {
    console.warn('[DB] Warning: DATABASE_URL is not set.');
    return;
  }

  if (tablesCreated) {
    return;
  }

  if (!initPromise) {
    initPromise = (async () => {
      const activePool = getDb();
      const client = await activePool.connect();
      try {
        await client.query('SELECT 1');
        console.log('PostgreSQL connected');
        await createTables(client);
        tablesCreated = true;
      } finally {
        client.release();
      }
    })().catch((err) => {
      initPromise = null; // Reset so retry is possible
      throw err;
    });
  }

  return initPromise;
}

async function createTables(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS users (
      id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
      name          TEXT,
      email         TEXT UNIQUE,
      google_id     TEXT UNIQUE,
      image         TEXT,
      avatar_url    TEXT,
      password_hash TEXT,
      level         TEXT DEFAULT 'intermediate',
      current_level INTEGER DEFAULT 1,
      xp            INTEGER DEFAULT 0,
      coins         INTEGER DEFAULT 0,
      streak        INTEGER DEFAULT 0,
      last_active   TIMESTAMPTZ DEFAULT NOW(),
      created_at    TIMESTAMPTZ DEFAULT NOW()
    );

    -- Apply migrations to existing tables if needed
    ALTER TABLE users ADD COLUMN IF NOT EXISTS google_id TEXT UNIQUE;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS image TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS current_level INTEGER DEFAULT 1;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;
    CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);

    CREATE TABLE IF NOT EXISTS sessions (
      id              TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
      user_id         TEXT NOT NULL,
      mode            TEXT DEFAULT 'general',
      role            TEXT,
      status          TEXT DEFAULT 'active',
      duration        INTEGER DEFAULT 0,
      grammar_score   DOUBLE PRECISION,
      fluency_score   DOUBLE PRECISION,
      vocabulary_score DOUBLE PRECISION,
      overall_score   DOUBLE PRECISION,
      started_at      TIMESTAMPTZ DEFAULT NOW(),
      ended_at        TIMESTAMPTZ
    );

    CREATE TABLE IF NOT EXISTS conversation_messages (
      id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
      session_id    TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      role          TEXT NOT NULL,
      content       TEXT NOT NULL,
      audio_url     TEXT,
      feedback_json JSONB,
      scores_json   JSONB,
      created_at    TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS vocabulary_words (
      id               TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
      user_id          TEXT NOT NULL,
      word             TEXT NOT NULL,
      meaning          TEXT,
      hindi_translation TEXT,
      example_sentence TEXT,
      synonyms         TEXT[],
      antonyms         TEXT[],
      mastered         BOOLEAN DEFAULT false,
      created_at       TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_vocabulary_user_lower_word ON vocabulary_words (user_id, LOWER(TRIM(word)));

    CREATE TABLE IF NOT EXISTS interview_reports (
      id              TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
      user_id         TEXT NOT NULL,
      session_id      TEXT REFERENCES sessions(id),
      role            TEXT,
      overall_score   DOUBLE PRECISION,
      grammar_score   DOUBLE PRECISION,
      fluency_score   DOUBLE PRECISION,
      confidence_score DOUBLE PRECISION,
      strengths       TEXT[],
      improvements    TEXT[],
      created_at      TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS daily_progress (
      id              TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
      user_id         TEXT NOT NULL,
      date            DATE DEFAULT CURRENT_DATE,
      minutes_practiced INTEGER DEFAULT 0,
      messages_sent   INTEGER DEFAULT 0,
      xp_earned       INTEGER DEFAULT 0,
      UNIQUE(user_id, date)
    );

    ALTER TABLE daily_progress ADD COLUMN IF NOT EXISTS minutes_practiced INTEGER DEFAULT 0;
    ALTER TABLE daily_progress ADD COLUMN IF NOT EXISTS messages_sent INTEGER DEFAULT 0;
    ALTER TABLE daily_progress ADD COLUMN IF NOT EXISTS xp_earned INTEGER DEFAULT 0;

    CREATE TABLE IF NOT EXISTS vocabulary_library (
      id                 TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
      word               TEXT NOT NULL,
      hindi_meaning      TEXT NOT NULL,
      roman_meaning      TEXT,
      english_definition TEXT NOT NULL,
      part_of_speech     TEXT DEFAULT 'noun',
      synonyms           TEXT[] DEFAULT '{}',
      antonyms           TEXT[] DEFAULT '{}',
      example_sentence   TEXT,
      example_hindi      TEXT,
      difficulty         TEXT DEFAULT 'Intermediate',
      category           TEXT DEFAULT 'Daily Use',
      pronunciation      TEXT,
      created_at         TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_vocab_lib_lower_word ON vocabulary_library (LOWER(TRIM(word)));
    CREATE INDEX IF NOT EXISTS idx_vocab_lib_category ON vocabulary_library (category);
    CREATE INDEX IF NOT EXISTS idx_vocab_lib_difficulty ON vocabulary_library (difficulty);
  `);
  console.log('Tables ready');

  // Seed vocabulary library in batches asynchronously so startup stays fast
  seedVocabularyLibrary(client).catch((err) => {
    console.warn('[DB] Vocabulary library batch seed warning:', err.message);
  });
}

async function seedVocabularyLibrary(client) {
  const datasetPath = path.join(__dirname, '..', 'data', 'vocabularyDataset.json');
  if (!fs.existsSync(datasetPath)) {
    return;
  }

  let dataset = [];
  try {
    const raw = fs.readFileSync(datasetPath, 'utf-8');
    dataset = JSON.parse(raw);
  } catch (err) {
    console.warn('[DB] Failed to parse vocabularyDataset.json:', err.message);
    return;
  }

  if (!Array.isArray(dataset) || dataset.length === 0) return;

  const { rows } = await client.query('SELECT COUNT(*)::int AS count FROM vocabulary_library');
  const existingCount = rows[0]?.count || 0;
  if (existingCount >= dataset.length) {
    return;
  }

  const BATCH_SIZE = 150;
  const activePool = getDb();
  const seedClient = await activePool.connect();
  try {
    for (let i = 0; i < dataset.length; i += BATCH_SIZE) {
      const batch = dataset.slice(i, i + BATCH_SIZE);
      const values = [];
      const placeholders = [];

      batch.forEach((item, idx) => {
        const offset = idx * 12;
        placeholders.push(
          `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5}, $${offset + 6}, $${offset + 7}, $${offset + 8}, $${offset + 9}, $${offset + 10}, $${offset + 11}, $${offset + 12})`
        );
        values.push(
          (item.word || '').trim(),
          (item.hindiMeaning || '').trim(),
          (item.romanMeaning || '').trim(),
          (item.englishDefinition || '').trim(),
          (item.partOfSpeech || 'noun').trim(),
          Array.isArray(item.synonyms) ? item.synonyms : [],
          Array.isArray(item.antonyms) ? item.antonyms : [],
          (item.exampleSentence || '').trim(),
          (item.exampleHindi || '').trim(),
          (item.difficulty || 'Intermediate').trim(),
          (item.category || 'Daily Use').trim(),
          (item.pronunciation || '').trim()
        );
      });

      const queryText = `
        INSERT INTO vocabulary_library (
          word, hindi_meaning, roman_meaning, english_definition,
          part_of_speech, synonyms, antonyms, example_sentence,
          example_hindi, difficulty, category, pronunciation
        )
        VALUES ${placeholders.join(', ')}
        ON CONFLICT (LOWER(TRIM(word))) DO NOTHING
      `;
      await seedClient.query(queryText, values);
    }
    console.log(`[DB] Seeded vocabulary_library with up to ${dataset.length} words.`);
  } finally {
    seedClient.release();
  }
}
