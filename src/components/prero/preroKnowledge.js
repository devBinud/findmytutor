import { FREE_UNLOCKS, UNLOCK_PRICE } from '../../lib/db';
import { SUBJECT_CATEGORIES } from '../../lib/subjects';
import { POPULAR_CITIES, getSupportWhatsAppUrl } from './preroConfig';

// Aliases used to extract subjects from natural user messages.
export const SUBJECT_ALIASES = [
  { keyword: 'Math', label: 'Mathematics', terms: ['math', 'maths', 'mathematics', 'algebra', 'geometry', 'calculus', 'trigonometry', 'vedic'] },
  { keyword: 'Physics', label: 'Physics', terms: ['physics', 'mechanics', 'optics', 'electrostatics'] },
  { keyword: 'Chemistry', label: 'Chemistry', terms: ['chemistry', 'chem', 'organic', 'inorganic'] },
  { keyword: 'Biology', label: 'Biology & NEET', terms: ['biology', 'bio', 'botany', 'zoology', 'neet', 'medical'] },
  { keyword: 'Board', label: 'Board Exam Prep', terms: ['board', 'boards', 'seba', 'ahsec', 'cbse', 'icse', 'hslc', 'hs', 'matric'] },
  { keyword: 'Primary', label: 'Primary Classes (1-5)', terms: ['primary', 'kids', 'class 1', 'class 2', 'class 3', 'class 4', 'class 5', 'homework'] },
  { keyword: 'English', label: 'English & Spoken English', terms: ['english', 'spoken english', 'grammar', 'ielts', 'literature'] },
  { keyword: 'Assamese', label: 'Assamese & Hindi', terms: ['assamese', 'axomiya', 'hindi', 'language', 'sanskrit'] },
  { keyword: 'Coding', label: 'Coding & Computer Science', terms: ['coding', 'programming', 'computer', 'cs', 'python', 'java', 'web', 'javascript', 'html', 'c++'] },
  { keyword: 'Commerce', label: 'Commerce & Accounts', terms: ['commerce', 'accountancy', 'accounts', 'accounting', 'economics', 'business studies'] },
  { keyword: 'Competitive', label: 'Competitive Exams', terms: ['competitive', 'apsc', 'adre', 'upsc', 'ssc', 'banking', 'jee', 'entrance', 'exam prep'] },
  { keyword: 'Music', label: 'Music, Art & Dance', terms: ['music', 'guitar', 'keyboard', 'piano', 'vocal', 'singing', 'art', 'drawing', 'dance'] },
];

export const GRADE_PATTERNS = [
  { label: 'Class 1-5', regex: /\b(?:class|std|grade)\s*[1-5]\b/i },
  { label: 'Class 6-8', regex: /\b(?:class|std|grade)\s*[6-8]\b/i },
  { label: 'Class 9', regex: /\b(?:class|std|grade)\s*9\b/i },
  { label: 'Class 10', regex: /\b(?:class|std|grade)\s*10\b|\bhslc\b|\bmatric\b/i },
  { label: 'Class 11', regex: /\b(?:class|std|grade)\s*11\b/i },
  { label: 'Class 12', regex: /\b(?:class|std|grade)\s*12\b|\bhs\b/i },
  { label: 'JEE', regex: /\bjee\b/i },
  { label: 'NEET', regex: /\bneet\b/i },
  { label: 'APSC/ADRE', regex: /\b(?:apsc|adre|upsc|ssc|banking)\b/i },
];

export const KNOWLEDGE_INTENTS = [
  {
    id: 'free_demo',
    weight: 3,
    keywords: ['demo', 'free demo', 'trial', 'trial class', 'free class', 'first class', '45 min', '45-min', 'book demo', 'book a demo', 'how demo works'],
    reply: () => ({
      text: [
        'Here is how the **Free Demo Class** works on FindMyTutor:',
        '• Pick any verified tutor and tap **Book Free Demo** on their profile.',
        '• Choose a convenient date and time slot (or suggest your own time).',
        '• The tutor confirms and conducts a **45-minute free trial session**.',
        '• Evaluate their teaching style before deciding to enroll — zero obligation!',
      ].join('\n'),
      actions: [
        { label: 'Browse Verified Tutors', to: '/tutors' },
        { label: 'My Bookings', to: '/my-bookings' },
      ],
      chips: ['Find a tutor', 'Is it free for parents?', 'Online or home tuition?'],
    }),
  },
  {
    id: 'pricing',
    weight: 3,
    keywords: ['price', 'pricing', 'cost', 'fee', 'fees', 'charge', 'charges', 'commission', 'credit', 'credits', 'unlock', 'unlocks', 'pay', 'payment', 'money', 'free for parents', 'free for students', '₹29', '29'],
    reply: ({ role }) => ({
      text: [
        '**Simple & transparent pricing — zero monthly commission:**',
        '• **Parents & Students:** 100% free to search, chat, post requirements, and book demo classes.',
        `• **Tutors:** Joining is free and you keep 100% of your tuition fees.`,
        `• Tutors only pay when accepting a demo request to view parent contact details — the first **${FREE_UNLOCKS} accepted requests are free**, then **₹${UNLOCK_PRICE} per credit** (1 unlock = 1 credit).`,
        '• Declining a request is always free.',
      ].join('\n'),
      actions: role === 'tutor'
        ? [{ label: 'Open Tutor Dashboard', to: '/tutor/dashboard' }]
        : [
            { label: 'Find a Tutor (Free)', to: '/tutors' },
            { label: 'Read Full FAQs', to: '/faqs' },
          ],
      chips: role === 'tutor'
        ? ['How to buy credits?', 'What about fake requests?', 'How to get verified?']
        : ['How to buy credits?', 'How does free demo work?', 'Become a tutor'],
    }),
  },
  {
    id: 'buy_credits',
    weight: 4,
    keywords: ['buy credit', 'buy credits', 'top up', 'topup', 'recharge', 'add credit', 'add credits', 'upi', 'fake request', 'refund credit'],
    reply: () => ({
      text: [
        'To **buy tutor credits** on FindMyTutor:',
        '• Open your **Tutor Dashboard** and tap **Buy credits**.',
        '• Complete the payment via UPI / WhatsApp support — credits are added by our team as soon as payment arrives.',
        `• Each credit unlocks 1 parent contact (**₹${UNLOCK_PRICE}/credit** after your first **${FREE_UNLOCKS}** free unlocks).`,
        '• If an accepted request turns out to be fake, contact us and we will return your credit.',
      ].join('\n'),
      actions: [
        { label: 'Go to Tutor Dashboard', to: '/tutor/dashboard' },
        {
          label: 'Message Support on WhatsApp',
          href: getSupportWhatsAppUrl('Hello FindMyTutor team, I would like to buy tutor credits.'),
          external: true,
        },
      ],
      chips: ['How do credits work?', 'How to get verified?'],
    }),
  },
  {
    id: 'verification',
    weight: 3,
    keywords: ['verify', 'verified', 'verification', 'badge', 'safe', 'safeguard', 'trust', 'fake', 'authentic', 'document', 'documents', 'certificate'],
    reply: () => ({
      text: [
        'Every tutor on FindMyTutor goes through **manual admin verification** before appearing publicly:',
        '• Tutors submit identity proof, degree certificates, teaching experience proof, and achievements.',
        '• Our team reviews and approves genuine profiles.',
        '• Once approved, the profile receives the green **Verified Tutor** badge.',
        '• Phone numbers and emails stay hidden in chat/requests until a tutor accepts the demo.',
      ].join('\n'),
      actions: [
        { label: 'Browse Verified Tutors', to: '/tutors' },
        { label: 'Safeguarding & FAQs', to: '/faqs' },
      ],
      chips: ['Become a tutor', 'Find a tutor', 'Privacy & safety'],
    }),
  },
  {
    id: 'become_tutor',
    weight: 3,
    keywords: ['become a tutor', 'join as tutor', 'teach', 'register as tutor', 'apply as tutor', 'tutoring job', 'tutoring jobs', 'sign up as tutor', 'i am a teacher', 'want to teach'],
    reply: () => ({
      text: [
        'We would love to have you teach on FindMyTutor! Here is how to get started:',
        '• Sign in and choose **Tutor** during onboarding.',
        '• Add your subjects, classes, city/mode, hourly & monthly rates, and weekly demo hours.',
        '• Wait for admin verification to earn your green **Verified Tutor** badge.',
        `• Accept student demo requests (**${FREE_UNLOCKS} free unlocks** to start, zero commission on tuition!).`,
      ].join('\n'),
      actions: [
        { label: 'Get Started as a Tutor', to: '/get-started' },
        { label: 'Tutor Dashboard', to: '/tutor/dashboard' },
      ],
      chips: ['How do credits work?', 'How to get verified?', 'How to buy credits?'],
    }),
  },
  {
    id: 'mode',
    weight: 2,
    keywords: ['online', 'offline', 'home tuition', 'in-person', 'in person', 'at home', 'mode', 'zoom', 'remote'],
    reply: ({ entities }) => {
      const wantsOnline = entities.mode === 'Online';
      const url = wantsOnline ? '/tutors?location=Online' : '/tutors';
      return {
        text: [
          'FindMyTutor supports **Online**, **Offline (In-Person / Home)**, and **Both** teaching modes:',
          '• Filter by teaching mode directly on the tutor search page.',
          '• Online tutors teach students across Assam and beyond.',
          '• Offline tutors conduct home tuition or sessions at their location.',
        ].join('\n'),
        actions: [{ label: wantsOnline ? 'View Online Tutors' : 'Filter Tutors by Mode', to: url }],
        chips: ['Physics tutor in Guwahati', 'Online Maths tutor', 'Post a requirement'],
      };
    },
  },
  {
    id: 'post_requirement',
    weight: 3,
    keywords: ['post requirement', 'post a requirement', 'requirement', 'need tutor urgently', 'custom request', 'cant find', "can't find", 'no tutor', 'request a tutor'],
    reply: () => ({
      text: [
        'Not sure which tutor to pick? **Post a Tuition Requirement** for free!',
        '• Share the student’s class, subject, preferred city/mode, and budget.',
        '• Our team and matching tutors can review your requirement and help connect you with the right fit.',
      ].join('\n'),
      actions: [{ label: 'Post a Requirement', to: '/post-requirement' }],
      chips: ['Find a tutor', 'How does free demo work?', 'List all subjects'],
    }),
  },
  {
    id: 'subjects',
    weight: 2,
    keywords: ['subject', 'subjects', 'courses', 'what do you teach', 'categories', 'all subjects', 'topics'],
    reply: () => ({
      text: [
        'We have tutors across **12 core specializations**:',
        ...SUBJECT_CATEGORIES.map((s) => `• **${s.title}** — ${s.desc}`),
      ].join('\n'),
      actions: [{ label: 'Browse All Subjects', to: '/tutors' }],
      chips: ['Maths tutor in Guwahati', 'Physics tutor', 'Coding tutor online'],
    }),
  },
  {
    id: 'cities',
    weight: 2,
    keywords: ['city', 'cities', 'location', 'locations', 'area', 'assam', 'where', 'available in', 'places'],
    reply: () => ({
      text: [
        'FindMyTutor is actively serving students across Assam and online:',
        `• ${POPULAR_CITIES.map((c) => `**${c}**`).join(', ')}`,
        'You can also pick **Online** tutoring from anywhere!',
      ].join('\n'),
      actions: [
        { label: 'Guwahati Tutors', to: '/tutors?location=Guwahati' },
        { label: 'Online Tutors', to: '/tutors?location=Online' },
      ],
      chips: ['Physics tutor in Guwahati', 'Dibrugarh tutors', 'Jorhat tutors'],
    }),
  },
  {
    id: 'bookings_messages',
    weight: 3,
    keywords: ['my booking', 'my bookings', 'booking status', 'messages', 'inbox', 'chat with tutor', 'cancel booking', 'cancel demo', 'review', 'rating', 'leave a review'],
    reply: () => ({
      text: [
        'You can manage your demos and chats right inside your account:',
        '• **My Bookings:** Track demo requests, confirmed slots, or cancel a booking to free the slot.',
        '• **Messages:** Chat with tutors before and after a demo (contact info stays masked until unlocked).',
        '• **Reviews:** Once a demo is completed, you can leave a verified rating and review.',
      ].join('\n'),
      actions: [
        { label: 'Go to My Bookings', to: '/my-bookings' },
        { label: 'Open Messages', to: '/chat' },
      ],
      chips: ['How does free demo work?', 'Privacy & safety'],
    }),
  },
  {
    id: 'privacy_safety',
    weight: 3,
    keywords: ['privacy', 'terms', 'cookie', 'policy', 'hidden', 'number hidden', 'masked', 'email hidden', 'why hidden', 'data'],
    reply: () => ({
      text: [
        'Your privacy and safety come first on FindMyTutor:',
        '• Phone numbers, emails, and WhatsApp links are automatically **hidden in free-text chat** and booking notes.',
        '• Parent contact details are only revealed once a tutor officially accepts the demo request.',
        '• You can read our full policies anytime below.',
      ].join('\n'),
      actions: [
        { label: 'Privacy Policy', to: '/privacy-policy' },
        { label: 'Terms & Conditions', to: '/terms' },
      ],
      chips: ['How does verification work?', 'Talk to human support'],
    }),
  },
  {
    id: 'human_support',
    weight: 4,
    keywords: ['human', 'agent', 'support', 'whatsapp', 'contact', 'call', 'phone', 'real person', 'team', 'help desk', 'complaint', 'issue', 'problem', 'bug'],
    reply: () => ({
      text: [
        'Of course! If you need direct help from our human team (account issues, credit top-ups, fake requests, or anything urgent), you can reach FindMyTutor support on WhatsApp below.',
        'Or tell me your question right here and I’ll do my best to solve it instantly!',
      ].join('\n'),
      actions: [
        {
          label: 'Chat with Human Support (WhatsApp)',
          href: getSupportWhatsAppUrl('Hello FindMyTutor team, I chatted with Prero AI and would like human support.'),
          external: true,
        },
        { label: 'View FAQs', to: '/faqs' },
      ],
      chips: ['Find a tutor', 'How does free demo work?', 'Pricing & credits'],
    }),
  },
];
