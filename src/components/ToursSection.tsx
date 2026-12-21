import React, { useEffect, useMemo, useState } from 'react';
import {
  Anchor,
  ArrowRight,
  Bus,
  CableCar,
  Car,
  Heart,
  Navigation,
  Route,
} from 'lucide-react';
import type {
  CategoriesDataset,
  Destination,
  RegionId,
  Tour,
  TransitRoute,
  TransitStop,
} from '@/src/types/travel';
import { useI18n } from '@/src/i18n/context';
import {
  formatDayShort,
  formatKm,
  formatStopsCount,
  localizePaceLabel,
} from '@/src/i18n/format';
import { estimateRoadDistanceKm } from '@/src/utils/geo';
import { EditorialImage } from './EditorialImage';
import {
  getTourDayColor,
  IllustratedIslandRouteCanvas,
  type RouteCanvasStop,
} from './IllustratedIslandRouteCanvas';
import {
  TourRouteInfographicModal,
  type TourInfographicStats,
} from './TourRouteInfographicModal';

interface ToursSectionProps {
  tours: Tour[];
  destinations: Destination[];
  categories: CategoriesDataset;
  transitStops?: TransitStop[];
  transitRoutes?: TransitRoute[];
  favoriteTourIds: string[];
  onToggleFavoriteTour: (id: string) => void;
  onCustomizeTourInPlanner: (tour: Tour) => void;
  onSelectDestination: (dest: Destination) => void;
  selectedTourFromExternal?: Tour | null;
  onClearExternalTour?: () => void;
}

interface TourCardStats extends TourInfographicStats {
  canvasStops: RouteCanvasStop[];
}

function parseModeIcon(label: string) {
  const low = label.toLowerCase();
  if (low.includes('cano') || low.includes('tàu')) return Anchor;
  if (low.includes('cáp treo')) return CableCar;
  if (low.includes('vinbus') || low.includes('buýt')) return Bus;
  if (low.includes('xe máy')) return Navigation;
  return Car;
}

function shortTourStopName(name: string): string {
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

function buildTourCanvasStops(
  tour: Tour,
  destMap: Record<string, Destination>
): RouteCanvasStop[] {
  const result: RouteCanvasStop[] = [];
  tour.itinerary.forEach((day) => {
    const color = getTourDayColor(day.day);
    day.stops.forEach((sid) => {
      const dest = destMap[sid];
      if (!dest) return;
      result.push({
        id: dest.id,
        label: dest.name,
        shortLabel: shortTourStopName(dest.name),
        latitude: dest.latitude,
        longitude: dest.longitude,
        day: day.day,
        color,
        isSea: dest.region === 'an_thoi',
        isCable: dest.id === 'dest_hon_thom',
        image: dest.images[0],
      });
    });
  });
  return result;
}

function computeTourStats(
  tour: Tour,
  destMap: Record<string, Destination>,
  regionMetaMap: Record<string, { name: string; color: string }>
): TourCardStats {
  let totalDistanceKm = 0;
  const dayDistances: Record<number, number> = {};

  tour.itinerary.forEach((day) => {
    let dayDist = 0;
    for (let i = 1; i < day.stops.length; i++) {
      const a = destMap[day.stops[i - 1]];
      const b = destMap[day.stops[i]];
      if (
        a &&
        b &&
        a.latitude != null &&
        a.longitude != null &&
        b.latitude != null &&
        b.longitude != null
      ) {
        const isSea =
          a.region === 'an_thoi' ||
          b.region === 'an_thoi' ||
          a.id === 'dest_hon_thom' ||
          b.id === 'dest_hon_thom';
        dayDist += estimateRoadDistanceKm(a.latitude, a.longitude, b.latitude, b.longitude, isSea);
      }
    }
    dayDistances[day.day] = Number(dayDist.toFixed(1));
    totalDistanceKm += dayDist;
  });

  const orderedDestinations = tour.destination_ids
    .map((id) => destMap[id])
    .filter((d): d is Destination => Boolean(d));

  const counts = new Map<RegionId, number>();
  orderedDestinations.forEach((d) => {
    counts.set(d.region, (counts.get(d.region) || 0) + 1);
  });

  const totalStops = orderedDestinations.length || 1;
  const regionShares = Array.from(counts.entries())
    .map(([regionId, count]) => ({
      regionId,
      name: regionMetaMap[regionId]?.name || regionId,
      color: regionMetaMap[regionId]?.color || '#64748B',
      count,
      pct: Math.round((count / totalStops) * 100),
    }))
    .sort((a, b) => b.count - a.count);

  const stopsPerDayAvg = orderedDestinations.length / Math.max(1, tour.duration_days);
  const paceLevel: 1 | 2 | 3 = stopsPerDayAvg <= 2.7 ? 1 : stopsPerDayAvg <= 3.7 ? 2 : 3;
  const paceLabel = paceLevel === 1 ? 'Thư thái' : paceLevel === 2 ? 'Cân đối' : 'Khám phá dày';

  return {
    totalDistanceKm: Number(totalDistanceKm.toFixed(0)),
    dayDistances,
    stopsPerDayAvg: Number(stopsPerDayAvg.toFixed(1)),
    paceLabel,
    paceLevel,
    regionShares,
    orderedDestinations,
    canvasStops: buildTourCanvasStops(tour, destMap),
  };
}

export const ToursSection: React.FC<ToursSectionProps> = ({
  tours,
  destinations,
  categories,
  transitStops = [],
  transitRoutes = [],
  favoriteTourIds,
  onToggleFavoriteTour,
  onSelectDestination,
  selectedTourFromExternal,
  onClearExternalTour,
}) => {
  const { lang, t } = useI18n();
  const [durationFilter, setDurationFilter] = useState<'all' | '1' | '2' | '3' | '4' | '5'>('all');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [experienceFilter, setExperienceFilter] = useState<string>('all');
  const [activeTour, setActiveTour] = useState<Tour | null>(null);
  const [cardActiveDayByTour, setCardActiveDayByTour] = useState<Record<string, number | null>>({});
  const [hoveredNodeByTour, setHoveredNodeByTour] = useState<Record<string, string>>({});

  useEffect(() => {
    setExperienceFilter('all');
  }, [lang]);

  const effectiveTour = selectedTourFromExternal || activeTour;

  const destMap = useMemo(
    () => Object.fromEntries(destinations.map((d) => [d.id, d])),
    [destinations]
  );

  const regionMetaMap = useMemo(
    () =>
      Object.fromEntries(
        categories.regions.map((r) => [r.id, { name: r.name, color: r.color }])
      ),
    [categories.regions]
  );

  const allExperiences = useMemo(() => {
    const set = new Set<string>();
    tours.forEach((t) => t.experience_types.forEach((e) => set.add(e)));
    return Array.from(set);
  }, [tours]);

  const filteredTours = useMemo(() => {
    return tours.filter((t) => {
      if (durationFilter !== 'all' && t.duration_days !== Number(durationFilter)) return false;
      if (regionFilter !== 'all' && !t.regions.includes(regionFilter as never)) return false;
      if (experienceFilter !== 'all' && !t.experience_types.includes(experienceFilter)) return false;
      return true;
    });
  }, [tours, durationFilter, regionFilter, experienceFilter]);

  const tourStatsMap = useMemo(() => {
    const map: Record<string, TourCardStats> = {};
    tours.forEach((t) => {
      map[t.id] = computeTourStats(t, destMap, regionMetaMap);
    });
    return map;
  }, [tours, destMap, regionMetaMap]);

  const openTourDetail = (tour: Tour) => {
    setActiveTour(tour);
  };

  const closeTourDetail = () => {
    setActiveTour(null);
    onClearExternalTour?.();
  };

  const effectiveStats = effectiveTour ? tourStatsMap[effectiveTour.id] : null;

  return (
    <div className="space-y-8">
      {/* Open-Air Editorial Header */}
      <header className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <h2
              className="font-editorial text-4xl md:text-5xl font-semibold text-slate-900 tracking-tight leading-[1.12]"
              style={{ textWrap: 'balance' }}
            >
              {t.tours.title}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
              {t.tours.subtitle}
            </p>
          </div>
        </div>

        {/* Sleek Open-Air Filter Bar */}
        <div className="border-t border-b border-slate-200 py-3.5 flex flex-wrap items-center gap-4">
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            aria-label={t.tours.filterRegionAria}
            className="bg-transparent border-b border-slate-300 py-1.5 pr-3 text-xs font-medium text-slate-800 focus:outline-none focus:border-slate-900 cursor-pointer"
          >
            <option value="all">{t.tours.allRegions}</option>
            {categories.regions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>

          <select
            value={experienceFilter}
            onChange={(e) => setExperienceFilter(e.target.value)}
            aria-label={t.tours.filterExperienceAria}
            className="bg-transparent border-b border-slate-300 py-1.5 pr-3 text-xs font-medium text-slate-800 focus:outline-none focus:border-slate-900 cursor-pointer"
          >
            <option value="all">{t.tours.allExperiences}</option>
            {allExperiences.map((exp) => (
              <option key={exp} value={exp}>
                {exp}
              </option>
            ))}
          </select>

          <select
            value={durationFilter}
            onChange={(e) =>
              setDurationFilter(e.target.value as 'all' | '1' | '2' | '3' | '4' | '5')
            }
            aria-label={t.tours.filterDurationAria}
            className="bg-transparent border-b border-slate-300 py-1.5 pr-3 text-xs font-medium text-slate-800 focus:outline-none focus:border-slate-900 cursor-pointer"
          >
            <option value="all">{t.tours.allDurations}</option>
            <option value="1">{t.tours.durationDay}</option>
            <option value="2">{t.tours.duration2d1n}</option>
            <option value="3">{t.tours.duration3d2n}</option>
            <option value="4">{t.tours.duration4d3n}</option>
            <option value="5">{t.tours.duration5d4n}</option>
          </select>
        </div>
      </header>

      {/* ILLUSTRATED ROUTE POSTER TOUR CARDS */}
      {filteredTours.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-14 text-center space-y-2.5">
          <h3 className="font-editorial text-xl text-slate-900">
            {durationFilter === '2'
              ? t.tours.empty2d1nTitle
              : t.tours.emptyGenericTitle}
          </h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {durationFilter === '2'
              ? t.tours.empty2d1nDesc
              : t.tours.emptyGenericDesc}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                setDurationFilter('all');
                setRegionFilter('all');
                setExperienceFilter('all');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#E1674C] text-white hover:bg-[#c9543a] transition-colors cursor-pointer"
            >
              <span>{t.tours.viewAllTours}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {filteredTours.map((tour, tIdx) => {
          const stats = tourStatsMap[tour.id];
          const isFav = favoriteTourIds.includes(tour.id);
          const activeDayFilter = cardActiveDayByTour[tour.id] ?? null;
          const activeNodeId =
            hoveredNodeByTour[tour.id] || stats.orderedDestinations[0]?.id || '';
          const activeNode =
            stats.orderedDestinations.find((d) => d.id === activeNodeId) ||
            stats.orderedDestinations[0];

          return (
            <article
              key={tour.id}
              className="group bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-colors shadow-xs"
            >
              <div>
                {/* Top Split Poster: Scenic Photo (Left) + Live Illustrated Phu Quoc Island Map (Right) */}
                <div className="grid grid-cols-1 md:grid-cols-12 border-b border-slate-200">
                  {/* Cover Photo Half */}
                  <div
                    className="md:col-span-6 relative h-56 md:h-[300px] bg-slate-900 overflow-hidden cursor-pointer"
                    onClick={() => openTourDetail(tour)}
                  >
                    <EditorialImage
                      src={tour.image}
                      alt={tour.name}
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-slate-950/15 pointer-events-none" />

                    <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                      <span className="font-mono-data text-[11px] font-semibold text-white/95 bg-slate-950/50 backdrop-blur-xs px-2.5 py-1 rounded-md tabular-nums">
                        0{tIdx + 1} · {tour.duration_label}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavoriteTour(tour.id);
                        }}
                        aria-label={t.tours.saveFavoriteTour}
                        className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                          isFav
                            ? 'bg-[#E1674C] text-white'
                            : 'bg-white/92 text-slate-900 hover:bg-white'
                        }`}
                      >
                        <Heart className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                    </div>

                    <div className="absolute inset-x-0 bottom-0 p-4 text-white space-y-1.5">
                      <div className="text-[10.5px] font-medium text-white/85">
                        {tour.experience_types.join(' · ')}
                      </div>
                      <h3
                        className="font-editorial text-xl sm:text-2xl font-semibold text-white leading-snug tracking-tight"
                        style={{ textWrap: 'balance' }}
                      >
                        {tour.name}
                      </h3>
                    </div>
                  </div>

                  {/* Live Illustrated Phu Quoc Full-Route Atlas Half */}
                  <div className="md:col-span-6 relative h-64 md:h-[300px] border-t md:border-t-0 md:border-l border-slate-200">
                    <IllustratedIslandRouteCanvas
                      mode="tour"
                      stops={stats.canvasStops}
                      activeDay={activeDayFilter}
                      activeStopId={activeNodeId}
                      onSelectStopId={(id) =>
                        setHoveredNodeByTour((prev) => ({ ...prev, [tour.id]: id }))
                      }
                      isPlaying
                      showLabels={stats.canvasStops.length <= 8 || activeDayFilter != null}
                      compact={false}
                      className="w-full h-full"
                    />

                    {/* Day Filter Pills Overlay inside Map Footer */}
                    {tour.duration_days > 1 ? (
                      <div className="absolute bottom-2.5 inset-x-2.5 flex items-center gap-1 overflow-x-auto pb-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            setCardActiveDayByTour((prev) => ({ ...prev, [tour.id]: null }))
                          }
                          className={`px-2 py-1 text-[10px] font-semibold rounded-md backdrop-blur-xs transition-colors cursor-pointer shrink-0 ${
                            activeDayFilter == null
                              ? 'bg-slate-900 text-white shadow-xs'
                              : 'bg-white/85 text-slate-800 hover:bg-white'
                          }`}
                        >
                          {t.tours.fullRoute}
                        </button>
                        {tour.itinerary.map((day) => {
                          const dColor = getTourDayColor(day.day);
                          const isDayActive = activeDayFilter === day.day;
                          return (
                            <button
                              key={day.day}
                              type="button"
                              onClick={() =>
                                setCardActiveDayByTour((prev) => ({
                                  ...prev,
                                  [tour.id]: day.day,
                                }))
                              }
                              className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded-md backdrop-blur-xs transition-colors cursor-pointer shrink-0 ${
                                isDayActive
                                  ? 'text-white shadow-xs'
                                  : 'bg-white/85 text-slate-800 hover:bg-white'
                              }`}
                              style={isDayActive ? { backgroundColor: dColor } : undefined}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: isDayActive ? '#FFFFFF' : dColor }}
                              />
                              <span>{formatDayShort(day.day, lang)}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="pointer-events-none absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-md bg-slate-950/65 text-white text-[10px] font-mono-data font-semibold backdrop-blur-xs">
                        {t.tours.fullRoute} ~{formatKm(stats.totalDistanceKm, lang, 0)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Infographic Metrics & Interactive Stop Chain Body */}
                <div className="p-5 space-y-4">
                  {/* 3 Visual KPI Stat Cells */}
                  <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-xl bg-slate-50 border border-slate-200/80 py-2.5">
                    <div className="px-3 text-center">
                      <div className="text-[10.5px] text-slate-500">{t.tours.totalDistanceLabel}</div>
                      <div className="font-mono-data text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                        ~{formatKm(stats.totalDistanceKm, lang, 0)}
                      </div>
                    </div>
                    <div className="px-3 text-center">
                      <div className="text-[10.5px] text-slate-500">{t.tours.stopsLabel}</div>
                      <div className="font-mono-data text-base font-semibold text-[#E1674C] tabular-nums mt-0.5">
                        {formatStopsCount(stats.orderedDestinations.length, lang)}
                      </div>
                    </div>
                    <div className="px-3 text-center flex flex-col items-center">
                      <div className="text-[10.5px] text-slate-500">{t.tours.paceLabel}</div>
                      <div className="mt-1 flex items-center gap-1" aria-label={localizePaceLabel(stats.paceLevel, lang)}>
                        {[1, 2, 3].map((lvl) => (
                          <span
                            key={lvl}
                            className={`h-1.5 w-3.5 rounded-sm ${
                              lvl <= stats.paceLevel ? 'bg-[#42AE85]' : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="text-[10.5px] font-semibold text-slate-700 mt-0.5">
                        {localizePaceLabel(stats.paceLevel, lang)}
                      </div>
                    </div>
                  </div>

                  {/* Proportional Island Zone Bar */}
                  <div className="space-y-1.5">
                    <div className="h-2.5 rounded-full overflow-hidden flex bg-slate-100">
                      {stats.regionShares.map((rs) => (
                        <div
                          key={rs.regionId}
                          style={{ width: `${rs.pct}%`, backgroundColor: rs.color }}
                          title={`${rs.name}: ${formatStopsCount(rs.count, lang)} (${rs.pct}%)`}
                          className="h-full first:rounded-l-full last:rounded-r-full transition-all"
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
                      {stats.regionShares.map((rs) => (
                        <span key={rs.regionId} className="inline-flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: rs.color }}
                          />
                          <span>
                            {rs.name}{' '}
                            <strong className="font-mono-data text-slate-900 tabular-nums">
                              {rs.pct}%
                            </strong>
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Interactive Visual Stop-Node Strip synced to Island Map */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
                        <Route className="w-3.5 h-3.5 text-[#E1674C]" />
                        {t.tours.tapToLocate}
                      </span>
                      <span className="font-mono-data text-slate-400">
                        {t.tours.stopsPerDay(String(stats.stopsPerDayAvg))}
                      </span>
                    </div>

                    <div className="overflow-x-auto pb-1">
                      <div className="flex items-center min-w-max gap-1.5">
                        {stats.canvasStops
                          .filter((s) => activeDayFilter == null || s.day === activeDayFilter)
                          .map((cStop, idx, arr) => {
                            const isSelected = activeNode?.id === cStop.id;
                            return (
                              <React.Fragment key={`${cStop.id}_${idx}`}>
                                <button
                                  type="button"
                                  onMouseEnter={() =>
                                    setHoveredNodeByTour((prev) => ({ ...prev, [tour.id]: cStop.id }))
                                  }
                                  onFocus={() =>
                                    setHoveredNodeByTour((prev) => ({ ...prev, [tour.id]: cStop.id }))
                                  }
                                  onClick={() =>
                                    setHoveredNodeByTour((prev) => ({ ...prev, [tour.id]: cStop.id }))
                                  }
                                  className={`flex flex-col items-center gap-1 px-1 py-1 rounded-xl transition-colors cursor-pointer shrink-0 ${
                                    isSelected ? 'bg-slate-100' : 'hover:bg-slate-50'
                                  }`}
                                >
                                  <div
                                    className={`relative w-10 h-10 rounded-full overflow-hidden transition-transform ${
                                      isSelected ? 'scale-105 ring-2 ring-offset-1' : 'opacity-85'
                                    }`}
                                    style={
                                      isSelected
                                        ? ({ '--tw-ring-color': cStop.color || '#E1674C' } as React.CSSProperties)
                                        : undefined
                                    }
                                  >
                                    {cStop.image && (
                                      <EditorialImage
                                        src={cStop.image}
                                        alt={cStop.label}
                                        className="w-full h-full object-cover"
                                      />
                                    )}
                                    <span
                                      className="absolute bottom-0 right-0 w-4 h-4 rounded-full text-[8.5px] font-bold text-white flex items-center justify-center ring-1 ring-white"
                                      style={{ backgroundColor: cStop.color || '#E1674C' }}
                                    >
                                      {idx + 1}
                                    </span>
                                  </div>
                                  <span
                                    className={`text-[10px] max-w-[64px] truncate ${
                                      isSelected ? 'text-slate-900 font-semibold' : 'text-slate-500'
                                    }`}
                                  >
                                    {cStop.shortLabel}
                                  </span>
                                </button>

                                {idx < arr.length - 1 && (
                                  <span
                                    className="w-3 h-px border-t border-dashed border-slate-300 shrink-0 mb-4"
                                    aria-hidden="true"
                                  />
                                )}
                              </React.Fragment>
                            );
                          })}
                      </div>
                    </div>

                    {activeNode && (
                      <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">
                            {activeNode.name}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {regionMetaMap[activeNode.region]?.name} ·{' '}
                            <span className="font-mono-data">{activeNode.visit_duration}</span> ·{' '}
                            {activeNode.short_summary}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectDestination(activeNode)}
                          className="text-[11px] font-semibold text-[#E1674C] hover:underline shrink-0 whitespace-nowrap cursor-pointer"
                        >
                          {t.tours.viewStop}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Compact Transport Icon Strip */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 border-t border-slate-100 text-[11.5px] text-slate-600">
                    {tour.transport_modes.map((tm) => {
                      const ModeGlyph = parseModeIcon(tm);
                      return (
                        <span key={tm} className="inline-flex items-center gap-1.5">
                          <ModeGlyph className="w-3.5 h-3.5 text-slate-400" />
                          <span>{tm}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Action Footer */}
              <div className="px-5 py-3.5 bg-slate-50/75 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => openTourDetail(tour)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-[#E1674C] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{t.tours.openFullInfographic}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
      )}

      {/* CREATIVE MAP-FREE FULL-ROUTE INFOGRAPHIC MODAL */}
      {effectiveTour && effectiveStats && (
        <TourRouteInfographicModal
          tour={effectiveTour}
          stats={effectiveStats}
          destMap={destMap}
          regionMetaMap={regionMetaMap}
          transitStops={transitStops}
          transitRoutes={transitRoutes}
          isFavorite={favoriteTourIds.includes(effectiveTour.id)}
          onToggleFavorite={() => onToggleFavoriteTour(effectiveTour.id)}
          onClose={closeTourDetail}
          onSelectDestination={onSelectDestination}
        />
      )}
    </div>
  );
};
