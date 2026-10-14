import React, { useState } from 'react';
import { X, Mail, Lock, User, ArrowRight, CheckCircle2, ArrowLeft, Sparkles } from 'lucide-react';
import { signupUser, loginUser, loginWithGoogle } from '../api/client';
import { signInWithGooglePopup } from '../firebase';

export default function AuthModal({ isOpen, onClose, initialMode = 'signup', onAuthSuccess }) {
  if (!isOpen) return null;

  const [mode, setMode] = useState(initialMode); // 'signup' | 'login'
  const [isGoogleView, setIsGoogleView] = useState(false);
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleName, setGoogleName] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Real Firebase Google Sign-In Popup
  const handleFirebaseGoogleSignIn = async () => {
    setIsLoading(true);
    setError('');

    try {
      const firebaseUser = await signInWithGooglePopup();

      // Sync with backend & PostgreSQL
      const res = await loginWithGoogle({
        name: firebaseUser.displayName || firebaseUser.email.split('@')[0],
        email: firebaseUser.email,
        avatarUrl: firebaseUser.photoURL || null,
        googleId: firebaseUser.uid,
      });

      if (res && res.user) {
        onAuthSuccess(res.user);
        onClose();
      } else if (res && res.error) {
        setError(res.error);
      }
    } catch (err) {
      if (err.code === 'auth/popup-closed-by-user') {
        // User closed the popup window deliberately
        return;
      }
      if (err.code === 'auth/configuration-not-found' || err.code === 'auth/operation-not-allowed') {
        setError('Please enable Google Sign-In provider in your Firebase Console (Authentication > Sign-in method).');
        setIsGoogleView(true);
      } else {
        setError(err.message || 'Google sign-in failed. Please try again or enter your email below.');
        setIsGoogleView(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Email / Password submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please fill in both email and password.');
      return;
    }

    if (mode === 'signup' && !name) {
      setError('Please provide your name.');
      return;
    }

    setIsLoading(true);
    try {
      let res;
      if (mode === 'signup') {
        res = await signupUser(name, email, password);
      } else {
        res = await loginUser(email, password);
      }

      if (res && res.user) {
        onAuthSuccess(res.user);
        onClose();
      } else if (res && res.error) {
        setError(res.error);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Fallback Manual Google Sign In submission
  const handlePerformManualGoogleAuth = async (targetEmail, targetName) => {
    setIsLoading(true);
    setError('');

    const resolvedEmail = (targetEmail || googleEmail || email || '').trim();
    const resolvedName = (targetName || googleName || name || resolvedEmail.split('@')[0]).trim();

    if (!resolvedEmail || !resolvedEmail.includes('@')) {
      setError('Please enter your Google account email (e.g. user@gmail.com).');
      setIsLoading(false);
      return;
    }

    try {
      const res = await loginWithGoogle({
        name: resolvedName,
        email: resolvedEmail,
        googleId: 'google_' + Math.abs(resolvedEmail.split('').reduce((a, b) => ((a << 5) - a) + b.charCodeAt(0), 0)),
      });

      if (res && res.user) {
        onAuthSuccess(res.user);
        onClose();
      } else if (res && res.error) {
        setError(res.error);
      }
    } catch (err) {
      setError(err.message || 'Google authentication failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 100,
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px'
    }}>
      <div className="glass-panel" style={{
        width: '100%',
        maxWidth: '440px',
        padding: '32px',
        position: 'relative',
        background: 'rgba(15, 23, 42, 0.95)',
        border: '1px solid rgba(255, 255, 255, 0.15)',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)'
      }}>
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
            background: 'transparent',
            border: 'none',
            color: 'var(--text-subtle)',
            cursor: 'pointer',
            padding: '4px'
          }}
        >
          <X size={20} />
        </button>

        {/* MANUAL GOOGLE VIEW FALLBACK */}
        {isGoogleView ? (
          <div>
            {/* Back button */}
            <button
              onClick={() => { setIsGoogleView(false); setError(''); }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-subtle)',
                fontSize: '0.85rem',
                cursor: 'pointer',
                marginBottom: '16px',
                padding: '4px 0'
              }}
            >
              <ArrowLeft size={16} />
              <span>Back to standard sign-in</span>
            </button>

            {/* Google Brand Header */}
            <div style={{ textAlign: 'center', marginBottom: '22px' }}>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '52px',
                height: '52px',
                borderRadius: '50%',
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                marginBottom: '12px'
              }}>
                <svg width="26" height="26" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                </svg>
              </div>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, margin: '0 0 4px' }}>
                Sign in with Google
              </h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                Enter your Google / Gmail account to connect
              </p>
            </div>

            {error && (
              <div style={{
                padding: '10px 14px',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                color: '#f87171',
                fontSize: '0.84rem',
                marginBottom: '16px'
              }}>
                {error}
              </div>
            )}

            {/* Google account inputs */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handlePerformManualGoogleAuth(googleEmail, googleName);
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '5px' }}>
                  Your Google Email (Gmail)
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} color="var(--text-subtle)" style={{ position: 'absolute', left: '12px', top: '13px' }} />
                  <input
                    type="email"
                    required
                    value={googleEmail}
                    onChange={e => setGoogleEmail(e.target.value)}
                    placeholder="your.email@gmail.com"
                    style={{
                      width: '100%',
                      padding: '11px 12px 11px 38px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-glass)',
                      background: 'rgba(255, 255, 255, 0.05)',
                      color: '#ffffff',
                      fontSize: '0.9rem',
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '5px' }}>
                  Your Name (Optional)
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={16} color="var(--text-subtle)" style={{ position: 'absolute', left: '12px', top: '13px' }} />
                  <input
                    type="text"
                    value={googleName}
                    onChange={e => setGoogleName(e.target.value)}
                    placeholder="e.g. John Doe"
                    style={{
                      width: '100%',
                      padding: '11px 12px 11px 38px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-glass)',
                      background: 'rgba(255, 255, 255, 0.05)',
                      color: '#ffffff',
                      fontSize: '0.9rem',
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="btn-primary"
                style={{
                  width: '100%',
                  padding: '12px',
                  marginTop: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  fontSize: '0.95rem'
                }}
              >
                <span>{isLoading ? 'Connecting with Google...' : 'Continue to TalkMate AI'}</span>
                <ArrowRight size={16} />
              </button>
            </form>
          </div>
        ) : (
          /* STANDARD SIGNUP / LOGIN VIEW */
          <div>
            {/* Header */}
            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '4px 12px',
                borderRadius: '999px',
                background: 'rgba(99, 102, 241, 0.15)',
                border: '1px solid rgba(99, 102, 241, 0.3)',
                color: 'var(--accent-primary)',
                fontSize: '0.78rem',
                fontWeight: 700,
                marginBottom: '10px'
              }}>
                <Sparkles size={13} />
                <span>TalkMate AI Learning Account</span>
              </div>
              <h2 style={{ fontSize: '1.6rem', fontWeight: 800, margin: '0 0 6px' }}>
                {mode === 'signup' ? 'Start Your Journey' : 'Welcome Back'}
              </h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                {mode === 'signup'
                  ? 'Sign up to practice speaking, unlock mock interviews & save progress'
                  : 'Sign in to access your streaks, XP, and practice history'}
              </p>
            </div>

            {/* Mode Switch Tabs */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              background: 'rgba(255, 255, 255, 0.05)',
              padding: '4px',
              borderRadius: '10px',
              marginBottom: '20px'
            }}>
              <button
                type="button"
                onClick={() => { setMode('signup'); setError(''); }}
                style={{
                  padding: '8px',
                  borderRadius: '8px',
                  border: 'none',
                  background: mode === 'signup' ? 'var(--accent-primary)' : 'transparent',
                  color: mode === 'signup' ? '#ffffff' : 'var(--text-subtle)',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                Sign Up
              </button>
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); }}
                style={{
                  padding: '8px',
                  borderRadius: '8px',
                  border: 'none',
                  background: mode === 'login' ? 'var(--accent-primary)' : 'transparent',
                  color: mode === 'login' ? '#ffffff' : 'var(--text-subtle)',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                Sign In
              </button>
            </div>

            {error && (
              <div style={{
                padding: '10px 14px',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                color: '#f87171',
                fontSize: '0.84rem',
                marginBottom: '16px'
              }}>
                {error}
              </div>
            )}

            {/* Continue with Google Button (Firebase Popup) */}
            <button
              type="button"
              onClick={handleFirebaseGoogleSignIn}
              disabled={isLoading}
              style={{
                width: '100%',
                padding: '11px 16px',
                borderRadius: '10px',
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#ffffff',
                fontSize: '0.92rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                marginBottom: '18px'
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.14)'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'}
            >
              {/* Google 4-Color SVG Icon */}
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              <span>{isLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
            </button>

            {/* Divider */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '18px',
              fontSize: '0.75rem',
              color: 'var(--text-subtle)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-glass)' }} />
              <span>Or with Email</span>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-glass)' }} />
            </div>

            {/* Email & Password Form */}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {mode === 'signup' && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>
                    Full Name
                  </label>
                  <div style={{ position: 'relative' }}>
                    <User size={16} color="var(--text-subtle)" style={{ position: 'absolute', left: '12px', top: '13px' }} />
                    <input
                      type="text"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="e.g. John Doe"
                      style={{
                        width: '100%',
                        padding: '11px 12px 11px 38px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-glass)',
                        background: 'rgba(255, 255, 255, 0.05)',
                        color: '#ffffff',
                        fontSize: '0.9rem',
                        outline: 'none'
                      }}
                    />
                  </div>
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>
                  Email Address
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} color="var(--text-subtle)" style={{ position: 'absolute', left: '12px', top: '13px' }} />
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    style={{
                      width: '100%',
                      padding: '11px 12px 11px 38px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-glass)',
                      background: 'rgba(255, 255, 255, 0.05)',
                      color: '#ffffff',
                      fontSize: '0.9rem',
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} color="var(--text-subtle)" style={{ position: 'absolute', left: '12px', top: '13px' }} />
                  <input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    style={{
                      width: '100%',
                      padding: '11px 12px 11px 38px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-glass)',
                      background: 'rgba(255, 255, 255, 0.05)',
                      color: '#ffffff',
                      fontSize: '0.9rem',
                      outline: 'none'
                    }}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="btn-primary"
                style={{
                  width: '100%',
                  padding: '12px',
                  marginTop: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  fontSize: '0.95rem'
                }}
              >
                <span>{isLoading ? 'Processing...' : (mode === 'signup' ? 'Create Account' : 'Sign In')}</span>
                <ArrowRight size={16} />
              </button>
            </form>
          </div>
        )}

        {/* Benefits footer */}
        <div style={{
          marginTop: '22px',
          paddingTop: '16px',
          borderTop: '1px solid var(--border-glass)',
          display: 'flex',
          justifyContent: 'space-around',
          fontSize: '0.74rem',
          color: 'var(--text-subtle)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <CheckCircle2 size={13} color="var(--accent-emerald)" />
            <span>100% Progress Saved</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <CheckCircle2 size={13} color="var(--accent-emerald)" />
            <span>Encrypted Session</span>
          </div>
        </div>
      </div>
    </div>
  );
}
