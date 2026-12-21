import React, { useState } from 'react';
import { ArrowRight, RotateCw } from 'lucide-react';
import type { TransportationMode } from '@/src/types/travel';
import { VehicleSprite } from './TransportModeVehicleModel';

interface TransportModesShowcaseProps {
  transportModes: TransportationMode[];
  onNavigateTransport: () => void;
  onSelectTransportMode: (mode: TransportationMode) => void;
  actionLabel?: string;
}

const SHORT_LABELS: Record<TransportationMode['group'], string> = {
  bus: 'Xe buýt điện VinBus',
  taxi: 'Taxi & Xanh SM',
  electric_car: 'Xe điện & Shuttle',
  lrt: 'Đường sắt nhẹ LRT',
  coach: 'Xe khách & Trung chuyển',
  motorbike: 'Xe máy tự lái',
  self_drive_car: 'Ô-tô & Tài xế riêng',
  boat_ferry: 'Tàu, Cano & Cáp treo',
};

const BRIEF_BACK_INFO: Record<TransportationMode['group'], string> = {
  bus: '3 tuyến ngoại khu & nội khu miễn phí.',
  taxi: 'Phủ sóng toàn đảo 24/7, đón tận nơi.',
  electric_car: 'Dạo nội khu Grand World & Sunset Town.',
  lrt: 'Trục Sân bay – APEC, đang thi công.',
  coach: 'Trung chuyển Cảng Bãi Vòng & xe đoàn.',
  motorbike: 'Cơ động khám phá mọi bãi biển nhỏ.',
  self_drive_car: 'Thoải mái, che nắng mưa cho gia đình.',
  boat_ferry: 'Cano đảo An Thới & cáp treo Hòn Thơm.',
};

const SPRITE_OFFSETS: Partial<Record<TransportationMode['group'], string>> = {
  lrt: 'translate(0, 4)',
  boat_ferry: 'translate(2, 1)',
};

export const TransportModesShowcase: React.FC<TransportModesShowcaseProps> = ({
  transportModes,
  onSelectTransportMode,
  actionLabel = 'Xem mục Di chuyển',
}) => {
  const [flippedId, setFlippedId] = useState<string | null>(null);

  if (!transportModes.length) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4">
      {transportModes.map((mode) => {
        const operating = mode.operational_status === 'operating';
        const isFlipped = flippedId === mode.id;
        const shortLabel = SHORT_LABELS[mode.group] || mode.name;

        return (
          <div
            key={mode.id}
            role="button"
            tabIndex={0}
            aria-label={`${shortLabel} — chạm hoặc rê chuột để xem tóm tắt`}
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
                        {operating ? 'Đang hoạt động' : 'Dự kiến 2027'}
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
                      {operating ? 'Đang khai thác' : 'Đang thi công'}
                    </span>
                  </div>
                  <div className="text-[13.5px] sm:text-[15px] font-semibold text-slate-900 leading-snug line-clamp-1">
                    {shortLabel}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {BRIEF_BACK_INFO[mode.group] || mode.summary}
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
                  <span>{actionLabel}</span>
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
