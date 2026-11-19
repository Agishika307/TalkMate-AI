import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Send, Volume2, VolumeX, Sparkles, Bot, User, Copy, Check, RotateCcw, MessageSquare, BookOpen, Mic as MicIcon, Drama } from 'lucide-react';
import FeedbackCard from './FeedbackCard';
import { sendChatMessage, startConversationSession, endConversationSession } from '../api/client';

export default function VoiceConversation({ currentUser }) {
  const [messages, setMessages] = useState([
    {
      id: 'init-1',
      role: 'ai',
      content: "Hello! I'm your TalkMate AI coach. You can type or tap the microphone to practice English conversation, get instant grammar corrections, and improve your fluency!",
      feedback: null,
      scores: null
    }
  ]);

  const [inputMessage, setInputMessage] = useState('');
  const [status, setStatus] = useState('idle'); // 'idle' | 'listening' | 'thinking' | 'speaking'
  const [mode, setMode] = useState('general');
  const [sessionId, setSessionId] = useState(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [copiedId, setCopiedId] = useState(null);

  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);
  const sessionStartTimeRef = useRef(Date.now());
  const activeSessionRef = useRef(null);
  const inputRef = useRef(null);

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

  // Initialize Web Speech API for voice input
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

  // Auto-scroll chat to bottom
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

    // Clean markdown and coaching headers before speaking
    const clean = text.replace(/[*#_`]/g, '').replace(/📌.*$/s, '').replace(/📝.*$/s, '').trim();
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
      content: text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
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
        scores: result.scores,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, aiReply]);
      speakText(result.conversational || result.response || result.content);
    } catch (error) {
      console.error(error);
    } finally {
      setStatus('idle');
    }
  };

  const handleCopyText = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleResetChat = () => {
    window.speechSynthesis?.cancel();
    setMessages([
      {
        id: `init-${Date.now()}`,
        role: 'ai',
        content: "Chat reset! What topic or grammar concept would you like to practice today?",
        feedback: null,
        scores: null,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    setInputMessage('');
  };

  const modes = [
    { id: 'general', label: '💬 General Conversation', icon: MessageSquare },
    { id: 'grammar', label: '📝 Grammar Coach', icon: BookOpen },
    { id: 'pronunciation', label: '🗣️ Pronunciation', icon: MicIcon },
    { id: 'roleplay', label: '🎭 Roleplay Scenario', icon: Drama }
  ];

  const quickPrompts = [
    "Check my grammar: 'Yesterday I went to market and buyinged some fruits.'",
    "Tell me about your favorite technology and why you like it.",
    "Could you practice a 2-minute elevator pitch with me?",
    "Explain the difference between 'their', 'there', and 'they're'."
  ];

  return (
    <div style={{
      maxWidth: '1020px',
      margin: '0 auto',
      padding: '0 16px 20px',
      display: 'flex',
      flexDirection: 'column',
      height: 'calc(100vh - 80px)',
      boxSizing: 'border-box'
    }}>
      {/* Top Control Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 18px',
        marginBottom: '12px',
        borderRadius: '16px',
        background: 'var(--bg-card)',
        backdropFilter: 'blur(12px)',
        border: '1px solid var(--border-glass)',
        boxShadow: 'var(--shadow-card)',
        flexWrap: 'wrap',
        gap: '10px'
      }}>
        {/* Practice Mode Selector Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {modes.map(m => {
            const isSelected = mode === m.id;
            return (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '999px',
                  border: isSelected ? '1px solid rgba(99, 102, 241, 0.4)' : '1px solid transparent',
                  background: isSelected ? 'var(--accent-gradient)' : 'rgba(255, 255, 255, 0.05)',
                  color: isSelected ? '#ffffff' : 'var(--text-muted)',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  boxShadow: isSelected ? '0 2px 10px rgba(99, 102, 241, 0.3)' : 'none'
                }}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Audio & New Chat Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={() => setIsAudioEnabled(!isAudioEnabled)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid var(--border-glass)',
              background: 'rgba(255, 255, 255, 0.04)',
              color: isAudioEnabled ? 'var(--accent-emerald)' : 'var(--text-subtle)',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
            title={isAudioEnabled ? "Speech voice is active" : "Speech voice is muted"}
          >
            {isAudioEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            <span>{isAudioEnabled ? 'Voice: On' : 'Voice: Muted'}</span>
          </button>

          <button
            onClick={handleResetChat}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid var(--border-glass)',
              background: 'rgba(255, 255, 255, 0.04)',
              color: 'var(--text-muted)',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
            title="Start New Conversation"
          >
            <RotateCcw size={14} />
            <span>New Chat</span>
          </button>
        </div>
      </div>

      {/* Main Chat Thread (ChatGPT / Gemini style) */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px 20px',
        borderRadius: '20px',
        background: 'var(--bg-chat)',
        backdropFilter: 'blur(10px)',
        border: '1px solid var(--border-glass)',
        boxShadow: 'var(--shadow-card)',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        marginBottom: '12px'
      }}>
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: isUser ? 'flex-end' : 'flex-start',
                width: '100%'
              }}
            >
              <div style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                maxWidth: '85%',
                flexDirection: isUser ? 'row-reverse' : 'row'
              }}>
                {/* Avatar Icon */}
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  background: isUser ? 'var(--accent-gradient)' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: isUser ? '0 2px 10px rgba(99, 102, 241, 0.4)' : '0 2px 10px rgba(16, 185, 129, 0.4)',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  color: '#ffffff'
                }}>
                  {isUser ? (
                    currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : <User size={18} />
                  ) : (
                    <Bot size={18} />
                  )}
                </div>

                {/* Message Bubble Body */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{
                    padding: '14px 18px',
                    borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                    background: isUser
                      ? 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)'
                      : 'var(--bg-bubble-ai)',
                    color: isUser ? '#ffffff' : 'var(--text-bubble-ai)',
                    fontSize: '0.96rem',
                    lineHeight: 1.6,
                    border: isUser ? 'none' : '1px solid var(--border-bubble-ai)',
                    boxShadow: isUser ? '0 4px 16px rgba(79, 70, 229, 0.25)' : 'var(--shadow-card)',
                    wordBreak: 'break-word',
                    whiteSpace: 'pre-wrap'
                  }}>
                    {msg.content}
                  </div>

                  {/* Message Action Toolbar */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '0 4px',
                    fontSize: '0.72rem',
                    color: 'var(--text-subtle)',
                    justifyContent: isUser ? 'flex-end' : 'flex-start'
                  }}>
                    {msg.time && <span>{msg.time}</span>}

                    {!isUser && (
                      <>
                        <button
                          onClick={() => speakText(msg.content)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--text-subtle)',
                            cursor: 'pointer',
                            padding: '2px 4px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '0.72rem'
                          }}
                          title="Listen to this message"
                        >
                          <Volume2 size={13} />
                          <span>Listen</span>
                        </button>

                        <button
                          onClick={() => handleCopyText(msg.id, msg.content)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: copiedId === msg.id ? 'var(--accent-emerald)' : 'var(--text-subtle)',
                            cursor: 'pointer',
                            padding: '2px 4px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '0.72rem'
                          }}
                          title="Copy text"
                        >
                          {copiedId === msg.id ? <Check size={13} /> : <Copy size={13} />}
                          <span>{copiedId === msg.id ? 'Copied!' : 'Copy'}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* AI Coaching Feedback & Scores Card */}
              {!isUser && (msg.feedback || msg.scores) && (
                <div style={{ width: '85%', marginLeft: '48px', marginTop: '6px' }}>
                  <FeedbackCard feedback={msg.feedback} scores={msg.scores} />
                </div>
              )}
            </div>
          );
        })}

        {/* Thinking / Typing Pulse Indicator */}
        {status === 'thinking' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginLeft: '48px' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '12px 18px',
              borderRadius: '16px',
              background: 'var(--bg-bubble-ai)',
              border: '1px solid var(--border-bubble-ai)',
              boxShadow: 'var(--shadow-card)'
            }}>
              <span className="typing-dot" style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#818cf8', animation: 'typing 1.4s infinite ease-in-out' }}></span>
              <span className="typing-dot" style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#818cf8', animation: 'typing 1.4s infinite ease-in-out 0.2s' }}></span>
              <span className="typing-dot" style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#818cf8', animation: 'typing 1.4s infinite ease-in-out 0.4s' }}></span>
              <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginLeft: '8px' }}>
                TalkMate AI is evaluating your English...
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Starter Prompts Carousel Chips */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        overflowX: 'auto',
        marginBottom: '10px',
        padding: '2px 4px',
        whiteSpace: 'nowrap',
        scrollbarWidth: 'none'
      }}>
        <Sparkles size={15} color="var(--accent-amber)" style={{ flexShrink: 0 }} />
        <span style={{ fontSize: '0.76rem', color: 'var(--text-subtle)', fontWeight: 600, flexShrink: 0 }}>Try asking:</span>
        {quickPrompts.map((prompt, i) => (
          <button
            key={i}
            onClick={() => handleSendMessage(prompt)}
            style={{
              padding: '5px 12px',
              borderRadius: '999px',
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid var(--border-glass)',
              color: 'var(--text-muted)',
              fontSize: '0.78rem',
              cursor: 'pointer',
              transition: 'all 0.2s',
              flexShrink: 0
            }}
            onMouseEnter={e => {
              e.currentTarget.style.color = 'var(--text-main)';
              e.currentTarget.style.background = 'var(--bg-card-hover)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.color = 'var(--text-muted)';
              e.currentTarget.style.background = 'var(--bg-subtle)';
            }}
          >
            "{prompt}"
          </button>
        ))}
      </div>

      {/* Floating Bottom Input Dock (ChatGPT / Gemini style) */}
      <form
        onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '8px 12px 8px 18px',
          borderRadius: '24px',
          background: 'var(--bg-dock)',
          backdropFilter: 'blur(16px)',
          border: '1px solid var(--border-glass)',
          boxShadow: 'var(--shadow-card)'
        }}
      >
        <input
          ref={inputRef}
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder={status === 'listening' ? 'Listening to your voice... speak now!' : 'Speak into microphone or type your message in English...'}
          style={{
            flex: 1,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: 'var(--text-main)',
            fontSize: '0.96rem',
            fontFamily: 'inherit',
            padding: '8px 0'
          }}
        />

        {/* Microphone Button with Listening Glow */}
        <button
          type="button"
          onClick={toggleListening}
          style={{
            background: status === 'listening' ? '#ef4444' : 'var(--bg-subtle)',
            border: '1px solid var(--border-glass)',
            borderRadius: '50%',
            width: '42px',
            height: '42px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: status === 'listening' ? '#ffffff' : 'var(--text-main)',
            cursor: 'pointer',
            transition: 'all 0.2s',
            boxShadow: status === 'listening' ? '0 0 16px rgba(239, 68, 68, 0.8)' : 'none'
          }}
          title={status === 'listening' ? 'Click to stop listening' : 'Click to speak'}
        >
          {status === 'listening' ? <MicOff size={19} /> : <Mic size={19} />}
        </button>

        {/* Send Button */}
        <button
          type="submit"
          disabled={!inputMessage.trim() || status === 'thinking'}
          style={{
            background: inputMessage.trim() ? 'var(--accent-gradient)' : 'rgba(255, 255, 255, 0.05)',
            border: 'none',
            borderRadius: '50%',
            width: '42px',
            height: '42px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: inputMessage.trim() ? '#ffffff' : 'var(--text-subtle)',
            cursor: inputMessage.trim() ? 'pointer' : 'default',
            transition: 'all 0.2s',
            boxShadow: inputMessage.trim() ? '0 2px 12px rgba(99, 102, 241, 0.4)' : 'none'
          }}
          title="Send Message (Enter)"
        >
          <Send size={18} />
        </button>
      </form>

      <style>{`
        @keyframes typing {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
          30% { transform: translateY(-4px); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
