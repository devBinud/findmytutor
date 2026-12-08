import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  FaGraduationCap, FaCalendarCheck, FaShieldHalved, FaGlobe,
  FaRightFromBracket, FaUserShield, FaBars, FaXmark, FaClipboardList, FaUsers
} from 'react-icons/fa6';
import logoImg from '../assets/logo.png';
import { logoutUser } from '../firebase';
import { useAuth } from '../context/AuthContext';

export default function AdminLayout({ children, activeTab = 'tutors', onTabChange }) {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { profile } = useAuth();

  const handleLogout = async () => {
    await logoutUser();
    navigate('/admin/login');
  };

  const navItems = [
    { id: 'users', label: 'Users', icon: FaUsers },
    { id: 'tutors', label: 'Tutors & Verification', icon: FaGraduationCap },
    { id: 'bookings', label: 'Demo & Connections', icon: FaCalendarCheck },
    { id: 'requirements', label: 'Tuition Requirements', icon: FaClipboardList },
    { id: 'settings', label: 'Platform Settings', icon: FaShieldHalved },
  ];

  return (
    <div className="admin-wrapper" data-theme="light">
      {sidebarOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="admin-layout-body">
        <aside className={`admin-sidebar ${sidebarOpen ? 'mobile-open' : ''}`}>
          <div className="admin-sidebar-header">
            <Link to="/admin" className="admin-sidebar-brand">
              <img src={logoImg} alt="FindMyTutor" className="admin-sidebar-logo" />
            </Link>
            <button
              className="admin-sidebar-close-btn"
              onClick={() => setSidebarOpen(false)}
            >
              <FaXmark />
            </button>
          </div>

          <div className="admin-sidebar-nav">
            <div className="admin-sidebar-section-label">ADMINISTRATION</div>
            <ul className="admin-sidebar-menu">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`admin-nav-item ${isActive ? 'active' : ''}`}
                      onClick={() => {
                        if (onTabChange) onTabChange(item.id);
                        setSidebarOpen(false);
                      }}
                    >
                      <Icon className="admin-nav-icon" />
                      <span>{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="admin-sidebar-section-label" style={{ marginTop: '1.75rem' }}>
              PUBLIC LINKS
            </div>
            <ul className="admin-sidebar-menu">
              <li>
                <Link to="/" className="admin-nav-item" onClick={() => setSidebarOpen(false)}>
                  <FaGlobe className="admin-nav-icon" />
                  <span>Main Platform Site</span>
                </Link>
              </li>
            </ul>
          </div>

          <div className="admin-sidebar-footer">
            <div className="admin-sidebar-user">
              <div className="admin-user-avatar">
                <FaUserShield />
              </div>
              <div className="admin-user-info">
                <span className="admin-user-name">{profile?.name || 'FMT Admin'}</span>
                <span className="admin-user-role">Platform Operations</span>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="admin-sidebar-logout-btn"
              title="Sign Out"
            >
              <FaRightFromBracket />
            </button>
          </div>
        </aside>

        <div className="admin-content-area">
          <header className="admin-topbar">
            <div className="admin-topbar-left">
              <button
                className="admin-mobile-toggle"
                onClick={() => setSidebarOpen(true)}
              >
                <FaBars />
              </button>
              <div className="admin-page-breadcrumb">
                <span className="breadcrumb-parent">Admin</span>
                <span style={{ margin: '0 0.4rem' }}>/</span>
                <span className="breadcrumb-current">
                  {navItems.find((item) => item.id === activeTab)?.label || 'Dashboard'}
                </span>
              </div>
            </div>

            <div className="admin-topbar-right">
              <button onClick={handleLogout} className="admin-btn-logout">
                <FaRightFromBracket />
                <span className="desktop-only">Logout</span>
              </button>
            </div>
          </header>

          <main className="admin-main">{children}</main>
        </div>
      </div>
    </div>
  );
}
