// Smart Linguistic & Conversational Engine for TalkMate AI
// Supports General Conversation (natural, friendly dialogue, multi-turn context, Hindi/Hinglish, no unsolicited grading)
// and dedicated Grammar Coach mode (in-depth grammar analysis, explanations, and accurate scores).

const PLURAL_SUBJECTS = new Set([
  'you', 'we', 'they', 'these', 'those', 'people', 'children',
  'men', 'women', 'police', 'both', 'many', 'several', 'few', 'all'
]);

const PROPER_NAMES = [
  'ram', 'shyam', 'sita', 'gita', 'john', 'alex', 'mary', 'peter',
  'david', 'rahul', 'priya', 'amit', 'ishika', 'neha', 'rohit',
  'anita', 'rohan', 'karan', 'ali', 'sarah', 'emma', 'lisa', 'tom'
];

// ─── General Conversation Engine ──────────────────────────────────────────────
function handleGeneralConversation(raw, history = []) {
  const lower = raw.toLowerCase().replace(/^[.,/#!$%^&*;:{}=\-_`~()]+|[.,/#!$%^&*;:{}=\-_`~()]+$/g, '');
  const words = raw.split(/\s+/).filter(Boolean);

  // Extract recent context
  const recentAiMsgs = history.filter(m => m.role === 'ai').map(m => m.content.toLowerCase());
  const recentUserMsgs = history.filter(m => m.role === 'user').map(m => m.content.toLowerCase());
  const lastAi = recentAiMsgs[recentAiMsgs.length - 1] || '';
  const lastUser = recentUserMsgs[recentUserMsgs.length - 1] || '';

  const wasTiredContext = lastAi.includes('busy') || lastAi.includes('tired') || lastUser.includes('tired') || lastUser.includes('thak');
  const wasWorkContext = lastAi.includes('work') || lastAi.includes('office') || lastUser.includes('work') || lastUser.includes('office') || lastUser.includes('meeting') || lastUser.includes('deadline');
  const wasMovieContext = lastAi.includes('movie') || lastAi.includes('watch') || lastUser.includes('movie') || lastUser.includes('film');

  // Check Hindi / Hinglish
  const isHindiOrHinglish = /[\u0900-\u097F]/.test(raw) ||
    /\b(namaste|kaise|kaisi|haal|chal|raha|hai|theek|thik|badhiya|haan|nahi|bohot|bahut|aaj|kal|kya|bhai|yaar|acha|achha|shukriya|dhanyawad|bataye|kuch|kaam|padhai|khana|kaha|apna|apne|thak|thaka|thaki|neend|suno|karo|rahe|batao|chalein|dekhne|samajh|abhi|relax|kar|raha|rahi)\b/i.test(raw);

  if (isHindiOrHinglish) {
    let reply = "Sahi hai! We can talk freely in both Hindi and English. Aur batao, what else is on your mind?";
    if (/\b(namaste|kaise|haal|kaisa)\b/i.test(raw)) {
      reply = "Namaste! Main bilkul theek hoon. Aap bataiye, aaj ka din kaisa chal raha hai?";
    } else if (/\b(thak|tired|neend)\b/i.test(raw)) {
      reply = "Arey, take it easy! Aaj office ya college mein bohot zyada kaam tha kya? Thoda aaram karo.";
    } else if (/\b(kaam|meeting|office|deadline)\b/i.test(raw)) {
      reply = "Samajh sakta hoon, continuous kaam aur meetings se thakan ho hi jaati hai. Kya aaj ka kaam ab complete ho gaya?";
    } else if (/\b(haan|abhi|complete|relax|khatam)\b/i.test(raw) && wasWorkContext) {
      reply = "Phew, that must be a huge relief! Relax karo, have some water or a warm drink. Aaj shaam ko koi movie ya series dekhne ka plan hai?";
    } else if (/\b(movie|series|comedy|netflix|film)\b/i.test(raw)) {
      reply = "Ek achhi comedy movie mind refresh karne ka best tareeka hai! Koi specific movie sochi hai ya koi recommendation chahiye?";
    }

    return {
      content: reply,
      conversational: reply,
      feedback: null,
      scores: null
    };
  }

  // 1. Natural Greetings
  const isGreetingWord = ['hi', 'hello', 'hey', 'greetings', 'howdy'].includes(lower);
  if (isGreetingWord || (/^(hello|hi|hey|good\s+morning|good\s+evening|good\s+afternoon|what'?s\s+up)\b/i.test(raw) && words.length <= 3)) {
    const reply = "Hey! How are you doing today?";
    return { content: reply, conversational: reply, feedback: null, scores: null };
  }

  // 2. How are you / AI inquiry
  if (/how\s+are\s+you|how\s+r\s+u|how'?s\s+it\s+going|how\s+are\s+things/i.test(raw)) {
    const reply = "I'm doing great, thank you for asking! How has your day been going so far?";
    return { content: reply, conversational: reply, feedback: null, scores: null };
  }

  // 3. User feeling tired / exhausted
  if (/\b(tired|exhausted|drained|sleepy|worn\s+out|fatigued)\b/i.test(raw)) {
    const reply = "Oh, did you have a busy day? Take a little break or tell me what kept you so busy!";
    return { content: reply, conversational: reply, feedback: null, scores: null };
  }

  // 4. Follow-up: Work / Office / Busy Day context
  if (/\b(work|office|meetings?|deadlines?|projects?|assignments?|busy|hectic|chores)\b/i.test(raw)) {
    const reply = (wasTiredContext || wasWorkContext)
      ? "Dealing with back-to-back work and meetings can really drain your energy! Are you done for the day, or do you still have more to wrap up?"
      : "Sounds like a packed schedule! How is everything progressing with your work and projects?";
    return { content: reply, conversational: reply, feedback: null, scores: null };
  }

  // 5. Follow-up: Finishing up / Relaxing
  if (/\b(finally|relaxing|done|finished|completed|free\s+now|resting)\b/i.test(raw)) {
    const reply = "Phew, that must be a big relief! Make sure to take time to unwind this evening. Are you planning to watch a movie, listen to music, or just rest?";
    return { content: reply, conversational: reply, feedback: null, scores: null };
  }

  // 6. Follow-up: Movies / Entertainment / Shows
  if (/\b(movie|comedy|film|netflix|show|series|watch|cinema|youtube)\b/i.test(raw)) {
    const reply = "A good comedy or movie is the perfect way to recharge after a hectic day! Do you have a favorite movie in mind, or would you like a recommendation?";
    return { content: reply, conversational: reply, feedback: null, scores: null };
  }

  // 7. Positive feelings / Good news
  if (/\b(good|great|awesome|happy|wonderful|fantastic|fine|well)\b/i.test(raw) && words.length <= 4) {
    const reply = wasTiredContext
      ? "Glad to hear that you are managing well despite the busy day! What do you like to do to unwind?"
      : "That's wonderful to hear! What kind of exciting things are you working on or planning today?";
    return { content: reply, conversational: reply, feedback: null, scores: null };
  }

  // 8. Short Conversational Affirmations / Negations (Do NOT punish or say 'speak in complete sentence')
  if (['yes', 'yeah', 'yep', 'yup', 'sure', 'certainly', 'definitely'].includes(lower)) {
    const reply = wasWorkContext
      ? "Glad you made it through! Now you can fully relax. What do you like to do to unwind after work?"
      : (wasMovieContext
        ? "Awesome! Classic comedies like 'The Hangover', '3 Idiots', or lighthearted sitcoms like 'Friends' are great picks. What genre do you enjoy most?"
        : "Awesome! Tell me more about it.");
    return { content: reply, conversational: reply, feedback: null, scores: null };
  }

  if (['no', 'nope', 'nah', 'not really', 'nothing', 'not much'].includes(lower)) {
    const reply = "No worries at all! We can chat about whatever you feel like. What's one of your favorite hobbies or interests?";
    return { content: reply, conversational: reply, feedback: null, scores: null };
  }

  if (['thanks', 'thank you', 'thx'].includes(lower)) {
    const reply = "You're very welcome! I'm always right here whenever you want to chat.";
    return { content: reply, conversational: reply, feedback: null, scores: null };
  }

  // 9. Identity & Capabilities
  if (/who\s+are\s+you|what\s+is\s+your\s+name|what\s+can\s+you\s+do/i.test(raw)) {
    const reply = "I'm TalkMate AI, your friendly conversation partner! We can chat naturally about your day, hobbies, work, or practice speaking in English and Hinglish together. What's on your mind?";
    return { content: reply, conversational: reply, feedback: null, scores: null };
  }

  // 10. Default conversational response (maintaining context)
  const defaultReply = "That's really interesting! Tell me more about that—how was your experience with it?";
  return { content: defaultReply, conversational: defaultReply, feedback: null, scores: null };
}

// ─── Grammar Coach Engine ─────────────────────────────────────────────────────
function handleGrammarCoach(raw) {
  const lower = raw.toLowerCase().replace(/^[.,/#!$%^&*;:{}=\-_`~()]+|[.,/#!$%^&*;:{}=\-_`~()]+$/g, '');
  const words = raw.split(/\s+/).filter(Boolean);

  // 1. Empty or whitespace
  if (!raw || words.length === 0) {
    return {
      content: 'I did not catch that. Could you please say or type that again?',
      conversational: 'I did not catch that. Could you please say or type that again?',
      feedback: {
        original: raw || '(silence)',
        corrected: 'Hello! I am ready to practice speaking with you.',
        explanation: 'No speech input detected. Speak clearly into the microphone or type your message.'
      },
      scores: { grammar: 1.0, fluency: 1.0, vocabulary: 1.0, confidence: 1.0, overall: 1.0 }
    };
  }

  // 2. Gibberish / random keys
  const isVowelless = !/[aeiouy]/i.test(lower) && lower.length > 2;
  const isRepeatedChars = /(.)\1{2,}/i.test(lower);
  const isConsonantCluster = /[bcdfghjklmnpqrstvwxz]{4,}/i.test(lower);

  if (isVowelless || isRepeatedChars || isConsonantCluster) {
    return {
      content: `I couldn't recognize "${raw}" as valid English. What would you like to talk about today?`,
      conversational: `I couldn't recognize "${raw}" as English words. Let's try saying a greeting or practicing a sentence!`,
      feedback: {
        original: raw,
        corrected: 'Hello, I want to practice speaking English.',
        explanation: `"${raw}" appears to be random characters or an unrecognized word. Please use valid English vocabulary.`
      },
      scores: { grammar: 2.0, fluency: 2.0, vocabulary: 2.0, confidence: 2.5, overall: 2.0 }
    };
  }

  let cleanedRaw = raw.replace(/^[\s\-_.,!?:;"'()]+|[\s\-_.,!?:;"'()]+$/g, '').trim();
  if (!cleanedRaw) {
    return {
      content: 'I did not catch that. Could you please say or type that again?',
      conversational: 'I did not catch that. Could you please say or type that again?',
      feedback: {
        original: raw || '(silence)',
        corrected: 'Hello! I am ready to practice speaking with you.',
        explanation: 'No speech input detected. Speak clearly into the microphone or type your message.'
      },
      scores: { grammar: 1.0, fluency: 1.0, vocabulary: 1.0, confidence: 1.0, overall: 1.0 }
    };
  }

  let corrected = cleanedRaw;
  const issues = [];
  let deduction = 0;
  let hasMajorError = false;

  // Check ALL CAPS input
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

  // Subject-Verb Agreement: Singular subjects taking 'are' -> 'is'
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

  // Double past tense / irregular past tense
  const pastTenseRules = [
    { regex: /\bdidn'?t\s+went\b/gi, replace: "didn't go", note: "After 'didn\\'t', use the base verb 'go', not 'went'", isMajor: true },
    { regex: /\bgoed\b/gi, replace: 'went', note: "The past tense of 'go' is 'went', not 'goed'", isMajor: true },
    { regex: /\bcomed\b/gi, replace: 'came', note: "The past tense of 'come' is 'came', not 'comed'", isMajor: true },
    { regex: /\beated\b/gi, replace: 'ate', note: "The past tense of 'eat' is 'ate', not 'eated'", isMajor: true },
    { regex: /\bbuyinged\b/gi, replace: 'bought', note: "Past tense of 'buy' is 'bought'", isMajor: true },
    { regex: /\bi am agree\b/gi, replace: 'I agree', note: "Say 'I agree', not 'I am agree'", isMajor: true },
    { regex: /\bmore better\b/gi, replace: 'better', note: "'Better' is already comparative", isMajor: false },
  ];

  for (const p of pastTenseRules) {
    if (p.regex.test(corrected)) {
      corrected = corrected.replace(p.regex, p.replace);
      issues.push(p.note);
      deduction += p.isMajor ? 3.0 : 1.0;
      if (p.isMajor) hasMajorError = true;
    }
  }

  // Capitalize first letter of sentence
  if (/^[a-z]/.test(corrected)) {
    corrected = corrected.charAt(0).toUpperCase() + corrected.slice(1);
    issues.push('Capitalize the first letter of your sentence');
    deduction += 0.5;
  }

  // Add ending punctuation
  if (!/[.!?]$/.test(corrected)) {
    const isQuestion = /^(who|what|where|when|why|how|is|are|do|does|did|can|could|would|will)\b/i.test(corrected);
    corrected = corrected + (isQuestion ? '?' : '.');
    issues.push(isQuestion ? 'End questions with a question mark (?)' : 'End sentences with a period (.)');
    deduction += 0.5;
  }

  // Generate scores and feedback
  if (issues.length > 0) {
    const g = hasMajorError
      ? Math.max(3.0, Math.min(4.5, Math.round((6.8 - deduction) * 10) / 10))
      : Math.max(5.5, Math.round((8.8 - deduction) * 10) / 10);
    const f = hasMajorError
      ? Math.max(3.5, Math.min(5.0, Math.round((7.0 - deduction * 0.5) * 10) / 10))
      : Math.max(6.0, Math.round((8.5 - deduction * 0.6) * 10) / 10);
    const v = hasMajorError ? 4.0 : Math.max(5.5, Math.round((8.2 - deduction * 0.4) * 10) / 10);
    const overall = Math.round(((g + f + v) / 3) * 10) / 10;

    const conversationalMsg = hasMajorError
      ? `Careful with grammar here! The correct way to say that is: "${corrected}". Let's practice saying that together!`
      : `Nice effort! Here is a more polished way to say that: "${corrected}"`;

    return {
      content: conversationalMsg,
      conversational: conversationalMsg,
      feedback: {
        original: raw,
        corrected,
        explanation: issues.join('. ') + '.'
      },
      scores: { grammar: g, fluency: f, vocabulary: v, confidence: hasMajorError ? 4.5 : 6.5, overall }
    };
  }

  // Well-formed sentence
  return {
    content: `Great job expressing that clearly! "${raw}" is grammatically sound. What else would you like to discuss?`,
    conversational: `Great job expressing that clearly! Keep up the momentum. What else would you like to talk about?`,
    feedback: {
      original: raw,
      corrected: raw,
      explanation: 'Your sentence structure and grammar are solid! Try adding descriptive vocabulary or connective phrases to sound even more fluent.'
    },
    scores: { grammar: 9.0, fluency: 8.8, vocabulary: 8.5, confidence: 9.0, overall: 8.8 }
  };
}

// ─── Main Export ──────────────────────────────────────────────────────────────
export function evaluateSpeechInput(message, history = [], mode = 'general') {
  const raw = (message || '').trim();
  const isExplicitGrammar = /^(check\s+(my\s+)?grammar|correct\s+this|is\s+this\s+correct|how\s+is\s+my\s+grammar)/i.test(raw);

  if (mode === 'grammar' || isExplicitGrammar) {
    return handleGrammarCoach(raw);
  }

  return handleGeneralConversation(raw, history);
}
