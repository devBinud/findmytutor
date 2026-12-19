import { tutorRating } from '../../lib/db';
import { POPULAR_CITIES, PRERO_CONFIG, getSupportWhatsAppUrl, getWelcomeChips } from './preroConfig';
import { GRADE_PATTERNS, KNOWLEDGE_INTENTS, SUBJECT_ALIASES } from './preroKnowledge';

let counter = 0;
export function makeMessageId(prefix = 'msg') {
  counter += 1;
  return `${prefix}-${Date.now()}-${counter}`;
}

export function createUserMessage(text) {
  return {
    id: makeMessageId('user'),
    role: 'user',
    text: text.trim(),
    timestamp: new Date().toISOString(),
  };
}

function normalize(text = '') {
  return text.toLowerCase().replace(/[^\p{L}\p{N}\s+₹-]/gu, ' ').replace(/\s+/g, ' ').trim();
}

function containsPhrase(haystack, phrase) {
  const clean = normalize(phrase);
  if (!clean) return false;
  if (clean.includes(' ')) return haystack.includes(clean);
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`).test(haystack);
}

// Extract subject, city/location, teaching mode, and class/grade from a user message.
export function extractEntities(rawText) {
  const text = normalize(rawText);
  const entities = { subject: null, subjectLabel: null, location: null, mode: null, grade: null };

  // Subject
  for (const entry of SUBJECT_ALIASES) {
    if (entry.terms.some((term) => containsPhrase(text, term))) {
      entities.subject = entry.keyword;
      entities.subjectLabel = entry.label;
      break;
    }
  }

  // City / Location
  for (const city of POPULAR_CITIES) {
    if (city === 'Online') continue;
    if (containsPhrase(text, city)) {
      entities.location = city;
      break;
    }
  }

  // Teaching Mode
  if (containsPhrase(text, 'online') || containsPhrase(text, 'remote') || containsPhrase(text, 'zoom')) {
    entities.mode = 'Online';
    if (!entities.location) entities.location = 'Online';
  } else if (
    containsPhrase(text, 'offline') ||
    containsPhrase(text, 'in-person') ||
    containsPhrase(text, 'in person') ||
    containsPhrase(text, 'home tuition') ||
    containsPhrase(text, 'at home') ||
    containsPhrase(text, 'home tutor')
  ) {
    entities.mode = 'Offline';
  }

  // Grade / Exam
  for (const g of GRADE_PATTERNS) {
    if (g.regex.test(rawText)) {
      entities.grade = g.label;
      break;
    }
  }

  return entities;
}

function isTutorSearchQuery(text, entities) {
  const searchVerbs = [
    'find', 'search', 'looking for', 'need a', 'need tutor', 'want a', 'want tutor',
    'show me', 'show tutor', 'recommend', 'suggest', 'best tutor', 'good tutor',
    'tutors in', 'tutor in', 'tutor for', 'tutors for', 'available', 'teacher for',
  ];
  const hasSearchVerb = searchVerbs.some((v) => containsPhrase(text, v));
  const hasEntity = Boolean(entities.subject || (entities.location && entities.location !== 'Online') || entities.grade);
  return hasSearchVerb || (hasEntity && !containsPhrase(text, 'become') && !containsPhrase(text, 'register'));
}

function buildSearchUrl({ subject, location }) {
  const params = new URLSearchParams();
  if (subject) params.set('subject', subject);
  if (location) params.set('location', location);
  const qs = params.toString();
  return qs ? `/tutors?${qs}` : '/tutors';
}

function matchTutors(tutors = [], { subject, location, mode }) {
  if (!Array.isArray(tutors) || tutors.length === 0) return [];

  const filtered = tutors.filter((tutor) => {
    if (subject) {
      const hay = [...(tutor.subjects || []), tutor.title || ''].join(' ').toLowerCase();
      if (!hay.includes(subject.toLowerCase())) return false;
    }
    if (location && location !== 'Online') {
      if (!(tutor.location || '').toLowerCase().includes(location.toLowerCase())) return false;
    }
    if (mode) {
      if (tutor.teachingMode && tutor.teachingMode !== 'Both' && tutor.teachingMode !== mode) return false;
    } else if (location === 'Online') {
      const inLoc = (tutor.location || '').toLowerCase().includes('online');
      const isOnlineMode = tutor.teachingMode === 'Online' || tutor.teachingMode === 'Both';
      if (!inLoc && !isOnlineMode) return false;
    }
    return true;
  });

  return filtered
    .map((tutor) => {
      const rating = tutorRating(tutor);
      return {
        id: tutor.id,
        name: tutor.name || 'Verified Tutor',
        title: tutor.title || '',
        photo: tutor.photo || '',
        location: tutor.location || 'Online',
        teachingMode: tutor.teachingMode || 'Both',
        hourlyPrice: tutor.hourlyPrice || null,
        freeDemo: Boolean(tutor.freeDemo),
        ratingLabel: rating.label,
        reviewCount: rating.count,
        ratingScore: rating.value || 0,
      };
    })
    .sort((a, b) => b.ratingScore - a.ratingScore || b.reviewCount - a.reviewCount)
    .slice(0, 3);
}

function createBotReply({ text, tutors = [], actions = [], chips = [], contextUpdate = null }) {
  return {
    id: makeMessageId('bot'),
    role: 'bot',
    text,
    tutors,
    actions,
    chips,
    contextUpdate,
    timestamp: new Date().toISOString(),
  };
}

function scoreIntent(normalizedText, intent) {
  let score = 0;
  for (const kw of intent.keywords) {
    if (containsPhrase(normalizedText, kw)) {
      // Longer phrases are more specific and score higher
      score += intent.weight + (kw.includes(' ') ? 2 : 0);
    }
  }
  return score;
}

export function generatePreroReply(rawInput, { tutors = [], context = {}, role = null } = {}) {
  const text = normalize(rawInput);
  if (!text) {
    return createBotReply({
      text: 'Type a question or pick a quick topic below and I’ll help you right away!',
      chips: getWelcomeChips(role),
    });
  }

  // 1. Direct dashboard / shortcut phrasing
  if (containsPhrase(text, 'go to tutor dashboard') || containsPhrase(text, 'open tutor dashboard')) {
    return createBotReply({
      text: 'Here is a direct link to your **Tutor Dashboard**, where you can manage demo requests, slots, profile details, and credits.',
      actions: [{ label: 'Open Tutor Dashboard', to: '/tutor/dashboard' }],
      chips: ['How do credits work?', 'How to buy credits?'],
    });
  }

  // 2. Greeting
  const greetingWords = ['hi', 'hello', 'hey', 'hii', 'hiii', 'hola', 'namaste', 'nomoskar', 'good morning', 'good afternoon', 'good evening'];
  const isPureGreeting = greetingWords.some((g) => text === g || text === `${g} prero` || text === `${g} prero ai`);
  if (isPureGreeting) {
    return createBotReply({
      text: `Hello! 👋 I'm **${PRERO_CONFIG.name}**. Ask me to find a tutor (like *"Maths tutor in Guwahati"*), or ask about free demos, credits, or becoming a tutor.`,
      chips: getWelcomeChips(role),
    });
  }

  // 3. Identity ("who are you", "what is prero")
  if (
    containsPhrase(text, 'who are you') ||
    containsPhrase(text, 'what are you') ||
    containsPhrase(text, 'your name') ||
    containsPhrase(text, 'what is prero') ||
    containsPhrase(text, 'about prero')
  ) {
    return createBotReply({
      text: [
        `I'm **${PRERO_CONFIG.name}**, FindMyTutor's built-in smart assistant!`,
        'I can help you:',
        '• Search **verified tutors** by subject, city, or online mode',
        '• Explain **free 45-minute demo classes** and pricing',
        '• Guide tutors on **verification, unlocks, and credits**',
        '• Point you to **human WhatsApp support** whenever needed',
      ].join('\n'),
      chips: getWelcomeChips(role),
    });
  }

  // 4. Thanks / Bye
  if (
    containsPhrase(text, 'thank') ||
    containsPhrase(text, 'thanks') ||
    containsPhrase(text, 'thank you') ||
    containsPhrase(text, 'bye') ||
    containsPhrase(text, 'goodbye') ||
    containsPhrase(text, 'dhonyobad')
  ) {
    return createBotReply({
      text: 'You’re very welcome! Wishing you great learning ahead with FindMyTutor. Come back anytime you need help! 😊',
      chips: ['Find a tutor', 'How does free demo work?'],
    });
  }

  // 5. Entity extraction + multi-turn context check
  const extracted = extractEntities(rawInput);
  const isBareFindRequest =
    text === 'find a tutor' ||
    text === 'find tutor' ||
    text === 'search tutor' ||
    text === 'browse tutors' ||
    text === 'tutors';

  if (isBareFindRequest) {
    return createBotReply({
      text: 'Sure! Tell me the **subject** and **city** (or **Online**) you’re looking for — for example:\n• *"Physics tutor in Guwahati"*\n• *"Online Maths tutor"*\n• *"English tutor in Dibrugarh"*',
      actions: [{ label: 'Browse All Verified Tutors', to: '/tutors' }],
      chips: ['Physics tutor in Guwahati', 'Online Maths tutor', 'Post a requirement'],
      contextUpdate: {},
    });
  }

  // 6. Score knowledge intents
  let bestIntent = null;
  let bestScore = 0;
  for (const intent of KNOWLEDGE_INTENTS) {
    const score = scoreIntent(text, intent);
    if (score > bestScore) {
      bestScore = score;
      bestIntent = intent;
    }
  }

  // Decide whether tutor search takes priority over a generic intent (e.g., "mode" matching "online")
  const hasStrongSearchEntity = Boolean(extracted.subject || (extracted.location && extracted.location !== 'Online'));
  const tutorSearchIntent = isTutorSearchQuery(text, extracted);
  const mergedContext = {
    subject: extracted.subject || (hasStrongSearchEntity || extracted.mode || extracted.location ? context.subject : null),
    subjectLabel: extracted.subjectLabel || (hasStrongSearchEntity || extracted.mode || extracted.location ? context.subjectLabel : null),
    location: extracted.location || (extracted.subject ? context.location : null),
    mode: extracted.mode || (extracted.subject ? context.mode : null),
    grade: extracted.grade || (extracted.subject ? context.grade : null),
  };

  // Prioritize tutor search when user asks for a subject/city tutor OR has strong entities
  // and no higher-priority policy/support/demo intent matched.
  const isSpecificPolicyIntent =
    bestIntent &&
    !['mode', 'cities', 'subjects'].includes(bestIntent.id) &&
    bestScore >= 3;

  if (!isSpecificPolicyIntent && (tutorSearchIntent && (hasStrongSearchEntity || extracted.mode || extracted.grade || mergedContext.subject || mergedContext.location))) {
    const searchSubject = extracted.subject || (extracted.location || extracted.mode ? mergedContext.subject : null);
    const searchSubjectLabel = extracted.subjectLabel || (extracted.location || extracted.mode ? mergedContext.subjectLabel : searchSubject);
    const searchLocation = extracted.location || (extracted.subject ? mergedContext.location : null);
    const searchMode = extracted.mode || (extracted.subject ? mergedContext.mode : null);

    const effective = {
      subject: searchSubject,
      location: searchLocation,
      mode: searchMode,
    };
    const matches = matchTutors(tutors, effective);
    const searchUrl = buildSearchUrl(effective);

    const descParts = [];
    if (searchSubjectLabel) descParts.push(`**${searchSubjectLabel}**`);
    else descParts.push('verified');
    if (extracted.grade) descParts.push(`(${extracted.grade})`);
    const descriptor = descParts.join(' ');
    const placeText = searchLocation
      ? searchLocation === 'Online'
        ? '**Online**'
        : `in **${searchLocation}**`
      : 'on FindMyTutor';

    if (matches.length > 0) {
      return createBotReply({
        text: `I found **${matches.length} top ${descriptor} tutor${matches.length === 1 ? '' : 's'}** ${placeText}. Tap a profile to view details or book a free 45-minute demo:`,
        tutors: matches,
        actions: [{ label: 'See All Matching Tutors', to: searchUrl }],
        chips: searchLocation
          ? ['How does free demo work?', 'Post a requirement']
          : ['Guwahati', 'Dibrugarh', 'Online'],
        contextUpdate: {
          subject: searchSubject,
          subjectLabel: searchSubjectLabel,
          location: searchLocation,
          mode: searchMode,
          grade: extracted.grade || null,
        },
      });
    }

    return createBotReply({
      text: `I searched for ${descriptor} tutors ${placeText}. You can browse the filtered page directly, try **Online** mode, or post a free requirement so our team can help match you quickly!`,
      actions: [
        { label: 'Open Filtered Search', to: searchUrl },
        { label: 'Post a Requirement', to: '/post-requirement' },
      ],
      chips: searchLocation && searchLocation !== 'Online'
        ? ['Try Online tutors', 'Browse all subjects', 'Talk to human support']
        : ['Guwahati tutors', 'Dibrugarh tutors', 'Post a requirement'],
      contextUpdate: {
        subject: searchSubject,
        subjectLabel: searchSubjectLabel,
        location: searchLocation,
        mode: searchMode,
        grade: extracted.grade || null,
      },
    });
  }

  // 7. Return best matching knowledge intent
  if (bestIntent && bestScore > 0) {
    const result = bestIntent.reply({ entities: extracted, role, context });
    return createBotReply({
      ...result,
      contextUpdate: extracted.subject || extracted.location
        ? {
            subject: extracted.subject || context.subject || null,
            subjectLabel: extracted.subjectLabel || context.subjectLabel || null,
            location: extracted.location || context.location || null,
            mode: extracted.mode || context.mode || null,
          }
        : null,
    });
  }

  // 8. Graceful fallback
  return createBotReply({
    text: [
      `I’m still learning! I didn’t quite catch *"${rawInput.trim()}"*.`,
      'Try asking me about:',
      '• A subject & city (e.g., *"Maths tutor in Guwahati"*)',
      '• **Free demo classes** or **pricing & credits**',
      '• **Becoming a verified tutor** or **posting a requirement**',
    ].join('\n'),
    actions: [
      { label: 'Browse Tutors', to: '/tutors' },
      {
        label: 'Ask Human Support',
        href: getSupportWhatsAppUrl(`Hello FindMyTutor team, I asked Prero AI: "${rawInput.trim()}"`),
        external: true,
      },
    ],
    chips: getWelcomeChips(role),
  });
}
