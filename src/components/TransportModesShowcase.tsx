import React, { useState } from 'react';
import { ArrowRight, RotateCw } from 'lucide-react';
import type { TransportationMode } from '@/src/types/travel';
import { useI18n } from '@/src/i18n/context';
import { VehicleSprite } from './TransportModeVehicleModel';

interface TransportModesShowcaseProps {
  transportModes: TransportationMode[];
  onNavigateTransport: () => void;
  onSelectTransportMode: (mode: TransportationMode) => void;
  actionLabel?: string;
}

const SPRITE_OFFSETS: Partial<Record<TransportationMode['group'], string>> = {
  lrt: 'translate(0, 4)',
  boat_ferry: 'translate(2, 1)',
};

export const TransportModesShowcase: React.FC<TransportModesShowcaseProps> = ({
  transportModes,
  onSelectTransportMode,
  actionLabel,
}) => {
  const { t } = useI18n();
  const [flippedId, setFlippedId] = useState<string | null>(null);
  const resolvedActionLabel = actionLabel || t.home.sec04ViewTransport;

  if (!transportModes.length) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4">
      {transportModes.map((mode) => {
        const operating = mode.operational_status === 'operating';
        const isFlipped = flippedId === mode.id;
        const shortLabel = t.transport.shortGroupLabels[mode.group] || mode.name;

        return (
          <div
            key={mode.id}
            role="button"
            tabIndex={0}
            aria-label={t.home.flipCardAria(shortLabel)}
            aria-expanded={isFlipped}
            onClick={() => setFlippedId((prev) => (prev === mode.id ? null : mode.id))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setFlippedId((prev) => (prev === mode.id ? null : mode.id));
              }
            }}
            className={`pq-flip-perspective h-[156px] sm:h-[168px] cursor-pointer outline-none ${
              isFlipped ? 'pq-is-flipped' : ''
            }`}
          >
            <div className="pq-flip-inner">
              {/* FRONT FACE */}
              <div className="pq-flip-face rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 flex flex-col justify-between shadow-xs">
                <div
                  className="relative w-full h-[76px] sm:h-[84px] rounded-xl flex items-center justify-center overflow-hidden"
                  style={{ backgroundColor: `${mode.color}14` }}
                >
                  {mode.group === 'boat_ferry' && (
                    <svg
                      viewBox="0 0 120 20"
                      className="absolute bottom-2 inset-x-0 w-full h-4 opacity-45 pointer-events-none"
                      preserveAspectRatio="none"
                    >
                      <path
                        d="M0,10 Q15,4 30,10 T60,10 T90,10 T120,10"
                        fill="none"
                        stroke="#0284C7"
                        strokeWidth="1.6"
                      />
                    </svg>
                  )}
                  <svg
                    viewBox="-34 -19 68 34"
                    className="w-24 sm:w-28 h-12 sm:h-14 overflow-visible"
                    aria-hidden="true"
                  >
                    <g transform={SPRITE_OFFSETS[mode.group]}>
                      <VehicleSprite group={mode.group} color={mode.color} />
                    </g>
                  </svg>
                </div>

                <div className="flex items-end justify-between gap-2 min-w-0">
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-[13px] sm:text-sm font-semibold text-slate-900 leading-snug line-clamp-1">
                      {shortLabel}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-medium">
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: operating ? '#2d8563' : '#AB69CE' }}
                      />
                      <span className={operating ? 'text-[#2d8563]' : 'text-[#AB69CE]'}>
                        {operating ? t.home.operating : t.home.expected2027}
                      </span>
                    </div>
                  </div>
                  <RotateCw className="w-3.5 h-3.5 text-slate-400 shrink-0 mb-0.5" aria-hidden="true" />
                </div>
              </div>

              {/* BACK FACE (Minimal Info + Direct Link) */}
              <div
                className="pq-flip-face pq-flip-back rounded-2xl border p-4 flex flex-col justify-between shadow-sm"
                style={{
                  borderColor: `${mode.color}88`,
                  background: `linear-gradient(155deg, ${mode.color}18 0%, #FFFFFF 62%)`,
                }}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-block w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: mode.color }}
                    />
                    <span className="text-[10.5px] font-medium text-slate-500 truncate flex-1">
                      {operating ? t.home.inService : t.home.underConstruction}
                    </span>
                  </div>
                  <div className="text-[13.5px] sm:text-[15px] font-semibold text-slate-900 leading-snug line-clamp-1">
                    {shortLabel}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {t.transport.briefGroupInfo[mode.group] || mode.summary}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectTransportMode(mode);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 w-full px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-[#E1674C] transition-colors cursor-pointer"
                >
                  <span>{resolvedActionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
