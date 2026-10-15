-- Migration: Add password_hash column to users table
-- File: backend/src/db/migrations/002_add_password_hash.sql

ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;
