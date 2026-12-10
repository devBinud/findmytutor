import { useState, useEffect } from 'react'
import { FaWhatsapp, FaGraduationCap, FaArrowUp } from 'react-icons/fa6'
import { Link } from 'react-router-dom'

export default function FloatingWidgets() {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        const currentProgress = (window.scrollY / totalHeight) * 100;
        const roundedProgress = Math.min(100, Math.max(0, Math.round(currentProgress)));
        setScrollProgress(roundedProgress);
        setShowScrollTop(window.scrollY > 150);
      }
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const whatsappUrl = `https://wa.me/919706393924?text=${encodeURIComponent("Hello FindMyTutor team, I need help finding a tutor or booking a demo class.")}`;

  return (
    <a 
      href={whatsappUrl} 
      target="_blank" 
      rel="noopener noreferrer" 
      className="tutorful-message-us-btn" 
      aria-label="Message Support"
    >
      <FaWhatsapp size={18} />
      <span>Message Support</span>
    </a>
  )
}
