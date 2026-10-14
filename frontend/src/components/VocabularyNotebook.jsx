import React, { useState, useEffect } from 'react';
import { Search, Sparkles, Check, Bookmark, BookOpen, Volume2 } from 'lucide-react';
import { analyzeVocabularyWord, getVocabularyNotebook, saveVocabularyWord } from '../api/client';

export default function VocabularyNotebook({ currentUser }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [analyzedWord, setAnalyzedWord] = useState(null);
  const [savedWords, setSavedWords] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    getVocabularyNotebook(currentUser?.id).then(setSavedWords);
  }, [currentUser]);

  const handleAnalyze = async (e) => {
    e?.preventDefault();
    if (!searchTerm.trim()) return;

    setIsSearching(true);
    try {
      const data = await analyzeVocabularyWord(searchTerm.trim());
      setAnalyzedWord(data);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSaveWord = async () => {
    if (!analyzedWord) return;
    await saveVocabularyWord(analyzedWord.word, currentUser?.id);

    setSavedWords(prev => [
      {
        id: String(Date.now()),
        word: analyzedWord.word,
        meaning: analyzedWord.meaning,
        hindiTranslation: analyzedWord.hindiTranslation,
        difficulty: 'intermediate',
        mastered: false
      },
      ...prev
    ]);
  };

  const toggleMastery = (id) => {
    setSavedWords(prev => prev.map(w => w.id === id ? { ...w, mastered: !w.mastered } : w));
  };

  const playPronunciation = (word) => {
    if (!window.speechSynthesis) return;
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', padding: '0 20px 40px' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '28px' }}>
        <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>
          Smart Vocabulary <span className="gradient-text">Notebook & Hindi Helper</span>
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
          Deepen your spoken English with contextual meanings, Hindi translations, and active recall
        </p>
      </div>

      {/* Search Input Box */}
      <form
        onSubmit={handleAnalyze}
        className="glass-panel"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '10px 16px',
          maxWidth: '640px',
          margin: '0 auto 28px',
          background: 'rgba(15, 23, 42, 0.9)'
        }}
      >
        <Search size={18} color="var(--text-subtle)" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Look up any word (e.g. Articulate, Empathy, Pragmatic)..."
          style={{
            flex: 1,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: '#ffffff',
            fontSize: '0.95rem',
            fontFamily: 'inherit'
          }}
        />
        <button
          type="submit"
          className="btn-primary"
          style={{ padding: '8px 18px', borderRadius: '10px' }}
        >
          <Sparkles size={16} />
          <span>Analyze</span>
        </button>
      </form>

      {/* Analysis Result Card */}
      {analyzedWord && (
        <div className="glass-panel" style={{
          padding: '24px 30px',
          marginBottom: '32px',
          borderLeft: '4px solid var(--accent-cyan)',
          background: 'rgba(17, 24, 39, 0.85)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <h3 style={{ fontSize: '1.6rem', fontWeight: 800, margin: 0 }}>
                {analyzedWord.word}
              </h3>
              <span style={{ fontSize: '0.86rem', color: 'var(--accent-cyan)', fontStyle: 'italic' }}>
                {analyzedWord.pronunciation}
              </span>
              <button
                onClick={() => playPronunciation(analyzedWord.word)}
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#ffffff'
                }}
                title="Hear Pronunciation"
              >
                <Volume2 size={16} />
              </button>
            </div>

            <button
              onClick={handleSaveWord}
              className="btn-secondary"
              style={{ fontSize: '0.85rem', padding: '8px 14px' }}
            >
              <Bookmark size={15} />
              <span>Save to Notebook</span>
            </button>
          </div>

          {/* Hindi Meaning Badge */}
          {analyzedWord.hindiTranslation && (
            <div style={{
              display: 'inline-block',
              padding: '6px 14px',
              borderRadius: '8px',
              background: 'rgba(245, 158, 11, 0.12)',
              border: '1px solid rgba(245, 158, 11, 0.25)',
              color: '#fbbf24',
              fontSize: '0.92rem',
              fontWeight: 600,
              marginBottom: '16px'
            }}>
              🇮🇳 हिंदी अर्थ: {analyzedWord.hindiTranslation}
            </div>
          )}

          {/* English Meaning */}
          <p style={{ fontSize: '0.96rem', color: 'var(--text-main)', marginBottom: '14px', lineHeight: 1.6 }}>
            {analyzedWord.meaning}
          </p>

          {/* Example Sentence */}
          {analyzedWord.exampleSentence && (
            <div style={{
              background: 'rgba(255, 255, 255, 0.03)',
              padding: '12px 16px',
              borderRadius: '10px',
              fontSize: '0.88rem',
              color: 'var(--text-muted)',
              borderLeft: '2px solid var(--accent-primary)',
              marginBottom: '16px',
              fontStyle: 'italic'
            }}>
              "{analyzedWord.exampleSentence}"
            </div>
          )}

          {/* Synonyms */}
          {analyzedWord.synonyms && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-subtle)', fontWeight: 600 }}>Synonyms:</span>
              {analyzedWord.synonyms.map((s, i) => (
                <span
                  key={i}
                  style={{
                    fontSize: '0.78rem',
                    padding: '3px 10px',
                    borderRadius: '6px',
                    background: 'rgba(99, 102, 241, 0.1)',
                    color: '#818cf8'
                  }}
                >
                  {s}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Saved Notebook List */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BookOpen size={20} color="var(--accent-primary)" />
            <span>My Word Notebook ({savedWords.length})</span>
          </h3>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Stored in PostgreSQL DB
          </span>
        </div>

        {savedWords.length === 0 ? (
          <div className="glass-panel" style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
            <BookOpen size={36} color="var(--text-subtle)" style={{ marginBottom: '12px', opacity: 0.6 }} />
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#ffffff', marginBottom: '6px' }}>
              No saved words yet
            </h4>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-subtle)', maxWidth: '420px', margin: '0 auto' }}>
              Search any English word above and click "Save to Notebook" to build your personal vocabulary list in PostgreSQL!
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
            {savedWords.map(w => (
            <div
              key={w.id}
              className="glass-panel glass-panel-interactive"
              style={{
                padding: '18px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>{w.word}</h4>
                  <button
                    onClick={() => toggleMastery(w.id)}
                    style={{
                      border: 'none',
                      background: w.mastered ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                      color: w.mastered ? 'var(--accent-emerald)' : 'var(--text-subtle)',
                      padding: '4px 10px',
                      borderRadius: '999px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    {w.mastered && <Check size={12} />}
                    <span>{w.mastered ? 'Mastered' : 'Learning'}</span>
                  </button>
                </div>

                {w.hindiTranslation && (
                  <div style={{ fontSize: '0.82rem', color: '#fbbf24', marginBottom: '8px' }}>
                    {w.hindiTranslation}
                  </div>
                )}

                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  {w.meaning}
                </p>
              </div>

              <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  onClick={() => playPronunciation(w.word)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-subtle)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '0.78rem'
                  }}
                >
                  <Volume2 size={14} />
                  <span>Listen</span>
                </button>
              </div>
            </div>
          ))}
        </div>
        )}
      </div>
    </div>
  );
}
