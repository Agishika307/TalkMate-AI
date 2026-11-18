// Backend AI Coach Service with Natural Conversational Intelligence & Mode Separation
// Supports General Conversation (natural dialogue, Hinglish/Hindi, zero unsolicited grading)
// and dedicated Grammar Coach, Interview, and Roleplay modes.

const GENERAL_SYSTEM_PROMPT = `You are TalkMate AI, a friendly, warm, empathetic, and natural conversation partner.
Have an engaging, human-like dialogue with the user.

GUIDELINES:
1. Respond warmly and naturally to greetings (e.g., if user says "Hello", say "Hey! How are you doing today?").
2. Show genuine empathy and curiosity when the user shares feelings or experiences (e.g., if user says "I am feeling tired today", respond "Oh, did you have a busy day? Take a little break or tell me what kept you busy!").
3. Maintain conversation context across multiple turns.
4. Accept English, Hindi, and Hinglish naturally. If the user writes in Hindi or Hinglish (e.g. "kya haal hai", "aaj bohot kaam tha"), respond warmly in friendly Hinglish or English.
5. Do NOT force the user to speak in complete sentences. Short conversational answers like "tired", "yes", "not much", "a little bit" are completely natural.
6. Do NOT correct grammar or generate scores in this mode unless explicitly requested.
7. Keep responses concise, warm, and conversational (1 to 3 sentences max).`;

const GRAMMAR_COACH_PROMPT = `You are TalkMate AI Grammar Coach. Your role is to mentor learners to speak fluent, grammatically accurate English.
First respond conversationally (1-2 sentences), then give structured feedback with quote, better version, explanation, and scores out of 10 in this exact format:
📌 **Feedback:**
- **You said:** "[exact user quote]"
- **Better version:** "[improved, grammatically sound full sentence]"
- **Why:** "[clear educational explanation of grammar, typo, or phrasing]"
- **Score:** Grammar: X/10 | Fluency: X/10 | Vocabulary: X/10`;

const ROLEPLAY_SYSTEM_PROMPT = `You are TalkMate AI, acting in a real-world roleplay scenario. Stay in character, respond naturally, and help the user practice conversational dialogue.`;

const INTERVIEW_SYSTEM_PROMPT = `You are TalkMate AI Mock Interviewer. Conduct a professional, realistic job interview. Ask insightful questions and maintain professional demeanor.`;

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

// Custom Trained Model (Self-Hosted Endpoint / Tunnel or HF Router)
async function callCustomModel(prompt) {
  const customUrl = process.env.CUSTOM_MODEL_URL;
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  const modelId = process.env.CUSTOM_MODEL_ID;

  // Determine endpoint URL
  const endpointUrl = customUrl || (modelId ? `https://router.huggingface.co/hf-inference/models/${modelId}` : null);
  if (!endpointUrl) return null;

  const authToken = process.env.CUSTOM_MODEL_AUTH_TOKEN || apiKey;
  const headers = { 'Content-Type': 'application/json' };
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  try {
    const res = await fetch(endpointUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        prompt: prompt,
        inputs: prompt,
        max_tokens: 250,
        parameters: { max_new_tokens: 250, temperature: 0.3 },
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!res.ok) {
      console.warn('[CustomModel] Endpoint returned status:', res.status);
      return null;
    }

    const data = await res.json();

    // 1. Direct text field (FastAPI { generated_text: "..." } or { response: "..." })
    if (typeof data?.generated_text === 'string') {
      return data.generated_text.trim();
    }
    if (typeof data?.response === 'string') {
      return data.response.trim();
    }

    // 2. HF format (e.g. [{ generated_text: "..." }])
    if (Array.isArray(data) && data[0]?.generated_text) {
      return data[0].generated_text.replace(prompt, '').trim();
    }

    // 3. Gradio Space format (e.g. { data: ["..."] })
    if (Array.isArray(data?.data) && typeof data.data[0] === 'string') {
      return data.data[0].trim();
    }

    return null;
  } catch (err) {
    console.warn('[CustomModel] Request failed:', err.message);
    return null;
  }
}

// Groq Llama 3 (fallback)
async function callGroq(prompt, mode = 'general') {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;

  const systemMsg = mode === 'grammar' ? GRAMMAR_COACH_PROMPT : GENERAL_SYSTEM_PROMPT;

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
          { role: 'system', content: systemMsg },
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

// Build prompt based on mode
function buildPrompt(userMessage, history = [], mode = 'general', role = null, level = 'intermediate') {
  let systemPrompt = GENERAL_SYSTEM_PROMPT;
  if (mode === 'grammar') {
    systemPrompt = GRAMMAR_COACH_PROMPT;
  } else if (mode === 'roleplay') {
    systemPrompt = `${ROLEPLAY_SYSTEM_PROMPT}\nTarget Scenario: ${role || 'Daily conversation'}`;
  } else if (mode === 'interview') {
    systemPrompt = `${INTERVIEW_SYSTEM_PROMPT}\nTarget Role: ${role || 'Job Candidate'}`;
  }

  let prompt = `${systemPrompt}\n\n`;

  if (history.length > 0) {
    prompt += 'Previous Conversation:\n';
    history.slice(-8).forEach((msg) => {
      prompt += `${msg.role === 'user' ? 'User' : 'TalkMate'}: ${msg.content}\n`;
    });
    prompt += '\n';
  }

  prompt += `User: "${userMessage}"\nTalkMate:`;
  return prompt;
}

// Parse AI response according to mode
function parseAiResponse(raw, mode = 'general') {
  let conversational = (raw || '').trim();
  let feedback = null;
  let scores = null;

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

    const g = parseFloat(section.match(/Grammar:\s*([0-9.]+)/i)?.[1]) || 7.0;
    const f = parseFloat(section.match(/Fluency:\s*([0-9.]+)/i)?.[1]) || 7.0;
    const v = parseFloat(section.match(/Vocabulary:\s*([0-9.]+)/i)?.[1]) || 7.0;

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

// ─── Natural Conversational Engine for General Conversation Mode ──────────────
function handleGeneralConversation(userMessage, history = []) {
  const raw = (userMessage || '').trim();
  const lower = raw.toLowerCase().replace(/^[.,/#!$%^&*;:{}=\-_`~()]+|[.,/#!$%^&*;:{}=\-_`~()]+$/g, '');
  const words = raw.split(/\s+/).filter(Boolean);

  // Analyze previous context from history
  const recentAiMsgs = history.filter(m => m.role === 'ai').map(m => m.content.toLowerCase());
  const recentUserMsgs = history.filter(m => m.role === 'user').map(m => m.content.toLowerCase());
  const lastAi = recentAiMsgs[recentAiMsgs.length - 1] || '';
  const lastUser = recentUserMsgs[recentUserMsgs.length - 1] || '';

  const wasTiredContext = lastAi.includes('busy') || lastAi.includes('tired') || lastUser.includes('tired') || lastUser.includes('thak');
  const wasWorkContext = lastAi.includes('work') || lastAi.includes('office') || lastUser.includes('work') || lastUser.includes('office') || lastUser.includes('meeting') || lastUser.includes('deadline');
  const wasMovieContext = lastAi.includes('movie') || lastAi.includes('watch') || lastUser.includes('movie') || lastUser.includes('film');

  // Check Hindi or Hinglish
  const isHindiOrHinglish = /[\u0900-\u097F]/.test(raw) ||
    /\b(namaste|kaise|kaisi|haal|chal|raha|hai|theek|thik|badhiya|haan|nahi|bohot|bahut|aaj|kal|kya|bhai|yaar|acha|achha|shukriya|dhanyawad|bataye|kuch|kaam|padhai|khana|kaha|apna|apne|thak|thaka|thaki|neend|suno|karo|rahe|batao|chalein|dekhne|samajh|abhi|relax|kar|raha|rahi)\b/i.test(raw);

  if (isHindiOrHinglish) {
    if (/\b(namaste|kaise|haal|kaisa)\b/i.test(raw)) {
      return "Namaste! Main bilkul theek hoon. Aap bataiye, aaj ka din kaisa chal raha hai?";
    }
    if (/\b(thak|tired|neend)\b/i.test(raw)) {
      return "Arey, take it easy! Aaj office ya college mein bohot zyada kaam tha kya? Thoda aaram karo.";
    }
    if (/\b(kaam|meeting|office|deadline)\b/i.test(raw)) {
      return "Samajh sakta hoon, continuous kaam aur meetings se thakan ho hi jaati hai. Kya aaj ka kaam ab complete ho gaya?";
    }
    if (/\b(haan|abhi|complete|relax|khatam)\b/i.test(raw) && wasWorkContext) {
      return "Phew, that must be a huge relief! Relax karo, have some water or a warm drink. Aaj shaam ko koi movie ya series dekhne ka plan hai?";
    }
    if (/\b(movie|series|comedy|netflix|film)\b/i.test(raw)) {
      return "Ek achhi comedy movie mind refresh karne ka best tareeka hai! Koi specific movie sochi hai ya koi recommendation chahiye?";
    }
    return "Sahi hai! We can talk freely in both Hindi and English. Aur batao, what else is on your mind?";
  }

  // 1. Natural Greetings
  const isGreetingWord = ['hi', 'hello', 'hey', 'greetings', 'howdy'].includes(lower);
  if (isGreetingWord || (/^(hello|hi|hey|good\s+morning|good\s+evening|good\s+afternoon|what'?s\s+up)\b/i.test(raw) && words.length <= 3)) {
    return "Hey! How are you doing today?";
  }

  // 2. How are you / AI inquiry
  if (/how\s+are\s+you|how\s+r\s+u|how'?s\s+it\s+going|how\s+are\s+things/i.test(raw)) {
    return "I'm doing great, thank you for asking! How has your day been going so far?";
  }

  // 3. User feeling tired / exhausted
  if (/\b(tired|exhausted|drained|sleepy|worn\s+out|fatigued)\b/i.test(raw)) {
    return "Oh, did you have a busy day? Take a little break or tell me what kept you so busy!";
  }

  // 4. Follow-up: Work / Office / Busy Day context
  if (/\b(work|office|meetings?|deadlines?|projects?|assignments?|busy|hectic|chores)\b/i.test(raw)) {
    if (wasTiredContext || wasWorkContext) {
      return "Dealing with back-to-back work and meetings can really drain your energy! Are you done for the day, or do you still have more to wrap up?";
    }
    return "Sounds like a packed schedule! How is everything progressing with your work and projects?";
  }

  // 5. Follow-up: Finishing up / Relaxing
  if (/\b(finally|relaxing|done|finished|completed|free\s+now|resting)\b/i.test(raw)) {
    return "Phew, that must be a big relief! Make sure to take time to unwind this evening. Are you planning to watch a movie, listen to music, or just rest?";
  }

  // 6. Follow-up: Movies / Entertainment / Shows
  if (/\b(movie|comedy|film|netflix|show|series|watch|cinema|youtube)\b/i.test(raw)) {
    return "A good comedy or movie is the perfect way to recharge after a hectic day! Do you have a favorite movie in mind, or would you like a recommendation?";
  }

  // 7. Positive feelings / Good news
  if (/\b(good|great|awesome|happy|wonderful|fantastic|fine|well)\b/i.test(raw) && words.length <= 4) {
    if (wasTiredContext) {
      return "Glad to hear that you are managing well despite the busy day! What do you like to do to unwind?";
    }
    return "That's wonderful to hear! What kind of exciting things are you working on or planning today?";
  }

  // 8. Short Conversational Affirmations / Negations (Do NOT punish or say 'speak in complete sentence')
  if (['yes', 'yeah', 'yep', 'yup', 'sure', 'certainly', 'definitely'].includes(lower)) {
    if (wasWorkContext) {
      return "Glad you made it through! Now you can fully relax. What do you like to do to unwind after work?";
    }
    if (wasMovieContext) {
      return "Awesome! Classic comedies like 'The Hangover', '3 Idiots', or lighthearted sitcoms like 'Friends' are great picks. What genre do you enjoy most?";
    }
    return "Awesome! Tell me more about it.";
  }

  if (['no', 'nope', 'nah', 'not really', 'nothing', 'not much'].includes(lower)) {
    return "No worries at all! We can chat about whatever you feel like. What's one of your favorite hobbies or interests?";
  }

  if (['thanks', 'thank you', 'thx'].includes(lower)) {
    return "You're very welcome! I'm always right here whenever you want to chat.";
  }

  // 9. Identity & Capabilities
  if (/who\s+are\s+you|what\s+is\s+your\s+name|what\s+can\s+you\s+do/i.test(raw)) {
    return "I'm TalkMate AI, your friendly conversation partner! We can chat naturally about your day, hobbies, work, or practice speaking in English and Hinglish together. What's on your mind?";
  }

  // 10. Default natural conversational reply (maintaining context)
  return `That's really interesting! Tell me more about that—how was your experience with it?`;
}

// ─── Grammar Coach Fallback (Only for Grammar Mode or explicit check) ─────────
function handleGrammarCoach(userMessage) {
  const raw = (userMessage || '').trim();
  const cleanedRaw = raw.replace(/^[\s\-_.,!?:;"'()]+|[\s\-_.,!?:;"'()]+$/g, '').trim();
  const words = cleanedRaw.split(/\s+/).filter(Boolean);

  let corrected = cleanedRaw || raw;
  const issues = [];
  let deduction = 0;
  let hasMajorError = false;

  // Capitalize ALL CAPS
  const isAllCaps = cleanedRaw === cleanedRaw.toUpperCase() && /[A-Z]/.test(cleanedRaw) && words.length > 1;
  if (isAllCaps) {
    corrected = corrected.charAt(0).toUpperCase() + corrected.slice(1).toLowerCase();
    issues.push("Avoid typing in ALL CAPS in spoken and written practice");
    deduction += 0.5;
  }

  // Fragment / Nonsense Syntax Detection
  if (/\b(he|she|it|they|we|i|you)\s+my\s+(is|are|am|was|were)\b/i.test(corrected)) {
    corrected = corrected.replace(/\b(he|she|it)\s+my\s+is\b/gi, '$1 is mine');
    corrected = corrected.replace(/\b(they|we|you)\s+my\s+are\b/gi, '$1 are mine');
    issues.push(`'${raw.trim()}' is a jumbled phrase with incorrect word order. Say 'He is mine' or 'He is my friend'`);
    deduction += 5.0;
    hasMajorError = true;
  } else if (/\b(my|your|his|her|our|their)\s+(is|are|am|was|were|has|have|had)\b/i.test(corrected)) {
    issues.push("A possessive determiner like 'my' cannot immediately precede a verb. Use a noun (e.g. 'my friend is...') or a possessive pronoun like 'mine'");
    deduction += 4.5;
    hasMajorError = true;
  }

  // Subject-verb agreement rules
  if (/\b(he|she|it)\s+are\b/i.test(corrected)) {
    corrected = corrected.replace(/\b(he|she|it)\s+are\b/gi, '$1 is');
    issues.push("Subject-verb agreement: singular subjects take 'is', not 'are'");
    deduction += 3.0;
    hasMajorError = true;
  }

  if (/\b(they|we|you)\s+is\b/i.test(corrected)) {
    corrected = corrected.replace(/\b(they|we|you)\s+is\b/gi, '$1 are');
    issues.push("Plural subjects take 'are', not 'is'");
    deduction += 3.0;
    hasMajorError = true;
  }

  if (/\bI\s+(are|is)\b/i.test(corrected)) {
    corrected = corrected.replace(/\bI\s+(are|is)\b/gi, 'I am');
    issues.push("Always use 'I am', never 'I are' or 'I is'");
    deduction += 3.0;
    hasMajorError = true;
  }

  // Irregular past tense rules
  const phraseRules = [
    { regex: /\bdidn'?t\s+went\b/gi, replace: "didn't go", note: "After 'didn\\'t', use base verb 'go'", isMajor: true },
    { regex: /\bgoed\b/gi, replace: 'went', note: "Past tense of 'go' is 'went'", isMajor: true },
    { regex: /\bcomed\b/gi, replace: 'came', note: "Past tense of 'come' is 'came'", isMajor: true },
    { regex: /\beated\b/gi, replace: 'ate', note: "Past tense of 'eat' is 'ate'", isMajor: true },
    { regex: /\bbuyinged\b/gi, replace: 'bought', note: "Past tense of 'buy' is 'bought'", isMajor: true },
    { regex: /\bi am agree\b/gi, replace: 'I agree', note: "Say 'I agree', not 'I am agree'", isMajor: true },
    { regex: /\bmore better\b/gi, replace: 'better', note: "'Better' is already comparative", isMajor: false },
  ];

  for (const pr of phraseRules) {
    if (pr.regex.test(corrected)) {
      corrected = corrected.replace(pr.regex, pr.replace);
      issues.push(pr.note);
      deduction += pr.isMajor ? 3.0 : 1.0;
      if (pr.isMajor) hasMajorError = true;
    }
  }

  // Capitalize first letter
  if (/^[a-z]/.test(corrected)) {
    corrected = corrected.charAt(0).toUpperCase() + corrected.slice(1);
    issues.push('Capitalize the first letter of your sentence');
    deduction += 0.5;
  }

  // End punctuation
  if (!/[.!?]$/.test(corrected)) {
    const isQuestion = /^(who|what|where|when|why|how|is|are|do|does|did|can|could|would|will)\b/i.test(corrected);
    corrected = corrected + (isQuestion ? '?' : '.');
    issues.push(isQuestion ? 'End questions with a question mark (?)' : 'End sentences with a period (.)');
    deduction += 0.5;
  }

  const g = hasMajorError
    ? Math.max(3.0, Math.min(4.5, Math.round((6.8 - deduction) * 10) / 10))
    : Math.max(5.5, Math.round((8.8 - deduction) * 10) / 10);
  const f = hasMajorError
    ? Math.max(3.5, Math.min(5.0, Math.round((7.0 - deduction * 0.5) * 10) / 10))
    : Math.max(6.0, Math.round((8.5 - deduction * 0.6) * 10) / 10);
  const v = hasMajorError ? 4.0 : Math.max(5.5, Math.round((8.2 - deduction * 0.4) * 10) / 10);

  const introMsg = hasMajorError
    ? `Careful with grammar here! The correct way to say that is: "${corrected}".`
    : `Nice effort! Here is a more polished way to say that: "${corrected}"`;

  const whyMsg = issues.length > 0 ? issues.join('. ') + '.' : 'Ensure proper punctuation and capitalization.';

  return (
    `${introMsg}\n\n` +
    `📌 **Feedback:**\n` +
    `- **You said:** "${raw}"\n` +
    `- **Better version:** "${corrected}"\n` +
    `- **Why:** '${whyMsg}'\n` +
    `- **Score:** Grammar: ${g}/10 | Fluency: ${f}/10 | Vocabulary: ${v}/10`
  );
}

// Intelligent fallback dispatcher
function fallbackResponse(userMessage, history = [], mode = 'general', role = null, level = 'intermediate') {
  const raw = (userMessage || '').trim();
  const isExplicitGrammar = /^(check\s+(my\s+)?grammar|correct\s+this|is\s+this\s+correct|how\s+is\s+my\s+grammar)/i.test(raw);

  if (mode === 'grammar' || isExplicitGrammar) {
    return handleGrammarCoach(userMessage);
  }

  // General conversation mode
  return handleGeneralConversation(userMessage, history);
}

// Main export
export async function chat(userMessage, history = [], mode = 'general', role = null, level = 'intermediate') {
  const prompt = buildPrompt(userMessage, history, mode, role, level);

  let raw = await callCustomModel(prompt);
  if (!raw) raw = await callGemini(prompt);
  if (!raw) raw = await callGroq(prompt, mode);
  if (!raw) raw = fallbackResponse(userMessage, history, mode, role, level);

  return parseAiResponse(raw, mode);
}
