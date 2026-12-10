import { useState, useEffect, useRef } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { FaPaperPlane, FaRegComments, FaArrowLeft } from 'react-icons/fa6'
import { toast } from 'sonner'
import { useAuth } from '../context/AuthContext'
import {
  subscribeMyConversations, subscribeMessages, sendMessage, ensureConversation,
  ensureConversationForBooking, getTutor, toDate, LEARNER_ROLES,
} from '../lib/db'
import Avatar from '../components/Avatar'
import { LoadingState, MessageState, SignInRequired } from '../components/PageState'
import { useSeo } from '../lib/seo'

const timeOf = (ts) => toDate(ts)?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) || '';

export default function ChatPage() {
  useSeo({ title: 'Messages', noindex: true });
  const { user, profile, loading } = useAuth();
  const [searchParams] = useSearchParams();

  if (loading) return <LoadingState />;
  if (!user) {
    const next = `/chat${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
    return <SignInRequired next={next} text="Log in to message tutors and keep all your conversations in one place." />;
  }
  if (!profile) {
    return <MessageState title="Finish setting up your account" text="Tell us a little about yourself first." actionTo="/get-started" actionLabel="Continue" />;
  }
  return <Chat user={user} profile={profile} />;
}

function Chat({ user, profile }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTutorId = searchParams.get('tutorId');
  const requestedBookingId = searchParams.get('booking');

  const [conversations, setConversations] = useState([]);
  const [convLoading, setConvLoading] = useState(true);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => subscribeMyConversations(
    user.uid,
    (list) => { setConversations(list); setConvLoading(false); },
    (err) => { console.warn('Conversations failed to load:', err); setConvLoading(false); }
  ), [user.uid]);

  // Open a thread from a link: ?tutorId= (parent messaging a tutor) or ?booking= (tutor messaging a parent).
  useEffect(() => {
    let cancelled = false;
    async function open() {
      try {
        let id = null;
        if (requestedTutorId && LEARNER_ROLES.includes(profile.role) && requestedTutorId !== user.uid) {
          const tutor = await getTutor(requestedTutorId);
          if (!tutor) throw new Error('Tutor not found');
          id = await ensureConversation({ parent: { uid: user.uid, name: profile.name || user.displayName }, tutor });
        } else if (requestedBookingId) {
          id = await ensureConversationForBooking(requestedBookingId);
        }
        if (id && !cancelled) {
          setActiveConvId(id);
          setSearchParams({}, { replace: true });
        }
      } catch (err) {
        if (!cancelled) toast.error('Could not open conversation', { description: err.message });
      }
    }
    if (requestedTutorId || requestedBookingId) open();
    return () => { cancelled = true; };
  }, [requestedTutorId, requestedBookingId, profile, user, setSearchParams]);

  // Default to the most recent thread.
  const currentConvId = activeConvId || conversations[0]?.id || null;

  useEffect(() => {
    if (!currentConvId) return undefined;
    return subscribeMessages(currentConvId, setMessages, (err) => console.warn('Messages failed to load:', err));
  }, [currentConvId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // The person on the other side of a thread, from the viewer's point of view.
  const otherParty = (conv) => (conv.tutorId === user.uid
    ? { name: conv.parentName, photo: '', subtitle: 'Parent / Student' }
    : { name: conv.tutorName, photo: conv.tutorPhoto, subtitle: 'Tutor' });

  const activeConv = conversations.find((c) => c.id === currentConvId);
  const other = activeConv ? otherParty(activeConv) : null;
  const viewerIsTutor = activeConv?.tutorId === user.uid;

  const isLearner = LEARNER_ROLES.includes(profile.role);
  const emptyState = (
    <div className="chat-empty">
      <span className="chat-empty-icon"><FaRegComments size={26} /></span>
      <h3>No messages yet</h3>
      <p>
        {isLearner
          ? 'Find a tutor you like and tap "Message Tutor" on their profile to start a conversation.'
          : 'When a parent or student messages you, the conversation will appear here.'}
      </p>
      {isLearner && <Link to="/tutors" className="btn-primary">Find a tutor</Link>}
    </div>
  );

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim() || !activeConv || sending) return;
    setSending(true);
    try {
      await sendMessage(activeConv.id, user.uid, messageText);
      setMessageText('');
    } catch (err) {
      toast.error('Message not sent', { description: err.message });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fmt-chat-page">
      {/* On phones the list and the open thread are shown one at a time. */}
      <div className={`fmt-container-inner chat-layout-card ${activeConvId ? 'show-thread' : ''}`}>
        <aside className="chat-sidebar">
          <div className="chat-sidebar-header">
            <h3>Messages</h3>
            {conversations.length > 0 && <span className="chat-count">{conversations.length}</span>}
          </div>

          <div className="conv-list">
            {convLoading ? (
              <LoadingState text="Loading..." />
            ) : conversations.length === 0 ? (
              emptyState
            ) : conversations.map((conv) => {
              const person = otherParty(conv);
              return (
                <button
                  type="button"
                  key={conv.id}
                  className={`conv-item ${conv.id === currentConvId ? 'selected' : ''}`}
                  onClick={() => setActiveConvId(conv.id)}
                >
                  <Avatar src={person.photo} name={person.name} className="conv-avatar" />
                  <div className="conv-info">
                    <div className="conv-title-row">
                      <span className="tutor-name">{person.name}</span>
                      <span className="msg-time">{timeOf(conv.updatedAt)}</span>
                    </div>
                    <p className="last-msg-preview">{conv.lastMessage || 'No messages yet'}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        <main className="chat-main">
          {activeConv ? (
            <>
              <div className="chat-header-bar">
                <div className="chat-user-details">
                  <button type="button" className="chat-back-btn" onClick={() => setActiveConvId(null)} aria-label="Back to conversations">
                    <FaArrowLeft size={15} />
                  </button>
                  <Avatar src={other.photo} name={other.name} className="chat-header-avatar" />
                  <div>
                    <h3 className="chat-tutor-name">{other.name}</h3>
                    <p className="chat-tutor-title">{other.subtitle}</p>
                  </div>
                </div>

                <div className="chat-context-pill">
                  {viewerIsTutor ? (
                    <Link to="/tutor/dashboard" className="btn-xs-link">Open Dashboard</Link>
                  ) : (
                    <>
                      <Link to={`/tutor/${activeConv.tutorId}`} className="btn-xs-link">View Profile</Link>
                      <Link to={`/book-demo/${activeConv.tutorId}`} className="btn-xs-link">Book Demo</Link>
                    </>
                  )}
                </div>
              </div>

              <div className="chat-messages-area">
                {messages.length === 0 && (
                  <p style={{ textAlign: 'center', color: '#94A3B8', margin: '2rem 0' }}>
                    Say hello to {other.name}. Please keep conversations respectful and on the platform.
                  </p>
                )}
                {messages.map((msg) => (
                  <div key={msg.id} className={`message-bubble-wrapper ${msg.senderUid === user.uid ? 'outgoing' : 'incoming'}`}>
                    <div className="message-bubble">
                      <p className="msg-text">{msg.text}</p>
                      <span className="msg-timestamp">{timeOf(msg.createdAt)}</span>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              <p className="chat-privacy-note">Phone numbers and emails are hidden in messages. {viewerIsTutor ? 'You get the parent’s number when you accept their demo request.' : 'Your number is shared with the tutor when they accept your demo request.'}</p>
              <form onSubmit={handleSendMessage} className="chat-input-bar">
                <input
                  type="text"
                  placeholder={`Write a message to ${other.name}...`}
                  value={messageText}
                  maxLength={2000}
                  onChange={(e) => setMessageText(e.target.value)}
                />
                <button type="submit" className="btn-send" disabled={sending} aria-label="Send message">
                  <FaPaperPlane /> <span className="btn-send-label">Send</span>
                </button>
              </form>
            </>
          ) : (
            emptyState
          )}
        </main>
      </div>
    </div>
  )
}
