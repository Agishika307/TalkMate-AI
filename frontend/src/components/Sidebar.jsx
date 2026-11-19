import React, { useState } from 'react';
import {
  Mic,
  Award,
  Sparkles,
  Flame,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  LogOut,
  ExternalLink,
  Coins,
  ShieldCheck
} from 'lucide-react';

export default function Sidebar({
  activeTab,
  setActiveTab,
  currentUser,
  onLogout,
  onOpenLanding,
  theme,
  toggleTheme,
  isBackendConnected
}) {
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem('talkmate_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleCollapse = () => {
    setIsCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem('talkmate_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  const navItems = [
    { id: 'conversation', label: 'Voice AI Coach', icon: Mic, tag: 'Live' },
    { id: 'interview', label: 'Mock Interview', icon: Award, tag: 'Practice' },
    { id: 'vocabulary', label: 'Vocabulary', icon: Sparkles, tag: 'Notebook' },
    { id: 'progress', label: 'Analytics', icon: Flame, tag: 'Streak' },
  ];

  return (
    <aside
      className="glass-panel"
      style={{
        width: isCollapsed ? '78px' : '260px',
        minWidth: isCollapsed ? '78px' : '260px',
        transition: 'width 0.25s cubic-bezier(0.4, 0, 0.2, 1), min-width 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '0 20px 20px 0',
        margin: '12px 0 12px 12px',
        borderLeft: 'none',
        position: 'sticky',
        top: '12px',
        height: 'calc(100vh - 24px)',
        zIndex: 40,
        overflow: 'hidden'
      }}
    >
      {/* Top Header / Logo */}
      <div style={{
        padding: isCollapsed ? '16px 12px' : '20px 18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: isCollapsed ? 'center' : 'space-between',
        borderBottom: '1px solid var(--border-glass)',
        gap: '10px'
      }}>
        <div
          onClick={onOpenLanding}
          title={onOpenLanding ? "View Landing Page" : ""}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            cursor: onOpenLanding ? 'pointer' : 'default',
            overflow: 'hidden'
          }}
        >
          <div style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            background: 'var(--accent-gradient)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            boxShadow: 'var(--shadow-glow)'
          }}>
            <Mic size={20} color="#ffffff" />
          </div>

          {!isCollapsed && (
            <div style={{ overflow: 'hidden', whiteSpace: 'nowrap' }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
                TalkMate<span className="gradient-text">.AI</span>
              </h2>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-subtle)', fontWeight: 500 }}>
                AI Communication Coach
              </span>
            </div>
          )}
        </div>

        {/* Collapse Toggle Button */}
        <button
          onClick={toggleCollapse}
          title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          style={{
            background: 'rgba(255, 255, 255, 0.06)',
            border: '1px solid var(--border-glass)',
            color: 'var(--text-muted)',
            borderRadius: '8px',
            padding: '6px',
            cursor: 'pointer',
            display: isCollapsed ? 'none' : 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.2s'
          }}
        >
          <ChevronLeft size={16} />
        </button>
      </div>

      {/* When Collapsed, show mini expand icon on hover / header */}
      {isCollapsed && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '6px 0 2px' }}>
          <button
            onClick={toggleCollapse}
            title="Expand Sidebar"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '4px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {/* Gamification Stats Quick View */}
      {currentUser && (
        <div style={{
          padding: isCollapsed ? '12px 8px' : '12px 16px',
          borderBottom: '1px solid var(--border-glass)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: isCollapsed ? 'center' : 'space-between',
          gap: '8px',
          background: 'var(--bg-subtle)'
        }}>
          <div
            title={`Current Streak: ${currentUser.streak || 0} days`}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'rgba(236, 72, 153, 0.12)',
              padding: isCollapsed ? '6px' : '4px 8px',
              borderRadius: '8px',
              fontSize: '0.78rem',
              fontWeight: 700,
              color: '#f472b6'
            }}
          >
            <Flame size={14} color="#f472b6" />
            {!isCollapsed && <span>{currentUser.streak || 0}d streak</span>}
          </div>

          <div
            title={`Coins: ${currentUser.coins || 0}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'var(--badge-hindi-bg)',
              border: '1px solid var(--badge-hindi-border)',
              padding: isCollapsed ? '6px' : '4px 8px',
              borderRadius: '8px',
              fontSize: '0.78rem',
              fontWeight: 700,
              color: 'var(--badge-hindi-text)'
            }}
          >
            <Coins size={14} color="var(--badge-hindi-text)" />
            {!isCollapsed && <span>{currentUser.coins || 0} coins</span>}
          </div>
        </div>
      )}

      {/* Navigation Links */}
      <nav style={{
        flex: 1,
        padding: isCollapsed ? '14px 8px' : '14px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        overflowY: 'auto'
      }}>
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              title={isCollapsed ? item.label : ""}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: isCollapsed ? '12px 0' : '10px 14px',
                justifyContent: isCollapsed ? 'center' : 'flex-start',
                borderRadius: '12px',
                border: 'none',
                background: isActive ? 'var(--accent-gradient)' : 'transparent',
                color: isActive ? '#ffffff' : 'var(--text-muted)',
                fontWeight: isActive ? 600 : 500,
                fontSize: '0.88rem',
                cursor: 'pointer',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                boxShadow: isActive ? '0 4px 15px -2px rgba(99, 102, 241, 0.4)' : 'none',
                width: '100%',
                position: 'relative'
              }}
              onMouseEnter={e => {
                if (!isActive) e.currentTarget.style.background = 'var(--bg-card-hover)';
              }}
              onMouseLeave={e => {
                if (!isActive) e.currentTarget.style.background = 'transparent';
              }}
            >
              <Icon size={18} color={isActive ? '#ffffff' : 'currentColor'} style={{ flexShrink: 0 }} />
              
              {!isCollapsed && (
                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Controls & User Card */}
      <div style={{
        padding: isCollapsed ? '12px 8px' : '14px 12px',
        borderTop: '1px solid var(--border-glass)',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        background: 'rgba(255, 255, 255, 0.015)'
      }}>
        {/* Connection status indicator */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: isCollapsed ? 'center' : 'flex-start',
          gap: '8px',
          padding: '6px 8px',
          fontSize: '0.74rem',
          color: isBackendConnected ? 'var(--accent-emerald)' : 'var(--accent-amber)'
        }}>
          <span className="pulse-dot" style={{ backgroundColor: isBackendConnected ? 'var(--accent-emerald)' : 'var(--accent-amber)' }}></span>
          {!isCollapsed && <span>{isBackendConnected ? 'AI Coach Online' : 'Connecting...'}</span>}
        </div>

        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          title={theme === 'dark' ? "Switch to Light Mode" : "Switch to Dark Mode"}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: isCollapsed ? 'center' : 'space-between',
            gap: '8px',
            padding: isCollapsed ? '10px 0' : '8px 12px',
            borderRadius: '10px',
            border: '1px solid var(--border-glass)',
            background: 'var(--bg-subtle)',
            color: 'var(--text-main)',
            cursor: 'pointer',
            fontSize: '0.82rem',
            fontWeight: 600,
            transition: 'all 0.2s'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {theme === 'dark' ? <Sun size={16} color="#fbbf24" /> : <Moon size={16} color="#6366f1" />}
            {!isCollapsed && <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>}
          </div>
        </button>

        {/* User Card & Logout */}
        {currentUser && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: isCollapsed ? 'center' : 'space-between',
            padding: isCollapsed ? '6px 0' : '6px 8px',
            borderRadius: '10px',
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
            gap: '8px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden' }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: 'var(--accent-gradient)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.8rem',
                color: '#ffffff',
                overflow: 'hidden',
                flexShrink: 0
              }}>
                {currentUser.avatarUrl ? (
                  <img src={currentUser.avatarUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  (currentUser.name || 'U').charAt(0).toUpperCase()
                )}
              </div>

              {!isCollapsed && (
                <div style={{ overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {currentUser.name || 'Learner'}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-subtle)' }}>
                    {currentUser.level || 'Intermediate'}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={onLogout}
              title="Log Out"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-subtle)',
                cursor: 'pointer',
                padding: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '6px',
                transition: 'color 0.2s'
              }}
              onMouseEnter={e => e.currentTarget.style.color = '#f87171'}
              onMouseLeave={e => e.currentTarget.style.color = 'var(--text-subtle)'}
            >
              <LogOut size={16} />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
