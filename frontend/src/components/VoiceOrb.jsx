import React from 'react';

export default function VoiceOrb({ status = 'idle', onClick }) {
  // status: 'idle' | 'listening' | 'thinking' | 'speaking'

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px 0',
      position: 'relative'
    }}>
      {/* Outer Pulse Rings */}
      <div
        onClick={onClick}
        style={{
          width: '160px',
          height: '160px',
          borderRadius: '50%',
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          transition: 'all 0.3s ease',
        }}
      >
        {/* Glow halo 1 */}
        <div style={{
          position: 'absolute',
          inset: status === 'listening' ? '-25px' : '-10px',
          borderRadius: '50%',
          background: status === 'listening' 
            ? 'radial-gradient(circle, rgba(16, 185, 129, 0.4) 0%, transparent 70%)'
            : status === 'speaking'
            ? 'radial-gradient(circle, rgba(6, 182, 212, 0.45) 0%, transparent 70%)'
            : 'radial-gradient(circle, rgba(99, 102, 241, 0.3) 0%, transparent 70%)',
          animation: status === 'listening' || status === 'speaking' ? 'orb-pulse 1.8s infinite ease-in-out' : 'orb-breathe 4s infinite ease-in-out',
          transition: 'all 0.4s ease',
        }} />

        {/* Glow halo 2 */}
        <div style={{
          position: 'absolute',
          inset: status === 'listening' ? '-12px' : '0px',
          borderRadius: '50%',
          background: status === 'listening'
            ? 'conic-gradient(from 180deg at 50% 50%, #10b981 0deg, #06b6d4 180deg, #10b981 360deg)'
            : 'conic-gradient(from 0deg at 50% 50%, #6366f1 0deg, #a855f7 120deg, #06b6d4 240deg, #6366f1 360deg)',
          filter: 'blur(20px)',
          opacity: status === 'idle' ? 0.6 : 0.9,
          animation: status === 'thinking' ? 'orb-spin 2s linear infinite' : 'none',
        }} />

        {/* Center Orb Sphere */}
        <div style={{
          width: '130px',
          height: '130px',
          borderRadius: '50%',
          background: 'linear-gradient(145deg, #1e1b4b 0%, #0f172a 100%)',
          boxShadow: 'inset 0 0 30px rgba(99, 102, 241, 0.5), 0 0 40px rgba(99, 102, 241, 0.4)',
          border: '1px solid rgba(255, 255, 255, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2,
          position: 'relative',
          overflow: 'hidden'
        }}>
          {/* Inner Shimmer */}
          <div style={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            background: 'radial-gradient(circle at 35% 30%, rgba(255, 255, 255, 0.4) 0%, transparent 60%)',
            pointerEvents: 'none'
          }} />

          {/* Status Label in Orb */}
          <span style={{
            fontSize: '0.8rem',
            fontWeight: 700,
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            color: '#ffffff',
            textShadow: '0 2px 10px rgba(0,0,0,0.8)'
          }}>
            {status === 'listening' && 'Listening...'}
            {status === 'thinking' && 'Thinking...'}
            {status === 'speaking' && 'Speaking...'}
            {status === 'idle' && 'Tap to Speak'}
          </span>
        </div>
      </div>

      {/* Audio Wave Bars */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
        height: '24px',
        marginTop: '16px'
      }}>
        {[40, 75, 55, 90, 60, 80, 45, 95, 70, 50].map((h, i) => (
          <div
            key={i}
            style={{
              width: '3px',
              height: status === 'listening' || status === 'speaking' ? `${h}%` : '15%',
              borderRadius: '999px',
              background: status === 'listening' 
                ? 'var(--accent-emerald)' 
                : status === 'speaking' 
                ? 'var(--accent-cyan)' 
                : 'rgba(255, 255, 255, 0.2)',
              transition: 'height 0.15s ease',
              animation: (status === 'listening' || status === 'speaking') 
                ? `wave-bounce ${0.4 + (i * 0.08)}s infinite alternate ease-in-out` 
                : 'none'
            }}
          />
        ))}
      </div>

      <style>{`
        @keyframes orb-spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes orb-pulse {
          0% { transform: scale(0.95); opacity: 0.6; }
          50% { transform: scale(1.12); opacity: 0.9; }
          100% { transform: scale(0.95); opacity: 0.6; }
        }
        @keyframes orb-breathe {
          0% { transform: scale(0.98); opacity: 0.4; }
          50% { transform: scale(1.05); opacity: 0.7; }
          100% { transform: scale(0.98); opacity: 0.4; }
        }
        @keyframes wave-bounce {
          0% { height: 15%; }
          100% { height: 90%; }
        }
      `}</style>
    </div>
  );
}
