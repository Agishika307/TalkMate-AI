import React, { useState, useEffect } from 'react';
import { Flame, Clock, Award, TrendingUp, Trophy, Sparkles, CheckCircle2 } from 'lucide-react';
import { getProgressDashboard, getLeaderboard } from '../api/client';

export default function ProgressDashboard({ currentUser }) {
  const [data, setData] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);

  useEffect(() => {
    getProgressDashboard(currentUser?.id).then(setData);
    getLeaderboard().then(l => {
      if (l && l.weekly) setLeaderboard(l.weekly);
    });
  }, [currentUser]);

  const streak = data?.current_streak ?? currentUser?.streak ?? 0;
  const practiceTime = data?.daily_practice_time ?? 0;
  const wordsLearned = data?.vocabulary_learned ?? 0;
  const score = data?.communication_score ?? 0;

  const stats = [
    { label: 'Current Streak', val: `${streak} Days`, icon: Flame, color: '#f59e0b', sub: streak > 0 ? 'Consistent practice' : 'Start your streak today' },
    { label: 'Practice Time', val: `${practiceTime} mins`, icon: Clock, color: 'var(--accent-cyan)', sub: 'Today’s session' },
    { label: 'Words Learned', val: `${wordsLearned}`, icon: Sparkles, color: 'var(--accent-primary)', sub: 'Saved in SQL database' },
    { label: 'Overall Score', val: score > 0 ? `${score}/10` : 'Not yet tested', icon: Award, color: 'var(--accent-emerald)', sub: score > 0 ? 'AI evaluation score' : 'Complete a voice session' },
  ];

  const days = data?.charts?.daily || [
    { day: 'Mon', minutes: 0 },
    { day: 'Tue', minutes: 0 },
    { day: 'Wed', minutes: 0 },
    { day: 'Thu', minutes: 0 },
    { day: 'Fri', minutes: 0 },
    { day: 'Sat', minutes: 0 },
    { day: 'Sun', minutes: 0 }
  ];

  const totalMinutes = days.reduce((acc, d) => acc + (d.minutes || 0), 0);

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', padding: '0 20px 40px' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '28px' }}>
        <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>
          Your Fluency <span className="gradient-text">Analytics & Leaderboard</span>
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
          Real-time practice logs persisted in your local PostgreSQL database
        </p>
      </div>

      {/* KPI Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px', marginBottom: '28px' }}>
        {stats.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={i} className="glass-panel" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>{s.label}</span>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Icon size={18} color={s.color} />
                </div>
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '4px' }}>
                {s.val}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-subtle)' }}>
                {s.sub}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Grid: Weekly Chart & Leaderboard */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
        {/* Weekly Activity Chart */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <TrendingUp size={18} color="var(--accent-cyan)" />
              <span>Weekly Practice Distribution</span>
            </h3>
            <span style={{ fontSize: '0.78rem', color: 'var(--accent-emerald)', fontWeight: 600 }}>
              {totalMinutes > 0 ? `${totalMinutes} mins practiced` : 'Ready to start'}
            </span>
          </div>

          {/* Bar Chart Visualization */}
          <div style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            height: '180px',
            paddingTop: '20px',
            borderBottom: '1px solid var(--border-glass)'
          }}>
            {days.map((d, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', flex: 1 }}>
                <div style={{
                  width: '28px',
                  height: d.minutes > 0 ? `${Math.max(12, (d.minutes / 50) * 140)}px` : '4px',
                  background: d.minutes > 0 ? 'var(--accent-gradient)' : 'rgba(255, 255, 255, 0.08)',
                  borderRadius: '6px 6px 0 0',
                  transition: 'height 0.4s ease'
                }} />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{d.day}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '12px', fontSize: '0.78rem', color: 'var(--text-subtle)' }}>
            <span>Target: 30 mins / day</span>
            <span>Total: {totalMinutes} minutes</span>
          </div>
        </div>

        {/* Global Leaderboard */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Trophy size={18} color="#f59e0b" />
              <span>PostgreSQL Leaderboard</span>
            </h3>
            <span style={{ fontSize: '0.75rem', padding: '3px 8px', borderRadius: '6px', background: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24', fontWeight: 600 }}>
              Live SQL
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {leaderboard.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-subtle)', fontSize: '0.88rem' }}>
                No registered learners yet. Be the first to practice and take rank #1!
              </div>
            ) : (
              leaderboard.map((u, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    background: u.name === currentUser?.name ? 'rgba(99, 102, 241, 0.2)' : 'rgba(255, 255, 255, 0.03)',
                    border: u.name === currentUser?.name ? '1px solid rgba(99, 102, 241, 0.4)' : '1px solid transparent'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      background: u.rank === 1 ? '#f59e0b' : u.rank === 2 ? '#94a3b8' : '#38bdf8',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      color: '#0f172a'
                    }}>
                      {u.rank}
                    </div>
                    <div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-main)' }}>
                        {u.name} {u.name === currentUser?.name && '(You)'}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-subtle)' }}>
                        {u.badge || 'Learner'}
                      </div>
                    </div>
                  </div>

                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>
                    {u.xp || 0} XP
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
