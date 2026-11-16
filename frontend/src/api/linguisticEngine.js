// Smart Linguistic & Grammar Evaluation Engine for TalkMate AI
// Accurately evaluates speech input, detects typos, fragments, slang, and grammar issues, and provides realistic scoring.

const PLURAL_SUBJECTS = new Set([
  'you', 'we', 'they', 'these', 'those', 'people', 'children',
  'men', 'women', 'police', 'both', 'many', 'several', 'few', 'all'
]);

const PROPER_NAMES = [
  'ram', 'shyam', 'sita', 'gita', 'john', 'alex', 'mary', 'peter',
  'david', 'rahul', 'priya', 'amit', 'ishika', 'neha', 'rohit',
  'anita', 'rohan', 'karan', 'ali', 'sarah', 'emma', 'lisa', 'tom'
];

export function evaluateSpeechInput(message) {
  const raw = (message || '').trim();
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

  // 2. Common single-word typos and texting abbreviations
  const commonTypos = {
    haw: {
      correction: 'How are you doing today?',
      explanation: '"haw" is an incomplete typo for "how". In speaking practice, express complete questions like "How are you doing today?".',
      reply: 'It looks like you typed "haw", which is a typo for "how" or an incomplete "How are you?". Let\'s practice saying the full sentence!',
      grammar: 3.0, fluency: 3.5, vocabulary: 3.0, confidence: 4.0
    },
    helo: {
      correction: 'Hello! How are you?',
      explanation: 'Spelling error for "Hello". Always follow a greeting with a friendly question.',
      reply: 'Hello! It looks like you meant "Hello". How is your day going?',
      grammar: 4.0, fluency: 4.0, vocabulary: 4.0, confidence: 4.5
    },
    wat: {
      correction: 'What are you doing?',
      explanation: 'Avoid texting slang like "wat". Use the proper word "What" in a full question.',
      reply: 'Did you mean "What are you doing?" In speaking practice, let\'s frame complete questions!',
      grammar: 3.0, fluency: 3.5, vocabulary: 3.0, confidence: 4.0
    },
    wht: {
      correction: 'What would you like to talk about?',
      explanation: 'Abbreviation for "what". Frame a complete question with a subject and verb.',
      reply: 'Did you mean "what"? Let\'s try asking a full question!',
      grammar: 3.0, fluency: 3.5, vocabulary: 3.0, confidence: 4.0
    },
    u: {
      correction: 'How about you?',
      explanation: 'Single-letter abbreviation. In spoken communication, spell out words and express complete thoughts.',
      reply: 'Are you asking about me? You can say "How about you?" or "How are you doing?"',
      grammar: 3.0, fluency: 3.5, vocabulary: 3.0, confidence: 4.0
    },
    ok: {
      correction: 'That sounds good to me, let\'s continue.',
      explanation: 'Single-word answers like "ok" pause conversational flow. Expand into a short phrase to practice fluency.',
      reply: 'Got it! Instead of just "ok", try saying "That sounds great!" or "I agree, let\'s continue."',
      grammar: 5.5, fluency: 5.0, vocabulary: 4.5, confidence: 5.5
    },
    yes: {
      correction: 'Yes, I definitely agree with that because...',
      explanation: 'Expand beyond "yes" by adding a reason or example to boost your fluency score.',
      reply: 'Great! Try giving a quick reason why to practice conversational expansion.',
      grammar: 6.0, fluency: 5.0, vocabulary: 4.5, confidence: 5.5
    },
    no: {
      correction: 'No, I don\'t think so because...',
      explanation: 'When expressing disagreement, follow up with an explanation to keep dialogues natural.',
      reply: 'Understood. Would you like to share why you feel that way?',
      grammar: 6.0, fluency: 5.0, vocabulary: 4.5, confidence: 5.5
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

  // 3. Gibberish / random keys (e.g. "asdfgh", "xyz", "qwe", "zzzz")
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

  // 4. Single-word input
  if (words.length === 1) {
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
      scores: { grammar: 3.5, fluency: 3.0, vocabulary: 3.5, confidence: 4.5, overall: 3.3 }
    };
  }

  // 5. Advanced Linguistic & Grammar Inspection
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

  // 5a. Replace texting slang & shorthand inside sentences
  const slangReplacements = [
    { regex: /\bu\b/gi, replace: 'you', note: "Replace texting slang 'u' with 'you'" },
    { regex: /\bur\b/gi, replace: 'your', note: "Spell out 'your' instead of 'ur'" },
    { regex: /\br\b/gi, replace: 'are', note: "Spell out 'are' instead of single letter 'r'" },
    { regex: /\bwht\b|\bwat\b/gi, replace: 'what', note: "Use the proper word 'what'" },
    { regex: /\bhaw\b/gi, replace: 'how', note: "Use 'how' instead of typo 'haw'" },
    { regex: /\bgud\b/gi, replace: 'good', note: "Spell out 'good' instead of 'gud'" },
    { regex: /\bdnt\b/gi, replace: "don't", note: "Use proper contraction 'don't'" },
    { regex: /\bwnt\b/gi, replace: 'want', note: "Use 'want' instead of 'wnt'" },
    { regex: /\b(bcoz|coz)\b/gi, replace: 'because', note: "Use the complete word 'because'" },
    { regex: /\b(pls|plz)\b/gi, replace: 'please', note: "Spell out 'please'" },
    { regex: /\b(thx|thanx)\b/gi, replace: 'thanks', note: "Spell out 'thanks'" },
    { regex: /\bwrk\b/gi, replace: 'work', note: "Spell out 'work'" },
    { regex: /\bkno\b/gi, replace: 'know', note: "Spell out 'know'" },
    { regex: /\blyk\b/gi, replace: 'like', note: "Spell out 'like'" },
    { regex: /\btym\b/gi, replace: 'time', note: "Spell out 'time'" },
    { regex: /\bppl\b/gi, replace: 'people', note: "Spell out 'people'" },
    { regex: /\bbro\b/gi, replace: 'brother', note: "Use 'brother' in formal speaking" },
    { regex: /\bteh\b/gi, replace: 'the', note: "Typo: use 'the' instead of 'teh'" },
    { regex: /\bsry\b/gi, replace: 'sorry', note: "Spell out 'sorry'" },
    { regex: /\bokk?\b/gi, replace: 'okay', note: "Use 'okay' instead of 'ok'" },
  ];

  for (const s of slangReplacements) {
    if (s.regex.test(corrected)) {
      corrected = corrected.replace(s.regex, s.replace);
      issues.push(s.note);
      deduction += 1.0;
    }
  }

  // 5b. Proper Noun & Name Capitalization
  for (const name of PROPER_NAMES) {
    const re = new RegExp(`\\b${name}\\b`, 'gi');
    if (re.test(corrected)) {
      const proper = name.charAt(0).toUpperCase() + name.slice(1);
      corrected = corrected.replace(re, proper);
      issues.push(`Capitalize proper names like '${proper}'`);
      deduction += 0.5;
    }
  }
  // Capitalize countries & languages
  const places = ['india', 'america', 'delhi', 'mumbai', 'english', 'hindi', 'usa'];
  for (const p of places) {
    const re = new RegExp(`\\b${p}\\b`, 'gi');
    if (re.test(corrected)) {
      const proper = p === 'usa' ? 'USA' : p.charAt(0).toUpperCase() + p.slice(1);
      corrected = corrected.replace(re, proper);
      issues.push(`Capitalize '${proper}'`);
      deduction += 0.5;
    }
  }
  // Pronoun 'I'
  if (/\bi\b/.test(corrected)) {
    corrected = corrected.replace(/\bi\b/g, 'I');
    issues.push("The pronoun 'I' must always be capitalized");
    deduction += 0.5;
  }

  // 5c. Subject-Verb Agreement: Singular subjects taking 'are' -> change to 'is'
  // Catches: "Ram are", "John are", "he are", "she are", "it are", "my friend are", etc.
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

  // Subject-verb agreement: 'I are' / 'I is' -> 'I am'
  if (/\bI\s+(are|is)\b/i.test(corrected)) {
    corrected = corrected.replace(/\bI\s+(are|is)\b/gi, 'I am');
    issues.push("Always use 'I am', never 'I are' or 'I is'");
    deduction += 3.0;
    hasMajorError = true;
  }

  // Plural subjects with 'is' -> change to 'are' (they is, we is, you is, these is, those is)
  corrected = corrected.replace(/\b(they|we|you|these|those)\s+is\b/gi, (m, subj) => {
    issues.push(`Plural subject-verb agreement: '${subj}' takes 'are', not 'is'`);
    deduction += 3.0;
    hasMajorError = true;
    return `${subj} are`;
  });

  // 5d. Has vs Have agreement
  // Singular subjects taking 'have' -> change to 'has' (Ram have, he have, she have, it have)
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

  // Plural subjects taking 'has' -> change to 'have' (they has, we has, you has, I has)
  corrected = corrected.replace(/\b(they|we|you|I)\s+has\b/gi, (m, subj) => {
    issues.push(`Use '${subj} have', not '${subj} has'`);
    deduction += 3.0;
    hasMajorError = true;
    return `${subj} have`;
  });

  // 5e. Doesn't vs Don't agreement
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

  // Plural subjects with doesn't -> don't
  corrected = corrected.replace(/\b(they|we|you|I)\s+doesn'?t\b/gi, (m, subj) => {
    issues.push(`Use '${subj} don\\'t', not '${subj} doesn\\'t'`);
    deduction += 3.0;
    hasMajorError = true;
    return `${subj} don't`;
  });

  // 5f. Singular 3rd person base verbs (Ram go -> Ram goes, he want -> he wants, etc.)
  const baseVerbRules = [
    { verb: 'go', repl: 'goes' },
    { verb: 'come', repl: 'comes' },
    { verb: 'want', repl: 'wants' },
    { verb: 'like', repl: 'likes' },
    { verb: 'play', repl: 'plays' },
    { verb: 'eat', repl: 'eats' },
    { verb: 'speak', repl: 'speaks' },
    { verb: 'know', repl: 'knows' },
    { verb: 'work', repl: 'works' },
    { verb: 'live', repl: 'lives' },
  ];
  for (const b of baseVerbRules) {
    const re = new RegExp(`\\b(he|she|it|Ram|Shyam|John|Alex|Mary|David)\\s+${b.verb}\\b`, 'gi');
    if (re.test(corrected)) {
      corrected = corrected.replace(re, (m, s) => `${s} ${b.repl}`);
      issues.push(`Subject-verb agreement: use '${b.repl}' with singular subjects in present tense`);
      deduction += 2.5;
      hasMajorError = true;
    }
  }

  // 5g. Specific nonsense predicates & typos after linking verbs
  // Example: "is ad", "are ad", "was ad" -> "is sad" / "is bad"
  if (/\b(is|am|was|are)\s+ad\b/i.test(corrected)) {
    corrected = corrected.replace(/\b(is|am|was|are)\s+ad\b/gi, '$1 sad');
    issues.push(`'ad' is not an adjective. Did you mean 'sad', 'mad', or 'bad'?`);
    deduction += 2.5;
    hasMajorError = true;
  }

  // 5h. Double past tense / irregular past tense
  const pastTenseRules = [
    { regex: /\bdidn'?t\s+went\b/gi, replace: "didn't go", note: "After 'didn\\'t', use the base verb 'go', not 'went'", isMajor: true },
    { regex: /\bdidn'?t\s+came\b/gi, replace: "didn't come", note: "After 'didn\\'t', use base verb 'come'", isMajor: true },
    { regex: /\bdidn'?t\s+saw\b/gi, replace: "didn't see", note: "After 'didn\\'t', use base verb 'see'", isMajor: true },
    { regex: /\bdidn'?t\s+ate\b/gi, replace: "didn't eat", note: "After 'didn\\'t', use base verb 'eat'", isMajor: true },
    { regex: /\bgoed\b/gi, replace: 'went', note: "The past tense of 'go' is 'went', not 'goed'", isMajor: true },
    { regex: /\bcomed\b/gi, replace: 'came', note: "The past tense of 'come' is 'came', not 'comed'", isMajor: true },
    { regex: /\beated\b/gi, replace: 'ate', note: "The past tense of 'eat' is 'ate', not 'eated'", isMajor: true },
    { regex: /\bplayeded\b/gi, replace: 'played', note: "Double suffix: use 'played'", isMajor: true },
    { regex: /\bbuyinged\b/gi, replace: 'bought', note: "Past tense of 'buy' is 'bought'", isMajor: true },
    { regex: /\bi am agree\b/gi, replace: 'I agree', note: "Say 'I agree', not 'I am agree'", isMajor: true },
    { regex: /\bi am disagree\b/gi, replace: 'I disagree', note: "Say 'I disagree', not 'I am disagree'", isMajor: true },
    { regex: /\bmore better\b/gi, replace: 'better', note: "'Better' is already comparative; don't say 'more better'", isMajor: false },
    { regex: /\bmore faster\b/gi, replace: 'faster', note: "'Faster' is already comparative", isMajor: false },
    { regex: /\bmyself\s+([A-Za-z]+)\b/gi, replace: 'My name is $1', note: "Say 'My name is $1' or 'I am $1', not 'Myself $1'", isMajor: true },
  ];

  for (const p of pastTenseRules) {
    if (p.regex.test(corrected)) {
      corrected = corrected.replace(p.regex, p.replace);
      issues.push(p.note);
      deduction += p.isMajor ? 3.0 : 1.0;
      if (p.isMajor) hasMajorError = true;
    }
  }

  // 5i. Capitalize first letter of sentence
  if (/^[a-z]/.test(corrected)) {
    corrected = corrected.charAt(0).toUpperCase() + corrected.slice(1);
    issues.push('Capitalize the first letter of your sentence');
    deduction += 0.5;
  }

  // 5j. Add ending punctuation
  if (!/[.!?]$/.test(corrected)) {
    const isQuestion = /^(who|what|where|when|why|how|is|are|do|does|did|can|could|would|will)\b/i.test(corrected);
    corrected = corrected + (isQuestion ? '?' : '.');
    issues.push(isQuestion ? 'End questions with a question mark (?)' : 'End sentences with a period (.)');
    deduction += 0.5;
  }

  // 6. Generate accurate scores and feedback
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

  // 7. Well-formed, clean sentence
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
