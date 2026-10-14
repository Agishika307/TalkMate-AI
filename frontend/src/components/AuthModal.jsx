import React, { useState, useEffect, useRef } from 'react';
import { X, Mail, Lock, User, ArrowRight, CheckCircle2, Sparkles, Loader2, AlertCircle } from 'lucide-react';
import { signupUser, loginUser, loginWithGoogle } from '../api/client';

export default function AuthModal({ isOpen, onClose, initialMode = 'signup', onAuthSuccess }) {
  const [mode, setMode] = useState(initialMode); // 'signup' | 'login'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [hasGsiRendered, setHasGsiRendered] = useState(false);

  const googleBtnContainerRef = useRef(null);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  // Initialize Google Identity Services (GIS) when available
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;

    const initGoogleIdentityServices = () => {
      if (typeof window !== 'undefined' && window.google?.accounts?.id && googleClientId) {
        try {
          window.google.accounts.id.initialize({
            client_id: googleClientId,
            callback: async (response) => {
              if (!isMounted) return;
              if (!response?.credential) {
                setError('Google did not provide a valid ID token.');
                return;
              }

              setIsGoogleLoading(true);
              setError('');

              try {
                // Verify Google ID token securely on backend
                const res = await loginWithGoogle(response.credential);
                if (res && res.user) {
                  onAuthSuccess(res.user);
                  onClose();
                } else if (res && res.error) {
                  setError(res.error);
                }
              } catch (err) {
                setError(err.message || 'Google token verification failed on server.');
              } finally {
                if (isMounted) setIsGoogleLoading(false);
              }
            },
            auto_select: false,
            cancel_on_tap_outside: true,
          });

          // Render official GIS button if container is present
          if (googleBtnContainerRef.current) {
            googleBtnContainerRef.current.innerHTML = '';
            const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
            window.google.accounts.id.renderButton(googleBtnContainerRef.current, {
              theme: isDark ? 'filled_black' : 'outline',
              size: 'large',
              type: 'standard',
              text: 'continue_with',
              shape: 'rectangular',
              logo_alignment: 'left',
              width: 376,
            });
            if (isMounted) setHasGsiRendered(true);
          }
        } catch (err) {
          console.warn('Google Identity Services notice:', err);
        }
      }
    };

    if (window.google?.accounts?.id) {
      initGoogleIdentityServices();
    } else {
      const checkGsi = setInterval(() => {
        if (window.google?.accounts?.id) {
          clearInterval(checkGsi);
          initGoogleIdentityServices();
        }
      }, 200);
      return () => {
        isMounted = false;
        clearInterval(checkGsi);
      };
    }

    return () => {
      isMounted = false;
    };
  }, [isOpen, googleClientId, mode, onAuthSuccess, onClose]);

  // Handle Google Sign In button click (Popup flow via GIS oauth2 code client)
  const handleGoogleSignInClick = async () => {
    if (isLoading || isGoogleLoading) return; // Prevent duplicate submissions

    setError('');

    if (!googleClientId) {
      setError('Google Sign-In is not configured yet. Please set VITE_GOOGLE_CLIENT_ID in frontend/.env.');
      return;
    }

    setIsGoogleLoading(true);

    try {
      // 1. Use Google Identity Services OAuth 2.0 popup code client
      if (typeof window !== 'undefined' && window.google?.accounts?.oauth2) {
        const client = window.google.accounts.oauth2.initCodeClient({
          client_id: googleClientId,
          scope: 'openid email profile',
          ux_mode: 'popup',
          callback: async (response) => {
            if (response?.error) {
              if (response.error === 'popup_closed_by_user') {
                setIsGoogleLoading(false);
                return;
              }
              setError(`Google Sign-In error: ${response.error}`);
              setIsGoogleLoading(false);
              return;
            }

            if (response?.code) {
              try {
                const res = await loginWithGoogle(null, response.code);
                if (res && res.user) {
                  onAuthSuccess(res.user);
                  onClose();
                } else if (res && res.error) {
                  setError(res.error);
                }
              } catch (err) {
                setError(err.message || 'Google authentication failed on server.');
              } finally {
                setIsGoogleLoading(false);
              }
            }
          },
        });
        client.requestCode();
        return;
      }

      // 2. Prompt One Tap if oauth2 object not yet initialized
      if (window.google?.accounts?.id) {
        window.google.accounts.id.prompt((notification) => {
          if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
            setIsGoogleLoading(false);
            setError('Google account picker prompt was dismissed or blocked. Please allow popups.');
          }
        });
        return;
      }

      throw new Error('Google Identity Services is still loading. Please check your internet connection.');
    } catch (err) {
      setIsGoogleLoading(false);
      setError(err.message || 'Google authentication failed. Please try again.');
    }
  };

  // Email / Password submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading || isGoogleLoading) return; // Prevent duplicate submissions

    setError('');

    if (!email || !password) {
      setError('Please fill in both email and password.');
      return;
    }

    if (mode === 'signup' && !name) {
      setError('Please provide your full name.');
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
      setError(err.message || 'Authentication failed. Please verify your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 100,
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      backdropFilter: 'blur(8px)',
      WebkitBackdropFilter: 'blur(8px)',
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
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.65)'
      }}>
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close authentication modal"
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
            background: 'transparent',
            border: 'none',
            color: 'var(--text-subtle)',
            cursor: 'pointer',
            padding: '4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '6px'
          }}
        >
          <X size={20} />
        </button>

        {/* Modal Header */}
        <div style={{ textAlign: 'center', marginBottom: '22px' }}>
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
          <h2 style={{ fontSize: '1.55rem', fontWeight: 800, margin: '0 0 6px', color: 'var(--text-main)' }}>
            {mode === 'signup' ? 'Create Your Account' : 'Welcome Back'}
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>
            {mode === 'signup'
              ? 'Sign up to practice speaking, unlock mock interviews & save your progress'
              : 'Sign in to access your streaks, XP, vocabulary, and practice history'}
          </p>
        </div>

        {/* Mode Switch Tabs */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          background: 'rgba(255, 255, 255, 0.05)',
          padding: '4px',
          borderRadius: '10px',
          marginBottom: '20px',
          border: '1px solid var(--border-glass)'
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

        {/* Error Alert Banner */}
        {error && (
          <div style={{
            padding: '10px 14px',
            borderRadius: '8px',
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: '#f87171',
            fontSize: '0.84rem',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '8px',
            lineHeight: 1.4
          }}>
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{error}</span>
          </div>
        )}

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
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g. John Doe"
                  disabled={isLoading || isGoogleLoading}
                  style={{
                    width: '100%',
                    padding: '11px 12px 11px 38px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-glass)',
                    background: 'rgba(255, 255, 255, 0.05)',
                    color: 'var(--text-main)',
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
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="name@example.com"
                disabled={isLoading || isGoogleLoading}
                style={{
                  width: '100%',
                  padding: '11px 12px 11px 38px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-glass)',
                  background: 'rgba(255, 255, 255, 0.05)',
                  color: 'var(--text-main)',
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
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                disabled={isLoading || isGoogleLoading}
                style={{
                  width: '100%',
                  padding: '11px 12px 11px 38px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-glass)',
                  background: 'rgba(255, 255, 255, 0.05)',
                  color: 'var(--text-main)',
                  fontSize: '0.9rem',
                  outline: 'none'
                }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || isGoogleLoading}
            className="btn-primary"
            style={{
              width: '100%',
              padding: '12px',
              marginTop: '4px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              fontSize: '0.95rem',
              cursor: (isLoading || isGoogleLoading) ? 'not-allowed' : 'pointer'
            }}
          >
            {isLoading ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <span>{mode === 'signup' ? 'Create Account' : 'Sign In'}</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        {/* Separator Divider: placed below email/password form */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          margin: '20px 0 16px',
          fontSize: '0.75rem',
          color: 'var(--text-subtle)',
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          fontWeight: 600
        }}>
          <div style={{ flex: 1, height: '1px', background: 'var(--border-glass)' }} />
          <span>OR</span>
          <div style={{ flex: 1, height: '1px', background: 'var(--border-glass)' }} />
        </div>

        {/* Google Identity Services Rendered Button Container */}
        <div
          ref={googleBtnContainerRef}
          style={{
            display: hasGsiRendered ? 'flex' : 'none',
            justifyContent: 'center',
            width: '100%',
            overflow: 'hidden',
            borderRadius: '10px',
            minHeight: '44px'
          }}
        />

        {/* Fallback / Custom Continue with Google Button (when GIS button is loading) */}
        {!hasGsiRendered && (
          <button
            type="button"
            onClick={handleGoogleSignInClick}
            disabled={isLoading || isGoogleLoading}
            className="btn-google"
            aria-label="Continue with Google"
          >
            {isGoogleLoading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Verifying with Google...</span>
              </>
            ) : (
              <>
                {/* Official Google 4-Color 'G' Icon */}
                <svg width="19" height="19" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                </svg>
                <span>Continue with Google</span>
              </>
            )}
          </button>
        )}

        {/* Benefits footer */}
        <div style={{
          marginTop: '20px',
          paddingTop: '16px',
          borderTop: '1px solid var(--border-glass)',
          display: 'flex',
          justifyContent: 'space-around',
          fontSize: '0.74rem',
          color: 'var(--text-subtle)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <CheckCircle2 size={13} color="var(--accent-emerald)" />
            <span>100% Progress Saved</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <CheckCircle2 size={13} color="var(--accent-emerald)" />
            <span>Secure & Verified</span>
          </div>
        </div>
      </div>
    </div>
  );
}
