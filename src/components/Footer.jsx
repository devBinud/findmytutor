import { Link } from 'react-router-dom'
import { FaInstagram, FaFacebookF, FaWhatsapp } from 'react-icons/fa6'

export default function Footer() {
  return (
    <footer className="tutorful-footer">
      <div className="tutorful-footer-container">
        <div className="tutorful-footer-grid">
          {/* LEFT COLUMN: TAGLINE & SQUIRCLE SOCIAL BUTTONS */}
          <div className="tutorful-footer-brand">
            <p className="tutorful-tagline">
              Find a tutor who you really click with
            </p>

            <div className="squircle-social-row">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="squircle-social-btn"
                aria-label="Instagram"
              >
                <FaInstagram size={22} />
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                className="squircle-social-btn"
                aria-label="Facebook"
              >
                <FaFacebookF size={20} />
              </a>
              <a
                href="https://wa.me/917002974378"
                target="_blank"
                rel="noopener noreferrer"
                className="squircle-social-btn"
                aria-label="WhatsApp"
              >
                <FaWhatsapp size={22} />
              </a>
            </div>
          </div>

          {/* COLUMN 1: FINDMYTUTOR */}
          <div className="tutorful-footer-col">
            <h4 className="footer-col-title">FindMyTutor</h4>
            <ul className="footer-col-links">
              <li><Link to="/tutors">Our tutors</Link></li>
              <li><Link to="/faqs">How it works</Link></li>
              <li><Link to="/tutor/dashboard">Tutor portal</Link></li>
              <li><Link to="/tutors?grade=Class+10">Class 10 & 12</Link></li>
              <li><Link to="/tutors">Browse subjects</Link></li>
              <li><Link to="/tutors">Browse locations</Link></li>
            </ul>
          </div>

          {/* COLUMN 2: STUDENTS & TUTORS */}
          <div className="tutorful-footer-col">
            <h4 className="footer-col-title">Students</h4>
            <ul className="footer-col-links">
              <li><Link to="/faqs">Student FAQs</Link></li>
              <li><Link to="/faqs">Online tutoring FAQs</Link></li>
            </ul>

            <h4 className="footer-col-title sub-title">Tutors</h4>
            <ul className="footer-col-links">
              <li><Link to="/tutor/dashboard">Become a tutor</Link></li>
              <li><Link to="/tutor/dashboard">Tutoring jobs</Link></li>
              <li><Link to="/faqs">Tutor FAQs</Link></li>
              <li><Link to="/faqs">Online tutoring FAQs</Link></li>
            </ul>
          </div>

          {/* COLUMN 3: RESOURCES */}
          <div className="tutorful-footer-col">
            <h4 className="footer-col-title">Resources</h4>
            <ul className="footer-col-links">
              <li><Link to="/faqs">Help centre</Link></li>
              <li><Link to="/faqs">Tutor community</Link></li>
              <li><Link to="/faqs">Blog</Link></li>
              <li><Link to="/faqs">Guides</Link></li>
              <li><Link to="/faqs">Safeguarding & Verification</Link></li>
            </ul>
          </div>

          {/* COLUMN 4: POPULAR CITIES */}
          <div className="tutorful-footer-col">
            <h4 className="footer-col-title">Popular cities</h4>
            <ul className="footer-col-links">
              <li><Link to="/tutors?location=Guwahati">Guwahati tutors</Link></li>
              <li><Link to="/tutors?location=Dibrugarh">Dibrugarh tutors</Link></li>
              <li><Link to="/tutors?location=Jorhat">Jorhat tutors</Link></li>
              <li><Link to="/tutors?location=Tezpur">Tezpur tutors</Link></li>
              <li><Link to="/tutors?location=Silchar">Silchar tutors</Link></li>
              <li><Link to="/tutors?location=Nagaon">Nagaon tutors</Link></li>
              <li><Link to="/tutors?location=Tinsukia">Tinsukia tutors</Link></li>
              <li><Link to="/tutors?location=Online">Online tutors</Link></li>
            </ul>
          </div>
        </div>

        {/* BOTTOM LEGAL & COPYRIGHT BAR */}
        <div className="tutorful-footer-bottom">
          <div className="bottom-left-copyright">
            © {new Date().getFullYear()} FindMyTutor • All rights reserved
          </div>
          <div className="bottom-right-links">
            <Link to="/privacy-policy">Privacy Policy</Link>
            <Link to="/cookie-policy">Cookie Policy</Link>
            <Link to="/terms">Terms & Conditions</Link>
          </div>
        </div>
      </div>

      {/* GIANT WORDMARK AT THE BOTTOM */}
      <div className="tutorful-footer-watermark" aria-hidden="true">
        findmytutor
      </div>
    </footer>
  )
}
