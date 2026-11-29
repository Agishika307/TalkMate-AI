// TalkMate AI — Unified API Client (Node.js + Express backend)

import { evaluateSpeechInput } from './linguisticEngine';
import { lookupVocabularyWord } from './vocabularyEngine';

const defaultBaseUrl =
  typeof window !== 'undefined' &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1'
    ? '' // Same-origin relative path for deployed Vercel frontend + backend
    : 'http://localhost:8000'; // Local development default

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL !== undefined && import.meta.env.VITE_API_URL !== ''
    ? import.meta.env.VITE_API_URL
    : defaultBaseUrl
).replace(/\/+$/, '');

export const WS_BASE_URL =
  import.meta.env.VITE_WS_URL ||
  (API_BASE_URL ? API_BASE_URL.replace(/^http/, 'ws') : 'ws://localhost:8000');

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = typeof window !== 'undefined' ? localStorage.getItem('talkmate_token') : null;
  try {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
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
export function saveAuthToken(token) {
  if (typeof window !== 'undefined' && token) {
    localStorage.setItem('talkmate_token', token);
  }
}

export function clearAuthToken() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('talkmate_token');
  }
}

export async function signupUser(name, email, password) {
  try {
    const data = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    if (data?.token) saveAuthToken(data.token);
    return data;
  } catch (err) {
    if (err.status) throw err;
    // Offline fallback for demo if server unreachable
    return {
      user: { id: `u_${Date.now()}`, name, email, level: 'beginner', xp: 0, streak: 0, coins: 0 },
    };
  }
}

export async function loginUser(email, password) {
  try {
    const data = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (data?.token) saveAuthToken(data.token);
    return data;
  } catch (err) {
    if (err.status) throw err;
    return {
      user: { id: `u_${Date.now()}`, name: email.split('@')[0], email, level: 'beginner', xp: 0, streak: 0, coins: 0 },
    };
  }
}

export async function loginWithGoogle(idToken, code) {
  if (!idToken && !code) {
    throw new Error('Google authentication credential is required');
  }

  const data = await request('/api/auth/google', {
    method: 'POST',
    body: JSON.stringify({
      idToken: idToken || undefined,
      code: code || undefined,
    }),
  });
  if (data?.token) saveAuthToken(data.token);
  return data;
}

export async function fetchCurrentUser() {
  try {
    return await request('/api/auth/me');
  } catch {
    return null;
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

export async function sendChatMessage(message, history = [], mode = 'general', role = null, _level = 'intermediate', sessionId = null) {
  const sid = sessionId || _activeSessionId;
  // 1. If we have a backend session that is not offline-only, try session endpoint
  if (sid && !sid.startsWith('offline_')) {
    try {
      const data = await request(`/api/conversation/${sid}/message`, {
        method: 'POST',
        body: JSON.stringify({ content: message, mode, history }),
      });
      if (data && (data.feedback !== undefined || data.content || data.conversational)) return data;
    } catch (e) {
      console.warn('[API] Session message failed, falling back to direct AI endpoint:', e.message);
    }
  }

  // 2. Try stateless direct chat endpoint on backend
  try {
    const data = await request('/api/conversation/chat', {
      method: 'POST',
      body: JSON.stringify({
        message,
        content: message,
        history,
        mode,
        role,
        level: _level,
      }),
    });
    if (data && (data.feedback !== undefined || data.content || data.conversational)) {
      return {
        id: `msg_${Date.now()}`,
        sessionId: sid || 'stateless',
        role: 'ai',
        content: data.conversational || data.content,
        conversational: data.conversational || data.content,
        feedback: data.feedback,
        scores: data.scores,
      };
    }
  } catch (e) {
    console.warn('[API] Direct backend chat failed, using linguistic engine fallback:', e.message);
  }

  // 3. Fallback to client-side linguistic/conversational engine
  return evaluateSpeechInput(message, history, mode);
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

export async function generateResumeInterviewQuestions({ file = null, role = 'Software Engineer', level = 'intermediate' }) {
  const formData = new FormData();
  formData.append('role', role);
  formData.append('level', level);
  if (file) {
    formData.append('resume', file);
  }

  const token = getAuthToken();
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}/api/interview/resume-questions`, {
    method: 'POST',
    headers,
    body: formData,
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Failed to generate questions (${res.status})`);
  }
  return await res.json();
}

export async function evaluateInterviewSessionApi({ role, level, qaList, userId = null }) {
  return await request('/api/interview/evaluate-session', {
    method: 'POST',
    body: JSON.stringify({ role, level, qaList, userId }),
  });
}

// ─── Vocabulary ───────────────────────────────────────────────────────────────
export async function analyzeVocabularyWord(word) {
  try {
    const data = await request(`/api/vocabulary/analyze/${encodeURIComponent(word)}`);
    if (data && data.hindiTranslation && data.hindiTranslation !== 'अर्थ उपलब्ध नहीं') {
      return data;
    }
  } catch {
    // fallback to smart vocabulary engine
  }
  return await lookupVocabularyWord(word);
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

export async function saveVocabularyWord(word, userId, details = {}) {
  const clean = (word || '').trim();
  const url = userId
    ? `/api/vocabulary/save/${encodeURIComponent(clean)}?userId=${encodeURIComponent(userId)}`
    : `/api/vocabulary/save/${encodeURIComponent(clean)}`;
  return await request(url, {
    method: 'POST',
    body: JSON.stringify({ userId, word: clean, ...details }),
  });
}

export async function toggleWordMastery(wordId) {
  try {
    return await request(`/api/vocabulary/${wordId}/master`, { method: 'PATCH' });
  } catch {
    return null;
  }
}

export async function deleteVocabularyWord(wordId, userId = null) {
  const url = userId
    ? `/api/vocabulary/${encodeURIComponent(wordId)}?userId=${encodeURIComponent(userId)}`
    : `/api/vocabulary/${encodeURIComponent(wordId)}`;
  return await request(url, { method: 'DELETE' });
}

export async function getVocabularyLibrary({ search = '', category = 'All', difficulty = 'All', page = 1, limit = 24 } = {}) {
  const params = new URLSearchParams({
    search,
    category,
    difficulty,
    page: String(page),
    limit: String(limit),
  });
  return await request(`/api/vocabulary/explore?${params.toString()}`);
}

export async function getVocabularyCategories() {
  try {
    return await request('/api/vocabulary/categories');
  } catch {
    return {
      categories: ['All', 'Daily Use', 'Education', 'Interview', 'Business', 'Technology', 'Communication', 'Commonly Confused'],
      difficulties: ['All', 'Beginner', 'Intermediate', 'Advanced'],
      totalWords: 0,
    };
  }
}

export async function getWordOfTheDay() {
  return await request('/api/vocabulary/daily');
}

export async function explainVocabularyWord(word, level = 'intermediate') {
  return await request('/api/vocabulary/ai/explain', {
    method: 'POST',
    body: JSON.stringify({ word, level }),
  });
}

export async function compareVocabularyWords(word1, word2) {
  return await request('/api/vocabulary/ai/compare', {
    method: 'POST',
    body: JSON.stringify({ word1, word2 }),
  });
}

export async function generateVocabularyQuiz({ category = 'All', difficulty = 'All', count = 5 } = {}) {
  return await request('/api/vocabulary/ai/quiz', {
    method: 'POST',
    body: JSON.stringify({ category, difficulty, count }),
  });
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
