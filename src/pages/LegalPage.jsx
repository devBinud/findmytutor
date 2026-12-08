import { Link, NavLink, useLocation } from 'react-router-dom'
import { useSeo } from '../lib/seo'
import { FREE_CONNECTIONS, CONNECTION_FEE } from '../lib/db'

const LAST_UPDATED = '8 December 2026'
const WHATSAPP = '+91 70029 74378'
const WHATSAPP_LINK = 'https://wa.me/917002974378'

const Contact = () => (
  <>WhatsApp <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer">{WHATSAPP}</a> or use the Message Support button on any page.</>
)

const DOCS = {
  '/privacy-policy': {
    title: 'Privacy Policy',
    seoDescription: 'How FindMyTutor collects, uses, shares and protects your personal data, and the rights you have under India\'s Digital Personal Data Protection Act, 2023.',
    intro: 'This policy explains what personal data FindMyTutor collects when you use our website, why we collect it, who can see it and how you can control it. We follow the Digital Personal Data Protection Act, 2023 and other applicable Indian law.',
    sections: [
      {
        heading: 'Who we are',
        body: [
          'FindMyTutor is an online platform that helps parents and students in Assam and across India find verified home and online tutors and book a free demo class. In this policy, "we", "us" and "our" mean FindMyTutor, and "you" means anyone who uses the website.',
        ],
      },
      {
        heading: 'Information we collect',
        list: [
          ['Account details', 'your name, email address, phone number, account type (parent, student, tutor or organisation), how you signed in (Google or email), and when you joined and last logged in. If you sign in with Google, we also receive your Google profile name and photo.'],
          ['Tutor profiles', 'photo, professional title, subjects, classes, qualifications, experience, city or area, fees, teaching mode, available time slots, a short bio, and any details you share with us for verification.'],
          ['Demo bookings and requirements', 'the student\'s name and class, subject, preferred date and time, phone number, area, budget and any notes you add.'],
          ['Messages', 'chats between parents or students and tutors on the platform.'],
          ['Reviews', 'your rating and comment about a tutor after a demo class.'],
          ['Usage information', 'pages visited, device and browser type, approximate location (city level) and similar technical data, collected through Google Analytics. See our Cookie Policy for details.'],
        ],
      },
      {
        heading: 'How we use your information',
        list: [
          'To create and run your account and keep you signed in.',
          'To show tutor profiles and help you find and contact the right tutor.',
          'To send demo booking requests and requirements to the right tutors and let you track their status.',
          'To verify tutors before their profiles are shown to parents.',
          'To track successful connections and the tutor connection fee.',
          'To answer support questions and keep the platform safe, including preventing fake profiles, fraud and misuse.',
          'To understand how the website is used so we can improve it.',
        ],
        after: 'We do not sell your personal data, and we do not use it for third-party advertising.',
      },
      {
        heading: 'Who can see your information',
        list: [
          ['Public', 'verified tutor profiles (except the tutor\'s phone number and email) and reviews. Reviews show only the reviewer\'s first name and last initial.'],
          ['The tutor you book', 'when you request a demo or message a tutor, that tutor can see the details in your request, including your name and phone number, so they can contact you.'],
          ['Tutors\' contact details', 'a tutor\'s phone number and email are not shown to parents or the public. Parents and students reach tutors through demo bookings and in-app messages, and tutors choose what to share after that.'],
          ['FindMyTutor admins', 'our team can see account, booking and requirement records to verify tutors, help with support and keep the platform safe.'],
          ['Authorities', 'if the law requires it, or to protect the safety of our users.'],
        ],
      },
      {
        heading: 'Service providers',
        body: ['We use trusted providers to run the website. They process data only on our behalf:'],
        list: [
          ['Google Firebase', 'sign-in (Authentication) and our database (Cloud Firestore). Your data is stored on Google Cloud servers in Mumbai, India (asia-south1).'],
          ['Google Analytics', 'website usage statistics.'],
          ['Vercel', 'website hosting.'],
          ['Google Fonts', 'the fonts used on the website.'],
          ['WhatsApp (Meta)', 'only if you choose to message us or a tutor on WhatsApp.'],
        ],
      },
      {
        heading: 'How long we keep your data',
        body: [
          'We keep your account and related records for as long as your account is active. When you ask us to delete your account, we delete or anonymise your personal data within 30 days, except where we must keep some records longer to meet legal, tax or fraud-prevention obligations.',
        ],
      },
      {
        heading: 'Your rights',
        body: ['Under the Digital Personal Data Protection Act, 2023, you have the right to:'],
        list: [
          'access a summary of the personal data we hold about you and how we use it;',
          'correct or update inaccurate or incomplete data (most of it you can edit yourself in your profile or dashboard);',
          'have your data erased and your account deleted;',
          'withdraw your consent at any time (this may mean we can no longer provide the service to you);',
          'nominate another person to exercise these rights on your behalf if you die or become unable to; and',
          'raise a grievance with us, and if it is not resolved, with the Data Protection Board of India.',
        ],
        after: <>To use any of these rights, <Contact /> We reply within 7 days and resolve requests as quickly as we can, and always within 30 days.</>,
      },
      {
        heading: 'Children',
        body: [
          'If a learner is under 18, a parent or guardian must create the account or give consent before the learner uses FindMyTutor. We do not knowingly collect a child\'s data without that consent, and we do not track children for advertising. If you believe a child has given us data without consent, contact us and we will delete it.',
        ],
      },
      {
        heading: 'Security',
        body: [
          'Your data is sent over encrypted (HTTPS) connections and stored with Google Cloud. Database access rules make sure that people can only see the records they are allowed to see. No system is completely secure, so please keep your password private and tell us straight away if you notice anything suspicious.',
        ],
      },
      {
        heading: 'Changes to this policy',
        body: [
          'We may update this policy as the platform grows. We will change the "Last updated" date at the top, and for important changes we will also tell you on the website.',
        ],
      },
      {
        heading: 'Contact and grievances',
        body: [<>For any privacy question, request or complaint, <Contact /></>],
      },
    ],
  },

  '/cookie-policy': {
    title: 'Cookie Policy',
    seoDescription: 'Which cookies and browser storage FindMyTutor uses, why we use them, and how you can control them.',
    intro: 'This policy explains how FindMyTutor uses cookies and similar browser storage, and how you can control them.',
    sections: [
      {
        heading: 'What are cookies?',
        body: [
          'Cookies are small text files that a website saves in your browser. Websites also use similar storage built into the browser (such as IndexedDB). Both help a site remember you between pages and visits. In this policy, "cookies" covers both.',
        ],
      },
      {
        heading: 'Essential cookies',
        body: [
          'Firebase Authentication saves your sign-in session in your browser, so you stay logged in when you move between pages or come back later. Without it, you could not log in or book a demo. This storage is removed when you log out.',
        ],
      },
      {
        heading: 'Analytics cookies',
        body: [
          'We use Google Analytics (through Firebase) to understand how many people visit FindMyTutor, which pages they use and where the website can be improved. It sets cookies such as _ga and _ga_<ID>, which can last up to 2 years. The information is statistical, and we do not use it to identify you personally.',
        ],
      },
      {
        heading: 'Third-party services',
        list: [
          ['Google sign-in', 'if you continue with Google, Google may set its own cookies during sign-in, under Google\'s privacy policy.'],
          ['Google Fonts', 'our fonts load from Google\'s servers, which receive your IP address in order to deliver them.'],
          ['WhatsApp', 'if you click a WhatsApp link, you leave our website and WhatsApp\'s own policies apply.'],
        ],
      },
      {
        heading: 'No advertising cookies',
        body: ['We do not use advertising or cross-site tracking cookies, and we do not sell cookie data.'],
      },
      {
        heading: 'How to control cookies',
        body: [
          <>You can block or delete cookies in your browser settings. If you block essential storage, you will not be able to stay logged in. To stop Google Analytics on every website, you can install the <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer">Google Analytics opt-out browser add-on</a>.</>,
        ],
      },
      {
        heading: 'Questions',
        body: [<>For more about how we handle your data, read our <Link to="/privacy-policy">Privacy Policy</Link>, or <Contact /></>],
      },
    ],
  },

  '/terms': {
    title: 'Terms & Conditions',
    seoDescription: 'The terms for using FindMyTutor as a parent, student or tutor: free demo classes, tutor verification, connection fees, conduct and liability.',
    intro: 'These terms apply to everyone who uses FindMyTutor, whether you are a parent, a student, a tutor or an organisation. By creating an account or using the website, you agree to them.',
    sections: [
      {
        heading: 'What FindMyTutor is',
        body: [
          'FindMyTutor is an online marketplace that connects learners with independent tutors. We are not a coaching institute, and we do not employ tutors. Tutors decide how they teach and what they charge, and they are responsible for their own classes. We do not guarantee exam results or any particular learning outcome.',
        ],
      },
      {
        heading: 'Your account',
        list: [
          'Give accurate information and keep it up to date.',
          'Keep your login details private. You are responsible for activity on your account.',
          'Use one account per person or organisation.',
          'If a learner is under 18, a parent or guardian must create the account or give consent, and should supervise its use.',
        ],
      },
      {
        heading: 'For parents and students',
        list: [
          'Searching for tutors and requesting a demo class are free.',
          'Demo classes are free. Fees for regular classes are agreed directly between you and the tutor, and paid to the tutor.',
          'Only request demos you intend to attend, and cancel early if your plans change.',
          'Reviews must be honest and based on your own experience with the tutor.',
        ],
      },
      {
        heading: 'For tutors',
        list: [
          'Your profile must be truthful, including your qualifications, experience and fees. Your profile is shown to parents only after our team verifies it.',
          `Your first ${FREE_CONNECTIONS} successful connections are free. After that, a flat fee of ₹${CONNECTION_FEE} applies for each successful connection (when a demo turns into regular classes). We do not take any commission from your tuition fees.`,
          'Respond to demo requests promptly and update their status honestly in your dashboard.',
          'We will give notice on the website before we change the connection fee.',
        ],
      },
      {
        heading: 'Verification and safety',
        body: [
          'We review the information tutors share with us before approving their profiles. However, verification cannot fully guarantee a person\'s identity, background or conduct. Parents should make their own checks too. For home tuition, we recommend that a parent or guardian is present, at least for the first classes. Report any concern to us straight away.',
        ],
      },
      {
        heading: 'Acceptable use',
        body: ['You must not:'],
        list: [
          'create fake profiles or reviews, or pretend to be someone else;',
          'harass, threaten or discriminate against anyone, or behave inappropriately with a student;',
          'use other users\' contact details for spam, marketing or any purpose other than tutoring;',
          'post unlawful, offensive or misleading content; or',
          'try to break, overload or get unauthorised access to the website or its data.',
        ],
      },
      {
        heading: 'Reviews and content',
        body: [
          'You keep ownership of the content you post, such as profile text and reviews. You allow us to show it on FindMyTutor. We may remove content that breaks these terms or the law.',
        ],
      },
      {
        heading: 'Suspension and closing accounts',
        body: [
          'We may suspend or remove accounts or profiles that break these terms, put users at risk or give false information. You can stop using FindMyTutor and ask us to delete your account at any time.',
        ],
      },
      {
        heading: 'Limitation of liability',
        body: [
          'FindMyTutor is provided "as is". To the extent the law allows, we are not responsible for the quality of classes, for arrangements made directly between learners and tutors, or for any indirect loss. Nothing in these terms limits liability that cannot be limited under Indian law.',
        ],
      },
      {
        heading: 'Governing law',
        body: [
          'These terms are governed by the laws of India. Any dispute will be handled by the courts at Guwahati, Assam.',
        ],
      },
      {
        heading: 'Changes and contact',
        body: [
          <>We may update these terms and will change the "Last updated" date when we do. If you keep using FindMyTutor after a change, you accept the updated terms. For questions, <Contact /> See also our <Link to="/privacy-policy">Privacy Policy</Link> and <Link to="/cookie-policy">Cookie Policy</Link>.</>,
        ],
      },
    ],
  },
}

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export default function LegalPage() {
  const { pathname } = useLocation()
  const doc = DOCS[pathname] || DOCS['/privacy-policy']

  useSeo({ title: doc.title, description: doc.seoDescription, path: pathname })

  return (
    <div className="legal-page">
      <div className="search-header-bg">
        <div className="fmt-container-inner">
          <h1 className="page-title">{doc.title}</h1>
          <p className="page-subtitle">Last updated: {LAST_UPDATED}</p>
        </div>
      </div>

      <div className="fmt-container-inner legal-layout">
        <aside className="legal-aside">
          <nav className="legal-tabs" aria-label="Legal documents">
            {Object.entries(DOCS).map(([path, d]) => (
              <NavLink key={path} to={path} className={({ isActive }) => `legal-tab${isActive ? ' active' : ''}`}>
                {d.title}
              </NavLink>
            ))}
          </nav>
          <nav className="legal-toc" aria-label="On this page">
            <p className="legal-toc-title">On this page</p>
            {doc.sections.map((s) => (
              <a key={s.heading} href={`#${slugify(s.heading)}`}>{s.heading}</a>
            ))}
          </nav>
        </aside>

        <article className="legal-article">
          <p className="legal-intro">{doc.intro}</p>
          {doc.sections.map((s, i) => (
            <section key={s.heading} id={slugify(s.heading)} className="legal-section">
              <h2>{i + 1}. {s.heading}</h2>
              {(s.body || []).map((p, j) => <p key={j}>{p}</p>)}
              {s.list && (
                <ul>
                  {s.list.map((item, j) => (
                    <li key={j}>
                      {Array.isArray(item) ? <><strong>{item[0]}:</strong> {item[1]}</> : item}
                    </li>
                  ))}
                </ul>
              )}
              {s.after && <p>{s.after}</p>}
            </section>
          ))}
        </article>
      </div>
    </div>
  )
}
