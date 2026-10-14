-- Migration: Add Google Auth and Profile support to users table
-- File: backend/src/db/migrations/001_add_google_auth.sql

ALTER TABLE users ADD COLUMN IF NOT EXISTS google_id TEXT UNIQUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS image TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS current_level INTEGER DEFAULT 1;

CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);
