import React from 'react';

export function MachineXLogo({ className = 'w-8 h-8' }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="32" height="32" rx="7" fill="#111827" stroke="#2563EB" strokeWidth="1.75" />
      <path d="M18 7L27 12.2V23.8L18 29L9 23.8V12.2L18 7Z" stroke="#60A5FA" strokeWidth="1.75" strokeLinejoin="round" />
      <path d="M18 7V18M18 18L27 12.2M18 18L9 12.2M18 18V29" stroke="#2563EB" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="18" cy="18" r="2.2" fill="#10B981" />
    </svg>
  );
}

export function CncMillingIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75">
      <path d="M9 3h6v4l-1.5 2v5l-1.5 2-1.5-2V9L9 7V3z" strokeLinejoin="round" />
      <path d="M4 18h16v3H4z" strokeLinejoin="round" />
      <path d="M9 11l6-1.5M9 13.5l6-1.5" strokeLinecap="round" />
    </svg>
  );
}

export function CncTurningIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75">
      <rect x="3" y="6" width="5" height="12" rx="1" />
      <path d="M8 9h7l2 1.5v3L15 15H8" strokeLinejoin="round" />
      <path d="M19 8v8M17 12h4" strokeLinecap="round" />
    </svg>
  );
}

export function SheetMetalIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75">
      <path d="M4 17V7l8-3 8 3v10l-8 3-8-3z" strokeLinejoin="round" />
      <path d="M4 7l8 3 8-3M12 10v10" strokeLinejoin="round" />
    </svg>
  );
}

export function AdditivePrintIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75">
      <path d="M12 3v5l-2 2h4l-2-2" strokeLinejoin="round" />
      <path d="M6 14h12M7 17h10M5 20h14" strokeLinecap="round" />
    </svg>
  );
}

export function CaliperIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75">
      <path d="M4 5h16M7 5v9l-3 4V5M14 5v7l-2 3V5" strokeLinejoin="round" />
      <path d="M9 8h2M17 8h2" strokeLinecap="round" />
    </svg>
  );
}

