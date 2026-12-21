import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Flag, MapPin, Pause, Play, RotateCcw } from 'lucide-react';
import type { TransitRecommendationItem } from '@/src/utils/geo';
import { useI18n } from '@/src/i18n/context';
import {
  formatKm,
  formatMinutes,
  formatMinutesShort,
  localizeRecModeName,
  localizeRecRouteName,
  localizeShortCostLabel,
} from '@/src/i18n/format';
import { VehicleSprite } from './TransportModeVehicleModel';

export interface RaceComparisonItem extends TransitRecommendationItem {
  compareKey: string;
}

interface TransportMotionRaceGraphProps {
  items: RaceComparisonItem[];
  originName: string;
  destinationName: string;
}

const SIM_DURATION_MS = 7000;

export const TransportMotionRaceGraph: React.FC<TransportMotionRaceGraphProps> = ({
  items,
  originName,
  destinationName,
}) => {
  const { lang, t } = useI18n();
  const maxMinutes = useMemo(
    () => Math.max(10, ...items.map((i) => i.estimatedMinutes || 20)),
    [items]
  );

  // Rank items by speed (shortest estimatedMinutes first)
  const rankMap = useMemo(() => {
    const sorted = [...items].sort((a, b) => a.estimatedMinutes - b.estimatedMinutes);
    const map: Record<string, number> = {};
    sorted.forEach((it, idx) => {
      map[it.compareKey] = idx + 1;
    });
    return map;
  }, [items]);

  const [elapsedMinutes, setElapsedMinutes] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);
  const elapsedRef = useRef<number>(0);
  const maxMinutesRef = useRef<number>(maxMinutes);
  maxMinutesRef.current = maxMinutes;

  const itemsSignature = items.map((i) => i.compareKey).join('|');

  // Reset race cleanly whenever selection or route changes
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      elapsedRef.current = maxMinutesRef.current;
      setElapsedMinutes(maxMinutesRef.current);
      setIsPlaying(false);
    } else {
      elapsedRef.current = 0;
      setElapsedMinutes(0);
      setIsPlaying(true);
    }
    lastTsRef.current = null;
  }, [itemsSignature, originName, destinationName]);

  useEffect(() => {
    if (!isPlaying) {
      lastTsRef.current = null;
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      return;
    }

    const tick = (ts: number) => {
      if (lastTsRef.current == null) {
        lastTsRef.current = ts;
      }
      const deltaMs = ts - lastTsRef.current;
      lastTsRef.current = ts;

      const cap = maxMinutesRef.current;
      const next = Math.min(cap, elapsedRef.current + (deltaMs / SIM_DURATION_MS) * cap);
      elapsedRef.current = next;
      setElapsedMinutes(next);

      if (next >= cap) {
        setIsPlaying(false);
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying]);

  const handleReplay = () => {
    lastTsRef.current = null;
    elapsedRef.current = 0;
    setElapsedMinutes(0);
    setIsPlaying(true);
  };

  const handleTogglePlay = () => {
    if (!isPlaying && elapsedRef.current >= maxMinutesRef.current - 0.05) {
      handleReplay();
      return;
    }
    setIsPlaying((p) => !p);
  };

  const spriteOffset = (group: TransitRecommendationItem['group']) => {
    if (group === 'lrt') return 'translate(0, 4)';
    if (group === 'boat_ferry') return 'translate(2, 1)';
    return undefined;
  };

  const timeProgressTicks = useMemo(() => {
    const step = maxMinutes <= 25 ? 5 : maxMinutes <= 60 ? 15 : 20;
    const ticks: number[] = [];
    for (let t = 0; t <= maxMinutes; t += step) ticks.push(t);
    if (ticks[ticks.length - 1] !== maxMinutes) ticks.push(Math.round(maxMinutes));
    return ticks;
  }, [maxMinutes]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
      {/* Header Control Bar */}
      <div className="px-4 sm:px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
          <div className="text-xs font-semibold text-slate-900">
            {t.transport.raceTitle(items.length)}
          </div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-data text-slate-600 bg-white px-2.5 py-0.5 rounded-full border border-slate-200">
            <Clock className="w-3 h-3 text-[#E1674C]" />
            <span>
              {Math.min(Math.round(elapsedMinutes), Math.round(maxMinutes))} /{' '}
              {formatMinutes(Math.round(maxMinutes), lang)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-[#E1674C] transition-colors cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>
              {isPlaying
                ? t.transport.pause
                : elapsedMinutes >= maxMinutes - 0.05
                ? t.transport.replay
                : t.transport.resume}
            </span>
          </button>
          <button
            type="button"
            onClick={handleReplay}
            aria-label={t.transport.replayTitle}
            title={t.transport.replayTitle}
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Origin -> Destination Axis Header */}
      <div className="px-4 sm:px-5 pt-4 pb-2 flex items-center justify-between gap-4 text-[11px] font-semibold text-slate-600">
        <div className="inline-flex items-center gap-1.5 min-w-0 max-w-[44%]">
          <MapPin className="w-3.5 h-3.5 text-[#24A4D3] shrink-0" />
          <span className="truncate">{originName}</span>
        </div>
        <div className="flex-1 h-px border-t border-dashed border-slate-300 hidden sm:block" />
        <div className="inline-flex items-center gap-1.5 min-w-0 max-w-[44%]">
          <span className="truncate text-right">{destinationName}</span>
          <Flag className="w-3.5 h-3.5 text-[#E1674C] shrink-0" />
        </div>
      </div>

      {/* Dynamic Moving Vehicle Lanes */}
      <div className="px-4 sm:px-5 pb-5 space-y-4">
        {items.map((item) => {
          const itemMin = Math.max(1, item.estimatedMinutes || 20);
          const ratio = Math.min(1, elapsedMinutes / itemMin);
          const arrived = ratio >= 0.999;
          const totalKm = item.distanceKm ?? 0;
          const currentKm = totalKm > 0 ? (totalKm * ratio).toFixed(1) : null;
          const currentMin = Math.min(itemMin, Math.round(elapsedMinutes));
          const rank = rankMap[item.compareKey];
          const isFastest = rank === 1;
          const clampedLeftPct = 4 + ratio * 92; // keep sprite safely inside track

          return (
            <div
              key={item.compareKey}
              className={`rounded-xl border p-3 sm:p-4 space-y-2.5 transition-colors ${
                item.availableNow
                  ? 'border-slate-200 bg-slate-50/40'
                  : 'border-dashed border-[#AB69CE] bg-[#AB69CE]/[0.03]'
              }`}
            >
              {/* Top Row of Lane: Mode Name + Live Metrics */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-xs sm:text-[13px] font-semibold text-slate-900">
                    {localizeRecModeName(item, lang)}
                  </span>
                  {arrived && (
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        isFastest
                          ? 'bg-[#E1674C] text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      #{rank} {isFastest ? t.transport.fastestBadge : ''}
                    </span>
                  )}
                  {!item.availableNow && (
                    <span className="text-[10px] font-semibold text-[#AB69CE] bg-[#AB69CE]/10 px-2 py-0.5 rounded-full">
                      {t.transport.simulated2027}
                    </span>
                  )}
                </div>

                {/* Inline Key Info Tags on the Graph */}
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-data">
                  <span
                    className="px-2 py-0.5 rounded-md font-semibold text-white"
                    style={{ backgroundColor: item.color }}
                  >
                    ~{formatMinutes(itemMin, lang)}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-medium">
                    {localizeShortCostLabel(item.shortCostLabel, lang)}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600">
                    {item.transfers === 0
                      ? t.transport.directBadge
                      : t.transport.transferBadge(item.transfers)}
                  </span>
                </div>
              </div>

              {/* Animated Motion Track */}
              <div className="relative pt-7 pb-3">
                {/* Base Rail / Road */}
                <div className="relative h-2.5 rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(2, ratio * 100)}%`,
                      backgroundColor: item.color,
                      opacity: item.availableNow ? 0.85 : 0.55,
                    }}
                  />
                </div>

                {/* Transfer Marker Dot if transfers > 0 */}
                {item.transfers > 0 && (
                  <div
                    className="absolute top-7 -translate-y-1/2 -translate-x-1/2 left-1/2 flex flex-col items-center pointer-events-none"
                    title={t.transport.transferMarker}
                  >
                    <div className="w-3.5 h-3.5 rounded-full bg-white border-2 border-[#E1674C] shadow-xs mt-1.5" />
                    <span className="text-[9.5px] font-medium text-[#E1674C] whitespace-nowrap mt-0.5 bg-white/90 px-1 rounded">
                      {t.transport.transferMarker}
                    </span>
                  </div>
                )}

                {/* Moving Vehicle Sprite + Floating Live Readout Badge */}
                <div
                  className="absolute top-0 -translate-x-1/2 pointer-events-none flex flex-col items-center"
                  style={{
                    left: `${clampedLeftPct}%`,
                    opacity: item.availableNow ? 1 : 0.78,
                  }}
                >
                  {/* Floating metric pill traveling with the vehicle */}
                  <div
                    className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9.5px] font-mono-data font-semibold whitespace-nowrap shadow-sm mb-0.5"
                    style={
                      arrived
                        ? { backgroundColor: isFastest ? '#E1674C' : '#0F172A' }
                        : undefined
                    }
                  >
                    {arrived
                      ? `${t.transport.arrivedPrefix} · ${formatMinutesShort(itemMin, lang)}`
                      : `${currentKm != null ? `${formatKm(Number(currentKm), lang)} · ` : ''}${formatMinutesShort(currentMin, lang)}`}
                  </div>

                  {/* Actual Vehicle SVG */}
                  <svg
                    viewBox="-32 -16 64 28"
                    className="w-12 h-6 overflow-visible drop-shadow-xs"
                    aria-hidden="true"
                  >
                    <g transform={spriteOffset(item.group)}>
                      <VehicleSprite group={item.group} color={item.color} />
                    </g>
                  </svg>
                </div>

                {/* Finish Flag Dot */}
                <div
                  className="absolute right-0 top-7 w-2.5 h-2.5 rounded-full border-2 border-white shadow-xs translate-y-[-1px]"
                  style={{ backgroundColor: arrived ? item.color : '#94A3B8' }}
                  aria-hidden="true"
                />
              </div>

              {/* Subtle bottom route & live status hint */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                <span className="truncate">
                  {localizeRecRouteName(item.routeNames[0], lang)}
                </span>
                {item.distanceKm != null && (
                  <span className="font-mono-data text-slate-500 shrink-0">
                    {t.transport.distancePrefix} ~{formatKm(item.distanceKm, lang)}
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {/* Shared Time Scale Axis */}
        <div className="pt-1 border-t border-slate-100">
          <div className="flex items-center justify-between text-[10px] font-mono-data text-slate-400">
            {timeProgressTicks.map((tick) => (
              <span key={tick}>{formatMinutesShort(tick, lang)}</span>
            ))}
          </div>
          <div className="text-[10px] text-slate-400 text-center mt-0.5">
            {t.transport.timeAxisCaption}
          </div>
        </div>
      </div>
    </div>
  );
};
