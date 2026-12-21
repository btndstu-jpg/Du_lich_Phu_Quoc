import type {
  Destination,
  PlannedStop,
  RegionId,
  TransitStop,
  TravelGroup,
  TravelStyle,
  UserItinerary,
} from '@/src/types/travel';
import { estimateRoadDistanceKm } from './geo';

const REGION_ORDER: RegionId[] = ['duong_dong', 'north', 'east', 'south', 'an_thoi'];

const REGION_LABELS: Record<RegionId, string> = {
  north: 'Bắc đảo',
  duong_dong: 'Trung tâm Dương Đông',
  east: 'Đông đảo',
  south: 'Nam đảo',
  an_thoi: 'Quần đảo An Thới',
};

const REGION_COLORS: Record<RegionId, string> = {
  north: '#42AE85',
  duong_dong: '#E1674C',
  east: '#98C44C',
  south: '#24A4D3',
  an_thoi: '#AB69CE',
};

export function getRegionLabel(region: RegionId): string {
  return REGION_LABELS[region] || region;
}

export function getRegionColor(region: RegionId): string {
  return REGION_COLORS[region] || '#E1674C';
}

export function parseTimeToHours(timeStr: string): number {
  const parts = (timeStr || '').split(':');
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (Number.isNaN(h) || Number.isNaN(m)) return 8.5;
  return h + m / 60;
}

export function formatHour(decimalHours: number): string {
  const clampedMins = Math.max(0, Math.min(23 * 60 + 45, Math.round(decimalHours * 60)));
  const hh = String(Math.floor(clampedMins / 60)).padStart(2, '0');
  const mm = String(clampedMins % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatTimeRange(startTime: string, durationHours: number): string {
  const start = parseTimeToHours(startTime);
  const end = start + Math.max(0.5, durationHours || 2);
  return `${formatHour(start)} – ${formatHour(end)}`;
}

export function snapDurationHours(hours?: number): number {
  const raw = typeof hours === 'number' && !Number.isNaN(hours) ? hours : 2;
  return Math.max(1, Math.min(8, Math.round(raw * 2) / 2));
}

export function formatDurationLabel(hours: number): string {
  const snapped = snapDurationHours(hours);
  const whole = Math.floor(snapped);
  const mins = Math.round((snapped - whole) * 60);
  if (mins === 0) return `${whole} giờ`;
  return `${whole} giờ ${mins} phút`;
}

export interface DayLeisureSuggestion {
  id: string;
  startTime: string;
  durationHours: number;
  timeRange: string;
  durationText: string;
  title: string;
  subtitle: string;
  isFullDay: boolean;
  sortHour: number;
}

/**
 * Gợi ý khoảng thời gian "Tự do nghỉ ngơi, tắm biển" cho những ngày trống
 * hoặc ngày ít điểm tham quan (đặc biệt hữu ích với lịch trình dài 3–7 ngày).
 */
export function computeDayLeisureSuggestion(
  day: number,
  dayStops: PlannedStop[],
  daysCount: number,
  includeHotelLeisure = true
): DayLeisureSuggestion | null {
  if (!includeHotelLeisure) return null;

  const sorted = [...dayStops].sort((a, b) => a.startTime.localeCompare(b.startTime));

  if (sorted.length === 0) {
    return {
      id: `leisure_day_${day}`,
      startTime: '08:30',
      durationHours: 8.5,
      timeRange: '08:30 – 17:00',
      durationText: 'Cả ngày',
      title: 'Tự do nghỉ ngơi, tắm biển',
      subtitle:
        'Thảnh thơi ăn sáng muộn, tắm biển hoặc hồ bơi tại khách sạn/resort, spa thư giãn hoặc dạo biển tự do.',
      isFullDay: true,
      sortHour: 8.5,
    };
  }

  // 1) Check for a large daytime gap (>= 3 hours) between two stops in the same day
  for (let i = 0; i < sorted.length - 1; i++) {
    const curr = sorted[i];
    const next = sorted[i + 1];
    const currEnd = parseTimeToHours(curr.startTime) + snapDurationHours(curr.durationHours);
    const nextStart = parseTimeToHours(next.startTime);

    if (nextStart - currEnd >= 3.0) {
      const gapStart = Math.max(8.5, currEnd + 0.5);
      const gapEnd = Math.min(17.5, nextStart - 0.5);
      const duration = Math.round((gapEnd - gapStart) * 2) / 2;
      if (duration >= 2.0) {
        return {
          id: `leisure_day_${day}_gap_${i}`,
          startTime: formatHour(gapStart),
          durationHours: duration,
          timeRange: `${formatHour(gapStart)} – ${formatHour(gapEnd)}`,
          durationText: formatDurationLabel(duration),
          title: 'Tự do nghỉ ngơi, tắm biển',
          subtitle:
            'Quay về khách sạn nghỉ trưa, tắm biển/hồ bơi hoặc thưởng thức cà phê thư giãn trước lịch trình tiếp theo.',
          isFullDay: false,
          sortHour: gapStart,
        };
      }
    }
  }

  // 2) Sparse day check: <= 2 stops or total sightseeing <= 4.5 hours (or >= 4 day tour with light schedule)
  const totalSightHours = sorted.reduce((sum, s) => sum + snapDurationHours(s.durationHours), 0);
  const isSparseDay =
    sorted.length <= 2 || totalSightHours <= 4.5 || (daysCount >= 4 && totalSightHours <= 5.0);

  if (!isSparseDay) return null;

  const firstStart = parseTimeToHours(sorted[0].startTime);
  const lastStop = sorted[sorted.length - 1];
  const lastEnd = parseTimeToHours(lastStop.startTime) + snapDurationHours(lastStop.durationHours);

  // Morning-only stops -> suggest afternoon beach & hotel relax
  if (lastEnd <= 14.0) {
    const gapStart = Math.max(lastEnd + 0.5, lastEnd <= 12.25 ? 13.5 : lastEnd + 0.5);
    const gapEnd = 17.0;
    const duration = Math.round((gapEnd - gapStart) * 2) / 2;
    if (duration >= 2.0) {
      return {
        id: `leisure_day_${day}_pm`,
        startTime: formatHour(gapStart),
        durationHours: duration,
        timeRange: `${formatHour(gapStart)} – ${formatHour(gapEnd)}`,
        durationText: formatDurationLabel(duration),
        title: 'Tự do nghỉ ngơi, tắm biển',
        subtitle:
          'Buổi chiều thảnh thơi tắm biển, thư giãn bên hồ bơi khách sạn/resort và đón hoàng hôn tự do.',
        isFullDay: false,
        sortHour: gapStart,
      };
    }
  }

  // Afternoon/evening-only stops -> suggest morning beach & hotel relax
  if (firstStart >= 13.0) {
    const gapStart = 8.5;
    const gapEnd = Math.min(12.0, firstStart - 0.5);
    const duration = Math.round((gapEnd - gapStart) * 2) / 2;
    if (duration >= 2.0) {
      return {
        id: `leisure_day_${day}_am`,
        startTime: formatHour(gapStart),
        durationHours: duration,
        timeRange: `${formatHour(gapStart)} – ${formatHour(gapEnd)}`,
        durationText: formatDurationLabel(duration),
        title: 'Tự do nghỉ ngơi, tắm biển',
        subtitle:
          'Buổi sáng thư thái ăn sáng tại khách sạn, tắm biển hoặc dạo khuôn viên nghỉ dưỡng trước khi khởi hành.',
        isFullDay: false,
        sortHour: gapStart,
      };
    }
  }

  return null;
}

export interface DestinationTimeWindow {
  minStart: number;
  maxEnd: number;
  eveningAllowed: boolean;
  openingLabel: string;
}

export const EVENING_ALLOWED_IDS = new Set<string>([
  'dest_vinwonders',
  'dest_grand_world',
  'dest_sunset_town',
  'dest_night_market',
]);

export function getDestinationTimeWindow(destId: string): DestinationTimeWindow {
  switch (destId) {
    case 'dest_safari':
      return {
        minStart: 9.0,
        maxEnd: 16.0,
        eveningAllowed: false,
        openingLabel: '09:00 – 16:00 (ban ngày)',
      };
    case 'dest_rach_vem':
      return {
        minStart: 8.0,
        maxEnd: 16.5,
        eveningAllowed: false,
        openingLabel: '08:00 – 16:30 (ban ngày)',
      };
    case 'dest_an_thoi_islands':
      return {
        minStart: 8.0,
        maxEnd: 16.5,
        eveningAllowed: false,
        openingLabel: '08:00 – 16:30 (ban ngày)',
      };
    case 'dest_hon_thom':
      return {
        minStart: 8.5,
        maxEnd: 17.0,
        eveningAllowed: false,
        openingLabel: '08:30 – 17:00 (giờ cáp treo)',
      };
    case 'dest_prison':
      return {
        minStart: 8.0,
        maxEnd: 17.0,
        eveningAllowed: false,
        openingLabel: '08:00 – 17:00 (ban ngày)',
      };
    case 'dest_suoi_da_ngon':
    case 'dest_vuon_quoc_gia':
      return {
        minStart: 8.0,
        maxEnd: 16.5,
        eveningAllowed: false,
        openingLabel: '08:00 – 16:30 (rừng & suối ban ngày)',
      };
    case 'dest_suoi_tranh':
    case 'dest_vuon_tieu':
    case 'dest_nha_thung_nuoc_mam':
    case 'dest_bai_truong':
      return {
        minStart: 8.0,
        maxEnd: 17.0,
        eveningAllowed: false,
        openingLabel: '08:00 – 17:00 (ban ngày)',
      };
    case 'dest_vinwonders':
      return {
        minStart: 9.0,
        maxEnd: 19.5,
        eveningAllowed: true,
        openingLabel: '09:00 – 19:30',
      };
    case 'dest_grand_world':
      return {
        minStart: 8.0,
        maxEnd: 21.5,
        eveningAllowed: true,
        openingLabel: 'Cả ngày đến 21:30 (có show tối)',
      };
    case 'dest_sunset_town':
      return {
        minStart: 8.0,
        maxEnd: 21.5,
        eveningAllowed: true,
        openingLabel: 'Cả ngày đến 21:30 (hoàng hôn & show tối)',
      };
    case 'dest_night_market':
      return {
        minStart: 17.0,
        maxEnd: 22.0,
        eveningAllowed: true,
        openingLabel: '17:00 – 22:00 (buổi tối)',
      };
    default:
      return {
        minStart: 8.0,
        maxEnd: 17.0,
        eveningAllowed: false,
        openingLabel: '08:00 – 17:00 (tour ban ngày)',
      };
  }
}

function getSchedulePhaseRank(destId: string): number {
  if (!EVENING_ALLOWED_IDS.has(destId)) return 0; // Daytime stops ALWAYS first
  if (destId === 'dest_vinwonders') return 1; // Closes 19:30
  if (destId === 'dest_grand_world' || destId === 'dest_sunset_town') return 2; // Afternoon/Evening
  return 3; // Night market last (17:00+)
}

export interface StopScheduleWarning {
  severity: 'error' | 'warning';
  message: string;
}

export interface DayScheduleAnalysis {
  stopWarnings: Record<string, StopScheduleWarning>;
  overflowStopUids: string[];
  summaryWarning: string | null;
}

export function analyzeDayScheduleWarnings(
  day: number,
  dayStops: PlannedStop[],
  destMap: Record<string, Destination>
): DayScheduleAnalysis {
  const stopWarnings: Record<string, StopScheduleWarning> = {};
  const overflowStopUids: string[] = [];

  dayStops.forEach((stop) => {
    const dest = destMap[stop.destinationId];
    if (!dest) return;
    const win = getDestinationTimeWindow(stop.destinationId);
    const startH = parseTimeToHours(stop.startTime);
    const dur = snapDurationHours(stop.durationHours || dest.visit_duration_hours || 2);
    const endH = startH + dur;

    if (!win.eveningAllowed && endH > 17.0 + 0.01) {
      overflowStopUids.push(stop.uid);
      stopWarnings[stop.uid] = {
        severity: 'error',
        message: `Kết thúc lúc ${formatHour(endH)} (sau 17:00) — ${dest.name} chỉ phù hợp tham quan ban ngày (${win.openingLabel}). Nên bỏ bớt điểm hoặc dời sang ngày khác.`,
      };
    } else if (endH > win.maxEnd + 0.01) {
      overflowStopUids.push(stop.uid);
      stopWarnings[stop.uid] = {
        severity: 'error',
        message: `Kết thúc lúc ${formatHour(endH)}, vượt quá khung giờ ${win.openingLabel}. Nên giảm thời lượng hoặc bỏ bớt điểm trong ngày.`,
      };
    } else if (startH < win.minStart - 0.01) {
      stopWarnings[stop.uid] = {
        severity: 'warning',
        message: `Bắt đầu lúc ${stop.startTime}, sớm hơn giờ mở cửa tham khảo (${win.openingLabel}).`,
      };
    }
  });

  const daytimeStopsCount = dayStops.filter(
    (s) => !getDestinationTimeWindow(s.destinationId).eveningAllowed
  ).length;

  let summaryWarning: string | null = null;
  if (overflowStopUids.length > 0) {
    summaryWarning = `Khuyến nghị bỏ bớt hoặc dời ngày: Ngày ${String(day).padStart(
      2,
      '0'
    )} có ${overflowStopUids.length} điểm bị quá giờ 17:00 / giờ đóng cửa, không bảo đảm thời gian tham quan hợp lý.`;
  } else if (daytimeStopsCount >= 4) {
    summaryWarning = `Lưu ý mật độ: Ngày ${String(day).padStart(
      2,
      '0'
    )} có ${daytimeStopsCount} điểm ban ngày (kết thúc sát 17:00). Nếu muốn đi thoải mái hơn, bạn có thể bỏ bớt 1 điểm.`;
  }

  return { stopWarnings, overflowStopUids, summaryWarning };
}

export function formatDateVi(dateStr?: string): string {
  if (!dateStr) return 'Linh hoạt';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!m) return dateStr;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function estimateTravelHours(prevDest: Destination | null, currDest: Destination): number {
  if (!prevDest) return 0;
  if (
    prevDest.latitude != null &&
    prevDest.longitude != null &&
    currDest.latitude != null &&
    currDest.longitude != null
  ) {
    const dist = estimateRoadDistanceKm(
      prevDest.latitude,
      prevDest.longitude,
      currDest.latitude,
      currDest.longitude,
      prevDest.region === 'an_thoi' || currDest.region === 'an_thoi'
    );
    if (dist <= 4) return 0.25;
    if (dist <= 15) return 0.5;
    if (dist <= 30) return 0.75;
    return 1.25;
  }
  return prevDest.region === currDest.region ? 0.25 : 0.75;
}

export function suggestTransportBetween(
  prevDest: Destination | null,
  currDest: Destination,
  originStop?: TransitStop
): string {
  if (currDest.id === 'dest_an_thoi_islands') return 'Cano cao tốc từ Cảng An Thới';
  if (currDest.id === 'dest_hon_thom') return 'Cáp treo vượt biển từ Ga Ánh Dương';

  if (!prevDest) {
    if (
      originStop?.id === 'stop_airport' &&
      (currDest.region === 'duong_dong' || currDest.id === 'dest_grand_world')
    ) {
      return 'VinBus tuyến 17 / 19 hoặc Taxi Xanh SM';
    }
    if (
      originStop?.id === 'stop_bai_vong' &&
      (currDest.id === 'dest_suoi_tranh' ||
        currDest.id === 'dest_vuon_tieu' ||
        currDest.region === 'duong_dong' ||
        currDest.id === 'dest_grand_world')
    ) {
      return 'VinBus tuyến 20 hoặc Taxi';
    }
    return 'Taxi / Ô-tô / Xe máy';
  }

  const vinpearlIds = ['dest_grand_world', 'dest_vinwonders', 'dest_safari'];
  if (vinpearlIds.includes(prevDest.id) && vinpearlIds.includes(currDest.id)) {
    return 'Xe buýt nội khu Vinpearl (Miễn phí)';
  }

  if (
    (prevDest.id === 'dest_dinh_cau' && currDest.id === 'dest_night_market') ||
    (prevDest.id === 'dest_night_market' && currDest.id === 'dest_dinh_cau')
  ) {
    return 'Đi bộ (~5–8 phút)';
  }

  if (
    prevDest.latitude != null &&
    prevDest.longitude != null &&
    currDest.latitude != null &&
    currDest.longitude != null
  ) {
    const dist = estimateRoadDistanceKm(
      prevDest.latitude,
      prevDest.longitude,
      currDest.latitude,
      currDest.longitude
    );
    if (dist <= 3.5) return `Taxi / Xe điện (~${dist} km)`;
    if (
      (prevDest.region === 'duong_dong' || prevDest.id === 'dest_ong_lang') &&
      (currDest.id === 'dest_grand_world' ||
        currDest.region === 'duong_dong' ||
        currDest.id === 'dest_ong_lang')
    ) {
      return `VinBus 17/19/20 hoặc Taxi (~${dist} km)`;
    }
    return `Taxi / Ô-tô / Xe máy (~${dist} km)`;
  }

  return 'Taxi / Xe máy';
}

/**
 * Tính giờ bắt đầu hợp lý cho điểm tiếp theo trong cùng ngày,
 * bắt đầu từ 08:00, tôn trọng giờ mở cửa và cộng thêm thời gian di chuyển + nghỉ trưa.
 */
export function computeNextStartTime(
  dayStops: PlannedStop[],
  currDest: Destination,
  destMap: Record<string, Destination>
): string {
  const win = getDestinationTimeWindow(currDest.id);

  if (dayStops.length === 0) {
    if (currDest.id === 'dest_night_market') return '17:30';
    if (currDest.id === 'dest_sunset_town') return '15:30';
    if (currDest.id === 'dest_grand_world') return '15:00';
    return formatHour(Math.max(8.0, win.minStart));
  }

  const ordered = [...dayStops].sort((a, b) => a.startTime.localeCompare(b.startTime));
  const lastStop = ordered[ordered.length - 1];
  const prevDest = destMap[lastStop.destinationId] || null;
  const lastEnd =
    parseTimeToHours(lastStop.startTime) + snapDurationHours(lastStop.durationHours || 2);
  const travel = estimateTravelHours(prevDest, currDest);

  let nextHour = lastEnd + travel;

  // Natural lunch break around 12:00 – 13:00
  if (nextHour >= 12.0 && nextHour < 13.0 && currDest.id !== 'dest_an_thoi_islands') {
    nextHour = 13.0;
  }

  if (nextHour < win.minStart) {
    nextHour = currDest.id === 'dest_night_market' ? 17.5 : win.minStart;
  }

  const existingStarts = new Set(ordered.map((s) => s.startTime));
  let formatted = formatHour(nextHour);
  while (existingStarts.has(formatted) && nextHour < 22.0) {
    nextHour += 0.5;
    formatted = formatHour(nextHour);
  }

  return formatted;
}

/**
 * Chuẩn hóa lại toàn bộ giờ tham quan tuần tự & phương tiện giữa các điểm trong từng ngày:
 * - Điểm ban ngày luôn đứng trước các điểm buổi tối (VinWonders, Grand World, Sunset Town, Chợ đêm).
 * - Ngày tham quan thường bắt đầu từ 08:00 (09:00 với Safari/VinWonders).
 */
export function recalculateTimelineStops(
  stops: PlannedStop[],
  daysCount: number,
  allDestinations: Destination[],
  originStop?: TransitStop
): PlannedStop[] {
  const destMap = Object.fromEntries(allDestinations.map((d) => [d.id, d]));
  const clamped = stops.map((s) => ({
    ...s,
    day: Math.min(Math.max(1, s.day), Math.max(1, daysCount)),
  }));

  const result: PlannedStop[] = [];

  for (let dayNum = 1; dayNum <= Math.max(1, daysCount); dayNum++) {
    const rawDayStops = clamped.filter((s) => s.day === dayNum);
    // Keep daytime stops strictly before evening-capable stops while preserving relative order inside each phase
    const dayStops = [...rawDayStops].sort(
      (a, b) => getSchedulePhaseRank(a.destinationId) - getSchedulePhaseRank(b.destinationId)
    );

    let cursorHour = 8.0;
    let prevDest: Destination | null = null;

    dayStops.forEach((stop, idx) => {
      const dest = destMap[stop.destinationId];
      if (!dest) {
        result.push(stop);
        return;
      }

      const win = getDestinationTimeWindow(dest.id);

      if (idx === 0) {
        if (dest.id === 'dest_night_market') cursorHour = 17.5;
        else if (dest.id === 'dest_sunset_town' && dayStops.length === 1) cursorHour = 15.5;
        else if (dest.id === 'dest_grand_world' && dayStops.length === 1) cursorHour = 15.0;
        else cursorHour = Math.max(8.0, win.minStart);
      } else {
        const travel = estimateTravelHours(prevDest, dest);
        cursorHour += travel;
        if (cursorHour >= 12.0 && cursorHour < 13.0 && dest.id !== 'dest_an_thoi_islands') {
          cursorHour = 13.0;
        }
        if (cursorHour < win.minStart) {
          cursorHour = dest.id === 'dest_night_market' ? 17.5 : win.minStart;
        }
      }

      const startTime = formatHour(cursorHour);
      const duration = snapDurationHours(stop.durationHours || dest.visit_duration_hours || 2);
      const transportFromPrev = suggestTransportBetween(
        prevDest,
        dest,
        dayNum === 1 ? originStop : undefined
      );

      result.push({
        ...stop,
        startTime,
        durationHours: duration,
        transportFromPrev,
      });

      cursorHour += duration;
      prevDest = dest;
    });
  }

  return result;
}

/**
 * Tự động cắt bỏ các điểm bị quá giờ 17:00 hoặc vượt giờ đóng cửa của từng điểm,
 * bảo đảm mọi ngày đều kết thúc đúng giờ và không xếp điểm ban ngày vào buổi tối.
 */
export function trimOverflowStops(
  stops: PlannedStop[],
  daysCount: number,
  allDestinations: Destination[],
  originStop?: TransitStop,
  onlyDay?: number
): { stops: PlannedStop[]; removedNames: string[] } {
  const destMap = Object.fromEntries(allDestinations.map((d) => [d.id, d]));
  const normalized = recalculateTimelineStops(stops, daysCount, allDestinations, originStop);

  const kept: PlannedStop[] = [];
  const removedNames: string[] = [];

  for (let dayNum = 1; dayNum <= Math.max(1, daysCount); dayNum++) {
    const dayStops = normalized.filter((s) => s.day === dayNum);
    if (onlyDay !== undefined && dayNum !== onlyDay) {
      kept.push(...dayStops);
      continue;
    }

    const accepted: PlannedStop[] = [];
    let cursorHour = 8.0;
    let prevDest: Destination | null = null;

    for (const stop of dayStops) {
      const dest = destMap[stop.destinationId];
      if (!dest) {
        accepted.push(stop);
        continue;
      }

      const win = getDestinationTimeWindow(dest.id);
      const dur = snapDurationHours(stop.durationHours || dest.visit_duration_hours || 2);
      let startH = cursorHour;

      if (accepted.length === 0) {
        if (dest.id === 'dest_night_market') startH = 17.5;
        else if (dest.id === 'dest_sunset_town' && dayStops.length === 1) startH = 15.5;
        else if (dest.id === 'dest_grand_world' && dayStops.length === 1) startH = 15.0;
        else startH = Math.max(8.0, win.minStart);
      } else {
        startH += estimateTravelHours(prevDest, dest);
        if (startH >= 12.0 && startH < 13.0 && dest.id !== 'dest_an_thoi_islands') {
          startH = 13.0;
        }
        if (startH < win.minStart) {
          startH = dest.id === 'dest_night_market' ? 17.5 : win.minStart;
        }
      }

      const endH = startH + dur;
      if (endH <= win.maxEnd + 0.01 || accepted.length === 0) {
        accepted.push(stop);
        cursorHour = endH;
        prevDest = dest;
      } else {
        removedNames.push(dest.name);
      }
    }

    kept.push(...accepted);
  }

  return {
    stops: recalculateTimelineStops(kept, daysCount, allDestinations, originStop),
    removedNames,
  };
}

export type IslandZone = 'north' | 'central' | 'south';

export function getDestinationZone(region: RegionId): IslandZone {
  if (region === 'north') return 'north';
  if (region === 'south' || region === 'an_thoi') return 'south';
  return 'central'; // duong_dong & east (along central axis ĐT.47 / Trần Hưng Đạo / ĐT.973)
}

const SHORT_EN_ROUTE_IDS = new Set<string>([
  'dest_nha_thung_nuoc_mam',
  'dest_vuon_tieu',
  'dest_ho_quoc',
  'dest_dinh_cau',
  'dest_suoi_tranh',
  'dest_prison',
  'dest_ganh_dau',
]);

/**
 * Xác định các điểm tham quan ngắn (≤ 1,5 giờ) tiện ghé trên trục đường khi chuyển vùng
 * Bắc ↔ Nam đảo như chùa, vườn tiêu, nhà thùng nước mắm, Dinh Cậu, Suối Tranh, Nhà tù.
 */
export function isShortEnRouteStop(dest: Destination): boolean {
  if (SHORT_EN_ROUTE_IDS.has(dest.id)) return true;
  if (EVENING_ALLOWED_IDS.has(dest.id)) return false;
  return snapDurationHours(dest.visit_duration_hours || 2) <= 1.5;
}

/**
 * Kiểm tra xem một ngày có phải "Ngày chuyển vùng" (di chuyển qua lại giữa Bắc và Nam đảo)
 * hay không để hiển thị nhãn hướng dẫn trực quan trong Timeline.
 */
export function detectTransitionDayInfo(
  dayStops: PlannedStop[],
  prevDayStops: PlannedStop[],
  nextDayStops: PlannedStop[],
  destMap: Record<string, Destination>
): { isTransition: boolean; directionLabel: string | null } {
  if (dayStops.length === 0) return { isTransition: false, directionLabel: null };

  const getPrimaryZone = (stops: PlannedStop[]): IslandZone | null => {
    const counts: Record<IslandZone, number> = { north: 0, central: 0, south: 0 };
    stops.forEach((s) => {
      const d = destMap[s.destinationId];
      if (!d) return;
      counts[getDestinationZone(d.region)] += 1;
    });
    if (counts.north === 0 && counts.central === 0 && counts.south === 0) return null;
    if (counts.north > counts.south && counts.north >= counts.central) return 'north';
    if (counts.south > counts.north && counts.south >= counts.central) return 'south';
    if (counts.central > 0) return 'central';
    return counts.north >= counts.south ? 'north' : 'south';
  };

  const prevZone = getPrimaryZone(prevDayStops);
  const nextZone = getPrimaryZone(nextDayStops);
  const dayZones = new Set(
    dayStops
      .map((s) => destMap[s.destinationId])
      .filter((d): d is Destination => Boolean(d))
      .map((d) => getDestinationZone(d.region))
  );

  // Day sits strictly between North and South
  if ((prevZone === 'north' && nextZone === 'south') || (prevZone === 'south' && nextZone === 'north')) {
    const label =
      prevZone === 'north'
        ? 'Chuyển vùng Bắc → Nam · Ghé nhanh tiện tuyến'
        : 'Chuyển vùng Nam → Bắc · Ghé nhanh tiện tuyến';
    return { isTransition: true, directionLabel: label };
  }

  // Or day itself combines central short stops with one endpoint region when adjacent to opposite
  if (
    dayZones.has('central') &&
    ((dayZones.has('north') && nextZone === 'south') ||
      (dayZones.has('south') && nextZone === 'north'))
  ) {
    return {
      isTransition: true,
      directionLabel: 'Ghé nhanh tiện tuyến trước khi chuyển vùng',
    };
  }

  return { isTransition: false, directionLabel: null };
}

function canFitDaySchedule(
  items: Destination[],
  _dayNum: number
): boolean {
  if (items.length === 0) return true;
  const sorted = [...items].sort((a, b) => {
    const phaseDiff = getSchedulePhaseRank(a.id) - getSchedulePhaseRank(b.id);
    if (phaseDiff !== 0) return phaseDiff;
    const minDiff = getDestinationTimeWindow(a.id).minStart - getDestinationTimeWindow(b.id).minStart;
    if (minDiff !== 0) return minDiff;
    return (b.latitude ?? 10) - (a.latitude ?? 10);
  });

  const daytimeCount = sorted.filter((d) => !getDestinationTimeWindow(d.id).eveningAllowed).length;
  if (daytimeCount > 3) return false;

  let cursorHour = 8.0;
  let prevDest: Destination | null = null;

  for (let i = 0; i < sorted.length; i++) {
    const dest = sorted[i];
    const win = getDestinationTimeWindow(dest.id);
    const dur = snapDurationHours(dest.visit_duration_hours || 2);

    if (i === 0) {
      if (dest.id === 'dest_night_market') cursorHour = 17.5;
      else if (dest.id === 'dest_sunset_town' && sorted.length === 1) cursorHour = 15.5;
      else if (dest.id === 'dest_grand_world' && sorted.length === 1) cursorHour = 15.0;
      else cursorHour = Math.max(8.0, win.minStart);
    } else {
      cursorHour += estimateTravelHours(prevDest, dest);
      if (cursorHour >= 12.0 && cursorHour < 13.0 && dest.id !== 'dest_an_thoi_islands') {
        cursorHour = 13.0;
      }
      if (cursorHour < win.minStart) {
        cursorHour = dest.id === 'dest_night_market' ? 17.5 : win.minStart;
      }
    }

    const endH = cursorHour + dur;
    if (endH > win.maxEnd + 0.01) {
      return false;
    }

    cursorHour = endH;
    prevDest = dest;
  }

  return true;
}

function sortDestinationsForDay(items: Destination[], northToSouth = true): Destination[] {
  return [...items].sort((a, b) => {
    const phaseDiff = getSchedulePhaseRank(a.id) - getSchedulePhaseRank(b.id);
    if (phaseDiff !== 0) return phaseDiff;
    const minDiff = getDestinationTimeWindow(a.id).minStart - getDestinationTimeWindow(b.id).minStart;
    if (minDiff !== 0) return minDiff;
    const latA = a.latitude ?? 10;
    const latB = b.latitude ?? 10;
    return northToSouth ? latB - latA : latA - latB;
  });
}

function isZoneCompatible(dayItems: Destination[], candidate: Destination, allowCorridorShort = true): boolean {
  if (dayItems.length === 0) return true;
  const candZone = getDestinationZone(candidate.region);
  const existingZones = new Set(dayItems.map((d) => getDestinationZone(d.region)));

  // NEVER mix North and South on the same day when we have >= 2 days
  if (candZone === 'north' && existingZones.has('south')) return false;
  if (candZone === 'south' && existingZones.has('north')) return false;

  // Short corridor stops along central highway (or Chùa Hộ Quốc / Nhà tù) fit nicely with neighboring zone
  if (allowCorridorShort && isShortEnRouteStop(candidate)) {
    if (candZone === 'central') return true;
    if (
      (candidate.id === 'dest_ho_quoc' || candidate.id === 'dest_prison') &&
      !existingZones.has('north')
    ) {
      return true;
    }
  }

  return existingZones.has(candZone) || (!existingZones.has('north') && !existingZones.has('south'));
}

/**
 * Thuật toán tự động thiết kế lịch trình thông minh theo vùng & thời gian:
 * - TUYỆT ĐỐI không xếp điểm Bắc đảo và Nam đảo/An Thới chung 1 ngày khi có ≥ 2 ngày.
 * - Khi có cả Bắc đảo và Nam đảo, sắp xếp trục di chuyển hợp lý (Bắc → Chuyển vùng trung tâm → Nam
 *   hoặc ngược lại) và ưu tiên đặt các điểm ngắn tiện tuyến (chùa, vườn tiêu, nhà thùng nước mắm,
 *   Dinh Cậu, Suối Tranh...) vào ngày chuyển vùng — không xếp điểm mất nhiều giờ vào ngày chuyển vùng.
 * - Đưa điểm tham quan ban ngày lên trước (08:00–17:00), chỉ xếp VinWonders, Grand World,
 *   Sunset Town, Chợ đêm vào buổi tối.
 */
export function autoOptimizeItinerary(
  selectedIds: string[],
  daysCount: number,
  originStopId: string,
  _group: TravelGroup,
  _styles: TravelStyle[],
  allDestinations: Destination[],
  allStops: TransitStop[]
): {
  stops: PlannedStop[];
  suggestions: { day: number; destination: Destination; reason: string }[];
  droppedDestinations: { destination: Destination; reason: string }[];
} {
  const destMap = new Map(allDestinations.map((d) => [d.id, d]));
  const selected = selectedIds
    .map((id) => destMap.get(id))
    .filter((d): d is Destination => Boolean(d));

  if (selected.length === 0) {
    return { stops: [], suggestions: [], droppedDestinations: [] };
  }

  const originStop = allStops.find((s) => s.id === originStopId);

  const northAll = selected.filter((d) => getDestinationZone(d.region) === 'north');
  const southAll = selected.filter((d) => getDestinationZone(d.region) === 'south');
  const centralAll = selected.filter((d) => getDestinationZone(d.region) === 'central');

  const hasNorth = northAll.length > 0;
  const hasSouth = southAll.length > 0;
  const hasBothEnds = hasNorth && hasSouth;

  const dayBuckets: Destination[][] = Array.from({ length: Math.max(1, daysCount) }, () => []);
  const droppedDestinations: { destination: Destination; reason: string }[] = [];

  if (daysCount === 1) {
    // Choose the single dominant coherent zone so 1-day trips never bounce North <-> South
    const dominantZone: IslandZone =
      northAll.length > southAll.length && northAll.length >= centralAll.length
        ? 'north'
        : southAll.length >= northAll.length && southAll.length >= centralAll.length && southAll.length > 0
        ? 'south'
        : 'central';

    const keptPool: Destination[] = [];
    selected.forEach((d) => {
      const z = getDestinationZone(d.region);
      if (z === dominantZone) {
        keptPool.push(d);
      } else if (z === 'central' && (isShortEnRouteStop(d) || d.id === 'dest_night_market')) {
        // Short en-route stop or night market can pair gently in a 1-day trip if time fits
        keptPool.push(d);
      } else {
        droppedDestinations.push({
          destination: d,
          reason: `Không nên ghép chung ${getRegionLabel(d.region)} với vùng chính trong lịch trình 1 ngày (di chuyển xa dễ mệt). Hãy tăng lên ≥ 2 ngày để tách riêng Bắc đảo và Nam đảo.`,
        });
      }
    });

    const ordered = sortDestinationsForDay(keptPool, dominantZone === 'north');
    for (const candidate of ordered) {
      if (canFitDaySchedule([...dayBuckets[0], candidate], 1)) {
        dayBuckets[0].push(candidate);
      } else {
        const win = getDestinationTimeWindow(candidate.id);
        droppedDestinations.push({
          destination: candidate,
          reason: win.eveningAllowed
            ? `Không đủ thời gian ghép thêm trong ngày (${win.openingLabel}).`
            : `Vượt khung 17:00 (${win.openingLabel}) nên không xếp vào ban đêm trong lịch trình 1 ngày.`,
        });
      }
    }
  } else {
    // Multi-day optimization (daysCount >= 2): STRICTLY separate North and South
    const maxHoursPerDay = daysCount >= 4 ? 7.0 : 8.5;

    // Separate central stops into short en-route stops (transfer-day ideal) vs long stops vs night market
    const centralShort = centralAll.filter(
      (d) => isShortEnRouteStop(d) && d.id !== 'dest_night_market'
    );
    const centralLong = centralAll.filter(
      (d) => !isShortEnRouteStop(d) && d.id !== 'dest_night_market'
    );
    const nightMarkets = centralAll.filter((d) => d.id === 'dest_night_market');

    // Also identify short highway stops inside South (e.g., Chùa Hộ Quốc, Nhà tù PQ) usable on transfer day if South days are full
    const southShortEnRoute = southAll.filter((d) => isShortEnRouteStop(d));
    const southHeavy = southAll.filter((d) => !isShortEnRouteStop(d));

    // Order endpoints cleanly: South first when arriving at Bãi Vòng / Sân bay (closer to central-south),
    // otherwise North -> Transition -> South (natural north-to-south axis)
    const startSouthFirst = originStopId === 'stop_airport' || originStopId === 'stop_bai_vong';

    const tryPlaceIntoDays = (
      items: Destination[],
      dayIndices: number[],
      maxDayHours: number,
      requireShortOnly = false
    ): Destination[] => {
      const unplaced: Destination[] = [];
      for (const item of items) {
        if (requireShortOnly && !isShortEnRouteStop(item)) {
          unplaced.push(item);
          continue;
        }
        let placed = false;
        for (const dIdx of dayIndices) {
          const curr = dayBuckets[dIdx];
          if (!isZoneCompatible(curr, item)) continue;
          const currHours = curr.reduce(
            (sum, x) => sum + snapDurationHours(x.visit_duration_hours),
            0
          );
          const nextHours = snapDurationHours(item.visit_duration_hours);
          const maxStops = requireShortOnly ? 3 : 4;

          if (
            curr.length < maxStops &&
            (curr.length === 0 || currHours + nextHours <= maxDayHours) &&
            canFitDaySchedule([...curr, item], dIdx + 1)
          ) {
            curr.push(item);
            placed = true;
            break;
          }
        }
        if (!placed) unplaced.push(item);
      }
      return unplaced;
    };

    const allDayIdx = Array.from({ length: daysCount }, (_, i) => i);

    if (hasBothEnds) {
      // Reserve realistic day slots for North, Transition (if >= 3 days), and South
      const northDemand = northAll.reduce((s, d) => s + snapDurationHours(d.visit_duration_hours), 0);
      const southDemand = southAll.reduce((s, d) => s + snapDurationHours(d.visit_duration_hours), 0);
      const hasTransferStopPool =
        centralShort.length > 0 || centralLong.length > 0 || nightMarkets.length > 0;

      let northDaysCount = Math.max(1, Math.ceil(northDemand / 7.5));
      let southDaysCount = Math.max(1, Math.ceil(southDemand / 7.5));

      let transferDaysCount = 0;
      if (daysCount >= 3 && hasTransferStopPool) {
        transferDaysCount = 1;
      }

      // Fit day counts inside total daysCount
      while (northDaysCount + southDaysCount + transferDaysCount > daysCount) {
        if (southDaysCount > 1 && southDaysCount >= northDaysCount) southDaysCount--;
        else if (northDaysCount > 1) northDaysCount--;
        else if (transferDaysCount > 0) transferDaysCount--;
        else break;
      }

      // If we still have spare days on a 4-7 day trip and long central stops exist, give them their own day
      if (
        northDaysCount + southDaysCount + transferDaysCount < daysCount &&
        centralLong.length > 0 &&
        transferDaysCount === 0
      ) {
        transferDaysCount = 1;
      }

      // Assign day index ranges cleanly along island axis: EndA -> Transfer (middle) -> EndB
      const firstEndIndices: number[] = [];
      const transferIndices: number[] = [];
      const secondEndIndices: number[] = [];

      const firstCount = startSouthFirst ? southDaysCount : northDaysCount;
      const secondCount = startSouthFirst ? northDaysCount : southDaysCount;

      let cursor = 0;
      for (let i = 0; i < firstCount; i++) firstEndIndices.push(cursor++);
      for (let i = 0; i < transferDaysCount; i++) transferIndices.push(cursor++);
      for (let i = 0; i < secondCount; i++) secondEndIndices.push(cursor++);

      // Any extra empty days (e.g., 5-6 day relaxing trip) sit gracefully as rest/buffer days
      const northIndices = startSouthFirst ? secondEndIndices : firstEndIndices;
      const southIndices = startSouthFirst ? firstEndIndices : secondEndIndices;

      // 1) Place heavy & regular North stops ONLY in North days
      const sortedNorth = sortDestinationsForDay(northAll, !startSouthFirst);
      const unplacedNorth = tryPlaceIntoDays(sortedNorth, northIndices, maxHoursPerDay);

      // 2) Place heavy South stops first, then short South stops in South days
      const sortedSouthHeavy = sortDestinationsForDay(southHeavy, !startSouthFirst);
      const sortedSouthShort = sortDestinationsForDay(southShortEnRoute, !startSouthFirst);
      const unplacedSouthHeavy = tryPlaceIntoDays(sortedSouthHeavy, southIndices, maxHoursPerDay);
      let unplacedSouthShort = tryPlaceIntoDays(sortedSouthShort, southIndices, maxHoursPerDay);

      // 3) Place short corridor stops (vườn tiêu, nhà thùng, dinh cậu, suối tranh, chùa hộ quốc)
      //    on the dedicated Transfer Day (ONLY short stops, light pace <= 4.5h daytime!)
      if (transferIndices.length > 0) {
        const sortedCentralShort = sortDestinationsForDay(centralShort, !startSouthFirst);
        const unplacedCentralShort = tryPlaceIntoDays(sortedCentralShort, transferIndices, 5.0, true);

        // Also allow leftover short South highway stops (Chùa Hộ Quốc / Nhà tù) on the transfer day
        if (unplacedSouthShort.length > 0) {
          unplacedSouthShort = tryPlaceIntoDays(unplacedSouthShort, transferIndices, 5.0, true);
        }

        // Handle long central stops carefully: only put on an EMPTY spare day, NEVER on a busy North/South transfer day!
        const spareEmptyDays = allDayIdx.filter(
          (i) =>
            dayBuckets[i].length === 0 &&
            !northIndices.includes(i) &&
            !southIndices.includes(i)
        );
        const unplacedCentralLong =
          spareEmptyDays.length > 0
            ? tryPlaceIntoDays(sortDestinationsForDay(centralLong, !startSouthFirst), spareEmptyDays, maxHoursPerDay)
            : centralLong;

        unplacedCentralShort.forEach((d) => {
          // Try fitting gently into a remaining empty day only
          const emptyIdx = allDayIdx.find((i) => dayBuckets[i].length === 0);
          if (emptyIdx !== undefined && canFitDaySchedule([d], emptyIdx + 1)) {
            dayBuckets[emptyIdx].push(d);
          } else {
            droppedDestinations.push({
              destination: d,
              reason: `Ngày chuyển vùng đã đủ điểm ghé ngắn tiện tuyến (≤ 1,5 giờ/điểm). Hãy tăng thêm ngày để không bị quá tải.`,
            });
          }
        });

        unplacedCentralLong.forEach((d) => {
          droppedDestinations.push({
            destination: d,
            reason: `Điểm này tốn nhiều thời gian (${d.visit_duration}) nên không xếp vào ngày chuyển vùng Bắc ↔ Nam. Hãy tăng số ngày để dành riêng 1 ngày khu vực trung tâm/Đông đảo.`,
          });
        });
      } else {
        // 2-day trip with both North and South selected: keep ONLY short central en-route stops if room remains
        const remainingCentralShort = tryPlaceIntoDays(
          sortDestinationsForDay(centralShort, !startSouthFirst),
          [...southIndices, ...northIndices],
          7.0,
          true
        );
        remainingCentralShort.forEach((d) => {
          droppedDestinations.push({
            destination: d,
            reason: `Chưa đủ ngày trống để thêm điểm trung tâm tiện tuyến khi phải tách riêng Bắc đảo và Nam đảo.`,
          });
        });
        centralLong.forEach((d) => {
          droppedDestinations.push({
            destination: d,
            reason: `Không xếp điểm dài (${d.visit_duration}) vào ngày di chuyển Bắc ↔ Nam. Khuyến nghị tăng lên ${Math.min(7, daysCount + 1)} ngày.`,
          });
        });
      }

      // 4) Place Chợ đêm (evening only) preferentially on Transfer day or a lighter compatible day
      const nightMarketTargetDays = [
        ...transferIndices,
        ...allDayIdx.filter(
          (i) =>
            !transferIndices.includes(i) &&
            !dayBuckets[i].some((x) => x.id === 'dest_an_thoi_islands' || x.id === 'dest_rach_vem')
        ),
        ...allDayIdx,
      ];
      const unplacedNightMarkets = tryPlaceIntoDays(nightMarkets, nightMarketTargetDays, 9.5);
      unplacedNightMarkets.forEach((d) => {
        droppedDestinations.push({
          destination: d,
          reason: `Không đủ thời gian ghép thêm ${d.name} vào buổi tối trong lịch trình ${daysCount} ngày.`,
        });
      });

      // Report any North / South stops that could not fit strictly within their own zone days
      [...unplacedNorth, ...unplacedSouthHeavy, ...unplacedSouthShort].forEach((d) => {
        const win = getDestinationTimeWindow(d.id);
        droppedDestinations.push({
          destination: d,
          reason: `Không đủ quỹ giờ hợp lệ (${win.openingLabel}) ở khu vực ${getRegionLabel(d.region)} mà không ghép chung Bắc đảo & Nam đảo. Hãy tăng lên ${Math.min(7, daysCount + 1)} ngày.`,
        });
      });
    } else {
      // Single endpoint region (North only, South only, or Central only)
      const orderedZones: IslandZone[] = hasNorth
        ? ['north', 'central']
        : hasSouth
        ? ['south', 'central']
        : ['central'];

      let cursorDay = 0;
      for (const z of orderedZones) {
        const pool =
          z === 'north'
            ? sortDestinationsForDay(northAll, true)
            : z === 'south'
            ? sortDestinationsForDay(southAll, false)
            : sortDestinationsForDay([...centralShort, ...centralLong, ...nightMarkets], true);

        const unplaced = [];
        for (const item of pool) {
          let placed = false;
          // Try from cursorDay onward
          for (let dIdx = cursorDay; dIdx < daysCount; dIdx++) {
            const curr = dayBuckets[dIdx];
            if (!isZoneCompatible(curr, item)) continue;
            const currHours = curr.reduce(
              (sum, x) => sum + snapDurationHours(x.visit_duration_hours),
              0
            );
            const nextHours = snapDurationHours(item.visit_duration_hours);
            if (
              (curr.length === 0 || currHours + nextHours <= maxHoursPerDay) &&
              canFitDaySchedule([...curr, item], dIdx + 1)
            ) {
              curr.push(item);
              cursorDay = dIdx;
              placed = true;
              break;
            }
          }
          // Try earlier compatible day before dropping
          if (!placed) {
            for (let dIdx = 0; dIdx < daysCount; dIdx++) {
              const curr = dayBuckets[dIdx];
              if (!isZoneCompatible(curr, item)) continue;
              if (canFitDaySchedule([...curr, item], dIdx + 1)) {
                curr.push(item);
                placed = true;
                break;
              }
            }
          }
          if (!placed) unplaced.push(item);
        }

        unplaced.forEach((d) => {
          const win = getDestinationTimeWindow(d.id);
          droppedDestinations.push({
            destination: d,
            reason: `Không đủ quỹ giờ tham quan hợp lệ (${win.openingLabel}) trong ${daysCount} ngày mà không vượt quá 17:00.`,
          });
        });

        if (cursorDay < daysCount - 1 && dayBuckets[cursorDay].length > 0) {
          cursorDay++;
        }
      }
    }
  }

  // Finalize stops with sequential accurate start times and transport suggestions
  const stops: PlannedStop[] = [];
  const suggestions: { day: number; destination: Destination; reason: string }[] = [];

  dayBuckets.forEach((items, index) => {
    const dayNum = index + 1;
    const isSouthDay = items.some((d) => getDestinationZone(d.region) === 'south');
    const sorted = sortDestinationsForDay(items, !isSouthDay);

    let cursorHour = 8.0;
    let prevDest: Destination | null = null;

    sorted.forEach((dest, idx) => {
      const win = getDestinationTimeWindow(dest.id);
      if (idx === 0) {
        if (dest.id === 'dest_night_market') cursorHour = 17.5;
        else if (dest.id === 'dest_sunset_town' && sorted.length === 1) cursorHour = 15.5;
        else if (dest.id === 'dest_grand_world' && sorted.length === 1) cursorHour = 15.0;
        else cursorHour = Math.max(8.0, win.minStart);
      } else {
        cursorHour += estimateTravelHours(prevDest, dest);
        if (cursorHour >= 12.0 && cursorHour < 13.0 && dest.id !== 'dest_an_thoi_islands') {
          cursorHour = 13.0;
        }
        if (cursorHour < win.minStart) {
          cursorHour = dest.id === 'dest_night_market' ? 17.5 : win.minStart;
        }
      }

      const startTime = formatHour(cursorHour);
      const snappedDuration = snapDurationHours(dest.visit_duration_hours || 2);
      const transportFromPrev = suggestTransportBetween(
        prevDest,
        dest,
        dayNum === 1 ? originStop : undefined
      );

      stops.push({
        uid: `stop_${dayNum}_${dest.id}`,
        destinationId: dest.id,
        day: dayNum,
        startTime,
        durationHours: snappedDuration,
        transportFromPrev,
        notes: dest.highlights[0] || '',
      });

      cursorHour += snappedDuration;
      prevDest = dest;
    });

    const totalDayHours = sorted.reduce((s, d) => s + snapDurationHours(d.visit_duration_hours), 0);
    if (sorted.length > 0 && sorted.length < 3 && totalDayHours < 5.0) {
      const anchor = sorted[sorted.length - 1];
      const candidate = allDestinations.find(
        (d) =>
          !selectedIds.includes(d.id) &&
          isZoneCompatible(sorted, d) &&
          (anchor.nearby_destinations.includes(d.id) ||
            d.region === anchor.region ||
            isShortEnRouteStop(d)) &&
          canFitDaySchedule([...sorted, d], dayNum)
      );
      if (candidate) {
        suggestions.push({
          day: dayNum,
          destination: candidate,
          reason: isShortEnRouteStop(candidate)
            ? `Điểm ngắn tiện tuyến (${candidate.visit_duration}) gần ${anchor.name}, hợp để ghé nhẹ trong Ngày ${dayNum}.`
            : `Cùng khu vực ${getRegionLabel(candidate.region)}, đủ giờ hoàn tất trong Ngày ${dayNum}.`,
        });
      }
    }
  });

  void REGION_ORDER;
  return { stops, suggestions, droppedDestinations };
}

export function encodeItineraryToQuery(itinerary: UserItinerary): string {
  try {
    const json = JSON.stringify(itinerary);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return btoa(binary);
  } catch {
    return '';
  }
}

export function decodeItineraryFromQuery(encoded: string): UserItinerary | null {
  try {
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as UserItinerary;
    if (parsed && Array.isArray(parsed.stops)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function wrapCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function exportItineraryAsPng(
  itinerary: UserItinerary,
  destinations: Destination[],
  originStopName?: string
): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness failure and continue with system sans fallback
    }
  }

  const destMap = new Map(destinations.map((d) => [d.id, d]));
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) return;

  const width = 1120;
  const outerPad = 48;
  const cardPadX = 32;
  const contentWidth = width - outerPad * 2;
  const titleFont = '400 32px "PS Anton", "Anton", "Noto Sans", sans-serif';
  const sansFontBold = '600 16px "Noto Sans", system-ui, sans-serif';
  const sansFontSub = '400 13px "Noto Sans", system-ui, sans-serif';
  const sansFontNote = '400 12px "Noto Sans", system-ui, sans-serif';

  const titleText = itinerary.title?.trim() || 'Lịch trình khám phá Phú Quốc';
  mCtx.font = titleFont;
  const titleLines = wrapCanvasText(mCtx, titleText, contentWidth - cardPadX * 2);

  const metaLine = `${itinerary.daysCount} ngày · Khởi hành ${formatDateVi(itinerary.startDate)} · ${itinerary.stops.length} điểm tham quan${originStopName ? ` · Xuất phát: ${originStopName}` : ''}`;
  mCtx.font = sansFontSub;
  const metaLines = wrapCanvasText(mCtx, metaLine, contentWidth - cardPadX * 2);

  const headerHeight = 32 + 22 + titleLines.length * 40 + 10 + metaLines.length * 20 + 28;

  const days = Array.from({ length: itinerary.daysCount }, (_, i) => i + 1);
  interface PreparedEntry {
    sortHour: number;
    isLeisure: boolean;
    dotColor: string;
    timeColor: string;
    timeRange: string;
    durationText: string;
    nameLines: string[];
    subLines: string[];
    noteLines: string[];
    blockHeight: number;
  }
  interface PreparedDay {
    day: number;
    heading: string;
    statsText: string;
    crossIslandWarning: boolean;
    entries: PreparedEntry[];
    cardHeight: number;
  }

  const textColWidth = contentWidth - cardPadX * 2 - 178;
  const includeLeisure = itinerary.includeHotelLeisure ?? true;

  const preparedDays: PreparedDay[] = days.map((day) => {
    const dayStops = itinerary.stops
      .filter((s) => s.day === day)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const regionSet = new Set(
      dayStops.map((s) => destMap.get(s.destinationId)?.region).filter((r): r is RegionId => Boolean(r))
    );
    const regionsText = Array.from(regionSet).map(getRegionLabel).join(' · ');
    const crossIslandWarning =
      regionSet.has('north') && (regionSet.has('south') || regionSet.has('an_thoi'));
    const totalHours = dayStops.reduce((sum, s) => sum + snapDurationHours(s.durationHours || 2), 0);

    const preparedStops: PreparedEntry[] = dayStops.map((stop) => {
      const dest = destMap.get(stop.destinationId);
      const name = dest?.name || stop.destinationId;
      const regionLabel = dest ? getRegionLabel(dest.region) : '';
      const subText = [regionLabel, stop.transportFromPrev].filter(Boolean).join(' · ');

      mCtx.font = sansFontBold;
      const nameLines = wrapCanvasText(mCtx, name, textColWidth);
      mCtx.font = sansFontSub;
      const subLines = wrapCanvasText(mCtx, subText, textColWidth);
      mCtx.font = sansFontNote;
      const noteLines = stop.notes ? wrapCanvasText(mCtx, stop.notes, textColWidth) : [];

      const blockHeight =
        nameLines.length * 22 +
        subLines.length * 19 +
        (noteLines.length > 0 ? 4 + noteLines.length * 17 : 0) +
        20;

      return {
        sortHour: parseTimeToHours(stop.startTime),
        isLeisure: false,
        dotColor: dest ? getRegionColor(dest.region) : '#E1674C',
        timeColor: '#E1674C',
        timeRange: formatTimeRange(stop.startTime, snapDurationHours(stop.durationHours)),
        durationText: formatDurationLabel(stop.durationHours),
        nameLines,
        subLines,
        noteLines,
        blockHeight: Math.max(58, blockHeight),
      };
    });

    const leisure = computeDayLeisureSuggestion(
      day,
      dayStops,
      itinerary.daysCount,
      includeLeisure
    );

    if (leisure) {
      mCtx.font = sansFontBold;
      const nameLines = wrapCanvasText(mCtx, leisure.title, textColWidth);
      mCtx.font = sansFontSub;
      const subLines = wrapCanvasText(mCtx, leisure.subtitle, textColWidth);
      const blockHeight = nameLines.length * 22 + subLines.length * 19 + 20;

      preparedStops.push({
        sortHour: leisure.sortHour,
        isLeisure: true,
        dotColor: '#42AE85',
        timeColor: '#0F766E',
        timeRange: leisure.timeRange,
        durationText: leisure.durationText,
        nameLines,
        subLines,
        noteLines: [],
        blockHeight: Math.max(58, blockHeight),
      });
    }

    preparedStops.sort((a, b) => a.sortHour - b.sortHour);

    const stopsSum =
      preparedStops.length === 0
        ? 42
        : preparedStops.reduce((acc, s) => acc + s.blockHeight, 0);

    const cardHeight =
      58 + // day header
      (crossIslandWarning ? 42 : 0) +
      stopsSum +
      20;

    return {
      day,
      heading: regionsText
        ? `Khám phá ${regionsText}`
        : leisure
        ? 'Tự do nghỉ ngơi, tắm biển'
        : 'Ngày tự do nghỉ dưỡng',
      statsText:
        dayStops.length > 0
          ? `${dayStops.length} điểm · ~${formatDurationLabel(totalHours)}`
          : 'Nghỉ dưỡng tự do',
      crossIslandWarning,
      entries: preparedStops,
      cardHeight,
    };
  });

  const daysTotalHeight =
    preparedDays.reduce((sum, d) => sum + d.cardHeight, 0) + Math.max(0, preparedDays.length - 1) * 20;
  const footerHeight = 56;
  const totalHeight = outerPad + headerHeight + 24 + daysTotalHeight + 24 + footerHeight + 24;

  const dpr = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * dpr;
  canvas.height = totalHeight * dpr;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr, dpr);

  // Page canvas background
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, width, totalHeight);

  // Header editorial card
  let y = outerPad;
  drawRoundedRect(ctx, outerPad, y, contentWidth, headerHeight, 14);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Top coral accent bar on header card
  ctx.save();
  drawRoundedRect(ctx, outerPad, y, contentWidth, headerHeight, 14);
  ctx.clip();
  ctx.fillStyle = '#E1674C';
  ctx.fillRect(outerPad, y, contentWidth, 6);
  ctx.restore();

  let hy = y + 34;
  ctx.fillStyle = '#E1674C';
  ctx.font = '700 12px "Noto Sans", system-ui, sans-serif';
  ctx.fillText('KHÁM PHÁ ĐẢO NGỌC · LỊCH TRÌNH DU LỊCH PHÚ QUỐC', outerPad + cardPadX, hy);

  hy += 34;
  ctx.fillStyle = '#0F172A';
  ctx.font = titleFont;
  titleLines.forEach((line) => {
    ctx.fillText(line, outerPad + cardPadX, hy);
    hy += 40;
  });

  hy += 2;
  ctx.fillStyle = '#475569';
  ctx.font = sansFontSub;
  metaLines.forEach((line) => {
    ctx.fillText(line, outerPad + cardPadX, hy);
    hy += 20;
  });

  y += headerHeight + 24;

  // Render Day Cards
  preparedDays.forEach((dayData) => {
    drawRoundedRect(ctx, outerPad, y, contentWidth, dayData.cardHeight, 14);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Day Header
    const dayLabel = `NGÀY ${String(dayData.day).padStart(2, '0')}`;
    ctx.fillStyle = '#E1674C';
    ctx.font = '700 13px "Noto Sans", system-ui, sans-serif';
    ctx.fillText(dayLabel, outerPad + cardPadX, y + 34);

    const dayLabelW = ctx.measureText(dayLabel).width;
    ctx.fillStyle = '#0F172A';
    ctx.font = '400 20px "PS Anton", "Anton", "Noto Sans", sans-serif';
    ctx.fillText(`·  ${dayData.heading}`, outerPad + cardPadX + dayLabelW + 10, y + 34);

    ctx.font = '500 12px "Noto Sans", system-ui, sans-serif';
    ctx.fillStyle = '#64748B';
    const statsW = ctx.measureText(dayData.statsText).width;
    ctx.fillText(dayData.statsText, outerPad + contentWidth - cardPadX - statsW, y + 34);

    ctx.strokeStyle = '#F1F5F9';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(outerPad + cardPadX, y + 50);
    ctx.lineTo(outerPad + contentWidth - cardPadX, y + 50);
    ctx.stroke();

    let dy = y + 72;

    if (dayData.crossIslandWarning) {
      drawRoundedRect(ctx, outerPad + cardPadX, dy - 14, contentWidth - cardPadX * 2, 30, 8);
      ctx.fillStyle = '#FEF9C3';
      ctx.fill();
      ctx.fillStyle = '#854D0E';
      ctx.font = '500 12px "Noto Sans", system-ui, sans-serif';
      ctx.fillText(
        'Lưu ý lộ trình: Ngày này có điểm ở cả Bắc đảo và Nam đảo (~45–50 km), nên cộng thêm ~1 giờ di chuyển.',
        outerPad + cardPadX + 12,
        dy + 6
      );
      dy += 42;
    }

    if (dayData.entries.length === 0) {
      ctx.fillStyle = '#64748B';
      ctx.font = 'italic 14px "Noto Sans", system-ui, sans-serif';
      ctx.fillText('Ngày tự do nghỉ dưỡng / chưa gán điểm tham quan.', outerPad + cardPadX, dy + 6);
    } else {
      const timelineX = outerPad + cardPadX + 148;
      dayData.entries.forEach((item, sIdx) => {
        const isLast = sIdx === dayData.entries.length - 1;
        const dotColor = item.dotColor;

        // Vertical connector line to next stop
        if (!isLast) {
          ctx.strokeStyle = '#E2E8F0';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(timelineX, dy + 4);
          ctx.lineTo(timelineX, dy + item.blockHeight - 2);
          ctx.stroke();
        }

        // Colored timeline dot
        ctx.beginPath();
        ctx.arc(timelineX, dy - 4, 6, 0, Math.PI * 2);
        ctx.fillStyle = dotColor;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Left Time Column
        ctx.fillStyle = item.timeColor;
        ctx.font = '600 13px "Noto Sans", system-ui, sans-serif';
        ctx.fillText(item.timeRange, outerPad + cardPadX, dy);

        ctx.fillStyle = '#64748B';
        ctx.font = '400 12px "Noto Sans", system-ui, sans-serif';
        ctx.fillText(item.durationText, outerPad + cardPadX, dy + 18);

        // Right Content Column
        const contentX = timelineX + 24;
        let sy = dy;

        ctx.fillStyle = item.isLeisure ? '#0F766E' : '#0F172A';
        ctx.font = sansFontBold;
        item.nameLines.forEach((line) => {
          ctx.fillText(line, contentX, sy);
          sy += 22;
        });

        ctx.fillStyle = '#475569';
        ctx.font = sansFontSub;
        item.subLines.forEach((line) => {
          ctx.fillText(line, contentX, sy);
          sy += 19;
        });

        if (item.noteLines.length > 0) {
          sy += 2;
          ctx.fillStyle = '#64748B';
          ctx.font = sansFontNote;
          item.noteLines.forEach((line) => {
            ctx.fillText(line, contentX, sy);
            sy += 17;
          });
        }

        dy += item.blockHeight;
      });
    }

    y += dayData.cardHeight + 20;
  });

  // Footer
  y += 4;
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(outerPad, y);
  ctx.lineTo(width - outerPad, y);
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '500 12px "Noto Sans", system-ui, sans-serif';
  ctx.fillText('Khám Phá Đảo Ngọc · Phú Quốc Interactive Travel Guide', outerPad, y + 26);

  const rightFooter = 'Giờ tham quan & phương tiện gợi ý theo khoảng cách thực tế trên đảo';
  const rfW = ctx.measureText(rightFooter).width;
  ctx.fillText(rightFooter, width - outerPad - rfW, y + 26);

  const link = document.createElement('a');
  link.download = `lich-trinh-phu-quoc-${itinerary.daysCount}-ngay.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
