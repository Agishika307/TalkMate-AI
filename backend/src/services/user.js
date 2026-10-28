import { getDb } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';

export async function getOrCreateUser(userId) {
  const db = getDb();
  const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [userId]);
  if (rows.length > 0) return rows[0];

  const fallbackEmail = `${userId.replace(/[^a-zA-Z0-9_-]/g, '')}@talkmate.local`;
  const { rows: newRows } = await db.query(
    `INSERT INTO users (id, name, email, level, current_level, xp, coins, streak)
     VALUES ($1, $2, $3, 'intermediate', 1, 0, 0, 0) RETURNING *`,
    [userId, `User_${userId.slice(0, 6)}`, fallbackEmail]
  );
  return newRows[0];
}

export async function getUserById(userId) {
  const db = getDb();
  const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [userId]);
  return rows[0] ?? null;
}

export async function getUserByEmail(email) {
  if (!email) return null;
  const db = getDb();
  const { rows } = await db.query(
    'SELECT * FROM users WHERE LOWER(email) = LOWER($1)',
    [email.trim()]
  );
  return rows[0] ?? null;
}

export async function getUserByGoogleId(googleId) {
  if (!googleId) return null;
  const db = getDb();
  const { rows } = await db.query(
    'SELECT * FROM users WHERE google_id = $1',
    [googleId]
  );
  return rows[0] ?? null;
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { password_hash, ...safeUser } = user;
  return safeUser;
}

export async function createUser({ name, email, passwordHash = null, googleId = null, avatarUrl = null }) {
  const db = getDb();
  const id = uuidv4();
  const cleanEmail = email ? email.trim().toLowerCase() : null;
  const displayName = name ? name.trim() : (cleanEmail ? cleanEmail.split('@')[0] : 'Learner');

  const { rows } = await db.query(
    `INSERT INTO users (id, name, email, password_hash, level, current_level, xp, coins, streak, google_id, image, avatar_url, last_active)
     VALUES ($1, $2, $3, $4, 'intermediate', 1, 0, 0, 0, $5, $6, $6, NOW()) RETURNING *`,
    [id, displayName, cleanEmail, passwordHash || null, googleId || null, avatarUrl || null]
  );
  return rows[0];
}

export async function setUserPassword(userId, passwordHash) {
  const db = getDb();
  const { rows } = await db.query(
    `UPDATE users SET password_hash = $1, last_active = NOW() WHERE id = $2 RETURNING *`,
    [passwordHash, userId]
  );
  return rows[0] ?? null;
}

export async function linkGoogleAccount(userId, googleId, avatarUrl, name) {
  const db = getDb();
  const { rows } = await db.query(
    `UPDATE users
     SET google_id = $1,
         image = COALESCE(image, $2),
         avatar_url = COALESCE(avatar_url, $2),
         name = CASE WHEN name IS NULL OR name = '' THEN $3 ELSE name END,
         last_active = NOW()
     WHERE id = $4
     RETURNING *`,
    [googleId, avatarUrl || null, name || null, userId]
  );
  return rows[0] ?? null;
}

export async function addXp(userId, xp, coins = 0) {
  const db = getDb();
  await db.query(
    `UPDATE users SET xp = xp + $1, coins = coins + $2, last_active = NOW() WHERE id = $3`,
    [xp, coins, userId]
  );

  // Update daily progress
  await db.query(
    `INSERT INTO daily_progress (id, user_id, date, xp_earned)
     VALUES ($1, $2, CURRENT_DATE, $3)
     ON CONFLICT (user_id, date) DO UPDATE SET xp_earned = daily_progress.xp_earned + $3`,
    [uuidv4(), userId, xp]
  );
}
