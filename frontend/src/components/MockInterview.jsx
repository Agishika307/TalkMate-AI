import React, { useState, useEffect } from 'react';
import { Award, Briefcase, CheckCircle, AlertTriangle, ArrowRight, RefreshCw, Send, Mic, MicOff, Star } from 'lucide-react';
import confetti from 'canvas-confetti';
import { getInterviewRoles, startInterviewSession, getInterviewReport, sendChatMessage } from '../api/client';

export default function MockInterview() {
  const [roles, setRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState('Software Engineer');
  const [level, setLevel] = useState('intermediate');
  const [isStarted, setIsStarted] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [sessionId, setSessionId] = useState(null);
  const [history, setHistory] = useState([]);
  const [userAnswer, setUserAnswer] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [report, setReport] = useState(null);
  const [isListening, setIsListening] = useState(false);

  useEffect(() => {
    getInterviewRoles().then(r => {
      if (r && r.length) {
        setRoles(r);
        setSelectedRole(r[0]);
      }
    });
  }, []);

  const handleStartInterview = async () => {
    setIsLoading(true);
    setReport(null);
    try {
      const session = await startInterviewSession(selectedRole, level);
      setSessionId(session.session_id);
      setIsStarted(true);
      setCurrentStep(1);

      // Initial Interviewer Question
      const firstQuestion = {
        role: 'ai',
        content: `Welcome to your mock interview for the ${selectedRole} position! Let's start: Could you introduce yourself and walk me through a complex technical problem you solved recently?`
      };
      setHistory([firstQuestion]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!userAnswer.trim() || isLoading) return;

    const answer = userAnswer;
    setUserAnswer('');
    setIsLoading(true);

    const newHistory = [...history, { role: 'user', content: answer }];
    setHistory(newHistory);

    if (currentStep >= 4) {
      // Complete interview and generate report!
      setTimeout(async () => {
        const finalReport = await getInterviewReport(sessionId || `interview_${Date.now()}`);
        setReport(finalReport);
        setIsLoading(false);
        try {
          confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
        } catch {}
      }, 1000);
      return;
    }

    try {
      // Fetch Next Question from AI
      const result = await sendChatMessage(
        answer,
        newHistory.map(h => ({ role: h.role, content: h.content })),
        'interview',
        selectedRole,
        level
      );

      setHistory(prev => [...prev, {
        role: 'ai',
        content: result.conversational || result.response,
        feedback: result.feedback,
        scores: result.scores
      }]);
      setCurrentStep(prev => prev + 1);
    } catch {
      // Mock follow-up if server is offline
      setHistory(prev => [...prev, {
        role: 'ai',
        content: `Good explanation. How do you approach scalability and database performance optimization under heavy read and write workloads?`
      }]);
      setCurrentStep(prev => prev + 1);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMicToggle = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition isn't supported in this browser.");
      return;
    }

    if (isListening) {
      setIsListening(false);
    } else {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      recognition.onstart = () => setIsListening(true);
      recognition.onresult = (e) => {
        setUserAnswer(e.results[0][0].transcript);
        setIsListening(false);
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
      recognition.start();
    }
  };

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', padding: '0 20px 40px' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '28px' }}>
        <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>
          AI Mock <span className="gradient-text">Interview Simulator</span>
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
          Real-time role-specific technical & behavioral evaluation powered by Spring Boot & Gemini
        </p>
      </div>

      {!isStarted ? (
        /* Configuration Card */
        <div className="glass-panel" style={{ padding: '36px', maxWidth: '640px', margin: '0 auto' }}>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Briefcase size={20} color="var(--accent-primary)" />
            <span>Select Target Role & Experience</span>
          </h3>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px' }}>
              Position / Role
            </label>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '10px',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-input)',
                color: 'var(--text-main)',
                fontSize: '0.95rem',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              {roles.map(r => (
                <option key={r} value={r} style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}>{r}</option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: '28px' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px' }}>
              Difficulty Level
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
              {['beginner', 'intermediate', 'advanced'].map(l => (
                <button
                  key={l}
                  onClick={() => setLevel(l)}
                  style={{
                    padding: '10px',
                    borderRadius: '10px',
                    border: 'none',
                    textTransform: 'capitalize',
                    background: level === l ? 'var(--accent-gradient)' : 'rgba(255, 255, 255, 0.05)',
                    color: level === l ? '#ffffff' : 'var(--text-muted)',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleStartInterview}
            disabled={isLoading}
            className="btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '14px' }}
          >
            {isLoading ? <RefreshCw size={18} className="spin" /> : <Award size={18} />}
            <span>Begin Mock Interview Session</span>
          </button>
        </div>
      ) : report ? (
        /* Final Interview Evaluation Report */
        <div className="glass-panel" style={{ padding: '36px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-emerald)', textTransform: 'uppercase' }}>
                Interview Complete
              </span>
              <h3 style={{ fontSize: '1.6rem', fontWeight: 800 }}>
                Performance Evaluation: {selectedRole}
              </h3>
            </div>
            <button
              onClick={() => { setIsStarted(false); setReport(null); }}
              className="btn-secondary"
            >
              Start Another Interview
            </button>
          </div>

          {/* Overall Score Banner */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(6, 182, 212, 0.15) 100%)',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            borderRadius: '16px',
            padding: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-around',
            flexWrap: 'wrap',
            gap: '16px',
            marginBottom: '28px'
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--accent-cyan)' }}>
                {report.scores?.overall || 8.6}/10
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Overall Score</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent-emerald)' }}>
                {report.scores?.technical_accuracy || 8.5}/10
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Technical Accuracy</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 700, color: '#f59e0b' }}>
                {report.scores?.communication || 8.9}/10
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Communication</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 700, color: '#ec4899' }}>
                {report.scores?.confidence || 8.8}/10
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Confidence</div>
            </div>
          </div>

          {/* Strengths & Weaknesses Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '24px' }}>
            {/* Strengths */}
            <div style={{ background: 'rgba(16, 185, 129, 0.05)', padding: '20px', borderRadius: '14px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
              <h4 style={{ color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', fontSize: '1rem' }}>
                <CheckCircle size={18} />
                <span>Key Strengths</span>
              </h4>
              <ul style={{ paddingLeft: '20px', fontSize: '0.88rem', color: 'var(--text-main)', lineHeight: 1.7 }}>
                {report.strengths?.map((s, idx) => (
                  <li key={idx} style={{ marginBottom: '6px' }}>{s}</li>
                ))}
              </ul>
            </div>

            {/* Areas for Improvement */}
            <div style={{ background: 'rgba(244, 63, 94, 0.05)', padding: '20px', borderRadius: '14px', border: '1px solid rgba(244, 63, 94, 0.2)' }}>
              <h4 style={{ color: 'var(--accent-rose)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', fontSize: '1rem' }}>
                <AlertTriangle size={18} />
                <span>Areas to Polish</span>
              </h4>
              <ul style={{ paddingLeft: '20px', fontSize: '0.88rem', color: 'var(--text-main)', lineHeight: 1.7 }}>
                {report.weaknesses?.map((w, idx) => (
                  <li key={idx} style={{ marginBottom: '6px' }}>{w}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Improvement Action Plan */}
          <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '20px', borderRadius: '14px', border: '1px solid var(--border-glass)' }}>
            <h4 style={{ color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', fontSize: '1rem' }}>
              <Star size={18} />
              <span>Recommended Action Plan</span>
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {report.improvement_plan?.map((p, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                  <ArrowRight size={14} color="var(--accent-cyan)" />
                  <span>{p}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Live Interview Exchange Screen */
        <div className="glass-panel" style={{ padding: '28px' }}>
          {/* Progress bar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>
              Question {currentStep} of 4 • {selectedRole}
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-subtle)' }}>
              Level: {level}
            </span>
          </div>

          <div style={{ height: '4px', background: 'rgba(255, 255, 255, 0.1)', borderRadius: '2px', marginBottom: '24px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${(currentStep / 4) * 100}%`, background: 'var(--accent-gradient)', transition: 'width 0.3s' }} />
          </div>

          {/* Interview Dialog Stream */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minHeight: '260px', marginBottom: '24px' }}>
            {history.map((h, i) => (
              <div
                key={i}
                style={{
                  padding: '16px 20px',
                  borderRadius: '14px',
                  background: h.role === 'ai' ? 'var(--bg-subtle)' : 'var(--bg-card)',
                  border: h.role === 'ai' ? '1px solid var(--border-focus)' : '1px solid var(--border-glass)',
                  boxShadow: 'var(--shadow-card)'
                }}
              >
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: h.role === 'ai' ? 'var(--accent-primary)' : 'var(--text-muted)', marginBottom: '6px' }}>
                  {h.role === 'ai' ? `Interviewer (${selectedRole})` : 'Your Answer'}
                </div>
                <div style={{ fontSize: '0.94rem', color: 'var(--text-main)', lineHeight: 1.6 }}>
                  {h.content}
                </div>
              </div>
            ))}

            {isLoading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                <RefreshCw size={16} className="spin" />
                <span>Interviewer is evaluating your response...</span>
              </div>
            )}
          </div>

          {/* User Answer Input Bar */}
          <div style={{ display: 'flex', gap: '10px' }}>
            <textarea
              rows={3}
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              placeholder="Speak or type your answer clearly..."
              style={{
                flex: 1,
                padding: '12px 16px',
                borderRadius: '12px',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-input)',
                color: 'var(--text-main)',
                fontSize: '0.92rem',
                outline: 'none',
                resize: 'none',
                fontFamily: 'inherit'
              }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                onClick={handleMicToggle}
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-glass)',
                  background: isListening ? '#ef4444' : 'var(--bg-subtle)',
                  color: isListening ? '#ffffff' : 'var(--text-main)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                title="Dictate Answer"
              >
                {isListening ? <MicOff size={18} /> : <Mic size={18} />}
              </button>
              <button
                onClick={handleSubmitAnswer}
                disabled={isLoading || !userAnswer.trim()}
                className="btn-primary"
                style={{ padding: '0 16px', height: '44px' }}
              >
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
