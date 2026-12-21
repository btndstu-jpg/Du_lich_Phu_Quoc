import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Globe, Menu, Search, X } from 'lucide-react';
import { dataRepository } from '@/src/services/dataRepository';
import { storageService } from '@/src/services/storageService';
import { LanguageProvider, useI18n } from '@/src/i18n/context';
import { LANGUAGE_OPTIONS } from '@/src/i18n/types';
import type {
  AppView,
  Article,
  Destination,
  RegionId,
  Tour,
  TransitStop,
  TransportationMode,
  UserItinerary,
} from '@/src/types/travel';
import {
  analyzeDayScheduleWarnings,
  computeNextStartTime,
  decodeItineraryFromQuery,
  recalculateTimelineStops,
  snapDurationHours,
  suggestTransportBetween,
} from '@/src/utils/plannerEngine';
import { DestinationDetailModal } from './components/DestinationDetailModal';
import { DestinationsSection } from './components/DestinationsSection';
import { EditorialImage } from './components/EditorialImage';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { HomeEditorialPage } from './components/HomeEditorialPage';
import { OceanWaveFooter } from './components/OceanWaveFooter';
import { SmartTravelPlanner } from './components/SmartTravelPlanner';
import { ToursSection } from './components/ToursSection';
import { TransportationSection } from './components/TransportationSection';

const DEFAULT_DRAFT: UserItinerary = {
  id: 'draft_current',
  title: 'Hành trình Phú Quốc của tôi',
  daysCount: 3,
  startDate: '2026-12-24',
  originStopId: 'stop_airport',
  group: 'couple',
  budget: 'moderate',
  styles: ['island', 'food'],
  includeHotelLeisure: true,
  stops: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}

function AppContent() {
  const {
    lang,
    setLang,
    option,
    t,
    localizeCategories,
    localizeDestinations,
    localizeTours,
    localizeTransportModes,
    localizeTransitRoutes,
    localizeTransitStops,
    localizeArticles,
  } = useI18n();

  const rawCategories = useMemo(() => dataRepository.getCategories(), []);
  const rawDestinations = useMemo(() => dataRepository.getDestinations(), []);
  const rawTours = useMemo(() => dataRepository.getTours(), []);
  const rawTransportModes = useMemo(() => dataRepository.getTransportationModes(), []);
  const rawTransitRoutes = useMemo(() => dataRepository.getTransitRoutes(), []);
  const rawTransitStops = useMemo(() => dataRepository.getTransitStops(), []);
  const rawArticles = useMemo(() => dataRepository.getArticles(), []);
  const sampleItineraries = useMemo(() => dataRepository.getSampleItineraries(), []);

  const categories = useMemo(() => localizeCategories(rawCategories), [localizeCategories, rawCategories]);
  const destinations = useMemo(() => localizeDestinations(rawDestinations), [localizeDestinations, rawDestinations]);
  const tours = useMemo(() => localizeTours(rawTours), [localizeTours, rawTours]);
  const transportModes = useMemo(() => localizeTransportModes(rawTransportModes), [localizeTransportModes, rawTransportModes]);
  const transitRoutes = useMemo(() => localizeTransitRoutes(rawTransitRoutes), [localizeTransitRoutes, rawTransitRoutes]);
  const transitStops = useMemo(() => localizeTransitStops(rawTransitStops), [localizeTransitStops, rawTransitStops]);
  const articles = useMemo(() => localizeArticles(rawArticles), [localizeArticles, rawArticles]);

  const [view, setView] = useState<AppView>('home');
  const [regionPreselect, setRegionPreselect] = useState<RegionId | 'all'>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);

  const [selectedDestinationId, setSelectedDestinationId] = useState<string | null>(null);
  const [selectedTourExternalId, setSelectedTourExternalId] = useState<string | null>(null);
  const [selectedTransportExternalId, setSelectedTransportExternalId] = useState<string | null>(null);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const selectedDestination = useMemo(
    () => (selectedDestinationId ? destinations.find((d) => d.id === selectedDestinationId) || null : null),
    [destinations, selectedDestinationId]
  );
  const selectedTourExternal = useMemo(
    () => (selectedTourExternalId ? tours.find((tr) => tr.id === selectedTourExternalId) || null : null),
    [tours, selectedTourExternalId]
  );
  const selectedTransportExternal = useMemo(
    () =>
      selectedTransportExternalId
        ? transportModes.find((m) => m.id === selectedTransportExternalId) || null
        : null,
    [transportModes, selectedTransportExternalId]
  );
  const selectedArticle = useMemo(
    () => (selectedArticleId ? articles.find((a) => a.id === selectedArticleId) || null : null),
    [articles, selectedArticleId]
  );

  const setSelectedDestination = (d: Destination | null) => setSelectedDestinationId(d ? d.id : null);
  const setSelectedTourExternal = (tr: Tour | null) => setSelectedTourExternalId(tr ? tr.id : null);
  const setSelectedTransportExternal = (m: TransportationMode | null) =>
    setSelectedTransportExternalId(m ? m.id : null);
  const setSelectedArticle = (a: Article | null) => setSelectedArticleId(a ? a.id : null);

  const [favoriteDestinationIds, setFavoriteDestinationIds] = useState<string[]>(() =>
    storageService.getFavoriteDestinations()
  );
  const [wishlistDestinationIds, setWishlistDestinationIds] = useState<string[]>(() =>
    storageService.getWishlistDestinations()
  );
  const [favoriteTourIds, setFavoriteTourIds] = useState<string[]>(() =>
    storageService.getFavoriteTours()
  );
  const [savedItineraries, setSavedItineraries] = useState<UserItinerary[]>(() =>
    storageService.getSavedItineraries()
  );
  const [activeItinerary, setActiveItinerary] = useState<UserItinerary>(() => {
    const params = new URLSearchParams(window.location.search);
    const tripParam = params.get('trip');
    if (tripParam) {
      const decoded = decodeItineraryFromQuery(tripParam);
      if (decoded) return decoded;
    }
    const draft = storageService.getActiveDraft();
    if (draft) {
      const seenPerDay = new Set<string>();
      const needsRecalc = draft.stops.some((s) => {
        const key = `${s.day}_${s.startTime}`;
        if (s.day > draft.daysCount || seenPerDay.has(key)) return true;
        seenPerDay.add(key);
        return false;
      });
      if (needsRecalc) {
        const originStop = rawTransitStops.find((s) => s.id === draft.originStopId);
        return {
          ...draft,
          stops: recalculateTimelineStops(draft.stops, draft.daysCount, rawDestinations, originStop),
        };
      }
      const needsDurationSnap = draft.stops.some(
        (s) => s.durationHours !== snapDurationHours(s.durationHours)
      );
      if (needsDurationSnap) {
        return {
          ...draft,
          stops: draft.stops.map((s) => ({
            ...s,
            durationHours: snapDurationHours(s.durationHours),
          })),
        };
      }
      return draft;
    }
    return sampleItineraries[0] || DEFAULT_DRAFT;
  });

  // Switch to planner immediately if shared ?trip= link was opened
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('trip')) {
      setView('planner');
    }
  }, []);

  // Keyboard shortcut Ctrl/Cmd+K for global search + Escape to close language dropdown
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setLangMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Close language dropdown on outside click
  useEffect(() => {
    if (!langMenuOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [langMenuOpen]);

  const notify = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2800);
  };

  const navigateTo = (nextView: AppView, region?: RegionId) => {
    setRegionPreselect(region || 'all');
    setView(nextView);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleFavoriteDestination = (id: string) => {
    setFavoriteDestinationIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      storageService.setFavoriteDestinations(next);
      return next;
    });
  };

  const handleToggleWishlistDestination = (id: string) => {
    setWishlistDestinationIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      storageService.setWishlistDestinations(next);
      return next;
    });
  };

  const handleToggleFavoriteTour = (id: string) => {
    setFavoriteTourIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      storageService.setFavoriteTours(next);
      return next;
    });
  };

  const handleChangeItinerary = (next: UserItinerary) => {
    setActiveItinerary(next);
    storageService.setActiveDraft(next);
  };

  const handleSaveItinerary = (trip: UserItinerary) => {
    const tripToSave: UserItinerary = {
      ...trip,
      id: trip.id.startsWith('draft_') ? `trip_${Date.now()}` : trip.id,
      updatedAt: new Date().toISOString(),
    };
    setActiveItinerary(tripToSave);
    storageService.setActiveDraft(tripToSave);

    setSavedItineraries((prev) => {
      const exists = prev.some((p) => p.id === tripToSave.id);
      const next = exists
        ? prev.map((p) => (p.id === tripToSave.id ? tripToSave : p))
        : [tripToSave, ...prev];
      storageService.setSavedItineraries(next);
      return next;
    });
  };

  const handleDeleteItinerary = (id: string) => {
    setSavedItineraries((prev) => {
      const next = prev.filter((tr) => tr.id !== id);
      storageService.setSavedItineraries(next);
      return next;
    });
  };

  const handleAddToItinerary = (dest: Destination) => {
    if (activeItinerary.stops.some((s) => s.destinationId === dest.id)) {
      notify(t.toast.alreadyInTrip(dest.name));
      return;
    }
    const destMap = Object.fromEntries(destinations.map((d) => [d.id, d]));
    const originStop = transitStops.find((s) => s.id === activeItinerary.originStopId);
    const candidateDays = Array.from(
      new Set([
        ...activeItinerary.stops
          .filter((s) => destMap[s.destinationId]?.region === dest.region)
          .map((s) => s.day),
        ...Array.from({ length: activeItinerary.daysCount }, (_, i) => i + 1).filter(
          (d) => !activeItinerary.stops.some((s) => s.day === d)
        ),
        ...Array.from({ length: activeItinerary.daysCount }, (_, i) => i + 1),
      ])
    ).filter((d) => d >= 1 && d <= activeItinerary.daysCount);

    let targetDay = candidateDays[0] || 1;
    let fitsCleanly = false;

    for (const dayCandidate of candidateDays) {
      const testSim = recalculateTimelineStops(
        [
          ...activeItinerary.stops,
          {
            uid: `test_${dest.id}`,
            destinationId: dest.id,
            day: dayCandidate,
            startTime: '08:00',
            durationHours: snapDurationHours(dest.visit_duration_hours || 2),
            transportFromPrev: '',
            notes: '',
          },
        ],
        activeItinerary.daysCount,
        destinations,
        originStop
      );
      const daySimStops = testSim.filter((s) => s.day === dayCandidate);
      if (analyzeDayScheduleWarnings(dayCandidate, daySimStops, destMap).overflowStopUids.length === 0) {
        targetDay = dayCandidate;
        fitsCleanly = true;
        break;
      }
    }

    const dayStops = activeItinerary.stops
      .filter((s) => s.day === targetDay)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    const lastStop = dayStops[dayStops.length - 1];
    const prevDest = lastStop ? destMap[lastStop.destinationId] : null;

    const nextStops = recalculateTimelineStops(
      [
        ...activeItinerary.stops,
        {
          uid: `stop_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          destinationId: dest.id,
          day: targetDay,
          startTime: computeNextStartTime(dayStops, dest, destMap),
          durationHours: snapDurationHours(dest.visit_duration_hours || 2),
          transportFromPrev: suggestTransportBetween(prevDest || null, dest, originStop),
          notes: dest.highlights[0] || '',
        },
      ],
      activeItinerary.daysCount,
      destinations,
      originStop
    );

    const nextTrip: UserItinerary = {
      ...activeItinerary,
      stops: nextStops,
      updatedAt: new Date().toISOString(),
    };
    handleChangeItinerary(nextTrip);
    notify(
      fitsCleanly
        ? t.toast.addedToDay(dest.name, targetDay)
        : t.toast.addedOverflow(dest.name, targetDay)
    );
  };

  const handleCustomizeTourInPlanner = (tour: Tour) => {
    const destMap = Object.fromEntries(destinations.map((d) => [d.id, d]));
    const originStop = transitStops.find((s) => s.id === 'stop_airport');
    const rawStops = tour.itinerary.flatMap((dayPlan) =>
      dayPlan.stops
        .map((destId) => {
          const d = destMap[destId];
          if (!d) return null;
          return {
            uid: `tour_${dayPlan.day}_${destId}_${Math.random().toString(36).slice(2, 6)}`,
            destinationId: destId,
            day: dayPlan.day,
            startTime: '08:30',
            durationHours: snapDurationHours(d.visit_duration_hours || 2),
            transportFromPrev: '',
            notes: d.highlights[0] || '',
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x))
    );

    const stops = recalculateTimelineStops(rawStops, tour.duration_days, destinations, originStop);

    handleChangeItinerary({
      id: `trip_${Date.now()}`,
      title: tour.name,
      daysCount: tour.duration_days,
      startDate: activeItinerary.startDate || '2026-12-24',
      originStopId: 'stop_airport',
      group: activeItinerary.group,
      budget: activeItinerary.budget,
      styles: activeItinerary.styles,
      includeHotelLeisure: activeItinerary.includeHotelLeisure ?? true,
      stops,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    navigateTo('planner');
    notify(t.toast.loadedTour(tour.name));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD] text-slate-900 selection:bg-[#E1674C]/20">
      {/* Top Bar: Clean 3-Zone Contract */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="font-editorial text-lg md:text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.brandTitle}
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            {(
              [
                ['home', t.nav.home],
                ['destinations', t.nav.destinations],
                ['tours', t.nav.tours],
                ['transport', t.nav.transport],
              ] as [AppView, string][]
            ).map(([key, label]) => {
              const active = view === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => navigateTo(key)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-slate-900 border-[#E1674C] font-semibold'
                      : 'border-transparent hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 7-Language Dropdown Switcher + Mobile toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div ref={langMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setLangMenuOpen((v) => !v)}
                aria-haspopup="listbox"
                aria-expanded={langMenuOpen}
                aria-label={t.nav.selectLanguage}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  langMenuOpen
                    ? 'border-[#E1674C] bg-[#FFF5F2] text-slate-900'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <Globe className="w-3.5 h-3.5 text-[#E1674C] shrink-0" aria-hidden="true" />
                <span>{option.shortLabel}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                    langMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {langMenuOpen && (
                <div
                  role="listbox"
                  aria-label={t.nav.selectLanguage}
                  className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-200 bg-white shadow-xl py-1.5 z-50"
                >
                  {LANGUAGE_OPTIONS.map((opt) => {
                    const isSelected = opt.code === lang;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setLang(opt.code);
                          setLangMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#FFF5F2] text-[#E1674C] font-semibold'
                            : 'text-slate-700 hover:bg-slate-50 font-medium'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`inline-flex items-center justify-center w-6 h-5 rounded text-[10px] font-bold tracking-tight shrink-0 ${
                              isSelected
                                ? 'bg-[#E1674C] text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {opt.shortLabel}
                          </span>
                          <span className="truncate">{opt.nativeName}</span>
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#E1674C] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={t.nav.openMenu}
              className="md:hidden p-2 rounded-lg border border-slate-200 text-slate-700 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-slate-200 px-4 py-3 space-y-1">
            {(
              [
                ['home', t.nav.home],
                ['destinations', t.nav.destinations],
                ['tours', t.nav.tours],
                ['transport', t.nav.transport],
              ] as [AppView, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => navigateTo(key)}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                  view === key ? 'bg-[#E1674C]/10 text-[#E1674C] font-semibold' : 'text-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setSearchOpen(true);
              }}
              className="flex items-center gap-2 w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>{t.nav.searchAll}</span>
            </button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-4">
        {view === 'home' && (
          <HomeEditorialPage
            destinations={destinations}
            tours={tours}
            categories={categories}
            transportModes={transportModes}
            transitRoutes={transitRoutes}
            transitStops={transitStops}
            favoriteDestinationIds={favoriteDestinationIds}
            onNavigate={navigateTo}
            onSelectDestination={setSelectedDestination}
            onSelectTransportMode={(m) => {
              setSelectedTransportExternal(m);
              navigateTo('transport');
            }}
            onAddToItinerary={handleAddToItinerary}
            onToggleFavoriteDestination={handleToggleFavoriteDestination}
            onSelectTour={(tr) => {
              setSelectedTourExternal(tr);
              navigateTo('tours');
            }}
            onCustomizeTour={handleCustomizeTourInPlanner}
            onOpenSearch={() => setSearchOpen(true)}
          />
        )}

        {view === 'destinations' && (
          <DestinationsSection
            destinations={destinations}
            categories={categories}
            favoriteIds={favoriteDestinationIds}
            onToggleFavorite={handleToggleFavoriteDestination}
            onSelectDestination={setSelectedDestination}
            onAddToItinerary={handleAddToItinerary}
            initialRegion={regionPreselect}
          />
        )}

        {view === 'tours' && (
          <ToursSection
            tours={tours}
            destinations={destinations}
            categories={categories}
            transitStops={transitStops}
            transitRoutes={transitRoutes}
            favoriteTourIds={favoriteTourIds}
            onToggleFavoriteTour={handleToggleFavoriteTour}
            onCustomizeTourInPlanner={handleCustomizeTourInPlanner}
            onSelectDestination={setSelectedDestination}
            selectedTourFromExternal={selectedTourExternal}
            onClearExternalTour={() => setSelectedTourExternal(null)}
          />
        )}

        {view === 'transport' && (
          <TransportationSection
            transportModes={transportModes}
            transitRoutes={transitRoutes}
            transitStops={transitStops}
            destinations={destinations}
            categories={categories}
            onSelectDestination={setSelectedDestination}
            selectedModeExternal={selectedTransportExternal}
            onClearExternalMode={() => setSelectedTransportExternal(null)}
          />
        )}

        {view === 'planner' && (
          <SmartTravelPlanner
            itinerary={activeItinerary}
            onChangeItinerary={handleChangeItinerary}
            onSaveItinerary={handleSaveItinerary}
            savedItineraries={savedItineraries}
            onDeleteSavedItinerary={handleDeleteItinerary}
            destinations={destinations}
            categories={categories}
            transitStops={transitStops}
            sampleItineraries={sampleItineraries}
            onSelectDestination={setSelectedDestination}
          />
        )}
      </main>

      {/* FOOTER – Watercolor Ocean Waves & Typography */}
      <OceanWaveFooter />

      {/* Modals & Toast */}
      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        destinations={destinations}
        tours={tours}
        transportModes={transportModes}
        stops={transitStops}
        articles={articles}
        onSelectDestination={(d) => setSelectedDestination(d)}
        onSelectTour={(tr) => {
          setSelectedTourExternal(tr);
          navigateTo('tours');
        }}
        onSelectTransport={(m) => {
          setSelectedTransportExternal(m);
          navigateTo('transport');
        }}
        onSelectStop={(_s: TransitStop) => {
          navigateTo('transport');
        }}
        onSelectArticle={(a) => setSelectedArticle(a)}
      />

      <DestinationDetailModal
        destination={selectedDestination}
        allDestinations={destinations}
        categories={categories}
        tours={tours}
        transportModes={transportModes}
        transitStops={transitStops}
        transitRoutes={transitRoutes}
        isFavorite={selectedDestination ? favoriteDestinationIds.includes(selectedDestination.id) : false}
        isWishlisted={selectedDestination ? wishlistDestinationIds.includes(selectedDestination.id) : false}
        onClose={() => setSelectedDestination(null)}
        onToggleFavorite={handleToggleFavoriteDestination}
        onToggleWishlist={handleToggleWishlistDestination}
        onAddToItinerary={handleAddToItinerary}
        onSelectDestination={(d) => setSelectedDestination(d)}
        onSelectTour={(tr) => {
          setSelectedTourExternal(tr);
          navigateTo('tours');
        }}
      />

      {/* Article Reader Modal */}
      {selectedArticle && (
        <div
          className="fixed inset-0 z-[1000] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelectedArticle(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] bg-white rounded-xl border border-slate-200 shadow-2xl overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-56 bg-slate-100 relative">
              <EditorialImage src={selectedArticle.image} alt={selectedArticle.title} />
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                aria-label={t.search.closeArticleAria}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white text-slate-900 flex items-center justify-center shadow cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 md:p-8 space-y-4">
              <div className="text-xs text-slate-500">
                {selectedArticle.kicker} · {selectedArticle.read_time} · {selectedArticle.published_at}
              </div>
              <h3 className="text-2xl font-semibold text-slate-900 leading-snug">
                {selectedArticle.title}
              </h3>
              <div className="space-y-3 text-sm text-slate-700 leading-relaxed pt-2">
                {selectedArticle.content.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
              {selectedArticle.related_destination_ids.length > 0 && (
                <div className="pt-4 border-t border-slate-100">
                  <div className="text-xs font-semibold text-slate-800 mb-2">
                    {t.search.articlePlacesHeading}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedArticle.related_destination_ids.map((did) => {
                      const d = destinations.find((item) => item.id === did);
                      if (!d) return null;
                      return (
                        <button
                          key={did}
                          type="button"
                          onClick={() => {
                            setSelectedArticle(null);
                            setSelectedDestination(d);
                          }}
                          className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-slate-50 hover:border-[#E1674C] cursor-pointer"
                        >
                          {d.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Subtle Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-[1100] px-4 py-3 rounded-lg bg-slate-900 text-white text-xs font-medium shadow-lg no-print">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
