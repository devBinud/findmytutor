import { useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import FloatingWidgets from './components/FloatingWidgets'

import HomePage from './pages/HomePage'
import TutorSearchPage from './pages/TutorSearchPage'
import TutorProfilePage from './pages/TutorProfilePage'
import TutorEditProfilePage from './pages/TutorEditProfilePage'
import DemoBookingPage from './pages/DemoBookingPage'
import ChatPage from './pages/ChatPage'
import TutorDashboard from './pages/TutorDashboard'
import PhilosophyPage from './pages/PhilosophyPage'
import LegalPage from './pages/LegalPage'
import MyBookingsPage from './pages/MyBookingsPage'
import PostRequirementPage from './pages/PostRequirementPage'
import LearnEnglishPage from './pages/LearnEnglishPage'

import AdminDashboard from './admin/AdminDashboard'
import AdminLogin from './admin/AdminLogin'
import LoginPage from './pages/LoginPage'
import GetStartedOnboarding from './pages/GetStartedOnboarding'
import { PreroPage } from './components/prero'
import { Toaster } from 'sonner'

import './App.css'

// Scroll to top helper on route change
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function App() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isAuthRoute = location.pathname === '/login';
  const isOnboardingRoute = location.pathname === '/get-started';
  const isPreroRoute = location.pathname === '/prero-ai';

  if (isPreroRoute) {
    return (
      <>
        <Toaster richColors position="top-right" theme="light" closeButton />
        <ScrollToTop />
        <PreroPage />
      </>
    );
  }

  if (isOnboardingRoute) {
    return (
      <>
        <Toaster richColors position="top-right" theme="light" closeButton />
        <ScrollToTop />
        <GetStartedOnboarding />
      </>
    );
  }

  if (isAuthRoute) {
    return (
      <>
        <Toaster richColors position="top-right" theme="light" closeButton />
        <ScrollToTop />
        <LoginPage />
      </>
    );
  }

  if (isAdminRoute) {
    return (
      <>
        <Toaster richColors position="top-right" theme="light" closeButton />
        <ScrollToTop />
        <Routes>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/login" element={<AdminLogin />} />
        </Routes>
      </>
    );
  }

  return (
    <div className="fmt-container">
      <Toaster richColors position="top-right" theme="light" closeButton />
      <ScrollToTop />
      <Navbar />

      <main style={{ minHeight: '80vh' }}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/tutors" element={<TutorSearchPage />} />
          <Route path="/tutor/:id" element={<TutorProfilePage />} />
          <Route path="/book-demo/:tutorId" element={<DemoBookingPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/tutor/dashboard" element={<TutorDashboard />} />
          <Route path="/tutor/edit-profile" element={<TutorEditProfilePage />} />
          <Route path="/my-bookings" element={<MyBookingsPage />} />
          <Route path="/post-requirement" element={<PostRequirementPage />} />
          <Route path="/learn-english" element={<LearnEnglishPage />} />
          <Route path="/faqs" element={<PhilosophyPage />} />
          <Route path="/privacy-policy" element={<LegalPage />} />
          <Route path="/cookie-policy" element={<LegalPage />} />
          <Route path="/terms" element={<LegalPage />} />
        </Routes>
      </main>

      <Footer />
      <FloatingWidgets />
    </div>
  )
}

export default App
