import { Link } from 'react-router-dom';
import {
  FaArrowRight,
  FaArrowUpRightFromSquare,
  FaCircleCheck,
  FaLocationDot,
  FaStar,
} from 'react-icons/fa6';
import Avatar from '../Avatar';
import PreroLogo from './PreroLogo';

// Safely renders inline **bold** and *italic* without dangerouslySetInnerHTML.
function renderInlineFormatting(text, keyPrefix) {
  const parts = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(<strong key={`${keyPrefix}-b-${idx}`}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(<em key={`${keyPrefix}-i-${idx}`}>{token.slice(1, -1)}</em>);
    }
    idx += 1;
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function FormattedText({ text }) {
  const lines = (text || '').split('\n');
  return (
    <div className="prero-msg-text">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="prero-line-spacer" />;
        if (trimmed.startsWith('• ')) {
          return (
            <div key={i} className="prero-bullet-line">
              <span className="prero-bullet-dot" aria-hidden="true" />
              <span>{renderInlineFormatting(trimmed.slice(2), `ln-${i}`)}</span>
            </div>
          );
        }
        return <p key={i}>{renderInlineFormatting(trimmed, `ln-${i}`)}</p>;
      })}
    </div>
  );
}

function formatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function PreroMessage({ message, showChips, onChipClick, onNavigate }) {
  const isUser = message.role === 'user';

  return (
    <div className={`prero-msg-row ${isUser ? 'is-user' : 'is-bot'}`}>
      {!isUser && (
        <div className="prero-msg-avatar" aria-hidden="true">
          <PreroLogo size={16} />
        </div>
      )}

      <div className="prero-msg-content">
        <div className={`prero-bubble ${isUser ? 'is-user' : 'is-bot'}`}>
          <FormattedText text={message.text} />
        </div>

        {/* Inline matched tutor cards */}
        {!isUser && Array.isArray(message.tutors) && message.tutors.length > 0 && (
          <div className="prero-tutor-list">
            {message.tutors.map((tutor) => (
              <Link
                key={tutor.id}
                to={`/tutor/${tutor.id}`}
                className="prero-tutor-card"
                onClick={onNavigate}
              >
                <Avatar src={tutor.photo} name={tutor.name} size={40} className="prero-tutor-avatar" />
                <div className="prero-tutor-info">
                  <div className="prero-tutor-name-row">
                    <span className="prero-tutor-name">{tutor.name}</span>
                    <FaCircleCheck size={12} className="prero-verified-icon" aria-label="Verified" />
                  </div>
                  <div className="prero-tutor-meta">
                    <span className="prero-tutor-rating">
                      <FaStar size={10} /> {tutor.ratingLabel}
                    </span>
                    <span className="prero-meta-sep">•</span>
                    <span className="prero-tutor-loc">
                      <FaLocationDot size={10} /> {tutor.location}
                    </span>
                  </div>
                  <div className="prero-tutor-foot">
                    <span>{tutor.hourlyPrice ? `₹${tutor.hourlyPrice}/hr` : tutor.teachingMode}</span>
                    {tutor.freeDemo && <span className="prero-demo-tag">Free Demo</span>}
                  </div>
                </div>
                <FaArrowRight size={12} className="prero-tutor-arrow" aria-hidden="true" />
              </Link>
            ))}
          </div>
        )}

        {/* Action buttons */}
        {!isUser && Array.isArray(message.actions) && message.actions.length > 0 && (
          <div className="prero-actions">
            {message.actions.map((action, idx) =>
              action.external ? (
                <a
                  key={idx}
                  href={action.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="prero-action-btn is-secondary"
                >
                  <span>{action.label}</span>
                  <FaArrowUpRightFromSquare size={10} />
                </a>
              ) : (
                <Link
                  key={idx}
                  to={action.to}
                  className={`prero-action-btn ${idx === 0 ? 'is-primary' : 'is-secondary'}`}
                  onClick={onNavigate}
                >
                  <span>{action.label}</span>
                  <FaArrowRight size={10} />
                </Link>
              )
            )}
          </div>
        )}

        {/* Follow-up quick reply chips (only shown on the latest bot message) */}
        {!isUser && showChips && Array.isArray(message.chips) && message.chips.length > 0 && (
          <div className="prero-chips">
            {message.chips.map((chip) => (
              <button
                key={chip}
                type="button"
                className="prero-chip"
                onClick={() => onChipClick(chip)}
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        {message.timestamp && (
          <span className={`prero-msg-time ${isUser ? 'is-user' : 'is-bot'}`}>
            {formatTime(message.timestamp)}
          </span>
        )}
      </div>
    </div>
  );
}
