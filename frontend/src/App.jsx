import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import VoiceConversation from './components/VoiceConversation';
import MockInterview from './components/MockInterview';
import VocabularyNotebook from './components/VocabularyNotebook';
import ProgressDashboard from './components/ProgressDashboard';
import LandingPage from './components/LandingPage';
import AuthModal from './components/AuthModal';
import { checkBackendHealth } from './api/client';
import { logOutFirebase } from './firebase';
import { Sparkles, ArrowRight, Sun, Moon, ExternalLink } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('conversation');
  const [isBackendConnected, setIsBackendConnected] = useState(true);

  // Theme state: 'dark' | 'light' persisted in localStorage
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('talkmate_theme') || 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('talkmate_theme', theme);
    } catch {}
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Authentication state persisted in localStorage
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('talkmate_user');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  // Auth modal control
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('signup'); // 'signup' | 'login'

  // View state: if authenticated, shows app dashboard; if null, shows landing page
  const [showLandingPreview, setShowLandingPreview] = useState(false);

  useEffect(() => {
    // Check initial connection and ping every 10 seconds
    const checkHealth = async () => {
      const ok = await checkBackendHealth();
      setIsBackendConnected(ok);
    };

    checkHealth();
    const interval = setInterval(checkHealth, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleOpenAuth = (mode = 'signup') => {
    setAuthMode(mode);
    setIsAuthOpen(true);
  };

  const handleAuthSuccess = (user) => {
    setCurrentUser(user);
    try {
      localStorage.setItem('talkmate_user', JSON.stringify(user));
    } catch (e) {
      console.error('Failed to save user session', e);
    }
    setIsAuthOpen(false);
    setShowLandingPreview(false);
  };

  const handleLogout = async () => {
    try {
      await logOutFirebase();
    } catch (e) {
      console.warn('Firebase signout notification:', e);
    }
    setCurrentUser(null);
    try {
      localStorage.removeItem('talkmate_user');
    } catch (e) {
      console.error('Failed to clear user session', e);
    }
    setShowLandingPreview(false);
  };

  const handleTryDemo = () => {
    handleOpenAuth('signup');
  };

  const tabTitles = {
    conversation: 'Voice AI Coach — Interactive Speaking Practice',
    interview: 'AI Mock Interview Simulation',
    vocabulary: 'Vocabulary Notebook & Spaced Repetition',
    progress: 'Learning Analytics & Global Leaderboard'
  };

  // If user is not logged in OR if user explicitly requested landing page preview
  if (!currentUser || showLandingPreview) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        {currentUser && showLandingPreview && (
          <div style={{
            background: 'var(--accent-gradient)',
            color: '#ffffff',
            padding: '8px 20px',
            fontSize: '0.85rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            zIndex: 60
          }}>
            <span>Logged in as <strong>{currentUser.name}</strong> • Viewing Landing Page Preview</span>
            <button
              onClick={() => setShowLandingPreview(false)}
              style={{
                background: 'rgba(255, 255, 255, 0.25)',
                border: 'none',
                color: '#ffffff',
                padding: '4px 12px',
                borderRadius: '6px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <span>Back to Dashboard</span>
              <ArrowRight size={14} />
            </button>
          </div>
        )}

        <Navbar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isBackendConnected={isBackendConnected}
          currentUser={currentUser}
          onLogout={handleLogout}
          onOpenAuth={handleOpenAuth}
          theme={theme}
          toggleTheme={toggleTheme}
          showNavLinks={false}
        />

        <LandingPage
          onOpenAuth={handleOpenAuth}
          onTryDemo={handleTryDemo}
          isBackendConnected={isBackendConnected}
        />

        <AuthModal
          isOpen={isAuthOpen}
          onClose={() => setIsAuthOpen(false)}
          initialMode={authMode}
          onAuthSuccess={handleAuthSuccess}
        />
      </div>
    );
  }

  // Authenticated Dashboard Layout with Collapsible Sidebar
  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      background: 'var(--bg-primary)',
      color: 'var(--text-main)',
      position: 'relative'
    }}>
      {/* Collapsible Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        onLogout={handleLogout}
        onOpenLanding={() => setShowLandingPreview(true)}
        theme={theme}
        toggleTheme={toggleTheme}
        isBackendConnected={isBackendConnected}
      />

      {/* Main Content Area */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        height: '100vh',
        overflowY: 'auto'
      }}>
        {/* Top Header Bar */}
        <header style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px 28px',
          borderBottom: '1px solid var(--border-glass)',
          background: 'var(--bg-card)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          position: 'sticky',
          top: 0,
          zIndex: 30
        }}>
          <div>
            <h1 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              {tabTitles[activeTab] || 'TalkMate AI'}
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* View Landing page link */}
            <button
              onClick={() => setShowLandingPreview(true)}
              title="Preview Landing Page"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid var(--border-glass)',
                background: 'rgba(255, 255, 255, 0.04)',
                color: 'var(--text-muted)',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <ExternalLink size={14} />
              <span>Landing Page</span>
            </button>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              title={theme === 'dark' ? "Switch to Light Mode" : "Switch to Dark Mode"}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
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
          </div>
        </header>

        {/* Tab Content Components */}
        <main style={{ flex: 1, padding: '20px 28px' }}>
          {activeTab === 'conversation' && <VoiceConversation currentUser={currentUser} />}
          {activeTab === 'interview' && <MockInterview currentUser={currentUser} />}
          {activeTab === 'vocabulary' && <VocabularyNotebook currentUser={currentUser} />}
          {activeTab === 'progress' && <ProgressDashboard currentUser={currentUser} />}
        </main>

        <footer style={{
          textAlign: 'center',
          padding: '20px',
          borderTop: '1px solid var(--border-glass)',
          fontSize: '0.82rem',
          color: 'var(--text-subtle)',
          marginTop: 'auto'
        }}>
          TalkMate AI • Practice English & Master Communication with AI Coaching
        </footer>
      </div>

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        initialMode={authMode}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}
