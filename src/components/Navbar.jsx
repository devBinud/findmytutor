import { useState, useEffect, useRef } from 'react'
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom'
import { FaInstagram, FaFacebookF, FaYoutube, FaLinkedinIn, FaXmark, FaMagnifyingGlass, FaUser, FaArrowRightFromBracket, FaChevronDown, FaShieldHalved, FaChalkboardUser, FaCalendarCheck, FaCommentDots } from 'react-icons/fa6'
import { FiMenu } from 'react-icons/fi'
import { logoutUser } from '../firebase'
import { useAuth } from '../context/AuthContext'
import { toast } from 'sonner'
import logoImg from '../assets/logo.png'

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  // authLoading stays true until both the login and the profile are known, so the
  // header renders once with the right state instead of flickering through guesses.
  const { user: currentUser, profile, role, loading: authLoading } = useAuth();
  const isAdmin = role === 'admin';
  const isTutor = role === 'tutor';
  const dropdownRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setUserDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      // While the drawer pins the page, scrollY reads 0: keep the header as it was.
      if (document.body.classList.contains('drawer-open')) return;
      if (window.scrollY > 40) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Lock the page behind the open mobile menu. overflow:hidden alone is ignored by
  // iOS Safari, so pin the body at its current offset and restore it on close.
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const { body } = document;
    const scrollY = window.scrollY;
    const prev = body.getAttribute('style') || '';

    body.classList.add('drawer-open');
    Object.assign(body.style, {
      position: 'fixed',
      top: `-${scrollY}px`,
      left: '0',
      right: '0',
      width: '100%',
      overflow: 'hidden',
    });

    const openedOn = window.location.pathname;

    return () => {
      body.setAttribute('style', prev);
      // Closed by following a link: the new page starts at the top. Otherwise put the
      // page back where it was. Jump instantly, since html has scroll-behavior: smooth.
      const top = window.location.pathname === openedOn ? scrollY : 0;
      window.scrollTo({ top, behavior: 'instant' });
      body.classList.remove('drawer-open');
    };
  }, [mobileMenuOpen]);

  // Close mobile drawer whenever location/route changes
  useEffect(() => {
    setMobileMenuOpen(false);
    setUserDropdownOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    setUserDropdownOpen(false);
    setMobileMenuOpen(false);
    await logoutUser();
    toast.success('Signed out successfully', {
      description: 'You have been logged out of your account.'
    });
    navigate('/');
  };

  const fullName = profile?.name || currentUser?.displayName || currentUser?.email?.split('@')[0] || 'User';
  const firstName = fullName.trim().split(' ')[0] || 'User';
  const userEmail = currentUser?.email || '';
  const userPhoto = currentUser?.photoURL;
  const isLoggedIn = !!currentUser;
  // Account links depend on the role; a signed-in user without a profile still needs onboarding.
  const accountLinks = !profile
    ? [{ to: '/get-started', label: 'Finish Setup', icon: FaUser }]
    : isAdmin
      ? [{ to: '/admin', label: 'Admin Portal', icon: FaShieldHalved }]
      : isTutor
        ? [{ to: '/tutor/dashboard', label: 'Tutor Dashboard', icon: FaChalkboardUser }, { to: '/chat', label: 'Messages', icon: FaCommentDots }]
        : [{ to: '/my-bookings', label: 'My Bookings', icon: FaCalendarCheck }, { to: '/chat', label: 'Messages', icon: FaCommentDots }];

  return (
    <header className="fmt-header-wrapper">
      {/* Clean Top Bar */}
      <div className="top-bar-navy">
        <div className="top-bar-container">
          <div className="top-bar-left">
            <div className="topbar-marquee">
              <div className="topbar-marquee-track">
                <span className="topbar-tagline">
                  <strong>findmytutor</strong> - Discover top local & online verified tutors for free demo classes
                </span>
                {/* Duplicate copy makes the mobile marquee loop seamlessly */}
                <span className="topbar-tagline topbar-marquee-dup" aria-hidden="true">
                  <strong>findmytutor</strong> - Discover top local & online verified tutors for free demo classes
                </span>
              </div>
            </div>
          </div>

          <div className="top-bar-right">
            <div className="topbar-social-links">
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="topbar-social-icon" aria-label="Instagram" title="Instagram">
                <FaInstagram size={14} />
              </a>
              <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="topbar-social-icon" aria-label="Facebook" title="Facebook">
                <FaFacebookF size={13} />
              </a>
              <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" className="topbar-social-icon" aria-label="YouTube" title="YouTube">
                <FaYoutube size={14} />
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="topbar-social-icon" aria-label="LinkedIn" title="LinkedIn">
                <FaLinkedinIn size={13} />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <nav className={`fmt-navbar ${scrolled ? 'navbar-scrolled' : ''}`}>
        <div className="header-content">
          <Link to="/" className="brand-wrapper">
            <img src={logoImg} alt="FindMyTutor" className="brand-logo" />
          </Link>

          {/* Desktop Nav Links */}
          <ul className="nav-links desktop-nav">
            <li>
              <NavLink to="/" className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")} end>
                Home
              </NavLink>
            </li>
            <li>
              <NavLink to="/tutors" className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
                Our tutors
              </NavLink>
            </li>
            <li>
              <NavLink to="/learn-english" className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
                Learn English
              </NavLink>
            </li>
            <li>
              <NavLink to="/faqs" className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
                How it works
              </NavLink>
            </li>
            <li>
              <NavLink to="/tutors?category=Extracurricular" className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
                Extra curricular class
              </NavLink>
            </li>
          </ul>

          <div className="header-action desktop-action">
            {authLoading ? (
              <div className="nav-auth-skeleton" aria-hidden="true">
                <span className="nav-auth-skeleton-avatar" />
                <span className="nav-auth-skeleton-text" />
              </div>
            ) : isLoggedIn ? (
              <div className="user-profile-menu-container" ref={dropdownRef}>
                <button
                  type="button"
                  className="user-profile-pill-btn"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  aria-expanded={userDropdownOpen}
                >
                  {userPhoto ? (
                    <img src={userPhoto} alt={firstName} className="user-nav-avatar-img" />
                  ) : (
                    <div className="user-nav-avatar-fallback">
                      {firstName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="user-nav-name">{firstName}</span>
                  <FaChevronDown size={11} className={`user-nav-chevron ${userDropdownOpen ? 'open' : ''}`} />
                </button>

                {/* Dropdown Menu */}
                {userDropdownOpen && (
                  <div className="user-profile-dropdown">
                    <div className="user-dropdown-header">
                      <p className="user-dropdown-name">{fullName}</p>
                      {userEmail && <p className="user-dropdown-email">{userEmail}</p>}
                    </div>

                    <div className="user-dropdown-links">
                      {accountLinks.map(({ to, label, icon: Icon }) => (
                        <Link key={to} to={to} className={`user-dropdown-item ${to === '/admin' ? 'admin-item' : ''}`} onClick={() => setUserDropdownOpen(false)}>
                          <Icon size={14} /> {label}
                        </Link>
                      ))}
                    </div>

                    <div className="user-dropdown-footer">
                      <button type="button" className="user-dropdown-logout-btn" onClick={handleLogout}>
                        <FaArrowRightFromBracket size={14} /> Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="btn-login-transparent">
                Login
              </Link>
            )}

            <Link to="/tutors" className="btn-find-tutor-pill">
              <FaMagnifyingGlass className="btn-find-tutor-icon" />
              <span>Find a tutor</span>
            </Link>
          </div>

          {/* Mobile Hamburger Button */}
          <button
            className="mobile-hamburger-btn"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
          >
            <FiMenu size={24} />
          </button>
        </div>
      </nav>

      {/* Backdrop overlay */}
      <div
        className={`drawer-backdrop ${mobileMenuOpen ? 'active' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      />

      {/* Mobile Drawer */}
      <aside className={`mobile-right-drawer ${mobileMenuOpen ? 'active' : ''}`}>
        <div className="drawer-header">
          <div className="drawer-brand">
            <img src={logoImg} alt="FindMyTutor" className="drawer-logo" />
          </div>
          <button
            className="drawer-close-btn"
            onClick={() => setMobileMenuOpen(false)}
          >
            <FaXmark size={22} />
          </button>
        </div>

        {/* Mobile Logged-in User Card */}
        {!authLoading && isLoggedIn && (
          <div className="drawer-user-info-card">
            {userPhoto ? (
              <img src={userPhoto} alt={firstName} className="drawer-user-avatar" />
            ) : (
              <div className="drawer-user-avatar fallback">
                {firstName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="drawer-user-details">
              <strong className="drawer-user-name">{firstName}</strong>
              <span className="drawer-user-email">{userEmail || 'Active user'}</span>
            </div>
          </div>
        )}

        <div className="drawer-body">
          <ul className="drawer-nav-links">
            <li>
              <NavLink to="/" className={({ isActive }) => (isActive ? "drawer-nav-link active" : "drawer-nav-link")} onClick={() => setMobileMenuOpen(false)} end>
                Home
              </NavLink>
            </li>
            <li>
              <NavLink to="/tutors" className={({ isActive }) => (isActive ? "drawer-nav-link active" : "drawer-nav-link")} onClick={() => setMobileMenuOpen(false)}>
                Our tutors
              </NavLink>
            </li>
            <li>
              <NavLink to="/learn-english" className={({ isActive }) => (isActive ? "drawer-nav-link active" : "drawer-nav-link")} onClick={() => setMobileMenuOpen(false)}>
                Learn English
              </NavLink>
            </li>
            <li>
              <NavLink to="/faqs" className={({ isActive }) => (isActive ? "drawer-nav-link active" : "drawer-nav-link")} onClick={() => setMobileMenuOpen(false)}>
                How it works
              </NavLink>
            </li>
            <li>
              <NavLink to="/tutors?category=Extracurricular" className={({ isActive }) => (isActive ? "drawer-nav-link active" : "drawer-nav-link")} onClick={() => setMobileMenuOpen(false)}>
                Extra curricular class
              </NavLink>
            </li>
            {isLoggedIn && accountLinks.map(({ to, label }) => (
              <li key={to}>
                <NavLink to={to} className={({ isActive }) => (isActive ? "drawer-nav-link active" : "drawer-nav-link")} onClick={() => setMobileMenuOpen(false)}>
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>

        {!authLoading && isLoggedIn && (
          <div className="drawer-footer">
            <button type="button" className="drawer-logout-btn" onClick={handleLogout}>
              <FaArrowRightFromBracket size={15} />
              <span>Sign out</span>
            </button>
          </div>
        )}
      </aside>
    </header>
  )
}
