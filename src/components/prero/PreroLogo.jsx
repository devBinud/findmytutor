import { useId } from 'react';

// Minimal robot-head + speech-bubble logo for Prero AI.
// Uses currentColor and an SVG mask so the visor stays transparent on any background.
export default function PreroLogo({ size = 20, className = '' }) {
  const reactId = useId();
  const maskId = `prero-logo-mask-${reactId.replace(/:/g, '')}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <mask id={maskId}>
          {/* Everything white is visible */}
          <rect width="64" height="64" fill="white" />
          {/* Cut out the rounded speech-bubble visor */}
          <rect x="17.5" y="25.5" width="29" height="19.5" rx="9.2" fill="black" />
          <path d="M21 40.5L16.8 50.2L29.5 43.8Z" fill="black" />
        </mask>
      </defs>

      {/* Head & antennas with speech-bubble visor masked out */}
      <g mask={`url(#${maskId})`} fill="currentColor" stroke="currentColor">
        <line x1="20.5" y1="21" x2="12.8" y2="12.5" strokeWidth="4.4" strokeLinecap="round" />
        <line x1="43.5" y1="21" x2="51.2" y2="12.5" strokeWidth="4.4" strokeLinecap="round" />
        <circle cx="11.2" cy="10.8" r="4.2" stroke="none" />
        <circle cx="52.8" cy="10.8" r="4.2" stroke="none" />
        <ellipse cx="32" cy="36.2" rx="23.5" ry="20.8" stroke="none" />
      </g>

      {/* Friendly round eyes inside the visor */}
      <circle cx="26" cy="35.3" r="3.6" fill="currentColor" />
      <circle cx="38" cy="35.3" r="3.6" fill="currentColor" />
    </svg>
  );
}
