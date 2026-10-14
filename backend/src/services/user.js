import { getDb } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';

export async function getOrCreateUser(userId) {
  const db = getDb();
  const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [userId]);
  if (rows.length > 0) return rows[0];

  const { rows: newRows } = await db.query(
    `INSERT INTO users (id, name, level, current_level, xp, coins, streak)
     VALUES ($1, $2, 'intermediate', 1, 0, 0, 0) RETURNING *`,
    [userId, `User_${userId.slice(0, 6)}`]
  );
  return newRows[0];
}

export async function getUserById(userId) {
  const db = getDb();
  const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [userId]);
  return rows[0] ?? null;
}

export async function getUserByEmail(email) {
  const db = getDb();
  const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [email]);
  return rows[0] ?? null;
}

export async function createUser({ name, email, googleId, avatarUrl }) {
  const db = getDb();
  const id = uuidv4();
  const { rows } = await db.query(
    `INSERT INTO users (id, name, email, level, current_level, xp, coins, streak, google_id, image)
     VALUES ($1, $2, $3, 'intermediate', 1, 0, 0, 0, $4, $5) RETURNING *`,
    [id, name, email, googleId || null, avatarUrl || null]
  );
  return rows[0];
}

export async function addXp(userId, xp, coins = 0) {
  const db = getDb();
  await db.query(
    `UPDATE users SET xp = xp + $1, coins = coins + $2 WHERE id = $3`,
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
