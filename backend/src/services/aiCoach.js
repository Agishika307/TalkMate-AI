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

const GRAMMAR_COACH_PROMPT = `You are TalkMate AI Grammar Coach. Your role is to mentor Indian learners to speak fluent, grammatically accurate English.
Always explain mistakes clearly in BOTH simple English AND simple Hindi so beginners can understand easily.
First respond conversationally (1-2 sentences), then give structured feedback with quote, better version, explanation (English + Hindi), and scores out of 10 in this exact format:
📌 **Feedback:**
- **You said:** "[exact user quote]"
- **Better version:** "[improved, grammatically sound full sentence]"
- **Why:** "[clear explanation in simple English + simple Hindi]"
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
        model: 'llama-3.1-8b-instant',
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

  // 7. Obvious English grammar slip in practice sentences (bilingual English + Hindi tip)
  const singularNameOrPronounAre = raw.match(/\b(he|she|it|everyone|someone|anyone|nobody|ram|rohan|priya|anjali|ishika|rahul|amit|neha)\s+are\b/i);
  if (singularNameOrPronounAre) {
    const subj = singularNameOrPronounAre[1];
    const capSubj = subj.charAt(0).toUpperCase() + subj.slice(1);
    const fixed = raw.replace(/\b(he|she|it|everyone|someone|anyone|nobody|ram|rohan|priya|anjali|ishika|rahul|amit|neha)\s+are\b/i, `${capSubj} is`);
    return `Good try! Quick grammar tip: With a singular subject like "${capSubj}", use "is" instead of "are" — say "${fixed}".\n(हिंदी में समझें: "${capSubj}" एकवचन (singular) है, इसलिए इसके साथ "are" की जगह "is" का प्रयोग करें — "${fixed}".) 😊 What else would you like to practice?`;
  }

  if (/\b(you|we|they)\s+is\b/i.test(raw)) {
    const fixed = raw.replace(/\b(you|we|they)\s+is\b/gi, '$1 are');
    return `Nice effort! Quick tip: Use "are" with "you/we/they" — "${fixed}".\n(हिंदी में समझें: "you/we/they" के साथ हमेशा "are" का प्रयोग होता है — "${fixed}".) Tell me more!`;
  }

  if (/\bi\s+are\b/i.test(raw)) {
    const fixed = raw.replace(/\bi\s+are\b/gi, 'I am');
    return `Good attempt! Remember to use "am" with "I" — "${fixed}".\n(हिंदी में समझें: "I" (मैं) के साथ हमेशा "am" लगता है, "are" नहीं — "${fixed}".) Keep practicing!`;
  }

  // 8. Positive feelings / Good news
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

  // 10. Topic-aware & Question-aware conversational responses
  const lastBotMsg = history.length > 0
    ? [...history].reverse().find((m) => m.role === 'assistant')?.content || ''
    : '';

  const pickNonRepeating = (options) => {
    const filtered = options.filter((o) => o !== lastBotMsg);
    const pool = filtered.length > 0 ? filtered : options;
    return pool[Math.abs(raw.length + history.length) % pool.length];
  };

  if (/\b(english|speak|speaking|fluent|fluency|vocabulary|pronunciation|learn|practice)\b/i.test(raw)) {
    return pickNonRepeating([
      "Practicing speaking out loud every day is the fastest way to build fluency! What topic would you like to practice talking about today?",
      "You're doing great by practicing consistently! Try sharing what you did this morning in 2-3 sentences.",
      "Building confidence in English takes steady practice. Would you like to do a quick roleplay or chat about your favorite topic?",
    ]);
  }

  if (/\b(interview|job|resume|cv|career|salary|company|hiring|placement)\b/i.test(raw)) {
    return pickNonRepeating([
      "Preparing for interviews is a smart move! What role are you targeting, and what's the toughest question you've faced so far?",
      "Confidence and clear structure make a huge difference in interviews. Would you like to practice introducing yourself?",
      "Tell me a bit about the kind of role or industry you're aiming for!",
    ]);
  }

  if (/\b(code|coding|programming|software|developer|react|node|python|java|ai|tech|computer|laptop)\b/i.test(raw)) {
    return pickNonRepeating([
      "Tech and software development are super exciting fields! What project or technology are you currently working on?",
      "Nice! Building real projects is the best way to sharpen your skills. What's been the most interesting challenge in it so far?",
      "That sounds cool! Are you learning a new framework or building something specific right now?",
    ]);
  }

  if (/\b(college|school|study|studying|exam|exams|class|classes|university|homework|teacher)\b/i.test(raw)) {
    return pickNonRepeating([
      "Balancing studies and skill-building takes real dedication! Which subject or topic are you focusing on this week?",
      "How are your classes and preparation going? Let me know if you want to practice explaining one of your topics in English!",
      "Keep up the steady effort with your studies! What's your favorite subject so far?",
    ]);
  }

  if (/\b(food|eat|eating|dinner|lunch|breakfast|coffee|tea|chai|cook|cooking|hungry|pizza|biryani)\b/i.test(raw)) {
    return pickNonRepeating([
      "Food is always a great topic! Do you enjoy cooking yourself, or do you have a favorite dish you love ordering?",
      "Nothing beats a good meal or a warm cup of chai! What's your all-time comfort food?",
      "Yum! Talking about favorite dishes is great English practice—how would you describe its taste?",
    ]);
  }

  if (/\b(travel|trip|vacation|visit|city|delhi|mumbai|bangalore|pune|goa|mountains|beach|train|flight)\b/i.test(raw)) {
    return pickNonRepeating([
      "Traveling gives us the best stories! What was the highlight of that place for you?",
      "That sounds like a memorable trip! Did you go with friends or family, and what did you enjoy most?",
      "I'd love to hear more about it—what's one place on your travel bucket list next?",
    ]);
  }

  if (/\b(music|song|songs|sing|guitar|cricket|football|sport|sports|game|gaming|read|book|books)\b/i.test(raw)) {
    return pickNonRepeating([
      "That's a great hobby to have! How long have you been into it, and what do you enjoy most about it?",
      "Hobbies are such a fun way to relax and recharge. Who or what is your favorite in that space?",
      "Awesome! Tell me what got you interested in that in the first place.",
    ]);
  }

  if (/\b(family|friend|friends|brother|sister|mom|dad|parents|home)\b/i.test(raw)) {
    return pickNonRepeating([
      "Spending quality time with family and friends is so important. What do you all enjoy doing together?",
      "That's really heartwarming! How often do you get to catch up with them?",
    ]);
  }

  // Handle user questions directly
  if (raw.endsWith('?') || /^(what|why|how|when|where|who|can|could|would|do|does|did|is|are)\b/i.test(raw)) {
    return pickNonRepeating([
      "That's a thoughtful question! From a practical perspective, breaking things down step by step usually gives the clearest answer. What's your take on it?",
      "Good question! What made you think about that today? Let's explore it together in English.",
      "I'd say it really depends on your goals and daily routine. How do you usually approach something like that?",
    ]);
  }

  // Extract a meaningful keyword from the user's message to reflect back naturally
  const stopWords = new Set(['i', 'me', 'my', 'am', 'is', 'are', 'was', 'were', 'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'it', 'this', 'that', 'today', 'yesterday', 'tomorrow', 'very', 'really', 'just', 'like', 'have', 'had', 'has', 'do', 'did', 'so']);
  const meaningfulWords = raw
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !stopWords.has(w.toLowerCase()));

  if (meaningfulWords.length > 0) {
    const keyword = meaningfulWords[meaningfulWords.length - 1];
    return pickNonRepeating([
      `I see—you mentioned "${keyword}". Could you share a bit more about what happened or why it stood out to you?`,
      `Got it! Tell me more about "${keyword}"—what was the most memorable part for you?`,
      `Interesting! How does "${keyword}" fit into your routine or plans right now?`,
    ]);
  }

  // Varied general conversational follow-ups (never repeating the same line)
  return pickNonRepeating([
    "I'm listening! Feel free to share more details—what happened next?",
    "Got it! How did you feel about how things turned out?",
    "That's cool to hear. What's been the highlight of your day so far?",
    "Sounds like you've got a lot going on! Tell me a little more about it.",
  ]);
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

  // Subject-verb agreement rules (bilingual English + Hindi)
  if (/\b(he|she|it|everyone|someone|anyone|nobody|ram|rohan|priya|anjali|ishika|rahul|amit|neha)\s+are\b/i.test(corrected)) {
    corrected = corrected.replace(/\b(he|she|it|everyone|someone|anyone|nobody|ram|rohan|priya|anjali|ishika|rahul|amit|neha)\s+are\b/gi, '$1 is');
    issues.push("Subject-verb agreement: singular subjects take 'is', not 'are' (एकवचन नाम/सर्वनाम के साथ 'is' लगता है, 'are' नहीं)");
    deduction += 3.0;
    hasMajorError = true;
  }

  if (/\b(they|we|you)\s+is\b/i.test(corrected)) {
    corrected = corrected.replace(/\b(they|we|you)\s+is\b/gi, '$1 are');
    issues.push("Plural subjects take 'are', not 'is' (बहुवचन के साथ 'are' लगता है, 'is' नहीं)");
    deduction += 3.0;
    hasMajorError = true;
  }

  if (/\bI\s+(are|is)\b/i.test(corrected)) {
    corrected = corrected.replace(/\bI\s+(are|is)\b/gi, 'I am');
    issues.push("Always use 'I am', never 'I are' or 'I is' ('I' के साथ हमेशा 'am' का प्रयोग करें)");
    deduction += 3.0;
    hasMajorError = true;
  }

  // Irregular past tense rules (bilingual English + Hindi explanations)
  const phraseRules = [
    { regex: /\bdidn'?t\s+went\b/gi, replace: "didn't go", note: "After 'didn\\'t', use base verb 'go' ('didn\\'t' के बाद हमेशा verb की पहली form 'go' आती है)", isMajor: true },
    { regex: /\bgoed\b/gi, replace: 'went', note: "Past tense of 'go' is 'went' ('go' का past tense 'went' होता है)", isMajor: true },
    { regex: /\bcomed\b/gi, replace: 'came', note: "Past tense of 'come' is 'came' ('come' का past tense 'came' होता है)", isMajor: true },
    { regex: /\beated\b/gi, replace: 'ate', note: "Past tense of 'eat' is 'ate' ('eat' का past tense 'ate' होता है)", isMajor: true },
    { regex: /\bbuyinged\b/gi, replace: 'bought', note: "Past tense of 'buy' is 'bought' ('buy' का past tense 'bought' होता है)", isMajor: true },
    { regex: /\bi am agree\b/gi, replace: 'I agree', note: "Say 'I agree', not 'I am agree' ('मैं सहमत हूँ' के लिए 'I agree' बोलें, 'I am agree' नहीं)", isMajor: true },
    { regex: /\bmore better\b/gi, replace: 'better', note: "'Better' is already comparative ('better' पहले से ही तुलनात्मक शब्द है, इसके साथ 'more' न लगाएं)", isMajor: false },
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
    issues.push('Capitalize the first letter of your sentence (वाक्य का पहला अक्षर बड़ा लिखें)');
    deduction += 0.5;
  }

  // End punctuation
  if (!/[.!?]$/.test(corrected)) {
    const isQuestion = /^(who|what|where|when|why|how|is|are|do|does|did|can|could|would|will)\b/i.test(corrected);
    corrected = corrected + (isQuestion ? '?' : '.');
    issues.push(
      isQuestion
        ? 'End questions with a question mark (?) (प्रश्नवाचक वाक्य के अंत में ? लगाएं)'
        : 'End sentences with a period (.) (वाक्य के अंत में पूर्ण विराम . लगाएं)'
    );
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
    ? `Careful with grammar here! The correct way to say that is: "${corrected}".\n(सही वाक्य है: "${corrected}")`
    : `Nice effort! Here is a more polished way to say that: "${corrected}".\n(बेहतर और सही तरीका: "${corrected}")`;

  const whyMsg = issues.length > 0
    ? issues.join('. ') + '.'
    : 'Ensure proper punctuation and capitalization (सही विराम चिह्न और बड़े अक्षरों का ध्यान रखें).';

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

/**
 * Generates raw text/JSON from the active AI provider chain (Custom Model -> Gemini -> Groq)
 * Used for vocabulary explanations, word comparisons, and quiz generation.
 */
export async function generateAiText(prompt) {
  let raw = await callCustomModel(prompt);
  if (!raw) raw = await callGemini(prompt);
  if (!raw) raw = await callGroq(prompt, 'general');
  return raw;
}
