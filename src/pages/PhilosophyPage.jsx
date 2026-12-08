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
      english: "No! FindMyTutor does NOT charge a percentage commission on tutors' monthly earnings or tuition fees. Every tutor gets their first 2 successful student connections completely FREE. After the 2 free connections, a flat Successful Connection Fee of ₹29 applies per deal."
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
      question: "How can tutors request payout or manage deals?",
      english: "Tutors manage incoming enquiries and mark deals as finalized directly from the Tutor Dashboard. The system automatically tracks free connection allowances (2 max free) and generates connection fee receipts when applicable."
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
          <p className="section-desc">Clear answers on demo bookings, teacher verification, and our transparent 2-free connection business model.</p>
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
