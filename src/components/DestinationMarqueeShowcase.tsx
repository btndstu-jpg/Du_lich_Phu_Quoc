import React, { useMemo, useState } from 'react';
import { Clock, Heart, MapPin, Pause, Play, Ticket } from 'lucide-react';
import type { CategoryMeta, Destination, RegionMeta } from '@/src/types/travel';
import { useI18n } from '@/src/i18n/context';
import { EditorialImage } from './EditorialImage';

interface DestinationMarqueeShowcaseProps {
  destinations: Destination[];
  regionMap: Record<string, RegionMeta>;
  catMap: Record<string, CategoryMeta>;
  favoriteDestinationIds: string[];
  onSelectDestination: (dest: Destination) => void;
  onToggleFavoriteDestination: (id: string) => void;
}

/**
 * Interactive Destination Showcase:
 * - Left: Featured large landscape photo with basic destination details underneath
 * - Right: Continuously gliding right-to-left vertical portrait filmstrip
 *   Clicking any portrait smoothly switches the left landscape spotlight.
 */
export const DestinationMarqueeShowcase: React.FC<DestinationMarqueeShowcaseProps> = ({
  destinations,
  regionMap,
  catMap,
  favoriteDestinationIds,
  onSelectDestination,
  onToggleFavoriteDestination,
}) => {
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState<string>(destinations[0]?.id ?? '');
  const [isPaused, setIsPaused] = useState(false);

  const activeIndex = useMemo(() => {
    const idx = destinations.findIndex((d) => d.id === selectedId);
    return idx >= 0 ? idx : 0;
  }, [destinations, selectedId]);

  const activeDest = destinations[activeIndex];
  const marqueeItems = useMemo(() => [...destinations, ...destinations], [destinations]);

  if (!activeDest) return null;

  const isFav = favoriteDestinationIds.includes(activeDest.id);
  const activeCat = catMap[activeDest.category];
  const activeReg = regionMap[activeDest.region];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-stretch">
      {/* LEFT: Featured Landscape Image + Basic Info Underneath */}
      <article className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col justify-between">
        <div>
          {/* Large Landscape Photo */}
          <div
            onClick={() => onSelectDestination(activeDest)}
            className="relative aspect-[16/10] w-full bg-slate-100 overflow-hidden cursor-pointer group"
          >
            <EditorialImage
              key={activeDest.id}
              src={activeDest.images[0]}
              alt={activeDest.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] animate-region-slide-up"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent pointer-events-none" />

            <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-950/60 backdrop-blur-xs text-white text-[11px] font-medium">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: activeCat?.color || '#E1674C' }}
              />
              <span>{activeCat?.name}</span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavoriteDestination(activeDest.id);
              }}
              aria-label={isFav ? t.home.unfavorite : t.home.favorite}
              className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center shadow-sm cursor-pointer transition-colors ${
                isFav ? 'bg-[#E1674C] text-white' : 'bg-white/95 text-slate-700 hover:bg-white'
              }`}
            >
              <Heart className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
            </button>

            <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-white text-[11px] font-mono-data">
              <span>{activeReg?.name}</span>
              <span className="px-2 py-0.5 rounded bg-slate-950/45">
                {String(activeIndex + 1).padStart(2, '0')} / {String(destinations.length).padStart(2, '0')}
              </span>
            </div>
          </div>

          {/* Basic Destination Info Underneath */}
          <div key={`info-${activeDest.id}`} className="p-5 space-y-3 animate-region-slide-up">
            <div className="text-xs text-slate-500">
              <span className="font-semibold" style={{ color: activeCat?.color }}>
                {activeCat?.name}
              </span>
              <span className="mx-1.5">·</span>
              <span>{activeReg?.name}</span>
              <span className="mx-1.5">·</span>
              <span className="font-mono-data">{activeDest.visit_duration}</span>
            </div>

            <h3
              onClick={() => onSelectDestination(activeDest)}
              className="font-editorial text-2xl font-semibold text-slate-900 leading-snug cursor-pointer hover:text-[#E1674C] transition-colors"
            >
              {activeDest.name}
            </h3>

            <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
              {activeDest.short_summary}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <div className="flex items-start gap-2 rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 text-[11.5px] text-slate-600">
                <Clock className="w-3.5 h-3.5 text-[#E1674C] shrink-0 mt-0.5" />
                <span className="line-clamp-1">{activeDest.opening_hours}</span>
              </div>
              <div className="flex items-start gap-2 rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 text-[11.5px] text-slate-600">
                <Ticket className="w-3.5 h-3.5 text-[#24A4D3] shrink-0 mt-0.5" />
                <span className="line-clamp-1">{activeDest.ticket_price || t.home.freeOrVaries}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end">
          <button
            type="button"
            onClick={() => onSelectDestination(activeDest)}
            className="w-full sm:w-auto min-h-[40px] px-4 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>{t.home.viewDestinationDetail}</span>
          </button>
        </div>
      </article>

      {/* RIGHT: Flowing Right-to-Left Vertical Portrait Strip */}
      <div className="lg:col-span-7 flex flex-col justify-center min-w-0">
        <div className="flex items-center justify-between gap-3 mb-3 px-0.5">
          <span className="text-xs text-slate-500">
            {t.home.marqueeHint}
          </span>
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? t.home.resumeSlideshow : t.home.pauseSlideshow}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
          >
            {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            <span>{isPaused ? t.home.resume : t.home.pause}</span>
          </button>
        </div>

        <div className="relative overflow-hidden py-2">
          {/* Soft edge fade masks */}
          <div
            aria-hidden="true"
            className="hidden sm:block pointer-events-none absolute inset-y-0 left-0 w-10 z-10 bg-gradient-to-r from-[#FAFAF7] to-transparent"
          />
          <div
            aria-hidden="true"
            className="hidden sm:block pointer-events-none absolute inset-y-0 right-0 w-10 z-10 bg-gradient-to-l from-[#FAFAF7] to-transparent"
          />

          <div
            className="flex gap-3.5 sm:gap-4 w-max animate-pq-marquee"
            style={{ animationPlayState: isPaused ? 'paused' : undefined }}
          >
            {marqueeItems.map((dest, idx) => {
              const originalIdx = idx % destinations.length;
              const isSelected = dest.id === activeDest.id;
              const reg = regionMap[dest.region];
              const cat = catMap[dest.category];

              return (
                <button
                  key={`${dest.id}-${idx}`}
                  type="button"
                  onClick={() => setSelectedId(dest.id)}
                  className={`group relative w-[154px] sm:w-[178px] lg:w-[188px] aspect-[3/4] rounded-2xl overflow-hidden shrink-0 text-left transition-all duration-300 cursor-pointer ${
                    isSelected
                      ? 'ring-3 ring-[#E1674C] -translate-y-1.5 shadow-xl'
                      : 'border border-slate-200/80 opacity-88 hover:opacity-100 hover:-translate-y-1 hover:shadow-lg'
                  }`}
                >
                  <EditorialImage
                    src={dest.images[0]}
                    alt={dest.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/15 to-transparent" />

                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1 px-2 py-0.5 rounded bg-slate-950/55 text-white text-[10px] font-mono-data font-semibold">
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: cat?.color || '#E1674C' }}
                    />
                    <span>{String(originalIdx + 1).padStart(2, '0')}</span>
                  </div>

                  {isSelected && (
                    <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-[#E1674C] text-white text-[10px] font-semibold">
                      {t.home.viewingBadge}
                    </div>
                  )}

                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <div className="text-[10px] text-white/80 font-medium truncate">
                      {reg?.name}
                    </div>
                    <div className="font-editorial text-sm sm:text-[15px] font-semibold leading-snug line-clamp-2 mt-0.5">
                      {dest.name}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
