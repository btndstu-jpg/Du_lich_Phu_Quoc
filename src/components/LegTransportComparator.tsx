import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  Anchor,
  ArrowLeftRight,
  Bus,
  CableCar,
  Car,
  Check,
  Clock,
  Footprints,
  Navigation,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import type { Destination, TransitStop } from '@/src/types/travel';
import { estimateRoadDistanceKm } from '@/src/utils/geo';
import { getRegionLabel } from '@/src/utils/plannerEngine';
import {
  IllustratedIslandRouteCanvas,
  type CompareRouteLine,
  type RouteCanvasStop,
} from './IllustratedIslandRouteCanvas';

export interface EndpointItem {
  id: string;
  name: string;
  shortName: string;
  latitude: number | null;
  longitude: number | null;
  region?: Destination['region'];
  kind: 'destination' | 'transit_hub';
}

export interface TransportOptionResult {
  id: 'taxi' | 'motorbike' | 'bus' | 'walk' | 'cano' | 'cable_car';
  label: string;
  shortLabel: string;
  color: string;
  available: boolean;
  unavailableReason?: string;
  distanceKm: number;
  minutes: number;
  timeLabel: string;
  costLabel: string;
  note: string;
  applyText: string;
  speedRatio: number; // relative visual speed on track (1.0 = fastest)
  recommended?: boolean;
}

const VINBUS_COVERED_IDS = new Set([
  'stop_airport',
  'stop_bai_vong',
  'dest_duong_dong',
  'dest_dinh_cau',
  'dest_night_market',
  'dest_ong_lang',
  'dest_grand_world',
  'dest_vinwonders',
  'dest_safari',
  'dest_suoi_tranh',
  'dest_bai_truong',
  'dest_nha_thung_nuoc_mam',
  'dest_vuon_tieu',
]);

export function toShortEndpointName(name: string): string {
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
    .replace('Cảng tàu cao tốc Bãi Vòng', 'Cảng Bãi Vòng')
    .replace('Di tích lịch sử Nhà tù Phú Quốc', 'Nhà tù PQ')
    .replace('Khu du lịch Suối Tranh', 'Suối Tranh')
    .trim();
}

export function destinationToEndpoint(dest: Destination): EndpointItem {
  return {
    id: dest.id,
    name: dest.name,
    shortName: toShortEndpointName(dest.name),
    latitude: dest.latitude,
    longitude: dest.longitude,
    region: dest.region,
    kind: 'destination',
  };
}

export function transitStopToEndpoint(stop: TransitStop): EndpointItem {
  return {
    id: stop.id,
    name: stop.name,
    shortName: toShortEndpointName(stop.name),
    latitude: stop.latitude,
    longitude: stop.longitude,
    kind: 'transit_hub',
  };
}

function formatMinutesLabel(mins: number): string {
  const rounded = Math.max(4, Math.round(mins));
  if (rounded < 60) return `~${rounded} phút`;
  const h = Math.floor(rounded / 60);
  const rem = rounded % 60;
  return rem === 0 ? `~${h} giờ` : `~${h}g${String(rem).padStart(2, '0')}p`;
}

function formatVndRange(low: number, high: number): string {
  const fmt = (n: number) => `${Math.round(n / 1000) * 1000}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (low === high) return `${fmt(low)}đ`;
  return `${fmt(low)} – ${fmt(high)}đ`;
}

export function computeTransportOptions(
  from: EndpointItem,
  to: EndpointItem
): { options: TransportOptionResult[]; baseDistanceKm: number; isSeaCrossing: boolean } {
  const isAnThoiHop =
    from.id === 'dest_an_thoi_islands' || to.id === 'dest_an_thoi_islands';
  const isHonThomHop = from.id === 'dest_hon_thom' || to.id === 'dest_hon_thom';
  const isSeaCrossing = isAnThoiHop || isHonThomHop;

  const hasCoords =
    from.latitude != null &&
    from.longitude != null &&
    to.latitude != null &&
    to.longitude != null;

  const baseDistanceKm = hasCoords
    ? Number(
        Math.max(
          0.4,
          estimateRoadDistanceKm(
            from.latitude!,
            from.longitude!,
            to.latitude!,
            to.longitude!,
            isSeaCrossing
          )
        ).toFixed(1)
      )
    : 8;

  const list: TransportOptionResult[] = [];

  if (isHonThomHop) {
    const cableDist = Math.max(7.9, Math.min(baseDistanceKm, 12));
    list.push({
      id: 'cable_car',
      label: 'Cáp treo 3 dây Hòn Thơm',
      shortLabel: 'Cáp treo',
      color: '#D97706',
      available: true,
      distanceKm: Number(cableDist.toFixed(1)),
      minutes: 18,
      timeLabel: '~15–20 phút',
      costLabel: 'Vé khứ hồi ~600–650k',
      note: 'Tuyến cáp treo vượt biển dài nhất thế giới, ngắm trọn vịnh An Thới từ trên cao.',
      applyText: 'Cáp treo 3 dây Hòn Thơm (từ Ga Ánh Dương)',
      speedRatio: 1,
      recommended: true,
    });
    list.push({
      id: 'cano',
      label: 'Cano cao tốc',
      shortLabel: 'Cano',
      color: '#0284C7',
      available: true,
      distanceKm: baseDistanceKm,
      minutes: Math.max(15, Math.round((baseDistanceKm / 34) * 60)),
      timeLabel: formatMinutesLabel(Math.max(15, (baseDistanceKm / 34) * 60)),
      costLabel: 'Tour ghép ~650–950k',
      note: 'Phù hợp nếu kết hợp lặn ngắm san hô các hòn nhỏ trước khi ghé Hòn Thơm.',
      applyText: 'Cano cao tốc vượt biển từ Cảng An Thới',
      speedRatio: 1,
    });
    list.push({
      id: 'taxi',
      label: 'Taxi / Ô-tô (không qua biển)',
      shortLabel: 'Taxi / Ô-tô',
      color: '#24A4D3',
      available: false,
      unavailableReason: 'Chỉ chạy tới Ga Ánh Dương / Cảng An Thới đất liền',
      distanceKm: baseDistanceKm,
      minutes: 0,
      timeLabel: 'Không khả dụng',
      costLabel: '—',
      note: 'Đi taxi tới Ga Ánh Dương (Sunset Town), sau đó chuyển sang cáp treo vượt biển.',
      applyText: 'Taxi tới Ga Ánh Dương + Cáp treo',
      speedRatio: 0,
    });
  } else if (isAnThoiHop) {
    const seaKm = Math.max(6.5, baseDistanceKm);
    const canoMins = Math.max(20, Math.round((seaKm / 35) * 60));
    list.push({
      id: 'cano',
      label: 'Cano cao tốc vượt biển',
      shortLabel: 'Cano',
      color: '#0284C7',
      available: true,
      distanceKm: Number(seaKm.toFixed(1)),
      minutes: canoMins,
      timeLabel: formatMinutesLabel(canoMins),
      costLabel: 'Tour ghép ~600–950k',
      note: 'Nhanh nhất để di chuyển giữa Hòn Móng Tay, Hòn Gầm Ghì và Hòn Mây Rút.',
      applyText: 'Cano cao tốc từ Cảng An Thới',
      speedRatio: 1,
      recommended: true,
    });
    list.push({
      id: 'taxi',
      label: 'Đường bộ tới Cảng An Thới',
      shortLabel: 'Ô-tô (đến cảng)',
      color: '#24A4D3',
      available: false,
      unavailableReason: 'Cần xuống Cảng An Thới chuyển sang cano/tàu du lịch',
      distanceKm: Number(seaKm.toFixed(1)),
      minutes: 0,
      timeLabel: 'Chặng biển',
      costLabel: '—',
      note: 'Đường bộ không ra trực tiếp cụm đảo An Thới. Hãy xuất phát từ cảng trước 09:00.',
      applyText: 'Taxi đến Cảng An Thới + Cano',
      speedRatio: 0,
    });
  } else {
    const taxiMins = Math.max(6, Math.round((baseDistanceKm / 38) * 60 + 2));
    const motoMins = Math.max(7, Math.round((baseDistanceKm / 32) * 60 + 1));
    const busAvailable = VINBUS_COVERED_IDS.has(from.id) && VINBUS_COVERED_IDS.has(to.id);
    const busMins = Math.max(12, Math.round((baseDistanceKm / 26) * 60 + 10));
    const walkAvailable = baseDistanceKm <= 3.5;
    const walkMins = Math.max(5, Math.round((baseDistanceKm / 4.5) * 60));

    const taxiLow = 10000 + baseDistanceKm * 13500;
    const taxiHigh = 10000 + baseDistanceKm * 17000;

    list.push({
      id: 'taxi',
      label: 'Taxi điện Xanh SM / Ô-tô',
      shortLabel: 'Taxi / Ô-tô',
      color: '#0EA5E9',
      available: true,
      distanceKm: baseDistanceKm,
      minutes: taxiMins,
      timeLabel: formatMinutesLabel(taxiMins),
      costLabel: formatVndRange(taxiLow, taxiHigh),
      note:
        baseDistanceKm > 25
          ? 'Chặng dài xuyên đảo — ô-tô/taxi máy lạnh êm ái, đón trả tận cổng, phù hợp gia đình.'
          : 'Nhanh chóng, điều hòa mát, biết trước cước phí trên ứng dụng.',
      applyText: `Taxi Xanh SM / Ô-tô (~${baseDistanceKm} km)`,
      speedRatio: 1,
      recommended: baseDistanceKm > 3.5 && !busAvailable,
    });

    list.push({
      id: 'motorbike',
      label: 'Xe máy tự lái',
      shortLabel: 'Xe máy',
      color: '#E1674C',
      available: true,
      distanceKm: baseDistanceKm,
      minutes: motoMins,
      timeLabel: formatMinutesLabel(motoMins),
      costLabel: '120–150k/ngày + xăng',
      note:
        from.id === 'dest_rach_vem' || to.id === 'dest_rach_vem'
          ? 'Cơ động nhưng lưu ý đoạn cuối vào Rạch Vẹm có đường đất nhỏ, nên đi ban ngày.'
          : 'Tiết kiệm, linh hoạt dừng chụp ảnh dọc cung đường ven biển Phú Quốc.',
      applyText: `Xe máy tự lái (~${baseDistanceKm} km)`,
      speedRatio: 1,
    });

    list.push({
      id: 'bus',
      label: 'Xe buýt điện VinBus (17/19/20)',
      shortLabel: 'VinBus',
      color: '#10B981',
      available: busAvailable,
      unavailableReason: busAvailable
        ? undefined
        : 'Chưa có tuyến VinBus trực tiếp phủ đến một hoặc cả hai điểm này',
      distanceKm: Number((baseDistanceKm * 1.12).toFixed(1)),
      minutes: busMins,
      timeLabel: busAvailable ? formatMinutesLabel(busMins) : 'Chưa hỗ trợ',
      costLabel: busAvailable ? '50.000đ/lượt' : '—',
      note: busAvailable
        ? 'Xe buýt điện êm ái trên trục Tây – Bắc đảo (đã tính ~10 phút chờ xe tại trạm).'
        : 'Khu vực Nam đảo, Bãi Sao, Rạch Vẹm hoặc Hàm Ninh hiện nên đi Taxi / ô-tô hoặc xe máy.',
      applyText: 'VinBus tuyến 17 / 19 / 20 (50.000đ/lượt)',
      speedRatio: 1,
      recommended: busAvailable && baseDistanceKm >= 8,
    });

    if (walkAvailable) {
      list.push({
        id: 'walk',
        label: 'Đi bộ tham quan',
        shortLabel: 'Đi bộ',
        color: '#475569',
        available: true,
        distanceKm: baseDistanceKm,
        minutes: walkMins,
        timeLabel: formatMinutesLabel(walkMins),
        costLabel: 'Miễn phí',
        note: 'Hai điểm rất gần nhau — thích hợp tản bộ ngắm cảnh và ghé quán địa phương.',
        applyText: `Đi bộ (${formatMinutesLabel(walkMins)})`,
        speedRatio: 1,
        recommended: baseDistanceKm <= 1.2,
      });
    }
  }

  const availMins = list.filter((x) => x.available && x.minutes > 0).map((x) => x.minutes);
  const fastest = availMins.length > 0 ? Math.min(...availMins) : 15;
  const normalized = list.map((item) => {
    if (!item.available || item.minutes <= 0) return { ...item, speedRatio: 0 };
    const ratio = Math.min(3.4, Math.max(1, item.minutes / fastest));
    return { ...item, speedRatio: ratio };
  });

  return { options: normalized, baseDistanceKm, isSeaCrossing };
}

function ModeGlyph({ id, className }: { id: TransportOptionResult['id']; className?: string }) {
  switch (id) {
    case 'bus':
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

/** Tiny stylized palm tree for scenic island road tracks */
function MiniPalm({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} opacity="0.72">
      <path d="M0,12 Q-1.5,5 1,0" fill="none" stroke="#8C6239" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M1,0 Q-6,-2 -8,3" fill="none" stroke="#15803D" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M1,0 Q7,-3 9,2" fill="none" stroke="#16A34A" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M1,0 Q-3,-6 3,-7" fill="none" stroke="#22C55E" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
}

/** Scenic themed SVG background strip inside each transport race lane */
function ScenicLaneBackdrop({
  id,
  startX,
  endX,
  cy,
  laneH,
  available,
  isPlaying,
  uid,
}: {
  id: TransportOptionResult['id'];
  startX: number;
  endX: number;
  cy: number;
  laneH: number;
  available: boolean;
  isPlaying: boolean;
  uid: string;
}) {
  const topY = cy - laneH / 2 + 5;
  const h = laneH - 10;
  const w = endX - startX;
  const clipId = `clip_${uid}_${id}`;

  if (!available) {
    return (
      <rect
        x={startX - 8}
        y={topY}
        width={w + 16}
        height={h}
        rx="10"
        fill="#F1F5F9"
        stroke="#CBD5E1"
        strokeDasharray="5 5"
      />
    );
  }

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect x={startX - 10} y={topY} width={w + 20} height={h} rx="12" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {id === 'cano' && (
          <>
            <rect x={startX - 10} y={topY} width={w + 20} height={h} fill={`url(#sea-lane-${uid})`} />
            {/* Animated ocean ripples */}
            <g fill="none" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.6" strokeLinecap="round">
              <path
                d={`M ${startX - 20},${cy + 12} q 18,-5 36,0 t 36,0 t 36,0 t 36,0 t 36,0 t 36,0 t 36,0 t 36,0 t 36,0 t 36,0 t 36,0`}
              >
                {isPlaying && (
                  <animateTransform
                    attributeName="transform"
                    type="translate"
                    from="0 0"
                    to="-72 0"
                    dur="2.8s"
                    repeatCount="indefinite"
                  />
                )}
              </path>
              <path
                d={`M ${startX - 40},${cy - 8} q 22,-4 44,0 t 44,0 t 44,0 t 44,0 t 44,0 t 44,0 t 44,0 t 44,0 t 44,0`}
                strokeOpacity="0.28"
              >
                {isPlaying && (
                  <animateTransform
                    attributeName="transform"
                    type="translate"
                    from="0 0"
                    to="-88 0"
                    dur="4s"
                    repeatCount="indefinite"
                  />
                )}
              </path>
            </g>
            {/* Distant islet silhouettes */}
            <ellipse cx={startX + w * 0.25} cy={topY + 4} rx="24" ry="7" fill="#34D399" opacity="0.45" />
            <ellipse cx={startX + w * 0.72} cy={topY + 3} rx="32" ry="8" fill="#10B981" opacity="0.4" />
          </>
        )}

        {id === 'cable_car' && (
          <>
            <rect x={startX - 10} y={topY} width={w + 20} height={h} fill={`url(#sky-lane-${uid})`} />
            {/* Sea horizon band at bottom */}
            <rect x={startX - 10} y={cy + 14} width={w + 20} height={h / 2} fill="#38BDF8" fillOpacity="0.48" />
            <ellipse cx={startX + w * 0.16} cy={cy + 14} rx="28" ry="6" fill="#34D399" fillOpacity="0.65" />
            <ellipse cx={startX + w * 0.84} cy={cy + 14} rx="34" ry="8" fill="#10B981" fillOpacity="0.65" />
            {/* Stylized steel suspension pylons */}
            {[0.18, 0.5, 0.82].map((ratio) => {
              const px = startX + w * ratio;
              return (
                <g key={ratio} stroke="#475569" strokeWidth="1.5" opacity="0.6">
                  <line x1={px - 5} y1={cy + 16} x2={px} y2={cy - 14} />
                  <line x1={px + 5} y1={cy + 16} x2={px} y2={cy - 14} />
                  <line x1={px - 9} y1={cy - 13} x2={px + 9} y2={cy - 13} strokeWidth="2" />
                </g>
              );
            })}
            {/* Catenary overhead cable */}
            <path
              d={`M ${startX - 6},${cy - 13} Q ${startX + w * 0.5},${cy - 9} ${endX + 6},${cy - 13}`}
              fill="none"
              stroke="#334155"
              strokeWidth="1.4"
              strokeOpacity="0.65"
            />
          </>
        )}

        {id === 'walk' && (
          <>
            <rect x={startX - 10} y={topY} width={w + 20} height={h} fill="#FEF3C7" />
            {/* Wooden boardwalk center strip */}
            <rect x={startX - 10} y={cy - 11} width={w + 20} height="22" fill="#D9B382" fillOpacity="0.45" />
            {Array.from({ length: 24 }).map((_, i) => (
              <line
                key={i}
                x1={startX + i * (w / 23)}
                y1={cy - 11}
                x2={startX + i * (w / 23)}
                y2={cy + 11}
                stroke="#92400E"
                strokeOpacity="0.18"
                strokeWidth="1"
              />
            ))}
            <MiniPalm x={startX + w * 0.22} y={topY + 3} scale={0.75} />
            <MiniPalm x={startX + w * 0.65} y={topY + 3} scale={0.72} />
            <MiniPalm x={startX + w * 0.9} y={topY + 3} scale={0.7} />
          </>
        )}

        {(id === 'taxi' || id === 'motorbike' || id === 'bus') && (
          <>
            {/* Lush emerald roadside verge */}
            <rect
              x={startX - 10}
              y={topY}
              width={w + 20}
              height={h}
              fill={id === 'bus' ? '#DCFCE7' : id === 'motorbike' ? '#E0F2FE' : '#E7F3E6'}
            />
            {/* Asphalt roadbed */}
            <rect x={startX - 10} y={cy - 13} width={w + 20} height="26" fill={id === 'bus' ? '#1E3A3A' : '#334155'} />
            {/* White shoulder lines */}
            <line x1={startX - 10} y1={cy - 11} x2={endX + 10} y2={cy - 11} stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1" />
            <line x1={startX - 10} y1={cy + 11} x2={endX + 10} y2={cy + 11} stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1" />
            {/* Dashed center stripe */}
            <line
              x1={startX - 10}
              y1={cy}
              x2={endX + 10}
              y2={cy}
              stroke={id === 'bus' ? '#86EFAC' : '#FDE68A'}
              strokeWidth="1.6"
              strokeDasharray="10 10"
              strokeOpacity="0.72"
            />
            {/* Stylized coastal palms along the island verge */}
            {[0.14, 0.36, 0.6, 0.84].map((r, i) => (
              <MiniPalm key={r} x={startX + w * r} y={topY + (i % 2 === 0 ? 1 : 2)} scale={0.68} />
            ))}
          </>
        )}
      </g>
    </g>
  );
}

function LaneVehicleSvg({ id, color }: { id: TransportOptionResult['id']; color: string }) {
  if (id === 'bus') {
    return (
      <g transform="translate(-19,-11)">
        <rect x="0" y="2" width="36" height="17" rx="4" fill={color} stroke="#FFFFFF" strokeWidth="1.6" />
        <rect x="4" y="5.5" width="8" height="5.5" rx="1" fill="#E0F2FE" />
        <rect x="14" y="5.5" width="8" height="5.5" rx="1" fill="#E0F2FE" />
        <rect x="24" y="5.5" width="8" height="5.5" rx="1" fill="#E0F2FE" />
        <circle cx="9" cy="19.5" r="3" fill="#0F172A" stroke="#FFFFFF" strokeWidth="0.8" />
        <circle cx="27" cy="19.5" r="3" fill="#0F172A" stroke="#FFFFFF" strokeWidth="0.8" />
      </g>
    );
  }
  if (id === 'cable_car') {
    return (
      <g transform="translate(-12,-14)">
        <circle cx="12" cy="2" r="2.2" fill="#0F172A" />
        <line x1="12" y1="2" x2="12" y2="8" stroke="#334155" strokeWidth="2" />
        <rect x="3" y="8" width="18" height="13" rx="3.5" fill="#E1674C" stroke="#FFFFFF" strokeWidth="1.4" />
        <rect x="6.5" y="11" width="11" height="5.8" rx="1" fill="#FEF3C7" />
      </g>
    );
  }
  if (id === 'cano') {
    return (
      <g transform="translate(-18,-9)">
        {/* White foam wake */}
        <path d="M-12,13 Q-6,11 0,13 Q-7,16 -12,13 Z" fill="#FFFFFF" opacity="0.75" />
        <path d="M2,11 L28,11 L35,5 L30,16 L4,16 Z" fill="#FFFFFF" stroke={color} strokeWidth="1.6" />
        <polygon points="10,11 20,4.5 26,11" fill="#0EA5E9" />
      </g>
    );
  }
  if (id === 'motorbike') {
    return (
      <g transform="translate(-15,-12)">
        <circle cx="6" cy="16" r="3.4" fill="#0F172A" stroke="#FFFFFF" strokeWidth="0.8" />
        <circle cx="23" cy="16" r="3.4" fill="#0F172A" stroke="#FFFFFF" strokeWidth="0.8" />
        <path d="M7,15 L14,9 L22,15" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="15.5" cy="4.2" r="2.8" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" />
      </g>
    );
  }
  if (id === 'walk') {
    return (
      <g transform="translate(-8,-13)">
        <circle cx="8" cy="4" r="3" fill={color} stroke="#FFFFFF" strokeWidth="1" />
        <line x1="8" y1="7.5" x2="8" y2="15" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        <line x1="8" y1="15" x2="4" y2="21" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
        <line x1="8" y1="15" x2="12" y2="21" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
      </g>
    );
  }
  return (
    <g transform="translate(-18,-10)">
      <path d="M2,11 L7,4.5 L22,4.5 L28,11 L33,12.2 L33,17 L2,17 Z" fill={color} stroke="#FFFFFF" strokeWidth="1.5" />
      <path d="M9,6.2 L20.5,6.2 L24.5,10.5 L6.5,10.5 Z" fill="#E0F2FE" />
      <rect x="13" y="2.2" width="5.5" height="2.4" rx="0.8" fill="#FACC15" />
      <circle cx="9" cy="17.2" r="3" fill="#0F172A" stroke="#FFFFFF" strokeWidth="0.8" />
      <circle cx="25" cy="17.2" r="3" fill="#0F172A" stroke="#FFFFFF" strokeWidth="0.8" />
    </g>
  );
}

interface LegTransportComparatorProps {
  endpoints: EndpointItem[];
  initialFromId?: string;
  initialToId?: string;
  allowPickEndpoints?: boolean;
  onApplyMode?: (applyText: string, modeOption: TransportOptionResult) => void;
  title?: string;
}

export const LegTransportComparator: React.FC<LegTransportComparatorProps> = ({
  endpoints,
  initialFromId,
  initialToId,
  allowPickEndpoints = true,
  onApplyMode,
  title = 'So sánh phương tiện giữa 2 điểm bất kỳ',
}) => {
  const uid = useId().replace(/:/g, '');
  const [fromId, setFromId] = useState<string>(initialFromId || endpoints[0]?.id || '');
  const [toId, setToId] = useState<string>(
    initialToId || endpoints[Math.min(1, endpoints.length - 1)]?.id || ''
  );
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [raceKey, setRaceKey] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);

  useEffect(() => {
    if (initialFromId && endpoints.some((e) => e.id === initialFromId)) {
      setFromId((prev) => (prev === initialFromId ? prev : initialFromId));
    }
  }, [initialFromId, endpoints]);

  useEffect(() => {
    if (initialToId && endpoints.some((e) => e.id === initialToId)) {
      setToId((prev) => (prev === initialToId ? prev : initialToId));
    }
  }, [initialToId, endpoints]);

  const fromPoint = endpoints.find((e) => e.id === fromId) || endpoints[0];
  const toPoint =
    endpoints.find((e) => e.id === toId) ||
    endpoints.find((e) => e.id !== fromPoint?.id) ||
    endpoints[0];

  const { options, baseDistanceKm, isSeaCrossing } = useMemo(() => {
    if (!fromPoint || !toPoint) {
      return { options: [], baseDistanceKm: 0, isSeaCrossing: false };
    }
    return computeTransportOptions(fromPoint, toPoint);
  }, [fromPoint, toPoint]);

  const activeOptions = useMemo(() => options.filter((o) => o.available), [options]);
  const selectedOption =
    options.find((o) => o.id === selectedOptionId) ||
    options.find((o) => o.recommended) ||
    activeOptions[0] ||
    options[0];

  const fastestOption = useMemo(() => {
    if (activeOptions.length === 0) return null;
    return [...activeOptions].sort((a, b) => a.minutes - b.minutes)[0];
  }, [activeOptions]);

  const compareMapLines = useMemo<CompareRouteLine[]>(() => {
    return activeOptions.map((o) => ({
      id: o.id,
      label: o.shortLabel,
      color: o.color,
      speedRatio: o.speedRatio,
      available: o.available,
      kind: o.id,
    }));
  }, [activeOptions]);

  const mapFromPoint: RouteCanvasStop | undefined = fromPoint
    ? {
        id: fromPoint.id,
        label: fromPoint.name,
        shortLabel: fromPoint.shortName,
        latitude: fromPoint.latitude,
        longitude: fromPoint.longitude,
      }
    : undefined;

  const mapToPoint: RouteCanvasStop | undefined = toPoint
    ? {
        id: toPoint.id,
        label: toPoint.name,
        shortLabel: toPoint.shortName,
        latitude: toPoint.latitude,
        longitude: toPoint.longitude,
      }
    : undefined;

  const handleSwap = () => {
    if (!fromPoint || !toPoint) return;
    setFromId(toPoint.id);
    setToId(fromPoint.id);
    setRaceKey((k) => k + 1);
  };

  if (!fromPoint || !toPoint) return null;

  const samePoint = fromPoint.id === toPoint.id;
  const laneHeight = 72;
  const svgHeight = Math.max(150, options.length * laneHeight + 36);
  const startX = 148;
  const endX = 728;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
      {/* Header & Endpoint Selectors */}
      <div className="p-4 sm:p-5 bg-slate-50/90 border-b border-slate-200 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm sm:text-base font-semibold text-slate-900">{title}</h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Quan sát trực quan cung đường thực tế trên đảo Phú Quốc cùng mô hình chạy đua song song theo tốc độ.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Tạm dừng' : 'Chạy mô hình'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(true);
                setRaceKey((k) => k + 1);
              }}
              title="Chạy lại từ đầu"
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-mono-data font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {speed}x
            </button>
          </div>
        </div>

        {allowPickEndpoints && endpoints.length >= 2 && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <select
              value={fromPoint.id}
              onChange={(e) => {
                setFromId(e.target.value);
                setRaceKey((k) => k + 1);
              }}
              aria-label="Chọn điểm xuất phát"
              className="flex-1 min-w-0 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-900"
            >
              {endpoints.map((ep) => (
                <option key={ep.id} value={ep.id}>
                  A · Điểm đi: {ep.name}
                  {ep.region ? ` (${getRegionLabel(ep.region)})` : ''}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleSwap}
              aria-label="Đổi chiều 2 điểm"
              title="Đổi chiều"
              className="self-center w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:text-[#E1674C] hover:border-[#E1674C] shrink-0 cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>

            <select
              value={toPoint.id}
              onChange={(e) => {
                setToId(e.target.value);
                setRaceKey((k) => k + 1);
              }}
              aria-label="Chọn điểm đến"
              className="flex-1 min-w-0 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-900"
            >
              {endpoints.map((ep) => (
                <option key={ep.id} value={ep.id}>
                  B · Điểm đến: {ep.name}
                  {ep.region ? ` (${getRegionLabel(ep.region)})` : ''}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {samePoint ? (
        <div className="p-8 text-center text-xs text-slate-500">
          Vui lòng chọn 2 điểm đến khác nhau để chạy mô hình so sánh phương tiện di chuyển.
        </div>
      ) : (
        <>
          {/* SPLIT ILLUSTRATED ATLAS HERO: Real Phu Quoc island map + Route Snapshot */}
          <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-slate-200">
            <div className="lg:col-span-8 h-[280px] sm:h-[320px] relative border-b lg:border-b-0 lg:border-r border-slate-200">
              <IllustratedIslandRouteCanvas
                mode="compare"
                fromPoint={mapFromPoint}
                toPoint={mapToPoint}
                compareLines={compareMapLines}
                activeCompareLineId={selectedOption?.id ?? null}
                onSelectCompareLineId={(id) => setSelectedOptionId(id)}
                isPlaying={isPlaying}
                speed={speed}
                raceKey={raceKey}
                distanceBadge={`~${baseDistanceKm} km · ${fromPoint.shortName} → ${toPoint.shortName}`}
                className="w-full h-full"
              />
            </div>

            <div className="lg:col-span-4 p-4 sm:p-5 bg-gradient-to-b from-slate-50 to-white flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0E7490]">
                  {isSeaCrossing ? 'Hành lang vượt biển / cáp treo' : 'Hành lang đường bộ đảo Ngọc'}
                </div>

                <div className="space-y-2">
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      A
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {fromPoint.name}
                      </div>
                      {fromPoint.region && (
                        <div className="text-[11px] text-slate-500">
                          {getRegionLabel(fromPoint.region)}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="pl-2.5 flex items-center gap-2 text-[11px] font-mono-data text-slate-400">
                    <span className="w-px h-4 bg-slate-300" />
                    <span>~{baseDistanceKm} km</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#E1674C] text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      B
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {toPoint.name}
                      </div>
                      {toPoint.region && (
                        <div className="text-[11px] text-slate-500">
                          {getRegionLabel(toPoint.region)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {fastestOption && (
                <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-3.5 space-y-1">
                  <div className="text-[10.5px] font-semibold text-[#047857] inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    <span>Nhanh nhất chặng này</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900">
                    {fastestOption.label}
                  </div>
                  <div className="text-[11.5px] font-mono-data text-[#065F46]">
                    {fastestOption.timeLabel} · {fastestOption.costLabel}
                  </div>
                </div>
              )}

              {/* Quick legend dots synced to curved map arcs */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-600">
                {activeOptions.map((o) => {
                  const isSel = selectedOption?.id === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setSelectedOptionId(o.id)}
                      className={`inline-flex items-center gap-1.5 cursor-pointer transition-opacity ${
                        isSel ? 'font-semibold text-slate-900 opacity-100' : 'opacity-75 hover:opacity-100'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: o.color }}
                      />
                      <span>{o.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* SCENIC THEMED ILLUSTRATED RACE TRACKS */}
          <div className="w-full overflow-x-auto bg-white border-b border-slate-100 px-2 py-2 sm:px-3 sm:py-3">
            <svg
              key={`track_${uid}_${raceKey}_${isPlaying ? 'play' : 'pause'}_${speed}_${fromPoint.id}_${toPoint.id}`}
              viewBox={`0 0 880 ${svgHeight}`}
              className="w-full min-w-[700px] h-auto block"
              role="img"
              aria-label={`Mô hình chuyển động các phương tiện từ ${fromPoint.shortName} đến ${toPoint.shortName}`}
            >
              <defs>
                <linearGradient id={`sea-lane-${uid}`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#0284C7" />
                  <stop offset="50%" stopColor="#0EA5E9" />
                  <stop offset="100%" stopColor="#0369A1" />
                </linearGradient>
                <linearGradient id={`sky-lane-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#BAE6FD" />
                  <stop offset="65%" stopColor="#E0F2FE" />
                  <stop offset="100%" stopColor="#FEF3C7" />
                </linearGradient>
              </defs>

              {/* Top distance markers with A/B badges */}
              <g>
                <line
                  x1={startX}
                  y1="20"
                  x2={endX}
                  y2="20"
                  stroke="#CBD5E1"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                <circle cx={startX} cy="20" r="8" fill="#0F172A" />
                <text
                  x={startX}
                  y="23.5"
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="800"
                  fill="#FFFFFF"
                >
                  A
                </text>
                <text
                  x={startX + 14}
                  y="14"
                  textAnchor="start"
                  fontSize="10"
                  fontWeight="700"
                  fill="#0F172A"
                >
                  0 km · {fromPoint.shortName}
                </text>

                <text
                  x={(startX + endX) / 2}
                  y="14"
                  textAnchor="middle"
                  fontSize="9.5"
                  fill="#64748B"
                  className="font-mono-data"
                >
                  {(baseDistanceKm / 2).toFixed(1)} km{' '}
                  {isSeaCrossing ? '(đường biển / cáp)' : '(giữa chặng)'}
                </text>

                <circle cx={endX} cy="20" r="8" fill="#E1674C" />
                <text
                  x={endX}
                  y="23.5"
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="800"
                  fill="#FFFFFF"
                >
                  B
                </text>
                <text
                  x={endX - 14}
                  y="14"
                  textAnchor="end"
                  fontSize="10"
                  fontWeight="700"
                  fill="#E1674C"
                >
                  ~{baseDistanceKm} km · {toPoint.shortName}
                </text>
              </g>

              {/* Vertical Start & Finish Pins */}
              <line
                x1={startX}
                y1="28"
                x2={startX}
                y2={svgHeight - 8}
                stroke="#0F172A"
                strokeOpacity="0.14"
                strokeWidth="1.5"
              />
              <line
                x1={endX}
                y1="28"
                x2={endX}
                y2={svgHeight - 8}
                stroke="#E1674C"
                strokeOpacity="0.32"
                strokeWidth="1.8"
                strokeDasharray="4 3"
              />

              {/* Scenic Lanes */}
              {options.map((opt, idx) => {
                const cy = 68 + idx * laneHeight;
                const isSelected = selectedOption?.id === opt.id;
                const lanePathId = `lane_${uid}_${opt.id}_${raceKey}`;
                const durSec = Number(((3.4 * (opt.speedRatio || 1)) / speed).toFixed(2));
                const motionY = opt.id === 'cable_car' ? cy - 11 : cy;

                return (
                  <g
                    key={opt.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedOptionId(opt.id)}
                  >
                    {/* Outer selection halo */}
                    <rect
                      x="6"
                      y={cy - laneHeight / 2 + 2}
                      width="868"
                      height={laneHeight - 4}
                      rx="14"
                      fill={isSelected ? '#F8FAFC' : 'transparent'}
                      stroke={isSelected ? opt.color : 'transparent'}
                      strokeWidth={isSelected ? 1.8 : 0}
                    />

                    {/* Left mode title + ETA */}
                    <text
                      x="22"
                      y={cy - 4}
                      fontSize="12"
                      fontWeight="700"
                      fill={opt.available ? '#0F172A' : '#94A3B8'}
                    >
                      {opt.shortLabel}
                    </text>
                    <text
                      x="22"
                      y={cy + 13}
                      fontSize="10"
                      fill={opt.available ? opt.color : '#94A3B8'}
                      fontWeight="600"
                    >
                      {opt.available ? opt.timeLabel : 'Chưa hỗ trợ'}
                    </text>

                    {/* Handcrafted scenic themed backdrop */}
                    <ScenicLaneBackdrop
                      id={opt.id}
                      startX={startX}
                      endX={endX}
                      cy={cy}
                      laneH={laneHeight}
                      available={opt.available}
                      isPlaying={isPlaying}
                      uid={uid}
                    />

                    {/* Hidden linear motion path */}
                    <path
                      id={lanePathId}
                      d={`M ${startX},${motionY} L ${endX},${motionY}`}
                      fill="none"
                      stroke="none"
                    />

                    {/* Subtle progress glow bar */}
                    {opt.available && isPlaying && (
                      <line
                        x1={startX}
                        y1={cy + (opt.id === 'cable_car' ? -13 : 0)}
                        x2={startX}
                        y2={cy + (opt.id === 'cable_car' ? -13 : 0)}
                        stroke={opt.id === 'cano' ? '#FFFFFF' : opt.color}
                        strokeWidth={opt.id === 'cano' ? 3 : 3.5}
                        strokeLinecap="round"
                        opacity={opt.id === 'cano' ? 0.55 : 0.72}
                      >
                        <animate
                          attributeName="x2"
                          values={`${startX};${endX}`}
                          dur={`${durSec}s`}
                          repeatCount="indefinite"
                        />
                      </line>
                    )}

                    {/* Animated Vehicle Sprite */}
                    {opt.available ? (
                      isPlaying ? (
                        <g>
                          <LaneVehicleSvg id={opt.id} color={opt.color} />
                          <animateMotion
                            dur={`${durSec}s`}
                            repeatCount="indefinite"
                            calcMode="linear"
                          >
                            <mpath href={`#${lanePathId}`} />
                          </animateMotion>
                        </g>
                      ) : (
                        <g
                          transform={`translate(${
                            startX + (endX - startX) * (1 / Math.max(1, opt.speedRatio))
                          },${motionY})`}
                        >
                          <LaneVehicleSvg id={opt.id} color={opt.color} />
                        </g>
                      )
                    ) : (
                      <text
                        x={(startX + endX) / 2}
                        y={cy + 4}
                        textAnchor="middle"
                        fontSize="10.5"
                        fill="#64748B"
                      >
                        {opt.unavailableReason}
                      </text>
                    )}

                    {/* Right KPI column */}
                    <text
                      x="858"
                      y={cy - 4}
                      textAnchor="end"
                      fontSize="11.5"
                      fontWeight="700"
                      fill={opt.available ? '#0F172A' : '#94A3B8'}
                      className="font-mono-data"
                    >
                      {opt.available ? `${opt.distanceKm} km` : '—'}
                    </text>
                    <text
                      x="858"
                      y={cy + 13}
                      textAnchor="end"
                      fontSize="9.8"
                      fill={opt.available ? '#475569' : '#94A3B8'}
                    >
                      {opt.available ? opt.costLabel : '—'}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Interactive Detail Cards */}
          <div className="p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {options.map((opt) => {
                const isSelected = selectedOption?.id === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedOptionId(opt.id)}
                    className={`text-left rounded-xl border p-3.5 transition-colors cursor-pointer space-y-2 ${
                      !opt.available
                        ? 'border-slate-200 bg-slate-50/60 opacity-65'
                        : isSelected
                        ? 'border-slate-900 bg-slate-50/90'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: opt.available ? opt.color : '#94A3B8' }}
                      >
                        <ModeGlyph id={opt.id} className="w-4 h-4" />
                      </span>
                      {opt.recommended && opt.available && (
                        <span className="text-[10.5px] font-semibold text-[#0F766E]">
                          Khuyên dùng
                        </span>
                      )}
                    </div>

                    <div className="text-xs font-semibold text-slate-900 leading-snug">
                      {opt.label}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono-data text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {opt.timeLabel}
                      </span>
                      {opt.available && <span>{opt.distanceKm} km</span>}
                    </div>

                    <div className="text-[11px] text-slate-600 inline-flex items-center gap-1">
                      <Wallet className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">{opt.costLabel}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedOption && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong className="text-slate-900">{selectedOption.label}:</strong>{' '}
                  {selectedOption.note}
                </p>

                {onApplyMode && selectedOption.available && (
                  <button
                    type="button"
                    onClick={() => onApplyMode(selectedOption.applyText, selectedOption)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#E1674C] text-white hover:bg-[#c9543a] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Chọn phương tiện này</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

interface LegTransportCompareModalProps {
  open: boolean;
  onClose: () => void;
  endpoints: EndpointItem[];
  initialFromId?: string;
  initialToId?: string;
  title?: string;
  onApplyMode?: (applyText: string, modeOption: TransportOptionResult) => void;
}

export const LegTransportCompareModal: React.FC<LegTransportCompareModalProps> = ({
  open,
  onClose,
  endpoints,
  initialFromId,
  initialToId,
  title,
  onApplyMode,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[1050] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-white rounded-2xl shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 py-3.5 bg-white border-b border-slate-200">
          <div className="text-sm font-semibold text-slate-900">
            Mô hình so sánh phương tiện di chuyển
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 sm:p-5">
          <LegTransportComparator
            endpoints={endpoints}
            initialFromId={initialFromId}
            initialToId={initialToId}
            title={title}
            onApplyMode={
              onApplyMode
                ? (txt, opt) => {
                    onApplyMode(txt, opt);
                    onClose();
                  }
                : undefined
            }
          />
        </div>
      </div>
    </div>
  );
};
