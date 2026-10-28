import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Send, Volume2, VolumeX, Sparkles, RefreshCw, Bot, User } from 'lucide-react';
import VoiceOrb from './VoiceOrb';
import FeedbackCard from './FeedbackCard';
import { sendChatMessage, startConversationSession, endConversationSession } from '../api/client';

export default function VoiceConversation({ currentUser }) {
  const [messages, setMessages] = useState([
    {
      id: 'init-1',
      role: 'ai',
      content: "Hello! I am TalkMate AI, your personal English communication coach. Tap the glowing orb or type below to practice talking with me!",
      feedback: null,
      scores: null
    }
  ]);

  const [inputMessage, setInputMessage] = useState('');
  const [status, setStatus] = useState('idle'); // 'idle' | 'listening' | 'thinking' | 'speaking'
  const [mode, setMode] = useState('general');
  const [sessionId, setSessionId] = useState(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);
  const sessionStartTimeRef = useRef(Date.now());
  const activeSessionRef = useRef(null);

  // Initialize and persist backend session when mode or user changes
  useEffect(() => {
    let isMounted = true;
    sessionStartTimeRef.current = Date.now();

    startConversationSession(currentUser?.id, mode).then((data) => {
      if (!isMounted) return;
      if (data?.session?.id) {
        setSessionId(data.session.id);
        activeSessionRef.current = data.session.id;
      }
      if (data?.greeting) {
        setMessages([
          {
            id: `init-${Date.now()}`,
            role: 'ai',
            content: data.greeting,
            feedback: null,
            scores: null
          }
        ]);
      }
    }).catch((err) => {
      console.warn('Backend session start fallback:', err);
    });

    return () => {
      isMounted = false;
      const currentSid = activeSessionRef.current;
      if (currentSid) {
        const durationSec = Math.max(1, Math.round((Date.now() - sessionStartTimeRef.current) / 1000));
        endConversationSession(currentSid, durationSec).catch(() => {});
      }
    };
  }, [mode, currentUser?.id]);

  // Initialize Web Speech API
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setStatus('listening');
      };

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        if (transcript.trim()) {
          handleSendMessage(transcript);
        }
      };

      recognition.onerror = (e) => {
        console.warn('Speech recognition error:', e.error);
        setStatus('idle');
      };

      recognition.onend = () => {
        if (status === 'listening') {
          setStatus('idle');
        }
      };

      recognitionRef.current = recognition;
    }
  }, []);

  // Auto-scroll chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, status]);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert("Speech recognition isn't supported in this browser. You can type your message in the chat box!");
      return;
    }

    if (status === 'listening') {
      recognitionRef.current.stop();
      setStatus('idle');
    } else {
      window.speechSynthesis?.cancel();
      try {
        recognitionRef.current.start();
      } catch (e) {
        recognitionRef.current.stop();
      }
    }
  };

  const speakText = (text) => {
    if (!isAudioEnabled || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();

    // Clean markdown before speaking
    const clean = text.replace(/[*#_`]/g, '').replace(/📝.*$/s, '').trim();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.lang = 'en-US';

    utterance.onstart = () => setStatus('speaking');
    utterance.onend = () => setStatus('idle');
    utterance.onerror = () => setStatus('idle');

    window.speechSynthesis.speak(utterance);
  };

  const handleSendMessage = async (textToSend) => {
    const text = textToSend || inputMessage;
    if (!text.trim() || status === 'thinking') return;

    setInputMessage('');
    setStatus('thinking');

    const newUserMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text
    };

    setMessages(prev => [...prev, newUserMsg]);

    const historyPayload = messages.slice(-6).map(m => ({
      role: m.role,
      content: m.content
    }));

    try {
      const result = await sendChatMessage(text, historyPayload, mode, null, 'intermediate', sessionId);

      const aiReply = {
        id: result.id || `ai-${Date.now()}`,
        role: 'ai',
        content: result.conversational || result.response || result.content,
        feedback: result.feedback,
        scores: result.scores
      };

      setMessages(prev => [...prev, aiReply]);
      speakText(result.conversational || result.response || result.content);
    } catch (error) {
      setStatus('idle');
      console.error(error);
    }
  };

  const quickPrompts = [
    "Tell me about your favorite technology and why you like it.",
    "Could you practice a 2-minute elevator pitch with me?",
    "Check my grammar: 'Yesterday I went to market and buyinged some fruits.'"
  ];

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '0 20px 40px' }}>
      {/* Mode Selector Pill */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        margin: '16px 0',
        flexWrap: 'wrap'
      }}>
        {[
          { id: 'general', label: '💬 General Conversation' },
          { id: 'grammar', label: '📝 Grammar Coach' },
          { id: 'pronunciation', label: '🗣️ Pronunciation Trainer' },
          { id: 'roleplay', label: '🎭 Roleplay (Cafe / Office)' },
        ].map(m => (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            style={{
              padding: '6px 14px',
              borderRadius: '999px',
              border: 'none',
              background: mode === m.id ? 'var(--accent-gradient)' : 'rgba(255, 255, 255, 0.06)',
              color: mode === m.id ? '#ffffff' : 'var(--text-muted)',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Hero Voice Visualizer Orb */}
      <div className="glass-panel" style={{
        padding: '24px',
        textAlign: 'center',
        marginBottom: '24px',
        background: 'radial-gradient(ellipse at center, rgba(30, 27, 75, 0.6) 0%, rgba(15, 23, 42, 0.8) 100%)'
      }}>
        <VoiceOrb status={status} onClick={toggleListening} />
        
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginTop: '8px' }}>
          <button
            onClick={toggleListening}
            className={status === 'listening' ? 'btn-primary' : 'btn-secondary'}
            style={{
              background: status === 'listening' ? '#ef4444' : undefined,
              boxShadow: status === 'listening' ? '0 0 20px rgba(239, 68, 68, 0.6)' : undefined
            }}
          >
            {status === 'listening' ? <MicOff size={18} /> : <Mic size={18} />}
            <span>{status === 'listening' ? 'Stop Listening' : 'Start Voice Chat'}</span>
          </button>

          <button
            onClick={() => setIsAudioEnabled(!isAudioEnabled)}
            className="btn-secondary"
            title="Toggle Voice Speech Synthesis"
          >
            {isAudioEnabled ? <Volume2 size={18} color="var(--accent-emerald)" /> : <VolumeX size={18} color="var(--text-subtle)" />}
            <span>{isAudioEnabled ? 'Voice Audio: On' : 'Voice Audio: Muted'}</span>
          </button>
        </div>
      </div>

      {/* Conversation Thread */}
      <div className="glass-panel" style={{
        padding: '24px',
        minHeight: '380px',
        maxHeight: '480px',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        marginBottom: '20px'
      }}>
        {messages.map(msg => (
          <div
            key={msg.id}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start',
            }}
          >
            <div style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              maxWidth: '85%',
              flexDirection: msg.role === 'user' ? 'row-reverse' : 'row'
            }}>
              {/* Avatar Icon */}
              <div style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                background: msg.role === 'user' ? 'var(--accent-cyan)' : 'var(--accent-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                {msg.role === 'user' ? <User size={18} color="#0f172a" /> : <Bot size={18} color="#ffffff" />}
              </div>

              {/* Message Bubble */}
              <div style={{
                padding: '12px 18px',
                borderRadius: '16px',
                background: msg.role === 'user'
                  ? 'linear-gradient(135deg, #4f46e5 0%, #3730a3 100%)'
                  : 'rgba(255, 255, 255, 0.06)',
                color: '#ffffff',
                fontSize: '0.94rem',
                lineHeight: 1.5,
                border: msg.role === 'user' ? 'none' : '1px solid var(--border-glass)',
                boxShadow: msg.role === 'user' ? '0 4px 15px rgba(79, 70, 229, 0.3)' : 'none'
              }}>
                {msg.content}
              </div>
            </div>

            {/* AI Feedback Attached */}
            {msg.role === 'ai' && (msg.feedback || msg.scores) && (
              <div style={{ width: '85%', marginLeft: '44px' }}>
                <FeedbackCard feedback={msg.feedback} scores={msg.scores} />
              </div>
            )}
          </div>
        ))}

        {status === 'thinking' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-muted)' }}>
            <RefreshCw size={16} className="spin" style={{ animation: 'spin 1.5s linear infinite' }} />
            <span style={{ fontSize: '0.86rem' }}>TalkMate AI is formulating coaching advice...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Starter Chips */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        overflowX: 'auto',
        marginBottom: '16px',
        paddingBottom: '4px'
      }}>
        <Sparkles size={16} color="var(--accent-amber)" style={{ flexShrink: 0 }} />
        <span style={{ fontSize: '0.78rem', color: 'var(--text-subtle)', flexShrink: 0, fontWeight: 600 }}>Try saying:</span>
        {quickPrompts.map((prompt, i) => (
          <button
            key={i}
            onClick={() => handleSendMessage(prompt)}
            style={{
              padding: '4px 12px',
              borderRadius: '999px',
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid var(--border-glass)',
              color: 'var(--text-muted)',
              fontSize: '0.78rem',
              whiteSpace: 'nowrap',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--text-main)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
          >
            "{prompt}"
          </button>
        ))}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
        className="glass-panel"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '8px 12px 8px 18px',
          background: 'rgba(15, 23, 42, 0.95)'
        }}
      >
        <input
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder="Speak into microphone or type your message..."
          style={{
            flex: 1,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: '#ffffff',
            fontSize: '0.95rem',
            fontFamily: 'inherit'
          }}
        />

        <button
          type="button"
          onClick={toggleListening}
          style={{
            background: status === 'listening' ? '#ef4444' : 'rgba(255, 255, 255, 0.08)',
            border: 'none',
            borderRadius: '10px',
            width: '40px',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
          title="Microphone input"
        >
          {status === 'listening' ? <MicOff size={18} /> : <Mic size={18} />}
        </button>

        <button
          type="submit"
          className="btn-primary"
          style={{ padding: '10px 18px', borderRadius: '10px' }}
        >
          <Send size={16} />
          <span>Send</span>
        </button>
      </form>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
