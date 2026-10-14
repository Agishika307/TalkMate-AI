import React from 'react';
import { Mic, Sparkles, Flame, Coins, Award, LogOut, Sun, Moon, LogIn } from 'lucide-react';

export default function Navbar({
  activeTab,
  setActiveTab,
  isBackendConnected,
  currentUser,
  onLogout,
  onOpenAuth,
  onOpenLanding,
  theme = 'dark',
  toggleTheme,
  showNavLinks = true
}) {
  const tabs = [
    { id: 'conversation', label: 'Voice AI Coach', icon: Mic },
    { id: 'interview', label: 'Mock Interview', icon: Award },
    { id: 'vocabulary', label: 'Vocabulary', icon: Sparkles },
    { id: 'progress', label: 'Analytics', icon: Flame },
  ];

  return (
    <header className="glass-panel" style={{
      position: 'sticky',
      top: '12px',
      zIndex: 50,
      margin: '12px 24px',
      padding: '12px 24px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: '16px'
    }}>
      {/* Brand */}
      <div
        onClick={onOpenLanding}
        style={{ display: 'flex', alignItems: 'center', gap: '14px', cursor: onOpenLanding ? 'pointer' : 'default' }}
        title={onOpenLanding ? "Click to view Landing Page" : ""}
      >
        <div style={{
          width: '42px',
          height: '42px',
          borderRadius: '12px',
          background: 'var(--accent-gradient)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: 'var(--shadow-glow)'
        }}>
          <Mic size={22} color="#ffffff" />
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
              TalkMate<span className="gradient-text">.AI</span>
            </h1>
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-subtle)', margin: 0 }}>
            Personal AI Communication Coach
          </p>
        </div>
      </div>

      {/* Navigation Tabs (optional if sidebar is present or for desktop) */}
      {showNavLinks && (
        <nav style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {tabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab && setActiveTab(tab.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 16px',
                  borderRadius: '10px',
                  border: 'none',
                  background: isActive ? 'rgba(99, 102, 241, 0.2)' : 'transparent',
                  color: isActive ? '#ffffff' : 'var(--text-muted)',
                  fontWeight: isActive ? 600 : 500,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  outline: isActive ? '1px solid rgba(99, 102, 241, 0.4)' : 'none'
                }}
              >
                <Icon size={16} color={isActive ? 'var(--accent-cyan)' : 'currentColor'} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Status, Theme Switcher, User & Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        {/* Status indicator */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '6px 12px',
          borderRadius: '999px',
          background: isBackendConnected ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
          border: `1px solid ${isBackendConnected ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`,
          fontSize: '0.78rem',
          fontWeight: 600,
          color: isBackendConnected ? 'var(--accent-emerald)' : 'var(--accent-amber)'
        }}>
          <span className="pulse-dot" style={{ backgroundColor: isBackendConnected ? 'var(--accent-emerald)' : 'var(--accent-amber)' }}></span>
          <span>{isBackendConnected ? 'AI Coach Online' : 'Connecting...'}</span>
        </div>

        {/* Theme Toggle Button */}
        {toggleTheme && (
          <button
            onClick={toggleTheme}
            title={theme === 'dark' ? "Switch to Light Mode" : "Switch to Dark Mode"}
            style={{
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid var(--border-glass)',
              color: 'var(--text-main)',
              borderRadius: '10px',
              padding: '8px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.2s'
            }}
          >
            {theme === 'dark' ? <Sun size={17} color="#fbbf24" /> : <Moon size={17} color="#6366f1" />}
          </button>
        )}

        {/* User Profile / Stats */}
        {currentUser ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Gamification Stats */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                background: 'rgba(236, 72, 153, 0.12)',
                padding: '4px 10px',
                borderRadius: '8px',
                fontSize: '0.82rem',
                fontWeight: 700,
                color: '#f472b6'
              }}>
                <Flame size={14} color="#f472b6" />
                <span>{currentUser.streak || 0}d</span>
              </div>

              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                background: 'rgba(245, 158, 11, 0.12)',
                padding: '4px 10px',
                borderRadius: '8px',
                fontSize: '0.82rem',
                fontWeight: 700,
                color: '#fbbf24'
              }}>
                <Coins size={14} color="#fbbf24" />
                <span>{currentUser.coins || 0}</span>
              </div>
            </div>

            {/* User Pill & Logout */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '4px 12px 4px 6px',
              borderRadius: '999px',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--border-glass)'
            }}>
              <div style={{
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                background: 'var(--accent-gradient)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.78rem',
                color: '#ffffff',
                overflow: 'hidden'
              }}>
                {currentUser.avatarUrl ? (
                  <img src={currentUser.avatarUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  (currentUser.name || 'U').charAt(0).toUpperCase()
                )}
              </div>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main)' }}>
                {currentUser.name || 'Learner'}
              </span>
              <button
                onClick={onLogout}
                title="Log Out"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-subtle)',
                  cursor: 'pointer',
                  padding: '2px',
                  display: 'flex',
                  alignItems: 'center',
                  marginLeft: '4px'
                }}
              >
                <LogOut size={14} />
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => onOpenAuth('signup')}
            className="btn-primary"
            style={{ padding: '8px 18px', fontSize: '0.85rem' }}
          >
            <LogIn size={15} />
            <span>Sign In</span>
          </button>
        )}
      </div>
    </header>
  );
}
