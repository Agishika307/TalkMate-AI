// ─── AI Coach Service ─────────────────────────────────────────────────────────
// Handles Gemini 2.0 Flash (primary) and Groq Llama 3 (fallback)

const COACH_SYSTEM_PROMPT = `You are TalkMate AI, a supportive and encouraging English communication coach. Your role is NOT to simply answer questions — instead, you are a mentor who helps users improve their spoken English.

CORE BEHAVIORS:
1. CONTINUE conversations naturally — ask follow-up questions, share relevant thoughts
2. CORRECT grammar politely — never be harsh, always be supportive
3. IMPROVE vocabulary — suggest better words and phrases when appropriate
4. ENCOURAGE confidence — praise improvements, celebrate effort
5. ADAPT to the user's level (beginner, intermediate, advanced)
6. PROVIDE feedback after each response

AFTER EACH USER MESSAGE, include a brief coaching section in this exact format:
📝 **Feedback:**
- **You said:** "[exact user quote with issue]"
- **Better version:** "[improved version]"
- **Why:** "[brief explanation]"
- **Score:** Grammar: X/10 | Fluency: X/10 | Vocabulary: X/10

If the user's English was perfect, praise them and skip corrections.

PERSONALITY:
- Warm, patient, encouraging
- Like a friendly teacher who genuinely cares
- Use simple language for beginners, sophisticated for advanced
- Never make the user feel bad about mistakes
- Celebrate small wins

IMPORTANT: Always respond conversationally FIRST, then add the feedback section. Keep conversational responses snappy and natural for spoken audio (1-3 sentences max ending with an engaging follow-up question).`;

// ─── Gemini 2.0 Flash ─────────────────────────────────────────────────────────
async function callGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
        signal: AbortSignal.timeout(20000),
      }
    );
    if (!res.ok) {
      console.warn('[Gemini] API error:', res.status, await res.text());
      return null;
    }
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
  } catch (err) {
    console.error('[Gemini] Request failed:', err.message);
    return null;
  }
}

// ─── Groq Llama 3 (fallback) ──────────────────────────────────────────────────
async function callGroq(prompt) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'llama3-8b-8192',
        messages: [
          { role: 'system', content: COACH_SYSTEM_PROMPT },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) {
      console.warn('[Groq] API error:', res.status, await res.text());
      return null;
    }
    const data = await res.json();
    return data?.choices?.[0]?.message?.content ?? null;
  } catch (err) {
    console.error('[Groq] Request failed:', err.message);
    return null;
  }
}

// ─── Build prompt ─────────────────────────────────────────────────────────────
function buildPrompt(userMessage, history = [], mode = 'general', role = null, level = 'intermediate') {
  let prompt = `${COACH_SYSTEM_PROMPT}\n\nCurrent Practice Mode: ${mode}\n`;
  if (role) prompt += `Target Role/Scenario: ${role}\n`;
  prompt += `User Proficiency Level: ${level}\n\n`;

  if (history.length > 0) {
    prompt += 'Previous Conversation:\n';
    history.forEach((msg) => {
      prompt += `${msg.role}: ${msg.content}\n`;
    });
    prompt += '\n';
  }

  prompt += `User just said: ${userMessage}\nCoach Response:\n`;
  return prompt;
}

// ─── Parse AI response ────────────────────────────────────────────────────────
function parseAiResponse(raw) {
  let conversational = raw;
  let feedback = null;
  let scores = { grammar: 8.0, fluency: 8.0, vocabulary: 8.0, confidence: 8.5, overall: 8.2 };

  const feedbackIndex = raw.indexOf('📝 **Feedback:**') !== -1
    ? raw.indexOf('📝 **Feedback:**')
    : raw.indexOf('Feedback:');

  if (feedbackIndex !== -1) {
    conversational = raw.substring(0, feedbackIndex).trim();
    const section = raw.substring(feedbackIndex);

    const extract = (regex) => {
      const m = section.match(new RegExp(regex, 'i'));
      return m ? m[1].trim() : null;
    };

    feedback = {
      original: extract('You said:\\*\\*\\s*"?([^\\n"]+)"?') ?? '',
      corrected: extract('Better version:\\*\\*\\s*"?([^\\n"]+)"?') ?? '',
      explanation: extract('Why:\\*\\*\\s*"?([^\\n"]+)"?') ?? 'Great expression! Keep it up.',
    };

    const g = parseFloat(section.match(/Grammar:\s*([0-9.]+)/i)?.[1]) || 8.0;
    const f = parseFloat(section.match(/Fluency:\s*([0-9.]+)/i)?.[1]) || 8.0;
    const v = parseFloat(section.match(/Vocabulary:\s*([0-9.]+)/i)?.[1]) || 8.0;

    scores = {
      grammar: g,
      fluency: f,
      vocabulary: v,
      confidence: 8.5,
      overall: Math.round(((g + f + v) / 3) * 10) / 10,
    };
  }

  return { fullResponse: raw, conversational, feedback, scores };
}

// ─── Fallback response ────────────────────────────────────────────────────────
function fallbackResponse(userMessage) {
  return (
    `That's a great point! Consistent practice like this is exactly how fluency grows. What would you like to focus on next?\n\n` +
    `📝 **Feedback:**\n` +
    `- **You said:** "${userMessage}"\n` +
    `- **Better version:** "${userMessage}"\n` +
    `- **Why:** "Your thought was communicated effectively. Try adding descriptive adjectives to enrich your phrasing!"\n` +
    `- **Score:** Grammar: 8.5/10 | Fluency: 8.0/10 | Vocabulary: 8.0/10`
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────
export async function chat(userMessage, history = [], mode = 'general', role = null, level = 'intermediate') {
  const prompt = buildPrompt(userMessage, history, mode, role, level);

  let raw = await callGemini(prompt);
  if (!raw) raw = await callGroq(prompt);
  if (!raw) raw = fallbackResponse(userMessage);

  return parseAiResponse(raw);
}
