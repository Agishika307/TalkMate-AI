// Backend AI Coach Service with Intelligent Accuracy & Fallback
// Handles Gemini 2.0 Flash (primary), Groq Llama 3 (secondary), and Smart Linguistic Fallback

const COACH_SYSTEM_PROMPT = `You are TalkMate AI, an expert, encouraging English communication coach. Your role is to mentor learners to speak fluent, grammatically accurate English.

CORE BEHAVIORS:
1. CONTINUE conversations naturally — ask engaging follow-up questions (1-3 sentences max).
2. ACCURATE GRAMMAR EVALUATION — identify genuine errors, typos, fragments, and slang.
3. NEVER praise typos, single words, or broken sentences as "solid" or "perfect".
4. ACCURATE SCORING RULES:
   - Single words, fragments, typos, slang abbreviations (e.g. "haw", "wat", "u do"):
     * Identify the mistake or typo explicitly.
     * Score Grammar: 2.0 - 4.5/10 and Fluency: 2.5 - 5.0/10. NEVER assign 8+/10 for typos or fragments!
     * Provide a natural, complete sentence in "Better version:".
   - Sentences with grammar mistakes (tenses, agreement, prepositions, articles):
     * Explain the specific grammar rule in "Why:".
     * Score Grammar: 4.0 - 7.0/10 based on severity.
   - Grammatically correct, complete sentences:
     * Praise clarity and suggest advanced vocabulary upgrades.
     * Score Grammar: 8.0 - 10.0/10.

AFTER EACH USER MESSAGE, include coaching feedback in this exact format:
📌 **Feedback:**
- **You said:** "[exact user quote]"
- **Better version:** "[improved, grammatically sound full sentence]"
- **Why:** "[clear educational explanation of grammar, typo, or phrasing]"
- **Score:** Grammar: X/10 | Fluency: X/10 | Vocabulary: X/10

IMPORTANT: Always respond conversationally FIRST, then add the feedback section.`;

// Gemini 2.0 Flash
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

// Hugging Face Custom Trained Model (Ishika307/talkmate-ai-llama3-model)
async function callCustomModel(prompt) {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  const modelId = process.env.CUSTOM_MODEL_ID;
  if (!apiKey || !modelId) return null;

  try {
    const res = await fetch(`https://router.huggingface.co/hf-inference/models/${modelId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: { max_new_tokens: 250, temperature: 0.7 },
      }),
      signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) {
      console.warn('[CustomModel] API status:', res.status);
      return null;
    }
    const data = await res.json();
    if (Array.isArray(data) && data[0]?.generated_text) {
      return data[0].generated_text.replace(prompt, '').trim();
    }
    return null;
  } catch (err) {
    console.warn('[CustomModel] Request failed:', err.message);
    return null;
  }
}

// Groq Llama 3 (fallback)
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

// Build prompt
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

  prompt += `User just said: "${userMessage}"\nCoach Response:\n`;
  return prompt;
}

// Parse AI response
function parseAiResponse(raw) {
  let conversational = raw;
  let feedback = null;
  let scores = { grammar: 8.0, fluency: 8.0, vocabulary: 8.0, confidence: 8.5, overall: 8.2 };

  const feedbackIndex = raw.indexOf('📌 **Feedback:**') !== -1
    ? raw.indexOf('📌 **Feedback:**')
    : (raw.indexOf('Feedback:') !== -1 ? raw.indexOf('Feedback:') : -1);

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
      explanation: extract('Why:\\*\\*\\s*"?([^\\n"]+)"?') ?? 'Practice speaking in complete sentences.',
    };

    const g = parseFloat(section.match(/Grammar:\s*([0-9.]+)/i)?.[1]) || 5.0;
    const f = parseFloat(section.match(/Fluency:\s*([0-9.]+)/i)?.[1]) || 5.0;
    const v = parseFloat(section.match(/Vocabulary:\s*([0-9.]+)/i)?.[1]) || 5.0;

    scores = {
      grammar: g,
      fluency: f,
      vocabulary: v,
      confidence: 7.5,
      overall: Math.round(((g + f + v) / 3) * 10) / 10,
    };
  }

  return { fullResponse: raw, conversational, feedback, scores };
}

// Intelligent heuristic linguistic fallback
function fallbackResponse(userMessage) {
  const raw = (userMessage || '').trim();
  const lower = raw.toLowerCase().replace(/^[.,/#!$%^&*;:{}=\-_`~()]+|[.,/#!$%^&*;:{}=\-_`~()]+$/g, '');
  const words = raw.split(/\s+/).filter(Boolean);

  // Check known typos/fragments
  if (lower === 'haw') {
    return (
      `It looks like you typed "haw", which is an incomplete typo for "how" or "How are you?". Let's practice saying the full sentence!\n\n` +
      `📌 **Feedback:**\n` +
      `- **You said:** "haw"\n` +
      `- **Better version:** "How are you doing today?"\n` +
      `- **Why:** '"haw" is an incomplete typo. In spoken conversation, always express your complete thought with proper grammar.'\n` +
      `- **Score:** Grammar: 3.0/10 | Fluency: 3.5/10 | Vocabulary: 3.0/10`
    );
  }

  if (words.length <= 1) {
    const isGreeting = ['hi', 'hello', 'hey'].includes(lower);
    if (isGreeting) {
      return (
        `Hello! It's great to practice speaking with you. What would you like to discuss today?\n\n` +
        `📌 **Feedback:**\n` +
        `- **You said:** "${raw}"\n` +
        `- **Better version:** "Hello! How are you doing today?"\n` +
        `- **Why:** 'Pair greetings with a follow-up question to start active, engaging conversations.'\n` +
        `- **Score:** Grammar: 7.0/10 | Fluency: 6.5/10 | Vocabulary: 6.5/10`
      );
    }

    return (
      `I heard "${raw}". Could you tell me more about that in a complete sentence?\n\n` +
      `📌 **Feedback:**\n` +
      `- **You said:** "${raw}"\n` +
      `- **Better version:** "I would like to talk about ${raw}."\n` +
      `- **Why:** '"${raw}" is a single isolated word. Speaking in complete sentences is essential for interview and business fluency.'\n` +
      `- **Score:** Grammar: 3.5/10 | Fluency: 3.0/10 | Vocabulary: 3.5/10`
    );
  }

  // Sentences with errors & grammar inspection
  let corrected = raw;
  if (/^[a-z]/.test(corrected)) corrected = corrected.charAt(0).toUpperCase() + corrected.slice(1);
  if (!/[.!?]$/.test(corrected)) corrected += '.';

  const grammarRules = [
    { regex: /\bhe are\b/gi, replace: (m) => m[0] === 'H' ? 'He is' : 'he is', note: "Subject-verb agreement: 'he' is singular, so use 'is' instead of 'are'" },
    { regex: /\bshe are\b/gi, replace: (m) => m[0] === 'S' ? 'She is' : 'she is', note: "Subject-verb agreement: 'she' is singular, so use 'is' instead of 'are'" },
    { regex: /\bi are\b/gi, replace: 'I am', note: "Always say 'I am', not 'I are'" },
    { regex: /\bi is\b/gi, replace: 'I am', note: "Always say 'I am', not 'I is'" },
    { regex: /\bthey is\b/gi, replace: (m) => m[0] === 'T' ? 'They are' : 'they are', note: "Plural subject-verb agreement: use 'they are', not 'they is'" },
    { regex: /\byou is\b/gi, replace: (m) => m[0] === 'Y' ? 'You are' : 'you are', note: "Always say 'you are', not 'you is'" },
    { regex: /\bhe don'?t\b/gi, replace: (m) => m[0] === 'H' ? "He doesn't" : "he doesn't", note: "Use 'doesn't' with third-person singular 'he'" },
    { regex: /\bshe don'?t\b/gi, replace: (m) => m[0] === 'S' ? "She doesn't" : "she doesn't", note: "Use 'doesn't' with third-person singular 'she'" },
    { regex: /\bi goes\b/gi, replace: 'I go', note: "Use 'I go', not 'I goes'" },
    { regex: /\bhe go\b/gi, replace: 'he goes', note: "Use 'he goes', not 'he go'" },
    { regex: /\bgoed\b/gi, replace: 'went', note: "Past tense of 'go' is 'went'" },
    { regex: /\bram\b/gi, replace: 'Ram', note: "Capitalize proper names like 'Ram'" },
    { regex: /\b\bi\b/g, replace: 'I', note: "The pronoun 'I' must always be capitalized" }
  ];

  let errorNotes = [];
  let isMajor = false;

  for (const r of grammarRules) {
    if (r.regex.test(corrected)) {
      corrected = corrected.replace(r.regex, r.replace);
      errorNotes.push(r.note);
      isMajor = true;
    }
  }

  const scoreGrammar = isMajor ? '3.5/10' : '7.0/10';
  const scoreFluency = isMajor ? '4.5/10' : '7.5/10';
  const whyMsg = errorNotes.length > 0
    ? errorNotes.join('. ') + '.'
    : 'Ensure your sentences start with a capital letter and end with appropriate punctuation for clarity.';

  const introMsg = isMajor
    ? `Careful with grammar here! The correct way to say that is: "${corrected}".`
    : `I understand your point! Here is a great way to polish your expression: "${corrected}". What do you think?`;

  return (
    `${introMsg}\n\n` +
    `📌 **Feedback:**\n` +
    `- **You said:** "${raw}"\n` +
    `- **Better version:** "${corrected}"\n` +
    `- **Why:** '${whyMsg}'\n` +
    `- **Score:** Grammar: ${scoreGrammar} | Fluency: ${scoreFluency} | Vocabulary: 7.0/10`
  );
}

// Main export
export async function chat(userMessage, history = [], mode = 'general', role = null, level = 'intermediate') {
  const prompt = buildPrompt(userMessage, history, mode, role, level);

  let raw = await callCustomModel(prompt);
  if (!raw) raw = await callGemini(prompt);
  if (!raw) raw = await callGroq(prompt);
  if (!raw) raw = fallbackResponse(userMessage);

  return parseAiResponse(raw);
}
