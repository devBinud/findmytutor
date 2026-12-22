import { useEffect, useState } from 'react';
import { FaCircleCheck, FaCircleExclamation, FaPaperPlane, FaXmark } from 'react-icons/fa6';
import { toast } from 'sonner';
import { createSupportMessage } from '../lib/db';
import './SupportContactModal.css';

const TOPICS = [
  'Login / Signup issue',
  'Finding a tutor',
  'Tutor registration & verification',
  'Demo booking issue',
  'Credits & payments',
  'Other',
];

export default function SupportContactModal({ onClose, defaultEmail = '', defaultName = '' }) {
  const [name, setName] = useState(defaultName);
  const [contact, setContact] = useState(defaultEmail);
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !sending) onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [sending, onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!message.trim()) {
      setError('Please write your message for our support team.');
      return;
    }

    setSending(true);
    try {
      await createSupportMessage({
        name: name.trim(),
        contact: contact.trim(),
        topic,
        message: message.trim(),
        page: window.location.pathname,
      });
      setSent(true);
      toast.success('Message sent to support');
    } catch (err) {
      console.warn('Could not save support message:', err);
      setError('Could not send your message right now. Please try again in a moment.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="scm-overlay"
      onClick={() => !sending && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="scm-title"
    >
      <div className="scm-card" onClick={(e) => e.stopPropagation()}>
        <div className="scm-header">
          <div>
            <h2 id="scm-title">Contact Support</h2>
            <p>Write to the FindMyTutor team and we&apos;ll get back to you soon.</p>
          </div>
          <button
            type="button"
            className="scm-close-btn"
            onClick={onClose}
            disabled={sending}
            aria-label="Close support dialog"
          >
            <FaXmark size={16} />
          </button>
        </div>

        {sent ? (
          <div className="scm-success">
            <div className="scm-success-icon">
              <FaCircleCheck size={34} />
            </div>
            <h3>Message received!</h3>
            <p>
              Thanks for reaching out. Our support team has received your message and will reply shortly.
            </p>
            <div className="scm-success-actions">
              <button type="button" className="scm-btn-primary" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <form className="scm-form" onSubmit={handleSubmit}>
            {error && (
              <div className="scm-error" role="alert">
                <FaCircleExclamation size={14} />
                <span>{error}</span>
              </div>
            )}

            <div className="scm-row">
              <div className="scm-field">
                <label htmlFor="scm-name">Your name</label>
                <input
                  id="scm-name"
                  type="text"
                  maxLength={100}
                  placeholder="e.g. Abhijit"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="scm-field">
                <label htmlFor="scm-contact">Email or phone *</label>
                <input
                  id="scm-contact"
                  type="text"
                  required
                  maxLength={140}
                  placeholder="Where should we reply?"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                />
              </div>
            </div>

            <div className="scm-field">
              <label htmlFor="scm-topic">Topic</label>
              <select id="scm-topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
                {TOPICS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="scm-field">
              <label htmlFor="scm-message">Message *</label>
              <textarea
                id="scm-message"
                rows="4"
                required
                maxLength={1200}
                placeholder="Tell us how we can help you…"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <div className="scm-actions">
              <button type="button" className="scm-btn-cancel" onClick={onClose} disabled={sending}>
                Cancel
              </button>
              <button type="submit" className="scm-btn-primary" disabled={sending || !message.trim()}>
                <FaPaperPlane size={13} />
                <span>{sending ? 'Sending...' : 'Send message'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
