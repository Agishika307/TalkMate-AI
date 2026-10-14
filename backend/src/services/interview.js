import { getDb } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';
import { chat } from './aiCoach.js';

const INTERVIEW_QUESTIONS = {
  'software-engineer': [
    'Tell me about yourself and your experience in software development.',
    'Describe a challenging technical problem you solved recently.',
    'How do you approach debugging a complex issue in production?',
    'What is your experience with agile development methodologies?',
    'How do you handle code reviews and feedback from peers?',
  ],
  'product-manager': [
    'Tell me about a product you built from scratch and what you learned.',
    'How do you prioritize features when resources are limited?',
    'Describe a time you had to say no to a stakeholder request.',
    'How do you measure the success of a product feature?',
    'Walk me through how you would launch a new product.',
  ],
  'data-scientist': [
    'Explain a machine learning project you worked on end to end.',
    'How do you handle imbalanced datasets?',
    'What metrics do you use to evaluate a classification model?',
    'How do you communicate technical findings to a non-technical audience?',
    'Describe your experience with Python, SQL, and data visualization tools.',
  ],
  default: [
    'Tell me about yourself.',
    'What are your greatest strengths and weaknesses?',
    'Where do you see yourself in 5 years?',
    'Describe a time you handled a difficult situation at work.',
    'Why do you want this role and what makes you a great fit?',
  ],
};

export function getQuestions(role = 'default') {
  const key = role.toLowerCase().replace(/\s+/g, '-');
  return INTERVIEW_QUESTIONS[key] ?? INTERVIEW_QUESTIONS.default;
}

export async function evaluateAnswer({ role, question, answer, userId }) {
  const db = getDb();
  const prompt = `You are an expert interviewer evaluating a candidate for the role of "${role}".

Question asked: "${question}"
Candidate's answer: "${answer}"

Evaluate the answer and respond ONLY in this exact JSON format (no markdown):
{
  "overallScore": 7.5,
  "grammarScore": 8.0,
  "fluencyScore": 7.5,
  "confidenceScore": 7.0,
  "strengths": ["strength 1", "strength 2"],
  "improvements": ["improvement 1", "improvement 2"],
  "betterAnswer": "A more polished version of the answer...",
  "feedback": "Overall feedback paragraph."
}`;

  const result = await chat(prompt, [], 'interview', role);
  const raw = result.fullResponse || result.conversational;

  let evaluation = {
    overallScore: 7.5,
    grammarScore: 8.0,
    fluencyScore: 7.5,
    confidenceScore: 7.0,
    strengths: ['Good attempt', 'Clear communication'],
    improvements: ['Add more specific examples', 'Use the STAR method'],
    betterAnswer: answer,
    feedback: 'Good effort! Practice with specific examples for stronger impact.',
  };

  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) evaluation = { ...evaluation, ...JSON.parse(jsonMatch[0]) };
  } catch { /* use defaults */ }

  // Save report if userId provided
  if (userId) {
    await db.query(
      `INSERT INTO interview_reports (id, user_id, role, overall_score, grammar_score, fluency_score, confidence_score, strengths, improvements)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        uuidv4(), userId, role,
        evaluation.overallScore, evaluation.grammarScore,
        evaluation.fluencyScore, evaluation.confidenceScore,
        evaluation.strengths, evaluation.improvements,
      ]
    );
  }

  return evaluation;
}

export async function getUserReports(userId) {
  const db = getDb();
  const { rows } = await db.query(
    'SELECT * FROM interview_reports WHERE user_id = $1 ORDER BY created_at DESC LIMIT 10',
    [userId]
  );
  return rows;
}
