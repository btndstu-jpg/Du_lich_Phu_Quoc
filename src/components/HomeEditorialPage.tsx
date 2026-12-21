import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
} from 'lucide-react';
import type {
  AppView,
  CategoriesDataset,
  Destination,
  RegionId,
  Tour,
  TransitRoute,
  TransitStop,
  TransportationMode,
} from '@/src/types/travel';
import { estimateRoadDistanceKm } from '@/src/utils/geo';
import { DestinationMarqueeShowcase } from './DestinationMarqueeShowcase';
import { EditorialImage } from './EditorialImage';
import {
  getTourDayColor,
  IllustratedIslandRouteCanvas,
  type RouteCanvasStop,
} from './IllustratedIslandRouteCanvas';
import { PhuQuocMap } from './PhuQuocMap';
import { AirportArrivalScene } from './AirportArrivalScene';
import { TransportModesShowcase } from './TransportModesShowcase';

interface HomeEditorialPageProps {
  destinations: Destination[];
  tours: Tour[];
  categories: CategoriesDataset;
  transportModes: TransportationMode[];
  transitRoutes: TransitRoute[];
  transitStops: TransitStop[];
  favoriteDestinationIds: string[];
  onNavigate: (view: AppView, region?: RegionId) => void;
  onSelectDestination: (dest: Destination) => void;
  onSelectTransportMode: (mode: TransportationMode) => void;
  onAddToItinerary: (dest: Destination) => void;
  onToggleFavoriteDestination: (id: string) => void;
  onSelectTour: (tour: Tour) => void;
  onCustomizeTour: (tour: Tour) => void;
  onOpenSearch: () => void;
}

export const HomeEditorialPage: React.FC<HomeEditorialPageProps> = ({
  destinations,
  tours,
  categories,
  transportModes,
  transitRoutes,
  transitStops,
  favoriteDestinationIds,
  onNavigate,
  onSelectDestination,
  onSelectTransportMode,
  onAddToItinerary,
  onToggleFavoriteDestination,
  onSelectTour,
  onCustomizeTour,
  onOpenSearch,
}) => {
  const [tourTab, setTourTab] = useState<'all' | '1' | '2n3d' | '3' | '4'>('all');
  const [mapRegionFilter, setMapRegionFilter] = useState<RegionId | 'all'>('all');
  const mapSectionRef = useRef<HTMLElement | null>(null);

  const regionImages: Record<RegionId, string> = {
    north: '/assets/phuquoc/vin-grand-world.webp',
    duong_dong: '/assets/phuquoc/ttxvn-hoang-hon.jpg',
    south: '/assets/phuquoc/sun-sunset-town.jpg',
    east: '/assets/phuquoc/vin-ham-ninh.jpg',
    an_thoi: '/assets/phuquoc/ttxvn-nam-dao.jpg',
  };

  const regionMap = useMemo(
    () => Object.fromEntries(categories.regions.map((r) => [r.id, r])),
    [categories.regions]
  );
  const catMap = useMemo(
    () => Object.fromEntries(categories.destination_categories.map((c) => [c.id, c])),
    [categories.destination_categories]
  );

  const topDestinations = useMemo(
    () =>
      destinations
        .filter((d) => d.popularity === 'signature' || d.popularity === 'popular')
        .slice(0, 12),
    [destinations]
  );

  const destMap = useMemo(
    () => Object.fromEntries(destinations.map((d) => [d.id, d])),
    [destinations]
  );

  const filteredTours = useMemo(() => {
    if (tourTab === 'all') return tours.slice(0, 4);
    if (tourTab === '2n3d') {
      return tours.filter(
        (t) => t.duration_label.toUpperCase().includes('2N3') || t.duration_days === 2
      );
    }
    return tours.filter((t) => t.duration_days === Number(tourTab));
  }, [tours, tourTab]);

  return (
    <div className="pb-2">
      {/* SECTION 01 – HERO */}
      <section className="pt-2 md:pt-5 overflow-x-clip">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 lg:gap-8">
          <div className="space-y-4 max-w-2xl">
            <div className="text-xs font-semibold tracking-wider text-[#E1674C]">
              CẨM NANG KHÁM PHÁ ĐẢO NGỌC
            </div>

            <h1
              className="text-4xl sm:text-5xl lg:text-[3.75rem] font-normal text-slate-900 leading-[1.18] tracking-wide uppercase"
              style={{ textWrap: 'balance' }}
            >
              DU LỊCH{' '}
              <span className="text-[#E1674C]">
                PHÚ QUỐC
              </span>
            </h1>

            <p className="text-sm md:text-[15px] text-slate-600 leading-relaxed max-w-xl">
              Cẩm nang du lịch tương tác kết nối {destinations.length} điểm đến nổi bật, mạng lưới xe buýt VinBus và các tour Infographic trực quan để bạn dễ dàng tùy chỉnh hành trình của riêng mình.
            </p>
          </div>

          <div className="w-full lg:w-[500px] xl:w-[540px] shrink-0">
            <AirportArrivalScene />
          </div>
        </div>
      </section>

      {/* SECTION 01 – INTERACTIVE MAP INTEGRATED WITH 5 GEOGRAPHIC REGIONS & PUBLIC TRANSIT */}
      <section ref={mapSectionRef} className="space-y-4 mt-4 md:mt-6 pt-5 border-t border-slate-200">
        <div>
          <div className="font-editorial text-3xl sm:text-4xl font-semibold text-[#E1674C] leading-none">
            01
          </div>
          <h2 className="text-3xl md:text-4xl font-semibold text-slate-900 tracking-tight mt-1.5">
            Bản đồ du lịch Phú Quốc
          </h2>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Năm vùng đảo và các tuyến giao thông công cộng được tích hợp trực tiếp trên bản đồ. Rê chuột (hoặc chạm trên điện thoại) vào từng vùng hoặc tuyến xe để xem chi tiết.
          </p>
        </div>

        {/* Full-Width Interactive Map with Integrated 5-Region Hover Tooltips & Public Transit */}
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden [&>div]:border-0 [&>div]:rounded-none">
          <PhuQuocMap
            mode="explore"
            destinations={destinations}
            categories={categories}
            transitRoutes={transitRoutes}
            transitStops={transitStops}
            showTransitOverlay
            selectedRegion={mapRegionFilter}
            onSelectRegion={(r) => setMapRegionFilter(r)}
            showRegionPins
            enableRichRegionTooltips
            regionImages={regionImages}
            backgroundImage="/assets/phuquoc/nhandan-phu-quoc-hero.webp"
            onViewRegionDestinations={(region) => onNavigate('destinations', region)}
            onNavigateTransport={() => onNavigate('transport')}
            heightClass="h-[460px] sm:h-[580px] lg:h-[620px]"
            onSelectDestination={onSelectDestination}
            onAddToItinerary={onAddToItinerary}
          />
        </div>
      </section>

      {/* SECTION 02 – TOP DESTINATIONS */}
      <section className="space-y-8 mt-14 md:mt-16 pt-6 border-t border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="font-editorial text-3xl sm:text-4xl font-semibold text-[#E1674C] leading-none">
              02
            </div>
            <h2 className="text-3xl md:text-4xl font-semibold text-slate-900 tracking-tight mt-1.5">
              Địa điểm không nên bỏ lỡ
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('destinations')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-[#E1674C] cursor-pointer whitespace-nowrap"
          >
            <span>Xem toàn bộ {destinations.length} địa điểm</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Landscape Spotlight + Flowing Right-to-Left Vertical Portrait Strip */}
        <DestinationMarqueeShowcase
          destinations={topDestinations}
          regionMap={regionMap}
          catMap={catMap}
          favoriteDestinationIds={favoriteDestinationIds}
          onSelectDestination={onSelectDestination}
          onToggleFavoriteDestination={onToggleFavoriteDestination}
        />
      </section>

      {/* SECTION 03 – TOUR INFOGRAPHIC COLLECTION */}
      <section className="space-y-6 mt-14 md:mt-16 pt-6 border-t border-slate-200">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="font-editorial text-3xl sm:text-4xl font-semibold text-[#E1674C] leading-none">
              03
            </div>
            <h2 className="text-3xl md:text-4xl font-semibold text-slate-900 tracking-tight mt-1.5">
              Lịch trình tham khảo
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200 self-start">
            {[
              { id: 'all', label: 'Nổi bật' },
              { id: '1', label: 'Trong ngày' },
              { id: '2n3d', label: '2N3Đ' },
              { id: '3', label: '3N2Đ' },
              { id: '4', label: '4N3Đ' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTourTab(tab.id as 'all' | '1' | '2n3d' | '3' | '4')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  tourTab === tab.id ? 'bg-[#E1674C] text-white shadow-xs' : 'text-slate-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredTours.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center space-y-2.5">
            <h3 className="font-editorial text-xl text-slate-900">
              Lịch trình {tourTab === '2n3d' ? '2N3Đ' : ''} đang được bổ sung
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Dữ liệu cho gói tour này sẽ sớm được cập nhật. Bạn có thể tham khảo trước các lịch trình Trong ngày, 3N2Đ hoặc 4N3Đ.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setTourTab('all')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#E1674C] text-white hover:bg-[#c9543a] transition-colors cursor-pointer"
              >
                <span>Xem lịch trình nổi bật</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredTours.map((tour) => {
            const stops = tour.destination_ids
              .map((id) => destMap[id])
              .filter((d): d is Destination => Boolean(d));

            let distKm = 0;
            tour.itinerary.forEach((day) => {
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
                  distKm += estimateRoadDistanceKm(
                    a.latitude,
                    a.longitude,
                    b.latitude,
                    b.longitude,
                    a.region === 'an_thoi' || b.region === 'an_thoi' || b.id === 'dest_hon_thom'
                  );
                }
              }
            });

            const regCounts = new Map<RegionId, number>();
            stops.forEach((d) => regCounts.set(d.region, (regCounts.get(d.region) || 0) + 1));
            const regShares = Array.from(regCounts.entries()).map(([rid, c]) => ({
              rid,
              name: regionMap[rid]?.name || rid,
              color: regionMap[rid]?.color || '#64748B',
              pct: Math.round((c / Math.max(1, stops.length)) * 100),
            }));

            const canvasStops: RouteCanvasStop[] = [];
            tour.itinerary.forEach((day) => {
              const color = getTourDayColor(day.day);
              day.stops.forEach((sid) => {
                const d = destMap[sid];
                if (!d) return;
                canvasStops.push({
                  id: d.id,
                  label: d.name,
                  shortLabel: d.name,
                  latitude: d.latitude,
                  longitude: d.longitude,
                  day: day.day,
                  color,
                  isSea: d.region === 'an_thoi',
                  isCable: d.id === 'dest_hon_thom',
                });
              });
            });

            return (
              <div
                key={tour.id}
                className="group bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div>
                  {/* Split Visual Poster: Real Photo + Live Animated Full-Island Route */}
                  <div className="grid grid-cols-2 border-b border-slate-200">
                    <div
                      className="relative h-48 bg-slate-100 cursor-pointer overflow-hidden"
                      onClick={() => onSelectTour(tour)}
                    >
                      <EditorialImage
                        src={tour.image}
                        alt={tour.name}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                      <span className="absolute bottom-2.5 left-3 font-mono-data text-[11px] font-semibold text-white">
                        {tour.duration_label}
                      </span>
                    </div>

                    <div
                      className="relative h-48 border-l border-slate-200 cursor-pointer"
                      onClick={() => onSelectTour(tour)}
                    >
                      <IllustratedIslandRouteCanvas
                        mode="tour"
                        stops={canvasStops}
                        compact
                        showLabels={false}
                        isPlaying
                        className="w-full h-full"
                      />
                    </div>
                  </div>

                  <div className="p-5 space-y-3.5">
                    <h3
                      onClick={() => onSelectTour(tour)}
                      className="font-editorial text-xl font-semibold text-slate-900 cursor-pointer hover:text-[#E1674C] leading-snug"
                    >
                      {tour.name}
                    </h3>

                    {/* Mini KPI Infographic Bar */}
                    <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 rounded-xl border border-slate-200/80 py-2">
                      <div>
                        <div className="text-[10px] text-slate-500">Quãng đường</div>
                        <div className="font-mono-data text-xs font-semibold text-slate-900">
                          ~{Math.round(distKm)} km
                        </div>
                      </div>
                      <div className="border-x border-slate-200">
                        <div className="text-[10px] text-slate-500">Điểm dừng</div>
                        <div className="font-mono-data text-xs font-semibold text-[#E1674C]">
                          {stops.length} điểm
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Vùng đảo</div>
                        <div className="font-mono-data text-xs font-semibold text-slate-900">
                          {regShares.length} vùng
                        </div>
                      </div>
                    </div>

                    {/* Proportional Zone Bar */}
                    <div className="space-y-1.5">
                      <div className="h-2 rounded-full overflow-hidden flex bg-slate-100">
                        {regShares.map((rs) => (
                          <div
                            key={rs.rid}
                            style={{ width: `${rs.pct}%`, backgroundColor: rs.color }}
                            title={`${rs.name}: ${rs.pct}%`}
                          />
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2.5 text-[10.5px] text-slate-600">
                        {regShares.map((rs) => (
                          <span key={rs.rid} className="inline-flex items-center gap-1">
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: rs.color }}
                            />
                            {rs.name} {rs.pct}%
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectTour(tour)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-[#E1674C] cursor-pointer"
                  >
                    <span>Mở Infographic tuyến</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 04 – TRANSPORTATION MODES (NO MAP) */}
      <section className="space-y-6 mt-14 md:mt-16 pt-6 border-t border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="font-editorial text-3xl sm:text-4xl font-semibold text-[#E1674C] leading-none">
              04
            </div>
            <h2 className="text-3xl md:text-4xl font-semibold text-slate-900 tracking-tight mt-1.5">
              Các cách di chuyển
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('transport')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-[#E1674C] cursor-pointer whitespace-nowrap"
          >
            <span>Xem mục Di chuyển</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <TransportModesShowcase
          transportModes={transportModes}
          onNavigateTransport={() => onNavigate('transport')}
          onSelectTransportMode={onSelectTransportMode}
        />
      </section>
    </div>
  );
};
