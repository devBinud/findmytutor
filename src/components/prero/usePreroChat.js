import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { subscribeVerifiedTutors } from '../../lib/db';
import { PRERO_CONFIG, buildWelcomeMessage } from './preroConfig';
import { createUserMessage, generatePreroReply } from './preroEngine';

function loadSavedMessages() {
  try {
    const raw = localStorage.getItem(PRERO_CONFIG.storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore storage read errors (e.g., private browsing restrictions)
  }
  return [];
}

export function usePreroChat() {
  const { role } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [unread, setUnread] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [tutors, setTutors] = useState([]);
  const [context, setContext] = useState({});
  const [history, setHistory] = useState(() => loadSavedMessages());

  const replyTimerRef = useRef(null);

  // Always derive the welcome greeting from the latest role when no messages exist yet.
  const messages = useMemo(() => {
    if (history.length === 0) return [buildWelcomeMessage(role)];
    if (history.length === 1 && history[0].id === 'prero-welcome') {
      return [buildWelcomeMessage(role)];
    }
    return history;
  }, [history, role]);

  // Save conversation messages to localStorage (skip storing an untouched welcome-only state).
  useEffect(() => {
    try {
      if (history.length === 0) {
        localStorage.removeItem(PRERO_CONFIG.storageKey);
      } else {
        const trimmed = history.slice(-PRERO_CONFIG.maxMessages);
        localStorage.setItem(PRERO_CONFIG.storageKey, JSON.stringify(trimmed));
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  // Lazily subscribe to verified tutors only after the user opens Prero AI once.
  useEffect(() => {
    if (!hasOpened) return undefined;
    const unsubscribe = subscribeVerifiedTutors(
      (list) => setTutors(list),
      () => setTutors([])
    );
    return unsubscribe;
  }, [hasOpened]);

  // Clean up pending typing timer on unmount.
  useEffect(() => () => {
    if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
  }, []);

  const openChat = useCallback(() => {
    setIsOpen(true);
    setHasOpened(true);
    setUnread(false);
  }, []);

  const closeChat = useCallback(() => {
    setIsOpen(false);
  }, []);

  const toggleOpen = useCallback(() => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        setHasOpened(true);
        setUnread(false);
      }
      return next;
    });
  }, []);

  const sendMessage = useCallback(
    (rawText) => {
      const cleaned = (rawText || '').trim().slice(0, PRERO_CONFIG.maxInputLength);
      if (!cleaned) return;

      if (replyTimerRef.current) {
        clearTimeout(replyTimerRef.current);
      }

      const userMsg = createUserMessage(cleaned);
      setHistory((prev) => {
        const base =
          prev.length === 0 || (prev.length === 1 && prev[0].id === 'prero-welcome')
            ? [buildWelcomeMessage(role)]
            : prev;
        return [...base, userMsg];
      });
      setIsTyping(true);

      const delay =
        PRERO_CONFIG.typingDelayMin +
        Math.random() * (PRERO_CONFIG.typingDelayMax - PRERO_CONFIG.typingDelayMin);

      replyTimerRef.current = setTimeout(() => {
        const reply = generatePreroReply(cleaned, { tutors, context, role });
        if (reply.contextUpdate) {
          setContext((prev) =>
            Object.keys(reply.contextUpdate).length === 0 ? {} : { ...prev, ...reply.contextUpdate }
          );
        }
        setHistory((prev) => [...prev, reply]);
        setIsTyping(false);
        replyTimerRef.current = null;
      }, delay);
    },
    [tutors, context, role]
  );

  const clearChat = useCallback(() => {
    if (replyTimerRef.current) {
      clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    setIsTyping(false);
    setContext({});
    setHistory([]);
    try {
      localStorage.removeItem(PRERO_CONFIG.storageKey);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return {
    isOpen,
    unread,
    isTyping,
    messages,
    openChat,
    closeChat,
    toggleOpen,
    sendMessage,
    clearChat,
  };
}
