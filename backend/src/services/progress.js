import { getDb } from '../db/index.js';

export async function getUserProgress(userId) {
  const db = getDb();

  // User profile + stats
  const { rows: users } = await db.query('SELECT * FROM users WHERE id = $1', [userId]);
  const user = users[0];
  if (!user) return null;

  // Session stats
  const { rows: sessionStats } = await db.query(
    `SELECT
       COUNT(*)::int                       AS total_sessions,
       COALESCE(SUM(duration), 0)::int     AS total_seconds,
       COALESCE(AVG(overall_score), 0)     AS avg_score,
       COALESCE(AVG(grammar_score), 0)     AS avg_grammar,
       COALESCE(AVG(fluency_score), 0)     AS avg_fluency,
       COALESCE(AVG(vocabulary_score), 0)  AS avg_vocabulary
     FROM sessions WHERE user_id = $1 AND status = 'completed'`,
    [userId]
  );

  // Last 7 days daily progress
  const { rows: daily } = await db.query(
    `SELECT date, minutes_practiced, messages_sent, xp_earned
     FROM daily_progress
     WHERE user_id = $1 AND date >= CURRENT_DATE - INTERVAL '7 days'
     ORDER BY date ASC`,
    [userId]
  );

  // Vocabulary count
  const { rows: vocabCount } = await db.query(
    'SELECT COUNT(*)::int AS total, SUM(mastered::int)::int AS mastered FROM vocabulary_words WHERE user_id = $1',
    [userId]
  );

  // Leaderboard rank (by XP)
  const { rows: rankRows } = await db.query(
    `SELECT COUNT(*)::int + 1 AS rank FROM users WHERE xp > $1`,
    [user.xp]
  );

  return {
    user,
    sessions: sessionStats[0],
    daily,
    vocabulary: vocabCount[0],
    leaderboardRank: rankRows[0]?.rank ?? 1,
  };
}

export async function getLeaderboard() {
  const db = getDb();
  const { rows } = await db.query(
    `SELECT id, name, xp, coins, streak, level
     FROM users ORDER BY xp DESC LIMIT 20`
  );
  return rows;
}
