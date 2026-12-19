import { SUPPORT_WHATSAPP } from '../../lib/db';
import { SUBJECT_CATEGORIES } from '../../lib/subjects';

export const PRERO_CONFIG = {
  name: 'Prero AI',
  shortName: 'Prero',
  subtitle: 'FindMyTutor Assistant',
  storageKey: 'fmt_prero_chat_v1',
  maxMessages: 50,
  maxInputLength: 400,
  typingDelayMin: 380,
  typingDelayMax: 680,
  supportPhone: SUPPORT_WHATSAPP,
};

export const POPULAR_CITIES = [
  'Guwahati',
  'Dibrugarh',
  'Jorhat',
  'Tezpur',
  'Silchar',
  'Nagaon',
  'Tinsukia',
  'Online',
];

export const SUBJECT_LIST = SUBJECT_CATEGORIES.map((s) => ({
  id: s.id,
  title: s.title,
  keyword: s.keyword,
  desc: s.desc,
}));

export function getSupportWhatsAppUrl(
  message = 'Hello FindMyTutor team, I need help from human support.'
) {
  return `https://wa.me/${PRERO_CONFIG.supportPhone}?text=${encodeURIComponent(message)}`;
}

export function getWelcomeChips(role) {
  if (role === 'tutor') {
    return [
      'How do credits work?',
      'How to get verified?',
      'How to buy credits?',
      'Go to Tutor Dashboard',
    ];
  }
  return [
    'Find a tutor',
    'How does free demo work?',
    'Is it free for parents?',
    'Post a requirement',
  ];
}

export function buildWelcomeMessage(role) {
  const intro =
    role === 'tutor'
      ? `I'm **${PRERO_CONFIG.name}**, your FindMyTutor support assistant. I can help you with tutor verification, demo requests, credits, and your dashboard.`
      : `I'm **${PRERO_CONFIG.name}**, your FindMyTutor support assistant. Ask me anything about finding a tutor, free demos, pricing, or becoming a tutor.`;

  return {
    id: 'prero-welcome',
    role: 'bot',
    text: `Hi there! ${intro}`,
    chips: getWelcomeChips(role),
    timestamp: new Date().toISOString(),
  };
}
