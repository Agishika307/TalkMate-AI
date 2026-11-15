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
  const issues = [];
  let deduction = 0;
  let hasMajorError = false;

  // Check ALL CAPS input (e.g. "HE MY IS.")
  const isAllCaps = raw === raw.toUpperCase() && /[A-Z]/.test(raw) && words.length > 1;
  if (isAllCaps) {
    corrected = corrected.charAt(0).toUpperCase() + corrected.slice(1).toLowerCase();
    issues.push("Avoid typing in ALL CAPS in spoken and written practice");
    deduction += 0.5;
  }

  // Fragment / Nonsense Syntax Detection
  // 1. Jumbled pronoun and possessive fragments (e.g. "he my is", "she me are", "they my are")
  if (/\b(he|she|it|they|we|i|you)\s+my\s+(is|are|am|was|were)\b/i.test(corrected)) {
    corrected = corrected.replace(/\b(he|she|it)\s+my\s+is\b/gi, '$1 is mine');
    corrected = corrected.replace(/\b(they|we|you)\s+my\s+are\b/gi, '$1 are mine');
    issues.push(`'${raw.trim()}' is a jumbled phrase with incorrect word order. Say 'He is mine' or 'He is my friend'`);
    deduction += 5.0;
    hasMajorError = true;
  } else if (/\b(my|your|his|her|our|their)\s+(is|are|am|was|were|has|have|had)\b/i.test(corrected)) {
    // Possessive determiner immediately before verb without head noun
    issues.push("A possessive determiner like 'my' cannot immediately precede a verb. Use a noun (e.g. 'my friend is...') or a possessive pronoun like 'mine'");
    deduction += 4.5;
    hasMajorError = true;
  } else if (words.length <= 3 && /\b(is|are|am|was|were)\b[.?!]*$/i.test(raw.trim()) && !/^(yes|no|so)\b/i.test(raw.trim())) {
    // Dangling copula in short phrase without predicate (e.g. "He is.", "He my is.")
    issues.push("Incomplete sentence: a linking verb needs a predicate noun or adjective (e.g. 'He is here' or 'He is my friend')");
    deduction += 4.0;
    hasMajorError = true;
  }

  const PLURAL_SUBJECTS = new Set([
    'you', 'we', 'they', 'these', 'those', 'people', 'children',
    'men', 'women', 'police', 'both', 'many', 'several', 'few', 'all'
  ]);

  const PROPER_NAMES = [
    'ram', 'shyam', 'sita', 'gita', 'john', 'alex', 'mary', 'peter',
    'david', 'rahul', 'priya', 'amit', 'ishika', 'neha', 'rohit',
    'anita', 'rohan', 'karan', 'ali', 'sarah', 'emma', 'lisa', 'tom'
  ];

  // Capitalize proper names
  for (const name of PROPER_NAMES) {
    const re = new RegExp(`\\b${name}\\b`, 'gi');
    if (re.test(corrected)) {
      const proper = name.charAt(0).toUpperCase() + name.slice(1);
      corrected = corrected.replace(re, proper);
      issues.push(`Capitalize proper names like '${proper}'`);
      deduction += 0.5;
    }
  }

  // Capitalize pronoun 'I'
  if (/\bi\b/.test(corrected)) {
    corrected = corrected.replace(/\bi\b/g, 'I');
    issues.push("The pronoun 'I' must always be capitalized");
    deduction += 0.5;
  }

  // Singular subjects taking 'are' -> 'is' (e.g. Ram are, he are, she are)
  const areMatch = corrected.match(/\b([A-Za-z]+)\s+are\b/i);
  if (areMatch) {
    const subj = areMatch[1];
    const sLower = subj.toLowerCase();
    const isPluralWord = PLURAL_SUBJECTS.has(sLower) || (sLower.endsWith('s') && !sLower.endsWith('ss'));
    if (!isPluralWord) {
      corrected = corrected.replace(new RegExp(`\\b${subj}\\s+are\\b`, 'gi'), `${subj} is`);
      issues.push(`Subject-verb agreement: '${subj}' is singular, so use 'is' instead of 'are'`);
      deduction += 3.0;
      hasMajorError = true;
    }
  }

  // 'I are' / 'I is' -> 'I am'
  if (/\bI\s+(are|is)\b/i.test(corrected)) {
    corrected = corrected.replace(/\bI\s+(are|is)\b/gi, 'I am');
    issues.push("Always use 'I am', never 'I are' or 'I is'");
    deduction += 3.0;
    hasMajorError = true;
  }

  // Plural subjects with 'is' -> 'are'
  corrected = corrected.replace(/\b(they|we|you|these|those)\s+is\b/gi, (m, subj) => {
    issues.push(`Plural subject-verb agreement: '${subj}' takes 'are', not 'is'`);
    deduction += 3.0;
    hasMajorError = true;
    return `${subj} are`;
  });

  // Singular subjects taking 'have' -> 'has'
  const haveMatch = corrected.match(/\b([A-Za-z]+)\s+have\b/i);
  if (haveMatch) {
    const subj = haveMatch[1];
    const sLower = subj.toLowerCase();
    const isAllowedHave = ['i', 'you', 'we', 'they'].includes(sLower) || PLURAL_SUBJECTS.has(sLower) || (sLower.endsWith('s') && !sLower.endsWith('ss'));
    if (!isAllowedHave) {
      corrected = corrected.replace(new RegExp(`\\b${subj}\\s+have\\b`, 'gi'), `${subj} has`);
      issues.push(`Subject-verb agreement: '${subj}' is singular and takes 'has', not 'have'`);
      deduction += 3.0;
      hasMajorError = true;
    }
  }

  // Singular subjects with don't -> doesn't
  const dontMatch = corrected.match(/\b([A-Za-z]+)\s+don'?t\b/i);
  if (dontMatch) {
    const subj = dontMatch[1];
    const sLower = subj.toLowerCase();
    const isAllowedDont = ['i', 'you', 'we', 'they'].includes(sLower) || PLURAL_SUBJECTS.has(sLower) || (sLower.endsWith('s') && !sLower.endsWith('ss'));
    if (!isAllowedDont) {
      corrected = corrected.replace(new RegExp(`\\b${subj}\\s+don'?t\\b`, 'gi'), `${subj} doesn't`);
      issues.push(`Use 'doesn\\'t' with third-person singular '${subj}', not 'don\\'t'`);
      deduction += 3.0;
      hasMajorError = true;
    }
  }

  // Typo / fragment predicate: [is/are/was] ad -> sad
  if (/\b(is|am|was|are)\s+ad\b/i.test(corrected)) {
    corrected = corrected.replace(/\b(is|am|was|are)\s+ad\b/gi, '$1 sad');
    issues.push(`'ad' is not an adjective. Did you mean 'sad', 'mad', or 'bad'?`);
    deduction += 2.5;
    hasMajorError = true;
  }

  // Past tense / phrasing rules
  const phraseRules = [
    { regex: /\bdidn'?t\s+went\b/gi, replace: "didn't go", note: "After 'didn\\'t', use base verb 'go'", isMajor: true },
    { regex: /\bgoed\b/gi, replace: 'went', note: "Past tense of 'go' is 'went'", isMajor: true },
    { regex: /\bcomed\b/gi, replace: 'came', note: "Past tense of 'come' is 'came'", isMajor: true },
    { regex: /\beated\b/gi, replace: 'ate', note: "Past tense of 'eat' is 'ate'", isMajor: true },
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

  // First letter capitalize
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

// Main export
export async function chat(userMessage, history = [], mode = 'general', role = null, level = 'intermediate') {
  const prompt = buildPrompt(userMessage, history, mode, role, level);

  let raw = await callCustomModel(prompt);
  if (!raw) raw = await callGemini(prompt);
  if (!raw) raw = await callGroq(prompt);
  if (!raw) raw = fallbackResponse(userMessage);

  return parseAiResponse(raw);
}
