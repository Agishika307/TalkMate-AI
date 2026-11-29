// Shared Bilingual (English + Hindi) Female Text-to-Speech Helper

const FEMALE_ENGLISH_HINTS = [
  'neerja', 'zira', 'samantha', 'victoria', 'karen', 'moira', 'tessa',
  'google us english', 'google uk english female', 'female', 'heera', 'aria', 'jenny', 'libby'
];

const FEMALE_HINDI_HINTS = [
  'swara', 'kalpana', 'lekha', 'google हिन्दी', 'google hindi', 'heera', 'female'
];

function pickFemaleVoice(voices, isHindi) {
  if (!Array.isArray(voices) || voices.length === 0) return null;

  const langPrefix = isHindi ? 'hi' : 'en';
  const hints = isHindi ? FEMALE_HINDI_HINTS : FEMALE_ENGLISH_HINTS;

  const langVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith(langPrefix));
  const pool = langVoices.length > 0 ? langVoices : voices;

  // 1. Match known female voice names
  for (const hint of hints) {
    const match = pool.find((v) => v.name && v.name.toLowerCase().includes(hint));
    if (match) return match;
  }

  // 2. For English, prefer en-IN or en-US
  if (!isHindi) {
    const enIn = pool.find((v) => v.lang.toLowerCase() === 'en-in');
    if (enIn) return enIn;
  }

  return pool[0] || null;
}

/**
 * Splits text into English and Hindi segments so Devanagari Hindi text is NEVER skipped,
 * and speaks each segment using a female voice.
 */
export function speakBilingualText(text, { rate = 0.98, onStart, onEnd, onError } = {}) {
  if (typeof window === 'undefined' || !window.speechSynthesis || !text) {
    onEnd?.();
    return;
  }

  window.speechSynthesis.cancel();

  // Clean markdown symbols and emojis while keeping all English & Devanagari Hindi text
  const clean = String(text)
    .replace(/[*#_`~]/g, '')
    .replace(/[📌📝😊✨🎯💡]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!clean) {
    onEnd?.();
    return;
  }

  // Split into Devanagari Hindi runs vs non-Hindi (English) runs
  const rawSegments = clean.split(/([\u0900-\u097F][\u0900-\u097F\s,।?!0-9-]*)/g);
  const segments = rawSegments
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && /[A-Za-z0-9\u0900-\u097F]/.test(s));

  if (segments.length === 0) {
    onEnd?.();
    return;
  }

  const voices = window.speechSynthesis.getVoices();

  segments.forEach((seg, idx) => {
    const isHindi = /[\u0900-\u097F]/.test(seg);
    const utterance = new SpeechSynthesisUtterance(seg);
    utterance.lang = isHindi ? 'hi-IN' : 'en-IN';
    utterance.rate = rate;
    utterance.pitch = 1.08; // Gentle feminine pitch if system falls back to a neutral voice

    const voice = pickFemaleVoice(voices, isHindi);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    }

    if (idx === 0) {
      utterance.onstart = () => onStart?.();
    }
    if (idx === segments.length - 1) {
      utterance.onend = () => onEnd?.();
      utterance.onerror = () => {
        onError?.();
        onEnd?.();
      };
    }

    window.speechSynthesis.speak(utterance);
  });
}
