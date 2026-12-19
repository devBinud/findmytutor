import { useEffect, useRef, useState } from 'react';
import { FaPaperPlane, FaRotateRight, FaXmark } from 'react-icons/fa6';
import { PRERO_CONFIG } from './preroConfig';
import { usePreroChat } from './usePreroChat';
import PreroLauncher from './PreroLauncher';
import PreroLogo from './PreroLogo';
import PreroMessage from './PreroMessage';
import './prero.css';

export default function PreroChat() {
  const {
    isOpen,
    isTyping,
    messages,
    toggleOpen,
    closeChat,
    sendMessage,
    clearChat,
  } = usePreroChat();

  const [input, setInput] = useState('');
  const endRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll to latest message or typing indicator.
  useEffect(() => {
    if (!isOpen) return;
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isTyping, isOpen]);

  // Focus input when opened and close on Escape key.
  useEffect(() => {
    if (!isOpen) return undefined;
    const focusTimer = setTimeout(() => {
      if (window.innerWidth > 640) inputRef.current?.focus();
    }, 120);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeChat();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, closeChat]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    sendMessage(text);
    setInput('');
  };

  const handleNavigate = () => {
    // On small screens, close the sheet so the user immediately sees the page they navigated to.
    if (window.innerWidth <= 640) {
      closeChat();
    }
  };

  const lastBotIndex = messages.reduce(
    (lastIdx, msg, idx) => (msg.role === 'bot' ? idx : lastIdx),
    -1
  );

  return (
    <div className="prero-root">
      {isOpen && (
        <section
          id="prero-chat-panel"
          className="prero-panel"
          role="dialog"
          aria-modal="false"
          aria-label={`${PRERO_CONFIG.name} chat`}
        >
          {/* Header */}
          <header className="prero-header">
            <div className="prero-header-left">
              <div className="prero-header-avatar" aria-hidden="true">
                <PreroLogo size={24} />
              </div>
              <div className="prero-header-meta">
                <h3 className="prero-header-title">{PRERO_CONFIG.name}</h3>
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
                <FaRotateRight size={13} />
              </button>
              <button
                type="button"
                className="prero-icon-btn"
                onClick={closeChat}
                title="Close chat"
                aria-label="Close chat"
              >
                <FaXmark size={16} />
              </button>
            </div>
          </header>

          {/* Messages */}
          <div className="prero-messages" role="log" aria-live="polite">
            {messages.map((msg, idx) => (
              <PreroMessage
                key={msg.id}
                message={msg}
                showChips={!isTyping && idx === lastBotIndex}
                onChipClick={(chip) => sendMessage(chip)}
                onNavigate={handleNavigate}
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

          {/* Input composer */}
          <form className="prero-composer" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              type="text"
              className="prero-input"
              placeholder={`Ask ${PRERO_CONFIG.shortName} anything…`}
              value={input}
              maxLength={PRERO_CONFIG.maxInputLength}
              onChange={(e) => setInput(e.target.value)}
              aria-label={`Message ${PRERO_CONFIG.name}`}
            />
            <button
              type="submit"
              className="prero-send-btn"
              disabled={!input.trim()}
              aria-label="Send message"
            >
              <FaPaperPlane size={13} />
            </button>
          </form>

          <div className="prero-footer-note">
            <span>{PRERO_CONFIG.name}</span> • Instant answers for FindMyTutor
          </div>
        </section>
      )}

      <PreroLauncher isOpen={isOpen} onClick={toggleOpen} />
    </div>
  );
}
