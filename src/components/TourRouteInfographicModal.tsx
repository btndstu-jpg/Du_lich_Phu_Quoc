import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  ArrowRight,
  Bus,
  CableCar,
  Car,
  Clock,
  Compass,
  Heart,
  MapPin,
  Navigation,
  Pause,
  Play,
  Route,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import type {
  Destination,
  RegionId,
  Tour,
  TransitRoute,
  TransitStop,
} from '@/src/types/travel';
import { useI18n } from '@/src/i18n/context';
import {
  formatDayLabel,
  formatDayShort,
  formatDays,
  formatHours,
  formatKm,
  formatMinutes,
  formatMinutesShort,
  formatStopsCount,
  localizePaceLabel,
  localizeRecModeName,
  localizeRecRouteName,
  localizeShortCostLabel,
} from '@/src/i18n/format';
import {
  estimateRoadDistanceKm,
  recommendTransit,
  type TransitRecommendationItem,
} from '@/src/utils/geo';
import { EditorialImage } from './EditorialImage';
import { getTourDayColor } from './IllustratedIslandRouteCanvas';

export interface TourInfographicStats {
  totalDistanceKm: number;
  dayDistances: Record<number, number>;
  stopsPerDayAvg: number;
  paceLabel: string;
  paceLevel: 1 | 2 | 3;
  regionShares: { regionId: RegionId; name: string; color: string; count: number; pct: number }[];
  orderedDestinations: Destination[];
}

interface TourRouteInfographicModalProps {
  tour: Tour;
  stats: TourInfographicStats;
  destMap: Record<string, Destination>;
  regionMetaMap: Record<string, { name: string; color: string }>;
  transitStops?: TransitStop[];
  transitRoutes?: TransitRoute[];
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onClose: () => void;
  onSelectDestination: (dest: Destination) => void;
}

interface RibbonStop {
  key: string;
  dest: Destination;
  prevDest: Destination | null;
  day: number;
  dayOrder: number;
  globalOrder: number;
  color: string;
  shortLabel: string;
  legKmFromPrev: number;
  legMode: 'cable' | 'sea' | 'road';
  legSuggestions: TransitRecommendationItem[];
  activityTime: string | null;
  activityText: string;
  x: number;
  y: number;
}

function shortStopLabel(name: string): string {
  return name
    .replace(/\s*\(.*?\)\s*/g, '')
    .replace('Thị trấn Hoàng Hôn & Cầu Hôn', 'Sunset Town')
    .replace('Vinpearl Safari Phú Quốc', 'Safari PQ')
    .replace('Làng chài Rạch Vẹm', 'Rạch Vẹm')
    .replace('Làng chài Hàm Ninh', 'Hàm Ninh')
    .replace('Di tích lịch sử Nhà tù Phú Quốc', 'Nhà tù PQ')
    .replace('Khu du lịch Suối Tranh', 'Suối Tranh')
    .replace('Nhà thùng nước mắm truyền thống Phú Quốc', 'Nhà thùng')
    .replace('Chợ đêm Phú Quốc', 'Chợ đêm')
    .replace('Phu Quoc Prison Historical Site', 'PQ Prison')
    .replace('Sunset Town & Kiss Bridge', 'Sunset Town')
    .replace('Traditional Fish Sauce Barrel House', 'Fish Sauce')
    .replace('Phu Quoc Night Market', 'Night Market')
    .replace('Phu Quoc Pepper Farm', 'Pepper Farm')
    .replace('Rach Vem Fishing Village', 'Rach Vem')
    .replace('Ham Ninh Fishing Village', 'Ham Ninh')
    .replace('Vinpearl Safari Phu Quoc', 'Safari PQ')
    .trim();
}

function extractTimePrefix(activity: string): { time: string | null; text: string } {
  const match = activity.match(/^([^:]{3,16}(?:\s*[–-]\s*\d{1,2}:\d{2})?):\s*(.+)$/);
  if (match && /\d/.test(match[1])) {
    return { time: match[1].trim(), text: match[2].trim() };
  }
  return { time: null, text: activity };
}

function getLegMode(from: Destination, to: Destination): 'cable' | 'sea' | 'road' {
  if (to.id === 'dest_hon_thom' || from.id === 'dest_hon_thom') return 'cable';
  if (to.region === 'an_thoi' || from.region === 'an_thoi') return 'sea';
  return 'road';
}

function LegIcon({ mode, className }: { mode: 'cable' | 'sea' | 'road'; className?: string }) {
  if (mode === 'cable') return <CableCar className={className} />;
  if (mode === 'sea') return <Anchor className={className} />;
  return <Car className={className} />;
}

function parseModeIcon(label: string) {
  const low = label.toLowerCase();
  if (low.includes('cano') || low.includes('tàu')) return Anchor;
  if (low.includes('cáp treo')) return CableCar;
  if (low.includes('vinbus') || low.includes('buýt')) return Bus;
  if (low.includes('xe máy')) return Navigation;
  return Car;
}

function SuggestionIcon({
  item,
  className,
}: {
  item: TransitRecommendationItem;
  className?: string;
}) {
  const nameLow = item.modeName.toLowerCase();
  if (item.group === 'bus' || item.group === 'coach') return <Bus className={className} />;
  if (item.group === 'boat_ferry') {
    return nameLow.includes('cáp') ? (
      <CableCar className={className} />
    ) : (
      <Anchor className={className} />
    );
  }
  if (item.group === 'motorbike') return <Navigation className={className} />;
  if (item.group === 'lrt') return <Compass className={className} />;
  return <Car className={className} />;
}

function shortModeName(name: string): string {
  return name
    .replace('Taxi/Xe tới Ga Ánh Dương + ', '')
    .replace('Taxi/Xe tới Cảng An Thới + ', '')
    .replace('Taxi điện (Xanh SM) / Taxi truyền thống', 'Taxi điện / Taxi')
    .replace('Xe buýt điện VinBus (nối chuyến)', 'VinBus (nối chuyến)')
    .replace('Xe buýt điện VinBus', 'VinBus')
    .replace('Ô-tô tự lái / Xe có tài xế riêng', 'Ô-tô tự lái / Có tài xế')
    .replace('Thuê xe máy tự lái', 'Xe máy tự lái');
}

function computeLegSuggestions(
  from: Destination | null,
  to: Destination,
  stops: TransitStop[],
  routes: TransitRoute[]
): TransitRecommendationItem[] {
  if (
    !from ||
    from.latitude == null ||
    from.longitude == null ||
    to.latitude == null ||
    to.longitude == null
  ) {
    return [];
  }
  return recommendTransit(
    { name: from.name, lat: from.latitude, lon: from.longitude },
    to,
    stops,
    routes
  )
    .filter((rec) => rec.availableNow)
    .slice(0, 3);
}

/** Smooth cubic bezier path through ribbon stop coordinates */
function buildSmoothRibbonPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const dx = (curr.x - prev.x) * 0.48;
    d += ` C ${prev.x + dx} ${prev.y}, ${curr.x - dx} ${curr.y}, ${curr.x} ${curr.y}`;
  }
  return d;
}

function buildSegmentPath(a: { x: number; y: number }, b: { x: number; y: number }): string {
  const dx = (b.x - a.x) * 0.48;
  return `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`;
}

export const TourRouteInfographicModal: React.FC<TourRouteInfographicModalProps> = ({
  tour,
  stats,
  destMap,
  regionMetaMap,
  transitStops = [],
  transitRoutes = [],
  isFavorite,
  onToggleFavorite,
  onClose,
  onSelectDestination,
}) => {
  const { lang, t } = useI18n();
  const [ribbonDayFilter, setRibbonDayFilter] = useState<number | null>(null);
  const [activeDayTab, setActiveDayTab] = useState<number>(tour.itinerary[0]?.day || 1);
  const [selectedStopKey, setSelectedStopKey] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  });

  const pathRef = useRef<SVGPathElement | null>(null);
  const beaconRef = useRef<SVGGElement | null>(null);
  const progressRef = useRef<number>(0);

  // Close on Escape key
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Build ordered stops with ribbon wave geometry (NO geographic coordinates used for drawing!)
  const { allRibbonStops, daySummaries } = useMemo(() => {
    const list: RibbonStop[] = [];
    const summaries: {
      day: number;
      title: string;
      color: string;
      stopCount: number;
      distanceKm: number;
      estHours: number;
    }[] = [];

    let gOrder = 0;
    let prevDest: Destination | null = null;

    tour.itinerary.forEach((dayPlan) => {
      const color = getTourDayColor(dayPlan.day);
      let estHours = 0;

      dayPlan.stops.forEach((sid, sIdx) => {
        const dest = destMap[sid];
        if (!dest) return;
        gOrder += 1;
        estHours += dest.visit_duration_hours || 1.5;

        let legKm = 0;
        let legMode: 'cable' | 'sea' | 'road' = 'road';
        if (prevDest) {
          legMode = getLegMode(prevDest, dest);
          if (
            prevDest.latitude != null &&
            prevDest.longitude != null &&
            dest.latitude != null &&
            dest.longitude != null
          ) {
            legKm = estimateRoadDistanceKm(
              prevDest.latitude,
              prevDest.longitude,
              dest.latitude,
              dest.longitude,
              legMode !== 'road'
            );
          }
        }

        const parsed = dayPlan.activities[sIdx]
          ? extractTimePrefix(dayPlan.activities[sIdx])
          : { time: null, text: dest.short_summary };

        const legSuggestions = computeLegSuggestions(prevDest, dest, transitStops, transitRoutes);

        list.push({
          key: `${dayPlan.day}_${dest.id}_${sIdx}`,
          dest,
          prevDest,
          day: dayPlan.day,
          dayOrder: sIdx + 1,
          globalOrder: gOrder,
          color,
          shortLabel: shortStopLabel(dest.name),
          legKmFromPrev: Number(legKm.toFixed(1)),
          legMode,
          legSuggestions,
          activityTime: parsed.time,
          activityText: parsed.text,
          x: 0,
          y: 0,
        });

        prevDest = dest;
      });

      summaries.push({
        day: dayPlan.day,
        title: dayPlan.title,
        color,
        stopCount: dayPlan.stops.filter((id) => Boolean(destMap[id])).length,
        distanceKm: stats.dayDistances[dayPlan.day] || 0,
        estHours: Number(estHours.toFixed(1)),
      });
    });

    return { allRibbonStops: list, daySummaries: summaries };
  }, [tour.itinerary, destMap, stats.dayDistances, transitStops, transitRoutes]);

  // Filter stops for the active ribbon view and compute horizontal sinusoidal SVG coordinates
  const ribbonGeometry = useMemo(() => {
    const filtered =
      ribbonDayFilter == null
        ? allRibbonStops
        : allRibbonStops.filter((s) => s.day === ribbonDayFilter);

    const stepX = filtered.length <= 4 ? 210 : filtered.length <= 7 ? 175 : 158;
    const padX = 96;
    const width = Math.max(760, padX * 2 + Math.max(0, filtered.length - 1) * stepX);
    const height = 276;
    const centerY = 138;
    const ampY = 48;

    const positioned = filtered.map((stop, idx) => {
      const span = Math.max(1, filtered.length - 1);
      const x =
        filtered.length === 1
          ? width / 2
          : padX + (idx / span) * (width - padX * 2);
      // Graceful wave rhythm alternating up & down for visual poster feel
      const y = centerY + (idx % 2 === 0 ? -ampY * 0.78 : ampY * 0.78);
      return { ...stop, x, y };
    });

    const fullPath = buildSmoothRibbonPath(positioned);
    return { stops: positioned, width, height, fullPath };
  }, [allRibbonStops, ribbonDayFilter]);

  // Keep selected stop valid when filter changes
  const activeRibbonStop = useMemo(() => {
    return (
      ribbonGeometry.stops.find((s) => s.key === selectedStopKey) ||
      ribbonGeometry.stops[0] ||
      null
    );
  }, [ribbonGeometry.stops, selectedStopKey]);

  // Animate travel beacon smoothly along the ribbon curve via direct SVG transform (no React setState in rAF/effect)
  useEffect(() => {
    const el = pathRef.current;
    const beacon = beaconRef.current;
    if (!el || !beacon || ribbonGeometry.stops.length < 2) return;

    const totalLen = el.getTotalLength();
    if (totalLen <= 0) return;

    const updateBeacon = (progress: number) => {
      const pt = el.getPointAtLength(totalLen * progress);
      beacon.setAttribute('transform', `translate(${pt.x}, ${pt.y})`);
    };

    updateBeacon(progressRef.current);

    if (!isPlaying) return;

    let rafId = 0;
    let lastTs = performance.now();
    const durationMs = Math.max(6000, ribbonGeometry.stops.length * 1450);

    const tick = (now: number) => {
      const dt = Math.min(80, now - lastTs);
      lastTs = now;
      progressRef.current = (progressRef.current + dt / durationMs) % 1;
      updateBeacon(progressRef.current);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, ribbonGeometry]);

  const totalEstHours = useMemo(
    () => Number(daySummaries.reduce((sum, d) => sum + d.estHours, 0).toFixed(1)),
    [daySummaries]
  );

  // Count distinct transport legs for infographic summary
  const legBreakdown = useMemo(() => {
    const counts = { road: 0, sea: 0, cable: 0 };
    allRibbonStops.forEach((s, i) => {
      if (i === 0) return;
      counts[s.legMode] += 1;
    });
    return counts;
  }, [allRibbonStops]);

  const activeDayPlan = tour.itinerary.find((d) => d.day === activeDayTab) || tour.itinerary[0];
  const activeDayColor = getTourDayColor(activeDayPlan?.day || 1);

  return (
    <div
      className="fixed inset-0 z-[1000] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${t.infographic.title}: ${tour.name}`}
    >
      <div
        className="w-full max-w-6xl max-h-[93vh] bg-[#FAFBFD] rounded-2xl shadow-2xl overflow-y-auto border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Minimal Sticky Top Navigation Bar */}
        <div className="sticky top-0 z-30 flex items-center justify-between gap-4 px-5 sm:px-7 py-3 bg-white/95 backdrop-blur-xs border-b border-slate-200/80">
          <div className="min-w-0 flex items-center gap-2.5 text-xs text-slate-600">
            <span className="font-semibold text-[#E1674C] shrink-0">{t.infographic.title}</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="truncate font-medium text-slate-900">{tour.name}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleFavorite}
              aria-label={isFavorite ? t.infographic.unsaveTour : t.infographic.saveTour}
              className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                isFavorite
                  ? 'bg-[#E1674C] border-[#E1674C] text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
              }`}
            >
              <Heart className="w-4 h-4" fill={isFavorite ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.nav.close}
              className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 1. EDITORIAL BOARDING-PASS POSTER HERO */}
        <div className="px-4 sm:px-7 pt-5 sm:pt-7">
          <div className="rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-xs">
            {/* Poster Artwork Header */}
            <div className="relative min-h-[260px] sm:min-h-[300px] bg-[#0B2233] flex flex-col justify-end overflow-hidden">
              <EditorialImage
                src={tour.image}
                alt={tour.name}
                className="absolute inset-0 w-full h-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#081926]/95 via-[#0B2233]/55 to-[#0B2233]/25" />

              <div className="relative z-10 p-6 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
                <div className="lg:col-span-8 space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-sky-100/90 font-medium">
                    <span>{tour.duration_label}</span>
                    <span aria-hidden="true" className="opacity-50">·</span>
                    <span>{tour.regions.map((r) => regionMetaMap[r]?.name || r).join(' / ')}</span>
                    <span aria-hidden="true" className="opacity-50">·</span>
                    <span>{tour.experience_types.join(' · ')}</span>
                  </div>
                  <h2
                    className="font-editorial text-3xl sm:text-5xl text-white leading-[1.08] tracking-wide"
                    style={{ textWrap: 'balance' }}
                  >
                    {tour.name}
                  </h2>
                  <p className="text-sm text-slate-100/90 leading-relaxed max-w-2xl">
                    {tour.overview}
                  </p>
                </div>

                {/* Stylized Compass Stamp */}
                <div className="lg:col-span-4 flex lg:justify-end">
                  <div className="inline-flex items-center gap-3.5 text-white/90">
                    <div className="text-right">
                      <div className="text-[11px] text-sky-200/85">{t.infographic.tourCode}</div>
                      <div className="font-editorial text-xl tracking-wider text-white">
                        PQ · {String(tour.duration_days).padStart(2, '0')}D
                      </div>
                      <div className="text-[11px] text-white/75 tabular-nums">
                        {t.infographic.tourCodeSummary(
                          formatStopsCount(allRibbonStops.length, lang),
                          formatHours(totalEstHours, lang)
                        )}
                      </div>
                    </div>
                    <div className="w-12 h-12 rounded-full border border-white/30 bg-white/10 backdrop-blur-xs flex items-center justify-center shrink-0">
                      <Compass className="w-6 h-6 text-[#FFCC00]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Ticket Perforation Divider */}
            <div className="relative h-5 bg-white flex items-center">
              <div className="w-5 h-5 rounded-full bg-[#FAFBFD] border-r border-slate-200 -ml-2.5 shrink-0" />
              <div className="flex-1 border-t-2 border-dashed border-slate-200 mx-2" />
              <div className="w-5 h-5 rounded-full bg-[#FAFBFD] border-l border-slate-200 -mr-2.5 shrink-0" />
            </div>

            {/* Boarding-Pass 4-Metric Strip */}
            <div className="px-6 sm:px-9 pb-6 pt-1 grid grid-cols-2 lg:grid-cols-4 gap-5 divide-y-0 lg:divide-x divide-slate-200">
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#E1674C] mt-1 shrink-0" />
                <div>
                  <div className="text-[11px] text-slate-500">{t.infographic.durationKpi}</div>
                  <div className="font-editorial text-2xl text-slate-900 tabular-nums mt-0.5 leading-none">
                    {formatDays(tour.duration_days, lang)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    ~{formatHours(totalEstHours, lang)}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 lg:pl-5">
                <Route className="w-4 h-4 text-[#24A4D3] mt-1 shrink-0" />
                <div>
                  <div className="text-[11px] text-slate-500">{t.infographic.totalDistanceKpi}</div>
                  <div className="font-editorial text-2xl text-slate-900 tabular-nums mt-0.5 leading-none">
                    ~{formatKm(stats.totalDistanceKm, lang, 0)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    {t.infographic.avgPerDay(
                      formatKm(Math.round(stats.totalDistanceKm / Math.max(1, tour.duration_days)), lang, 0)
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 lg:pl-5">
                <MapPin className="w-4 h-4 text-[#42AE85] mt-1 shrink-0" />
                <div>
                  <div className="text-[11px] text-slate-500">{t.infographic.totalStopsKpi}</div>
                  <div className="font-editorial text-2xl text-slate-900 tabular-nums mt-0.5 leading-none">
                    {formatStopsCount(allRibbonStops.length, lang)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    {t.infographic.stopsEachDay(String(stats.stopsPerDayAvg))}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 lg:pl-5">
                <Sparkles className="w-4 h-4 text-amber-500 mt-1 shrink-0" />
                <div>
                  <div className="text-[11px] text-slate-500">{t.infographic.paceKpi}</div>
                  <div className="font-editorial text-2xl text-slate-900 mt-0.5 leading-none">
                    {localizePaceLabel(stats.paceLevel, lang)}
                  </div>
                  <div className="flex items-center gap-1 mt-1.5" aria-hidden="true">
                    {[1, 2, 3].map((lvl) => (
                      <span
                        key={lvl}
                        className={`h-1.5 w-6 rounded-full ${
                          lvl <= stats.paceLevel ? 'bg-[#42AE85]' : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Numbered Editorial Highlights Strip + Main Modes */}
            {(tour.highlights.length > 0 || tour.transport_modes.length > 0) && (
              <div className="border-t border-slate-100 bg-slate-50/70 px-6 sm:px-9 py-4 space-y-3.5">
                {tour.highlights.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-2.5">
                    {tour.highlights.map((hl, idx) => (
                      <div key={idx} className="flex items-baseline gap-2.5 text-xs text-slate-700 leading-relaxed">
                        <span className="font-editorial text-sm text-[#E1674C] tabular-nums shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span>{hl}</span>
                      </div>
                    ))}
                  </div>
                )}

                {tour.transport_modes.length > 0 && (
                  <div className="pt-3 border-t border-slate-200/70 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
                    <span className="text-slate-400">{t.infographic.mainModes}</span>
                    {tour.transport_modes.map((tm) => {
                      const ModeGlyph = parseModeIcon(tm);
                      return (
                        <span key={tm} className="inline-flex items-center gap-1.5 text-slate-800 font-medium">
                          <ModeGlyph className="w-3.5 h-3.5 text-slate-400" />
                          <span>{tm}</span>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 sm:p-7 space-y-8">
          {/* 2. SIGNATURE NON-MAP VISUAL: ANIMATED JOURNEY RIBBON DIAGRAM */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-editorial text-2xl sm:text-3xl text-slate-900 tracking-wide">
                  {t.infographic.ribbonTitle}
                </h3>
                <p className="text-xs text-slate-600">
                  {t.infographic.ribbonSubtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => {
                      progressRef.current = 0;
                      setRibbonDayFilter(null);
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      ribbonDayFilter == null
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.infographic.fullRoute}
                  </button>
                  {tour.itinerary.map((d) => {
                    const dc = getTourDayColor(d.day);
                    const active = ribbonDayFilter === d.day;
                    return (
                      <button
                        key={d.day}
                        type="button"
                        onClick={() => {
                          progressRef.current = 0;
                          setRibbonDayFilter(d.day);
                          setActiveDayTab(d.day);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          active ? 'text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                        style={active ? { backgroundColor: dc } : undefined}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: active ? '#FFFFFF' : dc }}
                        />
                        <span>{formatDayShort(d.day, lang)}</span>
                      </button>
                    );
                  })}
                </div>

                {ribbonGeometry.stops.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? t.infographic.pause : t.infographic.playRoute}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Illustrated Poster Ribbon Canvas */}
            <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-[#F4FAFD] via-white to-[#F7FBF9] overflow-hidden">
              <div className="overflow-x-auto">
                <div
                  className="relative mx-auto"
                  style={{ width: `${ribbonGeometry.width}px`, height: `${ribbonGeometry.height}px` }}
                >
                  {/* Subtle editorial horizontal guide lines */}
                  <svg
                    width={ribbonGeometry.width}
                    height={ribbonGeometry.height}
                    viewBox={`0 0 ${ribbonGeometry.width} ${ribbonGeometry.height}`}
                    className="absolute inset-0 pointer-events-none"
                    aria-hidden="true"
                  >
                    {/* Soft horizon band */}
                    <line
                      x1="0"
                      y1={ribbonGeometry.height / 2}
                      x2={ribbonGeometry.width}
                      y2={ribbonGeometry.height / 2}
                      stroke="#E2E8F0"
                      strokeDasharray="4 6"
                      strokeWidth="1"
                    />

                    {/* Invisible master path for animated bead motion */}
                    {ribbonGeometry.fullPath && (
                      <path ref={pathRef} d={ribbonGeometry.fullPath} fill="none" stroke="none" />
                    )}

                    {/* Outer soft ribbon glow */}
                    {ribbonGeometry.fullPath && (
                      <path
                        d={ribbonGeometry.fullPath}
                        fill="none"
                        stroke="#E0F2FE"
                        strokeWidth="18"
                        strokeLinecap="round"
                      />
                    )}

                    {/* Day-colored individual curved segments */}
                    {ribbonGeometry.stops.map((stop, idx) => {
                      if (idx === 0) return null;
                      const prev = ribbonGeometry.stops[idx - 1];
                      const segD = buildSegmentPath(prev, stop);
                      const isSea = stop.legMode === 'sea';
                      const isCable = stop.legMode === 'cable';
                      return (
                        <g key={`seg_${stop.key}`}>
                          <path
                            d={segD}
                            fill="none"
                            stroke={stop.color}
                            strokeWidth={isCable ? 3.5 : 5}
                            strokeLinecap="round"
                            strokeDasharray={isSea ? '8 7' : isCable ? '3 6' : undefined}
                            strokeOpacity="0.9"
                          />
                        </g>
                      );
                    })}

                    {/* Animated travel beacon moving smoothly along the ribbon */}
                    {ribbonGeometry.stops.length >= 2 && (
                      <g
                        ref={beaconRef}
                        transform={`translate(${ribbonGeometry.stops[0].x}, ${ribbonGeometry.stops[0].y})`}
                      >
                        <circle r="11" fill="#0E2F44" opacity="0.16" />
                        <circle r="6" fill="#0E2F44" stroke="#FFFFFF" strokeWidth="2" />
                      </g>
                    )}
                  </svg>

                  {/* Leg Distance & Mode Labels Floating at Segment Midpoints */}
                  {ribbonGeometry.stops.map((stop, idx) => {
                    if (idx === 0 || stop.legKmFromPrev <= 0) return null;
                    const prev = ribbonGeometry.stops[idx - 1];
                    const midX = (prev.x + stop.x) / 2;
                    const midY = (prev.y + stop.y) / 2;
                    return (
                      <div
                        key={`leg_${stop.key}`}
                        className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/95 border border-slate-200/90 shadow-xs text-[10px] text-slate-700 whitespace-nowrap"
                        style={{ left: `${midX}px`, top: `${midY}px` }}
                      >
                        <LegIcon mode={stop.legMode} className="w-2.5 h-2.5 text-slate-500" />
                        <span className="tabular-nums font-medium">{formatKm(stop.legKmFromPrev, lang)}</span>
                      </div>
                    );
                  })}

                  {/* Interactive Photo Stamp Stop Nodes */}
                  {ribbonGeometry.stops.map((stop, idx) => {
                    const isSelected = activeRibbonStop?.key === stop.key;
                    const labelAbove = idx % 2 === 0;
                    return (
                      <button
                        key={stop.key}
                        type="button"
                        onClick={() => {
                          setSelectedStopKey(stop.key);
                          setActiveDayTab(stop.day);
                        }}
                        onMouseEnter={() => setSelectedStopKey(stop.key)}
                        style={{ left: `${stop.x}px`, top: `${stop.y}px` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer focus:outline-none"
                      >
                        <div
                          className={`relative w-16 h-16 rounded-full overflow-hidden bg-slate-200 transition-transform duration-200 ${
                            isSelected
                              ? 'scale-115 shadow-lg'
                              : 'scale-100 shadow-sm hover:scale-108'
                          }`}
                          style={{
                            border: `3.5px solid ${isSelected ? stop.color : '#FFFFFF'}`,
                            boxShadow: isSelected
                              ? `0 0 0 3px ${stop.color}33, 0 10px 24px -8px rgba(15,23,42,0.35)`
                              : '0 4px 12px -4px rgba(15,23,42,0.22)',
                          }}
                        >
                          <EditorialImage
                            src={stop.dest.images[0]}
                            alt={stop.dest.name}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        {/* Number Order Badge */}
                        <span
                          className="absolute -top-1 -right-1 w-6 h-6 rounded-full text-[10px] font-bold text-white flex items-center justify-center tabular-nums ring-2 ring-white"
                          style={{ backgroundColor: stop.color }}
                        >
                          {String(ribbonDayFilter == null ? stop.globalOrder : stop.dayOrder).padStart(
                            2,
                            '0'
                          )}
                        </span>

                        {/* Clean Unboxed Label Opposite the Curve */}
                        <div
                          className={`absolute left-1/2 -translate-x-1/2 w-[132px] text-center pointer-events-none ${
                            labelAbove ? '-top-[46px]' : 'top-[72px]'
                          }`}
                        >
                          <div
                            className={`text-[11.5px] leading-tight truncate ${
                              isSelected ? 'text-slate-900 font-semibold' : 'text-slate-700 font-medium'
                            }`}
                          >
                            {stop.shortLabel}
                          </div>
                          <div className="text-[10px] text-slate-500 tabular-nums mt-0.5">
                            {formatDayShort(stop.day, lang)} · {stop.dest.visit_duration}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Legend & Spotlight Strip for Selected Stop */}
              <div className="border-t border-slate-200/80 bg-white px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                {activeRibbonStop ? (
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                      <EditorialImage
                        src={activeRibbonStop.dest.images[0]}
                        alt={activeRibbonStop.dest.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span
                          className="font-semibold"
                          style={{ color: activeRibbonStop.color }}
                        >
                          {t.infographic.stopTag(
                            activeRibbonStop.day,
                            String(activeRibbonStop.globalOrder).padStart(2, '0')
                          )}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{regionMetaMap[activeRibbonStop.dest.region]?.name}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {activeRibbonStop.activityTime || activeRibbonStop.dest.visit_duration}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {activeRibbonStop.dest.name}
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-1">
                        {activeRibbonStop.activityText}
                      </p>
                      {activeRibbonStop.prevDest && activeRibbonStop.legSuggestions.length > 0 && (
                        <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
                          <span className="text-slate-400">
                            {t.infographic.fromPrev(
                              shortStopLabel(activeRibbonStop.prevDest.name),
                              formatKm(activeRibbonStop.legKmFromPrev, lang)
                            )}
                          </span>
                          {activeRibbonStop.legSuggestions.slice(0, 2).map((rec) => (
                            <span
                              key={rec.modeId}
                              className="inline-flex items-center gap-1 font-medium text-slate-800"
                            >
                              <SuggestionIcon item={rec} className="w-3 h-3 text-slate-500" />
                              <span>{shortModeName(localizeRecModeName(rec, lang))}</span>
                              <span className="text-slate-400 font-normal tabular-nums">
                                ~{formatMinutesShort(rec.estimatedMinutes, lang)} · {localizeShortCostLabel(rec.shortCostLabel, lang)}
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div />
                )}

                <div className="flex flex-wrap items-center gap-4 shrink-0">
                  <div className="hidden xl:flex items-center gap-3 text-[11px] text-slate-500">
                    {legBreakdown.road > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <span className="w-4 border-t-2 border-slate-500" />
                        {t.infographic.modeRoad}
                      </span>
                    )}
                    {legBreakdown.sea > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <span className="w-4 border-t-2 border-dashed border-[#24A4D3]" />
                        {t.infographic.modeSea}
                      </span>
                    )}
                    {legBreakdown.cable > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <span className="w-4 border-t-2 border-dotted border-[#E1674C]" />
                        {t.infographic.modeCable}
                      </span>
                    )}
                  </div>

                  {activeRibbonStop && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectDestination(activeRibbonStop.dest);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E1674C] hover:text-[#c9543a] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>{t.infographic.viewDestinationDetail}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* 3. DAY-BY-DAY EDITORIAL POSTCARD STORYBOARD WITH LEG TRANSPORT SUGGESTIONS */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <h3 className="font-editorial text-2xl sm:text-3xl text-slate-900 tracking-wide">
                {t.infographic.dayByDayTitle}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {tour.itinerary.map((day) => {
                  const dc = getTourDayColor(day.day);
                  const active = activeDayTab === day.day;
                  const dKm = stats.dayDistances[day.day] || 0;
                  return (
                    <button
                      key={day.day}
                      type="button"
                      onClick={() => setActiveDayTab(day.day)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                      style={active ? { backgroundColor: dc } : undefined}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: active ? '#FFFFFF' : dc }}
                      />
                      <span>{formatDayLabel(day.day, lang)}</span>
                      <span className={`tabular-nums text-[11px] ${active ? 'text-white/80' : 'text-slate-500'}`}>
                        {formatStopsCount(day.stops.length, lang)}{dKm > 0 ? ` · ~${formatKm(dKm, lang, 0)}` : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {activeDayPlan && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 space-y-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-slate-100">
                  <div>
                    <div className="text-xs font-semibold" style={{ color: activeDayColor }}>
                      {formatDayLabel(activeDayPlan.day, lang)}
                    </div>
                    <h4 className="font-editorial text-2xl text-slate-900 mt-0.5">
                      {activeDayPlan.title}
                    </h4>
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {formatStopsCount(activeDayPlan.stops.length, lang)} · ~{formatKm(stats.dayDistances[activeDayPlan.day] || 0, lang)}
                  </div>
                </div>

                {/* Vertical Editorial Timeline */}
                <div className="relative space-y-5">
                  {activeDayPlan.stops.map((sid, sIdx) => {
                    const dest = destMap[sid];
                    if (!dest) return null;
                    const prevDest = sIdx > 0 ? destMap[activeDayPlan.stops[sIdx - 1]] : null;
                    const legMode = prevDest ? getLegMode(prevDest, dest) : 'road';
                    const legKm =
                      prevDest &&
                      prevDest.latitude != null &&
                      prevDest.longitude != null &&
                      dest.latitude != null &&
                      dest.longitude != null
                        ? estimateRoadDistanceKm(
                            prevDest.latitude,
                            prevDest.longitude,
                            dest.latitude,
                            dest.longitude,
                            legMode !== 'road'
                          )
                        : 0;
                    const parsed = activeDayPlan.activities[sIdx]
                      ? extractTimePrefix(activeDayPlan.activities[sIdx])
                      : null;

                    const legSuggestions = prevDest
                      ? computeLegSuggestions(prevDest, dest, transitStops, transitRoutes)
                      : [];

                    return (
                      <div key={`${activeDayPlan.day}_${sid}_${sIdx}`} className="space-y-4">
                        {prevDest && legKm > 0 && (
                          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-3 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div className="inline-flex items-center gap-2 text-slate-700 font-medium">
                                <LegIcon mode={legMode} className="w-3.5 h-3.5 text-slate-500" />
                                <span>
                                  {t.infographic.legLabel(
                                    sIdx,
                                    sIdx + 1,
                                    legMode === 'cable'
                                      ? t.infographic.modeCable
                                      : legMode === 'sea'
                                      ? t.infographic.modeSea
                                      : t.infographic.modeRoad
                                  )}
                                </span>
                                <span aria-hidden="true" className="text-slate-300">·</span>
                                <span className="tabular-nums font-semibold text-slate-900">
                                  ~{formatKm(legKm, lang)}
                                </span>
                              </div>
                              <span className="text-[11px] text-slate-500">
                                {t.infographic.legTransportHeading}
                              </span>
                            </div>

                            {legSuggestions.length > 0 && (
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                                {legSuggestions.map((rec, rIdx) => (
                                  <div
                                    key={`${rec.modeId}_${rIdx}`}
                                    className="rounded-lg bg-white border border-slate-200/85 px-3 py-2.5 space-y-1"
                                  >
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span style={{ color: rec.color }} className="shrink-0">
                                        <SuggestionIcon item={rec} className="w-3.5 h-3.5" />
                                      </span>
                                      <span
                                        className="text-xs font-semibold text-slate-900 truncate"
                                        title={localizeRecModeName(rec, lang)}
                                      >
                                        {shortModeName(localizeRecModeName(rec, lang))}
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-slate-600 tabular-nums">
                                      <strong className="text-slate-900">~{formatMinutes(rec.estimatedMinutes, lang)}</strong>
                                      <span aria-hidden="true"> · </span>
                                      <span>{localizeShortCostLabel(rec.shortCostLabel, lang)}</span>
                                    </div>
                                    {rec.routeNames.length > 0 && (
                                      <div className="text-[10.5px] text-slate-500 truncate">
                                        {rec.group === 'bus'
                                          ? t.infographic.routePrefix(rec.routeNames.join(', '))
                                          : localizeRecRouteName(rec.routeNames[0], lang)}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        <div
                          onClick={() => {
                            onClose();
                            onSelectDestination(dest);
                          }}
                          className="group rounded-2xl border border-slate-200 bg-slate-50/45 hover:bg-white hover:border-slate-300 transition-all overflow-hidden cursor-pointer flex flex-col sm:flex-row items-stretch"
                        >
                          <div className="relative w-full sm:w-48 h-40 sm:h-auto shrink-0 bg-slate-200 overflow-hidden">
                            <EditorialImage
                              src={dest.images[0]}
                              alt={dest.name}
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                            />
                            <span
                              className="absolute top-3 left-3 w-7 h-7 rounded-full text-white text-xs font-bold tabular-nums flex items-center justify-center ring-2 ring-white/90"
                              style={{ backgroundColor: activeDayColor }}
                            >
                              {String(sIdx + 1).padStart(2, '0')}
                            </span>
                          </div>

                          <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                <span
                                  className="font-semibold tabular-nums"
                                  style={{ color: activeDayColor }}
                                >
                                  {parsed?.time || dest.visit_duration}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{regionMetaMap[dest.region]?.name}</span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">~{dest.visit_duration}</span>
                              </div>
                              <h5 className="text-base sm:text-lg font-semibold text-slate-900 group-hover:text-[#E1674C] transition-colors leading-snug">
                                {dest.name}
                              </h5>
                              <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed max-w-2xl">
                                {parsed?.text || dest.short_summary}
                              </p>
                            </div>
                            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E1674C] group-hover:gap-2 transition-all">
                              <span>{t.infographic.viewPlaceInfo}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Day transport tip footer */}
                <div className="rounded-xl bg-[#F4F8FB] border border-sky-100 px-4 py-3.5 flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
                  <Bus className="w-4 h-4 text-[#24A4D3] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900">{t.infographic.transportNoteLabel} </strong>
                    {activeDayPlan.transport_note}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Subtle Price Footnote */}
          {tour.price_note && (
            <div className="pt-2 border-t border-slate-200 flex items-center gap-2 text-xs text-slate-500">
              <Ticket className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{tour.price_note}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
