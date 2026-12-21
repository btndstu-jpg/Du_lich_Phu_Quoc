import { useEffect, useMemo, useState } from 'react';
import { Globe, Menu, Search, X } from 'lucide-react';
import { dataRepository } from '@/src/services/dataRepository';
import { storageService } from '@/src/services/storageService';
import type {
  AppView,
  Article,
  Destination,
  Language,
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
  const categories = useMemo(() => dataRepository.getCategories(), []);
  const destinations = useMemo(() => dataRepository.getDestinations(), []);
  const tours = useMemo(() => dataRepository.getTours(), []);
  const transportModes = useMemo(() => dataRepository.getTransportationModes(), []);
  const transitRoutes = useMemo(() => dataRepository.getTransitRoutes(), []);
  const transitStops = useMemo(() => dataRepository.getTransitStops(), []);
  const articles = useMemo(() => dataRepository.getArticles(), []);
  const sampleItineraries = useMemo(() => dataRepository.getSampleItineraries(), []);

  const [view, setView] = useState<AppView>('home');
  const [lang, setLang] = useState<Language>('vi');
  const [regionPreselect, setRegionPreselect] = useState<RegionId | 'all'>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const [selectedDestination, setSelectedDestination] = useState<Destination | null>(null);
  const [selectedTourExternal, setSelectedTourExternal] = useState<Tour | null>(null);
  const [selectedTransportExternal, setSelectedTransportExternal] = useState<TransportationMode | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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
        const originStop = transitStops.find((s) => s.id === draft.originStopId);
        return {
          ...draft,
          stops: recalculateTimelineStops(draft.stops, draft.daysCount, destinations, originStop),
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

  // Keyboard shortcut Ctrl/Cmd+K for global search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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
      const next = prev.filter((t) => t.id !== id);
      storageService.setSavedItineraries(next);
      return next;
    });
  };

  const handleAddToItinerary = (dest: Destination) => {
    if (activeItinerary.stops.some((s) => s.destinationId === dest.id)) {
      notify(`“${dest.name}” đã có trong lịch trình của bạn.`);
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
        ? `Đã thêm “${dest.name}” vào Ngày ${targetDay} của lịch trình.`
        : `Đã thêm “${dest.name}” vào Ngày ${targetDay} (vượt khung 17:00 — xem mục Lên lịch trình để bỏ bớt điểm hoặc tăng số ngày).`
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
      title: `Tùy chỉnh: ${tour.name}`,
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
    notify(`Đã nạp mẫu “${tour.name}” vào mục tùy chỉnh hành trình của tôi.`);
  };

  const navLabels =
    lang === 'vi'
      ? {
          home: 'Trang chủ',
          destinations: 'Địa điểm',
          tours: 'Tour',
          transport: 'Di chuyển',
          planner: 'Hành trình của tôi',
        }
      : {
          home: 'Home',
          destinations: 'Destinations',
          tours: 'Tours',
          transport: 'Transport',
          planner: 'My Itinerary',
        };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD] text-slate-900 selection:bg-[#E1674C]/20">
      {/* Top Bar: Clean 3-Zone Contract */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="font-editorial text-lg md:text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Khám Phá Đảo Ngọc
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            {(
              [
                ['home', navLabels.home],
                ['destinations', navLabels.destinations],
                ['tours', navLabels.tours],
                ['transport', navLabels.transport],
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

          {/* Zone 3: Language Switcher + Mobile toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className="inline-flex items-center gap-1 p-1 rounded-lg border border-slate-200 bg-slate-50"
              role="group"
              aria-label={lang === 'vi' ? 'Chọn ngôn ngữ' : 'Select language'}
            >
              <Globe className="w-3.5 h-3.5 text-[#E1674C] ml-1.5 mr-0.5 shrink-0" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setLang('vi')}
                aria-pressed={lang === 'vi'}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  lang === 'vi'
                    ? 'bg-[#E1674C] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-[#E1674C] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Mở menu điều hướng"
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
                ['home', navLabels.home],
                ['destinations', navLabels.destinations],
                ['tours', navLabels.tours],
                ['transport', navLabels.transport],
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
              <span>Tìm kiếm toàn trang</span>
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
            onSelectTour={(t) => {
              setSelectedTourExternal(t);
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
        onSelectTour={(t) => {
          setSelectedTourExternal(t);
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
        onSelectTour={(t) => {
          setSelectedTourExternal(t);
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
                aria-label="Đóng bài viết"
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
                    Địa điểm được nhắc tới trong bài:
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
