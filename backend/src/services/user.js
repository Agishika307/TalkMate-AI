import { getDb } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';

// In‑memory fallback store for when the PostgreSQL DB is unavailable (e.g., local dev without DATABASE_URL)
const inMemoryUsers = new Map(); // key: userId, value: user object

export async function getOrCreateUser(userId) {
  try {
    const db = getDb();
    const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [userId]);
    if (rows.length > 0) return rows[0];
  } catch (err) {
    // DB unavailable – fall back to in‑memory store
    console.warn('[User Service] DB unavailable in getOrCreateUser, using in‑memory store:', err.message);
  }

  const fallbackEmail = `${userId.replace(/[^a-zA-Z0-9_-]/g, '')}@talkmate.local`;
  const newUser = {
    id: userId,
    name: `User_${userId.slice(0, 6)}`,
    email: fallbackEmail,
    level: 'intermediate',
    current_level: 1,
    xp: 0,
    coins: 0,
    streak: 0,
    password_hash: null,
    google_id: null,
    avatar_url: null,
    image: null,
    last_active: new Date().toISOString(),
  };
  inMemoryUsers.set(userId, newUser);
  return newUser;
}

export async function getUserById(userId) {
  try {
    const db = getDb();
    const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [userId]);
    return rows[0] ?? null;
  } catch (err) {
    console.warn('[User Service] DB unavailable in getUserById, using in‑memory store:', err.message);
    return inMemoryUsers.get(userId) ?? null;
  }
}

export async function getUserByEmail(email) {
  if (!email) return null;
  try {
    const db = getDb();
    const { rows } = await db.query('SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [email.trim()]);
    return rows[0] ?? null;
  } catch (err) {
    console.warn('[User Service] DB unavailable in getUserByEmail, using in‑memory store:', err.message);
    const lower = email.trim().toLowerCase();
    for (const user of inMemoryUsers.values()) {
      if (user.email && user.email.toLowerCase() === lower) return user;
    }
    return null;
  }
}

export async function getUserByGoogleId(googleId) {
  if (!googleId) return null;
  try {
    const db = getDb();
    const { rows } = await db.query('SELECT * FROM users WHERE google_id = $1', [googleId]);
    return rows[0] ?? null;
  } catch (err) {
    console.warn('[User Service] DB unavailable in getUserByGoogleId, using in‑memory store:', err.message);
    for (const user of inMemoryUsers.values()) {
      if (user.google_id === googleId) return user;
    }
    return null;
  }
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { password_hash, ...safeUser } = user;
  return safeUser;
}

export async function createUser({ name, email, passwordHash = null, googleId = null, avatarUrl = null }) {
  const cleanEmail = email ? email.trim().toLowerCase() : null;
  const displayName = name ? name.trim() : (cleanEmail ? cleanEmail.split('@')[0] : 'Learner');

  const id = uuidv4();
  const newUser = {
    id,
    name: displayName,
    email: cleanEmail,
    password_hash: passwordHash || null,
    google_id: googleId || null,
    avatar_url: avatarUrl || null,
    image: avatarUrl || null,
    level: 'intermediate',
    current_level: 1,
    xp: 0,
    coins: 0,
    streak: 0,
    last_active: new Date().toISOString(),
  };

  try {
    const db = getDb();
    const { rows } = await db.query(
      `INSERT INTO users (id, name, email, password_hash, level, current_level, xp, coins, streak, google_id, image, avatar_url, last_active)
       VALUES ($1, $2, $3, $4, 'intermediate', 1, 0, 0, 0, $5, $6, $6, NOW()) RETURNING *`,
      [id, displayName, cleanEmail, passwordHash || null, googleId || null, avatarUrl || null]
    );
    return rows[0];
  } catch (err) {
    console.warn('[User Service] DB unavailable in createUser, using in‑memory store:', err.message);
    inMemoryUsers.set(id, newUser);
    return newUser;
  }
}

export async function setUserPassword(userId, passwordHash) {
  try {
    const db = getDb();
    const { rows } = await db.query(
      `UPDATE users SET password_hash = $1, last_active = NOW() WHERE id = $2 RETURNING *`,
      [passwordHash, userId]
    );
    return rows[0] ?? null;
  } catch (err) {
    console.warn('[User Service] DB unavailable in setUserPassword, using in‑memory store:', err.message);
    const user = inMemoryUsers.get(userId);
    if (user) {
      user.password_hash = passwordHash;
      user.last_active = new Date().toISOString();
      inMemoryUsers.set(userId, user);
    }
    return user ?? null;
  }
}

export async function linkGoogleAccount(userId, googleId, avatarUrl, name) {
  try {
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
  } catch (err) {
    console.warn('[User Service] DB unavailable in linkGoogleAccount, using in‑memory store:', err.message);
    const user = inMemoryUsers.get(userId);
    if (user) {
      user.google_id = googleId;
      if (!user.image) user.image = avatarUrl;
      if (!user.avatar_url) user.avatar_url = avatarUrl;
      if (!user.name || user.name === '') user.name = name;
      user.last_active = new Date().toISOString();
      inMemoryUsers.set(userId, user);
    }
    return user ?? null;
  }
}

export async function addXp(userId, xp, coins = 0) {
  try {
    const db = getDb();
    await db.query(
      `UPDATE users SET xp = xp + $1, coins = coins + $2, last_active = NOW() WHERE id = $3`,
      [xp, coins, userId]
    );
    await db.query(
      `INSERT INTO daily_progress (id, user_id, date, xp_earned)
       VALUES ($1, $2, CURRENT_DATE, $3)
       ON CONFLICT (user_id, date) DO UPDATE SET xp_earned = daily_progress.xp_earned + $3`,
      [uuidv4(), userId, xp]
    );
  } catch (err) {
    console.warn('[User Service] DB unavailable in addXp, using in‑memory store:', err.message);
    const user = inMemoryUsers.get(userId);
    if (user) {
      user.xp = (user.xp || 0) + xp;
      user.coins = (user.coins || 0) + coins;
      user.last_active = new Date().toISOString();
      inMemoryUsers.set(userId, user);
    }
  }
}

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
