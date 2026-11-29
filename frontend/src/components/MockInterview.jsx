import React, { useState, useEffect, useRef } from 'react';
import {
  Award, Briefcase, CheckCircle, AlertTriangle, RefreshCw,
  Send, Mic, MicOff, Volume2, VolumeX, Upload, FileText, X
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  getInterviewRoles,
  generateResumeInterviewQuestions,
  evaluateInterviewSessionApi
} from '../api/client';

export default function MockInterview({ currentUser }) {
  const [roles, setRoles] = useState([
    'Software Engineer',
    'Product Manager',
    'Data Scientist',
    'Full Stack Developer',
    'AI / ML Engineer',
    'Business Analyst',
  ]);
  const [selectedRole, setSelectedRole] = useState('Software Engineer');
  const [level, setLevel] = useState('intermediate');
  const [resumeFile, setResumeFile] = useState(null);
  const [detectedSkills, setDetectedSkills] = useState([]);

  const [isStarted, setIsStarted] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [qaHistory, setQaHistory] = useState([]);
  const [userAnswer, setUserAnswer] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [report, setReport] = useState(null);

  const [isListening, setIsListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const recognitionRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    getInterviewRoles().then((r) => {
      if (Array.isArray(r) && r.length > 0) {
        setRoles(r);
        setSelectedRole(r[0]);
      }
    });
    return () => {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch {}
      }
    };
  }, []);

  const speakQuestion = (text) => {
    if (!window.speechSynthesis || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.98;
    window.speechSynthesis.speak(utterance);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setErrorMsg('');
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setErrorMsg('Please upload your Resume / CV in PDF format (.pdf).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setErrorMsg('PDF file size must be under 8 MB.');
      return;
    }
    setResumeFile(file);
  };

  const handleStartInterview = async () => {
    setIsLoading(true);
    setReport(null);
    setErrorMsg('');
    try {
      const res = await generateResumeInterviewQuestions({
        file: resumeFile,
        role: selectedRole,
        level,
      });

      const generated = Array.isArray(res?.questions) && res.questions.length > 0
        ? res.questions.slice(0, 10)
        : ['Tell me about yourself and your background for this role.'];

      setQuestions(generated);
      setDetectedSkills(Array.isArray(res?.detectedSkills) ? res.detectedSkills : []);
      setQaHistory([]);
      setCurrentIdx(0);
      setIsStarted(true);

      if (autoSpeak) {
        speakQuestion(`Question 1. ${generated[0]}`);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Could not start mock interview. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!userAnswer.trim() || isLoading || isEvaluating) return;

    if (isListening && recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      setIsListening(false);
    }

    const currentQuestion = questions[currentIdx];
    const updatedQa = [
      ...qaHistory,
      { question: currentQuestion, answer: userAnswer.trim() },
    ];
    setQaHistory(updatedQa);
    setUserAnswer('');

    const nextIdx = currentIdx + 1;
    if (nextIdx < questions.length) {
      setCurrentIdx(nextIdx);
      if (autoSpeak) {
        speakQuestion(`Question ${nextIdx + 1}. ${questions[nextIdx]}`);
      }
    } else {
      // All 10 questions answered -> Evaluate full session
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      setIsEvaluating(true);
      try {
        const evalResult = await evaluateInterviewSessionApi({
          role: selectedRole,
          level,
          qaList: updatedQa,
          userId: currentUser?.id || null,
        });
        setReport(evalResult);
        try {
          confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
        } catch {}
      } catch (err) {
        setErrorMsg(err.message || 'Evaluation failed.');
      } finally {
        setIsEvaluating(false);
      }
    }
  };

  const handleMicToggle = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setErrorMsg("Voice input isn't supported in this browser. Please type your answer below.");
      return;
    }

    if (isListening) {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch {}
      }
      setIsListening(false);
    } else {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.onstart = () => setIsListening(true);
      recognition.onresult = (e) => {
        let transcript = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          if (e.results[i].isFinal) {
            transcript += e.results[i][0].transcript + ' ';
          }
        }
        if (transcript.trim()) {
          setUserAnswer((prev) => (prev ? `${prev} ${transcript.trim()}` : transcript.trim()));
        }
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
      recognition.start();
    }
  };

  const resetInterview = () => {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setIsStarted(false);
    setReport(null);
    setQuestions([]);
    setQaHistory([]);
    setCurrentIdx(0);
    setUserAnswer('');
  };

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', padding: '0 20px 48px' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '28px' }}>
        <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)' }}>
          AI Mock <span className="gradient-text">Interview Simulator</span>
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
          Upload your PDF Resume/CV, practice 10 tailored voice & text questions, and get instant evaluation
        </p>
      </div>

      {errorMsg && (
        <div style={{
          maxWidth: '680px',
          margin: '0 auto 18px',
          padding: '12px 16px',
          borderRadius: '10px',
          background: 'rgba(239, 68, 68, 0.12)',
          border: '1px solid rgba(239, 68, 68, 0.35)',
          color: 'var(--accent-rose)',
          fontSize: '0.9rem',
          fontWeight: 600,
        }}>
          {errorMsg}
        </div>
      )}

      {!isStarted ? (
        /* Configuration Card */
        <div className="glass-panel" style={{ padding: '32px', maxWidth: '660px', margin: '0 auto', background: 'var(--bg-card)' }}>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-main)' }}>
            <Briefcase size={20} color="var(--accent-primary)" />
            <span>Configure Your 10-Question Interview</span>
          </h3>

          {/* Role Selection */}
          <div style={{ marginBottom: '18px' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px' }}>
              Target Job Role
            </label>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '10px',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-glass)',
                color: 'var(--text-main)',
                fontSize: '0.95rem',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              {roles.map((r) => (
                <option key={r} value={r} style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          {/* Difficulty Level */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px' }}>
              Experience / Difficulty Level
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
              {['beginner', 'intermediate', 'advanced'].map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLevel(l)}
                  style={{
                    padding: '10px',
                    borderRadius: '10px',
                    border: level === l ? 'none' : '1px solid var(--border-glass)',
                    textTransform: 'capitalize',
                    background: level === l ? 'var(--accent-gradient)' : 'var(--bg-subtle)',
                    color: level === l ? '#ffffff' : 'var(--text-main)',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          {/* PDF Resume / CV Upload */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px' }}>
              Upload Resume / CV (PDF Format) — Optional but Recommended
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />

            {!resumeFile ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: '2px dashed var(--border-glass)',
                  borderRadius: '12px',
                  padding: '22px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  background: 'var(--bg-subtle)',
                  color: 'var(--text-muted)',
                }}
              >
                <Upload size={26} color="var(--accent-primary)" style={{ marginBottom: '8px' }} />
                <div style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-main)' }}>
                  Click to upload your Resume / CV (.pdf)
                </div>
                <div style={{ fontSize: '0.78rem', marginTop: '4px' }}>
                  Questions will be tailored to your skills, projects & selected role (Max 8 MB)
                </div>
              </div>
            ) : (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                borderRadius: '10px',
                background: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                color: 'var(--text-main)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <FileText size={20} color="var(--accent-emerald)" />
                  <div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 700 }}>{resumeFile.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {(resumeFile.size / 1024).toFixed(1)} KB • Ready for tailored questions
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setResumeFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--accent-rose)',
                    cursor: 'pointer',
                    padding: '4px',
                  }}
                  title="Remove PDF"
                >
                  <X size={18} />
                </button>
              </div>
            )}
          </div>

          <button
            onClick={handleStartInterview}
            disabled={isLoading}
            className="btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '14px', fontSize: '0.98rem' }}
          >
            {isLoading ? <RefreshCw size={18} /> : <Award size={18} />}
            <span>{isLoading ? 'Analyzing Resume & Generating 10 Questions...' : 'Start 10-Question Mock Interview'}</span>
          </button>
        </div>
      ) : isEvaluating ? (
        <div className="glass-panel" style={{ padding: '48px 24px', textAlign: 'center', maxWidth: '640px', margin: '0 auto', background: 'var(--bg-card)' }}>
          <RefreshCw size={36} color="var(--accent-primary)" style={{ marginBottom: '14px' }} />
          <h3 style={{ margin: '0 0 8px', color: 'var(--text-main)' }}>Evaluating Your 10 Interview Answers...</h3>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            Calculating grammar, fluency, confidence, and role relevance scores.
          </p>
        </div>
      ) : report ? (
        /* Final Interview Evaluation Report */
        <div className="glass-panel" style={{ padding: '32px', background: 'var(--bg-card)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-emerald)', textTransform: 'uppercase' }}>
                10-Question Interview Complete
              </span>
              <h3 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', margin: '4px 0 0' }}>
                Evaluation Result: {selectedRole}
              </h3>
            </div>
            <button onClick={resetInterview} className="btn-secondary">
              Start Another Interview
            </button>
          </div>

          {/* Score Banner */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.14) 0%, rgba(6, 182, 212, 0.14) 100%)',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            borderRadius: '16px',
            padding: '22px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
            gap: '16px',
            marginBottom: '24px',
            textAlign: 'center',
          }}>
            <div>
              <div style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--accent-cyan)' }}>
                {report.overallScore ?? 78}/100
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Overall Score</div>
            </div>
            <div>
              <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--accent-emerald)' }}>
                {report.grammarScore ?? 8.0}/10
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Grammar</div>
            </div>
            <div>
              <div style={{ fontSize: '1.8rem', fontWeight: 700, color: '#f59e0b' }}>
                {report.fluencyScore ?? 7.8}/10
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Fluency</div>
            </div>
            <div>
              <div style={{ fontSize: '1.8rem', fontWeight: 700, color: '#ec4899' }}>
                {report.confidenceScore ?? 7.6}/10
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Confidence</div>
            </div>
          </div>

          {report.summary && (
            <div style={{
              padding: '16px 20px',
              borderRadius: '12px',
              background: 'var(--bg-subtle)',
              marginBottom: '22px',
              color: 'var(--text-main)',
              lineHeight: 1.6,
              fontSize: '0.95rem',
            }}>
              {report.summary}
            </div>
          )}

          {/* Strengths & Improvements */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '18px', marginBottom: '26px' }}>
            <div style={{ background: 'rgba(16, 185, 129, 0.06)', padding: '18px', borderRadius: '14px', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
              <h4 style={{ color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', fontSize: '1rem' }}>
                <CheckCircle size={18} />
                <span>Key Strengths</span>
              </h4>
              <ul style={{ paddingLeft: '20px', fontSize: '0.88rem', color: 'var(--text-main)', lineHeight: 1.65, margin: 0 }}>
                {report.strengths?.map((s, idx) => (
                  <li key={idx} style={{ marginBottom: '5px' }}>{s}</li>
                ))}
              </ul>
            </div>

            <div style={{ background: 'rgba(244, 63, 94, 0.06)', padding: '18px', borderRadius: '14px', border: '1px solid rgba(244, 63, 94, 0.25)' }}>
              <h4 style={{ color: 'var(--accent-rose)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', fontSize: '1rem' }}>
                <AlertTriangle size={18} />
                <span>Areas to Improve</span>
              </h4>
              <ul style={{ paddingLeft: '20px', fontSize: '0.88rem', color: 'var(--text-main)', lineHeight: 1.65, margin: 0 }}>
                {report.improvements?.map((w, idx) => (
                  <li key={idx} style={{ marginBottom: '5px' }}>{w}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Per-Question Reviews */}
          {Array.isArray(report.questionReviews) && report.questionReviews.length > 0 && (
            <div>
              <h4 style={{ margin: '0 0 14px', fontSize: '1.05rem', color: 'var(--text-main)' }}>
                Question-by-Question Review
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {report.questionReviews.map((qr, idx) => (
                  <div key={idx} style={{
                    padding: '14px 16px',
                    borderRadius: '12px',
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--border-glass)',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                      <strong style={{ color: 'var(--text-main)', fontSize: '0.9rem' }}>
                        Q{idx + 1}: {qr.question}
                      </strong>
                      <span style={{
                        padding: '2px 10px',
                        borderRadius: '999px',
                        background: 'rgba(99, 102, 241, 0.15)',
                        color: 'var(--accent-primary)',
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        flexShrink: 0,
                      }}>
                        {qr.score}/10
                      </span>
                    </div>
                    {qr.answer && (
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
                        <strong>Your answer:</strong> {qr.answer}
                      </div>
                    )}
                    <div style={{ fontSize: '0.84rem', color: 'var(--accent-cyan)' }}>
                      {qr.feedback}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Active 10-Question Interview Screen */
        <div className="glass-panel" style={{ padding: '28px', background: 'var(--bg-card)' }}>
          {/* Top Bar: Progress & Voice Toggle */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
            <div>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--accent-primary)', textTransform: 'uppercase' }}>
                Question {currentIdx + 1} of {questions.length} • {selectedRole}
              </span>
              {detectedSkills.length > 0 && (
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Resume skills detected: {detectedSkills.slice(0, 6).join(', ')}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => speakQuestion(questions[currentIdx])}
                className="btn-secondary"
                style={{ padding: '6px 12px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '5px' }}
              >
                <Volume2 size={15} />
                <span>Replay Voice</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !autoSpeak;
                  setAutoSpeak(next);
                  if (!next && window.speechSynthesis) window.speechSynthesis.cancel();
                }}
                className="btn-secondary"
                style={{ padding: '6px 12px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '5px' }}
              >
                {autoSpeak ? <Volume2 size={15} /> : <VolumeX size={15} />}
                <span>{autoSpeak ? 'Auto Voice: ON' : 'Auto Voice: OFF'}</span>
              </button>
              <button
                type="button"
                onClick={resetInterview}
                className="btn-secondary"
                style={{ padding: '6px 12px', fontSize: '0.82rem' }}
              >
                Exit
              </button>
            </div>
          </div>

          {/* Progress Bar */}
          <div style={{ height: '6px', borderRadius: '999px', background: 'var(--bg-subtle)', overflow: 'hidden', marginBottom: '22px' }}>
            <div style={{
              height: '100%',
              width: `${((currentIdx + 1) / questions.length) * 100}%`,
              background: 'var(--accent-gradient)',
              transition: 'width 0.3s ease',
            }} />
          </div>

          {/* Current Displayed Question */}
          <div style={{
            padding: '22px 24px',
            borderRadius: '14px',
            background: 'var(--bg-subtle)',
            borderLeft: '4px solid var(--accent-primary)',
            marginBottom: '22px',
          }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-cyan)', textTransform: 'uppercase', marginBottom: '6px' }}>
              Interviewer Question
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', lineHeight: 1.5 }}>
              {questions[currentIdx]}
            </div>
          </div>

          {/* Previous Answers Summary (Collapsible/Scrollable) */}
          {qaHistory.length > 0 && (
            <div style={{ maxHeight: '150px', overflowY: 'auto', marginBottom: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {qaHistory.map((item, idx) => (
                <div key={idx} style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  background: 'var(--bg-subtle)',
                  fontSize: '0.8rem',
                  color: 'var(--text-muted)',
                }}>
                  <strong>Q{idx + 1}:</strong> {item.answer.slice(0, 120)}{item.answer.length > 120 ? '...' : ''}
                </div>
              ))}
            </div>
          )}

          {/* Answer Input (Voice + Text) */}
          <div>
            <textarea
              rows={4}
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              placeholder="Speak into the microphone or type your interview answer here..."
              style={{
                width: '100%',
                padding: '14px 16px',
                borderRadius: '12px',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-glass)',
                color: 'var(--text-main)',
                fontSize: '0.95rem',
                fontFamily: 'inherit',
                resize: 'vertical',
                outline: 'none',
                marginBottom: '14px',
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <button
                type="button"
                onClick={handleMicToggle}
                className={isListening ? 'btn-primary' : 'btn-secondary'}
                style={{
                  padding: '10px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: isListening ? 'var(--accent-rose)' : undefined,
                }}
              >
                {isListening ? <MicOff size={17} /> : <Mic size={17} />}
                <span>{isListening ? 'Stop Voice Recording' : 'Answer with Voice'}</span>
              </button>

              <button
                type="button"
                onClick={handleSubmitAnswer}
                disabled={!userAnswer.trim() || isLoading}
                className="btn-primary"
                style={{ padding: '10px 22px', display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                <Send size={16} />
                <span>{currentIdx + 1 >= questions.length ? 'Submit & Finish Interview' : 'Next Question'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
