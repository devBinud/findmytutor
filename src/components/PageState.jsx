import { Link } from 'react-router-dom';

// Shared loading / empty / "please sign in" panels so every page handles them the same way.
export function LoadingState({ text = 'Loading...' }) {
  return (
    <div className="fmt-loader" role="status" aria-live="polite">
      <span className="fmt-loader-ring" aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}

export function MessageState({ title, text, actionTo, actionLabel }) {
  return (
    <div className="fmt-container-inner" style={{ padding: '4rem 1rem' }}>
      <div style={{
        maxWidth: 520, margin: '0 auto', textAlign: 'center', background: '#fff',
        border: '1px solid #E2E8F0', borderRadius: 16, padding: '2.5rem 2rem',
      }}>
        <h2 style={{ margin: '0 0 0.5rem', color: '#0F172A' }}>{title}</h2>
        {text && <p style={{ margin: '0 0 1.5rem', color: '#64748B' }}>{text}</p>}
        {actionTo && <Link to={actionTo} className="btn-primary">{actionLabel}</Link>}
      </div>
    </div>
  );
}

export function SignInRequired({ next, text = 'Please log in or create a free account to continue.' }) {
  return (
    <MessageState
      title="Log in to continue"
      text={text}
      actionTo={`/login?next=${encodeURIComponent(next)}`}
      actionLabel="Log in / Sign up"
    />
  );
}
