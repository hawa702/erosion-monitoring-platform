import React from 'react';
import { motion } from 'framer-motion';
import { EmptyReason, PiquetReading } from '../types/gizc';

interface PiquetsDiagramProps {
  values: PiquetReading[];
  interactive?: boolean;
  selectedPiquet?: number | null;
  onSelectPiquet?: (p: 1 | 2 | 3 | 4 | 5 | 6 | 7) => void;
  onChangeValue?: (p: 1 | 2 | 3 | 4 | 5 | 6 | 7, val: number | null, motif?: EmptyReason) => void;
  compact?: boolean;
}

const PIQUET_META: Record<
  1 | 2 | 3 | 4 | 5 | 6 | 7,
  { x: number; y: number; label: string; hint: string }
> = {
  1: { x: 260, y: 66, label: 'n°1', hint: 'Haut de plage (Terre)' },
  5: { x: 162, y: 145, label: 'n°5', hint: 'Ouest proche épi' },
  4: { x: 58, y: 145, label: 'n°4', hint: '20 m à l’ouest' },
  2: { x: 260, y: 145, label: 'n°2', hint: 'Centre (Épi + Estran)' },
  6: { x: 358, y: 145, label: 'n°6', hint: 'Est proche épi' },
  7: { x: 462, y: 145, label: 'n°7', hint: '20 m à l’est' },
  3: { x: 260, y: 224, label: 'n°3', hint: 'Pied d’épi (Mer)' },
};

export const PiquetsDiagram: React.FC<PiquetsDiagramProps> = ({
  values,
  interactive = false,
  selectedPiquet,
  onSelectPiquet,
  compact = false,
}) => {
  const getReading = (p: 1 | 2 | 3 | 4 | 5 | 6 | 7) =>
    values.find((v) => v.piquet === p);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-amber-200/80 bg-gradient-to-b from-amber-50 via-[#f8eed5] to-sky-100 shadow-inner">
      <div className="flex items-center justify-between px-4 pt-3 text-[11px] font-semibold text-slate-600">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-500" />
          Protocole des 7 piquets (Disposition P. Chevalier)
        </span>
        <span className="font-mono-num text-slate-500">Ouest ⟷ Est (~60 m)</span>
      </div>

      <svg
        viewBox="0 0 520 295"
        className={`w-full ${compact ? 'h-52' : 'h-64 sm:h-72'} select-none`}
      >
        <defs>
          <linearGradient id="sandGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.65" />
            <stop offset="68%" stopColor="#fef3c7" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id="oceanGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0284c7" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#0369a1" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        {/* Dune / Terre */}
        <rect x="0" y="0" width="520" height="44" fill="#eab308" fillOpacity="0.28" />
        <text x="16" y="26" fill="#854d0e" fontSize="11" fontWeight="700" letterSpacing="0.06em">
          TERRE / HAUT DE PLAGE
        </text>

        {/* Estran */}
        <rect x="0" y="44" width="520" height="202" fill="url(#sandGrad)" />
        <text x="415" y="232" fill="#92400e" fillOpacity="0.7" fontSize="12" fontWeight="800" letterSpacing="0.1em">
          ESTRAN
        </text>

        {/* Océan Atlantique */}
        <path
          d="M0 246 Q130 236 260 246 T520 246 L520 295 L0 295 Z"
          fill="url(#oceanGrad)"
        />
        <text x="20" y="275" fill="#e0f2fe" fontSize="12" fontWeight="700" letterSpacing="0.08em">
          EAU (OCÉAN ATLANTIQUE)
        </text>

        {/* Axes d'alignement */}
        <line
          x1="44"
          y1="145"
          x2="476"
          y2="145"
          stroke="#94a3b8"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />
        <line
          x1="260"
          y1="52"
          x2="260"
          y2="236"
          stroke="#78350f"
          strokeWidth="8"
          strokeLinecap="round"
          strokeOpacity="0.22"
        />

        {/* Épi perméable (piquets + feuilles en croix / T selon figure 1) */}
        <line
          x1="260"
          y1="55"
          x2="260"
          y2="230"
          stroke="#78350f"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        {/* Ailes de l'épi (garnissage feuilles) */}
        <line
          x1="185"
          y1="126"
          x2="335"
          y2="164"
          stroke="#65a30d"
          strokeWidth="4"
          strokeDasharray="3 5"
          strokeLinecap="round"
        />
        {[65, 85, 105, 125, 165, 185, 205].map((py) => (
          <circle key={py} cx="260" cy={py} r="3" fill="#451a03" />
        ))}

        {/* Cotations 20m / 60m */}
        <text x="102" y="133" fill="#b91c1c" fontSize="10" fontWeight="700">
          20 m
        </text>
        <text x="402" y="133" fill="#b91c1c" fontSize="10" fontWeight="700">
          20 m
        </text>
        <text x="242" y="264" fill="#bae6fd" fontSize="10" fontWeight="700">
          ← 60 m d&apos;emprise →
        </text>

        {/* 7 Piquets */}
        {([1, 2, 3, 4, 5, 6, 7] as const).map((p) => {
          const meta = PIQUET_META[p];
          const reading = getReading(p);
          const val = reading?.valeurCm;
          const isSelected = selectedPiquet === p;
          const isEmpty = val === null || val === undefined;
          const isNeg = typeof val === 'number' && val < 0;

          const fillCircle = isSelected
            ? '#0f766e'
            : isEmpty
            ? '#f43f5e'
            : isNeg
            ? '#ea580c'
            : '#0284c7';

          return (
            <g
              key={p}
              onClick={() => onSelectPiquet?.(p)}
              className={interactive || onSelectPiquet ? 'cursor-pointer' : ''}
            >
              {isSelected && (
                <motion.circle
                  cx={meta.x}
                  cy={meta.y}
                  r="25"
                  fill="none"
                  stroke="#0f766e"
                  strokeWidth="2.5"
                  initial={{ scale: 0.8, opacity: 0.9 }}
                  animate={{ scale: 1.15, opacity: 0.25 }}
                  transition={{ repeat: Infinity, duration: 1.4, repeatType: 'reverse' }}
                />
              )}
              {/* Flag pole */}
              <circle
                cx={meta.x}
                cy={meta.y}
                r="19"
                fill="white"
                stroke={fillCircle}
                strokeWidth={isSelected ? '3.5' : '2.5'}
                className="drop-shadow-sm"
              />
              {/* Piquet number badge */}
              <rect
                x={meta.x - 13}
                y={meta.y - 31}
                width="26"
                height="14"
                rx="7"
                fill="#0f172a"
              />
              <text
                x={meta.x}
                y={meta.y - 21}
                textAnchor="middle"
                fill="white"
                fontSize="9"
                fontWeight="700"
              >
                {meta.label}
              </text>

              {/* Value in cm */}
              <text
                x={meta.x}
                y={meta.y + 4}
                textAnchor="middle"
                fill={fillCircle}
                fontSize="11.5"
                fontWeight="800"
                fontFamily="JetBrains Mono, monospace"
              >
                {isEmpty ? 'VIDE' : `${val >= 0 ? '+' : ''}${val}`}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
