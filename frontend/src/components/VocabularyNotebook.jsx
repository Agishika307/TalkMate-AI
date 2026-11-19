import React, { useState, useEffect } from 'react';
import { Search, Sparkles, Check, Bookmark, BookOpen, Volume2, Trash2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { analyzeVocabularyWord, getVocabularyNotebook, saveVocabularyWord, deleteVocabularyWord } from '../api/client';

export default function VocabularyNotebook({ currentUser }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [analyzedWord, setAnalyzedWord] = useState(null);
  const [savedWords, setSavedWords] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [toast, setToast] = useState(null); // { type: 'success' | 'warning' | 'info' | 'error', text: '' }

  useEffect(() => {
    getVocabularyNotebook(currentUser?.id).then((words) => {
      setSavedWords(Array.isArray(words) ? words : []);
    });
  }, [currentUser]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleAnalyze = async (e) => {
    e?.preventDefault();
    const query = searchTerm.trim();
    if (!query) return;

    setAnalyzedWord(null);
    setIsSearching(true);
    setToast(null);
    try {
      const data = await analyzeVocabularyWord(query);
      setAnalyzedWord(data);
    } catch (err) {
      setToast({ type: 'error', text: err.message || 'Word analysis failed.' });
    } finally {
      setIsSearching(false);
    }
  };

  const handleSaveWord = async () => {
    if (!analyzedWord || isSaving) return;
    const wordToSave = (analyzedWord.word || '').trim();
    if (!wordToSave) return;

    // 1. Strict Case-insensitive & trimmed duplicate check against saved words
    const alreadyExists = savedWords.some(
      (w) => w.word && w.word.trim().toLowerCase() === wordToSave.toLowerCase()
    );

    if (alreadyExists) {
      setToast({ type: 'warning', text: 'This word is already in your vocabulary.' });
      return;
    }

    setIsSaving(true);
    try {
      const res = await saveVocabularyWord(wordToSave, currentUser?.id, {
        meaning: analyzedWord.meaning,
        hindiTranslation: analyzedWord.hindiTranslation,
        exampleSentence: analyzedWord.exampleSentence,
      });

      const newEntry = res?.word || {
        id: String(Date.now()),
        word: wordToSave,
        meaning: analyzedWord.meaning,
        hindiTranslation: analyzedWord.hindiTranslation,
        difficulty: 'intermediate',
        mastered: false,
      };

      setSavedWords((prev) => [
        newEntry,
        ...prev.filter((w) => w.word?.trim().toLowerCase() !== wordToSave.toLowerCase())
      ]);
      setToast({ type: 'success', text: `"${wordToSave}" saved to your vocabulary!` });
    } catch (err) {
      if (
        err.status === 409 ||
        err.message?.includes('already in your vocabulary') ||
        err.message?.includes('already saved') ||
        err.data?.error?.includes('already')
      ) {
        setToast({ type: 'warning', text: 'This word is already in your vocabulary.' });
      } else {
        setToast({ type: 'error', text: err.message || 'Failed to save word.' });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteWord = async (wordId, wordName) => {
    const confirmed = window.confirm(`Are you sure you want to delete "${wordName}" from your vocabulary?`);
    if (!confirmed) return;

    setDeletingId(wordId);
    try {
      // Optimistic immediate UI removal
      setSavedWords((prev) => prev.filter((w) => w.id !== wordId));
      await deleteVocabularyWord(wordId, currentUser?.id);
      setToast({ type: 'info', text: `"${wordName}" has been removed from your vocabulary.` });
    } catch (err) {
      console.error('Delete word error:', err);
      // Re-fetch to synchronize state if backend fails
      getVocabularyNotebook(currentUser?.id).then((words) => {
        setSavedWords(Array.isArray(words) ? words : []);
      });
      setToast({ type: 'error', text: 'Failed to delete word. Please try again.' });
    } finally {
      setDeletingId(null);
    }
  };

  const toggleMastery = (id) => {
    setSavedWords((prev) =>
      prev.map((w) => (w.id === id ? { ...w, mastered: !w.mastered } : w))
    );
  };

  const playPronunciation = (word) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', padding: '0 20px 40px' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '28px' }}>
        <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '8px' }}>
          Smart Vocabulary <span className="gradient-text">Notebook & Hindi Helper</span>
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', maxWidth: '640px', margin: '0 auto' }}>
          Deepen your spoken English with contextual definitions, Hindi translations, and active recall
        </p>
      </div>

      {/* Toast Notification Banner */}
      {toast && (
        <div style={{
          maxWidth: '640px',
          margin: '0 auto 20px',
          padding: '12px 18px',
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontSize: '0.92rem',
          fontWeight: 600,
          background: toast.type === 'warning'
            ? 'var(--badge-hindi-bg)'
            : (toast.type === 'error'
              ? 'rgba(239, 68, 68, 0.12)'
              : 'rgba(16, 185, 129, 0.12)'),
          border: toast.type === 'warning'
            ? '1px solid var(--badge-hindi-border)'
            : (toast.type === 'error'
              ? '1px solid rgba(239, 68, 68, 0.35)'
              : '1px solid rgba(16, 185, 129, 0.35)'),
          color: toast.type === 'warning'
            ? 'var(--badge-hindi-text)'
            : (toast.type === 'error' ? 'var(--accent-rose)' : 'var(--accent-emerald)'),
          boxShadow: 'var(--shadow-card)',
          animation: 'fadeIn 0.25s ease-in-out'
        }}>
          {toast.type === 'warning' || toast.type === 'error' ? (
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
          ) : (
            <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
          )}
          <span style={{ flex: 1 }}>{toast.text}</span>
          <button
            onClick={() => setToast(null)}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'inherit',
              cursor: 'pointer',
              fontSize: '0.9rem',
              padding: '0 4px',
              lineHeight: 1
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Search Input Box */}
      <form
        onSubmit={handleAnalyze}
        className="glass-panel"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '8px 14px',
          maxWidth: '640px',
          margin: '0 auto 28px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-glass)'
        }}
      >
        <Search size={18} color="var(--text-subtle)" style={{ flexShrink: 0 }} />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Look up any word (e.g. Articulate, Empathy, Pragmatic, Resilient)..."
          style={{
            flex: 1,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: 'var(--text-main)',
            fontSize: '0.95rem',
            fontFamily: 'inherit',
            padding: '6px 0'
          }}
        />
        <button
          type="submit"
          className="btn-primary"
          disabled={isSearching}
          style={{ padding: '8px 18px', borderRadius: '10px' }}
        >
          <Sparkles size={16} />
          <span>{isSearching ? 'Analyzing...' : 'Analyze'}</span>
        </button>
      </form>

      {/* Loading state indicator */}
      {isSearching && (
        <div className="glass-panel" style={{
          padding: '24px',
          textAlign: 'center',
          maxWidth: '640px',
          margin: '0 auto 32px',
          color: 'var(--text-muted)'
        }}>
          <Sparkles size={24} style={{ color: 'var(--accent-primary)', marginBottom: '8px' }} />
          <p style={{ margin: 0, fontSize: '0.9rem' }}>Looking up definitions, phonetic pronunciation, and Hindi meanings...</p>
        </div>
      )}

      {/* Analysis Result Card */}
      {analyzedWord && (
        <div className="glass-panel" style={{
          padding: '24px 30px',
          marginBottom: '32px',
          borderLeft: '4px solid var(--accent-cyan)',
          background: 'var(--bg-card)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <h3 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
                {analyzedWord.word}
              </h3>
              {analyzedWord.partOfSpeech && (
                <span style={{
                  fontSize: '0.74rem',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: 'rgba(99, 102, 241, 0.15)',
                  color: 'var(--accent-primary)',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  {analyzedWord.partOfSpeech}
                </span>
              )}
              {analyzedWord.pronunciation && (
                <span style={{ fontSize: '0.9rem', color: 'var(--accent-cyan)', fontStyle: 'italic', fontWeight: 500 }}>
                  {analyzedWord.pronunciation}
                </span>
              )}
              <button
                onClick={() => playPronunciation(analyzedWord.word)}
                style={{
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border-glass)',
                  borderRadius: '50%',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: 'var(--text-main)'
                }}
                title="Hear Pronunciation"
              >
                <Volume2 size={16} />
              </button>
            </div>

            <button
              onClick={handleSaveWord}
              disabled={isSaving}
              className="btn-secondary"
              style={{ fontSize: '0.85rem', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Bookmark size={15} />
              <span>{isSaving ? 'Saving...' : 'Save to Notebook'}</span>
            </button>
          </div>

          {/* Did you mean banner if typo was corrected */}
          {analyzedWord.didYouMean && (
            <div style={{
              fontSize: '0.85rem',
              color: 'var(--accent-cyan)',
              marginBottom: '12px',
              fontWeight: 600
            }}>
              💡 Showing results for <em>"{analyzedWord.didYouMean}"</em> (corrected from "{analyzedWord.searchedWord}")
            </div>
          )}

          {/* Hindi Meaning Badge */}
          {analyzedWord.hindiTranslation && (
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '8px',
              background: 'var(--badge-hindi-bg)',
              border: '1px solid var(--badge-hindi-border)',
              color: 'var(--badge-hindi-text)',
              fontSize: '0.94rem',
              fontWeight: 700,
              marginBottom: '16px'
            }}>
              <span>🇮🇳 हिंदी अर्थ:</span>
              <span>{analyzedWord.hindiTranslation}</span>
            </div>
          )}

          {/* Structured Meanings */}
          {analyzedWord.meanings && analyzedWord.meanings.length > 1 ? (
            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                Meanings & Contexts ({analyzedWord.meanings.length}):
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {analyzedWord.meanings.map((m, idx) => (
                  <div key={idx} style={{
                    padding: '10px 14px',
                    borderRadius: '8px',
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--border-glass)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-primary)', textTransform: 'uppercase', background: 'rgba(99, 102, 241, 0.12)', padding: '1px 6px', borderRadius: '4px' }}>
                        {m.partOfSpeech || 'Def'}
                      </span>
                      <span style={{ fontSize: '0.92rem', color: 'var(--text-main)', lineHeight: 1.5 }}>
                        {m.definition}
                      </span>
                    </div>
                    {m.example && (
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontStyle: 'italic', paddingLeft: '8px', borderLeft: '2px solid rgba(99, 102, 241, 0.4)' }}>
                        "{m.example}"
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p style={{ fontSize: '0.98rem', color: 'var(--text-main)', marginBottom: '14px', lineHeight: 1.6 }}>
              {analyzedWord.meaning}
            </p>
          )}

          {/* Example Sentence */}
          {analyzedWord.exampleSentence && (!analyzedWord.meanings || analyzedWord.meanings.length <= 1) && (
            <div style={{
              background: 'var(--bg-subtle)',
              padding: '12px 16px',
              borderRadius: '10px',
              fontSize: '0.9rem',
              color: 'var(--text-muted)',
              borderLeft: '3px solid var(--accent-primary)',
              marginBottom: '16px',
              fontStyle: 'italic'
            }}>
              "{analyzedWord.exampleSentence}"
            </div>
          )}

          {/* Synonyms & Antonyms */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {analyzedWord.synonyms && analyzedWord.synonyms.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-subtle)', fontWeight: 600 }}>Synonyms:</span>
                {analyzedWord.synonyms.map((s, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: '0.78rem',
                      padding: '3px 10px',
                      borderRadius: '6px',
                      background: 'rgba(99, 102, 241, 0.12)',
                      color: 'var(--accent-primary)',
                      fontWeight: 600
                    }}
                  >
                    {s}
                  </span>
                ))}
              </div>
            )}

            {analyzedWord.antonyms && analyzedWord.antonyms.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-subtle)', fontWeight: 600 }}>Antonyms:</span>
                {analyzedWord.antonyms.map((a, i) => (
                  <span
                    key={i}
                    style={{
                      fontSize: '0.78rem',
                      padding: '3px 10px',
                      borderRadius: '6px',
                      background: 'rgba(244, 63, 94, 0.12)',
                      color: 'var(--accent-rose)',
                      fontWeight: 600
                    }}
                  >
                    {a}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Saved Notebook Section */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-main)', margin: 0 }}>
            <BookOpen size={20} color="var(--accent-primary)" />
            <span>My Word Collection ({savedWords.length})</span>
          </h3>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-subtle)' }}>
            Saved in Vocabulary Database
          </span>
        </div>

        {savedWords.length === 0 ? (
          <div className="glass-panel" style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--text-muted)' }}>
            <BookOpen size={40} color="var(--accent-primary)" style={{ marginBottom: '14px', opacity: 0.8 }} />
            <h4 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '8px' }}>
              No saved words yet
            </h4>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', maxWidth: '440px', margin: '0 auto', lineHeight: 1.6 }}>
              Search any English word above and click "Save to Notebook" to build your personal vocabulary collection!
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
            {savedWords.map((w) => (
              <div
                key={w.id}
                className="glass-panel glass-panel-interactive"
                style={{
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  borderRadius: '16px',
                  border: '1px solid var(--border-glass)'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <h4 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                      {w.word}
                    </h4>
                    <button
                      onClick={() => toggleMastery(w.id)}
                      style={{
                        border: 'none',
                        background: w.mastered ? 'rgba(16, 185, 129, 0.15)' : 'var(--bg-subtle)',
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
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '3px 8px',
                      borderRadius: '6px',
                      fontSize: '0.82rem',
                      background: 'var(--badge-hindi-bg)',
                      border: '1px solid var(--badge-hindi-border)',
                      color: 'var(--badge-hindi-text)',
                      marginBottom: '10px',
                      fontWeight: 700
                    }}>
                      <span>🇮🇳</span>
                      <span>{w.hindiTranslation}</span>
                    </div>
                  )}

                  <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.5, margin: '0 0 10px' }}>
                    {w.meaning}
                  </p>

                  {w.exampleSentence && (
                    <div style={{
                      fontSize: '0.8rem',
                      color: 'var(--text-subtle)',
                      fontStyle: 'italic',
                      marginBottom: '10px',
                      borderLeft: '2px solid var(--accent-primary)',
                      paddingLeft: '8px'
                    }}>
                      "{w.exampleSentence}"
                    </div>
                  )}
                </div>

                {/* Card Action Footer: Delete & Pronounce */}
                <div style={{
                  marginTop: '14px',
                  paddingTop: '12px',
                  borderTop: '1px solid var(--border-glass)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <button
                    onClick={() => handleDeleteWord(w.id, w.word)}
                    disabled={deletingId === w.id}
                    style={{
                      background: 'rgba(239, 68, 68, 0.08)',
                      border: '1px solid rgba(239, 68, 68, 0.25)',
                      color: 'var(--accent-rose)',
                      cursor: deletingId === w.id ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      padding: '5px 10px',
                      borderRadius: '8px',
                      transition: 'all 0.2s',
                    }}
                    title={`Delete "${w.word}" from your vocabulary`}
                  >
                    <Trash2 size={13} />
                    <span>{deletingId === w.id ? 'Deleting...' : 'Delete'}</span>
                  </button>

                  <button
                    onClick={() => playPronunciation(w.word)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-subtle)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '0.8rem',
                      fontWeight: 500
                    }}
                  >
                    <Volume2 size={15} />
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
