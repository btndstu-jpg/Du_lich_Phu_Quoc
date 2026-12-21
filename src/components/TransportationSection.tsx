import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bus,
  Car,
  Check,
  CheckCircle2,
  Compass,
  Navigation,
  Scale,
  Ship,
  TrainFront,
} from 'lucide-react';
import type {
  CategoriesDataset,
  Destination,
  TransitRoute,
  TransitStop,
  TransportationMode,
} from '@/src/types/travel';
import { recommendTransit } from '@/src/utils/geo';
import {
  TransportModeVehicleModel,
  VehicleSprite,
} from './TransportModeVehicleModel';
import { TransportMotionRaceGraph } from './TransportMotionRaceGraph';

interface TransportationSectionProps {
  transportModes: TransportationMode[];
  transitRoutes: TransitRoute[];
  transitStops: TransitStop[];
  destinations: Destination[];
  categories: CategoriesDataset;
  onSelectDestination: (dest: Destination) => void;
  selectedModeExternal?: TransportationMode | null;
  onClearExternalMode?: () => void;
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

const SPRITE_OFFSETS: Partial<Record<TransportationMode['group'], string>> = {
  lrt: 'translate(0, 4)',
  boat_ferry: 'translate(2, 1)',
};

const MODE_TRANSIT_ROUTE_IDS: Partial<Record<TransportationMode['group'], string[]>> = {
  bus: [
    'route_vinbus_17',
    'route_vinbus_19',
    'route_vinbus_20',
    'route_vinpearl_internal',
    'route_planned_south_bus',
  ],
  electric_car: ['route_vinpearl_internal'],
  lrt: ['route_lrt_phase1'],
  boat_ferry: ['route_cable_hon_thom'],
};

export const TransportationSection: React.FC<TransportationSectionProps> = ({
  transportModes,
  transitRoutes,
  transitStops,
  destinations,
  onSelectDestination,
  selectedModeExternal,
  onClearExternalMode,
}) => {
  const [activeModeId, setActiveModeId] = useState<string>(
    selectedModeExternal?.id || transportModes[0]?.id || ''
  );
  const [originId, setOriginId] = useState<string>('stop_airport');
  const [destId, setDestId] = useState<string>('dest_grand_world');
  const [compareKeys, setCompareKeys] = useState<string[]>([]);

  useEffect(() => {
    if (selectedModeExternal?.id) {
      setActiveModeId(selectedModeExternal.id);
    }
  }, [selectedModeExternal]);

  useEffect(() => {
    setCompareKeys([]);
  }, [originId, destId]);

  const activeMode =
    transportModes.find((m) => m.id === activeModeId) || transportModes[0] || null;

  const handleSelectMode = (mode: TransportationMode) => {
    setActiveModeId(mode.id);
    if (selectedModeExternal && selectedModeExternal.id !== mode.id) {
      onClearExternalMode?.();
    }
  };

  const handleSelectDestinationById = (targetId: string) => {
    const found = destinations.find((d) => d.id === targetId);
    if (found) {
      onSelectDestination(found);
    }
  };

  const originOptions = useMemo(() => {
    return transitStops
      .filter((s) => s.operational_status === 'operating')
      .map((s) => ({
        id: s.id,
        name: s.name,
        lat: s.latitude,
        lon: s.longitude,
        stopId: s.id,
      }));
  }, [transitStops]);

  const recommendations = useMemo(() => {
    const orig = originOptions.find((o) => o.id === originId) || originOptions[0];
    const dest = destinations.find((d) => d.id === destId) || destinations[0];
    if (!orig || !dest) return [];
    return recommendTransit(orig, dest, transitStops, transitRoutes).map((rec, idx) => ({
      ...rec,
      compareKey: `${rec.modeId}_${idx}`,
    }));
  }, [originId, destId, originOptions, destinations, transitStops, transitRoutes]);

  const activeTransitRoutes = useMemo(() => {
    if (!activeMode) return [];
    const ids = MODE_TRANSIT_ROUTE_IDS[activeMode.group] || [];
    if (!ids.length) return [];
    return transitRoutes.filter((r) => ids.includes(r.id));
  }, [activeMode, transitRoutes]);

  const selectedCompareItems = useMemo(
    () =>
      compareKeys
        .map((k) => recommendations.find((r) => r.compareKey === k))
        .filter((x): x is (typeof recommendations)[number] => Boolean(x)),
    [compareKeys, recommendations]
  );

  const toggleCompare = (key: string) => {
    setCompareKeys((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      if (prev.length >= 4) return prev;
      return [...prev, key];
    });
  };

  const statusBadge = (status: string) => {
    if (status === 'operating') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2d8563]">
          <CheckCircle2 className="w-3.5 h-3.5" /> Đang khai thác
        </span>
      );
    }
    if (status === 'under_construction') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#AB69CE]">
          <AlertTriangle className="w-3.5 h-3.5" /> Đang xây dựng (Dự kiến 2027)
        </span>
      );
    }
    return <span className="text-xs font-medium text-slate-500">Tuyến quy hoạch</span>;
  };

  const getModeIcon = (group: TransportationMode['group']) => {
    if (group === 'bus' || group === 'coach') return Bus;
    if (group === 'lrt') return TrainFront;
    if (group === 'boat_ferry') return Ship;
    if (group === 'taxi' || group === 'self_drive_car') return Car;
    return Compass;
  };

  const ActiveIcon = activeMode ? getModeIcon(activeMode.group) : Compass;

  return (
    <div className="space-y-12">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6">
        <div className="text-xs font-medium text-[#E1674C] mb-1.5">
          Hệ thống kết nối giao thông toàn đảo
        </div>
        <h2 className="text-3xl md:text-4xl font-semibold text-slate-900 tracking-tight">
          Di chuyển tại Phú Quốc
        </h2>
        <p className="text-sm text-slate-600 mt-2 max-w-3xl">
          Tổng hợp 8 nhóm phương tiện cơ bản trên đảo, mô hình lộ trình trực quan, danh mục tuyến giao thông công cộng và công cụ gợi ý phương tiện thông minh theo từng chặng đi.
        </p>
      </div>

      {/* A. 8 BASIC TRANSPORT GROUPS – 3D Elevated Selector + Inline Full Details */}
      <section className="space-y-6">
        <div>
          <h3 className="text-2xl font-semibold text-slate-900">
            8 nhóm phương tiện cơ bản
          </h3>
          <p className="text-sm text-slate-600 mt-1">
            Chọn bất kỳ phương tiện nào bên dưới để xem ngay mô hình lộ trình và toàn bộ thông tin chi tiết, giá cước, ưu nhược điểm cùng hướng dẫn sử dụng.
          </p>
        </div>

        {/* 8-Card 3D Elevated Selector Grid (No Flip) */}
        <div
          className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4 pt-2 pb-3"
          style={{ perspective: '1000px' }}
        >
          {transportModes.map((mode) => {
            const isSelected = activeMode?.id === mode.id;
            const operating = mode.operational_status === 'operating';
            const shortLabel = SHORT_LABELS[mode.group] || mode.name;

            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => handleSelectMode(mode)}
                aria-pressed={isSelected}
                className={`group relative text-left rounded-2xl border p-3.5 sm:p-4 transition-all duration-300 ease-out cursor-pointer flex flex-col justify-between gap-3 select-none ${
                  isSelected
                    ? 'z-10'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:-translate-y-1 hover:shadow-md'
                }`}
                style={
                  isSelected
                    ? {
                        borderColor: mode.color,
                        background: `linear-gradient(155deg, ${mode.color}20 0%, #FFFFFF 68%)`,
                        transform: 'translateY(-8px) scale(1.03) rotateX(2deg)',
                        boxShadow: `0 7px 0 ${mode.color}CC, 0 18px 28px -10px ${mode.color}55, 0 10px 20px -8px rgba(15, 23, 42, 0.16)`,
                      }
                    : {
                        transform: 'translateY(0) scale(1)',
                        boxShadow: '0 2px 0 rgba(226, 232, 240, 0.9), 0 4px 10px -6px rgba(15, 23, 42, 0.08)',
                      }
                }
              >
                {/* Top Right Active Dot */}
                {isSelected && (
                  <span
                    className="absolute top-3 right-3 w-2.5 h-2.5 rounded-full ring-4 ring-white/90"
                    style={{ backgroundColor: mode.color }}
                    aria-hidden="true"
                  />
                )}

                {/* Vehicle Illustration */}
                <div
                  className="relative w-full h-[68px] sm:h-[76px] rounded-xl flex items-center justify-center overflow-hidden transition-transform duration-300"
                  style={{
                    backgroundColor: `${mode.color}${isSelected ? '1E' : '10'}`,
                    transform: isSelected ? 'translateY(-2px) scale(1.04)' : undefined,
                  }}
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

                {/* Label & Status */}
                <div className="space-y-1 min-w-0">
                  <div
                    className={`text-[13px] sm:text-sm font-semibold leading-snug line-clamp-1 ${
                      isSelected ? 'text-slate-950' : 'text-slate-800'
                    }`}
                  >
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
              </button>
            );
          })}
        </div>

        {/* Full Inline Details + Interactive Route Model Directly Below Selected Card */}
        {activeMode && (
          <article
            key={activeMode.id}
            className="animate-region-slide-up bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm"
          >
            {/* Header Strip */}
            <div
              className="px-5 sm:px-7 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={{
                background: `linear-gradient(135deg, ${activeMode.color}16 0%, #FFFFFF 70%)`,
              }}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
                  style={{ backgroundColor: activeMode.color }}
                >
                  <ActiveIcon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    {statusBadge(activeMode.operational_status)}
                    <span className="text-[11px] text-slate-400">·</span>
                    <span className="text-[11px] font-medium text-slate-500">
                      {activeMode.name_en}
                    </span>
                  </div>
                  <h4 className="text-xl sm:text-2xl text-slate-900 leading-snug">
                    {activeMode.name}
                  </h4>
                </div>
              </div>
            </div>

            {/* Full Body Content */}
            <div className="p-5 sm:p-7 space-y-6 text-sm">
              <p className="text-slate-700 leading-relaxed">{activeMode.description}</p>

              {/* Full Interactive Moving-Vehicle & Stops Model */}
              <TransportModeVehicleModel
                mode={activeMode}
                compact={false}
                onSelectDestinationId={handleSelectDestinationById}
              />

              {/* Key Facts 4-Cell Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 sm:p-5 rounded-xl border border-slate-200 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">Phạm vi hoạt động</div>
                  <div className="text-slate-600 mt-1 leading-relaxed">
                    {activeMode.coverage_area}
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-slate-900">Điểm đón & trả khách</div>
                  <div className="text-slate-600 mt-1 leading-relaxed">
                    {activeMode.pickup_dropoff}
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-slate-900">Chi phí / Giá vé tham khảo</div>
                  <div className="text-slate-600 mt-1 leading-relaxed">
                    {activeMode.fare_reference || 'Thông tin đang cập nhật'}
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-slate-900">Thời gian hoạt động</div>
                  <div className="text-slate-600 mt-1 leading-relaxed">
                    {activeMode.operating_hours}
                  </div>
                </div>
              </div>

              {/* Routes or Coverage Areas + Integrated Public Transit / Infrastructure Routes */}
              <div className="space-y-4">
                <div>
                  <h5 className="text-sm font-semibold text-slate-900 mb-2">
                    Tuyến đường / Khu vực phục vụ
                  </h5>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {activeMode.routes_or_areas.map((r, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span
                          className="font-bold mt-0.5"
                          style={{ color: activeMode.color }}
                        >
                          •
                        </span>
                        <span className="leading-relaxed">{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {activeTransitRoutes.length > 0 && (
                  <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-800">
                      Các tuyến giao thông công cộng & hạ tầng liên quan ({activeTransitRoutes.length})
                    </div>
                    <div className="divide-y divide-slate-100">
                      {activeTransitRoutes.map((route) => (
                        <div
                          key={route.id}
                          className="p-3.5 sm:p-4 flex flex-col md:flex-row md:items-start justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1 max-w-2xl">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: route.color }}
                              />
                              <span className="font-semibold text-slate-900">{route.name}</span>
                              <span className="text-slate-300">·</span>
                              {statusBadge(route.operational_status)}
                            </div>
                            <p className="text-slate-600 leading-relaxed">{route.description}</p>
                            {route.frequency && (
                              <div className="text-[11px] text-slate-500">
                                Tần suất: {route.frequency}
                              </div>
                            )}
                          </div>
                          <div className="text-left md:text-right shrink-0 space-y-0.5 font-mono-data text-slate-700 md:max-w-[200px]">
                            <div className="font-medium">{route.fare || 'Thông tin đang cập nhật'}</div>
                            <div className="text-[11px] text-slate-500">{route.operating_hours}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Pros & Cons */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-1.5">
                  <div className="font-semibold text-[#2d8563]">Ưu điểm</div>
                  {activeMode.pros.map((p, i) => (
                    <div key={i} className="text-slate-700 leading-relaxed">
                      + {p}
                    </div>
                  ))}
                </div>
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-1.5">
                  <div className="font-semibold text-[#E1674C]">Hạn chế cần lưu ý</div>
                  {activeMode.cons.map((c, i) => (
                    <div key={i} className="text-slate-700 leading-relaxed">
                      – {c}
                    </div>
                  ))}
                </div>
              </div>

              {/* Suitable For & Practical Usage Guide */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                <div className="space-y-1.5">
                  <div className="font-semibold text-slate-900">Đối tượng phù hợp</div>
                  <div className="text-slate-600 leading-relaxed">
                    {activeMode.suitable_for.join(' · ')}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="font-semibold text-slate-900">Hướng dẫn sử dụng thực tế</div>
                  <ul className="space-y-1.5 text-slate-700">
                    {activeMode.usage_guide.map((g, i) => (
                      <li key={i} className="leading-relaxed">
                        {i + 1}. {g}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500">
                Nguồn tham khảo: {activeMode.source_urls.join(' · ')} (Cập nhật:{' '}
                {activeMode.updated_at})
              </div>
            </div>
          </article>
        )}
      </section>

      {/* B. SMART ROUTE RECOMMENDER */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <h3 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
              <Navigation className="w-5 h-5 text-[#E1674C]" />
              <span>Gợi ý & So sánh phương tiện thông minh theo chặng</span>
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              Chọn điểm xuất phát và điểm tham quan để xem tuyến VinBus phù hợp, trạm dừng gần nhất, khoảng cách và chi phí tham khảo.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-lg border border-slate-200">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Điểm xuất phát (Sân bay / Bến tàu / Trạm trung chuyển)
            </label>
            <select
              value={originId}
              onChange={(e) => setOriginId(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#24A4D3]"
            >
              {originOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Điểm đến du lịch mong muốn
            </label>
            <select
              value={destId}
              onChange={(e) => setDestId(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#42AE85]"
            >
              {destinations.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Step 1: Minimal List of Suggested Modes (No detailed info shown yet) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-900">
              <Scale className="w-4 h-4 text-[#E1674C]" />
              <span>Chọn từ 2 đến 4 phương tiện gợi ý để so sánh</span>
              <span className="font-mono-data px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[11px] text-slate-700">
                {compareKeys.length}/4
              </span>
            </div>
            {compareKeys.length > 0 && (
              <button
                type="button"
                onClick={() => setCompareKeys([])}
                className="text-xs font-medium text-slate-600 hover:text-[#E1674C] cursor-pointer"
              >
                Bỏ chọn tất cả
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recommendations.map((rec) => {
              const selected = compareKeys.includes(rec.compareKey);
              const disabled = !selected && compareKeys.length >= 4;
              return (
                <button
                  key={rec.compareKey}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleCompare(rec.compareKey)}
                  aria-pressed={selected}
                  className={`group flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${
                    selected
                      ? 'bg-white border-slate-900 ring-1 ring-slate-900/15 shadow-xs cursor-pointer'
                      : disabled
                      ? 'bg-slate-50 border-slate-200 opacity-55 cursor-not-allowed'
                      : rec.availableNow
                      ? 'bg-white border-slate-200 hover:border-[#E1674C] hover:shadow-xs cursor-pointer'
                      : 'bg-[#AB69CE]/[0.04] border-dashed border-[#AB69CE]/70 hover:border-[#AB69CE] cursor-pointer'
                  }`}
                >
                  {/* Miniature Vehicle Graphic */}
                  <div
                    className="w-14 h-10 rounded-lg flex items-center justify-center shrink-0 overflow-hidden"
                    style={{ backgroundColor: `${rec.color}16` }}
                  >
                    <svg
                      viewBox="-34 -18 68 32"
                      className="w-12 h-7 overflow-visible"
                      aria-hidden="true"
                    >
                      <g
                        transform={
                          rec.group === 'lrt'
                            ? 'translate(0, 4)'
                            : rec.group === 'boat_ferry'
                            ? 'translate(2, 1)'
                            : undefined
                        }
                      >
                        <VehicleSprite group={rec.group} color={rec.color} />
                      </g>
                    </svg>
                  </div>

                  {/* Name & Status Only (No Detailed Specs) */}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs sm:text-[13px] font-semibold text-slate-900 leading-snug line-clamp-2">
                      {rec.modeName}
                    </div>
                    <div
                      className="text-[11px] font-medium mt-0.5 truncate"
                      style={{ color: rec.color }}
                    >
                      {rec.badge}
                    </div>
                  </div>

                  {/* Select Check Indicator */}
                  <div
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      selected
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-300 group-hover:border-[#E1674C]'
                    }`}
                    aria-hidden="true"
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Comparison Prompt OR Animated Motion Graph + Full Specs Table */}
        {selectedCompareItems.length < 2 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-5 py-8 text-center space-y-1.5">
            <div className="text-sm font-semibold text-slate-800">
              {selectedCompareItems.length === 0
                ? 'Chọn từ 2 đến 4 phương tiện gợi ý ở trên để so sánh'
                : `Đã chọn 1 phương tiện (${selectedCompareItems[0].modeName})`}
            </div>
            <p className="text-xs text-slate-500">
              {selectedCompareItems.length === 0
                ? 'Đồ thị chuyển động thực tế và bảng thông tin chi tiết sẽ xuất hiện sau khi bạn chọn ít nhất 2 phương tiện.'
                : 'Hãy chọn thêm ít nhất 1 phương tiện nữa (tối đa 4) để hiển thị đồ thị chuyển động và thông tin so sánh chi tiết.'}
            </p>
          </div>
        ) : (
          <div className="space-y-5 animate-region-slide-up">
            {/* Real-time Proportional Animated Motion Graph */}
            <TransportMotionRaceGraph
              items={selectedCompareItems}
              originName={
                originOptions.find((o) => o.id === originId)?.name || 'Điểm xuất phát'
              }
              destinationName={
                destinations.find((d) => d.id === destId)?.name || 'Điểm đến'
              }
            />

            {/* Full Side-by-Side Detail Comparison Table */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] bg-white rounded-xl border border-slate-200 text-xs overflow-hidden border-separate border-spacing-0">
                <thead>
                  <tr className="bg-slate-100/80">
                    <th className="text-left font-semibold text-slate-600 px-4 py-3 border-b border-slate-200 w-[150px]">
                      Tiêu chí chi tiết
                    </th>
                    {selectedCompareItems.map((item) => (
                      <th
                        key={item.compareKey}
                        className="text-left font-semibold text-slate-900 px-4 py-3 border-b border-l border-slate-200"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          <span>{item.modeName}</span>
                        </div>
                        <div
                          className="text-[11px] font-medium mt-0.5"
                          style={{ color: item.color }}
                        >
                          {item.badge}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-700">
                      Trạng thái hiện tại
                    </td>
                    {selectedCompareItems.map((item) => (
                      <td
                        key={item.compareKey}
                        className="px-4 py-2.5 border-l border-slate-100"
                      >
                        {item.availableNow ? (
                          <span className="text-[#2d8563] font-medium">
                            Sử dụng được ngay
                          </span>
                        ) : (
                          <span className="text-[#AB69CE] font-medium">
                            Chưa vận hành (Dự kiến 2027)
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-700">Quãng đường</td>
                    {selectedCompareItems.map((item) => (
                      <td
                        key={item.compareKey}
                        className="px-4 py-2.5 border-l border-slate-100 font-mono-data text-slate-800"
                      >
                        {item.distanceKm != null
                          ? `~${item.distanceKm} km`
                          : 'Tùy hành trình'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-700">
                      Tuyến / Cách đi
                    </td>
                    {selectedCompareItems.map((item) => (
                      <td
                        key={item.compareKey}
                        className="px-4 py-2.5 border-l border-slate-100 text-slate-700"
                      >
                        {item.routeNames.join(', ')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-700">
                      Điểm dừng / Đón
                    </td>
                    {selectedCompareItems.map((item) => (
                      <td
                        key={item.compareKey}
                        className="px-4 py-2.5 border-l border-slate-100 text-slate-700"
                      >
                        {item.nearestStopName || 'Đón trả linh hoạt'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-700">
                      Thời gian dự kiến
                    </td>
                    {selectedCompareItems.map((item) => (
                      <td
                        key={item.compareKey}
                        className="px-4 py-2.5 border-l border-slate-100 text-slate-700"
                      >
                        {item.travelTimeNote}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-700">
                      Chi phí tham khảo
                    </td>
                    {selectedCompareItems.map((item) => (
                      <td
                        key={item.compareKey}
                        className="px-4 py-2.5 border-l border-slate-100 text-slate-800 font-medium"
                      >
                        {item.costEstimate}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-700">
                      Chuyển tuyến
                    </td>
                    {selectedCompareItems.map((item) => (
                      <td
                        key={item.compareKey}
                        className="px-4 py-2.5 border-l border-slate-100 text-slate-700"
                      >
                        {item.transfers === 0
                          ? 'Đi thẳng (0 lần chuyển)'
                          : `${item.transfers} lần chuyển tuyến`}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-700 align-top">
                      Lưu ý sử dụng
                    </td>
                    {selectedCompareItems.map((item) => (
                      <td
                        key={item.compareKey}
                        className="px-4 py-2.5 border-l border-slate-100 text-slate-600 leading-relaxed"
                      >
                        {item.guidance}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
