import { getDb } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';
import { getOrCreateUser, addXp } from './user.js';
import { chat } from './aiCoach.js';

// In-memory fallback stores for serverless resilience when DB is not configured or offline
const inMemorySessions = new Map();
const inMemoryMessages = new Map();

// ─── Start session ────────────────────────────────────────────────────────────
export async function startSession({ userId, mode = 'general', role = null }) {
  const uid = userId || 'guest_user';
  const sessionId = uuidv4();

  // AI greeting message
  let greeting = "Hello! I'm your TalkMate AI coach. Let's practice your English today! What's on your mind?";
  if (mode === 'interview') {
    greeting = `Welcome to your mock interview for ${role || 'the role'}. Whenever you're ready, please introduce yourself and your background.`;
  } else if (mode === 'grammar') {
    greeting = "Welcome to the Grammar Coach! Speak or write any sentence and I'll give you instant corrections and style tips.";
  } else if (mode === 'roleplay') {
    greeting = `Great! Let's begin the roleplay scenario: ${role || 'a real-world conversation'}. I'll start — you respond naturally!`;
  }

  try {
    const db = getDb();
    try {
      await getOrCreateUser(uid);
    } catch (uErr) {
      console.warn('[Conversation] User fetch/creation skipped:', uErr.message);
    }

    await db.query(
      `INSERT INTO sessions (id, user_id, mode, role, status, duration, started_at)
       VALUES ($1, $2, $3, $4, 'active', 0, NOW())`,
      [sessionId, uid, mode, role]
    );

    const msgId = uuidv4();
    await db.query(
      `INSERT INTO conversation_messages (id, session_id, role, content, created_at)
       VALUES ($1, $2, 'ai', $3, NOW())`,
      [msgId, sessionId, greeting]
    );

    const { rows } = await db.query('SELECT * FROM sessions WHERE id = $1', [sessionId]);
    return { session: rows[0], greeting };
  } catch (err) {
    console.warn(`[Conversation] Database unavailable (${err.message}). Using resilient in-memory session.`);
    const fallbackSession = {
      id: sessionId,
      user_id: uid,
      mode,
      role,
      status: 'active',
      duration: 0,
      started_at: new Date().toISOString(),
    };
    inMemorySessions.set(sessionId, fallbackSession);
    inMemoryMessages.set(sessionId, [{ id: uuidv4(), role: 'ai', content: greeting, created_at: new Date().toISOString() }]);
    return { session: fallbackSession, greeting };
  }
}

// ─── Send message ─────────────────────────────────────────────────────────────
export async function sendMessage(sessionId, { content, audioUrl = null, mode = null, history: clientHistory = null }) {
  let session = null;
  let history = [];

  // 1. Try DB first
  try {
    const db = getDb();
    const { rows: sessionRows } = await db.query('SELECT * FROM sessions WHERE id = $1', [sessionId]);
    if (sessionRows.length) {
      session = sessionRows[0];
      if (mode && session.mode !== mode) {
        session.mode = mode;
        await db.query('UPDATE sessions SET mode = $1 WHERE id = $2', [mode, sessionId]).catch(() => {});
      }

      await db.query(
        `INSERT INTO conversation_messages (id, session_id, role, content, audio_url, created_at)
         VALUES ($1, $2, 'user', $3, $4, NOW())`,
        [uuidv4(), sessionId, content, audioUrl]
      );

      const { rows: msgRows } = await db.query(
        'SELECT role, content FROM conversation_messages WHERE session_id = $1 ORDER BY created_at ASC',
        [sessionId]
      );
      history = msgRows.map((m) => ({ role: m.role, content: m.content }));
    }
  } catch (err) {
    console.warn(`[Conversation] DB query failed (${err.message}). Using in-memory store.`);
  }

  // 2. Fall back to in-memory store if DB was unreachable or session not found in DB
  if (!session) {
    session = inMemorySessions.get(sessionId) || {
      id: sessionId,
      user_id: 'guest_user',
      mode: mode || 'general',
      role: null,
      status: 'active',
    };
    if (mode) session.mode = mode;
    inMemorySessions.set(sessionId, session);

    const memMsgs = inMemoryMessages.get(sessionId) || [];
    memMsgs.push({ id: uuidv4(), role: 'user', content, created_at: new Date().toISOString() });
    inMemoryMessages.set(sessionId, memMsgs);
    history = memMsgs.map((m) => ({ role: m.role, content: m.content }));
  }

  // If client provided a richer history, use it to ensure multi-turn context
  if (Array.isArray(clientHistory) && clientHistory.length > 0 && history.length <= 1) {
    history = clientHistory;
  }

  // 3. Call AI Coach
  const result = await chat(content, history, session.mode || mode || 'general', session.role);
  const aiMsgId = uuidv4();

  // 4. Try updating DB
  try {
    const db = getDb();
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

    if (result.scores) {
      await db.query(
        `UPDATE sessions SET grammar_score=$1, fluency_score=$2, vocabulary_score=$3, overall_score=$4 WHERE id=$5`,
        [result.scores.grammar, result.scores.fluency, result.scores.vocabulary, result.scores.overall, sessionId]
      );
    }

    await db.query(
      `INSERT INTO daily_progress (id, user_id, date, messages_sent)
       VALUES ($1, $2, CURRENT_DATE, 1)
       ON CONFLICT (user_id, date) DO UPDATE SET messages_sent = daily_progress.messages_sent + 1`,
      [uuidv4(), session.user_id]
    );
  } catch {
    // Save to in-memory store
    const memMsgs = inMemoryMessages.get(sessionId) || [];
    memMsgs.push({
      id: aiMsgId,
      role: 'ai',
      content: result.conversational,
      feedback: result.feedback,
      scores: result.scores,
      created_at: new Date().toISOString(),
    });
    inMemoryMessages.set(sessionId, memMsgs);
  }

  return {
    id: aiMsgId,
    sessionId,
    role: 'ai',
    content: result.conversational,
    conversational: result.conversational,
    feedback: result.feedback,
    scores: result.scores,
  };
}

// ─── End session ──────────────────────────────────────────────────────────────
export async function endSession(sessionId, { duration = 0 } = {}) {
  const xpEarned = Math.max(20, Math.floor(duration / 60) * 15);
  try {
    const db = getDb();
    const { rows } = await db.query('SELECT * FROM sessions WHERE id = $1', [sessionId]);
    if (!rows.length) throw Object.assign(new Error('Session not found'), { status: 404 });
    const session = rows[0];

    await db.query(
      `UPDATE sessions SET status='completed', ended_at=NOW(), duration=$1 WHERE id=$2`,
      [duration, sessionId]
    );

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
  } catch (err) {
    console.warn('[Conversation] End session using in-memory state:', err.message);
    const session = inMemorySessions.get(sessionId) || { id: sessionId, status: 'completed', duration };
    session.status = 'completed';
    session.duration = duration;
    return { session, xpEarned };
  }
}

// ─── Get session details ──────────────────────────────────────────────────────
export async function getSessionDetails(sessionId) {
  try {
    const db = getDb();
    const { rows: sessionRows } = await db.query('SELECT * FROM sessions WHERE id = $1', [sessionId]);
    if (!sessionRows.length) throw Object.assign(new Error('Session not found'), { status: 404 });

    const { rows: messages } = await db.query(
      'SELECT * FROM conversation_messages WHERE session_id = $1 ORDER BY created_at ASC',
      [sessionId]
    );

    return { session: sessionRows[0], messages };
  } catch (err) {
    console.warn('[Conversation] Get details using in-memory state:', err.message);
    const session = inMemorySessions.get(sessionId) || { id: sessionId, status: 'active' };
    const messages = inMemoryMessages.get(sessionId) || [];
    return { session, messages };
  }
}

// ─── Get user history ─────────────────────────────────────────────────────────
export async function getUserHistory(userId) {
  try {
    const db = getDb();
    const { rows } = await db.query(
      'SELECT * FROM sessions WHERE user_id = $1 ORDER BY started_at DESC LIMIT 20',
      [userId]
    );
    return rows;
  } catch (err) {
    console.warn('[Conversation] Get user history using in-memory state:', err.message);
    return Array.from(inMemorySessions.values()).filter((s) => s.user_id === userId);
  }
}
