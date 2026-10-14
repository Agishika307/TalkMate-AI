// TalkMate AI — Unified API Client (Node.js + Express backend)

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
export const WS_BASE_URL = API_BASE_URL.replace(/^http/, 'ws');

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  try {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });

    if (!response.ok) {
      const errorJson = await response.json().catch(() => null);
      const message = errorJson?.error || errorJson?.message || `HTTP ${response.status}: ${response.statusText}`;
      const err = new Error(message);
      err.status = response.status;
      err.data = errorJson;
      throw err;
    }

    return await response.json();
  } catch (error) {
    if (error.status) throw error;
    console.warn(`API unreachable on ${endpoint}:`, error.message);
    throw error;
  }
}

// ─── Health ───────────────────────────────────────────────────────────────────
export async function checkBackendHealth() {
  try {
    const res = await fetch(`${API_BASE_URL}/api/health`);
    return res.ok;
  } catch {
    return false;
  }
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export async function signupUser(name, email, _password) {
  try {
    return await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email }),
    });
  } catch (err) {
    if (err.status) throw err;
    // Offline fallback
    return {
      user: { id: `u_${Date.now()}`, name, email, level: 'beginner', xp: 0, streak: 0, coins: 0 },
    };
  }
}

export async function loginUser(email, _password) {
  try {
    return await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  } catch (err) {
    if (err.status) throw err;
    return {
      user: { id: `u_${Date.now()}`, name: email.split('@')[0], email, level: 'beginner', xp: 0, streak: 0, coins: 0 },
    };
  }
}

export async function loginWithGoogle(googleProfile = {}) {
  try {
    return await request('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({
        email: googleProfile.email,
        name: googleProfile.name,
        avatarUrl: googleProfile.avatarUrl || googleProfile.picture || null,
        googleId: googleProfile.googleId || googleProfile.sub || null,
      }),
    });
  } catch (err) {
    if (err.status) throw err;
    const email = googleProfile.email || 'user@gmail.com';
    return {
      user: {
        id: `u_${Date.now()}`,
        name: googleProfile.name || email.split('@')[0],
        email,
        level: 'intermediate',
        xp: 50,
        streak: 1,
        coins: 10,
        avatarUrl: googleProfile.avatarUrl || googleProfile.picture || null,
      },
    };
  }
}

// ─── Conversation ─────────────────────────────────────────────────────────────
let _activeSessionId = null;

export async function startConversationSession(userId, mode = 'general', role = null) {
  try {
    const data = await request('/api/conversation/start', {
      method: 'POST',
      body: JSON.stringify({ userId, mode, role }),
    });
    _activeSessionId = data.session?.id;
    return data;
  } catch {
    _activeSessionId = `offline_${Date.now()}`;
    return { session: { id: _activeSessionId, mode, role }, greeting: "Hello! I'm your TalkMate AI coach. Let's practice!" };
  }
}

export async function sendChatMessage(message, history = [], mode = 'general', role = null, _level = 'intermediate') {
  // Use active session if available
  if (_activeSessionId && !_activeSessionId.startsWith('offline_')) {
    try {
      return await request(`/api/conversation/${_activeSessionId}/message`, {
        method: 'POST',
        body: JSON.stringify({ content: message }),
      });
    } catch { /* fall through to fallback */ }
  }

  // Offline fallback
  return {
    content: `Great attempt! "${message}" — very well expressed. Keep going! What else would you like to talk about?`,
    conversational: `Great attempt! Keep practicing — you're improving every session!`,
    feedback: {
      original: message,
      corrected: message,
      explanation: 'Your sentence structure is solid. Try adding more descriptive adjectives.',
    },
    scores: { grammar: 8.5, fluency: 8.2, vocabulary: 8.0, confidence: 8.5, overall: 8.3 },
  };
}

export async function endConversationSession(sessionId, duration = 0) {
  const sid = sessionId || _activeSessionId;
  if (!sid || sid.startsWith('offline_')) return { xpEarned: 20 };
  try {
    return await request(`/api/conversation/${sid}/end`, {
      method: 'POST',
      body: JSON.stringify({ duration }),
    });
  } catch {
    return { xpEarned: 20 };
  }
}

// ─── Interview ────────────────────────────────────────────────────────────────
export async function getInterviewRoles() {
  return [
    'Software Engineer', 'Data Analyst', 'Data Scientist',
    'Product Manager', 'Frontend Developer', 'Backend Developer', 'HR Manager',
  ];
}

export async function startInterviewSession(role, _level = 'intermediate') {
  try {
    const questions = await request(`/api/interview/questions?role=${encodeURIComponent(role)}`);
    return { session_id: `interview_${Date.now()}`, role, questions: questions.questions || [] };
  } catch {
    return { session_id: `interview_${Date.now()}`, role, questions: [] };
  }
}

export async function evaluateInterviewAnswer(role, question, answer, userId) {
  try {
    return await request('/api/interview/evaluate', {
      method: 'POST',
      body: JSON.stringify({ role, question, answer, userId }),
    });
  } catch {
    return {
      overallScore: 7.5, grammarScore: 8.0, fluencyScore: 7.5, confidenceScore: 7.0,
      strengths: ['Clear communication', 'Good structure'],
      improvements: ['Add specific examples', 'Use the STAR method'],
      feedback: 'Good effort! Practice with more concrete examples for stronger impact.',
    };
  }
}

export async function getInterviewReport(userId) {
  try {
    return await request(`/api/interview/reports/${userId}`);
  } catch {
    return { reports: [] };
  }
}

// ─── Vocabulary ───────────────────────────────────────────────────────────────
export async function analyzeVocabularyWord(word) {
  try {
    return await request(`/api/vocabulary/analyze/${encodeURIComponent(word)}`);
  } catch {
    return {
      word,
      meaning: 'To communicate or express an idea clearly in conversation.',
      pronunciation: `/${word.toLowerCase()}/`,
      hindiTranslation: 'स्पष्ट रूप से व्यक्त करना',
      synonyms: ['articulate', 'convey', 'express'],
      antonyms: ['withhold', 'suppress'],
      exampleSentence: `She used "${word}" confidently in her presentation.`,
    };
  }
}

export async function getVocabularyNotebook(userId) {
  try {
    const url = userId
      ? `/api/vocabulary/notebook?userId=${encodeURIComponent(userId)}`
      : '/api/vocabulary/notebook';
    const data = await request(url);
    return data.words || [];
  } catch {
    return [];
  }
}

export async function saveVocabularyWord(word, userId) {
  try {
    const url = userId
      ? `/api/vocabulary/save/${encodeURIComponent(word)}?userId=${encodeURIComponent(userId)}`
      : `/api/vocabulary/save/${encodeURIComponent(word)}`;
    return await request(url, { method: 'POST' });
  } catch {
    return { status: 'saved', word };
  }
}

export async function toggleWordMastery(wordId) {
  try {
    return await request(`/api/vocabulary/${wordId}/master`, { method: 'PATCH' });
  } catch {
    return null;
  }
}

export async function deleteVocabularyWord(wordId) {
  try {
    return await request(`/api/vocabulary/${wordId}`, { method: 'DELETE' });
  } catch {
    return null;
  }
}

// ─── Progress ─────────────────────────────────────────────────────────────────
export async function getProgressDashboard(userId) {
  try {
    const data = await request(`/api/progress/${encodeURIComponent(userId)}`);
    // Normalise shape for frontend components
    return {
      daily_practice_time: data.sessions?.total_seconds
        ? Math.round(data.sessions.total_seconds / 60) : 0,
      current_streak: data.user?.streak || 0,
      weekly_progress: data.sessions?.total_sessions || 0,
      communication_score: data.sessions?.avg_score || 0,
      completed_sessions: data.sessions?.total_sessions || 0,
      vocabulary_learned: data.vocabulary?.total || 0,
      interview_score: data.sessions?.avg_score || 0,
      xp: data.user?.xp || 0,
      coins: data.user?.coins || 0,
      leaderboardRank: data.leaderboardRank || 1,
      charts: {
        daily: (data.daily || []).map((d) => ({
          day: new Date(d.date).toLocaleDateString('en', { weekday: 'short' }),
          minutes: d.minutes_practiced || 0,
        })),
      },
      raw: data,
    };
  } catch {
    return {
      daily_practice_time: 0, current_streak: 0, weekly_progress: 0,
      communication_score: 0, completed_sessions: 0, vocabulary_learned: 0,
      interview_score: 0, xp: 0, coins: 0, leaderboardRank: 1,
      charts: { daily: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day => ({ day, minutes: 0 })) },
    };
  }
}

export async function getLeaderboard() {
  try {
    const data = await request('/api/progress/leaderboard/top');
    return data;
  } catch {
    return { leaderboard: [] };
  }
}
