import React from 'react';
import { CheckCircle2, ArrowRight, Lightbulb, Activity } from 'lucide-react';

export default function FeedbackCard({ feedback, scores }) {
  if (!feedback && !scores) return null;

  return (
    <div className="glass-panel" style={{
      marginTop: '12px',
      padding: '16px 20px',
      borderLeft: '4px solid var(--accent-emerald)',
      background: 'var(--bg-card)',
      boxShadow: 'var(--shadow-card)'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CheckCircle2 size={18} color="var(--accent-emerald)" />
          <h4 style={{ fontSize: '0.92rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
            AI Coach Feedback & Evaluation
          </h4>
        </div>

        {/* Scores Pills */}
        {scores && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: 'rgba(99, 102, 241, 0.12)', color: 'var(--accent-primary)' }}>
              Grammar: {scores.grammar || 8.5}/10
            </span>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: 'rgba(6, 182, 212, 0.12)', color: 'var(--accent-cyan)' }}>
              Fluency: {scores.fluency || 8.0}/10
            </span>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', background: 'rgba(16, 185, 129, 0.12)', color: 'var(--accent-emerald)' }}>
              Vocab: {scores.vocabulary || 8.2}/10
            </span>
          </div>
        )}
      </div>

      {/* Comparison Grid */}
      {feedback && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {feedback.original && (
            <div style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: '10px',
              fontSize: '0.86rem',
              color: 'var(--text-muted)'
            }}>
              <span style={{ fontWeight: 600, minWidth: '70px', color: '#f87171' }}>You said:</span>
              <span style={{ fontStyle: 'italic', textDecoration: 'line-through', opacity: 0.8 }}>
                "{feedback.original}"
              </span>
            </div>
          )}

          {feedback.corrected && (
            <div style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: '10px',
              fontSize: '0.88rem',
              color: 'var(--text-main)',
              background: 'rgba(16, 185, 129, 0.08)',
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid rgba(16, 185, 129, 0.2)'
            }}>
              <span style={{ fontWeight: 700, minWidth: '70px', color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <ArrowRight size={14} /> Better:
              </span>
              <span style={{ fontWeight: 600 }}>
                "{feedback.corrected}"
              </span>
            </div>
          )}

          {feedback.explanation && (
            <div style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '8px',
              fontSize: '0.82rem',
              color: 'var(--text-muted)',
              marginTop: '4px'
            }}>
              <Lightbulb size={15} color="#f59e0b" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{feedback.explanation}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
