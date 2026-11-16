import 'dotenv/config';
import pg from 'pg';
const { Pool } = pg;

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
  `);
  console.log('Tables ready');
}
