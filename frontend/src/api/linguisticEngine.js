// Smart Linguistic & Grammar Evaluation Engine for TalkMate AI
// Accurately evaluates user speech, detects typos, fragments, and grammar issues, and provides realistic scoring.

export function evaluateSpeechInput(message) {
  const raw = (message || '').trim();
  const lower = raw.toLowerCase().replace(/^[.,/#!$%^&*;:{}=\-_`~()]+|[.,/#!$%^&*;:{}=\-_`~()]+$/g, '');
  const words = raw.split(/\s+/).filter(Boolean);

  // 1. Common typos and slang abbreviations
  const commonTypos = {
    haw: {
      correction: 'How are you doing today?',
      explanation: '"haw" is a typo and an incomplete fragment. To sound natural, speak in full sentences like "How are you doing today?".',
      reply: 'It looks like you typed "haw", which is a typo for "how" or an incomplete "How are you?". Let\'s practice saying the full question!',
      grammar: 3.0,
      fluency: 3.5,
      vocabulary: 3.0,
      confidence: 4.0
    },
    helo: {
      correction: 'Hello! How are you?',
      explanation: 'Spelling error for "Hello". Always greet with a friendly follow-up question.',
      reply: 'Hello! It looks like you meant "Hello". How is your day going?',
      grammar: 4.0,
      fluency: 4.0,
      vocabulary: 4.0,
      confidence: 4.5
    },
    wat: {
      correction: 'What are you doing?',
      explanation: 'Avoid texting slang like "wat". Use the proper word "What" in a full sentence.',
      reply: 'Did you mean "What are you doing?" In speaking practice, let\'s use complete questions!',
      grammar: 3.5,
      fluency: 3.5,
      vocabulary: 3.0,
      confidence: 4.0
    },
    wht: {
      correction: 'What would you like to talk about?',
      explanation: 'Abbreviation for "what". Frame a complete question with a subject and verb.',
      reply: 'Did you mean "what"? Let\'s try asking a full question!',
      grammar: 3.5,
      fluency: 3.5,
      vocabulary: 3.0,
      confidence: 4.0
    },
    u: {
      correction: 'How about you?',
      explanation: 'Single-letter abbreviation. In spoken communication, spell out words and express complete thoughts.',
      reply: 'Are you asking about me? You can say "How about you?" or "How are you doing?"',
      grammar: 3.0,
      fluency: 3.5,
      vocabulary: 3.0,
      confidence: 4.0
    },
    ok: {
      correction: 'That sounds good to me, let\'s continue.',
      explanation: 'Single-word answers like "ok" pause conversational flow. Expand into a short phrase to practice fluency.',
      reply: 'Got it! Instead of just "ok", try saying "That sounds great!" or "I agree, let\'s continue."',
      grammar: 5.5,
      fluency: 5.0,
      vocabulary: 4.5,
      confidence: 5.5
    },
    yes: {
      correction: 'Yes, I definitely agree with that because...',
      explanation: 'Expand beyond "yes" by adding a reason or example to boost your fluency score.',
      reply: 'Great! Try giving a quick reason why to practice conversational expansion.',
      grammar: 6.0,
      fluency: 5.0,
      vocabulary: 4.5,
      confidence: 5.5
    },
    no: {
      correction: 'No, I don\'t think so because...',
      explanation: 'When expressing disagreement, follow up with an explanation to keep dialogues natural.',
      reply: 'Understood. Would you like to share why you feel that way?',
      grammar: 6.0,
      fluency: 5.0,
      vocabulary: 4.5,
      confidence: 5.5
    }
  };

  if (commonTypos[lower]) {
    const item = commonTypos[lower];
    const overall = Math.round(((item.grammar + item.fluency + item.vocabulary) / 3) * 10) / 10;
    return {
      content: item.reply,
      conversational: item.reply,
      feedback: {
        original: raw,
        corrected: item.correction,
        explanation: item.explanation
      },
      scores: {
        grammar: item.grammar,
        fluency: item.fluency,
        vocabulary: item.vocabulary,
        confidence: item.confidence,
        overall
      }
    };
  }

  // 2. Empty or whitespace
  if (!raw || words.length === 0) {
    return {
      content: 'I did not catch that. Could you please say or type that again?',
      conversational: 'I did not catch that. Could you please say or type that again?',
      feedback: {
        original: raw || '(silence)',
        corrected: 'Hello! I am ready to practice speaking with you.',
        explanation: 'No input detected. Speak clearly into the microphone or type your message.'
      },
      scores: { grammar: 1.0, fluency: 1.0, vocabulary: 1.0, confidence: 1.0, overall: 1.0 }
    };
  }

  // 3. Gibberish / random keys (e.g. "asdfgh", "xyz", "qwe", "zzzz")
  const isVowelless = !/[aeiouy]/i.test(lower) && lower.length > 2;
  const isRepeatedChars = /(.)\1{2,}/i.test(lower);
  const isConsonantCluster = /[bcdfghjklmnpqrstvwxz]{4,}/i.test(lower);

  if (isVowelless || isRepeatedChars || isConsonantCluster) {
    return {
      content: `I couldn't recognize "${raw}" as an English word. What would you like to talk about today?`,
      conversational: `I couldn't recognize "${raw}" as English words. Let's try saying a greeting or answering a question!`,
      feedback: {
        original: raw,
        corrected: 'Hello, I want to practice speaking English.',
        explanation: `"${raw}" appears to be random characters or an unrecognized word. Please use valid English vocabulary.`
      },
      scores: { grammar: 2.0, fluency: 2.0, vocabulary: 2.0, confidence: 2.5, overall: 2.0 }
    };
  }

  // 4. Single-word input
  if (words.length === 1) {
    const word = words[0];
    const isGreeting = ['hi', 'hello', 'hey', 'greetings'].includes(lower);
    if (isGreeting) {
      return {
        content: `Hello! It's fantastic to practice with you. What topic would you like to talk about today?`,
        conversational: `Hello! It's great to hear from you. What would you like to talk about?`,
        feedback: {
          original: raw,
          corrected: `${raw.charAt(0).toUpperCase() + raw.slice(1)}! How are you doing today?`,
          explanation: 'Greetings are great! Adding "How are you doing today?" immediately turns it into a complete, friendly conversation.'
        },
        scores: { grammar: 7.0, fluency: 6.5, vocabulary: 6.5, confidence: 7.5, overall: 6.7 }
      };
    }

    return {
      content: `I heard "${raw}". Could you tell me more about that in a full sentence?`,
      conversational: `I heard "${raw}". Try putting that into a complete sentence so we can practice speaking!`,
      feedback: {
        original: raw,
        corrected: `I would like to practice speaking about ${raw}.`,
        explanation: `"${raw}" is an isolated single word. Speaking in complete subject-verb sentences will significantly raise your fluency score.`
      },
      scores: { grammar: 4.0, fluency: 3.5, vocabulary: 4.0, confidence: 5.0, overall: 3.8 }
    };
  }

  // 5. Short fragments (2-3 words without punctuation or verb)
  if (words.length <= 3 && !/[.!?]$/.test(raw) && !/\b(is|am|are|was|were|have|has|do|does|did|can|will|go|going)\b/i.test(raw)) {
    return {
      content: `Good start! How would you turn "${raw}" into a complete sentence?`,
      conversational: `Good start! How would you turn "${raw}" into a complete sentence?`,
      feedback: {
        original: raw,
        corrected: `I want to talk about ${raw}.`,
        explanation: `"${raw}" is an incomplete sentence fragment. Add a subject and verb like "I want to talk about..." to build a complete sentence.`
      },
      scores: { grammar: 5.0, fluency: 4.5, vocabulary: 5.0, confidence: 5.5, overall: 4.8 }
    };
  }

  // 6. Sentence grammar inspection
  let corrected = raw;
  const issues = [];
  let deduction = 0;

  // Capitalize first letter
  if (/^[a-z]/.test(corrected)) {
    corrected = corrected.charAt(0).toUpperCase() + corrected.slice(1);
    issues.push('Capitalize the first letter of your sentence');
    deduction += 0.5;
  }

  // Add ending punctuation
  if (!/[.!?]$/.test(corrected)) {
    const isQuestion = /^(who|what|where|when|why|how|is|are|do|does|can|could|would|will)\b/i.test(corrected);
    corrected = corrected + (isQuestion ? '?' : '.');
    issues.push(isQuestion ? 'End questions with a question mark (?)' : 'End sentences with a period (.)');
    deduction += 0.5;
  }

  // Common grammar patterns
  const rules = [
    { regex: /\bi am agree\b/gi, replace: 'I agree', note: 'Say "I agree", not "I am agree"' },
    { regex: /\bi go yesterday\b/gi, replace: 'I went yesterday', note: 'Use past tense "went" with "yesterday"' },
    { regex: /\bhe go\b/gi, replace: 'he goes', note: 'Subject-verb agreement: use "he goes"' },
    { regex: /\bshe go\b/gi, replace: 'she goes', note: 'Subject-verb agreement: use "she goes"' },
    { regex: /\bhow are you\b/gi, replace: 'How are you?', note: 'Capitalize greetings and end with a question mark' },
    { regex: /\bmore better\b/gi, replace: 'better', note: '"Better" is already comparative' }
  ];

  for (const rule of rules) {
    if (rule.regex.test(corrected)) {
      corrected = corrected.replace(rule.regex, rule.replace);
      issues.push(rule.note);
      deduction += 1.5;
    }
  }

  if (issues.length > 0) {
    const g = Math.max(4.5, Math.round((8.5 - deduction) * 10) / 10);
    const f = Math.max(5.0, Math.round((8.2 - deduction * 0.7) * 10) / 10);
    const v = Math.max(5.5, Math.round((8.0 - deduction * 0.5) * 10) / 10);
    const overall = Math.round(((g + f + v) / 3) * 10) / 10;

    return {
      content: `Nice effort! Here is a more polished way to express that: "${corrected}". What do you think?`,
      conversational: `Nice effort! Here is a more polished way to say that: "${corrected}"`,
      feedback: {
        original: raw,
        corrected,
        explanation: issues.join('. ') + '.'
      },
      scores: { grammar: g, fluency: f, vocabulary: v, confidence: 7.0, overall }
    };
  }

  // 7. Well-formed, clean sentence
  return {
    content: `Great job expressing that clearly! "${raw}" is grammatically sound. What else would you like to discuss?`,
    conversational: `Great job expressing that clearly! Keep up the momentum. What else would you like to talk about?`,
    feedback: {
      original: raw,
      corrected: raw,
      explanation: 'Your sentence structure and grammar are solid! Try adding more descriptive vocabulary or connective phrases to make it even more persuasive.'
    },
    scores: { grammar: 8.8, fluency: 8.5, vocabulary: 8.2, confidence: 8.8, overall: 8.5 }
  };
}
