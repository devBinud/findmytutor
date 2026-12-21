import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { subscribeVerifiedTutors } from '../../lib/db';
import { PRERO_CONFIG, buildWelcomeMessage } from './preroConfig';
import { createUserMessage, generatePreroReply } from './preroEngine';

function clearLegacyStorage() {
  try {
    localStorage.removeItem(PRERO_CONFIG.storageKey);
  } catch {
    // Ignore storage errors (e.g., private browsing restrictions)
  }
}

export function usePreroChat({ autoSubscribeTutors = false } = {}) {
  const { role } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(autoSubscribeTutors);
  const [unread, setUnread] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [tutors, setTutors] = useState([]);
  const [context, setContext] = useState({});
  const [history, setHistory] = useState([]);

  const replyTimerRef = useRef(null);

  // Remove any previously saved localStorage history so every session starts fresh.
  useEffect(() => {
    clearLegacyStorage();
  }, []);

  // Always derive the welcome greeting from the latest role when no messages exist yet.
  const messages = useMemo(() => {
    if (history.length === 0) return [buildWelcomeMessage(role)];
    if (history.length === 1 && history[0].id === 'prero-welcome') {
      return [buildWelcomeMessage(role)];
    }
    return history;
  }, [history, role]);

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
    clearLegacyStorage();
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
