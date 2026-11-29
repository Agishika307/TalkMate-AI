import React, { useState, useEffect, useCallback } from 'react';
import {
  Search, Sparkles, Check, Bookmark, BookOpen, Volume2, Trash2,
  AlertCircle, CheckCircle2, Calendar, Compass, Brain, HelpCircle,
  ChevronLeft, ChevronRight, ArrowLeftRight, Award, RefreshCw
} from 'lucide-react';
import {
  analyzeVocabularyWord,
  getVocabularyNotebook,
  saveVocabularyWord,
  deleteVocabularyWord,
  getVocabularyLibrary,
  getVocabularyCategories,
  getWordOfTheDay,
  explainVocabularyWord,
  compareVocabularyWords,
  generateVocabularyQuiz
} from '../api/client';

export default function VocabularyNotebook({ currentUser }) {
  const [activeTab, setActiveTab] = useState('explore'); // 'explore' | 'daily' | 'ai' | 'saved'

  // Quick Analyze & Saved Notebook state
  const [searchTerm, setSearchTerm] = useState('');
  const [analyzedWord, setAnalyzedWord] = useState(null);
  const [savedWords, setSavedWords] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [toast, setToast] = useState(null);

  // Explore Library state
  const [libraryItems, setLibraryItems] = useState([]);
  const [librarySearch, setLibrarySearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState('All');
  const [categoriesList, setCategoriesList] = useState([
    'All', 'Daily Use', 'Education', 'Interview', 'Business', 'Technology', 'Communication', 'Commonly Confused'
  ]);
  const [difficultiesList, setDifficultiesList] = useState(['All', 'Beginner', 'Intermediate', 'Advanced']);
  const [totalLibraryWords, setTotalLibraryWords] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(false);

  // Word of the Day state
  const [dailyWord, setDailyWord] = useState(null);
  const [isLoadingDaily, setIsLoadingDaily] = useState(false);

  // AI Tutor state (Explain, Compare, Quiz)
  const [aiMode, setAiMode] = useState('explain'); // 'explain' | 'compare' | 'quiz'
  const [explainInput, setExplainInput] = useState('');
  const [explainResult, setExplainResult] = useState(null);
  const [isExplaining, setIsExplaining] = useState(false);

  const [compareWord1, setCompareWord1] = useState('affect');
  const [compareWord2, setCompareWord2] = useState('effect');
  const [compareResult, setCompareResult] = useState(null);
  const [isComparing, setIsComparing] = useState(false);

  const [quizCategory, setQuizCategory] = useState('All');
  const [quizDifficulty, setQuizDifficulty] = useState('All');
  const [quizData, setQuizData] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [isLoadingQuiz, setIsLoadingQuiz] = useState(false);

  // Saved words search filter
  const [savedFilter, setSavedFilter] = useState('');

  // Load saved words
  useEffect(() => {
    getVocabularyNotebook(currentUser?.id).then((words) => {
      setSavedWords(Array.isArray(words) ? words : []);
    });
  }, [currentUser]);

  // Load categories metadata & daily word on mount
  useEffect(() => {
    getVocabularyCategories().then((meta) => {
      if (meta?.categories?.length) setCategoriesList(meta.categories);
      if (meta?.difficulties?.length) setDifficultiesList(meta.difficulties);
      if (meta?.totalWords) setTotalLibraryWords(meta.totalWords);
    });

    setIsLoadingDaily(true);
    getWordOfTheDay()
      .then((data) => setDailyWord(data))
      .catch(() => {})
      .finally(() => setIsLoadingDaily(false));
  }, []);

  // Load paginated vocabulary library
  const fetchLibrary = useCallback(async (pageToLoad = 1) => {
    setIsLoadingLibrary(true);
    try {
      const res = await getVocabularyLibrary({
        search: librarySearch,
        category: selectedCategory,
        difficulty: selectedDifficulty,
        page: pageToLoad,
        limit: 12,
      });
      const items = Array.isArray(res?.items) ? res.items : [];
      if (items.length === 0 && librarySearch.trim()) {
        // Live dictionary + Hindi translation fallback for any English word
        try {
          const liveWord = await analyzeVocabularyWord(librarySearch.trim());
          if (liveWord && liveWord.word) {
            setLibraryItems([{
              id: `live_${liveWord.word}`,
              word: liveWord.word,
              hindiMeaning: liveWord.hindiTranslation,
              romanMeaning: liveWord.romanMeaning || '',
              englishDefinition: liveWord.meaning,
              partOfSpeech: liveWord.partOfSpeech || 'word',
              synonyms: liveWord.synonyms || [],
              antonyms: liveWord.antonyms || [],
              exampleSentence: liveWord.exampleSentence,
              exampleHindi: liveWord.exampleHindi || '',
              difficulty: liveWord.difficulty || 'General',
              category: liveWord.category || 'Live Dictionary',
              pronunciation: liveWord.pronunciation,
            }]);
            setCurrentPage(1);
            setTotalPages(1);
            return;
          }
        } catch {
          // Fall through to empty state
        }
      }
      setLibraryItems(items);
      setCurrentPage(res?.page || pageToLoad);
      setTotalPages(res?.totalPages || 1);
      if (typeof res?.total === 'number' && !librarySearch && selectedCategory === 'All' && selectedDifficulty === 'All') {
        setTotalLibraryWords(res.total);
      }
    } catch (err) {
      console.error('Failed to load vocabulary library:', err);
    } finally {
      setIsLoadingLibrary(false);
    }
  }, [librarySearch, selectedCategory, selectedDifficulty]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLibrary(1);
    }, 220);
    return () => clearTimeout(timer);
  }, [fetchLibrary]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const playPronunciation = (word) => {
    if (!window.speechSynthesis || !word) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  };

  const isWordSaved = (word) => {
    const clean = (word || '').trim().toLowerCase();
    return savedWords.some((w) => w.word && w.word.trim().toLowerCase() === clean);
  };

  const handleSaveWordObject = async (wordObj) => {
    if (!wordObj || isSaving) return;
    const wordToSave = (wordObj.word || '').trim();
    if (!wordToSave) return;

    if (isWordSaved(wordToSave)) {
      setToast({ type: 'warning', text: 'This word is already in your vocabulary.' });
      return;
    }

    setIsSaving(true);
    try {
      const res = await saveVocabularyWord(wordToSave, currentUser?.id, {
        meaning: wordObj.englishDefinition || wordObj.meaning,
        hindiTranslation: wordObj.hindiMeaning || wordObj.hindiTranslation,
        exampleSentence: wordObj.exampleSentence,
      });

      const newEntry = res?.word || {
        id: String(Date.now()),
        word: wordToSave,
        meaning: wordObj.englishDefinition || wordObj.meaning,
        hindiTranslation: wordObj.hindiMeaning || wordObj.hindiTranslation,
        exampleSentence: wordObj.exampleSentence,
        difficulty: wordObj.difficulty || 'Intermediate',
        mastered: false,
      };

      setSavedWords((prev) => [
        newEntry,
        ...prev.filter((w) => w.word?.trim().toLowerCase() !== wordToSave.toLowerCase()),
      ]);
      setToast({ type: 'success', text: `"${wordToSave}" saved to your vocabulary!` });
    } catch (err) {
      if (
        err.status === 409 ||
        err.message?.includes('already in your vocabulary') ||
        err.message?.includes('already saved')
      ) {
        setToast({ type: 'warning', text: 'This word is already in your vocabulary.' });
      } else {
        setToast({ type: 'error', text: err.message || 'Failed to save word.' });
      }
    } finally {
      setIsSaving(false);
    }
  };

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

  const handleDeleteWord = async (wordId, wordName) => {
    const confirmed = window.confirm(`Are you sure you want to delete "${wordName}" from your vocabulary?`);
    if (!confirmed) return;

    setDeletingId(wordId);
    try {
      setSavedWords((prev) => prev.filter((w) => w.id !== wordId));
      await deleteVocabularyWord(wordId, currentUser?.id);
      setToast({ type: 'info', text: `"${wordName}" has been removed from your vocabulary.` });
    } catch (err) {
      console.error('Delete word error:', err);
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

  const handleExplainWithAi = async (targetWord) => {
    const query = (targetWord ?? explainInput).trim();
    if (!query) return;
    setExplainInput(query);
    setActiveTab('ai');
    setAiMode('explain');
    setIsExplaining(true);
    setExplainResult(null);
    try {
      const res = await explainVocabularyWord(query, currentUser?.level || 'intermediate');
      setExplainResult(res);
    } catch (err) {
      setToast({ type: 'error', text: err.message || 'Could not generate AI explanation.' });
    } finally {
      setIsExplaining(false);
    }
  };

  const handleCompareWords = async (e) => {
    e?.preventDefault();
    if (!compareWord1.trim() || !compareWord2.trim()) return;
    setIsComparing(true);
    setCompareResult(null);
    try {
      const res = await compareVocabularyWords(compareWord1.trim(), compareWord2.trim());
      setCompareResult(res);
    } catch (err) {
      setToast({ type: 'error', text: err.message || 'Could not compare words.' });
    } finally {
      setIsComparing(false);
    }
  };

  const handleStartQuiz = async () => {
    setIsLoadingQuiz(true);
    setQuizAnswers({});
    try {
      const res = await generateVocabularyQuiz({
        category: quizCategory,
        difficulty: quizDifficulty,
        count: 5,
      });
      setQuizData(res);
    } catch (err) {
      setToast({ type: 'error', text: err.message || 'Failed to generate quiz.' });
    } finally {
      setIsLoadingQuiz(false);
    }
  };

  const filteredSavedWords = savedWords.filter((item) => {
    if (!savedFilter.trim()) return true;
    const q = savedFilter.trim().toLowerCase();
    return (
      (item.word && item.word.toLowerCase().includes(q)) ||
      (item.meaning && item.meaning.toLowerCase().includes(q)) ||
      (item.hindiTranslation && item.hindiTranslation.toLowerCase().includes(q))
    );
  });

  const quizScore = quizData?.questions
    ? quizData.questions.reduce((acc, q) => (quizAnswers[q.id] === q.correctAnswer ? acc + 1 : acc), 0)
    : 0;
  const quizCompletedCount = Object.keys(quizAnswers).length;

  return (
    <div style={{ maxWidth: '1040px', margin: '0 auto', padding: '0 20px 48px' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '8px' }}>
          English-Hindi <span className="gradient-text">Vocabulary Hub</span>
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', maxWidth: '680px', margin: '0 auto' }}>
          Explore {totalLibraryWords > 0 ? `${totalLibraryWords}+` : 'hundreds of'} curated words with Hindi meanings,
          daily vocabulary, AI explanations, and personal flashcards
        </p>
      </div>

      {/* Navigation Tabs */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        flexWrap: 'wrap',
        gap: '10px',
        marginBottom: '24px',
      }}>
        {[
          { id: 'explore', label: 'Explore Dictionary', icon: Compass },
          { id: 'daily', label: 'Word of the Day', icon: Calendar },
          { id: 'ai', label: 'AI Coach & Quiz', icon: Brain },
          { id: 'saved', label: `My Saved Words (${savedWords.length})`, icon: Bookmark },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={isActive ? 'btn-primary' : 'btn-secondary'}
              style={{
                padding: '10px 18px',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.9rem',
                fontWeight: 600,
              }}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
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
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 1: EXPLORE DICTIONARY                                             */}
      {/* ===================================================================== */}
      {activeTab === 'explore' && (
        <div>
          {/* Search & Filters Panel */}
          <div className="glass-panel" style={{
            padding: '18px 20px',
            marginBottom: '24px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-glass)',
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '8px 14px',
              borderRadius: '10px',
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-glass)',
              marginBottom: '16px',
            }}>
              <Search size={18} color="var(--text-subtle)" />
              <input
                type="text"
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
                placeholder="Search English words, Hindi meanings, Roman Hindi, or definitions..."
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: 'var(--text-main)',
                  fontSize: '0.95rem',
                  fontFamily: 'inherit',
                }}
              />
              {librarySearch && (
                <button
                  onClick={() => setLibrarySearch('')}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-subtle)',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                  }}
                >
                  Clear
                </button>
              )}
            </div>

            {/* Category & Difficulty Pills */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-subtle)', marginRight: '4px' }}>
                  CATEGORY:
                </span>
                {categoriesList.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '999px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      border: selectedCategory === cat
                        ? '1px solid var(--accent-primary)'
                        : '1px solid var(--border-glass)',
                      background: selectedCategory === cat
                        ? 'var(--accent-primary)'
                        : 'var(--bg-subtle)',
                      color: selectedCategory === cat ? '#ffffff' : 'var(--text-main)',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-subtle)', marginRight: '4px' }}>
                  LEVEL:
                </span>
                {difficultiesList.map((diff) => (
                  <button
                    key={diff}
                    onClick={() => setSelectedDifficulty(diff)}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '999px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      border: selectedDifficulty === diff
                        ? '1px solid var(--accent-cyan)'
                        : '1px solid var(--border-glass)',
                      background: selectedDifficulty === diff
                        ? 'rgba(6, 182, 212, 0.18)'
                        : 'var(--bg-subtle)',
                      color: selectedDifficulty === diff ? 'var(--accent-cyan)' : 'var(--text-main)',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Vocabulary Cards Grid */}
          {isLoadingLibrary ? (
            <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading vocabulary library...
            </div>
          ) : libraryItems.length === 0 ? (
            <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <BookOpen size={34} style={{ marginBottom: '10px', opacity: 0.6 }} />
              <p style={{ margin: '0 0 12px', fontSize: '1rem', fontWeight: 600, color: 'var(--text-main)' }}>
                No matching words found in the library.
              </p>
              <button
                className="btn-primary"
                onClick={() => {
                  setSearchTerm(librarySearch);
                  setActiveTab('saved');
                }}
              >
                Analyze "{librarySearch}" with AI instead
              </button>
            </div>
          ) : (
            <>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
                gap: '18px',
                marginBottom: '24px',
              }}>
                {libraryItems.map((item, idx) => {
                  const saved = isWordSaved(item.word);
                  return (
                    <div
                      key={item.id || `${item.word}-${idx}`}
                      className="glass-panel"
                      style={{
                        padding: '20px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-glass)',
                        gap: '12px',
                      }}
                    >
                      <div>
                        {/* Card Top Row */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '8px' }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)' }}>
                                {item.word}
                              </h3>
                              <button
                                onClick={() => playPronunciation(item.word)}
                                style={{
                                  background: 'var(--bg-subtle)',
                                  border: '1px solid var(--border-glass)',
                                  borderRadius: '50%',
                                  width: '28px',
                                  height: '28px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: 'pointer',
                                  color: 'var(--text-main)',
                                }}
                                title="Listen"
                              >
                                <Volume2 size={14} />
                              </button>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', flexWrap: 'wrap' }}>
                              {item.pronunciation && (
                                <span style={{ fontSize: '0.8rem', color: 'var(--accent-cyan)', fontStyle: 'italic' }}>
                                  {item.pronunciation}
                                </span>
                              )}
                              {item.partOfSpeech && (
                                <span style={{
                                  fontSize: '0.7rem',
                                  padding: '2px 7px',
                                  borderRadius: '999px',
                                  background: 'rgba(99, 102, 241, 0.14)',
                                  color: 'var(--accent-primary)',
                                  fontWeight: 700,
                                  textTransform: 'uppercase',
                                }}>
                                  {item.partOfSpeech}
                                </span>
                              )}
                            </div>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                            <span style={{
                              fontSize: '0.7rem',
                              padding: '2px 8px',
                              borderRadius: '6px',
                              background: 'var(--bg-subtle)',
                              color: 'var(--text-muted)',
                              fontWeight: 600,
                            }}>
                              {item.difficulty || 'Intermediate'}
                            </span>
                            <span style={{ fontSize: '0.68rem', color: 'var(--text-subtle)' }}>
                              {item.category || 'Daily Use'}
                            </span>
                          </div>
                        </div>

                        {/* Hindi Meaning Badge */}
                        <div style={{
                          padding: '8px 12px',
                          borderRadius: '8px',
                          background: 'var(--badge-hindi-bg)',
                          border: '1px solid var(--badge-hindi-border)',
                          marginBottom: '10px',
                        }}>
                          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--badge-hindi-text)' }}>
                            {item.hindiMeaning}
                          </div>
                          {item.romanMeaning && (
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                              ({item.romanMeaning})
                            </div>
                          )}
                        </div>

                        {/* English Definition */}
                        <p style={{ margin: '0 0 10px', fontSize: '0.88rem', color: 'var(--text-main)', lineHeight: 1.5 }}>
                          {item.englishDefinition}
                        </p>

                        {/* Example Sentence */}
                        {item.exampleSentence && (
                          <div style={{
                            padding: '8px 10px',
                            borderRadius: '8px',
                            background: 'var(--bg-subtle)',
                            fontSize: '0.82rem',
                            color: 'var(--text-muted)',
                            lineHeight: 1.45,
                            marginBottom: '10px',
                          }}>
                            <div>"{item.exampleSentence}"</div>
                            {item.exampleHindi && (
                              <div style={{ marginTop: '4px', color: 'var(--text-subtle)', fontSize: '0.78rem' }}>
                                {item.exampleHindi}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Synonyms & Antonyms */}
                        {(item.synonyms?.length > 0 || item.antonyms?.length > 0) && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-subtle)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            {item.synonyms?.length > 0 && (
                              <div>
                                <strong style={{ color: 'var(--accent-emerald)' }}>Synonyms:</strong>{' '}
                                {item.synonyms.slice(0, 4).join(', ')}
                              </div>
                            )}
                            {item.antonyms?.length > 0 && (
                              <div>
                                <strong style={{ color: 'var(--accent-rose)' }}>Antonyms:</strong>{' '}
                                {item.antonyms.slice(0, 3).join(', ')}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Card Footer Actions */}
                      <div style={{ display: 'flex', gap: '8px', paddingTop: '8px', borderTop: '1px solid var(--border-glass)' }}>
                        <button
                          onClick={() => handleSaveWordObject(item)}
                          disabled={saved || isSaving}
                          className={saved ? 'btn-secondary' : 'btn-primary'}
                          style={{
                            flex: 1,
                            padding: '7px 10px',
                            fontSize: '0.82rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            opacity: saved ? 0.75 : 1,
                          }}
                        >
                          {saved ? <Check size={14} /> : <Bookmark size={14} />}
                          <span>{saved ? 'Saved' : 'Save Word'}</span>
                        </button>
                        <button
                          onClick={() => handleExplainWithAi(item.word)}
                          className="btn-secondary"
                          style={{
                            padding: '7px 12px',
                            fontSize: '0.82rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                          }}
                          title="Ask AI Coach to explain in Hindi & English"
                        >
                          <Sparkles size={14} />
                          <span>AI Coach</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '14px' }}>
                  <button
                    className="btn-secondary"
                    disabled={currentPage <= 1}
                    onClick={() => fetchLibrary(currentPage - 1)}
                    style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    <ChevronLeft size={16} />
                    <span>Previous</span>
                  </button>
                  <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    className="btn-secondary"
                    disabled={currentPage >= totalPages}
                    onClick={() => fetchLibrary(currentPage + 1)}
                    style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    <span>Next</span>
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: WORD OF THE DAY                                                */}
      {/* ===================================================================== */}
      {activeTab === 'daily' && (
        <div className="glass-panel" style={{
          maxWidth: '720px',
          margin: '0 auto',
          padding: '28px 32px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-glass)',
          borderTop: '4px solid var(--accent-primary)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
            <span style={{
              fontSize: '0.8rem',
              fontWeight: 700,
              color: 'var(--accent-primary)',
              textTransform: 'uppercase',
              letterSpacing: '0.8px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}>
              <Calendar size={15} />
              Word of the Day {dailyWord?.date ? `• ${dailyWord.date}` : ''}
            </span>
            {dailyWord?.category && (
              <span style={{
                fontSize: '0.78rem',
                padding: '3px 10px',
                borderRadius: '999px',
                background: 'var(--bg-subtle)',
                color: 'var(--text-muted)',
                fontWeight: 600,
              }}>
                {dailyWord.category} • {dailyWord.difficulty}
              </span>
            )}
          </div>

          {isLoadingDaily || !dailyWord ? (
            <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading today's featured word...
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '14px' }}>
                <h3 style={{ margin: 0, fontSize: '2.2rem', fontWeight: 800, color: 'var(--text-main)' }}>
                  {dailyWord.word}
                </h3>
                {dailyWord.pronunciation && (
                  <span style={{ fontSize: '1rem', color: 'var(--accent-cyan)', fontStyle: 'italic' }}>
                    {dailyWord.pronunciation}
                  </span>
                )}
                {dailyWord.partOfSpeech && (
                  <span style={{
                    fontSize: '0.78rem',
                    padding: '3px 10px',
                    borderRadius: '999px',
                    background: 'rgba(99, 102, 241, 0.14)',
                    color: 'var(--accent-primary)',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                  }}>
                    {dailyWord.partOfSpeech}
                  </span>
                )}
                <button
                  onClick={() => playPronunciation(dailyWord.word)}
                  className="btn-secondary"
                  style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem' }}
                >
                  <Volume2 size={15} />
                  <span>Pronounce</span>
                </button>
              </div>

              <div style={{
                padding: '14px 18px',
                borderRadius: '10px',
                background: 'var(--badge-hindi-bg)',
                border: '1px solid var(--badge-hindi-border)',
                marginBottom: '16px',
              }}>
                <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--badge-hindi-text)' }}>
                  {dailyWord.hindiMeaning}
                </div>
                {dailyWord.romanMeaning && (
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                    Pronunciation / Hinglish: {dailyWord.romanMeaning}
                  </div>
                )}
              </div>

              <p style={{ fontSize: '1.02rem', color: 'var(--text-main)', lineHeight: 1.6, marginBottom: '16px' }}>
                <strong>Meaning:</strong> {dailyWord.englishDefinition}
              </p>

              {dailyWord.exampleSentence && (
                <div style={{
                  padding: '14px 16px',
                  borderRadius: '10px',
                  background: 'var(--bg-subtle)',
                  marginBottom: '16px',
                }}>
                  <div style={{ fontSize: '0.95rem', color: 'var(--text-main)', fontStyle: 'italic' }}>
                    "{dailyWord.exampleSentence}"
                  </div>
                  {dailyWord.exampleHindi && (
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                      {dailyWord.exampleHindi}
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', marginBottom: '22px', fontSize: '0.88rem' }}>
                {dailyWord.synonyms?.length > 0 && (
                  <div>
                    <strong style={{ color: 'var(--accent-emerald)' }}>Synonyms:</strong>{' '}
                    <span style={{ color: 'var(--text-muted)' }}>{dailyWord.synonyms.join(', ')}</span>
                  </div>
                )}
                {dailyWord.antonyms?.length > 0 && (
                  <div>
                    <strong style={{ color: 'var(--accent-rose)' }}>Antonyms:</strong>{' '}
                    <span style={{ color: 'var(--text-muted)' }}>{dailyWord.antonyms.join(', ')}</span>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <button
                  onClick={() => handleSaveWordObject(dailyWord)}
                  disabled={isWordSaved(dailyWord.word) || isSaving}
                  className="btn-primary"
                  style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  {isWordSaved(dailyWord.word) ? <Check size={16} /> : <Bookmark size={16} />}
                  <span>{isWordSaved(dailyWord.word) ? 'Saved in Your Notebook' : 'Save Word of the Day'}</span>
                </button>
                <button
                  onClick={() => handleExplainWithAi(dailyWord.word)}
                  className="btn-secondary"
                  style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <Sparkles size={16} />
                  <span>Deep Dive with AI Coach</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: AI COACH & VOCABULARY QUIZ                                     */}
      {/* ===================================================================== */}
      {activeTab === 'ai' && (
        <div>
          {/* Sub-mode switcher */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '22px', flexWrap: 'wrap' }}>
            {[
              { id: 'explain', label: 'AI Word Explainer', icon: Sparkles },
              { id: 'compare', label: 'Compare Confusing Words', icon: ArrowLeftRight },
              { id: 'quiz', label: 'Vocabulary Quiz', icon: HelpCircle },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  onClick={() => setAiMode(m.id)}
                  className={aiMode === m.id ? 'btn-primary' : 'btn-secondary'}
                  style={{ padding: '8px 16px', borderRadius: '10px', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <Icon size={15} />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* Sub-mode 1: Explain Any Word */}
          {aiMode === 'explain' && (
            <div style={{ maxWidth: '760px', margin: '0 auto' }}>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleExplainWithAi(explainInput);
                }}
                className="glass-panel"
                style={{ display: 'flex', gap: '10px', padding: '10px 14px', marginBottom: '22px', background: 'var(--bg-card)' }}
              >
                <input
                  type="text"
                  value={explainInput}
                  onChange={(e) => setExplainInput(e.target.value)}
                  placeholder="Enter any English word to get simple English + Hindi AI coaching..."
                  style={{
                    flex: 1,
                    background: 'transparent',
                    border: 'none',
                    outline: 'none',
                    color: 'var(--text-main)',
                    fontSize: '0.95rem',
                  }}
                />
                <button type="submit" className="btn-primary" disabled={isExplaining} style={{ padding: '8px 18px' }}>
                  <Sparkles size={15} />
                  <span>{isExplaining ? 'Explaining...' : 'Explain'}</span>
                </button>
              </form>

              {isExplaining && (
                <div className="glass-panel" style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Generating simple English & Hindi explanation...
                </div>
              )}

              {explainResult && !isExplaining && (
                <div className="glass-panel" style={{ padding: '24px 28px', background: 'var(--bg-card)', borderLeft: '4px solid var(--accent-primary)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <h3 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)' }}>
                        {explainResult.word}
                      </h3>
                      <button
                        onClick={() => playPronunciation(explainResult.word)}
                        style={{
                          background: 'var(--bg-subtle)',
                          border: '1px solid var(--border-glass)',
                          borderRadius: '50%',
                          width: '30px',
                          height: '30px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          color: 'var(--text-main)',
                        }}
                      >
                        <Volume2 size={14} />
                      </button>
                    </div>
                    <button
                      onClick={() => handleSaveWordObject(explainResult)}
                      disabled={isWordSaved(explainResult.word)}
                      className="btn-secondary"
                      style={{ fontSize: '0.82rem', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}
                    >
                      {isWordSaved(explainResult.word) ? <Check size={14} /> : <Bookmark size={14} />}
                      <span>{isWordSaved(explainResult.word) ? 'Saved' : 'Save Word'}</span>
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div>
                      <strong style={{ color: 'var(--accent-primary)', fontSize: '0.82rem', textTransform: 'uppercase' }}>
                        Simple English Meaning
                      </strong>
                      <p style={{ margin: '4px 0 0', color: 'var(--text-main)', lineHeight: 1.55 }}>
                        {explainResult.simpleEnglish}
                      </p>
                    </div>

                    <div style={{ padding: '12px 14px', borderRadius: '10px', background: 'var(--badge-hindi-bg)', border: '1px solid var(--badge-hindi-border)' }}>
                      <strong style={{ color: 'var(--badge-hindi-text)', fontSize: '0.82rem', textTransform: 'uppercase' }}>
                        Hindi Explanation (सरल हिंदी में समझें)
                      </strong>
                      <p style={{ margin: '4px 0 0', color: 'var(--badge-hindi-text)', fontWeight: 600, lineHeight: 1.55 }}>
                        {explainResult.hindiExplanation}
                      </p>
                    </div>

                    <div>
                      <strong style={{ color: 'var(--accent-cyan)', fontSize: '0.82rem', textTransform: 'uppercase' }}>
                        Daily Conversation Usage
                      </strong>
                      <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', lineHeight: 1.55 }}>
                        {explainResult.dailyConversationUse}
                      </p>
                    </div>

                    {explainResult.exampleDialogue && (
                      <div style={{ padding: '12px 14px', borderRadius: '10px', background: 'var(--bg-subtle)' }}>
                        <strong style={{ color: 'var(--text-main)', fontSize: '0.82rem' }}>Conversation Example:</strong>
                        <pre style={{ margin: '6px 0 0', fontFamily: 'inherit', whiteSpace: 'pre-wrap', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                          {explainResult.exampleDialogue}
                        </pre>
                      </div>
                    )}

                    {explainResult.relatedWords?.length > 0 && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '0.85rem', color: 'var(--text-main)' }}>Related Words:</strong>
                        {explainResult.relatedWords.map((rw) => (
                          <button
                            key={rw}
                            onClick={() => handleExplainWithAi(rw)}
                            style={{
                              padding: '4px 10px',
                              borderRadius: '999px',
                              border: '1px solid var(--border-glass)',
                              background: 'var(--bg-subtle)',
                              color: 'var(--accent-primary)',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            {rw}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Sub-mode 2: Compare Confusing Words */}
          {aiMode === 'compare' && (
            <div style={{ maxWidth: '760px', margin: '0 auto' }}>
              <form
                onSubmit={handleCompareWords}
                className="glass-panel"
                style={{ padding: '18px 20px', marginBottom: '20px', background: 'var(--bg-card)' }}
              >
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <input
                    type="text"
                    value={compareWord1}
                    onChange={(e) => setCompareWord1(e.target.value)}
                    placeholder="First word (e.g. affect)"
                    style={{
                      flex: 1,
                      minWidth: '140px',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-glass)',
                      color: 'var(--text-main)',
                    }}
                  />
                  <span style={{ fontWeight: 700, color: 'var(--text-subtle)' }}>vs</span>
                  <input
                    type="text"
                    value={compareWord2}
                    onChange={(e) => setCompareWord2(e.target.value)}
                    placeholder="Second word (e.g. effect)"
                    style={{
                      flex: 1,
                      minWidth: '140px',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-glass)',
                      color: 'var(--text-main)',
                    }}
                  />
                  <button type="submit" className="btn-primary" disabled={isComparing} style={{ padding: '10px 20px' }}>
                    <ArrowLeftRight size={15} />
                    <span>{isComparing ? 'Comparing...' : 'Compare'}</span>
                  </button>
                </div>

                {/* Quick popular pairs */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
                  {[
                    ['affect', 'effect'],
                    ['accept', 'except'],
                    ['compliment', 'complement'],
                    ['advice', 'advise'],
                    ['stationary', 'stationery'],
                  ].map(([w1, w2]) => (
                    <button
                      type="button"
                      key={`${w1}-${w2}`}
                      onClick={() => {
                        setCompareWord1(w1);
                        setCompareWord2(w2);
                      }}
                      style={{
                        fontSize: '0.75rem',
                        padding: '4px 10px',
                        borderRadius: '999px',
                        background: 'var(--bg-subtle)',
                        border: '1px solid var(--border-glass)',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                      }}
                    >
                      {w1} vs {w2}
                    </button>
                  ))}
                </div>
              </form>

              {compareResult && !isComparing && (
                <div className="glass-panel" style={{ padding: '24px 28px', background: 'var(--bg-card)', borderLeft: '4px solid var(--accent-cyan)' }}>
                  <h3 style={{ margin: '0 0 14px', fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)' }}>
                    {compareResult.word1} <span style={{ color: 'var(--text-subtle)' }}>vs</span> {compareResult.word2}
                  </h3>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div>
                      <strong style={{ color: 'var(--accent-primary)', fontSize: '0.82rem', textTransform: 'uppercase' }}>
                        Key Difference
                      </strong>
                      <p style={{ margin: '4px 0 0', color: 'var(--text-main)', lineHeight: 1.55 }}>
                        {compareResult.keyDifferenceEnglish}
                      </p>
                    </div>

                    <div style={{ padding: '12px 14px', borderRadius: '10px', background: 'var(--badge-hindi-bg)', border: '1px solid var(--badge-hindi-border)' }}>
                      <strong style={{ color: 'var(--badge-hindi-text)', fontSize: '0.82rem', textTransform: 'uppercase' }}>
                        Hindi Explanation (अंतर समझें)
                      </strong>
                      <p style={{ margin: '4px 0 0', color: 'var(--badge-hindi-text)', fontWeight: 600, lineHeight: 1.55 }}>
                        {compareResult.keyDifferenceHindi}
                      </p>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                      <div style={{ padding: '12px', borderRadius: '10px', background: 'var(--bg-subtle)' }}>
                        <strong style={{ color: 'var(--accent-cyan)' }}>{compareResult.word1}:</strong>
                        <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--text-main)' }}>
                          "{compareResult.word1Example}"
                        </p>
                      </div>
                      <div style={{ padding: '12px', borderRadius: '10px', background: 'var(--bg-subtle)' }}>
                        <strong style={{ color: 'var(--accent-emerald)' }}>{compareResult.word2}:</strong>
                        <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--text-main)' }}>
                          "{compareResult.word2Example}"
                        </p>
                      </div>
                    </div>

                    {compareResult.memoryTrick && (
                      <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                        <strong>Memory Trick:</strong> {compareResult.memoryTrick}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Sub-mode 3: Vocabulary Quiz */}
          {aiMode === 'quiz' && (
            <div style={{ maxWidth: '760px', margin: '0 auto' }}>
              <div className="glass-panel" style={{
                padding: '18px 22px',
                marginBottom: '22px',
                background: 'var(--bg-card)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <select
                    value={quizCategory}
                    onChange={(e) => setQuizCategory(e.target.value)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '8px',
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-glass)',
                      color: 'var(--text-main)',
                    }}
                  >
                    {categoriesList.map((c) => (
                      <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>
                    ))}
                  </select>
                  <select
                    value={quizDifficulty}
                    onChange={(e) => setQuizDifficulty(e.target.value)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '8px',
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-glass)',
                      color: 'var(--text-main)',
                    }}
                  >
                    {difficultiesList.map((d) => (
                      <option key={d} value={d}>{d === 'All' ? 'All Levels' : d}</option>
                    ))}
                  </select>
                </div>

                <button onClick={handleStartQuiz} disabled={isLoadingQuiz} className="btn-primary" style={{ padding: '9px 18px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <RefreshCw size={15} />
                  <span>{isLoadingQuiz ? 'Generating...' : (quizData ? 'New Quiz' : 'Start 5-Question Quiz')}</span>
                </button>
              </div>

              {quizData?.questions?.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {quizCompletedCount === quizData.questions.length && (
                    <div className="glass-panel" style={{
                      padding: '18px 24px',
                      background: 'rgba(16, 185, 129, 0.12)',
                      border: '1px solid rgba(16, 185, 129, 0.35)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--accent-emerald)', fontWeight: 700, fontSize: '1.05rem' }}>
                        <Award size={22} />
                        <span>Quiz Complete! You scored {quizScore} out of {quizData.questions.length}</span>
                      </div>
                    </div>
                  )}

                  {quizData.questions.map((q, qIdx) => {
                    const userChoice = quizAnswers[q.id];
                    const answered = Boolean(userChoice);
                    return (
                      <div key={q.id} className="glass-panel" style={{ padding: '20px 24px', background: 'var(--bg-card)' }}>
                        <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '12px' }}>
                          {qIdx + 1}. {q.question}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                          {q.options.map((opt) => {
                            const isSelected = userChoice === opt;
                            const isCorrect = opt === q.correctAnswer;
                            let borderColor = 'var(--border-glass)';
                            let bg = 'var(--bg-subtle)';
                            if (answered) {
                              if (isCorrect) {
                                borderColor = 'var(--accent-emerald)';
                                bg = 'rgba(16, 185, 129, 0.14)';
                              } else if (isSelected) {
                                borderColor = 'var(--accent-rose)';
                                bg = 'rgba(239, 68, 68, 0.14)';
                              }
                            }
                            return (
                              <button
                                key={opt}
                                disabled={answered}
                                onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                                style={{
                                  textAlign: 'left',
                                  padding: '10px 14px',
                                  borderRadius: '10px',
                                  border: `1px solid ${borderColor}`,
                                  background: bg,
                                  color: 'var(--text-main)',
                                  fontSize: '0.88rem',
                                  cursor: answered ? 'default' : 'pointer',
                                  fontWeight: isSelected || (answered && isCorrect) ? 600 : 400,
                                }}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {answered && (
                          <div style={{ marginTop: '12px', fontSize: '0.84rem', color: 'var(--text-muted)', padding: '8px 12px', borderRadius: '8px', background: 'var(--bg-subtle)' }}>
                            {q.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: MY SAVED WORDS NOTEBOOK                                        */}
      {/* ===================================================================== */}
      {activeTab === 'saved' && (
        <div>
          {/* Quick Lookup & Save Bar */}
          <form
            onSubmit={handleAnalyze}
            className="glass-panel"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '8px 14px',
              maxWidth: '640px',
              margin: '0 auto 24px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-glass)',
            }}
          >
            <Search size={18} color="var(--text-subtle)" style={{ flexShrink: 0 }} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Look up & save any new word (e.g. Articulate, Empathy, Resilient)..."
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: 'var(--text-main)',
                fontSize: '0.95rem',
                fontFamily: 'inherit',
                padding: '6px 0',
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

          {analyzedWord && (
            <div className="glass-panel" style={{
              padding: '24px 30px',
              marginBottom: '28px',
              borderLeft: '4px solid var(--accent-cyan)',
              background: 'var(--bg-card)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <h3 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)' }}>
                    {analyzedWord.word}
                  </h3>
                  {analyzedWord.pronunciation && (
                    <span style={{ fontSize: '0.9rem', color: 'var(--accent-cyan)', fontStyle: 'italic' }}>
                      {analyzedWord.pronunciation}
                    </span>
                  )}
                  <button
                    onClick={() => playPronunciation(analyzedWord.word)}
                    style={{
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-glass)',
                      borderRadius: '50%',
                      width: '30px',
                      height: '30px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      color: 'var(--text-main)',
                    }}
                  >
                    <Volume2 size={14} />
                  </button>
                </div>
                <button
                  onClick={() => handleSaveWordObject(analyzedWord)}
                  disabled={isSaving || isWordSaved(analyzedWord.word)}
                  className="btn-primary"
                  style={{ fontSize: '0.85rem', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  {isWordSaved(analyzedWord.word) ? <Check size={15} /> : <Bookmark size={15} />}
                  <span>{isWordSaved(analyzedWord.word) ? 'Saved' : 'Save to Notebook'}</span>
                </button>
              </div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--badge-hindi-text)', marginBottom: '8px' }}>
                {analyzedWord.hindiTranslation}
              </div>
              <p style={{ margin: '0 0 8px', color: 'var(--text-main)' }}>{analyzedWord.meaning}</p>
              {analyzedWord.exampleSentence && (
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                  "{analyzedWord.exampleSentence}"
                </p>
              )}
            </div>
          )}

          {/* Filter Saved Words */}
          {savedWords.length > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Saved Collection ({filteredSavedWords.length})
              </h3>
              <input
                type="text"
                value={savedFilter}
                onChange={(e) => setSavedFilter(e.target.value)}
                placeholder="Filter saved words..."
                style={{
                  padding: '8px 14px',
                  borderRadius: '10px',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-glass)',
                  color: 'var(--text-main)',
                  fontSize: '0.88rem',
                  minWidth: '220px',
                }}
              />
            </div>
          )}

          {filteredSavedWords.length === 0 ? (
            <div className="glass-panel" style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-card)' }}>
              <Bookmark size={36} style={{ marginBottom: '12px', opacity: 0.5 }} />
              <p style={{ margin: '0 0 8px', fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
                {savedWords.length === 0 ? 'Your vocabulary notebook is empty' : 'No saved words match your filter'}
              </p>
              <p style={{ margin: 0, fontSize: '0.9rem' }}>
                Explore the dictionary or analyze any word above to save your favorite words!
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '16px' }}>
              {filteredSavedWords.map((item) => (
                <div
                  key={item.id}
                  className="glass-panel"
                  style={{
                    padding: '18px 20px',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-glass)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <h4 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)' }}>
                          {item.word}
                        </h4>
                        <button
                          onClick={() => playPronunciation(item.word)}
                          style={{
                            background: 'var(--bg-subtle)',
                            border: '1px solid var(--border-glass)',
                            borderRadius: '50%',
                            width: '26px',
                            height: '26px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            color: 'var(--text-main)',
                          }}
                        >
                          <Volume2 size={13} />
                        </button>
                      </div>

                      <button
                        onClick={() => handleDeleteWord(item.id, item.word)}
                        disabled={deletingId === item.id}
                        style={{
                          background: 'rgba(239, 68, 68, 0.1)',
                          border: '1px solid rgba(239, 68, 68, 0.25)',
                          color: 'var(--accent-rose)',
                          borderRadius: '8px',
                          padding: '5px 8px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.75rem',
                        }}
                        title="Delete word"
                      >
                        <Trash2 size={13} />
                        <span>Delete</span>
                      </button>
                    </div>

                    {item.hindiTranslation && (
                      <div style={{
                        padding: '6px 10px',
                        borderRadius: '8px',
                        background: 'var(--badge-hindi-bg)',
                        border: '1px solid var(--badge-hindi-border)',
                        color: 'var(--badge-hindi-text)',
                        fontSize: '0.88rem',
                        fontWeight: 600,
                        marginBottom: '8px',
                      }}>
                        {item.hindiTranslation}
                      </div>
                    )}

                    <p style={{ margin: '0 0 6px', fontSize: '0.86rem', color: 'var(--text-main)', lineHeight: 1.45 }}>
                      {item.meaning}
                    </p>
                    {item.exampleSentence && (
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                        "{item.exampleSentence}"
                      </p>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '8px', borderTop: '1px solid var(--border-glass)' }}>
                    <button
                      onClick={() => toggleMastery(item.id)}
                      style={{
                        background: item.mastered ? 'rgba(16, 185, 129, 0.15)' : 'var(--bg-subtle)',
                        border: `1px solid ${item.mastered ? 'rgba(16, 185, 129, 0.4)' : 'var(--border-glass)'}`,
                        color: item.mastered ? 'var(--accent-emerald)' : 'var(--text-muted)',
                        borderRadius: '8px',
                        padding: '4px 10px',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                      }}
                    >
                      <Check size={13} />
                      <span>{item.mastered ? 'Mastered' : 'Mark Mastered'}</span>
                    </button>
                    <button
                      onClick={() => handleExplainWithAi(item.word)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--accent-primary)',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Ask AI Coach →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
