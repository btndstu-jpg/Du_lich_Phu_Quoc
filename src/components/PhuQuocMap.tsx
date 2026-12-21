import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bus,
  Compass,
  Layers,
  MapPin,
  Minus,
  Plane,
  Plus,
  RotateCcw,
  Route as RouteIcon,
  Ship,
  TrainFront,
  X,
} from 'lucide-react';
import type {
  CategoriesDataset,
  Destination,
  PlannedStop,
  RegionId,
  TransitRoute,
  TransitStop,
} from '@/src/types/travel';
import { estimateRoadDistanceKm } from '@/src/utils/geo';
import { useI18n } from '@/src/i18n/context';
import { formatDayLabel, formatKm, formatStopsCount } from '@/src/i18n/format';
import { EditorialImage } from './EditorialImage';

const SVG_W = 760;
const SVG_H = 940;

// Geo-calibrated equirectangular projection centered on Phu Quoc Island (10.18°N)
function projectGeo(lat: number, lon: number): [number, number] {
  const x = 165 + (lon - 103.805) * 1480;
  const y = 50 + (10.465 - lat) * 1500;
  return [Number(x.toFixed(1)), Number(y.toFixed(1))];
}

function coordsToSmoothPath(coords: [number, number][], close = false): string {
  if (coords.length === 0) return '';
  const pts = coords.map(([lat, lon]) => projectGeo(lat, lon));
  const cmds = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`);
  return close ? `${cmds.join(' ')} Z` : cmds.join(' ');
}

// High-detail real coastline coordinates of Phu Quoc Island (clockwise from North-West Ganh Dau Cape)
const PHU_QUOC_MAINLAND_GEO: [number, number][] = [
  [10.376, 103.838], // Mũi Gành Dầu (cực Tây Bắc)
  [10.386, 103.854],
  [10.381, 103.879],
  [10.372, 103.902],
  [10.373, 103.930], // Vịnh Rạch Vẹm
  [10.391, 103.949],
  [10.422, 103.952],
  [10.443, 103.963], // Mũi Trâu Nằm (cực Bắc)
  [10.431, 103.989],
  [10.402, 104.011],
  [10.369, 104.039], // Bãi Thơm
  [10.335, 104.059], // Mũi Đá Chồng (cực Đông Bắc)
  [10.304, 104.048],
  [10.268, 104.047], // Cây Sao
  [10.231, 104.050],
  [10.194, 104.051],
  [10.181, 104.047], // Làng chài Hàm Ninh
  [10.165, 104.049], // Cảng Bãi Vòng
  [10.143, 104.039],
  [10.119, 104.044],
  [10.095, 104.043], // Chùa Hộ Quốc
  [10.072, 104.039],
  [10.056, 104.035], // Bãi Sao
  [10.044, 104.038], // Mũi Hạnh
  [10.034, 104.031], // Bãi Khem
  [10.015, 104.036], // Mũi Ông Đội (cực Đông Nam)
  [10.002, 104.022],
  [10.004, 104.013], // Cảng An Thới
  [10.008, 104.003], // Sunset Town
  [10.024, 103.998],
  [10.058, 103.992],
  [10.096, 103.984], // Bãi Trường Nam
  [10.132, 103.976], // Bãi Trường Trung tâm
  [10.172, 103.968],
  [10.214, 103.958], // Cửa sông Dương Đông
  [10.218, 103.955], // Dinh Cậu
  [10.244, 103.949],
  [10.274, 103.926], // Bãi Ông Lang
  [10.294, 103.914], // Cửa Cạn
  [10.313, 103.878], // Bãi Dài Nam
  [10.331, 103.854], // Grand World / Bãi Dài
  [10.351, 103.846],
  [10.366, 103.841],
];

// Real satellite islands of Phu Quoc & An Thoi Archipelago
const SECONDARY_ISLANDS_GEO: { name: string; coords: [number, number][] }[] = [
  {
    name: 'Hòn Đồi Mồi',
    coords: [
      [10.326, 103.838],
      [10.329, 103.843],
      [10.323, 103.844],
      [10.321, 103.839],
    ],
  },
  {
    name: 'Hòn Dừa',
    coords: [
      [9.991, 104.011],
      [9.993, 104.020],
      [9.984, 104.021],
      [9.983, 104.012],
    ],
  },
  {
    name: 'Hòn Rỏi',
    coords: [
      [9.982, 103.998],
      [9.984, 104.006],
      [9.975, 104.005],
      [9.976, 103.996],
    ],
  },
  {
    name: 'Hòn Thơm',
    coords: [
      [9.969, 104.012],
      [9.964, 104.028],
      [9.951, 104.031],
      [9.941, 104.021],
      [9.943, 104.009],
      [9.958, 104.006],
    ],
  },
  {
    name: 'Hòn Móng Tay',
    coords: [
      [9.927, 104.002],
      [9.928, 104.009],
      [9.921, 104.008],
      [9.922, 104.001],
    ],
  },
  {
    name: 'Hòn Gầm Ghì',
    coords: [
      [9.914, 104.024],
      [9.916, 104.031],
      [9.908, 104.030],
      [9.909, 104.023],
    ],
  },
  {
    name: 'Hòn Mây Rút',
    coords: [
      [9.904, 104.009],
      [9.906, 104.018],
      [9.898, 104.017],
      [9.899, 104.008],
    ],
  },
];

// Topographic mountain ridges (Núi Chúa & Dãy Hàm Ninh)
const MOUNTAIN_CONTOURS_GEO: [number, number][][] = [
  [
    [10.382, 103.962],
    [10.398, 103.988],
    [10.365, 104.012],
    [10.328, 103.992],
    [10.342, 103.952],
    [10.382, 103.962],
  ],
  [
    [10.371, 103.972],
    [10.381, 103.989],
    [10.354, 103.997],
    [10.351, 103.971],
    [10.371, 103.972],
  ],
  [
    [10.228, 103.998],
    [10.242, 104.025],
    [10.189, 104.032],
    [10.158, 104.014],
    [10.182, 103.993],
    [10.228, 103.998],
  ],
];

// Real major island road corridors for cartographic context
const ROAD_CORRIDORS_GEO: { name: string; coords: [number, number][] }[] = [
  {
    name: 'ĐT.973 Bắc đảo',
    coords: [
      [10.2145, 103.9606],
      [10.2738, 103.9382],
      [10.3055, 103.9022],
      [10.3304, 103.8562],
      [10.3746, 103.8414],
    ],
  },
  {
    name: 'Trần Hưng Đạo – ĐT.975',
    coords: [
      [10.2145, 103.9606],
      [10.1935, 103.9682],
      [10.1716, 103.9912],
      [10.1235, 103.9795],
      [10.055, 104.006],
      [10.0084, 104.0041],
    ],
  },
  {
    name: 'ĐT.47 Đông đảo',
    coords: [
      [10.2145, 103.9606],
      [10.1806, 104.0067],
      [10.1816, 104.0471],
      [10.1658, 104.0491],
    ],
  },
  {
    name: 'Trục Đông Nam',
    coords: [
      [10.1658, 104.0491],
      [10.0956, 104.0419],
      [10.0566, 104.0355],
      [10.0432, 104.0177],
      [10.0084, 104.0041],
    ],
  },
];

// Smooth closed quadratic curve helper for organic maritime zones (never circles)
function coordsToSmoothClosedCurve(coords: [number, number][]): string {
  if (coords.length < 3) return coordsToSmoothPath(coords, true);
  const pts = coords.map(([lat, lon]) => projectGeo(lat, lon));
  const mid = (a: [number, number], b: [number, number]): [number, number] => [
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
  ];
  const firstMid = mid(pts[pts.length - 1], pts[0]);
  const cmds: string[] = [`M${firstMid[0].toFixed(1)},${firstMid[1].toFixed(1)}`];
  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const m = mid(curr, next);
    cmds.push(`Q${curr[0]},${curr[1]} ${m[0].toFixed(1)},${m[1].toFixed(1)}`);
  }
  cmds.push('Z');
  return cmds.join(' ');
}

// Exact shared internal dividing borders separating the 4 mainland island regions
// (outer edges extend past coastline and are clipped precisely to PHU_QUOC_MAINLAND_GEO)
const BORDER_NORTH_SOUTH: [number, number][] = [
  [10.296, 103.8],
  [10.296, 103.902],
  [10.292, 103.946],
  [10.289, 103.986], // J1: north / duong_dong / east
  [10.282, 104.028],
  [10.278, 104.09],
];

const BORDER_DD_EAST: [number, number][] = [
  [10.289, 103.986], // J1
  [10.258, 103.998],
  [10.222, 104.003],
  [10.194, 104.002],
  [10.175, 103.998],
  [10.146, 104.002],
  [10.125, 104.004], // J2: duong_dong / east / south
];

const BORDER_MID_SOUTH: [number, number][] = [
  [10.122, 103.8],
  [10.122, 103.962],
  [10.125, 104.004], // J2
  [10.122, 104.032],
  [10.118, 104.09],
];

// Contiguous mainland region polygons clipped directly onto the Phu Quoc landmass
const MAIN_REGION_POLYGONS_GEO: Record<Exclude<RegionId, 'an_thoi'>, [number, number][]> = {
  north: [
    [10.48, 103.8],
    [10.48, 104.09],
    [10.278, 104.09],
    [10.282, 104.028],
    [10.289, 103.986],
    [10.292, 103.946],
    [10.296, 103.902],
    [10.296, 103.8],
  ],
  duong_dong: [
    [10.296, 103.8],
    [10.296, 103.902],
    [10.292, 103.946],
    [10.289, 103.986],
    [10.258, 103.998],
    [10.222, 104.003],
    [10.194, 104.002],
    [10.175, 103.998],
    [10.146, 104.002],
    [10.125, 104.004],
    [10.122, 103.962],
    [10.122, 103.8],
  ],
  east: [
    [10.289, 103.986],
    [10.282, 104.028],
    [10.278, 104.09],
    [10.118, 104.09],
    [10.122, 104.032],
    [10.125, 104.004],
    [10.146, 104.002],
    [10.175, 103.998],
    [10.194, 104.002],
    [10.222, 104.003],
    [10.258, 103.998],
  ],
  south: [
    [10.122, 103.8],
    [10.122, 103.962],
    [10.125, 104.004],
    [10.122, 104.032],
    [10.118, 104.09],
    [9.992, 104.09],
    [9.992, 103.8],
  ],
};

// Organic maritime zone hull enclosing the An Thoi Archipelago islands (not a circle)
const AN_THOI_ZONE_GEO: [number, number][] = [
  [9.996, 103.992],
  [9.996, 104.032],
  [9.966, 104.048],
  [9.922, 104.048],
  [9.888, 104.038],
  [9.886, 104.002],
  [9.908, 103.984],
  [9.958, 103.984],
];

// Clean cartographic label anchors placed squarely inside each region or coastal margin
const REGION_LABEL_ANCHORS_GEO: Record<
  RegionId,
  { lat: number; lon: number; anchor: 'start' | 'middle' | 'end' }
> = {
  north: { lat: 10.402, lon: 103.972, anchor: 'middle' },
  duong_dong: { lat: 10.218, lon: 103.922, anchor: 'end' },
  east: { lat: 10.205, lon: 104.064, anchor: 'start' },
  south: { lat: 10.064, lon: 103.972, anchor: 'end' },
  an_thoi: { lat: 9.946, lon: 103.978, anchor: 'end' },
};

export interface PhuQuocMapProps {
  mode: 'explore' | 'transit' | 'planner';
  destinations: Destination[];
  categories: CategoriesDataset;
  transitRoutes?: TransitRoute[];
  transitStops?: TransitStop[];
  selectedDestinationId?: string | null;
  selectedRegion?: RegionId | 'all';
  onSelectRegion?: (region: RegionId | 'all') => void;
  showRegionPins?: boolean;
  regionImages?: Record<RegionId, string>;
  enableRichRegionTooltips?: boolean;
  onViewRegionDestinations?: (region: RegionId) => void;
  onNavigateTransport?: () => void;
  showTransitOverlay?: boolean;
  backgroundImage?: string;
  plannerStops?: PlannedStop[];
  plannerActiveDay?: number | 'all';
  routeCompareIds?: string[];
  heightClass?: string;
  onSelectDestination?: (dest: Destination) => void;
  onAddToItinerary?: (dest: Destination) => void;
  onSelectTransitStop?: (stop: TransitStop) => void;
  onSelectTransitRoute?: (route: TransitRoute) => void;
}

const DAY_COLORS = ['#E1674C', '#24A4D3', '#42AE85', '#AB69CE', '#98C44C'];

function getRegionForCoord(lat: number, lon: number): RegionId {
  if (lat >= 10.292) return 'north';
  if (lat <= 9.995) return 'an_thoi';
  if (lat < 10.123) return 'south';
  if (lon >= 104.001) return 'east';
  return 'duong_dong';
}

function getRoutesForRegion(regionId: RegionId, routes: TransitRoute[]): TransitRoute[] {
  return routes.filter((route) =>
    route.coordinates.some(([lat, lon]) => getRegionForCoord(lat, lon) === regionId)
  );
}

export const PhuQuocMap: React.FC<PhuQuocMapProps> = ({
  mode,
  destinations,
  categories,
  transitRoutes = [],
  transitStops = [],
  selectedDestinationId,
  selectedRegion = 'all',
  onSelectRegion,
  showRegionPins = false,
  regionImages,
  enableRichRegionTooltips = false,
  onViewRegionDestinations,
  onNavigateTransport,
  showTransitOverlay = false,
  backgroundImage,
  plannerStops = [],
  plannerActiveDay = 'all',
  routeCompareIds = [],
  heightClass = 'h-[540px]',
  onSelectDestination,
  onAddToItinerary,
  onSelectTransitStop,
  onSelectTransitRoute,
}) => {
  const { lang, t } = useI18n();
  const svgContainerRef = useRef<HTMLDivElement | null>(null);
  const svgUid = useId().replace(/:/g, '');

  // Pan & Zoom state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const [popupDest, setPopupDest] = useState<Destination | null>(null);
  const [highlightedRouteId, setHighlightedRouteId] = useState<string | null>(null);
  const [activeStopInfo, setActiveStopInfo] = useState<TransitStop | null>(null);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [hoveredRegionId, setHoveredRegionId] = useState<RegionId | null>(null);
  const [mobileRegionId, setMobileRegionId] = useState<RegionId | null>(null);
  const hideRegionTimerRef = useRef<number | null>(null);
  const pointerInsideCardRef = useRef(false);

  const cancelHideRegion = () => {
    if (hideRegionTimerRef.current != null) {
      window.clearTimeout(hideRegionTimerRef.current);
      hideRegionTimerRef.current = null;
    }
  };

  const openRegionHover = (regionId: RegionId) => {
    cancelHideRegion();
    setPopupDest(null);
    setHoveredLabel(null);
    setHoveredRegionId(regionId);
  };

  const scheduleHideRegion = () => {
    cancelHideRegion();
    hideRegionTimerRef.current = window.setTimeout(() => {
      if (!pointerInsideCardRef.current) {
        setHoveredRegionId(null);
      }
      hideRegionTimerRef.current = null;
    }, 240);
  };

  useEffect(() => {
    return () => {
      if (hideRegionTimerRef.current != null) {
        window.clearTimeout(hideRegionTimerRef.current);
      }
    };
  }, []);

  const [layers, setLayers] = useState({
    destinations: true,
    busRoutes: mode === 'transit' || showTransitOverlay,
    busStops: mode === 'transit' || showTransitOverlay,
    taxiHubs: mode === 'transit',
    airportsPorts: true,
    lrtLine: mode === 'transit' || showTransitOverlay,
    plannedLines: mode === 'transit',
  });

  useEffect(() => {
    if (mode === 'transit') {
      setLayers((prev) =>
        prev.busRoutes && prev.busStops && prev.taxiHubs && prev.lrtLine && prev.plannedLines
          ? prev
          : {
              destinations: true,
              busRoutes: true,
              busStops: true,
              taxiHubs: true,
              airportsPorts: true,
              lrtLine: true,
              plannedLines: true,
            }
      );
    } else if (mode === 'explore') {
      setLayers((prev) =>
        prev.busRoutes === showTransitOverlay &&
        prev.busStops === showTransitOverlay &&
        prev.lrtLine === showTransitOverlay &&
        !prev.taxiHubs &&
        !prev.plannedLines
          ? prev
          : {
              destinations: true,
              busRoutes: showTransitOverlay,
              busStops: showTransitOverlay,
              taxiHubs: false,
              airportsPorts: true,
              lrtLine: showTransitOverlay,
              plannedLines: false,
            }
      );
    }
  }, [mode, showTransitOverlay]);

  // Focus gently on selectedRegion when region filter changes
  useEffect(() => {
    if (selectedRegion === 'all') {
      setZoom((prev) => (prev === 1 ? prev : 1));
      setPan((prev) => (prev.x === 0 && prev.y === 0 ? prev : { x: 0, y: 0 }));
      return;
    }
    const reg = categories.regions.find((r) => r.id === selectedRegion);
    if (reg) {
      const [px, py] = projectGeo(reg.center[0], reg.center[1]);
      const targetZoom = 1.52;
      const nextX = SVG_W / 2 - px * targetZoom;
      const nextY = SVG_H / 2 - py * targetZoom;
      setZoom((prev) => (prev === targetZoom ? prev : targetZoom));
      setPan((prev) => (prev.x === nextX && prev.y === nextY ? prev : { x: nextX, y: nextY }));
    }
  }, [selectedRegion, categories.regions]);

  const categoryColorMap = useMemo(
    () => Object.fromEntries(categories.destination_categories.map((c) => [c.id, c.color])),
    [categories]
  );

  const regionNameMap = useMemo(
    () => Object.fromEntries(categories.regions.map((r) => [r.id, r.name])),
    [categories]
  );

  const handleZoomBy = (delta: number) => {
    setZoom((prev) => {
      const next = Math.min(3.2, Math.max(0.85, Number((prev + delta).toFixed(2))));
      if (next === prev) return prev;
      const ratio = next / prev;
      setPan((p) => ({
        x: SVG_W / 2 - (SVG_W / 2 - p.x) * ratio,
        y: SVG_H / 2 - (SVG_H / 2 - p.y) * ratio,
      }));
      return next;
    });
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement).closest('[data-map-interactive="true"]')) return;
    // Allow normal vertical page scrolling on touch devices when map is unzoomed
    if (e.pointerType === 'touch' && zoom <= 1.02) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDragging || !dragStartRef.current || !svgContainerRef.current) return;
    const rect = svgContainerRef.current.getBoundingClientRect();
    const scaleX = SVG_W / rect.width;
    const scaleY = SVG_H / rect.height;
    const dx = (e.clientX - dragStartRef.current.x) * scaleX;
    const dy = (e.clientY - dragStartRef.current.y) * scaleY;
    setPan({ x: dragStartRef.current.panX + dx, y: dragStartRef.current.panY + dy });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleBackgroundClick = () => {
    if (popupDest) setPopupDest(null);
    if (activeStopInfo) setActiveStopInfo(null);
    if (mobileRegionId) setMobileRegionId(null);
    if (hoveredRegionId) setHoveredRegionId(null);
  };

  const activeRoute = useMemo(
    () => transitRoutes.find((r) => r.id === highlightedRouteId) || null,
    [transitRoutes, highlightedRouteId]
  );

  // Route compare total distance
  const compareDistanceKm = useMemo(() => {
    if (routeCompareIds.length < 2) return 0;
    let total = 0;
    for (let i = 1; i < routeCompareIds.length; i++) {
      const a = destinations.find((d) => d.id === routeCompareIds[i - 1]);
      const b = destinations.find((d) => d.id === routeCompareIds[i]);
      if (a?.latitude != null && a?.longitude != null && b?.latitude != null && b?.longitude != null) {
        total += estimateRoadDistanceKm(
          a.latitude,
          a.longitude,
          b.latitude,
          b.longitude,
          a.region === 'an_thoi' || b.region === 'an_thoi'
        );
      }
    }
    return Number(total.toFixed(1));
  }, [routeCompareIds, destinations]);

  // Planner stops grouped by day
  const plannerPaths = useMemo(() => {
    if (mode !== 'planner') return [];
    const destMap = new Map(destinations.map((d) => [d.id, d]));
    const filtered =
      plannerActiveDay === 'all'
        ? plannerStops
        : plannerStops.filter((s) => s.day === plannerActiveDay);

    const days = Array.from(new Set(filtered.map((s) => s.day))).sort((a, b) => a - b);
    return days.map((dayNum) => {
      const items = filtered
        .filter((s) => s.day === dayNum)
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
        .map((item) => ({ item, dest: destMap.get(item.destinationId) }))
        .filter((x): x is { item: PlannedStop; dest: Destination } =>
          Boolean(x.dest && x.dest.latitude != null && x.dest.longitude != null)
        );
      return {
        dayNum,
        color: DAY_COLORS[(dayNum - 1) % DAY_COLORS.length],
        items,
      };
    });
  }, [mode, destinations, plannerStops, plannerActiveDay]);

  return (
    <div className="relative w-full rounded-xl overflow-hidden border border-slate-200 bg-white">
      {/* Top Map Layer Controls for Transit Mode */}
      {mode === 'transit' && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-white border-b border-slate-200">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
            <Layers className="w-4 h-4 text-[#E1674C]" />
            <span>{t.map.layersTitle}</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { key: 'destinations', label: t.map.layerDestinations, icon: MapPin, color: '#E1674C' },
              { key: 'busRoutes', label: t.map.layerBusRoutes, icon: RouteIcon, color: '#24A4D3' },
              { key: 'busStops', label: t.map.layerBusStops, icon: Bus, color: '#42AE85' },
              { key: 'airportsPorts', label: t.map.layerAirportsPorts, icon: Plane, color: '#0F172A' },
              { key: 'taxiHubs', label: t.map.layerTaxiHubs, icon: Compass, color: '#E1674C' },
              { key: 'lrtLine', label: t.map.layerLrt, icon: TrainFront, color: '#AB69CE' },
              { key: 'plannedLines', label: t.map.layerPlanned, icon: Ship, color: '#64748B' },
            ].map((item) => {
              const active = layers[item.key as keyof typeof layers];
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    setLayers((prev) => ({
                      ...prev,
                      [item.key]: !prev[item.key as keyof typeof layers],
                    }))
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#E1674C] text-white border-[#E1674C]'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" style={{ color: active ? '#FFFFFF' : item.color }} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Compact Public Transit Overlay Toggles when integrated in Explore Mode */}
      {mode === 'explore' && showTransitOverlay && transitRoutes.length > 0 && (
        <div className="flex items-center gap-1.5 px-3 sm:px-4 py-2.5 bg-white border-b border-slate-200 overflow-x-auto">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 whitespace-nowrap shrink-0 mr-1">
            <RouteIcon className="w-3.5 h-3.5 text-[#E1674C]" />
            <span>{t.map.publicTransitTitle}</span>
          </span>
          {[
            { key: 'busRoutes', label: t.map.transitBusCable, icon: Bus, color: '#42AE85' },
            { key: 'busStops', label: t.map.transitStops, icon: MapPin, color: '#24A4D3' },
            { key: 'lrtLine', label: t.map.transitLrt, icon: TrainFront, color: '#AB69CE' },
            { key: 'plannedLines', label: t.map.transitPlanned, icon: Ship, color: '#64748B' },
          ].map((item) => {
            const active = layers[item.key as keyof typeof layers];
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() =>
                  setLayers((prev) => ({
                    ...prev,
                    [item.key]: !prev[item.key as keyof typeof layers],
                  }))
                }
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3 h-3" style={{ color: active ? '#FFFFFF' : item.color }} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Interactive SVG Map Viewport */}
      <div
        ref={svgContainerRef}
        className={`relative w-full ${heightClass} ${
          backgroundImage ? 'bg-[#071B2E]' : 'bg-[#EAF4F8]'
        } select-none overflow-hidden`}
      >
        {backgroundImage && (
          <>
            <img
              src={backgroundImage}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-85 pointer-events-none scale-[1.02]"
            />
            {/* Multi-stop oceanic twilight gradient (deep sapphire edges, clear turquoise center) */}
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(135deg, rgba(6, 22, 42, 0.78) 0%, rgba(10, 56, 82, 0.44) 38%, rgba(12, 86, 102, 0.36) 62%, rgba(28, 34, 58, 0.72) 100%)',
              }}
            />
            {/* Subtle sunset-coral horizon warmth + radial vignette for Atlas depth */}
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse 72% 62% at 50% 44%, rgba(56, 189, 248, 0.08) 0%, rgba(6, 24, 42, 0.16) 60%, rgba(2, 6, 23, 0.56) 100%), radial-gradient(circle at 88% 12%, rgba(225, 103, 76, 0.2) 0%, transparent 44%)',
              }}
            />
          </>
        )}

        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className={`relative z-[1] w-full h-full ${
            zoom > 1.02 ? 'touch-none' : 'touch-pan-y'
          } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            handlePointerUp();
            if (enableRichRegionTooltips) scheduleHideRegion();
          }}
          onClick={handleBackgroundClick}
        >
          <defs>
            <pattern id={`sea-grid-${svgUid}`} width="60" height="60" patternUnits="userSpaceOnUse">
              <path
                d="M 60 0 L 0 0 0 60"
                fill="none"
                stroke={backgroundImage ? '#E0F2FE' : '#CBE3EE'}
                strokeOpacity={backgroundImage ? 0.12 : 1}
                strokeWidth="0.7"
              />
            </pattern>
            <linearGradient id={`island-fill-${svgUid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FDFDFB" stopOpacity={backgroundImage ? 0.96 : 1} />
              <stop offset="100%" stopColor="#F3F6F1" stopOpacity={backgroundImage ? 0.96 : 1} />
            </linearGradient>
            <clipPath id={`island-clip-${svgUid}`}>
              <path d={coordsToSmoothPath(PHU_QUOC_MAINLAND_GEO, true)} />
            </clipPath>
            <filter id={`island-shadow-${svgUid}`} x="-12%" y="-12%" width="124%" height="124%">
              <feDropShadow
                dx="0"
                dy="6"
                stdDeviation={backgroundImage ? '10' : '4'}
                floodColor="#020617"
                floodOpacity={backgroundImage ? '0.52' : '0.12'}
              />
            </filter>
          </defs>

          {/* Ocean grid background */}
          {!backgroundImage && <rect width={SVG_W} height={SVG_H} fill="#E6F3F8" />}
          <rect width={SVG_W} height={SVG_H} fill={`url(#sea-grid-${svgUid})`} />

          {/* Geographic Coordinate Markers along Edges */}
          <g
            className={backgroundImage ? 'fill-white/90 text-[9px] font-semibold' : 'fill-slate-400 text-[9px]'}
            style={{
              fontFamily: 'Noto Sans, sans-serif',
              ...(backgroundImage ? { paintOrder: 'stroke', stroke: 'rgba(2,6,23,0.65)', strokeWidth: 2.5 } : {}),
            }}
          >
            <text x="12" y={projectGeo(10.4, 103.81)[1]}>10.4°N</text>
            <text x="12" y={projectGeo(10.2, 103.81)[1]}>10.2°N</text>
            <text x="12" y={projectGeo(10.0, 103.81)[1]}>10.0°N</text>
            <text x={projectGeo(9.9, 103.85)[0]} y={SVG_H - 12}>103.85°E</text>
            <text x={projectGeo(9.9, 103.95)[0]} y={SVG_H - 12}>103.95°E</text>
            <text x={projectGeo(9.9, 104.05)[0]} y={SVG_H - 12}>104.05°E</text>
          </g>

          {/* Pan & Zoom Transform Group */}
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {/* Subtle Bathymetry Halo around Main Island */}
            <path
              d={coordsToSmoothPath(PHU_QUOC_MAINLAND_GEO, true)}
              fill="none"
              stroke={backgroundImage ? '#FFFFFF' : '#BFE1EE'}
              strokeOpacity={backgroundImage ? 0.55 : 1}
              strokeWidth={18 / Math.sqrt(zoom)}
              strokeLinejoin="round"
            />
            <path
              d={coordsToSmoothPath(PHU_QUOC_MAINLAND_GEO, true)}
              fill="none"
              stroke="#D3ECF5"
              strokeWidth={8 / Math.sqrt(zoom)}
              strokeLinejoin="round"
            />

            {/* Main Phu Quoc Island Landmass Base */}
            <path
              d={coordsToSmoothPath(PHU_QUOC_MAINLAND_GEO, true)}
              fill={`url(#island-fill-${svgUid})`}
              filter={`url(#island-shadow-${svgUid})`}
            />

            {/* 0a. Direct Mainland 4-Region Partition Layer (Clipped strictly inside coastline — NO circles) */}
            {showRegionPins && mode === 'explore' && (
              <g clipPath={`url(#island-clip-${svgUid})`}>
                {categories.regions
                  .filter((r) => r.id !== 'an_thoi')
                  .map((reg, rIdx) => {
                    const poly =
                      MAIN_REGION_POLYGONS_GEO[reg.id as Exclude<RegionId, 'an_thoi'>];
                    const isSelectedReg = selectedRegion === reg.id;
                    const isHoveredReg = hoveredRegionId === reg.id || mobileRegionId === reg.id;
                    const anyActive = Boolean(
                      hoveredRegionId || mobileRegionId || selectedRegion !== 'all'
                    );
                    const fillOpacity = isHoveredReg
                      ? 0.42
                      : isSelectedReg
                      ? 0.34
                      : anyActive
                      ? 0.14
                      : 0.24;

                    return (
                      <path
                        key={reg.id}
                        data-map-interactive="true"
                        d={coordsToSmoothPath(poly, true)}
                        fill={reg.color}
                        fillOpacity={fillOpacity}
                        className="cursor-pointer"
                        style={{ transition: 'fill-opacity 200ms ease' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setPopupDest(null);
                          setHoveredLabel(null);
                          const isTouch =
                            typeof window !== 'undefined' &&
                            window.matchMedia('(max-width: 639px)').matches;
                          if (isTouch) {
                            setMobileRegionId((prev) => (prev === reg.id ? null : reg.id));
                            setHoveredRegionId(null);
                          } else {
                            const next = reg.id === selectedRegion ? 'all' : reg.id;
                            onSelectRegion?.(next);
                          }
                        }}
                        onMouseEnter={() => {
                          if (enableRichRegionTooltips) {
                            openRegionHover(reg.id);
                          } else {
                            setHoveredLabel(t.map.regionPrefix(rIdx + 1, reg.name, reg.subtitle));
                          }
                        }}
                        onMouseLeave={() => {
                          if (enableRichRegionTooltips) {
                            scheduleHideRegion();
                          } else {
                            setHoveredLabel(null);
                          }
                        }}
                      />
                    );
                  })}

                {/* Shared internal regional dividing borders drawn right on the island */}
                {[BORDER_NORTH_SOUTH, BORDER_DD_EAST, BORDER_MID_SOUTH].map((line, i) => (
                  <g key={i} pointerEvents="none">
                    <path
                      d={coordsToSmoothPath(line, false)}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeOpacity="0.88"
                      strokeWidth={3.4 / Math.sqrt(zoom)}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d={coordsToSmoothPath(line, false)}
                      fill="none"
                      stroke="#334155"
                      strokeOpacity="0.65"
                      strokeWidth={1.35 / Math.sqrt(zoom)}
                      strokeDasharray={`${5 / Math.sqrt(zoom)} ${4 / Math.sqrt(zoom)}`}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                ))}
              </g>
            )}

            {/* 0b. Organic Maritime Zone for An Thoi Archipelago (NO circles) */}
            {showRegionPins &&
              mode === 'explore' &&
              (() => {
                const anThoiReg = categories.regions.find((r) => r.id === 'an_thoi');
                if (!anThoiReg) return null;
                const anIdx = categories.regions.findIndex((r) => r.id === 'an_thoi');
                const isSelectedReg = selectedRegion === 'an_thoi';
                const isHoveredReg = hoveredRegionId === 'an_thoi' || mobileRegionId === 'an_thoi';
                const anyActive = Boolean(
                  hoveredRegionId || mobileRegionId || selectedRegion !== 'all'
                );
                const fillOpacity = isHoveredReg
                  ? 0.36
                  : isSelectedReg
                  ? 0.28
                  : anyActive
                  ? 0.1
                  : 0.18;

                return (
                  <path
                    data-map-interactive="true"
                    d={coordsToSmoothClosedCurve(AN_THOI_ZONE_GEO)}
                    fill={anThoiReg.color}
                    fillOpacity={fillOpacity}
                    stroke={isHoveredReg || isSelectedReg ? '#FFFFFF' : anThoiReg.color}
                    strokeOpacity={isHoveredReg || isSelectedReg ? 0.95 : 0.72}
                    strokeWidth={(isHoveredReg || isSelectedReg ? 2.2 : 1.4) / Math.sqrt(zoom)}
                    strokeDasharray={`${6 / Math.sqrt(zoom)} ${4 / Math.sqrt(zoom)}`}
                    className="cursor-pointer"
                    style={{ transition: 'fill-opacity 200ms ease, stroke-opacity 200ms ease' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setPopupDest(null);
                      setHoveredLabel(null);
                      const isTouch =
                        typeof window !== 'undefined' &&
                        window.matchMedia('(max-width: 639px)').matches;
                      if (isTouch) {
                        setMobileRegionId((prev) => (prev === 'an_thoi' ? null : 'an_thoi'));
                        setHoveredRegionId(null);
                      } else {
                        const next = selectedRegion === 'an_thoi' ? 'all' : 'an_thoi';
                        onSelectRegion?.(next);
                      }
                    }}
                    onMouseEnter={() => {
                      if (enableRichRegionTooltips) {
                        openRegionHover('an_thoi');
                      } else {
                        setHoveredLabel(
                          t.map.regionPrefix(anIdx + 1, anThoiReg.name, anThoiReg.subtitle)
                        );
                      }
                    }}
                    onMouseLeave={() => {
                      if (enableRichRegionTooltips) {
                        scheduleHideRegion();
                      } else {
                        setHoveredLabel(null);
                      }
                    }}
                  />
                );
              })()}

            {/* Topographic Elevation Contours (National Park & Ham Ninh Range) */}
            {MOUNTAIN_CONTOURS_GEO.map((contour, i) => (
              <path
                key={i}
                d={coordsToSmoothPath(contour, true)}
                fill={showRegionPins ? '#14532D' : '#E8F1E4'}
                fillOpacity={showRegionPins ? '0.09' : '0.6'}
                stroke={showRegionPins ? '#15803D' : '#98C44C'}
                strokeOpacity={showRegionPins ? '0.32' : '0.5'}
                strokeWidth={1 / Math.sqrt(zoom)}
                strokeDasharray="3 3"
                pointerEvents="none"
              />
            ))}

            {/* Real Island Road Network */}
            {ROAD_CORRIDORS_GEO.map((road) => (
              <path
                key={road.name}
                d={coordsToSmoothPath(road.coords, false)}
                fill="none"
                stroke={showRegionPins ? '#FFFFFF' : '#CBD5E1'}
                strokeOpacity={showRegionPins ? 0.78 : 1}
                strokeWidth={2.2 / Math.sqrt(zoom)}
                strokeLinecap="round"
                strokeLinejoin="round"
                pointerEvents="none"
              />
            ))}

            {/* Crisp Main Island Coastline Border on Top */}
            <path
              d={coordsToSmoothPath(PHU_QUOC_MAINLAND_GEO, true)}
              fill="none"
              stroke={backgroundImage ? '#334155' : '#64748B'}
              strokeWidth={1.7 / Math.sqrt(zoom)}
              strokeLinejoin="round"
              pointerEvents="none"
            />

            {/* Secondary Islands (An Thoi Archipelago + Hon Doi Moi) */}
            {SECONDARY_ISLANDS_GEO.map((isl) => {
              const [cx, cy] = projectGeo(isl.coords[0][0], isl.coords[0][1]);
              const isAnThoiIsland = isl.name !== 'Hòn Đồi Mồi';
              const isAnThoiActive =
                showRegionPins &&
                mode === 'explore' &&
                (hoveredRegionId === 'an_thoi' ||
                  mobileRegionId === 'an_thoi' ||
                  selectedRegion === 'an_thoi');
              const anThoiColor =
                categories.regions.find((r) => r.id === 'an_thoi')?.color || '#AB69CE';

              return (
                <g key={isl.name}>
                  <path
                    data-map-interactive={showRegionPins && isAnThoiIsland ? 'true' : undefined}
                    d={coordsToSmoothPath(isl.coords, true)}
                    fill={
                      showRegionPins && isAnThoiIsland
                        ? isAnThoiActive
                          ? anThoiColor
                          : '#EFE6F5'
                        : '#F8FAF5'
                    }
                    stroke={isAnThoiActive && isAnThoiIsland ? '#FFFFFF' : '#475569'}
                    strokeWidth={1.3 / Math.sqrt(zoom)}
                    strokeLinejoin="round"
                    className={showRegionPins && isAnThoiIsland ? 'cursor-pointer' : undefined}
                    onClick={(e) => {
                      if (!showRegionPins || !isAnThoiIsland) return;
                      e.stopPropagation();
                      setPopupDest(null);
                      setHoveredLabel(null);
                      const isTouch =
                        typeof window !== 'undefined' &&
                        window.matchMedia('(max-width: 639px)').matches;
                      if (isTouch) {
                        setMobileRegionId((prev) => (prev === 'an_thoi' ? null : 'an_thoi'));
                        setHoveredRegionId(null);
                      } else {
                        onSelectRegion?.(selectedRegion === 'an_thoi' ? 'all' : 'an_thoi');
                      }
                    }}
                    onMouseEnter={() => {
                      if (showRegionPins && enableRichRegionTooltips && isAnThoiIsland) {
                        openRegionHover('an_thoi');
                      }
                    }}
                    onMouseLeave={() => {
                      if (showRegionPins && enableRichRegionTooltips && isAnThoiIsland) {
                        scheduleHideRegion();
                      }
                    }}
                  />
                  <text
                    x={cx + 12}
                    y={cy + 4}
                    fontSize={9 / Math.sqrt(zoom)}
                    fill={backgroundImage ? '#F8FAFC' : '#475569'}
                    fontWeight="600"
                    pointerEvents="none"
                    style={
                      backgroundImage
                        ? {
                            paintOrder: 'stroke',
                            stroke: 'rgba(2,6,23,0.72)',
                            strokeWidth: 2.6 / Math.sqrt(zoom),
                          }
                        : undefined
                    }
                  >
                    {t.map.islandNames[isl.name] || isl.name}
                  </text>
                </g>
              );
            })}

            {/* Regional Cartographic Watermark Labels (Readable Geography) */}
            <g
              fill={backgroundImage ? '#E2E8F0' : '#64748B'}
              fontWeight="600"
              letterSpacing="1.1"
              fontSize={9.5 / Math.sqrt(zoom)}
              pointerEvents="none"
              style={
                backgroundImage
                  ? {
                      paintOrder: 'stroke',
                      stroke: 'rgba(2,6,23,0.6)',
                      strokeWidth: 2.4 / Math.sqrt(zoom),
                    }
                  : undefined
              }
            >
              {!showRegionPins && (
                <text
                  x={projectGeo(10.355, 103.97)[0]}
                  y={projectGeo(10.355, 103.97)[1]}
                  textAnchor="middle"
                >
                  {t.map.mapLabelPark}
                </text>
              )}
              {!showRegionPins && (
                <text
                  x={projectGeo(10.215, 103.92)[0]}
                  y={projectGeo(10.215, 103.92)[1]}
                  textAnchor="end"
                >
                  {t.map.mapLabelDuongDong}
                </text>
              )}
              {!showRegionPins && (
                <text x={projectGeo(10.185, 104.065)[0]} y={projectGeo(10.185, 104.065)[1]}>
                  {t.map.mapLabelHamNinh}
                </text>
              )}
              {!showRegionPins && (
                <text
                  x={projectGeo(10.11, 103.945)[0]}
                  y={projectGeo(10.11, 103.945)[1]}
                  textAnchor="end"
                >
                  {t.map.mapLabelLongBeach}
                </text>
              )}
              {!showRegionPins && (
                <text
                  x={projectGeo(9.94, 103.96)[0]}
                  y={projectGeo(9.94, 103.96)[1]}
                  textAnchor="end"
                >
                  {t.map.mapLabelAnThoi}
                </text>
              )}
            </g>

            {/* 0c. Crisp Direct Labels for the 5 Partitioned Regions (no circle shapes) */}
            {showRegionPins &&
              mode === 'explore' &&
              categories.regions.map((reg, rIdx) => {
                const placement = REGION_LABEL_ANCHORS_GEO[reg.id];
                const [lx, ly] = projectGeo(placement.lat, placement.lon);
                const isSelectedReg = selectedRegion === reg.id;
                const isHoveredReg = hoveredRegionId === reg.id || mobileRegionId === reg.id;
                const regCount = destinations.filter((d) => d.region === reg.id).length;
                const isOverSea = reg.id !== 'north';

                return (
                  <g
                    key={`label-${reg.id}`}
                    data-map-interactive="true"
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPopupDest(null);
                      setHoveredLabel(null);
                      const isTouch =
                        typeof window !== 'undefined' &&
                        window.matchMedia('(max-width: 639px)').matches;
                      if (isTouch) {
                        setMobileRegionId((prev) => (prev === reg.id ? null : reg.id));
                        setHoveredRegionId(null);
                      } else {
                        const next = reg.id === selectedRegion ? 'all' : reg.id;
                        onSelectRegion?.(next);
                      }
                    }}
                    onMouseEnter={() => {
                      if (enableRichRegionTooltips) {
                        openRegionHover(reg.id);
                      } else {
                        setHoveredLabel(t.map.regionPrefix(rIdx + 1, reg.name, reg.subtitle));
                      }
                    }}
                    onMouseLeave={() => {
                      if (enableRichRegionTooltips) {
                        scheduleHideRegion();
                      } else {
                        setHoveredLabel(null);
                      }
                    }}
                  >
                    <text
                      x={lx}
                      y={ly}
                      textAnchor={placement.anchor}
                      fontSize={(isSelectedReg || isHoveredReg ? 12.2 : 10.6) / Math.sqrt(zoom)}
                      fontWeight="700"
                      letterSpacing="0.2"
                      fill={
                        backgroundImage && isOverSea
                          ? isSelectedReg || isHoveredReg
                            ? '#FFFFFF'
                            : '#F1F5F9'
                          : isSelectedReg || isHoveredReg
                          ? '#0F172A'
                          : '#1E293B'
                      }
                      stroke={
                        backgroundImage && isOverSea
                          ? isSelectedReg || isHoveredReg
                            ? reg.color
                            : 'rgba(2,6,23,0.82)'
                          : '#FFFFFF'
                      }
                      strokeWidth={(isSelectedReg || isHoveredReg ? 4 : 3.4) / Math.sqrt(zoom)}
                      strokeLinejoin="round"
                      paintOrder="stroke"
                    >
                      {`${String(rIdx + 1).padStart(2, '0')} · ${reg.name}`}
                      {enableRichRegionTooltips ? ` (${regCount})` : ''}
                    </text>
                  </g>
                );
              })}

            {/* 1. Transit Routes Layer */}
            {mode !== 'planner' &&
              transitRoutes.map((route) => {
                const shouldShow =
                  (route.type === 'bus' && route.operational_status === 'operating' && layers.busRoutes) ||
                  (route.type === 'cable_car' && layers.busRoutes) ||
                  (route.type === 'lrt' && layers.lrtLine) ||
                  (route.operational_status === 'planned' && layers.plannedLines);

                if (!shouldShow || route.coordinates.length < 2) return null;

                const isHighlighted = highlightedRouteId === route.id;
                const isUnderConstruction = route.operational_status === 'under_construction';
                const isPlanned = route.operational_status === 'planned';

                return (
                  <path
                    key={route.id}
                    data-map-interactive="true"
                    d={coordsToSmoothPath(route.coordinates, false)}
                    fill="none"
                    stroke={route.color}
                    strokeWidth={(isHighlighted ? 5.5 : 3.2) / Math.sqrt(zoom)}
                    strokeOpacity={highlightedRouteId && !isHighlighted ? 0.25 : 0.9}
                    strokeDasharray={isUnderConstruction ? '8 6' : isPlanned ? '3 5' : undefined}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="cursor-pointer transition-opacity"
                    onClick={(e) => {
                      e.stopPropagation();
                      setHighlightedRouteId((prev) => (prev === route.id ? null : route.id));
                      onSelectTransitRoute?.(route);
                    }}
                    onMouseEnter={() => setHoveredLabel(route.name)}
                    onMouseLeave={() => setHoveredLabel(null)}
                  />
                );
              })}

            {/* 2. Distance / Multi-stop Route Compare Overlay in Explore Mode */}
            {mode === 'explore' && routeCompareIds.length >= 2 && (
              <path
                d={coordsToSmoothPath(
                  routeCompareIds
                    .map((id) => destinations.find((d) => d.id === id))
                    .filter((d): d is Destination => Boolean(d && d.latitude != null && d.longitude != null))
                    .map((d) => [d.latitude!, d.longitude!]),
                  false
                )}
                fill="none"
                stroke="#E1674C"
                strokeWidth={3 / Math.sqrt(zoom)}
                strokeDasharray="6 5"
                strokeLinecap="round"
              />
            )}

            {/* 3. Planner Mode Day Paths (Animated with directional flow & moving travel dot) */}
            {mode === 'planner' &&
              plannerPaths.map((dayGroup) => {
                const routePathD =
                  dayGroup.items.length >= 2
                    ? coordsToSmoothPath(
                        dayGroup.items.map((x) => [x.dest.latitude!, x.dest.longitude!]),
                        false
                      )
                    : '';
                const routePathId = `planner_route_${dayGroup.dayNum}_${svgUid}`;
                const motionDur = `${Math.max(4, dayGroup.items.length * 2.2)}s`;

                return (
                  <g key={dayGroup.dayNum}>
                    {dayGroup.items.length >= 2 && (
                      <>
                        {/* Soft white halo casing for contrast over island topography */}
                        <path
                          d={routePathD}
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth={6.5 / Math.sqrt(zoom)}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          opacity={0.85}
                        />
                        {/* Solid day color path */}
                        <path
                          id={routePathId}
                          d={routePathD}
                          fill="none"
                          stroke={dayGroup.color}
                          strokeWidth={3.6 / Math.sqrt(zoom)}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        {/* Flowing directional dashes */}
                        <path
                          d={routePathD}
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth={1.6 / Math.sqrt(zoom)}
                          strokeDasharray={`${5 / Math.sqrt(zoom)} ${11 / Math.sqrt(zoom)}`}
                          strokeLinecap="round"
                          opacity={0.9}
                        >
                          <animate
                            attributeName="stroke-dashoffset"
                            values={`${32 / Math.sqrt(zoom)};0`}
                            dur="2s"
                            repeatCount="indefinite"
                          />
                        </path>
                        {/* Moving traveler pulse marker */}
                        <circle
                          r={5 / Math.sqrt(zoom)}
                          fill="#FFFFFF"
                          stroke={dayGroup.color}
                          strokeWidth={2 / Math.sqrt(zoom)}
                          pointerEvents="none"
                        >
                          <animateMotion dur={motionDur} repeatCount="indefinite">
                            <mpath href={`#${routePathId}`} />
                          </animateMotion>
                        </circle>
                      </>
                    )}
                  {dayGroup.items.map((x, idx) => {
                    const [cx, cy] = projectGeo(x.dest.latitude!, x.dest.longitude!);
                    const r = 13 / Math.sqrt(zoom);
                    const prev = idx > 0 ? dayGroup.items[idx - 1].dest : null;
                    const legDist =
                      prev && prev.latitude != null && prev.longitude != null
                        ? estimateRoadDistanceKm(
                            prev.latitude,
                            prev.longitude,
                            x.dest.latitude!,
                            x.dest.longitude!,
                            prev.region === 'an_thoi' || x.dest.region === 'an_thoi'
                          )
                        : null;
                    return (
                      <g
                        key={x.item.uid}
                        data-map-interactive="true"
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectDestination?.(x.dest);
                        }}
                        onMouseEnter={() =>
                          setHoveredLabel(
                            `${formatDayLabel(dayGroup.dayNum, lang, false)} · ${idx + 1}. ${x.dest.name} (${x.item.startTime})${
                              legDist != null ? ` · ~${formatKm(legDist, lang)}` : ''
                            }${x.item.transportFromPrev ? ` · ${x.item.transportFromPrev}` : ''}`
                          )
                        }
                        onMouseLeave={() => setHoveredLabel(null)}
                      >
                        <circle
                          cx={cx}
                          cy={cy}
                          r={r}
                          fill={dayGroup.color}
                          stroke="#FFFFFF"
                          strokeWidth={2.2 / Math.sqrt(zoom)}
                        />
                        <text
                          x={cx}
                          y={cy + 3.5 / Math.sqrt(zoom)}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize={10 / Math.sqrt(zoom)}
                          fontWeight="700"
                        >
                          {idx + 1}
                        </text>
                      </g>
                    );
                  })}
                </g>
                );
              })}

            {/* 4. Transit Stops Layer */}
            {mode !== 'planner' &&
              transitStops.map((stop) => {
                const isBus = stop.type === 'bus_stop' || stop.type === 'bus_station';
                const isHub = stop.type === 'airport' || stop.type === 'port';
                const isLrt = stop.type === 'lrt_station';
                const isTaxi = stop.type === 'taxi_hub';

                const visible =
                  (isBus && layers.busStops) ||
                  (isHub && layers.airportsPorts) ||
                  (isLrt && layers.lrtLine) ||
                  (isTaxi && layers.taxiHubs);

                if (!visible) return null;

                const [cx, cy] = projectGeo(stop.latitude, stop.longitude);
                const badgeColor =
                  stop.type === 'airport'
                    ? '#0F172A'
                    : stop.type === 'port'
                    ? '#24A4D3'
                    : stop.type === 'lrt_station'
                    ? '#AB69CE'
                    : stop.type === 'taxi_hub'
                    ? '#E1674C'
                    : '#42AE85';

                const isDashed = stop.operational_status !== 'operating';
                const r = (isHub || isLrt ? 11 : 7.5) / Math.sqrt(zoom);
                const labelChar =
                  stop.type === 'airport'
                    ? '✈'
                    : stop.type === 'port'
                    ? '⚓'
                    : stop.type === 'lrt_station'
                    ? 'L'
                    : stop.type === 'taxi_hub'
                    ? 'T'
                    : 'B';

                return (
                  <g
                    key={stop.id}
                    data-map-interactive="true"
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveStopInfo(stop);
                      onSelectTransitStop?.(stop);
                    }}
                    onMouseEnter={() => setHoveredLabel(stop.name)}
                    onMouseLeave={() => setHoveredLabel(null)}
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={r}
                      fill={isDashed ? '#FFFFFF' : badgeColor}
                      stroke={isDashed ? badgeColor : '#FFFFFF'}
                      strokeWidth={1.8 / Math.sqrt(zoom)}
                      strokeDasharray={isDashed ? '3 2' : undefined}
                    />
                    <text
                      x={cx}
                      y={cy + 3 / Math.sqrt(zoom)}
                      textAnchor="middle"
                      fill={isDashed ? badgeColor : '#FFFFFF'}
                      fontSize={(isHub ? 10 : 8) / Math.sqrt(zoom)}
                      fontWeight="700"
                    >
                      {labelChar}
                    </text>
                  </g>
                );
              })}

            {/* 5. Destination Pins Layer */}
            {mode !== 'planner' &&
              layers.destinations &&
              destinations.map((dest) => {
                if (dest.latitude == null || dest.longitude == null) return null;
                const [cx, cy] = projectGeo(dest.latitude, dest.longitude);
                const color = categoryColorMap[dest.category] || '#E1674C';
                const inSelectedRegion = selectedRegion === 'all' || dest.region === selectedRegion;
                const isSelected =
                  selectedDestinationId === dest.id ||
                  popupDest?.id === dest.id ||
                  routeCompareIds.includes(dest.id);
                const compareIndex = routeCompareIds.indexOf(dest.id);
                const r = (isSelected ? 12.5 : inSelectedRegion ? 9 : 7) / Math.sqrt(zoom);

                return (
                  <g
                    key={dest.id}
                    data-map-interactive="true"
                    className="cursor-pointer transition-opacity"
                    opacity={inSelectedRegion || isSelected ? 1 : 0.35}
                    onClick={(e) => {
                      e.stopPropagation();
                      setPopupDest(dest);
                    }}
                    onMouseEnter={() => setHoveredLabel(`${dest.name} (${regionNameMap[dest.region] || ''})`)}
                    onMouseLeave={() => setHoveredLabel(null)}
                  >
                    {isSelected && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={r + 5 / Math.sqrt(zoom)}
                        fill={color}
                        fillOpacity="0.22"
                      />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={r}
                      fill={compareIndex >= 0 ? '#0F172A' : color}
                      stroke="#FFFFFF"
                      strokeWidth={2.2 / Math.sqrt(zoom)}
                    />
                    {compareIndex >= 0 ? (
                      <text
                        x={cx}
                        y={cy + 3.5 / Math.sqrt(zoom)}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize={9 / Math.sqrt(zoom)}
                        fontWeight="700"
                      >
                        {compareIndex + 1}
                      </text>
                    ) : (
                      <circle cx={cx} cy={cy} r={2.6 / Math.sqrt(zoom)} fill="#FFFFFF" />
                    )}
                  </g>
                );
              })}
          </g>

          {/* Compass Rose (Top-Right of Map Canvas) */}
          <g transform={`translate(${SVG_W - 46}, 46)`}>
            <circle r="20" fill="#FFFFFF" fillOpacity="0.9" stroke="#CBD5E1" strokeWidth="1" />
            <polygon points="0,-13 4,0 0,-3 -4,0" fill="#E1674C" />
            <polygon points="0,13 4,0 0,3 -4,0" fill="#94A3B8" />
            <text
              y="-15"
              textAnchor="middle"
              fontSize="8"
              fontWeight="700"
              fill="#0F172A"
              dy="-1"
            >
              N
            </text>
          </g>
        </svg>

        {/* Zoom & Pan Controls (thumb-friendly on mobile) */}
        <div className="absolute bottom-3 right-3 z-10 flex flex-col bg-white/95 backdrop-blur-xs border border-slate-200 rounded-xl shadow-md overflow-hidden">
          <button
            type="button"
            onClick={() => handleZoomBy(0.35)}
            aria-label={t.map.zoomIn}
            className="w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center text-slate-700 hover:bg-slate-50 active:bg-slate-100 border-b border-slate-200 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleZoomBy(-0.35)}
            aria-label={t.map.zoomOut}
            className="w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center text-slate-700 hover:bg-slate-50 active:bg-slate-100 border-b border-slate-200 cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label={t.map.resetView}
            className="w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center text-slate-700 hover:bg-slate-50 active:bg-slate-100 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Simple Hover Tooltip (desktop) */}
        {hoveredLabel && !hoveredRegionId && (
          <div className="hidden sm:block absolute top-3 left-1/2 -translate-x-1/2 z-10 px-3 py-1.5 rounded-md bg-slate-900/90 text-white text-xs font-medium pointer-events-none whitespace-nowrap shadow-sm">
            {hoveredLabel}
          </div>
        )}

        {/* Subtle hint before first interaction in rich tooltip mode */}
        {enableRichRegionTooltips && !hoveredRegionId && !mobileRegionId && !popupDest && (
          <>
            <div className="hidden sm:block pointer-events-none absolute left-4 bottom-4 z-10 px-3 py-1.5 rounded-lg bg-white/92 backdrop-blur-xs border border-slate-200 shadow-xs text-[11px] font-medium text-slate-700">
              {t.map.hintDesktop}
            </div>
            <div className="sm:hidden pointer-events-none absolute left-3 bottom-3 max-w-[calc(100%-64px)] z-10 px-3 py-1.5 rounded-lg bg-white/92 backdrop-blur-xs border border-slate-200 shadow-xs text-[11px] font-medium text-slate-700">
              {t.map.hintMobile}
            </div>
          </>
        )}

        {/* Desktop Left-Side Auto-Dismiss Floating Tooltip Card */}
        {enableRichRegionTooltips &&
          !popupDest &&
          hoveredRegionId &&
          (() => {
            const regIndex = categories.regions.findIndex((r) => r.id === hoveredRegionId);
            const reg = categories.regions[regIndex];
            if (!reg) return null;
            const regDests = destinations.filter((d) => d.region === reg.id);
            const regRoutes = getRoutesForRegion(reg.id, transitRoutes);
            const isZoomedIntoThis = selectedRegion === reg.id;

            return (
              <div
                key={reg.id}
                onMouseEnter={() => {
                  pointerInsideCardRef.current = true;
                  cancelHideRegion();
                }}
                onMouseLeave={() => {
                  pointerInsideCardRef.current = false;
                  scheduleHideRegion();
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                className="hidden sm:flex animate-region-slide-up pointer-events-auto absolute left-4 bottom-4 z-30 w-[330px] max-h-[calc(100%-28px)] bg-white/98 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex-col"
              >
                <div className="relative h-24 bg-slate-900 shrink-0 overflow-hidden">
                  {regionImages?.[reg.id] && (
                    <EditorialImage
                      src={regionImages[reg.id]}
                      alt={reg.name}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />
                  <div className="absolute top-2.5 left-3 inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-950/55 text-white text-[10px] font-mono-data font-semibold">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: reg.color }}
                    />
                    <span>
                      {t.map.regionMeta(`0${regIndex + 1}`, regDests.length, regRoutes.length)}
                    </span>
                  </div>
                  <div className="absolute bottom-2 left-3.5 right-3.5 text-white">
                    <div className="text-[10.5px] text-white/85 truncate">{reg.subtitle}</div>
                    <h4 className="font-editorial text-lg font-semibold leading-tight mt-0.5">
                      {reg.name}
                    </h4>
                  </div>
                </div>

                <div className="p-3 space-y-2.5 overflow-y-auto flex-1">
                  <p className="text-[11.5px] text-slate-600 leading-relaxed">{reg.summary}</p>

                  {/* Public Transit Routes Connecting This Region */}
                  {regRoutes.length > 0 && (
                    <div className="rounded-xl border border-slate-200/90 bg-slate-50/80 p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-800">
                          <Bus className="w-3 h-3 text-[#42AE85]" />
                          <span>{t.map.routesThrough}</span>
                        </span>
                        {onNavigateTransport && (
                          <button
                            type="button"
                            onClick={onNavigateTransport}
                            className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-[#E1674C] hover:underline cursor-pointer"
                          >
                            <span>{t.map.transportLink}</span>
                            <ArrowRight className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {regRoutes.map((route) => {
                          const isActive = highlightedRouteId === route.id;
                          return (
                            <button
                              key={route.id}
                              type="button"
                              onClick={() => {
                                setHighlightedRouteId((prev) => (prev === route.id ? null : route.id));
                                setLayers((prev) => ({
                                  ...prev,
                                  busRoutes: route.type === 'bus' || route.type === 'cable_car' ? true : prev.busRoutes,
                                  lrtLine: route.type === 'lrt' ? true : prev.lrtLine,
                                  plannedLines: route.operational_status === 'planned' ? true : prev.plannedLines,
                                }));
                                onSelectTransitRoute?.(route);
                              }}
                              title={route.name}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-medium transition-colors cursor-pointer ${
                                isActive
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: route.color }}
                              />
                              <span>{route.code}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden max-h-[160px] overflow-y-auto">
                    {regDests.map((dest) => (
                      <div
                        key={dest.id}
                        className="px-3 py-1.5 flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectDestination?.(dest)}
                          className="min-w-0 flex-1 flex items-center justify-between gap-2 text-left cursor-pointer group/row"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 group-hover/row:text-[#E1674C] truncate">
                              {dest.name}
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono-data">
                              {dest.visit_duration}
                            </div>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover/row:text-[#E1674C] shrink-0 transition-colors" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="px-3.5 py-2 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-2 shrink-0">
                  {isZoomedIntoThis ? (
                    <button
                      type="button"
                      onClick={() => onSelectRegion?.('all')}
                      className="text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      {t.map.wholeIsland}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectRegion?.(reg.id)}
                      className="text-[11px] font-semibold text-slate-800 hover:text-[#E1674C] cursor-pointer"
                    >
                      {t.map.zoomRegion}
                    </button>
                  )}
                  <div className="flex items-center gap-3">
                    {onNavigateTransport && regRoutes.length === 0 && (
                      <button
                        type="button"
                        onClick={onNavigateTransport}
                        className="text-[11px] font-semibold text-slate-700 hover:text-[#E1674C] cursor-pointer"
                      >
                        {t.nav.transport}
                      </button>
                    )}
                    {onViewRegionDestinations && (
                      <button
                        type="button"
                        onClick={() => onViewRegionDestinations(reg.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E1674C] hover:underline cursor-pointer"
                      >
                        <span>{reg.name}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

        {/* Distance Visualization Info in Explore Mode */}
        {mode === 'explore' && routeCompareIds.length >= 2 && (
          <div className="absolute top-3 left-3 z-10 bg-white/95 border border-slate-200 rounded-lg px-3.5 py-2.5 shadow-sm max-w-[calc(100%-80px)] sm:max-w-xs">
            <div className="text-xs font-semibold text-slate-900">
              {t.map.simulateRoute(routeCompareIds.length)}
            </div>
            <div className="text-xs text-[#E1674C] font-semibold mt-0.5 font-mono-data">
              {t.map.estDistance(formatKm(compareDistanceKm, lang))}
            </div>
          </div>
        )}

        {/* Destination Click Popup Card (bottom-docked on mobile, top-left floating on desktop) */}
        {popupDest && mode !== 'planner' && (
          <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:bottom-auto sm:right-auto sm:top-3 sm:left-3 z-20 sm:w-72 bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden flex sm:block">
            <div className="relative w-28 sm:w-full h-auto sm:h-32 shrink-0 bg-slate-100">
              <EditorialImage src={popupDest.images[0]} alt={popupDest.name} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => setPopupDest(null)}
                aria-label={t.map.closePopup}
                className="hidden sm:flex absolute top-2 right-2 w-7 h-7 rounded-full bg-white/95 text-slate-800 items-center justify-center shadow cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-3 sm:p-3.5 space-y-1.5 sm:space-y-2 flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="text-[11px] text-slate-500 truncate">
                  {regionNameMap[popupDest.region]} · {popupDest.visit_duration}
                </div>
                <button
                  type="button"
                  onClick={() => setPopupDest(null)}
                  aria-label={t.map.closePopup}
                  className="sm:hidden -mt-1 -mr-1 w-8 h-8 rounded-full text-slate-500 hover:bg-slate-100 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <h4 className="font-editorial text-sm font-semibold text-slate-900 leading-snug line-clamp-1 sm:line-clamp-2">
                {popupDest.name}
              </h4>
              <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed hidden sm:block">
                {popupDest.short_summary}
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => onSelectDestination?.(popupDest)}
                  className="w-full min-h-[38px] sm:min-h-0 py-1.5 px-3 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                >
                  {t.map.viewDetail}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Active Stop Info Card in Transit or Integrated Overlay Mode */}
        {(mode === 'transit' || showTransitOverlay) && activeStopInfo && (
          <div className="absolute top-3 right-3 sm:right-14 z-20 w-[calc(100%-24px)] sm:w-76 bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 shadow-lg">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-medium text-slate-500">
                  {activeStopInfo.operational_status === 'operating'
                    ? t.map.stopOperating
                    : t.map.stopConstruction}
                </div>
                <h4 className="text-sm font-semibold text-slate-900 mt-0.5">{activeStopInfo.name}</h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveStopInfo(null)}
                className="text-xs text-slate-400 hover:text-slate-700 px-1.5 py-0.5 cursor-pointer"
              >
                {t.nav.close}
              </button>
            </div>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">{activeStopInfo.notes}</p>
            {activeStopInfo.route_ids.length > 0 && (
              <div className="mt-3 pt-2.5 border-t border-slate-100">
                <div className="text-[11px] font-medium text-slate-500 mb-1">{t.map.routesPassing}</div>
                <div className="flex flex-wrap gap-1.5">
                  {activeStopInfo.route_ids.map((rid) => {
                    const r = transitRoutes.find((item) => item.id === rid);
                    if (!r) return null;
                    return (
                      <button
                        key={rid}
                        type="button"
                        onClick={() => setHighlightedRouteId(r.id)}
                        className="text-xs font-medium px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
                      >
                        {r.code}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {activeStopInfo.accessible_destination_ids.length > 0 && (
              <div className="mt-2.5 pt-2.5 border-t border-slate-100">
                <div className="text-[11px] font-medium text-slate-500 mb-1">{t.map.nearbyStopsDest}</div>
                <div className="flex flex-wrap gap-1.5">
                  {activeStopInfo.accessible_destination_ids.map((did) => {
                    const d = destinations.find((item) => item.id === did);
                    if (!d) return null;
                    return (
                      <button
                        key={did}
                        type="button"
                        onClick={() => onSelectDestination?.(d)}
                        className="text-xs text-[#E1674C] hover:underline font-medium cursor-pointer"
                      >
                        {d.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Highlighted Route Banner */}
        {(mode === 'transit' || showTransitOverlay) && activeRoute && (
          <div className="absolute top-3 left-3 sm:top-auto sm:bottom-3 sm:left-3 z-20 max-w-[calc(100%-24px)] sm:max-w-sm bg-white border border-slate-200 rounded-xl p-3.5 shadow-md">
            <div className="flex items-start justify-between gap-2">
              <div className="text-xs font-semibold text-slate-900">{activeRoute.name}</div>
              <button
                type="button"
                onClick={() => setHighlightedRouteId(null)}
                className="text-xs text-slate-500 hover:text-slate-900 shrink-0 cursor-pointer"
              >
                {t.map.deselect}
              </button>
            </div>
            <div className="text-xs text-slate-600 mt-1">
              {activeRoute.operational_status === 'operating'
                ? t.map.routeOperating(activeRoute.fare || t.map.updating)
                : activeRoute.operational_status === 'under_construction'
                ? t.map.routeConstruction
                : t.map.routePlanned}
            </div>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{activeRoute.description}</p>
          </div>
        )}
      </div>

      {/* Mobile Docked Region Info Card (appears cleanly beneath map without covering the island) */}
      {enableRichRegionTooltips &&
        !popupDest &&
        mobileRegionId &&
        (() => {
          const regIndex = categories.regions.findIndex((r) => r.id === mobileRegionId);
          const reg = categories.regions[regIndex];
          if (!reg) return null;
          const regDests = destinations.filter((d) => d.region === reg.id);
          const isZoomedIntoThis = selectedRegion === reg.id;

          return (
            <div
              key={`mobile-${reg.id}`}
              className="sm:hidden animate-region-slide-up border-t border-slate-200 bg-white overflow-hidden"
            >
              <div className="relative h-24 bg-slate-900 overflow-hidden">
                {regionImages?.[reg.id] && (
                  <EditorialImage
                    src={regionImages[reg.id]}
                    alt={reg.name}
                    className="w-full h-full object-cover"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
                <button
                  type="button"
                  onClick={() => setMobileRegionId(null)}
                  aria-label={t.map.closePopup}
                  className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-white/95 text-slate-800 flex items-center justify-center shadow cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="absolute top-2.5 left-3 inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-950/60 text-white text-[10px] font-mono-data font-semibold">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: reg.color }}
                  />
                  <span>
                    {t.map.regionMeta(`0${regIndex + 1}`, regDests.length)}
                  </span>
                </div>
                <div className="absolute bottom-2 left-3.5 right-12 text-white">
                  <div className="text-[10.5px] text-white/85 truncate">{reg.subtitle}</div>
                  <h4 className="font-editorial text-lg font-semibold leading-tight mt-0.5">
                    {reg.name}
                  </h4>
                </div>
              </div>

              <div className="p-3.5 space-y-2.5">
                <p className="text-xs text-slate-600 leading-relaxed">{reg.summary}</p>

                {/* Public Transit Routes Connecting This Region (Mobile) */}
                {(() => {
                  const regRoutes = getRoutesForRegion(reg.id, transitRoutes);
                  if (regRoutes.length === 0) return null;
                  return (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-800">
                          <Bus className="w-3.5 h-3.5 text-[#42AE85]" />
                          <span>{t.map.routesThrough}</span>
                        </span>
                        {onNavigateTransport && (
                          <button
                            type="button"
                            onClick={onNavigateTransport}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E1674C] cursor-pointer"
                          >
                            <span>{t.map.transportLink}</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {regRoutes.map((route) => {
                          const isActive = highlightedRouteId === route.id;
                          return (
                            <button
                              key={route.id}
                              type="button"
                              onClick={() => {
                                setHighlightedRouteId((prev) => (prev === route.id ? null : route.id));
                                setLayers((prev) => ({
                                  ...prev,
                                  busRoutes: route.type === 'bus' || route.type === 'cable_car' ? true : prev.busRoutes,
                                  lrtLine: route.type === 'lrt' ? true : prev.lrtLine,
                                  plannedLines: route.operational_status === 'planned' ? true : prev.plannedLines,
                                }));
                                onSelectTransitRoute?.(route);
                              }}
                              className={`min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer ${
                                isActive
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-white text-slate-700 border-slate-200'
                              }`}
                            >
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: route.color }}
                              />
                              <span>{route.code}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden max-h-52 overflow-y-auto">
                  {regDests.map((dest) => (
                    <div
                      key={dest.id}
                      className="px-3 py-2.5 flex items-center justify-between gap-2 active:bg-slate-50"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectDestination?.(dest)}
                        className="min-w-0 flex-1 flex items-center justify-between gap-2 text-left min-h-[38px] cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {dest.name}
                          </div>
                          <div className="text-[10.5px] text-slate-500 font-mono-data">
                            {dest.visit_duration}
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="px-3.5 py-2.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-2">
                {isZoomedIntoThis ? (
                  <button
                    type="button"
                    onClick={() => onSelectRegion?.('all')}
                    className="min-h-[38px] px-2 text-xs font-medium text-slate-600 cursor-pointer"
                  >
                    {t.map.wholeIsland}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectRegion?.(reg.id)}
                    className="min-h-[38px] px-2 text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    {t.map.zoomRegion}
                  </button>
                )}
                {onViewRegionDestinations && (
                  <button
                    type="button"
                    onClick={() => onViewRegionDestinations(reg.id)}
                    className="min-h-[38px] inline-flex items-center gap-1 px-3 rounded-md bg-[#E1674C] text-white text-xs font-semibold cursor-pointer"
                  >
                    <span>{reg.name}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })()}

      {/* Clean Legend Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-600">
        {mode === 'transit' ? (
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-5 h-0.5 bg-[#42AE85] inline-block" />
              {t.map.legendOperating}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-5 border-t-2 border-dashed border-[#AB69CE] inline-block" />
              {t.map.legendConstruction}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-5 border-t-2 border-dotted border-slate-500 inline-block" />
              {t.map.legendPlanned}
            </span>
          </div>
        ) : mode === 'planner' ? (
          <div className="flex flex-wrap items-center gap-4">
            {plannerPaths.map((dg) => (
              <span key={dg.dayNum} className="inline-flex items-center gap-1.5">
                <span
                  className="w-4 h-1 rounded-full inline-block"
                  style={{ backgroundColor: dg.color }}
                />
                <span className="font-medium text-slate-800">
                  {formatDayLabel(dg.dayNum, lang)} ({formatStopsCount(dg.items.length, lang)})
                </span>
              </span>
            ))}
            <span className="text-[11px] text-slate-500">
              {t.map.motionNote}
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {categories.destination_categories.slice(0, 5).map((c) => (
              <span key={c.id} className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: c.color }} />
                <span>{c.name}</span>
              </span>
            ))}
            {showTransitOverlay && (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-0.5 bg-[#42AE85] inline-block" />
                  <span>{t.map.transitBusCable}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 border-t-2 border-dashed border-[#AB69CE] inline-block" />
                  <span>LRT (2027)</span>
                </span>
              </>
            )}
          </div>
        )}
        <span className="text-[11px] text-slate-500">
          {t.map.dragHint}
        </span>
      </div>
    </div>
  );
};
