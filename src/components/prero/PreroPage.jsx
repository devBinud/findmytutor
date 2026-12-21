import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaPaperPlane, FaRotateRight } from 'react-icons/fa6';
import { useSeo } from '../../lib/seo';
import { PRERO_CONFIG } from './preroConfig';
import { usePreroChat } from './usePreroChat';
import PreroLogo from './PreroLogo';
import PreroMessage from './PreroMessage';
import './prero.css';

export default function PreroPage() {
  useSeo({
    title: `${PRERO_CONFIG.name} – FindMyTutor Support Assistant`,
    description:
      'Chat with Prero AI for instant help finding verified home and online tutors in Assam, booking free demo classes, pricing, and tutor verification.',
    path: '/prero-ai',
  });

  const navigate = useNavigate();
  const { isTyping, messages, sendMessage, clearChat } = usePreroChat({
    autoSubscribeTutors: true,
  });

  const [input, setInput] = useState('');
  const pageRef = useRef(null);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  // Lock page scroll while on the dedicated chat screen and track visualViewport
  // so mobile keyboards (iOS Safari / Android Chrome) never push the header off-screen.
  useEffect(() => {
    const el = pageRef.current;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const syncViewport = () => {
      if (!el) return;
      const vv = window.visualViewport;
      if (vv) {
        el.style.setProperty('--prero-vvh', `${Math.round(vv.height)}px`);
        el.style.setProperty('--prero-vvt', `${Math.round(vv.offsetTop)}px`);
      } else {
        el.style.setProperty('--prero-vvh', '100dvh');
        el.style.setProperty('--prero-vvt', '0px');
      }
      endRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
    };

    syncViewport();
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', syncViewport);
      vv.addEventListener('scroll', syncViewport);
    }
    window.addEventListener('resize', syncViewport);

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      if (vv) {
        vv.removeEventListener('resize', syncViewport);
        vv.removeEventListener('scroll', syncViewport);
      }
      window.removeEventListener('resize', syncViewport);
    };
  }, []);

  // Auto-scroll smoothly when new messages or typing indicator appear.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isTyping]);

  // Autofocus composer on desktop only so mobile doesn't immediately pop the keyboard.
  useEffect(() => {
    if (window.innerWidth > 768) {
      inputRef.current?.focus();
    }
  }, []);

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    sendMessage(text);
    setInput('');
  };

  const lastBotIndex = messages.reduce(
    (lastIdx, msg, idx) => (msg.role === 'bot' ? idx : lastIdx),
    -1
  );

  return (
    <div ref={pageRef} className="prero-page">
      <div className="prero-page-shell">
        {/* Top app header */}
        <header className="prero-page-header">
          <div className="prero-page-header-left">
            <button
              type="button"
              className="prero-icon-btn prero-back-btn"
              onClick={handleBack}
              aria-label="Go back"
              title="Back"
            >
              <FaArrowLeft size={15} />
            </button>

            <div className="prero-header-avatar" aria-hidden="true">
              <PreroLogo size={24} />
            </div>

            <div className="prero-header-meta">
              <h1 className="prero-header-title">{PRERO_CONFIG.name}</h1>
              <p className="prero-header-sub">
                Online • {PRERO_CONFIG.subtitle}
              </p>
            </div>
          </div>

          <div className="prero-header-actions">
            <button
              type="button"
              className="prero-icon-btn"
              onClick={clearChat}
              title="Start new chat"
              aria-label="Start new chat"
            >
              <FaRotateRight size={14} />
            </button>
            <Link to="/tutors" className="prero-page-browse-link">
              Find Tutors
            </Link>
          </div>
        </header>

        {/* Scrollable chat messages */}
        <main className="prero-messages prero-page-messages" role="log" aria-live="polite">
          <div className="prero-page-stream">
            {messages.map((msg, idx) => (
              <PreroMessage
                key={msg.id}
                message={msg}
                showChips={!isTyping && idx === lastBotIndex}
                onChipClick={(chip) => sendMessage(chip)}
                onNavigate={() => {}}
              />
            ))}

            {isTyping && (
              <div className="prero-msg-row is-bot">
                <div className="prero-msg-avatar" aria-hidden="true">
                  <PreroLogo size={16} />
                </div>
                <div className="prero-typing-bubble" aria-label={`${PRERO_CONFIG.name} is typing`}>
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>
        </main>

        {/* Sticky bottom composer */}
        <div className="prero-page-composer-wrap">
          <form className="prero-composer prero-page-composer" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              type="text"
              className="prero-input prero-page-input"
              placeholder={`Ask ${PRERO_CONFIG.shortName} anything…`}
              value={input}
              maxLength={PRERO_CONFIG.maxInputLength}
              enterKeyHint="send"
              onChange={(e) => setInput(e.target.value)}
              onFocus={() => {
                setTimeout(() => {
                  endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
                }, 250);
              }}
              aria-label={`Message ${PRERO_CONFIG.name}`}
            />
            <button
              type="submit"
              className="prero-send-btn prero-page-send-btn"
              disabled={!input.trim()}
              aria-label="Send message"
            >
              <FaPaperPlane size={14} />
            </button>
          </form>

          <div className="prero-footer-note prero-page-footer-note">
            <span>{PRERO_CONFIG.name}</span> • Instant answers for FindMyTutor
          </div>
        </div>
      </div>
    </div>
  );
}
