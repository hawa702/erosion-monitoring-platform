import React from 'react';

export const AlimentaireSolidaireLogo: React.FC<{ className?: string }> = ({ className = 'h-9' }) => (
  <svg
    viewBox="0 0 260 110"
    className={className}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-label="Alimentaire Solidaire"
  >
    {/* Green S behind A */}
    <path
      d="M104 22 C84 14, 62 24, 64 43 C66 60, 97 58, 95 79 C93 97, 61 98, 42 84"
      stroke="#009400"
      strokeWidth="12"
      strokeLinecap="round"
    />
    {/* Orange A */}
    <path
      d="M16 96 L52 14 L82 96"
      stroke="#FF9100"
      strokeWidth="11"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M19 67 L79 56"
      stroke="#FF9100"
      strokeWidth="9.5"
      strokeLinecap="round"
    />
    {/* Solidaire & limentaire typography */}
    <text
      x="105"
      y="58"
      fill="#009400"
      fontFamily="Plus Jakarta Sans, Inter, sans-serif"
      fontSize="31"
      fontWeight="700"
      fontStyle="italic"
    >
      olidaire
    </text>
    <text
      x="95"
      y="94"
      fill="#FF9100"
      fontFamily="Plus Jakarta Sans, Inter, sans-serif"
      fontSize="29"
      fontWeight="700"
      fontStyle="italic"
    >
      limentaire
    </text>
  </svg>
);

export const GizcWaveBadge: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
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
