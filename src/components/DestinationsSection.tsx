import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  Clock,
  Columns2,
  Heart,
  List,
  Map as MapIcon,
  Route,
  Search,
  SlidersHorizontal,
  Ticket,
  X,
} from 'lucide-react';
import type { CategoriesDataset, Destination, RegionId } from '@/src/types/travel';
import { useI18n } from '@/src/i18n/context';
import { formatStopsCount } from '@/src/i18n/format';
import { EditorialImage } from './EditorialImage';
import { PhuQuocMap } from './PhuQuocMap';

interface DestinationsSectionProps {
  destinations: Destination[];
  categories: CategoriesDataset;
  favoriteIds: string[];
  onToggleFavorite: (id: string) => void;
  onSelectDestination: (dest: Destination) => void;
  onAddToItinerary: (dest: Destination) => void;
  initialRegion?: RegionId | 'all';
}

export const DestinationsSection: React.FC<DestinationsSectionProps> = ({
  destinations,
  categories,
  favoriteIds,
  onToggleFavorite,
  onSelectDestination,
  onAddToItinerary,
  initialRegion = 'all',
}) => {
  const { lang, t } = useI18n();
  const POPULARITY_LABEL: Record<Destination['popularity'], string> = {
    signature: t.destinations.popularitySignature,
    popular: t.destinations.popularityPopular,
    hidden_gem: t.destinations.popularityHiddenGem,
  };
  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState<RegionId | 'all'>(initialRegion);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [popularityFilter, setPopularityFilter] = useState<string>('all');
  const [sortDuration, setSortDuration] = useState<'default' | 'asc' | 'desc'>('default');
  const [viewMode, setViewMode] = useState<'lookbook' | 'list' | 'map'>('lookbook');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [routeCompareIds, setRouteCompareIds] = useState<string[]>([]);
  const [activeLookbookId, setActiveLookbookId] = useState<string | null>(
    destinations[0]?.id || null
  );
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  const regionMap = useMemo(
    () => Object.fromEntries(categories.regions.map((r) => [r.id, r.name])),
    [categories.regions]
  );
  const catMap = useMemo(
    () => Object.fromEntries(categories.destination_categories.map((c) => [c.id, c])),
    [categories.destination_categories]
  );

  const signatureCount = useMemo(
    () => destinations.filter((d) => d.popularity === 'signature').length,
    [destinations]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = destinations.filter((d) => {
      if (regionFilter !== 'all' && d.region !== regionFilter) return false;
      if (categoryFilter !== 'all' && d.category !== categoryFilter) return false;
      if (popularityFilter !== 'all' && d.popularity !== popularityFilter) return false;
      if (q && !d.name.toLowerCase().includes(q) && !d.short_summary.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    if (sortDuration === 'asc') {
      list = [...list].sort((a, b) => a.visit_duration_hours - b.visit_duration_hours);
    } else if (sortDuration === 'desc') {
      list = [...list].sort((a, b) => b.visit_duration_hours - a.visit_duration_hours);
    }
    return list;
  }, [destinations, search, regionFilter, categoryFilter, popularityFilter, sortDuration]);

  const hasActiveFilters =
    search.trim() !== '' ||
    regionFilter !== 'all' ||
    categoryFilter !== 'all' ||
    popularityFilter !== 'all' ||
    sortDuration !== 'default';

  const advancedFilterCount =
    (categoryFilter !== 'all' ? 1 : 0) +
    (popularityFilter !== 'all' ? 1 : 0) +
    (sortDuration !== 'default' ? 1 : 0);

  const resetAllFilters = () => {
    setSearch('');
    setRegionFilter('all');
    setCategoryFilter('all');
    setPopularityFilter('all');
    setSortDuration('default');
  };

  const toggleRoutePin = (id: string) => {
    setRouteCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 6 ? [...prev, id] : prev
    );
  };

  const activeLookbookDest =
    filtered.find((d) => d.id === activeLookbookId) || filtered[0] || null;
  const lookbookImages =
    activeLookbookDest && activeLookbookDest.images.length > 0
      ? activeLookbookDest.images
      : [];
  const safePhotoIdx =
    activePhotoIdx >= 0 && activePhotoIdx < lookbookImages.length ? activePhotoIdx : 0;

  const selectLookbookDest = (id: string) => {
    if (id !== activeLookbookId) {
      setActiveLookbookId(id);
      setActivePhotoIdx(0);
    }
  };

  // Group filtered destinations by geographic island region for the map route-distance selector
  const routeGroupsByRegion = useMemo(() => {
    return categories.regions
      .map((region) => ({
        region,
        items: filtered.filter((d) => d.region === region.id),
      }))
      .filter((g) => g.items.length > 0);
  }, [categories.regions, filtered]);

  return (
    <div className="space-y-10">
      {/* 1. Editorial Header (No chunky form box) */}
      <header className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#E1674C]">
              {t.destinations.eyebrow}
            </p>
            <h2
              className="font-editorial text-4xl md:text-5xl font-semibold text-slate-900 tracking-tight leading-[1.08]"
              style={{ textWrap: 'balance' }}
            >
              {t.destinations.title}
            </h2>
            <p className="text-sm md:text-[15px] text-slate-600 leading-relaxed max-w-xl">
              {t.destinations.subtitle}
            </p>
          </div>

          {/* Minimal Inline Editorial Stats */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600 shrink-0 pb-1">
            <div>
              <span className="font-mono-data text-2xl font-semibold text-slate-900 tabular-nums">
                {String(destinations.length).padStart(2, '0')}
              </span>
              <span className="ml-1.5 text-xs text-slate-500">{t.destinations.statDestinations}</span>
            </div>
            <span className="h-5 w-px bg-slate-200 hidden sm:inline-block" aria-hidden="true" />
            <div>
              <span className="font-mono-data text-2xl font-semibold text-slate-900 tabular-nums">
                0{categories.regions.length}
              </span>
              <span className="ml-1.5 text-xs text-slate-500">{t.destinations.statRegions}</span>
            </div>
            <span className="h-5 w-px bg-slate-200 hidden sm:inline-block" aria-hidden="true" />
            <div>
              <span className="font-mono-data text-2xl font-semibold text-slate-900 tabular-nums">
                {String(signatureCount).padStart(2, '0')}
              </span>
              <span className="ml-1.5 text-xs text-slate-500">{t.destinations.statSignatures}</span>
            </div>
            {favoriteIds.length > 0 && (
              <>
                <span className="h-5 w-px bg-slate-200 hidden sm:inline-block" aria-hidden="true" />
                <div>
                  <span className="font-mono-data text-2xl font-semibold text-[#E1674C] tabular-nums">
                    {String(favoriteIds.length).padStart(2, '0')}
                  </span>
                  <span className="ml-1.5 text-xs text-slate-500">{t.destinations.statSaved}</span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* 2. Sleek Two-Row Open-Air Navigation & Discovery Bar */}
        <div className="space-y-3.5 border-t border-b border-slate-200 py-3.5">
          {/* Row 1: Region Underline Tabs + View Mode Switcher */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
            <div className="flex items-center gap-5 overflow-x-auto pb-1 lg:pb-0">
              <button
                type="button"
                onClick={() => setRegionFilter('all')}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  regionFilter === 'all'
                    ? 'text-slate-900'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <span>{t.destinations.allIsland}</span>
                <span className="ml-1 font-mono-data text-[11px] text-slate-400">
                  {destinations.length}
                </span>
                {regionFilter === 'all' && (
                  <span className="absolute left-0 right-0 -bottom-1 h-[2px] bg-[#E1674C]" />
                )}
              </button>

              {categories.regions.map((r) => {
                const count = destinations.filter((d) => d.region === r.id).length;
                const active = regionFilter === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRegionFilter(r.id)}
                    className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active ? 'text-slate-900' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <span>{r.name}</span>
                    <span className="ml-1 font-mono-data text-[11px] text-slate-400">
                      {count}
                    </span>
                    {active && (
                      <span className="absolute left-0 right-0 -bottom-1 h-[2px] bg-[#E1674C]" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* View Mode Switcher */}
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200 overflow-x-auto max-w-full shrink-0 self-start lg:self-auto">
              {[
                { id: 'lookbook', label: t.destinations.viewLookbook, icon: Columns2 },
                { id: 'list', label: t.destinations.viewList, icon: List },
                { id: 'map', label: t.destinations.viewMap, icon: MapIcon },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = viewMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setViewMode(tab.id as 'lookbook' | 'list' | 'map')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 2: Instant Category Discovery Filters + Minimal Search + Extra Filters */}
          <div className="pt-3 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {t.destinations.allCategories}
              </button>
              {categories.destination_categories.map((c) => {
                const active = categoryFilter === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategoryFilter(active ? 'all' : c.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="relative flex-1 sm:flex-none sm:w-56">
                <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t.destinations.searchPlaceholder}
                  className="w-full pl-8 pr-7 py-1.5 text-sm bg-transparent border-b border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label={t.destinations.clearKeyword}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowAdvancedFilters((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showAdvancedFilters || popularityFilter !== 'all' || sortDuration !== 'default'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>
                  {t.destinations.moreFilters}
                  {(popularityFilter !== 'all' ? 1 : 0) + (sortDuration !== 'default' ? 1 : 0) > 0
                    ? ` (${
                        (popularityFilter !== 'all' ? 1 : 0) +
                        (sortDuration !== 'default' ? 1 : 0)
                      })`
                    : ''}
                </span>
              </button>
            </div>
          </div>

          {/* Expandable Minimal Filter Drawer */}
          {showAdvancedFilters && (
            <div className="pt-3 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <label className="inline-flex items-center gap-2 text-xs text-slate-600">
                  <span className="font-medium text-slate-900">{t.destinations.popularityLabel}</span>
                  <select
                    value={popularityFilter}
                    onChange={(e) => setPopularityFilter(e.target.value)}
                    className="bg-transparent border-b border-slate-300 py-1 pr-2 text-xs text-slate-800 focus:outline-none focus:border-slate-900 cursor-pointer"
                  >
                    <option value="all">{t.destinations.popularityAll}</option>
                    <option value="signature">{t.destinations.popularitySignature}</option>
                    <option value="popular">{t.destinations.popularityPopular}</option>
                    <option value="hidden_gem">{t.destinations.popularityHiddenGem}</option>
                  </select>
                </label>

                <button
                  type="button"
                  onClick={() =>
                    setSortDuration((prev) =>
                      prev === 'default' ? 'asc' : prev === 'asc' ? 'desc' : 'default'
                    )
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-[#E1674C] cursor-pointer whitespace-nowrap"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  <span>
                    {t.destinations.durationSortLabel}{' '}
                    {sortDuration === 'default'
                      ? t.destinations.sortDefault
                      : sortDuration === 'asc'
                      ? t.destinations.sortAsc
                      : t.destinations.sortDesc}
                  </span>
                </button>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-medium text-[#E1674C] hover:underline self-start md:self-auto cursor-pointer whitespace-nowrap"
                >
                  {t.destinations.resetFilters}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Subtle results line & map route hint */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 -mt-2">
          <span>
            {t.destinations.showingCount(
              filtered.length,
              regionFilter !== 'all' ? regionMap[regionFilter] : undefined
            )}
            {hasActiveFilters && !showAdvancedFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="ml-3 text-[#E1674C] hover:underline font-medium cursor-pointer"
              >
                {t.destinations.clearFilters}
              </button>
            )}
          </span>

          {viewMode === 'map' && (
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <Route className="w-3.5 h-3.5 text-[#E1674C]" />
                {t.destinations.mapRouteHint(routeCompareIds.length)}
              </span>
              {routeCompareIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setRouteCompareIds([])}
                  className="text-[#E1674C] hover:underline font-medium cursor-pointer"
                >
                  {t.destinations.clearRoute}
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {/* 3. Main Content Display */}
      {filtered.length === 0 ? (
        <div className="py-20 text-center space-y-4 border border-dashed border-slate-200 rounded-2xl">
          <p className="font-editorial text-xl text-slate-900">
            {t.destinations.emptyTitle}
          </p>
          <p className="text-sm text-slate-500">
            {t.destinations.emptyDesc}
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="px-5 py-2.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {t.destinations.viewAllBtn(destinations.length)}
          </button>
        </div>
      ) : viewMode === 'lookbook' && activeLookbookDest ? (
        /* Modern Sunlit Split-Screen Exhibition Lookbook */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Right/Top on mobile: Sticky Large-Format Gallery Showcase */}
          <div className="lg:col-span-7 lg:order-2 lg:sticky lg:top-24">
            <article className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="relative h-[300px] sm:h-[380px] lg:h-[430px] bg-slate-100 overflow-hidden">
                <EditorialImage
                  src={lookbookImages[safePhotoIdx] || activeLookbookDest.images[0]}
                  alt={activeLookbookDest.name}
                  className="w-full h-full object-cover transition-transform duration-500 ease-out"
                />
                <button
                  type="button"
                  onClick={() => onToggleFavorite(activeLookbookDest.id)}
                  aria-label={
                    favoriteIds.includes(activeLookbookDest.id)
                      ? t.destinations.removeFavorite
                      : t.destinations.saveFavorite
                  }
                  className={`absolute top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                    favoriteIds.includes(activeLookbookDest.id)
                      ? 'bg-[#E1674C] text-white'
                      : 'bg-white/92 text-slate-900 hover:bg-white'
                  }`}
                >
                  <Heart
                    className="w-4 h-4"
                    fill={
                      favoriteIds.includes(activeLookbookDest.id) ? 'currentColor' : 'none'
                    }
                  />
                </button>
              </div>

              {/* Multi-photo thumbnail strip (when destination has 2+ real images) */}
              {lookbookImages.length > 1 && (
                <div className="px-6 pt-4 flex items-center gap-2.5 overflow-x-auto">
                  {lookbookImages.map((imgUrl, pIdx) => {
                    const isCurrent = pIdx === safePhotoIdx;
                    return (
                      <button
                        key={`${activeLookbookDest.id}_img_${pIdx}`}
                        type="button"
                        onClick={() => setActivePhotoIdx(pIdx)}
                        aria-label={t.destinations.viewPhoto(pIdx + 1)}
                        className={`relative w-20 h-14 rounded-lg overflow-hidden shrink-0 transition-opacity cursor-pointer ${
                          isCurrent
                            ? 'ring-2 ring-slate-900 opacity-100'
                            : 'opacity-55 hover:opacity-90'
                        }`}
                      >
                        <EditorialImage
                          src={imgUrl}
                          alt={`${activeLookbookDest.name} ${pIdx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                  <span className="ml-auto font-mono-data text-[11px] text-slate-400 tabular-nums shrink-0 pl-2">
                    {String(safePhotoIdx + 1).padStart(2, '0')} /{' '}
                    {String(lookbookImages.length).padStart(2, '0')}
                  </span>
                </div>
              )}

              {/* Spacious Exhibition Details */}
              <div className="p-6 lg:p-8 space-y-6">
                <div className="space-y-2.5">
                  <div className="text-xs font-medium text-slate-500">
                    <span
                      style={{ color: catMap[activeLookbookDest.category]?.color }}
                      className="font-semibold"
                    >
                      {catMap[activeLookbookDest.category]?.name}
                    </span>
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span>{regionMap[activeLookbookDest.region]}</span>
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span>{POPULARITY_LABEL[activeLookbookDest.popularity]}</span>
                  </div>

                  <h3
                    className="font-editorial text-3xl lg:text-[2.15rem] font-semibold text-slate-900 leading-[1.15] tracking-tight"
                    style={{ textWrap: 'balance' }}
                  >
                    {activeLookbookDest.name}
                  </h3>

                  <p className="text-sm md:text-[15px] text-slate-600 leading-relaxed">
                    {activeLookbookDest.short_summary}
                  </p>
                </div>

                {/* Curated Key Highlights */}
                {activeLookbookDest.highlights.length > 0 && (
                  <ul className="space-y-2 pt-4 border-t border-slate-100">
                    {activeLookbookDest.highlights.slice(0, 3).map((hl, hIdx) => (
                      <li
                        key={hIdx}
                        className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed"
                      >
                        <span className="font-mono-data text-[11px] text-[#E1674C] pt-0.5 tabular-nums shrink-0">
                          0{hIdx + 1}
                        </span>
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Clean 3-Column Tabular Quick Facts */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 border-t border-slate-200 text-xs">
                  <div>
                    <div className="text-slate-400 mb-1">{t.destinations.suggestedDuration}</div>
                    <div className="font-semibold text-slate-900 font-mono-data inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {activeLookbookDest.visit_duration}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 mb-1">{t.destinations.openingHours}</div>
                    <div className="font-medium text-slate-800 line-clamp-2">
                      {activeLookbookDest.opening_hours}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 mb-1">{t.destinations.referenceTicket}</div>
                    <div className="font-medium text-slate-800 inline-flex items-start gap-1.5">
                      <Ticket className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">
                        {activeLookbookDest.ticket_price || t.destinations.freeOrByExperience}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Primary Actions */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onSelectDestination(activeLookbookDest)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>{t.destinations.viewProfile}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          </div>

          {/* Left: Scrollable Editorial Directory Stream */}
          <div className="lg:col-span-5 lg:order-1 divide-y divide-slate-200 border-t border-b border-slate-200">
            {filtered.map((dest, idx) => {
              const isActive = dest.id === activeLookbookDest.id;
              const isFav = favoriteIds.includes(dest.id);
              const cat = catMap[dest.category];

              return (
                <button
                  key={dest.id}
                  type="button"
                  onMouseEnter={() => selectLookbookDest(dest.id)}
                  onFocus={() => selectLookbookDest(dest.id)}
                  onClick={() => {
                    selectLookbookDest(dest.id);
                    if (window.innerWidth < 1024) {
                      onSelectDestination(dest);
                    }
                  }}
                  className={`w-full py-4 px-3 -mx-0 text-left flex items-center gap-4 transition-colors cursor-pointer rounded-lg ${
                    isActive ? 'bg-slate-100/85' : 'hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`font-mono-data text-xs tabular-nums w-6 shrink-0 ${
                      isActive ? 'text-[#E1674C] font-semibold' : 'text-slate-400'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>

                  <div className="w-20 h-15 rounded-lg overflow-hidden shrink-0 bg-slate-100">
                    <EditorialImage
                      src={dest.images[0]}
                      alt={dest.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-[11px] text-slate-500 truncate">
                      <span>{regionMap[dest.region]}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span style={{ color: cat?.color }}>{cat?.name}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="font-mono-data tabular-nums">{dest.visit_duration}</span>
                    </div>
                    <div
                      className={`font-editorial text-lg font-semibold leading-snug truncate transition-colors ${
                        isActive ? 'text-slate-950' : 'text-slate-800'
                      }`}
                    >
                      {dest.name}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isFav && (
                      <Heart
                        className="w-3.5 h-3.5 text-[#E1674C]"
                        fill="currentColor"
                        aria-hidden="true"
                      />
                    )}
                    <ArrowRight
                      className={`w-4 h-4 transition-transform ${
                        isActive
                          ? 'text-slate-900 translate-x-0.5'
                          : 'text-slate-300'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : viewMode === 'map' ? (
        <div className="space-y-5">
          <PhuQuocMap
            mode="explore"
            destinations={filtered}
            categories={categories}
            selectedRegion={regionFilter}
            routeCompareIds={routeCompareIds}
            heightClass="h-[580px]"
            onSelectDestination={onSelectDestination}
            onAddToItinerary={onAddToItinerary}
          />
          <div className="pt-4 border-t border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-800">
                {t.destinations.mapSelect2Plus}
              </div>
              {routeCompareIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setRouteCompareIds([])}
                  className="text-xs font-medium text-[#E1674C] hover:underline cursor-pointer"
                >
                  {t.destinations.clearSelection(routeCompareIds.length)}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {routeGroupsByRegion.map(({ region, items }) => (
                <div
                  key={region.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200/80">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: region.color }}
                      />
                      <span>{region.name}</span>
                    </span>
                    <span className="font-mono-data text-[11px] text-slate-400">
                      {formatStopsCount(items.length, lang)}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {items.map((d) => {
                      const selected = routeCompareIds.includes(d.id);
                      const orderNum = routeCompareIds.indexOf(d.id) + 1;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => toggleRoutePin(d.id)}
                          className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer text-left ${
                            selected
                              ? 'bg-[#E1674C] text-white border-[#E1674C]'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          {selected ? `${orderNum}. ${d.name}` : `+ ${d.name}`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : viewMode === 'list' ? (
        /* Refined Editorial Monograph Index (No outer boxy border!) */
        <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
          {filtered.map((dest, idx) => {
            const isFav = favoriteIds.includes(dest.id);
            const cat = catMap[dest.category];
            return (
              <div
                key={dest.id}
                className="group py-5 flex flex-col md:flex-row md:items-center justify-between gap-5 transition-colors"
              >
                <div
                  className="flex items-start gap-5 flex-1 min-w-0 cursor-pointer"
                  onClick={() => onSelectDestination(dest)}
                >
                  <span className="font-mono-data text-sm text-slate-400 tabular-nums pt-1 hidden sm:inline-block w-7 shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>

                  <div className="w-32 h-22 sm:w-40 sm:h-26 rounded-xl overflow-hidden shrink-0 bg-slate-100">
                    <EditorialImage
                      src={dest.images[0]}
                      alt={dest.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  </div>

                  <div className="min-w-0 space-y-1.5 flex-1">
                    <div className="text-xs text-slate-500">
                      <span>{regionMap[dest.region]}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span style={{ color: cat?.color }} className="font-medium">
                        {cat?.name}
                      </span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{POPULARITY_LABEL[dest.popularity]}</span>
                    </div>
                    <h3 className="font-editorial text-xl font-semibold text-slate-900 group-hover:text-[#E1674C] transition-colors leading-snug">
                      {dest.name}
                    </h3>
                    <p className="text-sm text-slate-600 line-clamp-2 max-w-2xl leading-relaxed">
                      {dest.short_summary}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-4 shrink-0 pl-0 sm:pl-12 md:pl-0">
                  <div className="text-xs text-slate-500 font-mono-data tabular-nums inline-flex items-center gap-1 whitespace-nowrap">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {dest.visit_duration}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(dest.id)}
                      aria-label={isFav ? t.destinations.removeFavorite : t.destinations.saveFavorite}
                      className={`p-2 rounded-full border transition-colors cursor-pointer ${
                        isFav
                          ? 'bg-[#E1674C]/10 border-[#E1674C] text-[#E1674C]'
                          : 'border-slate-200 text-slate-500 hover:border-slate-400 hover:text-slate-900'
                      }`}
                    >
                      <Heart className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectDestination(dest)}
                      className="px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {t.destinations.detailsShort}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
};
