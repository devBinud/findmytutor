import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FaChevronDown, FaChevronRight, FaCircleQuestion } from 'react-icons/fa6'
import { FadeUp, StaggerContainer, StaggerItem } from '../components/Animated'
import { useSeo } from '../lib/seo'

export default function PhilosophyPage() {
  const [openIndex, setOpenIndex] = useState(0);

  const toggleFaq = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const faqs = [
    {
      question: "How does the Free Demo Class work?",
      english: "Parents and students can request a 45-minute free demo class with any verified tutor. You select your preferred date and time slot. The tutor confirms the slot, conducts the trial session, and you can evaluate their teaching methodology before deciding whether to enroll."
    },
    {
      question: "How does FindMyTutor monetize? Is there a monthly commission?",
      english: "Parents and students use FindMyTutor for free. Tutors join free and pay nothing on their monthly earnings or tuition fees: no commission. A tutor pays only when they accept a demo request and see the parent's contact details. Every tutor's first 2 accepted requests are free; after that, each one uses 1 credit (₹29). Declining a request is always free."
    },
    {
      question: "How are tutors verified on the platform?",
      english: "Tutors submit identity documents, educational degree certificates, teaching experience proof, and achievements for admin verification. Once verified by our team, their profile receives the green Verified Tutor badge."
    },
    {
      question: "Can I choose between Online and Offline (In-Person) tuition?",
      english: "Yes! Tutors list their teaching mode preferences on their profile—Online, Offline (In-Person at tutor/student location), or Both. You can filter tutors by mode during search."
    },
    {
      question: "How do tutors accept requests and buy credits?",
      english: "New demo requests appear in the Tutor Dashboard with the student's class, subject and preferred time. The parent's phone number stays hidden until the tutor taps Accept, which uses one free request or one credit. To buy credits, tutors tap Buy credits and message us on WhatsApp; we add the credits as soon as the payment arrives. If an accepted request turns out to be fake, we return the credit."
    }
  ];

  useSeo({
    title: 'FAQs – Free Demo Classes, Tutor Verification & Fees',
    description: 'How FindMyTutor works: free demo classes, how tutors are verified, online vs home tuition, and our simple fee model with no commission on tuition.',
    path: '/faqs',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: f.english },
      })),
    },
  });

  return (
    <div className="fmt-section" style={{ marginTop: '2.5rem' }}>
      <div className="fmt-container-inner">
        <FadeUp className="section-header text-center">
          <h2 className="section-title">Everything You Need To Know About FindMyTutor</h2>
          <p className="section-desc">Clear answers on demo bookings, teacher verification, and our simple pricing: free for parents, and the first 2 requests free for tutors.</p>
        </FadeUp>

        <StaggerContainer className="faq-container">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <StaggerItem key={index} className={`faq-card ${isOpen ? 'open' : ''}`}>
                <button className="faq-header-button" onClick={() => toggleFaq(index)}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <FaCircleQuestion size={20} style={{ color: '#044E3B', flexShrink: 0 }} />
                    <span className="faq-question-title">{faq.question}</span>
                  </div>
                  <div className="faq-icon-arrow">
                    <FaChevronDown size={14} />
                  </div>
                </button>

                {isOpen && (
                  <div className="faq-body-content">
                    <p className="faq-text">{faq.english}</p>
                  </div>
                )}
              </StaggerItem>
            );
          })}
        </StaggerContainer>

        <FadeUp style={{ textAlign: 'center', marginTop: '3rem', marginBottom: '2rem' }}>
          <Link to="/tutors" className="btn-primary btn-lg">
            <span>Find Tutors & Book a Free Demo</span>
            <FaChevronRight size={16} />
          </Link>
        </FadeUp>
      </div>
    </div>
  )
}
