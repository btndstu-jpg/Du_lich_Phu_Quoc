import React, { useId, useMemo } from 'react';
import {
  geoCoordsToPath,
  PHU_QUOC_MAINLAND_GEO,
  PQ_MOUNTAIN_RIDGES,
  PQ_ROAD_CORRIDORS,
  PQ_SECONDARY_ISLANDS,
  PQ_SVG_H,
  PQ_SVG_W,
  PQ_ZONE_LABELS,
  projectPqGeo,
} from '@/src/utils/phuQuocGeoShapes';
import { useI18n } from '@/src/i18n/context';
import { stripVietnameseDiacritics } from '@/src/i18n/format';

export interface RouteCanvasStop {
  id: string;
  label: string;
  shortLabel: string;
  latitude: number | null;
  longitude: number | null;
  day?: number;
  color?: string;
  isSea?: boolean;
  isCable?: boolean;
  image?: string;
}

export interface CompareRouteLine {
  id: string;
  label: string;
  color: string;
  speedRatio: number; // 1 = fastest, >1 = slower
  available: boolean;
  kind: 'taxi' | 'motorbike' | 'bus' | 'walk' | 'cano' | 'cable_car';
}

interface IllustratedIslandRouteCanvasProps {
  mode: 'tour' | 'compare';
  /** Ordered stops for mode="tour" */
  stops?: RouteCanvasStop[];
  /** Active day filter for mode="tour" (null/undefined = show all days) */
  activeDay?: number | null;
  /** Currently highlighted/hovered stop id */
  activeStopId?: string | null;
  onSelectStopId?: (id: string) => void;
  /** Endpoints and racing lanes for mode="compare" */
  fromPoint?: RouteCanvasStop;
  toPoint?: RouteCanvasStop;
  compareLines?: CompareRouteLine[];
  activeCompareLineId?: string | null;
  onSelectCompareLineId?: (id: string) => void;
  /** Animation playback */
  isPlaying?: boolean;
  speed?: number;
  raceKey?: number;
  /** Display density */
  compact?: boolean;
  showLabels?: boolean;
  distanceBadge?: string;
  className?: string;
}

const DAY_PALETTE = ['#E1674C', '#0284C7', '#059669', '#D97706', '#7C3AED'];

export function getTourDayColor(day?: number): string {
  if (!day || day < 1) return DAY_PALETTE[0];
  return DAY_PALETTE[(day - 1) % DAY_PALETTE.length];
}

function makeCurvedArc(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  bendOffset = 0
): { d: string; midX: number; midY: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = -dy / dist;
  const ny = dx / dist;
  const cx = (x1 + x2) / 2 + nx * bendOffset;
  const cy = (y1 + y2) / 2 + ny * bendOffset;
  return {
    d: `M ${x1.toFixed(1)},${y1.toFixed(1)} Q ${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`,
    midX: (x1 + 2 * cx + x2) / 4,
    midY: (y1 + 2 * cy + y2) / 4,
  };
}

function MiniMapVehicle({ kind, color }: { kind: string; color: string }) {
  if (kind === 'cano') {
    return (
      <g transform="translate(-8,-5)">
        <path d="M0,7 L13,7 L17,3 L14,9 L2,9 Z" fill="#FFFFFF" stroke={color} strokeWidth="1.5" />
        <polygon points="5,7 10,3 13,7" fill={color} />
      </g>
    );
  }
  if (kind === 'cable_car') {
    return (
      <g transform="translate(-6,-7)">
        <line x1="6" y1="0" x2="6" y2="5" stroke="#0F172A" strokeWidth="1.4" />
        <rect x="1" y="5" width="10" height="8" rx="2" fill="#D97706" stroke="#FFFFFF" strokeWidth="1.2" />
      </g>
    );
  }
  return (
    <g>
      <circle r="7.5" fill={color} stroke="#FFFFFF" strokeWidth="2.2" />
      <circle r="2.6" fill="#FFFFFF" />
    </g>
  );
}

/**
 * Illustrated Phu Quoc Atlas Canvas:
 * Renders the authentic emerald island silhouette surrounded by layered turquoise ocean rings,
 * mountain ridges, satellite islands, animated route arcs, and moving vehicles.
 */
export const IllustratedIslandRouteCanvas: React.FC<IllustratedIslandRouteCanvasProps> = ({
  mode,
  stops = [],
  activeDay = null,
  activeStopId = null,
  onSelectStopId,
  fromPoint,
  toPoint,
  compareLines = [],
  activeCompareLineId = null,
  onSelectCompareLineId,
  isPlaying = true,
  speed = 1,
  raceKey = 0,
  compact = false,
  showLabels = true,
  distanceBadge,
  className = '',
}) => {
  const { lang, t } = useI18n();
  const uid = useId().replace(/:/g, '');

  const mainlandPath = useMemo(() => geoCoordsToPath(PHU_QUOC_MAINLAND_GEO, true), []);
  const islandPaths = useMemo(
    () => PQ_SECONDARY_ISLANDS.map((isl) => ({ name: isl.name, d: geoCoordsToPath(isl.coords, true) })),
    []
  );
  const ridgePaths = useMemo(
    () => PQ_MOUNTAIN_RIDGES.map((r) => geoCoordsToPath(r, true)),
    []
  );
  const roadPaths = useMemo(
    () => PQ_ROAD_CORRIDORS.map((r) => ({ name: r.name, d: geoCoordsToPath(r.coords, false) })),
    []
  );

  // Projected tour stops & smart framing viewBox
  const tourGeometry = useMemo(() => {
    const valid = stops
      .filter((s) => s.latitude != null && s.longitude != null)
      .map((s, idx) => {
        const [x, y] = projectPqGeo(s.latitude!, s.longitude!);
        return {
          ...s,
          orderIndex: idx,
          x,
          y,
          pinColor: s.color || getTourDayColor(s.day),
        };
      });

    const visibleForBounds =
      activeDay != null ? valid.filter((s) => s.day === activeDay) : valid;
    const pts = visibleForBounds.length > 0 ? visibleForBounds : valid;

    let vbX = 0;
    let vbY = 0;
    let vbW = PQ_SVG_W;
    let vbH = PQ_SVG_H;

    if (pts.length > 0) {
      const xs = pts.map((p) => p.x);
      const ys = pts.map((p) => p.y);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      const spanX = maxX - minX;
      const spanY = maxY - minY;

      // Only zoom in gently when the tour stays inside a tight sub-region (so island silhouette remains recognizable!)
      const isFocusedArea = spanY < 420 && spanX < 280;
      if (isFocusedArea && !compact) {
        const padX = Math.max(150, spanX * 0.85);
        const padY = Math.max(150, spanY * 0.85);
        vbW = Math.min(PQ_SVG_W, Math.max(460, spanX + padX * 2));
        vbH = Math.min(PQ_SVG_H, Math.max(440, spanY + padY * 2));
        vbX = Math.max(0, Math.min(PQ_SVG_W - vbW, (minX + maxX) / 2 - vbW / 2));
        vbY = Math.max(0, Math.min(PQ_SVG_H - vbH, (minY + maxY) / 2 - vbH / 2));
      }
    }

    // Build curved legs between consecutive stops
    const legs: {
      id: string;
      d: string;
      midX: number;
      midY: number;
      color: string;
      day?: number;
      isSea: boolean;
      isCable: boolean;
      fromId: string;
      toId: string;
    }[] = [];

    for (let i = 1; i < valid.length; i++) {
      const a = valid[i - 1];
      const b = valid[i];
      const isSea = Boolean(a.isSea || b.isSea);
      const isCable = Boolean(b.isCable || a.isCable);
      const bend = isCable ? -30 : isSea ? 32 : i % 2 === 0 ? -24 : 24;
      const arc = makeCurvedArc(a.x, a.y, b.x, b.y, bend);
      legs.push({
        id: `seg_${a.id}_${b.id}_${i}`,
        d: arc.d,
        midX: arc.midX,
        midY: arc.midY,
        color: getTourDayColor(b.day ?? a.day),
        day: b.day ?? a.day,
        isSea,
        isCable,
        fromId: a.id,
        toId: b.id,
      });
    }

    // Continuous combined path for moving sprite preview
    const activeDayLegs = activeDay != null ? legs.filter((l) => l.day === activeDay) : legs;
    const combinedLoopPath =
      activeDayLegs.length > 0
        ? activeDayLegs
            .map((l, idx) => (idx === 0 ? l.d : l.d.replace(/^M\s*[\d.-]+,[\d.-]+/, '')))
            .join(' ')
        : '';

    return {
      nodes: valid,
      legs,
      activeDayLegs,
      combinedLoopPath,
      viewBox: `${vbX.toFixed(0)} ${vbY.toFixed(0)} ${vbW.toFixed(0)} ${vbH.toFixed(0)}`,
    };
  }, [stops, activeDay, compact]);

  // Projected compare endpoints & parallel racing arcs
  const compareGeometry = useMemo(() => {
    if (
      mode !== 'compare' ||
      !fromPoint ||
      !toPoint ||
      fromPoint.latitude == null ||
      fromPoint.longitude == null ||
      toPoint.latitude == null ||
      toPoint.longitude == null
    ) {
      return null;
    }
    const [x1, y1] = projectPqGeo(fromPoint.latitude, fromPoint.longitude);
    const [x2, y2] = projectPqGeo(toPoint.latitude, toPoint.longitude);

    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);
    const spanX = maxX - minX;
    const spanY = maxY - minY;

    // Frame generously so user still sees the surrounding Phu Quoc island coastline & sea!
    const padX = Math.max(170, spanX * 0.65);
    const padY = Math.max(130, spanY * 0.45);
    const vbW = Math.min(PQ_SVG_W, Math.max(520, spanX + padX * 2));
    const vbH = Math.min(PQ_SVG_H, Math.max(400, spanY + padY * 2));
    const vbX = Math.max(0, Math.min(PQ_SVG_W - vbW, (minX + maxX) / 2 - vbW / 2));
    const vbY = Math.max(0, Math.min(PQ_SVG_H - vbH, (minY + maxY) / 2 - vbH / 2));

    const availCount = compareLines.length;
    const lines = compareLines.map((line, idx) => {
      const centeredIdx = idx - (availCount - 1) / 2;
      const arc = makeCurvedArc(x1, y1, x2, y2, centeredIdx * 42);
      return { ...line, ...arc };
    });

    return {
      x1,
      y1,
      x2,
      y2,
      lines,
      viewBox: `${vbX.toFixed(0)} ${vbY.toFixed(0)} ${vbW.toFixed(0)} ${vbH.toFixed(0)}`,
    };
  }, [mode, fromPoint, toPoint, compareLines]);

  const activeViewBox =
    mode === 'compare' && compareGeometry ? compareGeometry.viewBox : tourGeometry.viewBox;

  // Smart label placement to avoid overlap with adjacent pins
  const computeLabelPlacement = (x: number, y: number, idx: number, all: { x: number; y: number }[]) => {
    const isEast = x > 445;
    const nearLeft = all.some((o, j) => j !== idx && Math.hypot(o.x - x, o.y - y) < 75 && o.x < x);
    const nearRight = all.some((o, j) => j !== idx && Math.hypot(o.x - x, o.y - y) < 75 && o.x > x);
    let anchor: 'start' | 'end' = isEast ? 'start' : 'end';
    if (nearLeft && !nearRight) anchor = 'start';
    if (nearRight && !nearLeft) anchor = 'end';
    const dx = anchor === 'start' ? 16 : -16;
    const nearSameY = all.filter((o, j) => j < idx && Math.abs(o.y - y) < 28 && Math.abs(o.x - x) < 160).length;
    const dy = (nearSameY % 2 === 1 ? -14 : 4) + (idx % 3 === 1 && nearSameY === 0 ? -4 : 0);
    return { anchor, lx: x + dx, ly: y + dy };
  };

  return (
    <div
      className={`relative overflow-hidden bg-[#D9EFF7] select-none ${className}`}
      style={{
        backgroundImage:
          'radial-gradient(circle at 22% 18%, rgba(255,255,255,0.55), transparent 55%), linear-gradient(180deg, #CFEBF7 0%, #B7E2F2 55%, #A6D9ED 100%)',
      }}
    >
      <svg
        key={
          mode === 'compare'
            ? `cmp_${uid}_${raceKey}_${isPlaying ? 1 : 0}_${speed}_${fromPoint?.id}_${toPoint?.id}`
            : `tour_${uid}_${isPlaying ? 1 : 0}_${speed}_${activeDay ?? 'all'}`
        }
        viewBox={activeViewBox}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full block"
        role="img"
        aria-label={
          mode === 'compare' && fromPoint && toPoint
            ? `${t.map.simulateRoute(2)}: ${fromPoint.shortLabel} → ${toPoint.shortLabel}`
            : t.infographic.fullRoute
        }
      >
        <defs>
          <linearGradient id={`land-grad-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EFF8EC" />
            <stop offset="52%" stopColor="#DCEFD8" />
            <stop offset="100%" stopColor="#CFE6CE" />
          </linearGradient>
          <linearGradient id={`ridge-grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#93C99C" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#B8DCB6" stopOpacity="0.22" />
          </linearGradient>
          <filter id={`island-shadow-${uid}`} x="-12%" y="-8%" width="124%" height="120%">
            <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#0E4A66" floodOpacity="0.18" />
          </filter>
          <filter id={`pin-shadow-${uid}`} x="-35%" y="-35%" width="170%" height="170%">
            <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#0F172A" floodOpacity="0.28" />
          </filter>
        </defs>

        {/* Subtle nautical latitude/longitude lines */}
        <g stroke="#0E7490" strokeOpacity="0.08" strokeWidth="1" strokeDasharray="4 6">
          {[180, 360, 540, 720].map((ly) => (
            <line key={`lat_${ly}`} x1="-40" y1={ly} x2="800" y2={ly} />
          ))}
          {[180, 380, 580].map((lx) => (
            <line key={`lon_${lx}`} x1={lx} y1="-40" x2={lx} y2="980" />
          ))}
        </g>

        {/* Concentric Turquoise Coastal Bathymetry Rings */}
        <path
          d={mainlandPath}
          fill="none"
          stroke="#72C4DC"
          strokeWidth="62"
          strokeLinejoin="round"
          strokeOpacity="0.28"
        />
        <path
          d={mainlandPath}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="26"
          strokeLinejoin="round"
          strokeOpacity="0.34"
        />

        {/* Golden sand shoreline rim + lush emerald island body */}
        <g filter={`url(#island-shadow-${uid})`}>
          <path
            d={mainlandPath}
            fill={`url(#land-grad-${uid})`}
            stroke="#F5DEB3"
            strokeWidth="8"
            strokeLinejoin="round"
          />
          <path
            d={mainlandPath}
            fill="none"
            stroke="#78B287"
            strokeWidth="1.5"
            strokeLinejoin="round"
            strokeOpacity="0.65"
          />
        </g>

        {/* Illustrated Mountain Ridges (Núi Chúa & Hàm Ninh) */}
        {ridgePaths.map((rd, idx) => (
          <path
            key={`ridge_${idx}`}
            d={rd}
            fill={`url(#ridge-grad-${uid})`}
            stroke="#5C9E71"
            strokeWidth="0.9"
            strokeOpacity="0.28"
          />
        ))}

        {/* Major Real Road Corridors (subtle atlas hairlines) */}
        <g fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeOpacity="0.7">
          {roadPaths.map((r) => (
            <path key={`rd_bg_${r.name}`} d={r.d} />
          ))}
        </g>
        <g
          fill="none"
          stroke="#64748B"
          strokeWidth="1.2"
          strokeDasharray="4 4"
          strokeLinecap="round"
          strokeOpacity="0.38"
        >
          {roadPaths.map((r) => (
            <path key={`rd_${r.name}`} d={r.d} />
          ))}
        </g>

        {/* Satellite Islands (Hòn Thơm & An Thới Archipelago) */}
        {islandPaths.map((isl) => (
          <g key={isl.name}>
            <path
              d={isl.d}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="12"
              strokeLinejoin="round"
              strokeOpacity="0.35"
            />
            <path
              d={isl.d}
              fill={`url(#land-grad-${uid})`}
              stroke="#F5DEB3"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            {!compact && isl.name === 'Hòn Thơm' && (
              <text
                x={projectPqGeo(9.955, 104.022)[0] + 18}
                y={projectPqGeo(9.955, 104.022)[1] + 4}
                fontSize="12"
                fontWeight="600"
                fill="#0E4A66"
                fillOpacity="0.72"
                style={{ paintOrder: 'stroke', stroke: '#D9EFF7', strokeWidth: 4 }}
              >
                {t.map.islandNames['Hòn Thơm'] || 'Hon Thom'}
              </text>
            )}
          </g>
        ))}

        {/* Subtle Zone Water Labels (only when not tightly zoomed) */}
        {!compact && mode === 'tour' && (
          <g fontSize="13" fontWeight="600" fill="#0C4A6E" fillOpacity="0.38" letterSpacing="1.5">
            {PQ_ZONE_LABELS.map((zl) => {
              const [zx, zy] = projectPqGeo(zl.lat, zl.lon);
              const labelText = lang === 'vi' ? zl.label : stripVietnameseDiacritics(zl.label);
              return (
                <text key={zl.label} x={zx} y={zy} textAnchor={zl.align || 'middle'}>
                  {labelText.toUpperCase()}
                </text>
              );
            })}
          </g>
        )}

        {/* Compass Rose in Top-Right corner */}
        {!compact && (
          <g transform="translate(682, 82)" opacity="0.62">
            <circle r="24" fill="#FFFFFF" fillOpacity="0.55" stroke="#0E7490" strokeWidth="1" strokeOpacity="0.35" />
            <polygon points="0,-19 4,0 0,-3 -4,0" fill="#E1674C" />
            <polygon points="0,19 4,0 0,3 -4,0" fill="#0C4A6E" fillOpacity="0.55" />
            <text y="-28" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0C4A6E">
              B
            </text>
          </g>
        )}

        {/* === TOUR FULL-ROUTE VISUALIZATION === */}
        {mode === 'tour' && (
          <>
            {/* Route legs */}
            {tourGeometry.legs.map((leg) => {
              const dimmed = activeDay != null && leg.day !== activeDay;
              const isHighlighted =
                !dimmed &&
                (activeStopId === leg.fromId || activeStopId === leg.toId);
              return (
                <g key={leg.id} opacity={dimmed ? 0.16 : 1}>
                  {/* Outer white casing halo */}
                  <path
                    d={leg.d}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth={compact ? 8 : isHighlighted ? 11 : 9}
                    strokeLinecap="round"
                    strokeOpacity={0.92}
                  />
                  {/* Main day-colored arc */}
                  <path
                    d={leg.d}
                    fill="none"
                    stroke={leg.color}
                    strokeWidth={compact ? 4.5 : isHighlighted ? 6 : 4.8}
                    strokeDasharray={leg.isSea ? '10 7' : leg.isCable ? '4 5' : undefined}
                    strokeLinecap="round"
                  />
                  {/* Animated directional flow dash */}
                  {isPlaying && !dimmed && !leg.isSea && (
                    <path
                      d={leg.d}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth={compact ? 1.8 : 2.1}
                      strokeDasharray="6 14"
                      strokeLinecap="round"
                      strokeOpacity="0.88"
                    >
                      <animate
                        attributeName="stroke-dashoffset"
                        values="40;0"
                        dur="1.8s"
                        repeatCount="indefinite"
                      />
                    </path>
                  )}
                </g>
              );
            })}

            {/* Moving Vehicle traveling along the entire tour route! */}
            {isPlaying && tourGeometry.combinedLoopPath && (
              <g pointerEvents="none">
                <MiniMapVehicle
                  kind={
                    tourGeometry.activeDayLegs.some((l) => l.isCable)
                      ? 'cable_car'
                      : tourGeometry.activeDayLegs.some((l) => l.isSea)
                      ? 'cano'
                      : 'car'
                  }
                  color={
                    activeDay != null
                      ? getTourDayColor(activeDay)
                      : '#0F172A'
                  }
                />
                <animateMotion
                  dur={`${Math.max(4.5, tourGeometry.activeDayLegs.length * 2.4) / speed}s`}
                  repeatCount="indefinite"
                  rotate="0"
                >
                  <mpath href={`#loop_${uid}`} />
                </animateMotion>
                <path id={`loop_${uid}`} d={tourGeometry.combinedLoopPath} fill="none" stroke="none" />
              </g>
            )}

            {/* Numbered Interactive Stop Pins */}
            {tourGeometry.nodes.map((node, idx) => {
              const dimmed = activeDay != null && node.day !== activeDay;
              const isSelected = activeStopId === node.id;
              const { anchor, lx, ly } = computeLabelPlacement(
                node.x,
                node.y,
                idx,
                tourGeometry.nodes
              );

              return (
                <g
                  key={`${node.id}_${idx}`}
                  opacity={dimmed ? 0.25 : 1}
                  className={onSelectStopId ? 'cursor-pointer' : ''}
                  onClick={() => onSelectStopId?.(node.id)}
                  onMouseEnter={() => onSelectStopId?.(node.id)}
                >
                  {isSelected && (
                    <circle cx={node.x} cy={node.y} r="22" fill={node.pinColor} fillOpacity="0.22">
                      {isPlaying && (
                        <animate attributeName="r" values="17;26;17" dur="1.8s" repeatCount="indefinite" />
                      )}
                    </circle>
                  )}
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={compact ? 11 : isSelected ? 15 : 12.5}
                    fill={node.pinColor}
                    stroke="#FFFFFF"
                    strokeWidth="2.8"
                    filter={`url(#pin-shadow-${uid})`}
                  />
                  <text
                    x={node.x}
                    y={node.y + (compact ? 4 : 4.2)}
                    textAnchor="middle"
                    fontSize={compact ? 9.5 : 11}
                    fontWeight="700"
                    fill="#FFFFFF"
                  >
                    {idx + 1}
                  </text>

                  {showLabels && !dimmed && (
                    <text
                      x={lx}
                      y={ly}
                      textAnchor={anchor}
                      fontSize={compact ? 14 : isSelected ? 16 : 13.5}
                      fontWeight={isSelected ? '800' : '700'}
                      fill="#0F172A"
                      style={{
                        paintOrder: 'stroke',
                        stroke: '#FFFFFF',
                        strokeWidth: compact ? 5 : 5.5,
                        strokeLinejoin: 'round',
                      }}
                    >
                      {node.shortLabel}
                    </text>
                  )}
                </g>
              );
            })}
          </>
        )}

        {/* === POINT A → POINT B MULTI-MODE RACE VISUALIZATION === */}
        {mode === 'compare' && compareGeometry && fromPoint && toPoint && (
          <>
            {compareGeometry.lines.map((line) => {
              const isSelected = activeCompareLineId === line.id;
              const pId = `cmp_${uid}_${line.id}_${raceKey}`;
              const durSec = Number(((3.2 * (line.speedRatio || 1)) / speed).toFixed(2));
              return (
                <g
                  key={pId}
                  className={onSelectCompareLineId ? 'cursor-pointer' : ''}
                  onClick={() => onSelectCompareLineId?.(line.id)}
                >
                  <path
                    d={line.d}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth={isSelected ? 10 : 6.5}
                    strokeLinecap="round"
                    strokeOpacity={0.85}
                  />
                  <path
                    id={pId}
                    d={line.d}
                    fill="none"
                    stroke={line.color}
                    strokeWidth={isSelected ? 5.5 : 3.5}
                    strokeDasharray={line.kind === 'cano' ? '9 6' : line.kind === 'walk' ? '3 5' : undefined}
                    strokeLinecap="round"
                    strokeOpacity={isSelected ? 1 : 0.72}
                  />
                  {isPlaying && line.available && (
                    <g>
                      <MiniMapVehicle kind={line.kind} color={line.color} />
                      <animateMotion
                        dur={`${durSec}s`}
                        repeatCount="indefinite"
                        rotate="0"
                      >
                        <mpath href={`#${pId}`} />
                      </animateMotion>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Endpoint A Pin */}
            <g>
              <circle
                cx={compareGeometry.x1}
                cy={compareGeometry.y1}
                r="14"
                fill="#0F172A"
                stroke="#FFFFFF"
                strokeWidth="3"
                filter={`url(#pin-shadow-${uid})`}
              />
              <text
                x={compareGeometry.x1}
                y={compareGeometry.y1 + 4.5}
                textAnchor="middle"
                fontSize="11.5"
                fontWeight="800"
                fill="#FFFFFF"
              >
                A
              </text>
              <text
                x={compareGeometry.x1}
                y={compareGeometry.y1 - 21}
                textAnchor="middle"
                fontSize="14.5"
                fontWeight="800"
                fill="#0F172A"
                style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 5.5, strokeLinejoin: 'round' }}
              >
                {fromPoint.shortLabel}
              </text>
            </g>

            {/* Endpoint B Pin */}
            <g>
              <circle
                cx={compareGeometry.x2}
                cy={compareGeometry.y2}
                r="22"
                fill="#E1674C"
                fillOpacity="0.22"
              >
                {isPlaying && (
                  <animate attributeName="r" values="17;26;17" dur="2s" repeatCount="indefinite" />
                )}
              </circle>
              <circle
                cx={compareGeometry.x2}
                cy={compareGeometry.y2}
                r="14"
                fill="#E1674C"
                stroke="#FFFFFF"
                strokeWidth="3"
                filter={`url(#pin-shadow-${uid})`}
              />
              <text
                x={compareGeometry.x2}
                y={compareGeometry.y2 + 4.5}
                textAnchor="middle"
                fontSize="11.5"
                fontWeight="800"
                fill="#FFFFFF"
              >
                B
              </text>
              <text
                x={compareGeometry.x2}
                y={compareGeometry.y2 + 30}
                textAnchor="middle"
                fontSize="14.5"
                fontWeight="800"
                fill="#9A2D18"
                style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 5.5, strokeLinejoin: 'round' }}
              >
                {toPoint.shortLabel}
              </text>
            </g>
          </>
        )}
      </svg>

      {distanceBadge && (
        <div className="pointer-events-none absolute bottom-3 left-3 px-3 py-1.5 rounded-lg bg-slate-950/75 text-white backdrop-blur-xs text-[11px] font-mono-data font-semibold">
          {distanceBadge}
        </div>
      )}
    </div>
  );
};
