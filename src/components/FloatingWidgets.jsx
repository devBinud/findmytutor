import { useLocation } from 'react-router-dom'
import { PreroChat } from './prero'

export default function FloatingWidgets() {
  const { pathname } = useLocation();

  // Hide floating chatbot on the direct tutor-parent messaging page
  // so it never overlaps the inbox composer.
  if (pathname === '/chat') return null;

  return <PreroChat />;
}
