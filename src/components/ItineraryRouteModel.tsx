import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Anchor,
  Bus,
  CableCar,
  Car,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Footprints,
  Navigation,
  Pause,
  Play,
  Utensils,
} from 'lucide-react';
import type {
  Destination,
  PlannedStop,
  RegionId,
  TransitStop,
} from '@/src/types/travel';
import { estimateRoadDistanceKm } from '@/src/utils/geo';
import {
  type DayScheduleAnalysis,
  computeDayLeisureSuggestion,
  estimateTravelHours,
  formatDurationLabel,
  formatHour,
  formatTimeRange,
  getRegionColor,
  getRegionLabel,
  isShortEnRouteStop,
  parseTimeToHours,
  snapDurationHours,
} from '@/src/utils/plannerEngine';

export type RouteVehicleMode =
  | 'bus'
  | 'electric_car'
  | 'taxi'
  | 'motorbike'
  | 'cano'
  | 'cable_car'
  | 'walk'
  | 'car';

interface ModelNode {
  id: string;
  code: string;
  label: string;
  shortLabel: string;
  subLabel: string;
  x: number;
  y: number;
  color: string;
  kind: 'origin' | 'stop';
  dest?: Destination;
  stop?: PlannedStop;
  timeLabel?: string;
  hasError?: boolean;
  isShortStop?: boolean;
}

export interface MovementLegInfo {
  index: number;
  id: string;
  fromLabel: string;
  fromShortLabel: string;
  toLabel: string;
  toShortLabel: string;
  distanceKm: number | null;
  travelHours: number;
  travelMinutesLabel: string;
  departureTime: string;
  arrivalTime: string;
  visitTimeRange: string;
  durationLabel: string;
  mode: RouteVehicleMode;
  modeLabel: string;
  modeShort: string;
  modeColor: string;
  transportText: string;
  practicalNote: string;
  isCrossIsland: boolean;
  hasLunchBefore: boolean;
  lunchWindow: string | null;
  isShortStop: boolean;
  stopUid: string;
}

interface InternalLeg extends MovementLegInfo {
  fromNode: ModelNode;
  toNode: ModelNode;
  pathD: string;
  midX: number;
  midY: number;
  isWaterLeg: boolean;
  isCableLeg: boolean;
  dest: Destination;
  stop: PlannedStop;
  warningMessage?: string;
  warningSeverity?: 'error' | 'warning';
}

export const MODE_META: Record<
  RouteVehicleMode,
  { label: string; short: string; color: string; dash?: string }
> = {
  bus: { label: 'Xe buýt điện VinBus', short: 'VinBus', color: '#42AE85' },
  electric_car: { label: 'Xe điện nội khu', short: 'Xe điện', color: '#0D9488' },
  taxi: { label: 'Taxi điện / Ô-tô', short: 'Taxi / Ô-tô', color: '#24A4D3' },
  car: { label: 'Ô-tô / Xe riêng', short: 'Ô-tô', color: '#2563EB' },
  motorbike: { label: 'Xe máy / Tự lái', short: 'Xe máy', color: '#E1674C' },
  cano: { label: 'Cano cao tốc vượt biển', short: 'Cano', color: '#0284C7', dash: '8 5' },
  cable_car: { label: 'Cáp treo 3 dây Hòn Thơm', short: 'Cáp treo', color: '#D97706' },
  walk: { label: 'Đi bộ tham quan', short: 'Đi bộ', color: '#475569', dash: '3 4' },
};

export function inferTransportMode(transportText: string, destId: string): RouteVehicleMode {
  const t = (transportText || '').toLowerCase();
  if (destId === 'dest_hon_thom' || t.includes('cáp treo')) return 'cable_car';
  if (destId === 'dest_an_thoi_islands' || t.includes('cano') || t.includes('tàu')) return 'cano';
  if (t.includes('đi bộ')) return 'walk';
  if (t.includes('nội khu') || t.includes('shuttle') || t.includes('buggy')) return 'electric_car';
  if (t.includes('vinbus') || t.includes('buýt')) return 'bus';
  if (t.includes('xe điện')) return 'electric_car';
  if (t.includes('taxi') || t.includes('xanh sm')) return 'taxi';
  if (t.includes('xe máy')) return 'motorbike';
  return 'car';
}

export function formatShortMinutes(hours: number): string {
  const mins = Math.max(5, Math.round(hours * 60));
  if (mins < 60) return `~${mins} phút`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem === 0 ? `~${h} giờ` : `~${h}g${String(rem).padStart(2, '0')}p`;
}

function shortStopName(name: string): string {
  return name
    .replace(/\s*\(.*?\)\s*/g, '')
    .replace('Thị trấn Hoàng Hôn & Cầu Hôn', 'Sunset Town')
    .replace('Cảng HKQT Phú Quốc', 'Sân bay PQC')
    .replace('Sân bay Quốc tế Phú Quốc', 'Sân bay PQC')
    .replace('Chợ đêm Phú Quốc', 'Chợ đêm PQ')
    .replace('Vinpearl Safari Phú Quốc', 'Safari PQ')
    .replace('Làng chài Rạch Vẹm', 'Rạch Vẹm')
    .replace('Làng chài Hàm Ninh', 'Hàm Ninh')
    .replace('Nhà thùng nước mắm truyền thống Phú Quốc', 'Nhà thùng nước mắm')
    .replace('Nhà thùng nước mắm Phú Quốc', 'Nhà thùng nước mắm')
    .replace('Vườn Quốc gia Phú Quốc', 'VQG Phú Quốc')
    .replace('Cảng tàu cao tốc Bãi Vòng', 'Cảng Bãi Vòng')
    .replace('Di tích lịch sử Nhà tù Phú Quốc', 'Nhà tù PQ')
    .replace('Khu du lịch Suối Tranh', 'Suối Tranh')
    .trim();
}

function wrapShortLines(text: string, maxChars = 16): string[] {
  const cleaned = shortStopName(text);
  if (cleaned.length <= maxChars) return [cleaned];
  const words = cleaned.split(/\s+/);
  const lines: string[] = [];
  let curr = '';
  for (const w of words) {
    if (!curr) curr = w;
    else if ((curr + ' ' + w).length <= maxChars) curr = `${curr} ${w}`;
    else {
      lines.push(curr);
      curr = w;
    }
  }
  if (curr) lines.push(curr);
  if (lines.length > 2) {
    return [lines[0], `${lines[1].slice(0, Math.max(4, maxChars - 1))}…`];
  }
  return lines;
}

function buildPracticalNote(
  fromLabel: string,
  toDest: Destination,
  mode: RouteVehicleMode,
  distanceKm: number | null,
  isFirstLeg: boolean,
  originStop?: TransitStop
): string {
  if (toDest.id === 'dest_hon_thom') {
    return 'Tới Ga Ánh Dương (Sunset Town) đi cáp treo 3 dây vượt biển ~15–20 phút sang Hòn Thơm. Nên đi chuyến sớm trước 10:00 và kiểm tra giờ cáp khứ hồi.';
  }
  if (toDest.id === 'dest_an_thoi_islands') {
    return 'Xuống Cảng An Thới trước 09:00 để ghép cano tham quan cụm đảo (Móng Tay, Gầm Ghì, Mây Rút), quay về đất liền trước 16:30.';
  }
  if (mode === 'electric_car' && ['dest_grand_world', 'dest_vinwonders', 'dest_safari'].includes(toDest.id)) {
    return 'Xe buýt điện nội khu Vinpearl miễn phí, chạy liên tục kết nối Grand World, VinWonders và Safari.';
  }
  if (mode === 'walk') {
    return `${fromLabel} và ${toDest.name} sát nhau tại trung tâm Dương Đông — chỉ cần đi bộ khoảng 5–8 phút.`;
  }
  if (isFirstLeg && originStop?.id === 'stop_airport' && mode === 'bus') {
    return 'Đón VinBus tuyến 17 hoặc 19 ngay trước ga đến sân bay (50.000 VNĐ/lượt) hoặc Taxi Xanh SM nếu có nhiều hành lý.';
  }
  if (isFirstLeg && originStop?.id === 'stop_bai_vong' && mode === 'bus') {
    return 'Đón VinBus tuyến 20 tại Cảng Bãi Vòng (05:40–16:10, 50.000 VNĐ/lượt) đi theo trục ĐT.47.';
  }
  if (toDest.id === 'dest_rach_vem') {
    return 'Đoạn cuối vào Rạch Vẹm có đường đất nhỏ, nên đi ban ngày và quay về trước 16:30.';
  }
  if (toDest.id === 'dest_suoi_da_ngon' || toDest.id === 'dest_vuon_quoc_gia') {
    return 'Khu rừng suối tự nhiên — chuẩn bị giày bám tốt, nước uống và kết thúc trước 16:30.';
  }
  if (isShortEnRouteStop(toDest)) {
    return `Điểm ghé ngắn tiện tuyến (~${toDest.visit_duration}), thuận lợi kết hợp khi di chuyển dọc trục đường chính.`;
  }
  if (toDest.id === 'dest_night_market') {
    return 'Chợ đêm sôi động nhất từ 17:30 – 21:30, tiện đi bộ từ Dinh Cậu sau khi ngắm hoàng hôn.';
  }
  if (distanceKm != null && distanceKm > 35) {
    return `Chặng xuyên đảo dài (~${distanceKm} km). Nên thuê xe riêng khứ hồi hoặc tách Bắc – Nam thành 2 ngày riêng.`;
  }
  if (mode === 'bus') {
    return 'Đi VinBus 17/19/20 (50.000 VNĐ/lượt) để tiết kiệm; theo dõi giờ xe trên ứng dụng VinBus.';
  }
  if (mode === 'taxi') {
    return 'Đặt Xanh SM / taxi uy tín để biết trước cước phí và đón trả tận cổng.';
  }
  return 'Chủ động xuất phát đúng giờ để bảo đảm thời gian tham quan thoải mái.';
}

export function ModeIcon({ mode, className }: { mode: RouteVehicleMode; className?: string }) {
  switch (mode) {
    case 'bus':
    case 'electric_car':
      return <Bus className={className} />;
    case 'cano':
      return <Anchor className={className} />;
    case 'cable_car':
      return <CableCar className={className} />;
    case 'walk':
      return <Footprints className={className} />;
    case 'motorbike':
      return <Navigation className={className} />;
    default:
      return <Car className={className} />;
  }
}

function VehicleSprite({ mode, color }: { mode: RouteVehicleMode; color: string }) {
  if (mode === 'bus' || mode === 'electric_car') {
    return (
      <g transform="translate(-16,-11)">
        <ellipse cx="16" cy="21" rx="14" ry="2.2" fill="#0F172A" opacity="0.18" />
        <rect x="2" y="4" width="28" height="14" rx="4" fill={color} stroke="#FFFFFF" strokeWidth="1.2" />
        <rect x="5" y="7" width="6" height="5" rx="1" fill="#E0F2FE" />
        <rect x="13" y="7" width="6" height="5" rx="1" fill="#E0F2FE" />
        <rect x="21" y="7" width="6" height="5" rx="1" fill="#E0F2FE" />
        <rect x="2" y="13.5" width="28" height="1.8" fill="#FFFFFF" opacity="0.8" />
        <circle cx="8" cy="18.5" r="3" fill="#0F172A" stroke="#E2E8F0" strokeWidth="0.9" />
        <circle cx="24" cy="18.5" r="3" fill="#0F172A" stroke="#E2E8F0" strokeWidth="0.9" />
      </g>
    );
  }
  if (mode === 'cable_car') {
    return (
      <g transform="translate(-12,0)">
        <circle cx="12" cy="0" r="2.2" fill="#0F172A" />
        <line x1="12" y1="0" x2="12" y2="10" stroke="#334155" strokeWidth="2" />
        <path d="M5,12 Q12,9 19,12 L20,23 Q12,26 4,23 Z" fill="#E1674C" stroke="#FFFFFF" strokeWidth="1.2" />
        <rect x="7" y="13" width="10" height="6" rx="1.5" fill="#FEF3C7" />
        <line x1="12" y1="13" x2="12" y2="19" stroke="#E1674C" strokeWidth="1" />
      </g>
    );
  }
  if (mode === 'cano') {
    return (
      <g transform="translate(-17,-10)">
        <path d="M-2,16 Q4,13 10,16 T24,16" fill="none" stroke="#FFFFFF" strokeWidth="1.6" opacity="0.85" />
        <path d="M2,11 L26,11 L32,6 L28,15 L4,15 Z" fill="#FFFFFF" stroke={color} strokeWidth="1.3" />
        <polygon points="10,11 19,6 24,11" fill="#38BDF8" />
        <rect x="6" y="12.5" width="21" height="1.5" fill={color} />
      </g>
    );
  }
  if (mode === 'motorbike') {
    return (
      <g transform="translate(-13,-12)">
        <ellipse cx="13" cy="21" rx="10" ry="2" fill="#0F172A" opacity="0.16" />
        <circle cx="6" cy="17.5" r="3.4" fill="#0F172A" />
        <circle cx="20" cy="17.5" r="3.4" fill="#0F172A" />
        <path d="M7,16 L13,11 L20,16" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="14.5" cy="6.5" r="2.6" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1" />
        <path d="M13,9 L16,12 L19,11" fill="none" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  }
  if (mode === 'walk') {
    return (
      <g transform="translate(-8,-16)">
        <circle cx="8" cy="4" r="2.8" fill={color} />
        <line x1="8" y1="7" x2="8" y2="14" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        <line x1="8" y1="9" x2="4" y2="13" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
        <line x1="8" y1="9" x2="12" y2="12" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
        <line x1="8" y1="14" x2="5" y2="20" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <line x1="8" y1="14" x2="11.5" y2="20" stroke={color} strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  }
  return (
    <g transform="translate(-16,-10)">
      <ellipse cx="16" cy="19.5" rx="13" ry="2.1" fill="#0F172A" opacity="0.18" />
      <path d="M4,12 L8,6 L22,6 L27,12 L30,13 L30,17 L2,17 L2,13 Z" fill={color} stroke="#FFFFFF" strokeWidth="1.2" />
      <path d="M9.5,7.5 L20.5,7.5 L24,11.5 L7,11.5 Z" fill="#E0F2FE" />
      {mode === 'taxi' && <rect x="13" y="4" width="5" height="2" rx="0.8" fill="#FACC15" />}
      <circle cx="8.5" cy="17.2" r="2.9" fill="#0F172A" stroke="#E2E8F0" strokeWidth="0.9" />
      <circle cx="23" cy="17.2" r="2.9" fill="#0F172A" stroke="#E2E8F0" strokeWidth="0.9" />
    </g>
  );
}

/**
 * Computes per-leg distance, transit time, transport mode, lunch break & practical notes
 * for a single day so both the animated route model AND editable Timeline cards stay in sync.
 */
export function computeDayLegs(
  day: number,
  dayStops: PlannedStop[],
  destMap: Record<string, Destination>,
  originStop?: TransitStop
): {
  legByStopUid: Record<string, MovementLegInfo>;
  legsList: MovementLegInfo[];
  totalDistanceKm: number;
  totalTransitHours: number;
} {
  const sorted = [...dayStops].sort((a, b) => a.startTime.localeCompare(b.startTime));
  const legByStopUid: Record<string, MovementLegInfo> = {};
  const legsList: MovementLegInfo[] = [];
  let totalDistanceKm = 0;
  let totalTransitHours = 0;

  let prevDest: Destination | null = null;
  let prevStop: PlannedStop | null = null;

  sorted.forEach((stop, idx) => {
    const dest = destMap[stop.destinationId];
    if (!dest) return;

    const fromLabel =
      idx === 0
        ? day === 1 && originStop
          ? originStop.name
          : 'Khách sạn / Điểm lưu trú'
        : prevDest?.name || 'Điểm trước';
    const fromShortLabel =
      idx === 0
        ? day === 1 && originStop
          ? shortStopName(originStop.name)
          : 'Khách sạn'
        : shortStopName(prevDest?.name || 'Điểm trước');

    const mode = inferTransportMode(stop.transportFromPrev, dest.id);
    const meta = MODE_META[mode];
    const isSea =
      mode === 'cano' ||
      mode === 'cable_car' ||
      prevDest?.region === 'an_thoi' ||
      dest.region === 'an_thoi';

    const fromLat =
      idx === 0 && day === 1 && originStop
        ? originStop.latitude
        : prevDest?.latitude ?? null;
    const fromLon =
      idx === 0 && day === 1 && originStop
        ? originStop.longitude
        : prevDest?.longitude ?? null;

    let distanceKm: number | null = null;
    if (fromLat != null && fromLon != null && dest.latitude != null && dest.longitude != null) {
      distanceKm = estimateRoadDistanceKm(fromLat, fromLon, dest.latitude, dest.longitude, isSea);
      totalDistanceKm += distanceKm;
    }

    let travelHours = 0.25;
    if (prevDest) {
      travelHours = estimateTravelHours(prevDest, dest);
    } else if (distanceKm != null) {
      if (distanceKm <= 4) travelHours = 0.25;
      else if (distanceKm <= 15) travelHours = 0.5;
      else if (distanceKm <= 30) travelHours = 0.75;
      else travelHours = 1.0;
    }
    if (mode === 'walk') travelHours = 0.12;
    if (mode === 'cable_car') travelHours = Math.max(travelHours, 0.35);
    totalTransitHours += travelHours;

    const snappedDur = snapDurationHours(stop.durationHours || dest.visit_duration_hours || 2);
    const arrivalH = parseTimeToHours(stop.startTime);
    let departH = Math.max(6.5, arrivalH - travelHours);
    let hasLunchBefore = false;
    let lunchWindow: string | null = null;

    if (prevStop) {
      const prevEndH =
        parseTimeToHours(prevStop.startTime) + snapDurationHours(prevStop.durationHours || 2);
      const gap = arrivalH - prevEndH;
      if (gap >= 0.9 && prevEndH <= 13.0 && arrivalH >= 12.5 && dest.id !== 'dest_an_thoi_islands') {
        hasLunchBefore = true;
        lunchWindow = `${formatHour(prevEndH)} – ${formatHour(
          Math.max(prevEndH + 0.75, arrivalH - travelHours)
        )}`;
        departH = Math.max(prevEndH, arrivalH - travelHours);
      } else if (gap > 0) {
        departH = Math.max(prevEndH, arrivalH - travelHours);
      }
    }

    const isCrossIsland =
      (prevDest?.region === 'north' && (dest.region === 'south' || dest.region === 'an_thoi')) ||
      ((prevDest?.region === 'south' || prevDest?.region === 'an_thoi') && dest.region === 'north') ||
      (distanceKm != null && distanceKm > 35);

    const leg: MovementLegInfo = {
      index: idx,
      id: `leg_${day}_${idx + 1}`,
      fromLabel,
      fromShortLabel,
      toLabel: dest.name,
      toShortLabel: shortStopName(dest.name),
      distanceKm,
      travelHours,
      travelMinutesLabel: formatShortMinutes(travelHours),
      departureTime: formatHour(departH),
      arrivalTime: formatHour(arrivalH),
      visitTimeRange: formatTimeRange(stop.startTime, snappedDur),
      durationLabel: formatDurationLabel(snappedDur),
      mode,
      modeLabel: meta.label,
      modeShort: meta.short,
      modeColor: meta.color,
      transportText: stop.transportFromPrev || meta.label,
      practicalNote: buildPracticalNote(
        fromLabel,
        dest,
        mode,
        distanceKm,
        idx === 0,
        day === 1 ? originStop : undefined
      ),
      isCrossIsland,
      hasLunchBefore,
      lunchWindow,
      isShortStop: isShortEnRouteStop(dest),
      stopUid: stop.uid,
    };

    legByStopUid[stop.uid] = leg;
    legsList.push(leg);

    prevDest = dest;
    prevStop = stop;
  });

  return {
    legByStopUid,
    legsList,
    totalDistanceKm: Number(totalDistanceKm.toFixed(1)),
    totalTransitHours,
  };
}

export interface DayRouteModelCardProps {
  day: number;
  dayStops: PlannedStop[];
  daysCount: number;
  includeHotelLeisure: boolean;
  destMap: Record<string, Destination>;
  originStop?: TransitStop;
  analysis: DayScheduleAnalysis;
  hasCrossIslandWarning: boolean;
  transitionLabel?: string | null;
  selectedStopUid?: string | null;
  onSelectStopUid?: (uid: string | null) => void;
}

export const DayRouteModelCard: React.FC<DayRouteModelCardProps> = ({
  day,
  dayStops,
  daysCount,
  includeHotelLeisure,
  destMap,
  originStop,
  analysis,
  hasCrossIslandWarning,
  transitionLabel,
  selectedStopUid,
  onSelectStopUid,
}) => {
  const uid = useId().replace(/:/g, '');
  const [expanded, setExpanded] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<1 | 1.5>(1);
  const [activeLegIdx, setActiveLegIdx] = useState(0);

  const model = useMemo(() => {
    const sorted = [...dayStops].sort((a, b) => a.startTime.localeCompare(b.startTime));
    const leisure = computeDayLeisureSuggestion(day, sorted, daysCount, includeHotelLeisure);
    const regions = Array.from(
      new Set(
        sorted
          .map((s) => destMap[s.destinationId]?.region)
          .filter((r): r is RegionId => Boolean(r))
      )
    );

    if (sorted.length === 0) {
      return {
        nodes: [] as ModelNode[],
        legs: [] as InternalLeg[],
        leisure,
        regions,
        totalDistanceKm: 0,
        totalTransitHours: 0,
        usedModes: [] as RouteVehicleMode[],
      };
    }

    const { legsList, totalDistanceKm, totalTransitHours } = computeDayLegs(
      day,
      sorted,
      destMap,
      originStop
    );

    const rawNodes: Omit<ModelNode, 'x' | 'y'>[] = [];
    rawNodes.push(
      day === 1 && originStop
        ? {
            id: `origin_${originStop.id}`,
            code: 'XP',
            label: originStop.name,
            shortLabel: shortStopName(originStop.name),
            subLabel: 'Xuất phát',
            color: '#0F172A',
            kind: 'origin',
            timeLabel: sorted[0]?.startTime || '08:00',
          }
        : {
            id: `hotel_day_${day}`,
            code: 'KS',
            label: 'Khách sạn / Lưu trú',
            shortLabel: 'Khách sạn',
            subLabel: `Xuất phát N${day}`,
            color: '#0F172A',
            kind: 'origin',
            timeLabel: sorted[0]?.startTime || '08:00',
          }
    );

    sorted.forEach((stop, idx) => {
      const dest = destMap[stop.destinationId];
      if (!dest) return;
      const warn = analysis.stopWarnings[stop.uid];
      rawNodes.push({
        id: stop.uid,
        code: String(idx + 1).padStart(2, '0'),
        label: dest.name,
        shortLabel: shortStopName(dest.name),
        subLabel: isShortEnRouteStop(dest) ? 'Ghé nhanh' : getRegionLabel(dest.region),
        color: warn?.severity === 'error' ? '#E11D48' : getRegionColor(dest.region),
        kind: 'stop',
        dest,
        stop,
        timeLabel: formatTimeRange(stop.startTime, snapDurationHours(stop.durationHours)),
        hasError: warn?.severity === 'error',
        isShortStop: isShortEnRouteStop(dest),
      });
    });

    const SVG_MIN_X = 88;
    const SVG_MAX_X = 832;
    const count = rawNodes.length;
    const stepX = count > 1 ? (SVG_MAX_X - SVG_MIN_X) / (count - 1) : 0;

    const nodes: ModelNode[] = rawNodes.map((n, idx) => {
      const x = Math.round(SVG_MIN_X + idx * stepX);
      const isSeaDest = n.dest?.region === 'an_thoi';
      let y = 148;
      if (isSeaDest) y = 158;
      else if (idx % 2 === 1) y = 132;
      else y = 154;
      if (count === 2) y = idx === 0 ? 150 : isSeaDest ? 156 : 140;
      return { ...n, x, y };
    });

    const usedModesSet = new Set<RouteVehicleMode>();
    const legs: InternalLeg[] = legsList.map((info, i) => {
      const fromNode = nodes[i];
      const toNode = nodes[i + 1];
      usedModesSet.add(info.mode);

      const dx = toNode.x - fromNode.x;
      const isCableLeg = info.mode === 'cable_car';
      const isWaterLeg = info.mode === 'cano';
      const curveLift = isCableLeg ? -36 : isWaterLeg ? 10 : i % 2 === 0 ? -16 : 14;
      const cp1x = Math.round(fromNode.x + dx * 0.33);
      const cp2x = Math.round(fromNode.x + dx * 0.67);
      const cp1y = Math.round(fromNode.y + curveLift);
      const cp2y = Math.round(toNode.y + curveLift);

      const pathD = isCableLeg
        ? `M ${fromNode.x},${fromNode.y - 24} Q ${(fromNode.x + toNode.x) / 2},${Math.min(fromNode.y, toNode.y) + 6} ${toNode.x},${toNode.y - 24}`
        : `M ${fromNode.x},${fromNode.y} C ${cp1x},${cp1y} ${cp2x},${cp2y} ${toNode.x},${toNode.y}`;

      const midX = Math.round((fromNode.x + toNode.x) / 2);
      const midY = isCableLeg
        ? Math.round((fromNode.y + toNode.y) / 2 - 12)
        : Math.round((fromNode.y + toNode.y) / 2 + curveLift * 0.72);

      const warn = analysis.stopWarnings[info.stopUid];

      return {
        ...info,
        fromNode,
        toNode,
        pathD,
        midX,
        midY,
        isWaterLeg,
        isCableLeg,
        dest: toNode.dest!,
        stop: toNode.stop!,
        warningMessage: warn?.message,
        warningSeverity: warn?.severity,
      };
    });

    return {
      nodes,
      legs,
      leisure,
      regions,
      totalDistanceKm,
      totalTransitHours,
      usedModes: Array.from(usedModesSet),
    };
  }, [day, dayStops, daysCount, includeHotelLeisure, destMap, originStop, analysis]);

  // Sync active leg when user clicks a stop card below in Timeline
  useEffect(() => {
    if (!selectedStopUid) return;
    const match = model.legs.findIndex((l) => l.stopUid === selectedStopUid);
    if (match >= 0) setActiveLegIdx(match);
  }, [selectedStopUid, model.legs]);

  // Clamp index safely when stops change
  useEffect(() => {
    if (activeLegIdx >= model.legs.length) setActiveLegIdx(0);
  }, [activeLegIdx, model.legs.length]);

  // Auto-advance moving vehicle smoothly across legs
  useEffect(() => {
    if (!expanded || !isPlaying || model.legs.length <= 1) return;
    const legDurationMs = Math.round(3800 / speed);
    const timer = window.setInterval(() => {
      setActiveLegIdx((prev) => (prev + 1) % model.legs.length);
    }, legDurationMs);
    return () => window.clearInterval(timer);
  }, [expanded, isPlaying, speed, model.legs.length]);

  const activeLeg = model.legs[activeLegIdx] || model.legs[0] || null;
  const animDurSec = Number((3.8 / speed).toFixed(2));

  // Empty / Free hotel beach day serene animated diorama
  if (model.legs.length === 0) {
    if (!model.leisure) return null;
    return (
      <div className="rounded-xl border border-[#42AE85]/35 bg-[#F4FAF8] overflow-hidden no-print">
        <div className="h-32 sm:h-36 w-full">
          <svg
            viewBox="0 0 920 150"
            className="w-full h-full block"
            role="img"
            aria-label={`Ngày ${day} tự do nghỉ ngơi, tắm biển`}
          >
            <defs>
              <linearGradient id={`free-sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#E0F2FE" />
                <stop offset="100%" stopColor="#F0F9FF" />
              </linearGradient>
              <linearGradient id={`free-sea-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#0284C7" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="920" height="92" fill={`url(#free-sky-${uid})`} />
            <circle cx="780" cy="40" r="24" fill="#FDE047" opacity="0.35">
              <animate attributeName="r" values="22;27;22" dur="4s" repeatCount="indefinite" />
            </circle>
            <circle cx="780" cy="40" r="15" fill="#FACC15" />
            <path d="M90,42 Q105,28 124,34 Q138,24 152,38 L88,48 Z" fill="#FFFFFF" opacity="0.88">
              <animateTransform attributeName="transform" type="translate" values="0,0;44,0;0,0" dur="15s" repeatCount="indefinite" />
            </path>
            <rect x="0" y="92" width="920" height="34" fill={`url(#free-sea-${uid})`} />
            <path d="M-40,108 Q20,103 80,108 T200,108 T320,108 T440,108 T560,108 T680,108 T800,108 T920,108 T1040,108" fill="none" stroke="#FFFFFF" strokeWidth="1.8" opacity="0.6">
              <animateTransform attributeName="transform" type="translate" values="0,0;38,0;0,0" dur="5s" repeatCount="indefinite" />
            </path>
            <path d="M0,124 Q280,116 560,126 T920,120 L920,150 L0,150 Z" fill="#FEF3C7" />
            <g transform="translate(150,86)">
              <line x1="22" y1="14" x2="22" y2="44" stroke="#78350F" strokeWidth="3" />
              <path d="M2,18 Q22,-4 42,18 Z" fill="#E1674C" stroke="#FFFFFF" strokeWidth="1.2" />
            </g>
            <g transform="translate(460,64)">
              <rect x="-215" y="-22" width="430" height="44" rx="10" fill="#FFFFFF" fillOpacity="0.94" stroke="#42AE85" strokeWidth="1.4" />
              <text x="0" y="-3" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0F172A">
                Tự do nghỉ ngơi, tắm biển
              </text>
              <text x="0" y="13" textAnchor="middle" fontSize="10.5" fill="#475569">
                Không di chuyển xa — thư giãn hồ bơi, spa hoặc dạo biển theo nhịp riêng
              </text>
            </g>
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden no-print">
      {/* Compact Header Strip */}
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
            <Compass className="w-3.5 h-3.5 text-[#E1674C]" />
            Sơ đồ di chuyển trực quan
          </span>
          <span className="font-mono-data text-slate-600">
            ~{model.totalDistanceKm} km · {formatShortMinutes(model.totalTransitHours)} · {model.legs.length} chặng
          </span>
          {transitionLabel && (
            <span className="text-[11px] font-semibold text-[#0F766E]">
              · {transitionLabel}
            </span>
          )}
          {hasCrossIslandWarning && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800">
              <AlertTriangle className="w-3 h-3 text-amber-600" />
              Xuyên đảo xa
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <span>{expanded ? 'Thu gọn sơ đồ' : 'Mở sơ đồ di chuyển'}</span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {expanded && (
        <>
          {/* Animated SVG Route Diorama */}
          <div className="w-full overflow-x-auto bg-gradient-to-b from-sky-50/90 to-white">
            <svg
              viewBox="0 0 920 264"
              className="w-full min-w-[680px] h-auto block"
              role="img"
              aria-label={`Sơ đồ di chuyển có hoạt ảnh cho Ngày ${day}`}
            >
              <defs>
                <linearGradient id={`pq-sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#E0F2FE" />
                  <stop offset="68%" stopColor="#F0F9FF" />
                  <stop offset="100%" stopColor="#FFFFFF" />
                </linearGradient>
                <linearGradient id={`pq-sea-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#0284C7" stopOpacity="0.92" />
                </linearGradient>
                <linearGradient id={`pq-land-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ECFDF5" />
                  <stop offset="100%" stopColor="#F8FAFC" />
                </linearGradient>
                <filter id={`soft-shadow-${uid}`} x="-15%" y="-15%" width="130%" height="140%">
                  <feDropShadow dx="0" dy="1.5" stdDeviation="2" floodColor="#0F172A" floodOpacity="0.08" />
                </filter>
              </defs>

              <rect x="0" y="0" width="920" height="264" fill={`url(#pq-sky-${uid})`} />

              {/* Soft Clouds */}
              <g fill="#FFFFFF" opacity="0.82">
                <path d="M90,38 Q104,24 124,30 Q138,18 156,34 Q170,34 168,46 L88,46 Z">
                  {isPlaying && (
                    <animateTransform attributeName="transform" type="translate" values="0,0;52,0;0,0" dur="22s" repeatCount="indefinite" />
                  )}
                </path>
                <path d="M520,30 Q534,18 552,24 Q566,14 582,28 Q594,28 592,38 L518,38 Z">
                  {isPlaying && (
                    <animateTransform attributeName="transform" type="translate" values="0,0;-44,0;0,0" dur="25s" repeatCount="indefinite" />
                  )}
                </path>
              </g>

              {/* Rolling emerald hills */}
              <path
                d="M0,144 Q130,90 280,130 Q450,82 615,128 Q770,88 920,134 L920,264 L0,264 Z"
                fill="#D1FAE5"
                opacity="0.52"
              />
              <path
                d="M0,162 Q190,126 380,150 Q620,120 920,156 L920,264 L0,264 Z"
                fill={`url(#pq-land-${uid})`}
              />

              {/* Sea zone under water / cable-car legs */}
              {model.legs
                .filter((l) => l.isWaterLeg || l.isCableLeg)
                .map((seaLeg) => (
                  <g key={`sea_${seaLeg.id}`}>
                    <rect
                      x={seaLeg.fromNode.x - 16}
                      y={144}
                      width={seaLeg.toNode.x - seaLeg.fromNode.x + 32}
                      height={48}
                      rx={12}
                      fill={`url(#pq-sea-${uid})`}
                    />
                    <path
                      d={`M ${seaLeg.fromNode.x - 6},164 Q ${seaLeg.midX},158 ${seaLeg.toNode.x + 6},164`}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="1.4"
                      strokeDasharray="10 8"
                      opacity="0.65"
                    >
                      {isPlaying && (
                        <animate attributeName="stroke-dashoffset" values="36;0" dur="2.4s" repeatCount="indefinite" />
                      )}
                    </path>
                    {seaLeg.isCableLeg && (
                      <g stroke="#475569" strokeWidth="2.4" strokeLinecap="round">
                        <line x1={seaLeg.fromNode.x} y1={seaLeg.fromNode.y} x2={seaLeg.fromNode.x} y2={seaLeg.fromNode.y - 26} />
                        <line x1={seaLeg.fromNode.x - 5} y1={seaLeg.fromNode.y - 24} x2={seaLeg.fromNode.x + 5} y2={seaLeg.fromNode.y - 24} />
                        <line x1={seaLeg.toNode.x} y1={seaLeg.toNode.y} x2={seaLeg.toNode.x} y2={seaLeg.toNode.y - 26} />
                        <line x1={seaLeg.toNode.x - 5} y1={seaLeg.toNode.y - 24} x2={seaLeg.toNode.x + 5} y2={seaLeg.toNode.y - 24} />
                      </g>
                    )}
                  </g>
                ))}

              {/* Route Legs */}
              {model.legs.map((leg) => {
                const isSelected = activeLeg?.id === leg.id;
                const svgPathId = `path_${uid}_${leg.id}`;
                const meta = MODE_META[leg.mode];

                return (
                  <g
                    key={leg.id}
                    className="cursor-pointer"
                    onClick={() => {
                      setActiveLegIdx(leg.index);
                      onSelectStopUid?.(leg.stopUid);
                    }}
                  >
                    <path d={leg.pathD} fill="none" stroke="transparent" strokeWidth="24" />
                    {!leg.isCableLeg && (
                      <path
                        d={leg.pathD}
                        fill="none"
                        stroke={isSelected ? '#FFFFFF' : '#E2E8F0'}
                        strokeWidth={isSelected ? 10 : 7}
                        strokeLinecap="round"
                        opacity={isSelected ? 0.95 : 0.72}
                      />
                    )}
                    <path
                      id={svgPathId}
                      d={leg.pathD}
                      fill="none"
                      stroke={leg.isCrossIsland ? '#D97706' : leg.modeColor}
                      strokeWidth={isSelected ? (leg.isCableLeg ? 3 : 4.5) : leg.isCableLeg ? 2 : 3.2}
                      strokeDasharray={meta.dash}
                      strokeLinecap="round"
                      opacity={isSelected ? 1 : 0.72}
                    />
                    {isSelected && isPlaying && !leg.isCableLeg && (
                      <path
                        d={leg.pathD}
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth="1.6"
                        strokeDasharray="6 14"
                        strokeLinecap="round"
                        opacity="0.88"
                      >
                        <animate
                          attributeName="stroke-dashoffset"
                          values="40;0"
                          dur={`${Math.max(1.2, animDurSec * 0.55)}s`}
                          repeatCount="indefinite"
                        />
                      </path>
                    )}

                    {/* Callout Chip on Leg Midpoint */}
                    {(() => {
                      const placeAbove = leg.isCableLeg || leg.index % 2 === 0;
                      const chipY = leg.isCableLeg
                        ? leg.midY - 52
                        : placeAbove
                        ? leg.midY - 48
                        : leg.midY + 32;
                      const chipW = Math.min(144, Math.max(102, (leg.modeShort.length + 10) * 6.3));
                      const lineTargetY = leg.isCableLeg ? leg.midY - 3 : leg.midY;
                      const lineStartY = placeAbove ? chipY + 17 : chipY - 17;

                      return (
                        <g filter={`url(#soft-shadow-${uid})`}>
                          <line
                            x1={leg.midX}
                            y1={lineStartY}
                            x2={leg.midX}
                            y2={lineTargetY}
                            stroke={isSelected ? leg.modeColor : '#94A3B8'}
                            strokeWidth={isSelected ? 1.4 : 1}
                            strokeDasharray="2 2"
                          />
                          <rect
                            x={leg.midX - chipW / 2}
                            y={chipY - 17}
                            width={chipW}
                            height={34}
                            rx="7"
                            fill={isSelected ? '#0F172A' : '#FFFFFF'}
                            stroke={leg.isCrossIsland ? '#F59E0B' : isSelected ? '#0F172A' : '#CBD5E1'}
                            strokeWidth={isSelected ? 1.4 : 1}
                          />
                          <text
                            x={leg.midX}
                            y={chipY - 2.5}
                            textAnchor="middle"
                            fontSize="9.8"
                            fontWeight="700"
                            fill={isSelected ? '#FFFFFF' : '#0F172A'}
                          >
                            {leg.distanceKm != null ? `~${leg.distanceKm} km · ` : ''}
                            {leg.travelMinutesLabel}
                          </text>
                          <text
                            x={leg.midX}
                            y={chipY + 10.5}
                            textAnchor="middle"
                            fontSize="9.2"
                            fontWeight="600"
                            fill={isSelected ? '#FDE68A' : leg.modeColor}
                          >
                            {leg.modeShort}
                            {leg.hasLunchBefore ? ' · 🍽 Trưa' : ''}
                          </text>
                        </g>
                      );
                    })()}
                  </g>
                );
              })}

              {/* Animated Moving Vehicle Sprite */}
              {activeLeg && (
                <g
                  key={`veh_${activeLeg.id}_${isPlaying ? 'play' : 'pause'}_${speed}`}
                  pointerEvents="none"
                >
                  {isPlaying ? (
                    <g>
                      <VehicleSprite mode={activeLeg.mode} color={activeLeg.modeColor} />
                      <animateMotion
                        dur={`${animDurSec}s`}
                        repeatCount="indefinite"
                        rotate={activeLeg.mode === 'cable_car' ? '0' : 'auto'}
                        calcMode="spline"
                        keyPoints="0;1"
                        keyTimes="0;1"
                        keySplines="0.42 0 0.58 1"
                      >
                        <mpath href={`#path_${uid}_${activeLeg.id}`} />
                      </animateMotion>
                    </g>
                  ) : (
                    <g transform={`translate(${activeLeg.midX},${activeLeg.midY})`}>
                      <VehicleSprite mode={activeLeg.mode} color={activeLeg.modeColor} />
                    </g>
                  )}
                </g>
              )}

              {/* Stop Pins & Labels */}
              {model.nodes.map((node, idx) => {
                const isActiveNode =
                  activeLeg?.toNode.id === node.id || activeLeg?.fromNode.id === node.id;
                const nameLines = wrapShortLines(node.shortLabel, 17);
                const labelBaseY = node.y + 30;

                return (
                  <g
                    key={node.id}
                    className="cursor-pointer"
                    onClick={() => {
                      const targetIdx = idx > 0 ? idx - 1 : 0;
                      setActiveLegIdx(targetIdx);
                      if (node.stop) onSelectStopUid?.(node.stop.uid);
                    }}
                  >
                    {isActiveNode && (
                      <circle cx={node.x} cy={node.y} r="20" fill={node.color} fillOpacity="0.16">
                        {isPlaying && (
                          <animate attributeName="r" values="16;23;16" dur="2.2s" repeatCount="indefinite" />
                        )}
                      </circle>
                    )}

                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={node.kind === 'origin' ? 13 : 14}
                      fill={node.color}
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                      filter={`url(#soft-shadow-${uid})`}
                    />
                    <text x={node.x} y={node.y + 3.5} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#FFFFFF">
                      {node.code}
                    </text>

                    {node.timeLabel && node.kind === 'stop' && (
                      <g transform={`translate(${node.x},${node.y - 25})`}>
                        <rect
                          x="-38"
                          y="-8.5"
                          width="76"
                          height="15"
                          rx="4"
                          fill="#FFFFFF"
                          stroke={node.hasError ? '#FDA4AF' : '#E2E8F0'}
                          strokeWidth="1"
                        />
                        <text
                          x="0"
                          y="2"
                          textAnchor="middle"
                          fontSize="8.8"
                          fontWeight="600"
                          fill={node.hasError ? '#BE123C' : '#475569'}
                        >
                          {node.timeLabel}
                        </text>
                      </g>
                    )}

                    <text x={node.x} y={labelBaseY} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0F172A">
                      {nameLines[0]}
                    </text>
                    {nameLines[1] && (
                      <text x={node.x} y={labelBaseY + 12} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0F172A">
                        {nameLines[1]}
                      </text>
                    )}
                    <text
                      x={node.x}
                      y={labelBaseY + (nameLines[1] ? 25 : 14)}
                      textAnchor="middle"
                      fontSize="9"
                      fill={node.isShortStop ? '#0F766E' : '#64748B'}
                      fontWeight={node.isShortStop ? '600' : '400'}
                    >
                      {node.subLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Playback Controls + Inline Active-Leg Annotation */}
          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (activeLegIdx - 1 + model.legs.length) % model.legs.length;
                    setActiveLegIdx(nextIdx);
                    onSelectStopUid?.(model.legs[nextIdx]?.stopUid || null);
                  }}
                  disabled={model.legs.length <= 1}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3 h-3" />
                  <span>Trước</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPlaying((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span>{isPlaying ? 'Tạm dừng' : 'Chạy'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (activeLegIdx + 1) % model.legs.length;
                    setActiveLegIdx(nextIdx);
                    onSelectStopUid?.(model.legs[nextIdx]?.stopUid || null);
                  }}
                  disabled={model.legs.length <= 1}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                >
                  <span>Sau</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setSpeed((s) => (s === 1 ? 1.5 : 1))}
                  className="px-2 py-1 rounded border border-slate-200 bg-white text-[11px] font-mono-data font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {speed}x
                </button>
              </div>

              {model.usedModes.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                  {model.usedModes.map((m) => (
                    <span key={m} className="inline-flex items-center gap-1">
                      <span className="w-3 h-1 rounded-full inline-block" style={{ backgroundColor: MODE_META[m].color }} />
                      <span>{MODE_META[m].short}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {activeLeg && (
              <div className="flex items-start gap-2.5 pt-2 border-t border-slate-200/80 text-xs text-slate-700">
                <span
                  className="inline-flex items-center justify-center w-6 h-6 rounded-md text-white shrink-0 mt-0.5"
                  style={{ backgroundColor: activeLeg.isCrossIsland ? '#D97706' : activeLeg.modeColor }}
                >
                  <ModeIcon mode={activeLeg.mode} className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-mono-data font-bold text-[#E1674C]">
                      Chặng {activeLeg.index + 1}/{model.legs.length}
                    </span>
                    <strong className="text-slate-900">
                      {activeLeg.fromShortLabel} → {activeLeg.toShortLabel}
                    </strong>
                    <span className="font-mono-data text-slate-500">
                      ({activeLeg.departureTime} → {activeLeg.arrivalTime}
                      {activeLeg.distanceKm != null ? ` · ~${activeLeg.distanceKm} km` : ''} · {activeLeg.travelMinutesLabel})
                    </span>
                    {activeLeg.hasLunchBefore && activeLeg.lunchWindow && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800">
                        <Utensils className="w-3 h-3" />
                        Nghỉ trưa {activeLeg.lunchWindow}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {activeLeg.practicalNote}
                  </p>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
