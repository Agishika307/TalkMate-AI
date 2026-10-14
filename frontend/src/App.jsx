import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import VoiceConversation from './components/VoiceConversation';
import MockInterview from './components/MockInterview';
import VocabularyNotebook from './components/VocabularyNotebook';
import ProgressDashboard from './components/ProgressDashboard';
import LandingPage from './components/LandingPage';
import AuthModal from './components/AuthModal';
import { checkBackendHealth } from './api/client';

export default function App() {
  const [activeTab, setActiveTab] = useState('conversation');
  const [isBackendConnected, setIsBackendConnected] = useState(true);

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
    // Open sign up modal so user creates their own fresh account
    handleOpenAuth('signup');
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
            <span>Logged in as <strong>{currentUser.name}</strong> • Viewing Landing Page</span>
            <button
              onClick={() => setShowLandingPreview(false)}
              style={{
                background: 'rgba(255, 255, 255, 0.25)',
                border: 'none',
                color: '#ffffff',
                padding: '4px 12px',
                borderRadius: '6px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Back to Dashboard →
            </button>
          </div>
        )}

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

  // Authenticated Dashboard
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isBackendConnected={isBackendConnected}
        currentUser={currentUser}
        onLogout={handleLogout}
        onOpenLanding={() => setShowLandingPreview(true)}
      />

      <main style={{ flex: 1, paddingTop: '10px' }}>
        {activeTab === 'conversation' && <VoiceConversation currentUser={currentUser} />}
        {activeTab === 'interview' && <MockInterview currentUser={currentUser} />}
        {activeTab === 'vocabulary' && <VocabularyNotebook currentUser={currentUser} />}
        {activeTab === 'progress' && <ProgressDashboard currentUser={currentUser} />}
      </main>

      <footer style={{
        textAlign: 'center',
        padding: '24px',
        borderTop: '1px solid var(--border-glass)',
        fontSize: '0.82rem',
        color: 'var(--text-subtle)',
        marginTop: 'auto'
      }}>
        TalkMate AI • Practice English & Master Communication with AI Coaching
      </footer>

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        initialMode={authMode}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}
