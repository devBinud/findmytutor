import { useEffect, useRef, useState } from 'react';
import { FaXmark } from 'react-icons/fa6';
import { PRERO_CONFIG } from './preroConfig';
import PreroLogo from './PreroLogo';

function isDarkColor(colorStr) {
  const match = colorStr && colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!match) return false;
  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  const a = match[4] !== undefined ? Number(match[4]) : 1;
  if (a < 0.5) return null; // transparent — keep checking layers behind it
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance < 0.25;
}

export default function PreroLauncher({ isOpen, onClick }) {
  const btnRef = useRef(null);
  const [onDarkBg, setOnDarkBg] = useState(false);

  // Keep the button forest green on light pages and brighten it to vivid emerald
  // when floating over dark forest green sections so it always stands out cleanly.
  useEffect(() => {
    let rafId = null;

    const checkBackground = () => {
      rafId = null;
      const el = btnRef.current;
      if (!el || typeof document.elementsFromPoint !== 'function') return;

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const stack = document.elementsFromPoint(cx, cy);

      let dark = false;
      for (const node of stack) {
        if (node.closest && node.closest('.prero-root')) continue;
        const bg = window.getComputedStyle(node).backgroundColor;
        const result = isDarkColor(bg);
        if (result !== null) {
          dark = result;
          break;
        }
      }
      setOnDarkBg(dark);
    };

    const scheduleCheck = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(checkBackground);
    };

    checkBackground();
    window.addEventListener('scroll', scheduleCheck, { passive: true });
    window.addEventListener('resize', scheduleCheck);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleCheck);
      window.removeEventListener('resize', scheduleCheck);
    };
  }, []);

  return (
    <button
      ref={btnRef}
      type="button"
      className={`prero-launcher ${isOpen ? 'is-open' : ''} ${onDarkBg ? 'on-dark' : ''}`}
      onClick={onClick}
      aria-label={isOpen ? `Close ${PRERO_CONFIG.name}` : `Chat with ${PRERO_CONFIG.name}`}
      aria-expanded={isOpen}
      aria-controls="prero-chat-panel"
    >
      <span className="prero-launcher-icon" aria-hidden="true">
        {isOpen ? <FaXmark size={18} /> : <PreroLogo size={22} />}
      </span>
      <span className="prero-launcher-label">
        {isOpen ? 'Close' : PRERO_CONFIG.name}
      </span>
    </button>
  );
}
