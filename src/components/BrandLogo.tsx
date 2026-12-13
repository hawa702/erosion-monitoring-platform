import React from 'react';

export const HawaDeveloperLogo: React.FC<{ className?: string }> = ({ className = 'h-9' }) => (
  <svg
    viewBox="0 0 270 80"
    className={className}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-label="Hawa Developper"
    role="img"
  >
    {/* Emblem: rounded square with an H and code brackets */}
    <rect x="2" y="8" width="64" height="64" rx="16" fill="#0F766E" />
    <rect x="2" y="8" width="64" height="64" rx="16" fill="url(#hdGrad)" />
    <path d="M22 24 V56 M46 24 V56 M22 40 H46" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" />
    <path d="M14 33 L8 40 L14 47" stroke="#FCD34D" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M54 33 L60 40 L54 47" stroke="#FCD34D" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    <defs>
      <linearGradient id="hdGrad" x1="2" y1="8" x2="66" y2="72" gradientUnits="userSpaceOnUse">
        <stop stopColor="#14B8A6" />
        <stop offset="1" stopColor="#075985" />
      </linearGradient>
    </defs>
    {/* Wordmark */}
    <text
      x="80"
      y="40"
      fill="#0F766E"
      fontFamily="Plus Jakarta Sans, Inter, sans-serif"
      fontSize="31"
      fontWeight="800"
    >
      Hawa
    </text>
    <text
      x="80"
      y="64"
      fill="#F59E0B"
      fontFamily="Plus Jakarta Sans, Inter, sans-serif"
      fontSize="22"
      fontWeight="700"
      letterSpacing="0.5"
    >
      Developper
    </text>
  </svg>
);

export const ErosmonWaveBadge: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <div
    className={`relative flex items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 via-cyan-600 to-sky-800 text-white shadow-lg shadow-cyan-900/20 ${className}`}
  >
    <svg viewBox="0 0 32 32" className="w-6 h-6" fill="none">
      <path
        d="M4 19c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 5-2.5 7.5 0"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M4 24.5c2.5-2 5-2 7.5 0s5 2 7.5 0 5-2 7.5 0"
        stroke="#FCD34D"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M16 5v10M11 8v6M21 8v6"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  </div>
);
