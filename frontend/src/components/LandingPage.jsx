import React from 'react';
import { Mic, Award, Sparkles, Flame, CheckCircle, ArrowRight, ShieldCheck, Star, Users, Play, BookOpen, Sun, Moon } from 'lucide-react';

export default function LandingPage({ onOpenAuth, onTryDemo, isBackendConnected, theme = 'dark', toggleTheme }) {
  const features = [
    {
      icon: Mic,
      color: 'var(--accent-primary)',
      title: 'Interactive AI Voice Conversations',
      description: 'Engage in natural, spoken dialogues with a supportive AI mentor. Practice speaking without hesitation anytime, anywhere.'
    },
    {
      icon: Award,
      color: 'var(--accent-cyan)',
      title: 'Professional Mock Interviews',
      description: 'Prepare for Software Engineer, Data Analyst, Product Manager, and HR interviews with tailored questions and rubrics.'
    },
    {
      icon: Sparkles,
      color: '#f59e0b',
      title: 'Instant Grammar & Fluency Coach',
      description: 'Get polite, word-by-word corrections, natural phrasing upgrades, and immediate fluency, grammar, and vocabulary scoring.'
    },
    {
      icon: BookOpen,
      color: 'var(--accent-emerald)',
      title: 'Vocabulary Notebook & Hindi Translations',
      description: 'Learn contextual business and technical vocabulary with exact Hindi translations, clear pronunciation guides, and flashcards.'
    },
    {
      icon: Flame,
      color: '#ec4899',
      title: 'Daily Streaks & Gamification',
      description: 'Build regular speaking habits with daily challenges, XP rewards, achievement badges, and competitive leaderboard rankings.'
    },
    {
      icon: ShieldCheck,
      color: '#38bdf8',
      title: 'Private & Personalized Learning',
      description: 'Your practice sessions, interview reports, and learning curves are saved securely so you can monitor your growth over time.'
    }
  ];

  const stats = [
    { value: '10,000+', label: 'Spoken Conversations' },
    { value: '95%', label: 'Fluency Improvement' },
    { value: 'Instant', label: 'Real-Time Corrections' },
    { value: '24 / 7', label: 'Personal Voice Coaching' },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Landing Navbar */}
      <header className="glass-panel" style={{
        margin: '12px 24px',
        padding: '14px 28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: '12px',
        zIndex: 40
      }}>
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            background: 'var(--accent-gradient)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Mic size={20} color="#ffffff" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
              TalkMate<span className="gradient-text">.AI</span>
            </h1>
          </div>
        </div>

        {/* Status & CTA buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 12px',
            borderRadius: '999px',
            background: isBackendConnected ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
            fontSize: '0.76rem',
            fontWeight: 600,
            color: isBackendConnected ? 'var(--accent-emerald)' : 'var(--accent-amber)'
          }}>
            <span className="pulse-dot" style={{ backgroundColor: isBackendConnected ? 'var(--accent-emerald)' : 'var(--accent-amber)' }}></span>
            <span>{isBackendConnected ? 'AI Coach Online' : 'Connecting...'}</span>
          </div>

          {toggleTheme && (
            <button
              onClick={toggleTheme}
              title={theme === 'dark' ? "Switch to Light Mode" : "Switch to Dark Mode"}
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid var(--border-glass)',
                borderRadius: '8px',
                padding: '7px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              {theme === 'dark' ? <Sun size={16} color="#fbbf24" /> : <Moon size={16} color="#6366f1" />}
            </button>
          )}

          <button
            onClick={() => onOpenAuth('login')}
            className="btn-secondary"
            style={{ padding: '8px 16px', fontSize: '0.88rem' }}
          >
            Sign In
          </button>

          <button
            onClick={() => onOpenAuth('signup')}
            className="btn-primary"
            style={{ padding: '8px 20px', fontSize: '0.88rem' }}
          >
            <span>Sign Up Free</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section style={{
        maxWidth: '1100px',
        margin: '0 auto',
        padding: '60px 24px 40px',
        textAlign: 'center'
      }}>
        {/* Top Feature Badge */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '6px 16px',
          borderRadius: '999px',
          background: 'rgba(99, 102, 241, 0.12)',
          border: '1px solid rgba(99, 102, 241, 0.3)',
          color: 'var(--accent-primary)',
          fontSize: '0.82rem',
          fontWeight: 700,
          marginBottom: '20px'
        }}>
          <Sparkles size={14} />
          <span>Next-Gen English Communication Coach • Voice & Real-Time Feedback</span>
        </div>

        {/* Hero Title */}
        <h2 style={{
          fontSize: 'clamp(2.4rem, 5vw, 3.8rem)',
          fontWeight: 800,
          lineHeight: 1.15,
          marginBottom: '20px',
          letterSpacing: '-0.03em'
        }}>
          Speak English with <span className="gradient-text">Unshakable Confidence</span> in Interviews & Work
        </h2>

        {/* Hero Subtitle */}
        <p style={{
          fontSize: '1.15rem',
          color: 'var(--text-muted)',
          maxWidth: '740px',
          margin: '0 auto 36px',
          lineHeight: 1.65
        }}>
          Overcome nervousness, correct grammar in real-time, and master professional vocabulary with your personal 24/7 AI communication mentor.
        </p>

        {/* Action Buttons */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '16px',
          flexWrap: 'wrap',
          marginBottom: '50px'
        }}>
          <button
            onClick={() => onOpenAuth('signup')}
            className="btn-primary"
            style={{ padding: '14px 32px', fontSize: '1.05rem', borderRadius: '12px' }}
          >
            <span>Create Free Account (Sign Up)</span>
            <ArrowRight size={18} />
          </button>

          <button
            onClick={onTryDemo}
            className="btn-secondary"
            style={{ padding: '14px 26px', fontSize: '1.05rem', borderRadius: '12px' }}
          >
            <Play size={18} color="var(--accent-cyan)" />
            <span>Try Instant Voice Demo</span>
          </button>
        </div>

        {/* Interactive Hero Visual Showcase */}
        <div className="glass-panel" style={{
          maxWidth: '840px',
          margin: '0 auto',
          padding: '30px',
          borderRadius: '24px',
          background: theme === 'light' ? 'var(--bg-card)' : 'radial-gradient(ellipse at center, rgba(30, 27, 75, 0.5) 0%, rgba(15, 23, 42, 0.8) 100%)',
          border: '1px solid var(--border-glass)',
          boxShadow: 'var(--shadow-card)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444' }} />
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f59e0b' }} />
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981' }} />
              <span style={{ fontSize: '0.8rem', color: 'var(--text-subtle)', marginLeft: '8px' }}>Live AI Coach Evaluation Session</span>
            </div>
            <span style={{ fontSize: '0.78rem', padding: '3px 10px', borderRadius: '6px', background: 'rgba(16, 185, 129, 0.15)', color: 'var(--accent-emerald)', fontWeight: 700 }}>
              9.2/10 Fluency Score
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px', textAlign: 'left' }}>
            {/* User Quote */}
            <div style={{ background: 'var(--bg-subtle)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
              <div style={{ fontSize: '0.74rem', color: '#f87171', fontWeight: 700, marginBottom: '6px' }}>ORIGINAL SPOKEN SENTENCE</div>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', fontStyle: 'italic', margin: 0 }}>
                "Yesterday in my interview I was not able to explained the project properly."
              </p>
            </div>

            {/* AI Upgrade */}
            <div style={{ background: 'rgba(16, 185, 129, 0.08)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--accent-emerald)', fontWeight: 700, marginBottom: '6px' }}>POLISHED BUSINESS VERSION</div>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-main)', fontWeight: 600, margin: 0 }}>
                "Yesterday in my interview, I struggled to articulate the project's technical architecture clearly."
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Counter Bar (User & Feature focused) */}
      <section style={{
        maxWidth: '1000px',
        margin: '40px auto 70px',
        padding: '0 24px'
      }}>
        <div className="glass-panel" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '24px',
          padding: '28px',
          textAlign: 'center'
        }}>
          {stats.map((s, idx) => (
            <div key={idx}>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '4px' }}>
                {s.value}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section style={{
        maxWidth: '1100px',
        margin: '0 auto 80px',
        padding: '0 24px'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h3 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '10px' }}>
            Built for Real-World English <span className="gradient-text">Breakthroughs</span>
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.96rem' }}>
            Everything you need to transform your communication skills from hesitant to articulate.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '20px'
        }}>
          {features.map((f, idx) => {
            const Icon = f.icon;
            return (
              <div
                key={idx}
                className="glass-panel glass-panel-interactive"
                style={{ padding: '28px' }}
              >
                <div style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '12px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '18px'
                }}>
                  <Icon size={22} color={f.color} />
                </div>
                <h4 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '10px' }}>
                  {f.title}
                </h4>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  {f.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section style={{
        maxWidth: '1000px',
        margin: '0 auto 80px',
        padding: '0 24px',
        textAlign: 'center'
      }}>
        <div className="glass-panel" style={{
          padding: '50px 30px',
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(6, 182, 212, 0.15) 100%)',
          border: '1px solid rgba(99, 102, 241, 0.3)'
        }}>
          <h3 style={{ fontSize: '2.2rem', fontWeight: 800, marginBottom: '14px' }}>
            Start Practicing Your Spoken English Today
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '1rem', maxWidth: '600px', margin: '0 auto 28px' }}>
            Join thousands of learners mastering fluent communication and cracking job interviews.
          </p>
          <button
            onClick={() => onOpenAuth('signup')}
            className="btn-primary"
            style={{ padding: '14px 34px', fontSize: '1.05rem', borderRadius: '12px' }}
          >
            <span>Create Free Account (Sign Up)</span>
            <ArrowRight size={18} />
          </button>
        </div>
      </section>
    </div>
  );
}
