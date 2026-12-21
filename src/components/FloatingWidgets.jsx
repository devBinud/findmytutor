import { useLocation, useNavigate } from 'react-router-dom'
import { PreroLauncher } from './prero'
import './prero/prero.css'

export default function FloatingWidgets() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // Hide floating launcher on messaging pages
  if (pathname === '/chat' || pathname === '/prero-ai') return null;

  return (
    <div className="prero-root">
      <PreroLauncher isOpen={false} onClick={() => navigate('/prero-ai')} />
    </div>
  );
}
