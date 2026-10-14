import { getDb } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';
import { getOrCreateUser, addXp } from './user.js';
import { chat } from './aiCoach.js';

// ─── Start session ────────────────────────────────────────────────────────────
export async function startSession({ userId, mode = 'general', role = null }) {
  const db = getDb();
  const uid = userId || 'guest_user';
  await getOrCreateUser(uid);

  const sessionId = uuidv4();
  await db.query(
    `INSERT INTO sessions (id, user_id, mode, role, status, duration, started_at)
     VALUES ($1, $2, $3, $4, 'active', 0, NOW())`,
    [sessionId, uid, mode, role]
  );

  // AI greeting message
  let greeting = "Hello! I'm your TalkMate AI coach. Let's practice your English today! What's on your mind?";
  if (mode === 'interview') {
    greeting = `Welcome to your mock interview for ${role || 'the role'}. Whenever you're ready, please introduce yourself and your background.`;
  } else if (mode === 'grammar') {
    greeting = "Welcome to the Grammar Coach! Speak or write any sentence and I'll give you instant corrections and style tips.";
  } else if (mode === 'roleplay') {
    greeting = `Great! Let's begin the roleplay scenario: ${role || 'a real-world conversation'}. I'll start — you respond naturally!`;
  }

  const msgId = uuidv4();
  await db.query(
    `INSERT INTO conversation_messages (id, session_id, role, content, created_at)
     VALUES ($1, $2, 'ai', $3, NOW())`,
    [msgId, sessionId, greeting]
  );

  const { rows } = await db.query('SELECT * FROM sessions WHERE id = $1', [sessionId]);
  return { session: rows[0], greeting };
}

// ─── Send message ─────────────────────────────────────────────────────────────
export async function sendMessage(sessionId, { content, audioUrl = null }) {
  const db = getDb();
  const { rows: sessionRows } = await db.query('SELECT * FROM sessions WHERE id = $1', [sessionId]);
  if (!sessionRows.length) throw Object.assign(new Error('Session not found'), { status: 404 });
  const session = sessionRows[0];

  // Save user message
  await db.query(
    `INSERT INTO conversation_messages (id, session_id, role, content, audio_url, created_at)
     VALUES ($1, $2, 'user', $3, $4, NOW())`,
    [uuidv4(), sessionId, content, audioUrl]
  );

  // Build history
  const { rows: msgRows } = await db.query(
    'SELECT role, content FROM conversation_messages WHERE session_id = $1 ORDER BY created_at ASC',
    [sessionId]
  );
  const history = msgRows.map((m) => ({ role: m.role, content: m.content }));

  // Call AI
  const result = await chat(content, history, session.mode, session.role);

  // Save AI message
  const aiMsgId = uuidv4();
  await db.query(
    `INSERT INTO conversation_messages (id, session_id, role, content, feedback_json, scores_json, created_at)
     VALUES ($1, $2, 'ai', $3, $4, $5, NOW())`,
    [
      aiMsgId,
      sessionId,
      result.conversational,
      result.feedback ? JSON.stringify(result.feedback) : null,
      result.scores ? JSON.stringify(result.scores) : null,
    ]
  );

  // Update session scores
  if (result.scores) {
    await db.query(
      `UPDATE sessions SET grammar_score=$1, fluency_score=$2, vocabulary_score=$3, overall_score=$4 WHERE id=$5`,
      [result.scores.grammar, result.scores.fluency, result.scores.vocabulary, result.scores.overall, sessionId]
    );
  }

  // Update daily message count
  await db.query(
    `INSERT INTO daily_progress (id, user_id, date, messages_sent)
     VALUES ($1, $2, CURRENT_DATE, 1)
     ON CONFLICT (user_id, date) DO UPDATE SET messages_sent = daily_progress.messages_sent + 1`,
    [uuidv4(), session.user_id]
  );

  return {
    id: aiMsgId,
    sessionId,
    role: 'ai',
    content: result.conversational,
    feedback: result.feedback,
    scores: result.scores,
  };
}

// ─── End session ──────────────────────────────────────────────────────────────
export async function endSession(sessionId, { duration = 0 } = {}) {
  const db = getDb();
  const { rows } = await db.query('SELECT * FROM sessions WHERE id = $1', [sessionId]);
  if (!rows.length) throw Object.assign(new Error('Session not found'), { status: 404 });
  const session = rows[0];

  await db.query(
    `UPDATE sessions SET status='completed', ended_at=NOW(), duration=$1 WHERE id=$2`,
    [duration, sessionId]
  );

  const xpEarned = Math.max(20, Math.floor(duration / 60) * 15);
  await addXp(session.user_id, xpEarned, 10);

  // Update daily minutes
  await db.query(
    `INSERT INTO daily_progress (id, user_id, date, minutes_practiced)
     VALUES ($1, $2, CURRENT_DATE, $3)
     ON CONFLICT (user_id, date) DO UPDATE SET minutes_practiced = daily_progress.minutes_practiced + $3`,
    [uuidv4(), session.user_id, Math.floor(duration / 60)]
  );

  const { rows: updated } = await db.query('SELECT * FROM sessions WHERE id = $1', [sessionId]);
  return { session: updated[0], xpEarned };
}

// ─── Get session details ──────────────────────────────────────────────────────
export async function getSessionDetails(sessionId) {
  const db = getDb();
  const { rows: sessionRows } = await db.query('SELECT * FROM sessions WHERE id = $1', [sessionId]);
  if (!sessionRows.length) throw Object.assign(new Error('Session not found'), { status: 404 });

  const { rows: messages } = await db.query(
    'SELECT * FROM conversation_messages WHERE session_id = $1 ORDER BY created_at ASC',
    [sessionId]
  );

  return { session: sessionRows[0], messages };
}

// ─── Get user history ─────────────────────────────────────────────────────────
export async function getUserHistory(userId) {
  const db = getDb();
  const { rows } = await db.query(
    'SELECT * FROM sessions WHERE user_id = $1 ORDER BY started_at DESC LIMIT 20',
    [userId]
  );
  return rows;
}
