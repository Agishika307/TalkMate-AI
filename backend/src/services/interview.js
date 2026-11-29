import { getDb } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';
import { chat, generateAiText } from './aiCoach.js';
import zlib from 'zlib';

const INTERVIEW_QUESTIONS = {
  'software-engineer': [
    'Tell me about yourself and your experience in software development.',
    'Describe a challenging technical problem you solved recently.',
    'How do you approach debugging a complex issue in production?',
    'What is your experience with agile development methodologies?',
    'How do you handle code reviews and feedback from peers?',
    'Explain how you design scalable APIs and optimize database queries.',
    'Tell me about a time you disagreed with a technical decision and how you resolved it.',
    'How do you ensure code quality, testing, and security in your projects?',
    'Describe a project where you had to learn a new technology quickly.',
    'Why do you want to join as a Software Engineer and what are your career goals?',
  ],
  'product-manager': [
    'Tell me about a product you built from scratch and what you learned.',
    'How do you prioritize features when resources are limited?',
    'Describe a time you had to say no to a stakeholder request.',
    'How do you measure the success of a product feature?',
    'Walk me through how you would launch a new product.',
    'How do you gather user feedback and turn it into actionable requirements?',
    'Tell me about a product decision that failed and what you learned from it.',
    'How do you align engineering, design, and marketing teams on a tight deadline?',
    'What metrics matter most for user retention and engagement?',
    'Why are you passionate about Product Management?',
  ],
  'data-scientist': [
    'Explain a machine learning project you worked on end to end.',
    'How do you handle imbalanced datasets?',
    'What metrics do you use to evaluate a classification model?',
    'How do you communicate technical findings to a non-technical audience?',
    'Describe your experience with Python, SQL, and data visualization tools.',
    'How do you prevent overfitting in machine learning models?',
    'Explain the trade-offs between bias and variance.',
    'How do you clean and preprocess messy real-world data?',
    'Describe a time your data analysis led to a key business decision.',
    'What recent advancement in AI or data science excites you most?',
  ],
  default: [
    'Tell me about yourself and your educational or professional background.',
    'What are your greatest strengths and areas for improvement?',
    'Describe a challenging project or situation you handled successfully.',
    'How do you prioritize tasks when working under tight deadlines?',
    'Tell me about a time you worked effectively in a team.',
    'How do you handle constructive criticism or feedback?',
    'Describe a problem you solved creatively.',
    'What motivates you in your daily work and learning?',
    'Where do you see yourself professionally in the next 3 to 5 years?',
    'Why are you interested in this role and why should we select you?',
  ],
};

export function getQuestions(role = 'default') {
  const key = role.toLowerCase().replace(/\s+/g, '-');
  return INTERVIEW_QUESTIONS[key] ?? INTERVIEW_QUESTIONS.default;
}

// ─── Extract readable text from a PDF buffer ──────────────────────────────────
export async function extractTextFromPdfBuffer(buffer) {
  if (!buffer || !Buffer.isBuffer(buffer)) return '';

  // 1. Try pdf-parse if installed
  try {
    const pdfParseMod = await import('pdf-parse');
    const pdfParse = pdfParseMod.default || pdfParseMod;
    if (typeof pdfParse === 'function') {
      const data = await pdfParse(buffer);
      if (data?.text && data.text.trim().length > 20) {
        return data.text.replace(/\s+/g, ' ').trim();
      }
    }
  } catch {
    // Fallback to built-in zlib PDF stream parser
  }

  // 2. Built-in lightweight PDF stream text extractor (zero external dependencies)
  const raw = buffer.toString('latin1');
  const chunks = [];

  const streamRegex = /stream[\r\n]+([\s\S]*?)[\r\n]+endstream/g;
  let match;
  while ((match = streamRegex.exec(raw)) !== null) {
    const streamBytes = Buffer.from(match[1], 'latin1');
    let decoded = '';
    try {
      decoded = zlib.inflateSync(streamBytes).toString('utf8');
    } catch {
      decoded = streamBytes.toString('utf8');
    }
    const textMatches = decoded.match(/\(([^()\\]{2,})\)\s*Tj|\[([^\]]+)\]\s*TJ/g);
    if (textMatches) {
      for (const tm of textMatches) {
        const inner = tm.replace(/\(([^()]*)\)/g, '$1 ').replace(/[\[\]TJtj\d\-.]/g, ' ');
        chunks.push(inner);
      }
    }
  }

  let extracted = chunks.join(' ').replace(/\s+/g, ' ').trim();
  if (extracted.length < 30) {
    // Fallback: extract readable ASCII words from uncompressed PDFs
    const asciiMatches = raw.match(/[A-Za-z][A-Za-z0-9.,+#/@\-\s]{4,}/g) || [];
    extracted = asciiMatches
      .filter((s) => !/^(obj|endobj|stream|endstream|xref|trailer|FlateDecode|Type|Font|Page)/i.test(s.trim()))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  return extracted.slice(0, 8000);
}

const KNOWN_SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Node.js', 'Express', 'Python', 'Java', 'Spring Boot',
  'SQL', 'PostgreSQL', 'MongoDB', 'Docker', 'AWS', 'Git', 'REST API', 'Machine Learning',
  'Deep Learning', 'NLP', 'Data Analysis', 'HTML', 'CSS', 'Tailwind', 'C++', 'Next.js',
  'Leadership', 'Communication', 'Agile', 'Scrum', 'Project Management', 'Product Strategy',
  'UI/UX', 'Figma', 'Testing', 'CI/CD', 'Kubernetes', 'TensorFlow', 'PyTorch', 'Pandas',
];

function extractResumeHighlights(resumeText = '') {
  const lower = resumeText.toLowerCase();
  const detectedSkills = KNOWN_SKILLS.filter((skill) => lower.includes(skill.toLowerCase()));
  const hasProjects = /\b(project|built|developed|implemented|designed|created|architected)\b/i.test(resumeText);
  const hasInternship = /\b(intern|internship|experience|worked at|engineer at|analyst)\b/i.test(resumeText);
  return { detectedSkills, hasProjects, hasInternship };
}

// ─── Generate 10 tailored interview questions from Resume + Role ──────────────
export async function generateResumeQuestions({ role = 'Software Engineer', level = 'intermediate', resumeText = '' }) {
  const cleanRole = (role || 'Software Engineer').trim();
  const cleanResume = (resumeText || '').trim();
  const { detectedSkills, hasProjects, hasInternship } = extractResumeHighlights(cleanResume);

  if (cleanResume.length > 30) {
    const prompt = `You are a senior technical & HR interviewer hiring for the role of "${cleanRole}" (${level} level).
Here is the candidate's uploaded Resume/CV text:
"""
${cleanResume.slice(0, 3500)}
"""

Generate EXACTLY 10 realistic, progressive interview questions tailored specifically to this candidate's resume/CV (referencing their actual skills, projects, or experience) and the "${cleanRole}" role.
Mix behavioral, resume deep-dive, and role-specific technical questions.
Return ONLY a valid JSON array of 10 strings, e.g.:
["Question 1...", "Question 2...", ..., "Question 10..."]`;

    try {
      const raw = await generateAiText(prompt);
      if (raw) {
        const cleaned = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
        const start = cleaned.indexOf('[');
        const end = cleaned.lastIndexOf(']');
        if (start !== -1 && end > start) {
          const parsed = JSON.parse(cleaned.slice(start, end + 1));
          if (Array.isArray(parsed) && parsed.length >= 5) {
            return {
              role: cleanRole,
              level,
              detectedSkills,
              resumeUsed: true,
              questions: parsed.slice(0, 10),
            };
          }
        }
      }
    } catch (err) {
      console.warn('[Interview AI Questions] Using smart resume fallback:', err.message);
    }
  }

  // Smart deterministic 10-question builder combining Resume skills + Role
  const roleQuestions = [...getQuestions(cleanRole)];
  const customQuestions = [];

  if (cleanResume.length > 20) {
    customQuestions.push(
      `I have reviewed your resume for the ${cleanRole} role. Walk me through your background and the experience you are most proud of.`
    );
    if (detectedSkills.length >= 2) {
      customQuestions.push(
        `Your resume highlights ${detectedSkills[0]} and ${detectedSkills[1]}. Describe a real project where you used them together and what challenges you overcame.`
      );
    } else if (detectedSkills.length === 1) {
      customQuestions.push(
        `I see ${detectedSkills[0]} listed on your CV. How have you applied ${detectedSkills[0]} in practice, and what best practices do you follow?`
      );
    }
    if (hasProjects) {
      customQuestions.push(
        `Pick the most complex project mentioned in your resume. Explain its architecture, your exact contribution, and how you tested it.`
      );
    }
    if (hasInternship) {
      customQuestions.push(
        `Tell me about a key responsibility from your previous work or internship experience on your CV and what impact you delivered.`
      );
    }
    if (detectedSkills.length >= 4) {
      customQuestions.push(
        `Between ${detectedSkills[2]} and ${detectedSkills[3]} on your resume, which are you stronger in and how would you apply it as a ${cleanRole}?`
      );
    }
  }

  const combined = [...customQuestions];
  for (const q of roleQuestions) {
    if (combined.length >= 10) break;
    if (!combined.includes(q)) combined.push(q);
  }
  const fallbackExtras = INTERVIEW_QUESTIONS.default;
  for (const q of fallbackExtras) {
    if (combined.length >= 10) break;
    if (!combined.includes(q)) combined.push(q);
  }

  return {
    role: cleanRole,
    level,
    detectedSkills,
    resumeUsed: cleanResume.length > 20,
    questions: combined.slice(0, 10),
  };
}

// ─── Evaluate full 10-question interview session ──────────────────────────────
export async function evaluateInterviewSession({ role = 'General', level = 'intermediate', qaList = [], userId = null }) {
  const safeQa = Array.isArray(qaList) ? qaList.filter((item) => item?.question) : [];

  if (safeQa.length > 0) {
    const qaTranscript = safeQa
      .map((item, idx) => `Q${idx + 1}: ${item.question}\nA${idx + 1}: ${item.answer || '(No answer)'}`)
      .join('\n\n');

    const prompt = `You are a senior interviewer evaluating a complete ${safeQa.length}-question mock interview for "${role}" (${level} level).

Transcript:
${qaTranscript}

Return ONLY a valid JSON object with this exact shape:
{
  "overallScore": 78,
  "grammarScore": 8.0,
  "fluencyScore": 7.8,
  "confidenceScore": 7.5,
  "relevanceScore": 8.0,
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "improvements": ["improvement 1", "improvement 2", "improvement 3"],
  "summary": "2-3 sentence overall evaluation summary.",
  "questionReviews": [
    { "question": "Q1...", "score": 8, "feedback": "Concise feedback for Q1" }
  ]
}`;

    try {
      const raw = await generateAiText(prompt);
      if (raw) {
        const cleaned = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
        const start = cleaned.indexOf('{');
        const end = cleaned.lastIndexOf('}');
        if (start !== -1 && end > start) {
          const parsed = JSON.parse(cleaned.slice(start, end + 1));
          if (typeof parsed.overallScore === 'number') {
            await saveInterviewReportSafe(userId, role, parsed);
            return parsed;
          }
        }
      }
    } catch (err) {
      console.warn('[Interview AI Evaluate] Using rubric fallback:', err.message);
    }
  }

  // Deterministic detailed rubric evaluation fallback
  const questionReviews = safeQa.map((item) => {
    const ans = (item.answer || '').trim();
    const wordCount = ans ? ans.split(/\s+/).length : 0;
    const hasExample = /\b(project|example|team|built|developed|solved|result|improved|learned|because|when)\b/i.test(ans);
    let qScore = 5.0;
    if (wordCount >= 30) qScore += 2.5;
    else if (wordCount >= 15) qScore += 1.5;
    else if (wordCount >= 6) qScore += 0.5;
    if (hasExample) qScore += 1.5;
    if (/^[A-Z]/.test(ans) && /[.!?]$/.test(ans)) qScore += 0.5;
    qScore = Math.min(9.5, Math.round(qScore * 10) / 10);

    let feedback = 'Good response.';
    if (wordCount < 10) {
      feedback = 'Answer was very brief. Try expanding with concrete details and a real example (STAR method).';
    } else if (!hasExample) {
      feedback = 'Clear explanation. Adding a specific project or measurable result will make this answer stand out.';
    } else {
      feedback = 'Well-structured answer with relevant context and practical examples.';
    }
    return { question: item.question, answer: ans, score: qScore, feedback };
  });

  const avgTen = questionReviews.length > 0
    ? questionReviews.reduce((s, r) => s + r.score, 0) / questionReviews.length
    : 7.0;

  const evaluation = {
    overallScore: Math.round(avgTen * 10),
    grammarScore: Math.min(9.5, Math.round((avgTen + 0.2) * 10) / 10),
    fluencyScore: Math.round(avgTen * 10) / 10,
    confidenceScore: Math.max(5.5, Math.round((avgTen - 0.1) * 10) / 10),
    relevanceScore: Math.round(avgTen * 10) / 10,
    strengths: [
      `Completed all ${safeQa.length} interview questions for the ${role} role`,
      'Maintained consistent engagement across technical and behavioral prompts',
      avgTen >= 7.5 ? 'Provided clear, well-paced, and relevant responses' : 'Demonstrated willingness to tackle diverse questions',
    ],
    improvements: [
      'Use the STAR method (Situation, Task, Action, Result) to structure behavioral answers',
      'Include measurable outcomes (e.g., latency reduced by 30%, 500+ users served)',
      'Practice speaking aloud for 30–60 seconds per answer to build natural pacing',
    ],
    summary: `You completed ${safeQa.length} questions for the ${role} mock interview with an overall score of ${Math.round(avgTen * 10)}/100. Focus on adding specific examples from your resume and clear structured endings to boost your score further.`,
    questionReviews,
  };

  await saveInterviewReportSafe(userId, role, evaluation);
  return evaluation;
}

async function saveInterviewReportSafe(userId, role, evaluation) {
  if (!userId) return;
  try {
    const db = getDb();
    await db.query(
      `INSERT INTO interview_reports (id, user_id, role, overall_score, grammar_score, fluency_score, confidence_score, strengths, improvements)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        uuidv4(), userId, role,
        evaluation.overallScore, evaluation.grammarScore,
        evaluation.fluencyScore, evaluation.confidenceScore,
        evaluation.strengths || [], evaluation.improvements || [],
      ]
    );
  } catch (err) {
    console.warn('[Interview] Could not persist report to DB:', err.message);
  }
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
