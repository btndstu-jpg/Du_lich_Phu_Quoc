import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Calendar,
  Check,
  Clock,
  Download,
  FolderOpen,
  GripVertical,
  Image as ImageIcon,
  ListOrdered,
  Map as MapIcon,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Scissors,
  Share2,
  Sun,
  Trash2,
  Utensils,
} from 'lucide-react';
import type {
  CategoriesDataset,
  Destination,
  PlannedStop,
  TransitStop,
  TravelBudget,
  TravelGroup,
  TravelStyle,
  UserItinerary,
} from '@/src/types/travel';
import {
  analyzeDayScheduleWarnings,
  autoOptimizeItinerary,
  computeDayLeisureSuggestion,
  detectTransitionDayInfo,
  encodeItineraryToQuery,
  exportItineraryAsPng,
  formatDateVi,
  formatDurationLabel,
  formatTimeRange,
  getDestinationTimeWindow,
  getRegionColor,
  getRegionLabel,
  isShortEnRouteStop,
  parseTimeToHours,
  recalculateTimelineStops,
  snapDurationHours,
  trimOverflowStops,
} from '@/src/utils/plannerEngine';
import { EditorialImage } from './EditorialImage';
import { computeDayLegs, DayRouteModelCard, ModeIcon } from './ItineraryRouteModel';
import {
  destinationToEndpoint,
  type EndpointItem,
  LegTransportComparator,
  LegTransportCompareModal,
  transitStopToEndpoint,
} from './LegTransportComparator';
import { PhuQuocMap } from './PhuQuocMap';

interface SmartTravelPlannerProps {
  itinerary: UserItinerary;
  onChangeItinerary: (next: UserItinerary) => void;
  onSaveItinerary: (trip: UserItinerary) => void;
  savedItineraries: UserItinerary[];
  onDeleteSavedItinerary: (id: string) => void;
  destinations: Destination[];
  categories: CategoriesDataset;
  transitStops: TransitStop[];
  sampleItineraries: UserItinerary[];
  onSelectDestination: (dest: Destination) => void;
}

const STYLE_OPTIONS: { id: TravelStyle; label: string }[] = [
  { id: 'island', label: 'Biển đảo' },
  { id: 'relax', label: 'Nghỉ dưỡng' },
  { id: 'nature', label: 'Khám phá thiên nhiên' },
  { id: 'entertainment', label: 'Vui chơi giải trí' },
  { id: 'culture', label: 'Văn hóa & Di tích' },
  { id: 'food', label: 'Ẩm thực' },
];

export const SmartTravelPlanner: React.FC<SmartTravelPlannerProps> = ({
  itinerary,
  onChangeItinerary,
  onSaveItinerary,
  savedItineraries,
  onDeleteSavedItinerary,
  destinations,
  categories,
  transitStops,
  sampleItineraries,
  onSelectDestination,
}) => {
  const [viewMode, setViewMode] = useState<'timeline' | 'map' | 'day'>('timeline');
  const [activeDayFilter, setActiveDayFilter] = useState<number | 'all'>('all');
  const [selectedTimelineStopUid, setSelectedTimelineStopUid] = useState<string | null>(null);
  const [pickerRegion, setPickerRegion] = useState<string>('all');
  const [pickerSearch, setPickerSearch] = useState<string>('');
  const [dragUid, setDragUid] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);
  const [suggestions, setSuggestions] = useState<
    { day: number; destination: Destination; reason: string }[]
  >([]);
  const [droppedAlerts, setDroppedAlerts] = useState<
    { destination: Destination; reason: string }[]
  >([]);
  const [showLegComparatorPanel, setShowLegComparatorPanel] = useState(false);
  const [legCompareTarget, setLegCompareTarget] = useState<{
    fromId: string;
    toId: string;
    stopUid: string;
    title: string;
  } | null>(null);

  const destMap = useMemo(
    () => Object.fromEntries(destinations.map((d) => [d.id, d])),
    [destinations]
  );

  const originHubs = useMemo(
    () =>
      transitStops.filter(
        (s) =>
          s.operational_status === 'operating' &&
          (s.type === 'airport' || s.type === 'port' || s.type === 'bus_station' || s.type === 'taxi_hub')
      ),
    [transitStops]
  );

  const selectedIds = useMemo(
    () => itinerary.stops.map((s) => s.destinationId),
    [itinerary.stops]
  );

  const pickerDestinations = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return destinations.filter((d) => {
      if (pickerRegion !== 'all' && d.region !== pickerRegion) return false;
      if (q && !d.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [destinations, pickerRegion, pickerSearch]);

  const showToast = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 3200);
  };

  const toggleStyle = (style: TravelStyle) => {
    const exists = itinerary.styles.includes(style);
    const nextStyles = exists
      ? itinerary.styles.filter((s) => s !== style)
      : [...itinerary.styles, style];
    onChangeItinerary({
      ...itinerary,
      styles: nextStyles,
      updatedAt: new Date().toISOString(),
    });
  };

  const originStop = useMemo(
    () => transitStops.find((s) => s.id === itinerary.originStopId),
    [transitStops, itinerary.originStopId]
  );

  const applyAutoOptimize = (
    uniqueIds: string[],
    daysCount: number,
    originStopId: string,
    group: TravelGroup,
    styles: TravelStyle[],
    baseItinerary: UserItinerary,
    toastMessage?: string
  ) => {
    if (uniqueIds.length === 0) {
      onChangeItinerary({
        ...baseItinerary,
        daysCount,
        originStopId,
        group,
        styles,
        stops: [],
        updatedAt: new Date().toISOString(),
      });
      setSuggestions([]);
      setDroppedAlerts([]);
      return;
    }

    const result = autoOptimizeItinerary(
      uniqueIds,
      daysCount,
      originStopId,
      group,
      styles,
      destinations,
      transitStops
    );

    onChangeItinerary({
      ...baseItinerary,
      daysCount,
      originStopId,
      group,
      styles,
      stops: result.stops,
      updatedAt: new Date().toISOString(),
    });
    setSuggestions(result.suggestions);
    setDroppedAlerts(result.droppedDestinations);

    if (result.droppedDestinations.length > 0) {
      showToast(
        `Đã tự động tối ưu theo vùng & khung 08:00–17:00 (${result.droppedDestinations.length} điểm tạm tách để tránh quá tải).`
      );
    } else if (toastMessage) {
      showToast(toastMessage);
    }
  };

  const addOrRemoveDestination = (dest: Destination) => {
    const existsInStops = itinerary.stops.some((s) => s.destinationId === dest.id);
    const existsInDropped = droppedAlerts.some((d) => d.destination.id === dest.id);
    const exists = existsInStops || existsInDropped;

    const nextIds = exists
      ? Array.from(
          new Set([
            ...itinerary.stops.map((s) => s.destinationId),
            ...droppedAlerts.map((d) => d.destination.id),
          ])
        ).filter((id) => id !== dest.id)
      : Array.from(
          new Set([
            ...itinerary.stops.map((s) => s.destinationId),
            ...droppedAlerts.map((d) => d.destination.id),
            dest.id,
          ])
        );

    applyAutoOptimize(
      nextIds,
      itinerary.daysCount,
      itinerary.originStopId,
      itinerary.group,
      itinerary.styles,
      itinerary,
      exists
        ? `Đã bỏ “${dest.name}” và tối ưu lại lịch trình theo vùng.`
        : `Đã thêm “${dest.name}” và tự động sắp xếp tối ưu theo vùng & giờ.`
    );
  };

  const handleTrimOverflow = (onlyDay?: number) => {
    const trimmed = trimOverflowStops(
      itinerary.stops,
      itinerary.daysCount,
      destinations,
      originStop,
      onlyDay
    );
    onChangeItinerary({
      ...itinerary,
      stops: trimmed.stops,
      updatedAt: new Date().toISOString(),
    });
    if (trimmed.removedNames.length > 0) {
      showToast(`Đã tự động cắt ${trimmed.removedNames.length} điểm vượt giờ: ${trimmed.removedNames.join(', ')}.`);
    } else {
      showToast('Các điểm hiện tại đều nằm trong khung giờ tham quan hợp lệ.');
    }
  };

  const handleIncreaseDaysAndOptimize = () => {
    const nextDays = Math.min(7, itinerary.daysCount + 1);
    const allIds = Array.from(
      new Set([
        ...itinerary.stops.map((s) => s.destinationId),
        ...droppedAlerts.map((d) => d.destination.id),
      ])
    );
    const result = autoOptimizeItinerary(
      allIds,
      nextDays,
      itinerary.originStopId,
      itinerary.group,
      itinerary.styles,
      destinations,
      transitStops
    );
    onChangeItinerary({
      ...itinerary,
      daysCount: nextDays,
      stops: result.stops,
      updatedAt: new Date().toISOString(),
    });
    setSuggestions(result.suggestions);
    setDroppedAlerts(result.droppedDestinations);
    showToast(`Đã tăng lên ${nextDays} ngày và xếp lại lịch trình chuẩn giờ.`);
  };

  const handleRecalculateTimes = () => {
    if (itinerary.stops.length === 0) return;
    onChangeItinerary({
      ...itinerary,
      stops: recalculateTimelineStops(itinerary.stops, itinerary.daysCount, destinations, originStop),
      updatedAt: new Date().toISOString(),
    });
    showToast('Đã xếp lại thứ tự ban ngày (08:00–17:00) trước buổi tối và chuẩn hóa giờ di chuyển.');
  };

  const updateStop = (uid: string, patch: Partial<PlannedStop>) => {
    const updated = itinerary.stops.map((s) => (s.uid === uid ? { ...s, ...patch } : s));
    const needsRecalc = patch.durationHours !== undefined || patch.day !== undefined;
    onChangeItinerary({
      ...itinerary,
      stops: needsRecalc
        ? recalculateTimelineStops(updated, itinerary.daysCount, destinations, originStop)
        : updated,
      updatedAt: new Date().toISOString(),
    });
  };

  const removeStop = (uid: string) => {
    const remaining = itinerary.stops.filter((s) => s.uid !== uid);
    onChangeItinerary({
      ...itinerary,
      stops: recalculateTimelineStops(remaining, itinerary.daysCount, destinations, originStop),
      updatedAt: new Date().toISOString(),
    });
  };

  const moveStopOrder = (uid: string, direction: -1 | 1) => {
    const idx = itinerary.stops.findIndex((s) => s.uid === uid);
    if (idx < 0) return;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= itinerary.stops.length) return;
    const copy = [...itinerary.stops];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    onChangeItinerary({
      ...itinerary,
      stops: recalculateTimelineStops(copy, itinerary.daysCount, destinations, originStop),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDropOnStop = (targetUid: string) => {
    if (!dragUid || dragUid === targetUid) return;
    const fromIdx = itinerary.stops.findIndex((s) => s.uid === dragUid);
    const toIdx = itinerary.stops.findIndex((s) => s.uid === targetUid);
    if (fromIdx < 0 || toIdx < 0) return;

    const copy = [...itinerary.stops];
    const [moved] = copy.splice(fromIdx, 1);
    const targetDay = copy[toIdx >= fromIdx ? Math.max(0, toIdx - 1) : toIdx]?.day || moved.day;
    moved.day = targetDay;
    copy.splice(toIdx, 0, moved);

    onChangeItinerary({
      ...itinerary,
      stops: recalculateTimelineStops(copy, itinerary.daysCount, destinations, originStop),
      updatedAt: new Date().toISOString(),
    });
    setDragUid(null);
  };

  const handleShareLink = async () => {
    const encoded = encodeItineraryToQuery(itinerary);
    const url = `${window.location.origin}${window.location.pathname}?trip=${encoded}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Đã sao chép đường dẫn lịch trình vào bộ nhớ tạm.');
    } catch {
      window.history.replaceState(null, '', `?trip=${encoded}`);
      showToast('Đã cập nhật đường dẫn lịch trình trên thanh địa chỉ.');
    }
  };

  const handleSave = () => {
    onSaveItinerary({
      ...itinerary,
      updatedAt: new Date().toISOString(),
    });
    showToast('Đã lưu lịch trình vào trình duyệt.');
  };

  const handleLoadSample = () => {
    if (sampleItineraries.length > 0) {
      const sample = sampleItineraries[0];
      onChangeItinerary({
        ...sample,
        id: `trip_${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      showToast('Đã nạp lịch trình mẫu 3 ngày 2 đêm chuẩn theo vùng.');
    }
  };

  const daysArray = useMemo(
    () => Array.from({ length: itinerary.daysCount }, (_, i) => i + 1),
    [itinerary.daysCount]
  );

  const regionWarningDays = useMemo(() => {
    const warns: number[] = [];
    daysArray.forEach((day) => {
      const regions = new Set(
        itinerary.stops
          .filter((s) => s.day === day)
          .map((s) => destMap[s.destinationId]?.region)
          .filter(Boolean)
      );
      if (regions.has('north') && (regions.has('south') || regions.has('an_thoi'))) {
        warns.push(day);
      }
    });
    return warns;
  }, [daysArray, itinerary.stops, destMap]);

  const dayAnalyses = useMemo(() => {
    const map: Record<number, ReturnType<typeof analyzeDayScheduleWarnings>> = {};
    daysArray.forEach((day) => {
      const dayStops = itinerary.stops
        .filter((s) => s.day === day)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
      map[day] = analyzeDayScheduleWarnings(day, dayStops, destMap);
    });
    return map;
  }, [daysArray, itinerary.stops, destMap]);

  const totalOverflowStops = useMemo(
    () => Object.values(dayAnalyses).reduce((sum, a) => sum + a.overflowStopUids.length, 0),
    [dayAnalyses]
  );

  // Build selectable endpoints from itinerary origin + itinerary stops (plus fallback all destinations if sparse)
  const comparatorEndpoints = useMemo<EndpointItem[]>(() => {
    const map = new Map<string, EndpointItem>();
    if (originStop) {
      map.set(originStop.id, transitStopToEndpoint(originStop));
    }
    itinerary.stops.forEach((s) => {
      const d = destMap[s.destinationId];
      if (d && !map.has(d.id)) {
        map.set(d.id, destinationToEndpoint(d));
      }
    });
    if (map.size < 2) {
      destinations.slice(0, 8).forEach((d) => {
        if (!map.has(d.id)) map.set(d.id, destinationToEndpoint(d));
      });
    }
    return Array.from(map.values());
  }, [originStop, itinerary.stops, destMap, destinations]);

  return (
    <div className="space-y-8 print-only-full">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6 no-print">
        <div>
          <div className="text-xs font-semibold text-[#E1674C] mb-1.5">
            HÀNH TRÌNH CÁ NHÂN
          </div>
          <h2 className="text-3xl md:text-4xl font-semibold text-slate-900 tracking-tight">
            Tùy chỉnh hành trình của tôi
          </h2>
          <p className="text-sm text-slate-600 mt-2 max-w-2xl">
            Chỉnh sửa điểm dừng, khung giờ, thứ tự ngày và so sánh chuyển động các phương tiện di chuyển giữa bất kỳ 2 điểm nào trong hành trình của bạn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedItineraries.length > 0 && (
            <button
              type="button"
              onClick={() => setShowSavedDrawer((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[#E1674C]" />
              <span>Đã lưu ({savedItineraries.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Nạp mẫu 3N2Đ</span>
          </button>
        </div>
      </div>

      {/* Saved Trips Drawer inside Planner */}
      {showSavedDrawer && savedItineraries.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 no-print">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
            <span>Các lịch trình bạn đã lưu trên trình duyệt</span>
            <button
              type="button"
              onClick={() => setShowSavedDrawer(false)}
              className="text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Đóng
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {savedItineraries.map((trip) => (
              <div
                key={trip.id}
                className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => {
                    onChangeItinerary(trip);
                    setShowSavedDrawer(false);
                    showToast(`Đã mở lịch trình “${trip.title}”.`);
                  }}
                  className="text-left min-w-0 flex-1 cursor-pointer"
                >
                  <div className="text-xs font-semibold text-slate-900 truncate">{trip.title}</div>
                  <div className="text-[11px] text-slate-500 font-mono-data">
                    {trip.daysCount} ngày · {trip.stops.length} điểm
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteSavedItinerary(trip.id)}
                  aria-label="Xóa lịch trình đã lưu"
                  className="p-1.5 text-[#E1674C] hover:bg-[#E1674C]/10 rounded cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {feedbackMsg && (
        <div className="no-print px-4 py-3 rounded-lg bg-slate-900 text-white text-xs font-medium flex items-center justify-between">
          <span className="inline-flex items-center gap-2">
            <Check className="w-4 h-4 text-[#E1674C]" />
            {feedbackMsg}
          </span>
        </div>
      )}

      {/* BƯỚC 1: THIẾT LẬP CHUYẾN ĐI */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-5 no-print">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-lg font-semibold text-slate-900">Bước 1. Thiết lập chuyến đi</h3>
          <span className="text-xs text-slate-500">Có thể chỉnh sửa bất kỳ lúc nào</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tên lịch trình của bạn
            </label>
            <input
              type="text"
              value={itinerary.title}
              onChange={(e) =>
                onChangeItinerary({ ...itinerary, title: e.target.value })
              }
              placeholder="Ví dụ: Hành trình Phú Quốc cùng gia đình"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#E1674C]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Số ngày du lịch
            </label>
            <select
              value={itinerary.daysCount}
              onChange={(e) => {
                const nextDays = Number(e.target.value);
                const allIds = Array.from(
                  new Set([
                    ...itinerary.stops.map((s) => s.destinationId),
                    ...droppedAlerts.map((d) => d.destination.id),
                  ])
                );
                applyAutoOptimize(
                  allIds,
                  nextDays,
                  itinerary.originStopId,
                  itinerary.group,
                  itinerary.styles,
                  itinerary,
                  allIds.length > 0
                    ? `Đã tối ưu lại lịch trình cho ${nextDays} ngày (tách Bắc – Nam & xếp ngày chuyển vùng).`
                    : undefined
                );
              }}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                <option key={d} value={d}>
                  {d} ngày {d > 1 ? `${d - 1} đêm` : '(trong ngày)'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ngày bắt đầu
            </label>
            <input
              type="date"
              value={itinerary.startDate}
              onChange={(e) =>
                onChangeItinerary({ ...itinerary, startDate: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Điểm xuất phát
            </label>
            <select
              value={itinerary.originStopId}
              onChange={(e) => {
                const nextOrigin = e.target.value;
                const allIds = Array.from(
                  new Set([
                    ...itinerary.stops.map((s) => s.destinationId),
                    ...droppedAlerts.map((d) => d.destination.id),
                  ])
                );
                applyAutoOptimize(
                  allIds,
                  itinerary.daysCount,
                  nextOrigin,
                  itinerary.group,
                  itinerary.styles,
                  itinerary,
                  allIds.length > 0
                    ? 'Đã cập nhật tuyến di chuyển & tối ưu lại theo điểm xuất phát mới.'
                    : undefined
                );
              }}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              {originHubs.map((hub) => (
                <option key={hub.id} value={hub.id}>
                  {hub.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Đối tượng đồng hành
            </label>
            <select
              value={itinerary.group}
              onChange={(e) =>
                onChangeItinerary({
                  ...itinerary,
                  group: e.target.value as TravelGroup,
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="couple">Cặp đôi</option>
              <option value="family">Gia đình</option>
              <option value="friends">Nhóm bạn</option>
              <option value="solo">Du lịch một mình</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ngân sách dự kiến
            </label>
            <select
              value={itinerary.budget}
              onChange={(e) =>
                onChangeItinerary({
                  ...itinerary,
                  budget: e.target.value as TravelBudget,
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="budget">Tiết kiệm (Ưu tiên VinBus / tự túc)</option>
              <option value="moderate">Trung bình</option>
              <option value="luxury">Cao cấp (Nghỉ dưỡng & xe riêng)</option>
            </select>
          </div>

          <div className="lg:col-span-4 pt-1 space-y-4">
            <div>
              <div className="text-xs font-semibold text-slate-700 mb-2">Phong cách trải nghiệm</div>
              <div className="flex flex-wrap gap-2">
                {STYLE_OPTIONS.map((st) => {
                  const active = itinerary.styles.includes(st.id);
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => toggleStyle(st.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#E1674C] text-white border-[#E1674C]'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-start gap-2.5 pt-2 border-t border-slate-100 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={itinerary.includeHotelLeisure ?? true}
                onChange={(e) =>
                  onChangeItinerary({
                    ...itinerary,
                    includeHotelLeisure: e.target.checked,
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="mt-0.5 rounded border-slate-300 text-[#42AE85] focus:ring-[#42AE85] cursor-pointer"
              />
              <span className="text-xs text-slate-700 leading-relaxed">
                <strong className="font-semibold text-slate-900">
                  Tự động thêm khung giờ “Tự do nghỉ ngơi, tắm biển”
                </strong>{' '}
                vào những ngày ít điểm tham quan hoặc ngày trống (phù hợp với lịch trình dài 4, 5, 6+ ngày).
              </span>
            </label>
          </div>
        </div>
      </section>

      {/* BƯỚC 2: LỰA CHỌN ĐỊA ĐIỂM */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 no-print">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Bước 2. Chọn địa điểm muốn ghé thăm ({selectedIds.length} đã chọn)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Chọn hoặc bỏ địa điểm — lịch trình bên dưới sẽ <strong>tự động tối ưu ngay</strong> theo vùng (tách riêng Bắc đảo – Nam đảo, chỉ xếp điểm ngắn tiện tuyến vào ngày chuyển vùng) và khung giờ 08:00–17:00.
            </p>
          </div>
          <input
            type="text"
            value={pickerSearch}
            onChange={(e) => setPickerSearch(e.target.value)}
            placeholder="Lọc nhanh địa điểm..."
            className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg w-full md:w-56 focus:outline-none focus:border-[#E1674C]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setPickerRegion('all')}
            className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
              pickerRegion === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            Tất cả
          </button>
          {categories.regions.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setPickerRegion(r.id)}
              className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                pickerRegion === r.id ? 'bg-[#E1674C] text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {r.name}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 max-h-[340px] overflow-y-auto pr-1">
          {pickerDestinations.map((dest) => {
            const isSelected = selectedIds.includes(dest.id);
            const isDropped = !isSelected && droppedAlerts.some((d) => d.destination.id === dest.id);
            const isQuickStop = isShortEnRouteStop(dest);
            return (
              <div
                key={dest.id}
                onClick={() => addOrRemoveDestination(dest)}
                className={`rounded-lg border p-2.5 flex items-center gap-3 cursor-pointer transition-colors ${
                  isSelected
                    ? 'border-[#E1674C] bg-[#E1674C]/8'
                    : isDropped
                    ? 'border-amber-300 bg-amber-50/70'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="w-14 h-14 rounded-md overflow-hidden shrink-0 bg-slate-100">
                  <EditorialImage src={dest.images[0]} alt={dest.name} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-slate-900 truncate">{dest.name}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                    {getRegionLabel(dest.region)} · {dest.visit_duration}
                    {isQuickStop ? ' · Tiện tuyến' : ''}
                  </div>
                  <div
                    className={`text-[11px] font-semibold mt-1 ${
                      isDropped ? 'text-amber-800' : 'text-[#E1674C]'
                    }`}
                  >
                    {isSelected
                      ? '✓ Đã xếp lịch (bấm để bỏ)'
                      : isDropped
                      ? 'Tạm tách · bấm để bỏ'
                      : '+ Thêm vào chuyến'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Suggestions from Step 3 auto-optimizer */}
      {suggestions.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 no-print">
          <div className="text-xs font-semibold text-slate-900">
            Gợi ý điểm bổ sung khi lịch trình còn thời gian trống:
          </div>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((sug) => (
              <button
                key={sug.destination.id}
                type="button"
                onClick={() => {
                  addOrRemoveDestination(sug.destination);
                  setSuggestions((prev) =>
                    prev.filter((x) => x.destination.id !== sug.destination.id)
                  );
                }}
                className="inline-flex items-center gap-2 px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 hover:border-[#E1674C] text-left cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#E1674C] shrink-0" />
                <span>
                  <strong>{sug.destination.name}</strong> — {sug.reason}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Auto-trimmed notification banner when selected destinations exceed days budget */}
      {droppedAlerts.length > 0 && (
        <div className="bg-amber-50/90 rounded-xl border border-amber-300 p-4 space-y-3 no-print">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-xs font-semibold text-amber-950">
                  Đã tự động cắt {droppedAlerts.length} điểm để bảo đảm kết thúc tour ban ngày trước 17:00
                </div>
                <p className="text-xs text-amber-900">
                  Chỉ các điểm hoạt động buổi tối (VinWonders đến 19:30, Grand World, Sunset Town, Chợ đêm Phú Quốc) mới xếp sau 17:00. Các điểm còn lại cần tham quan ban ngày:
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {itinerary.daysCount < 7 && (
                <button
                  type="button"
                  onClick={handleIncreaseDaysAndOptimize}
                  className="px-3 py-1.5 text-xs font-semibold rounded-md bg-amber-900 text-white hover:bg-amber-950 cursor-pointer whitespace-nowrap"
                >
                  Tăng lên {itinerary.daysCount + 1} ngày &amp; xếp lại
                </button>
              )}
              <button
                type="button"
                onClick={() => setDroppedAlerts([])}
                className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-amber-300 bg-white text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                Đã hiểu
              </button>
            </div>
          </div>

          <ul className="space-y-1 text-xs text-amber-900 pl-6 list-disc">
            {droppedAlerts.map((item) => (
              <li key={item.destination.id}>
                <strong>{item.destination.name}</strong> — {item.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Global Overflow Recommendation Banner */}
      {totalOverflowStops > 0 && (
        <div className="bg-rose-50/90 rounded-xl border border-rose-300 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 no-print">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
            <div className="text-xs text-rose-950 leading-relaxed">
              <strong>Khuyến nghị bỏ bớt hoặc tự động cắt điểm vượt giờ ({totalOverflowStops} điểm):</strong>{' '}
              Tour ban ngày kết thúc lúc <strong>17:00</strong> (riêng Safari đóng 16:00; Rạch Vẹm &amp; Cụm đảo An Thới nên xong trước 16:30). Chỉ VinWonders, Grand World, Sunset Town và Chợ đêm mới phù hợp đi buổi tối.
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleTrimOverflow()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-rose-700 text-white hover:bg-rose-800 cursor-pointer whitespace-nowrap"
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>Tự động cắt {totalOverflowStops} điểm quá giờ</span>
            </button>
            {itinerary.daysCount < 7 && (
              <button
                type="button"
                onClick={handleIncreaseDaysAndOptimize}
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-rose-300 bg-white text-rose-900 hover:bg-rose-100 cursor-pointer whitespace-nowrap"
              >
                Tăng lên {itinerary.daysCount + 1} ngày
              </button>
            )}
          </div>
        </div>
      )}

      {/* Region Ping-Pong Advisory */}
      {regionWarningDays.length > 0 && (
        <div className="px-4 py-3 rounded-lg border border-[#FFCC00] bg-[#FFCC00]/12 text-xs text-slate-800 no-print">
          <strong>Gợi ý tối ưu lộ trình:</strong> Ngày {regionWarningDays.join(', ')} đang ghép cả điểm ở Bắc đảo và Nam đảo (cách nhau ~45–50 km). Bạn có thể kéo thả tách sang ngày khác hoặc tăng số ngày để lịch trình nhẹ nhàng hơn.
        </div>
      )}

      {/* BƯỚC 3, 4, 5: HIỂN THỊ LỊCH TRÌNH (3 CHẾ ĐỘ XEM, MÔ HÌNH DI CHUYỂN TÍCH HỢP TRONG TIMELINE) */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {/* Toolbar */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 no-print">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-slate-900 mr-2">Chế độ xem:</span>
            {[
              { id: 'timeline', label: 'Timeline & Mô hình di chuyển', icon: ListOrdered },
              { id: 'map', label: 'Map View', icon: MapIcon },
              { id: 'day', label: 'Day View', icon: Calendar },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setViewMode(tab.id as 'timeline' | 'map' | 'day')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    active ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {comparatorEndpoints.length >= 2 && (
              <button
                type="button"
                onClick={() => setShowLegComparatorPanel((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                  showLegComparatorPanel
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-[#E1674C]" />
                <span>So sánh phương tiện (2 điểm)</span>
              </button>
            )}
            {itinerary.stops.length > 0 && (
              <button
                type="button"
                onClick={handleRecalculateTimes}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5 text-[#24A4D3]" />
                <span>Xếp lại giờ hợp lý</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#E1674C] text-white hover:bg-[#c9543a] cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Lưu lịch trình</span>
            </button>
            <button
              type="button"
              onClick={handleShareLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Chia sẻ link</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>In / Xuất PDF</span>
            </button>
            <button
              type="button"
              onClick={() => exportItineraryAsPng(itinerary, destinations, originStop?.name)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Xuất ảnh PNG</span>
            </button>
          </div>
        </div>

        {/* Interactive Header (Hidden in Print since dedicated Print Sheet renders below) */}
        <div className="p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
          <div>
            <h3 className="text-xl font-semibold text-slate-900">{itinerary.title}</h3>
            <div className="text-xs text-slate-500 mt-1">
              {itinerary.daysCount} ngày · Khởi hành {formatDateVi(itinerary.startDate)} ·{' '}
              {itinerary.stops.length} điểm tham quan
            </div>
          </div>
          {viewMode === 'map' && (
            <div className="flex flex-wrap gap-1.5 no-print">
              <button
                type="button"
                onClick={() => setActiveDayFilter('all')}
                className={`px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                  activeDayFilter === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Tất cả ngày
              </button>
              {daysArray.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setActiveDayFilter(d)}
                  className={`px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                    activeDayFilter === d ? 'bg-[#E1674C] text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  Ngày {String(d).padStart(2, '0')}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Interactive Animated Multi-Mode Comparator between any 2 points */}
        {showLegComparatorPanel && comparatorEndpoints.length >= 2 && (
          <div className="px-6 pt-5 pb-1 no-print">
            <LegTransportComparator
              endpoints={comparatorEndpoints}
              initialFromId={comparatorEndpoints[0]?.id}
              initialToId={comparatorEndpoints[1]?.id}
              title="Mô hình chuyển động: So sánh phương tiện giữa 2 điểm bất kỳ"
            />
          </div>
        )}

        {/* Body (Screen interactive view) */}
        <div className="p-6 no-print">
          {itinerary.stops.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm text-slate-600">
                Lịch trình hiện chưa có địa điểm nào. Hãy chọn các điểm ở Bước 2 hoặc nạp lịch trình mẫu 3N2Đ.
              </p>
              <button
                type="button"
                onClick={handleLoadSample}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#E1674C] text-white cursor-pointer"
              >
                Nạp lịch trình mẫu 3 ngày 2 đêm
              </button>
            </div>
          ) : viewMode === 'map' ? (
            <PhuQuocMap
              mode="planner"
              destinations={destinations}
              categories={categories}
              plannerStops={itinerary.stops}
              plannerActiveDay={activeDayFilter}
              heightClass="h-[520px]"
              onSelectDestination={onSelectDestination}
            />
          ) : viewMode === 'day' ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {daysArray.map((day) => {
                const dayStops = itinerary.stops
                  .filter((s) => s.day === day)
                  .sort((a, b) => a.startTime.localeCompare(b.startTime));
                const regionNames = Array.from(
                  new Set(
                    dayStops
                      .map((s) => destMap[s.destinationId]?.region)
                      .filter(Boolean)
                      .map((r) => getRegionLabel(r!))
                  )
                );
                const leisure = computeDayLeisureSuggestion(
                  day,
                  dayStops,
                  itinerary.daysCount,
                  itinerary.includeHotelLeisure ?? true
                );

                const dayEntries: Array<
                  | { kind: 'stop'; sortHour: number; stop: PlannedStop }
                  | { kind: 'leisure'; sortHour: number; leisure: NonNullable<typeof leisure> }
                > = dayStops.map((stop) => ({
                  kind: 'stop',
                  sortHour: parseTimeToHours(stop.startTime),
                  stop,
                }));
                if (leisure) {
                  dayEntries.push({ kind: 'leisure', sortHour: leisure.sortHour, leisure });
                }
                dayEntries.sort((a, b) => a.sortHour - b.sortHour);

                const analysis = dayAnalyses[day] || {
                  stopWarnings: {},
                  overflowStopUids: [],
                  summaryWarning: null,
                };

                return (
                  <div
                    key={day}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                      <div>
                        <div className="text-xs font-semibold text-[#E1674C]">
                          NGÀY {String(day).padStart(2, '0')}
                        </div>
                        <div className="text-base font-semibold text-slate-900 mt-0.5">
                          {regionNames.length > 0
                            ? `Khám phá ${regionNames.join(' · ')}`
                            : leisure
                            ? 'Tự do nghỉ ngơi, tắm biển'
                            : 'Ngày tự do'}
                        </div>
                      </div>
                      <span className="text-xs font-mono-data text-slate-500">
                        {dayStops.length > 0 ? `${dayStops.length} điểm` : 'Nghỉ dưỡng'}
                      </span>
                    </div>

                    {analysis.summaryWarning && (
                      <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900 space-y-2">
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-700 shrink-0 mt-0.5" />
                          <span>{analysis.summaryWarning}</span>
                        </div>
                        {analysis.overflowStopUids.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleTrimOverflow(day)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded bg-rose-700 text-white hover:bg-rose-800 cursor-pointer"
                          >
                            <Scissors className="w-3 h-3" />
                            <span>Cắt điểm vượt 17:00 của Ngày {day}</span>
                          </button>
                        )}
                      </div>
                    )}

                    {dayEntries.length === 0 ? (
                      <p className="text-xs text-slate-500 italic">
                        Chưa có điểm tham quan trong ngày này. Bạn có thể chuyển điểm từ ngày khác sang hoặc nghỉ dưỡng tự do.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {dayEntries.map((entry) => {
                          if (entry.kind === 'leisure') {
                            return (
                              <div
                                key={entry.leisure.id}
                                className="rounded-lg border border-[#42AE85]/35 bg-[#F4FAF8] p-3.5 space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="font-mono-data text-xs font-semibold text-[#0F766E] shrink-0">
                                      {entry.leisure.timeRange}
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                                      <Sun className="w-3.5 h-3.5 text-[#42AE85] shrink-0" />
                                      {entry.leisure.title}
                                    </span>
                                  </div>
                                  <span className="text-[11px] text-[#0F766E] font-mono-data shrink-0">
                                    {entry.leisure.durationText}
                                  </span>
                                </div>
                                <div className="text-xs text-slate-600 leading-relaxed">
                                  {entry.leisure.subtitle}
                                </div>
                              </div>
                            );
                          }

                          const { stop } = entry;
                          const dest = destMap[stop.destinationId];
                          if (!dest) return null;
                          const snappedHours = snapDurationHours(stop.durationHours);
                          const stopWarn = analysis.stopWarnings[stop.uid];
                          return (
                            <div
                              key={stop.uid}
                              className={`bg-white rounded-lg border p-3.5 space-y-2 ${
                                stopWarn?.severity === 'error'
                                  ? 'border-rose-300'
                                  : 'border-slate-200'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className={`font-mono-data text-xs font-semibold shrink-0 ${
                                      stopWarn?.severity === 'error'
                                        ? 'text-rose-700'
                                        : 'text-[#E1674C]'
                                    }`}
                                  >
                                    {formatTimeRange(stop.startTime, snappedHours)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onSelectDestination(dest)}
                                    className="text-sm font-semibold text-slate-900 hover:text-[#E1674C] text-left truncate cursor-pointer"
                                  >
                                    {dest.name}
                                  </button>
                                </div>
                                <span className="text-[11px] text-slate-500 font-mono-data shrink-0">
                                  {formatDurationLabel(snappedHours)}
                                </span>
                              </div>
                              <div className="text-xs text-slate-600">
                                Di chuyển: <strong className="text-slate-800">{stop.transportFromPrev}</strong>
                              </div>
                              {stop.notes && (
                                <div className="text-xs text-slate-500">{stop.notes}</div>
                              )}
                              {stopWarn && (
                                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-rose-100 text-[11px] text-rose-800">
                                  <span>{stopWarn.message}</span>
                                  <button
                                    type="button"
                                    onClick={() => removeStop(stop.uid)}
                                    className="px-2 py-0.5 rounded bg-rose-100 hover:bg-rose-200 font-semibold text-rose-900 shrink-0 cursor-pointer"
                                  >
                                    Bỏ điểm
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            /* TIMELINE VIEW (Editable + Drag-and-Drop + Integrated Animated Route Model per Day) */
            <div className="space-y-10">
              {daysArray.map((day) => {
                const dayStops = itinerary.stops
                  .filter((s) => s.day === day)
                  .sort((a, b) => a.startTime.localeCompare(b.startTime));
                const prevDayStops = itinerary.stops
                  .filter((s) => s.day === day - 1)
                  .sort((a, b) => a.startTime.localeCompare(b.startTime));
                const nextDayStops = itinerary.stops
                  .filter((s) => s.day === day + 1)
                  .sort((a, b) => a.startTime.localeCompare(b.startTime));
                const transitionInfo = detectTransitionDayInfo(
                  dayStops,
                  prevDayStops,
                  nextDayStops,
                  destMap
                );
                const regionsText = Array.from(
                  new Set(
                    dayStops
                      .map((s) => destMap[s.destinationId]?.region)
                      .filter(Boolean)
                      .map((r) => getRegionLabel(r!))
                  )
                ).join(' · ');
                const leisure = computeDayLeisureSuggestion(
                  day,
                  dayStops,
                  itinerary.daysCount,
                  itinerary.includeHotelLeisure ?? true
                );

                const { legByStopUid, totalDistanceKm } = computeDayLegs(
                  day,
                  dayStops,
                  destMap,
                  originStop
                );

                const timelineEntries: Array<
                  | { kind: 'stop'; sortHour: number; stop: PlannedStop }
                  | { kind: 'leisure'; sortHour: number; leisure: NonNullable<typeof leisure> }
                > = dayStops.map((stop) => ({
                  kind: 'stop',
                  sortHour: parseTimeToHours(stop.startTime),
                  stop,
                }));
                if (leisure) {
                  timelineEntries.push({ kind: 'leisure', sortHour: leisure.sortHour, leisure });
                }
                timelineEntries.sort((a, b) => a.sortHour - b.sortHour);

                const analysis = dayAnalyses[day] || {
                  stopWarnings: {},
                  overflowStopUids: [],
                  summaryWarning: null,
                };

                return (
                  <div key={day} className="space-y-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-2.5">
                      <div className="space-y-0.5">
                        <h4 className="text-base font-semibold text-slate-900">
                          NGÀY {String(day).padStart(2, '0')}
                          {regionsText
                            ? ` — ${transitionInfo.isTransition ? 'CHUYỂN VÙNG · ' : 'KHÁM PHÁ '}${regionsText.toUpperCase()}`
                            : leisure
                            ? ' — TỰ DO NGHỈ NGƠI, TẮM BIỂN'
                            : ''}
                        </h4>
                        {transitionInfo.directionLabel && (
                          <div className="text-xs font-medium text-[#0F766E]">
                            {transitionInfo.directionLabel}
                          </div>
                        )}
                      </div>
                      <span className="text-xs text-slate-500 font-mono-data">
                        {dayStops.length > 0
                          ? `${dayStops.length} điểm dừng${totalDistanceKm > 0 ? ` · ~${totalDistanceKm} km` : ''}`
                          : 'Nghỉ dưỡng tự do'}
                      </span>
                    </div>

                    {analysis.summaryWarning && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                          <span>{analysis.summaryWarning}</span>
                        </div>
                        {analysis.overflowStopUids.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleTrimOverflow(day)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-rose-700 text-white hover:bg-rose-800 shrink-0 cursor-pointer"
                          >
                            <Scissors className="w-3.5 h-3.5" />
                            <span>Tự động cắt điểm vượt giờ</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Integrated Animated Route Movement Model for this Day */}
                    <DayRouteModelCard
                      day={day}
                      dayStops={dayStops}
                      daysCount={itinerary.daysCount}
                      includeHotelLeisure={itinerary.includeHotelLeisure ?? true}
                      destMap={destMap}
                      originStop={originStop}
                      analysis={analysis}
                      hasCrossIslandWarning={regionWarningDays.includes(day)}
                      transitionLabel={transitionInfo.directionLabel}
                      selectedStopUid={selectedTimelineStopUid}
                      onSelectStopUid={setSelectedTimelineStopUid}
                    />

                    {timelineEntries.length === 0 ? (
                      <div className="p-4 rounded-lg border border-dashed border-slate-200 text-xs text-slate-500">
                        Chưa có điểm nào trong Ngày {day}. Chọn ngày khác trong danh sách bên dưới để phân bổ sang ngày này.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {timelineEntries.map((entry) => {
                          if (entry.kind === 'leisure') {
                            return (
                              <div
                                key={entry.leisure.id}
                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-[#42AE85]/35 bg-[#F4FAF8]"
                              >
                                <div className="flex items-start gap-3 min-w-0">
                                  <div className="w-10 h-10 rounded-lg bg-white border border-[#42AE85]/30 flex items-center justify-center shrink-0">
                                    <Sun className="w-5 h-5 text-[#42AE85]" />
                                  </div>
                                  <div className="min-w-0 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-mono-data text-xs font-semibold text-[#0F766E]">
                                        {entry.leisure.timeRange}
                                      </span>
                                      <span className="text-slate-300">·</span>
                                      <span className="text-sm font-semibold text-slate-900">
                                        {entry.leisure.title}
                                      </span>
                                      <span className="text-xs text-[#0F766E] font-mono-data">
                                        · {entry.leisure.durationText}
                                      </span>
                                    </div>
                                    <p className="text-xs text-slate-600 leading-relaxed">
                                      {entry.leisure.subtitle}
                                    </p>
                                  </div>
                                </div>
                                <span className="text-[11px] text-slate-500 shrink-0">
                                  Gợi ý tự động cho ngày ít điểm
                                </span>
                              </div>
                            );
                          }

                          const { stop } = entry;
                          const dest = destMap[stop.destinationId];
                          if (!dest) return null;
                          const snappedHours = snapDurationHours(stop.durationHours);
                          const stopWarn = analysis.stopWarnings[stop.uid];
                          const timeWindow = getDestinationTimeWindow(dest.id);
                          const legInfo = legByStopUid[stop.uid];
                          const isHighlighted = selectedTimelineStopUid === stop.uid;
                          const isQuickEnRoute = isShortEnRouteStop(dest);

                          return (
                            <React.Fragment key={stop.uid}>
                              {legInfo?.hasLunchBefore && legInfo.lunchWindow && (
                                <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-lg border border-amber-200 bg-amber-50/70 text-xs text-amber-950">
                                  <Utensils className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                                  <span>
                                    <strong className="font-semibold">Nghỉ trưa &amp; ăn địa phương</strong>{' '}
                                    <span className="font-mono-data text-amber-800">({legInfo.lunchWindow})</span> —
                                    Nghỉ ngơi gần {legInfo.fromShortLabel} trước chặng tiếp theo.
                                  </span>
                                </div>
                              )}

                              <div
                                draggable
                                onClick={() => setSelectedTimelineStopUid(stop.uid)}
                                onDragStart={() => setDragUid(stop.uid)}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={() => handleDropOnStop(stop.uid)}
                                className={`rounded-xl border transition-colors ${
                                  stopWarn?.severity === 'error'
                                    ? 'border-rose-300 bg-rose-50/30'
                                    : isHighlighted
                                    ? 'border-slate-900 bg-white ring-1 ring-slate-900/10'
                                    : 'border-slate-200 bg-white hover:border-slate-300'
                                }`}
                              >
                                {/* Inline movement leg annotation bar */}
                                {legInfo && (
                                  <div className="px-3.5 py-1.5 bg-slate-50/80 border-b border-slate-100 rounded-t-xl flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                      <span
                                        className="inline-flex items-center justify-center w-4 h-4 rounded text-white shrink-0"
                                        style={{ backgroundColor: legInfo.isCrossIsland ? '#D97706' : legInfo.modeColor }}
                                      >
                                        <ModeIcon mode={legInfo.mode} className="w-2.5 h-2.5" />
                                      </span>
                                      <span className="font-mono-data font-semibold text-slate-800">
                                        Chặng {String(legInfo.index + 1).padStart(2, '0')}:
                                      </span>
                                      <span>
                                        {legInfo.fromShortLabel} → {legInfo.toShortLabel}
                                      </span>
                                      <span className="font-mono-data text-slate-500">
                                        ({legInfo.departureTime} → {legInfo.arrivalTime}
                                        {legInfo.distanceKm != null ? ` · ~${legInfo.distanceKm} km` : ''} · {legInfo.travelMinutesLabel})
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2.5 shrink-0">
                                      {isQuickEnRoute && (
                                        <span className="text-[10.5px] font-semibold text-[#0F766E]">
                                          Điểm ngắn tiện tuyến
                                        </span>
                                      )}
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          const dayOrdered = dayStops;
                                          const idxInDay = dayOrdered.findIndex((s) => s.uid === stop.uid);
                                          const prevStop = idxInDay > 0 ? dayOrdered[idxInDay - 1] : null;
                                          const fromEndpointId = prevStop
                                            ? prevStop.destinationId
                                            : day === 1 && originStop
                                            ? originStop.id
                                            : comparatorEndpoints[0]?.id || dest.id;
                                          setLegCompareTarget({
                                            fromId: fromEndpointId,
                                            toId: dest.id,
                                            stopUid: stop.uid,
                                            title: `Chặng ${String(legInfo.index + 1).padStart(2, '0')}: ${legInfo.fromShortLabel} → ${legInfo.toShortLabel}`,
                                          });
                                        }}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-200 bg-white text-[10.5px] font-semibold text-slate-700 hover:border-[#E1674C] hover:text-[#E1674C] transition-colors cursor-pointer whitespace-nowrap"
                                      >
                                        <ArrowLeftRight className="w-3 h-3" />
                                        <span>So sánh xe</span>
                                      </button>
                                    </div>
                                  </div>
                                )}

                                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-3.5">
                                  <div className="flex items-start gap-3 flex-1 min-w-0">
                                    <div
                                      className="mt-1.5 text-slate-400 cursor-grab no-print"
                                      title="Kéo thả để sắp xếp thứ tự"
                                    >
                                      <GripVertical className="w-4 h-4" />
                                    </div>

                                    <div className="w-16 h-14 rounded-lg overflow-hidden shrink-0 bg-slate-100">
                                      <EditorialImage src={dest.images[0]} alt={dest.name} />
                                    </div>

                                    <div className="min-w-0 flex-1 space-y-1">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span
                                          className={`font-mono-data text-xs font-semibold ${
                                            stopWarn?.severity === 'error'
                                              ? 'text-rose-700'
                                              : 'text-[#E1674C]'
                                          }`}
                                        >
                                          {formatTimeRange(stop.startTime, snappedHours)}
                                        </span>
                                        <span className="text-slate-300">·</span>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            onSelectDestination(dest);
                                          }}
                                          className="text-sm font-semibold text-slate-900 hover:text-[#E1674C] text-left cursor-pointer"
                                        >
                                          {dest.name}
                                        </button>
                                        <span className="text-xs text-slate-500">
                                          · {getRegionLabel(dest.region)} · Khung hợp lệ: {timeWindow.openingLabel}
                                        </span>
                                      </div>

                                      <div className="text-xs text-slate-600">
                                        Phương tiện gợi ý:{' '}
                                        <input
                                          type="text"
                                          value={stop.transportFromPrev}
                                          onClick={(e) => e.stopPropagation()}
                                          onChange={(e) =>
                                            updateStop(stop.uid, { transportFromPrev: e.target.value })
                                          }
                                          className="inline-block w-64 max-w-full px-2 py-0.5 text-xs border border-slate-200 rounded bg-slate-50 text-slate-800"
                                        />
                                      </div>

                                      <input
                                        type="text"
                                        value={stop.notes}
                                        onClick={(e) => e.stopPropagation()}
                                        onChange={(e) => updateStop(stop.uid, { notes: e.target.value })}
                                        placeholder="Ghi chú cá nhân cho điểm này..."
                                        className="w-full text-xs text-slate-500 border-b border-transparent hover:border-slate-200 focus:border-[#E1674C] focus:outline-none py-0.5 bg-transparent"
                                      />
                                    </div>
                                  </div>

                                  {/* Controls: Start Time, Duration, Day select, Reorder, Delete */}
                                  <div
                                    className="flex flex-wrap items-center gap-2 shrink-0 no-print"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <label className="inline-flex items-center gap-1 text-xs text-slate-600">
                                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                                      <input
                                        type="time"
                                        value={stop.startTime}
                                        onChange={(e) =>
                                          updateStop(stop.uid, { startTime: e.target.value })
                                        }
                                        className="px-2 py-1 border border-slate-200 rounded text-xs font-mono-data bg-white"
                                      />
                                    </label>

                                    <select
                                      value={snappedHours}
                                      onChange={(e) =>
                                        updateStop(stop.uid, { durationHours: Number(e.target.value) })
                                      }
                                      className="px-2 py-1 border border-slate-200 rounded text-xs bg-white font-mono-data"
                                    >
                                      {[1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8].map((h) => (
                                        <option key={h} value={h}>
                                          {h} giờ
                                        </option>
                                      ))}
                                    </select>

                                    <select
                                      value={stop.day}
                                      onChange={(e) =>
                                        updateStop(stop.uid, { day: Number(e.target.value) })
                                      }
                                      className="px-2 py-1 border border-slate-200 rounded text-xs bg-white"
                                    >
                                      {daysArray.map((dNum) => (
                                        <option key={dNum} value={dNum}>
                                          Ngày {dNum}
                                        </option>
                                      ))}
                                    </select>

                                    <button
                                      type="button"
                                      onClick={() => moveStopOrder(stop.uid, -1)}
                                      title="Đưa lên"
                                      className="p-1.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer bg-white"
                                    >
                                      <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => moveStopOrder(stop.uid, 1)}
                                      title="Đưa xuống"
                                      className="p-1.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer bg-white"
                                    >
                                      <ArrowDown className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeStop(stop.uid)}
                                      title="Xóa điểm khỏi lịch trình"
                                      className="p-1.5 rounded border border-slate-200 text-[#E1674C] hover:bg-[#E1674C]/10 cursor-pointer bg-white"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {stopWarn && (
                                  <div className="px-3.5 py-2 border-t border-rose-200 bg-rose-50/80 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-900 rounded-b-xl">
                                    <span className="inline-flex items-center gap-1.5">
                                      <AlertTriangle className="w-3.5 h-3.5 text-rose-700 shrink-0" />
                                      <span>{stopWarn.message}</span>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        removeStop(stop.uid);
                                      }}
                                      className="px-2.5 py-1 text-[11px] font-semibold rounded bg-rose-700 text-white hover:bg-rose-800 cursor-pointer shrink-0"
                                    >
                                      Bỏ địa điểm này
                                    </button>
                                  </div>
                                )}
                              </div>
                            </React.Fragment>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Dedicated Editorial Print Sheet (Only visible when Printing / Saving PDF) */}
        <div className="hidden print:block p-6 space-y-6 bg-white text-slate-900">
          <div className="border-t-4 border-[#E1674C] pt-4 pb-5 border-b border-slate-200 space-y-2">
            <div className="text-[11px] font-semibold tracking-wider text-[#E1674C]">
              KHÁM PHÁ ĐẢO NGỌC · LỊCH TRÌNH DU LỊCH PHÚ QUỐC
            </div>
            <h2 className="font-editorial text-2xl font-bold text-slate-900 leading-snug">
              {itinerary.title || 'Lịch trình khám phá Phú Quốc'}
            </h2>
            <div className="text-xs text-slate-600">
              {itinerary.daysCount} ngày · Khởi hành {formatDateVi(itinerary.startDate)} ·{' '}
              {itinerary.stops.length} điểm tham quan
              {originStop ? ` · Xuất phát: ${originStop.name}` : ''}
            </div>
          </div>

          <div className="space-y-5">
            {daysArray.map((day) => {
              const dayStops = itinerary.stops
                .filter((s) => s.day === day)
                .sort((a, b) => a.startTime.localeCompare(b.startTime));
              const regionNames = Array.from(
                new Set(
                  dayStops
                    .map((s) => destMap[s.destinationId]?.region)
                    .filter(Boolean)
                    .map((r) => getRegionLabel(r!))
                )
              );
              const totalHours = dayStops.reduce(
                (sum, s) => sum + snapDurationHours(s.durationHours || 2),
                0
              );
              const hasCrossIsland = regionWarningDays.includes(day);
              const leisure = computeDayLeisureSuggestion(
                day,
                dayStops,
                itinerary.daysCount,
                itinerary.includeHotelLeisure ?? true
              );

              const printEntries: Array<
                | { kind: 'stop'; sortHour: number; stop: PlannedStop }
                | { kind: 'leisure'; sortHour: number; leisure: NonNullable<typeof leisure> }
              > = dayStops.map((stop) => ({
                kind: 'stop',
                sortHour: parseTimeToHours(stop.startTime),
                stop,
              }));
              if (leisure) {
                printEntries.push({ kind: 'leisure', sortHour: leisure.sortHour, leisure });
              }
              printEntries.sort((a, b) => a.sortHour - b.sortHour);

              return (
                <div
                  key={day}
                  className="print-avoid-break rounded-xl border border-slate-200 p-5 space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-bold text-[#E1674C]">
                        NGÀY {String(day).padStart(2, '0')}
                      </span>
                      <span className="font-editorial text-base font-semibold text-slate-900">
                        ·{' '}
                        {regionNames.length > 0
                          ? `Khám phá ${regionNames.join(' · ')}`
                          : leisure
                          ? 'Tự do nghỉ ngơi, tắm biển'
                          : 'Ngày tự do'}
                      </span>
                    </div>
                    <span className="font-mono-data text-xs text-slate-500">
                      {dayStops.length > 0
                        ? `${dayStops.length} điểm · ~${formatDurationLabel(totalHours)}`
                        : 'Nghỉ dưỡng tự do'}
                    </span>
                  </div>

                  {hasCrossIsland && (
                    <div className="text-[11px] bg-amber-50 border border-amber-200 text-amber-900 rounded-md px-3 py-1.5">
                      Lưu ý lộ trình: Ngày này có điểm ở cả Bắc đảo và Nam đảo (~45–50 km), nên cộng thêm ~1 giờ di chuyển.
                    </div>
                  )}

                  {dayAnalyses[day]?.summaryWarning && (
                    <div className="text-[11px] bg-rose-50 border border-rose-200 text-rose-900 rounded-md px-3 py-1.5">
                      {dayAnalyses[day].summaryWarning}
                    </div>
                  )}

                  {printEntries.length === 0 ? (
                    <p className="text-xs text-slate-500 italic">
                      Ngày tự do nghỉ dưỡng / chưa gán điểm tham quan.
                    </p>
                  ) : (
                    <div className="space-y-3 pt-1">
                      {printEntries.map((entry) => {
                        if (entry.kind === 'leisure') {
                          return (
                            <div key={entry.leisure.id} className="flex items-start gap-4">
                              <div className="w-32 shrink-0">
                                <div className="font-mono-data text-xs font-semibold text-[#0F766E]">
                                  {entry.leisure.timeRange}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {entry.leisure.durationText}
                                </div>
                              </div>

                              <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                <span className="w-2.5 h-2.5 rounded-full shrink-0 mt-1.5 bg-[#42AE85]" />
                                <div className="min-w-0 space-y-0.5">
                                  <div className="text-sm font-semibold text-[#0F766E]">
                                    {entry.leisure.title}
                                  </div>
                                  <div className="text-xs text-slate-600">
                                    {entry.leisure.subtitle}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        }

                        const { stop } = entry;
                        const dest = destMap[stop.destinationId];
                        if (!dest) return null;
                        const snappedHours = snapDurationHours(stop.durationHours);
                        return (
                          <div key={stop.uid} className="flex items-start gap-4">
                            <div className="w-32 shrink-0">
                              <div className="font-mono-data text-xs font-semibold text-[#E1674C]">
                                {formatTimeRange(stop.startTime, snappedHours)}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {formatDurationLabel(snappedHours)}
                              </div>
                            </div>

                            <div className="flex items-start gap-2.5 flex-1 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0 mt-1.5"
                                style={{ backgroundColor: getRegionColor(dest.region) }}
                              />
                              <div className="min-w-0 space-y-0.5">
                                <div className="text-sm font-semibold text-slate-900">{dest.name}</div>
                                <div className="text-xs text-slate-600">
                                  {getRegionLabel(dest.region)} · {stop.transportFromPrev}
                                </div>
                                {stop.notes && (
                                  <div className="text-[11px] text-slate-500">{stop.notes}</div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
            <span>Khám Phá Đảo Ngọc · Phú Quốc Interactive Travel Guide</span>
            <span>Giờ tham quan & phương tiện gợi ý theo khoảng cách thực tế trên đảo</span>
          </div>
        </div>

        {/* Bottom Export Hint */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 no-print">
          <span>
            Dữ liệu lịch trình được lưu cục bộ trên trình duyệt (Local Storage) và sẵn sàng đồng bộ tài khoản sau này.
          </span>
          <button
            type="button"
            onClick={() => exportItineraryAsPng(itinerary, destinations, originStop?.name)}
            className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Tải bản ảnh PNG
          </button>
        </div>
      </section>

      <LegTransportCompareModal
        open={Boolean(legCompareTarget)}
        onClose={() => setLegCompareTarget(null)}
        endpoints={comparatorEndpoints}
        initialFromId={legCompareTarget?.fromId}
        initialToId={legCompareTarget?.toId}
        title={legCompareTarget?.title}
        onApplyMode={(applyText, opt) => {
          if (legCompareTarget?.stopUid) {
            updateStop(legCompareTarget.stopUid, { transportFromPrev: applyText });
            showToast(`Đã cập nhật phương tiện: ${opt.label}`);
          }
        }}
      />
    </div>
  );
};
