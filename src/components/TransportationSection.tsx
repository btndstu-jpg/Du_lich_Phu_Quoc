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
import { useI18n } from '@/src/i18n/context';
import {
  formatKm,
  formatMinutes,
  formatVnd,
  formatVndRange,
  localizeRecBadge,
  localizeRecGuidance,
  localizeRecModeName,
  localizeRecRouteName,
  stripVietnameseDiacritics,
} from '@/src/i18n/format';
import { recommendTransit, type TransitRecommendationItem } from '@/src/utils/geo';
import type { Language } from '@/src/types/travel';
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

function localizeStopNote(raw: string | null, lang: Language): string | null {
  if (!raw || lang === 'vi') return raw;
  const low = raw.toLowerCase();
  if (low.includes('ga ánh dương')) {
    return {
      en: 'Anh Duong Station – Sunset Town (An Thoi)',
      zh: '阳光站 – 日落小镇（安泰）',
      fr: 'Station Anh Duong – Sunset Town (An Thoi)',
      ru: 'Станция Аньзыонг – Сансет-Таун (Антхой)',
      es: 'Estación Anh Duong – Sunset Town (An Thoi)',
      ko: '아인즈엉역 – 선셋 타운 (안터이)',
    }[lang];
  }
  if (low.includes('cảng an thới')) {
    return {
      en: 'An Thoi Port (South Island)',
      zh: '安泰港（南岛）',
      fr: 'Port d’An Thoi (Sud de l’île)',
      ru: 'Порт Антхой (Южный остров)',
      es: 'Puerto de An Thoi (Sur de la isla)',
      ko: '안터이항 (남부)',
    }[lang];
  }
  if (low.includes('ga lrt sân bay')) {
    return {
      en: 'Airport LRT Station ↔ APEC Blvd Station (under construction)',
      zh: '机场轻轨站 ↔ APEC 大道站（在建）',
      fr: 'Station LRT Aéroport ↔ Station Bd APEC (en construction)',
      ru: 'Станция ЛРТ Аэропорт ↔ Пр. APEC (строится)',
      es: 'Estación LRT Aeropuerto ↔ Av. APEC (en construcción)',
      ko: '공항 LRT역 ↔ APEC 대로역 (공사 중)',
    }[lang];
  }
  if (low.includes('nhận xe tại dương đông')) {
    return {
      en: 'Pickup in Duong Dong or hotel delivery',
      zh: '阳东镇取车或送车至酒店',
      fr: 'Retrait à Duong Dong ou livraison à l’hôtel',
      ru: 'Выдача в Зыонгдонге или доставка в отель',
      es: 'Recogida en Duong Dong o entrega en el hotel',
      ko: '즈엉동 수령 또는 호텔 배달',
    }[lang];
  }
  if (low.includes('giao xe hoặc đón tại sân bay')) {
    return {
      en: 'Pickup at Airport or hotel lobby',
      zh: '机场或酒店大堂取车/接送',
      fr: 'Prise en charge à l’aéroport ou à l’hôtel',
      ru: 'Подача в аэропорт или к отелю',
      es: 'Recogida en aeropuerto o recepción del hotel',
      ko: '공항 또는 호텔 로비 픽업/인도',
    }[lang];
  }
  if (low.startsWith('đón trực tiếp tại ')) {
    const place = raw.replace(/^Đón trực tiếp tại\s+/i, '');
    return {
      en: `Direct pickup at ${place}`,
      zh: `${place} 直接接送`,
      fr: `Prise en charge directe à ${place}`,
      ru: `Подача напрямую: ${place}`,
      es: `Recogida directa en ${place}`,
      ko: `${place} 직접 픽업`,
    }[lang];
  }
  const distMatch = raw.match(/^(.*)\(cách điểm đến ~([\d.,]+)\s*km\)$/i);
  if (distMatch) {
    const km = Number(distMatch[2].replace(',', '.'));
    const kmStr = formatKm(km, lang);
    const base = distMatch[1].trim();
    return {
      en: `${base} (~${kmStr} away)`,
      zh: `${base}（距目的地约 ${kmStr}）`,
      fr: `${base} (~${kmStr})`,
      ru: `${base} (~${kmStr})`,
      es: `${base} (~${kmStr})`,
      ko: `${base} (약 ${kmStr})`,
    }[lang];
  }
  return stripVietnameseDiacritics(raw);
}

function localizeTravelTimeNote(item: TransitRecommendationItem, lang: Language): string {
  if (lang === 'vi') return item.travelTimeNote;
  const min = item.estimatedMinutes;
  if (item.modeId === 'trans_lrt') {
    return {
      en: `~${formatMinutes(20, lang)} projected (design speed 70–100 km/h)`,
      zh: `预计约 ${formatMinutes(20, lang)}（设计时速 70–100 公里）`,
      fr: `~${formatMinutes(20, lang)} estimé (vitesse 70–100 km/h)`,
      ru: `~${formatMinutes(20, lang)} (проектная скорость 70–100 км/ч)`,
      es: `~${formatMinutes(20, lang)} previsto (velocidad 70–100 km/h)`,
      ko: `예상 약 ${formatMinutes(20, lang)} (설계 시속 70~100km)`,
    }[lang];
  }
  if (item.modeId === 'trans_vinbus') {
    if (item.transfers > 0) {
      return {
        en: `~${formatMinutes(min, lang)} (depends on VinBus transfer wait)`,
        zh: `约 ${formatMinutes(min, lang)}（视 VinBus 应用换乘等待时间而定）`,
        fr: `~${formatMinutes(min, lang)} (selon correspondance VinBus)`,
        ru: `~${formatMinutes(min, lang)} (зависит от пересадки в VinBus)`,
        es: `~${formatMinutes(min, lang)} (según transbordo VinBus)`,
        ko: `약 ${formatMinutes(min, lang)} (VinBus 앱 환승 대기시간 변동)`,
      }[lang];
    }
    const low = (item.distanceKm ?? 0) < 8 ? 15 : Math.max(25, min - 8);
    const high = (item.distanceKm ?? 0) < 8 ? 25 : min + 10;
    return {
      en: `~${low}–${high} min (depends on stops & traffic)`,
      zh: `约 ${low}–${high} 分钟（视经停与路况）`,
      fr: `~${low}–${high} min (selon arrêts et trafic)`,
      ru: `~${low}–${high} мин (зависит от остановок и трафика)`,
      es: `~${low}–${high} min (según paradas y tráfico)`,
      ko: `약 ${low}~${high}분 (정류장 및 교통 상황 변동)`,
    }[lang];
  }
  if (item.modeId === 'trans_boat_ferry' && item.routeNames[0]?.toLowerCase().includes('cáp treo')) {
    return {
      en: `~${formatMinutes(min, lang)} (road to An Thoi + ~15–20 min cable car)`,
      zh: `约 ${formatMinutes(min, lang)}（陆路至安泰 + 约15–20分钟缆车）`,
      fr: `~${formatMinutes(min, lang)} (route vers An Thoi + ~15–20 min téléphérique)`,
      ru: `~${formatMinutes(min, lang)} (дорога до Антхоя + ~15–20 мин канатка)`,
      es: `~${formatMinutes(min, lang)} (carretera a An Thoi + ~15–20 min teleférico)`,
      ko: `약 ${formatMinutes(min, lang)} (안터이 도로 이동 + 케이블카 15~20분)`,
    }[lang];
  }
  if (item.modeId === 'trans_boat_ferry') {
    return {
      en: `~${formatMinutes(min, lang)}+ (depends on speedboat schedule & sea)`,
      zh: `约 ${formatMinutes(min, lang)} 以上（视快艇排班与海况）`,
      fr: `~${formatMinutes(min, lang)}+ (selon horaires et état de la mer)`,
      ru: `~${formatMinutes(min, lang)}+ (зависит от расписания и погоды на море)`,
      es: `~${formatMinutes(min, lang)}+ (según horario de lancha y oleaje)`,
      ko: `약 ${formatMinutes(min, lang)} 이상 (보트 일정 및 해상 기상 변동)`,
    }[lang];
  }
  if (item.modeId === 'trans_taxi') {
    return {
      en: `~${min}–${min + 8} min (est.)`,
      zh: `约 ${min}–${min + 8} 分钟（参考）`,
      fr: `~${min}–${min + 8} min (estimé)`,
      ru: `~${min}–${min + 8} мин (оценка)`,
      es: `~${min}–${min + 8} min (estimado)`,
      ko: `약 ${min}~${min + 8}분 (예상)`,
    }[lang];
  }
  if (item.modeId === 'trans_motorbike') {
    return {
      en: `~${formatMinutes(min, lang)}${(item.distanceKm ?? 0) > 25 ? ' (long ride—plan a rest stop)' : ''}`,
      zh: `约 ${formatMinutes(min, lang)}${(item.distanceKm ?? 0) > 25 ? '（路程较长，建议分段休息）' : ''}`,
      fr: `~${formatMinutes(min, lang)}${(item.distanceKm ?? 0) > 25 ? ' (long trajet, prévoir une pause)' : ''}`,
      ru: `~${formatMinutes(min, lang)}${(item.distanceKm ?? 0) > 25 ? ' (дальняя дорога, лучше с остановками)' : ''}`,
      es: `~${formatMinutes(min, lang)}${(item.distanceKm ?? 0) > 25 ? ' (trayecto largo, conviene descansar)' : ''}`,
      ko: `약 ${formatMinutes(min, lang)}${(item.distanceKm ?? 0) > 25 ? ' (장거리 구간, 중간 휴식 권장)' : ''}`,
    }[lang];
  }
  if (item.modeId === 'trans_self_drive_car') {
    return {
      en: `~${min}–${min + 7} min (smooth, direct ride)`,
      zh: `约 ${min}–${min + 7} 分钟（平稳直达）`,
      fr: `~${min}–${min + 7} min (trajet confortable)`,
      ru: `~${min}–${min + 7} мин (плавно, без лишних остановок)`,
      es: `~${min}–${min + 7} min (trayecto cómodo y directo)`,
      ko: `약 ${min}~${min + 7}분 (쾌적한 직통 이동)`,
    }[lang];
  }
  return `~${formatMinutes(min, lang)}`;
}

function localizeCostEstimate(item: TransitRecommendationItem, lang: Language): string {
  if (lang === 'vi') return item.costEstimate;
  const low = item.costEstimate.toLowerCase();
  if (item.modeId === 'trans_vinbus') {
    if (low.includes('miễn phí (nội khu')) {
      return {
        en: 'Free (Vinpearl internal shuttle)',
        zh: '免费（珍珠景区内接驳）',
        fr: 'Gratuit (navette interne Vinpearl)',
        ru: 'Бесплатно (шаттл Vinpearl)',
        es: 'Gratis (lanzadera interna Vinpearl)',
        ko: '무료 (빈펄 내부 셔틀)',
      }[lang];
    }
    if (low.includes('+ miễn phí')) {
      return {
        en: `${formatVnd(50000, lang)}/ride + free Vinpearl shuttle`,
        zh: `${formatVnd(50000, lang)}/次 + 景区内免费`,
        fr: `${formatVnd(50000, lang)}/trajet + navette gratuite`,
        ru: `${formatVnd(50000, lang)} + бесплатный шаттл`,
        es: `${formatVnd(50000, lang)}/viaje + lanzadera gratis`,
        ko: `${formatVnd(50000, lang)}/회 + 내부 무료 셔틀`,
      }[lang];
    }
    if (item.transfers > 0) {
      return `${formatVndRange(50000, 100000, lang)}`;
    }
    return {
      en: `${formatVnd(50000, lang)}/ride (VinBus reference)`,
      zh: `${formatVnd(50000, lang)}/次（VinBus 参考）`,
      fr: `${formatVnd(50000, lang)}/trajet (tarif indicatif VinBus)`,
      ru: `${formatVnd(50000, lang)}/поездка (ориентир VinBus)`,
      es: `${formatVnd(50000, lang)}/viaje (referencia VinBus)`,
      ko: `${formatVnd(50000, lang)}/회 (빈버스 기준)`,
    }[lang];
  }
  if (item.modeId === 'trans_taxi') {
    const nums = item.costEstimate.match(/\d{1,3}(?:\.\d{3})+/g);
    if (nums && nums.length >= 2) {
      const a = Number(nums[0].replace(/\./g, ''));
      const b = Number(nums[1].replace(/\./g, ''));
      return {
        en: `${formatVndRange(a, b, lang)} (Xanh SM VF5/e34 ref.)`,
        zh: `${formatVndRange(a, b, lang)}（Xanh SM 电动出租车参考）`,
        fr: `${formatVndRange(a, b, lang)} (réf. taxi Xanh SM)`,
        ru: `${formatVndRange(a, b, lang)} (ориентир Xanh SM)`,
        es: `${formatVndRange(a, b, lang)} (ref. taxi Xanh SM)`,
        ko: `${formatVndRange(a, b, lang)} (Xanh SM 기준 참고)`,
      }[lang];
    }
  }
  if (item.modeId === 'trans_boat_ferry' && low.includes('cáp treo')) {
    return {
      en: 'Seasonal cable car ticket + taxi to Anh Duong Station',
      zh: '按季公布的缆车票 + 至阳光站出租车费',
      fr: 'Billet de téléphérique saisonnier + taxi vers Anh Duong',
      ru: 'Сезонный билет на канатку + такси до ст. Аньзыонг',
      es: 'Boleto de teleférico según temporada + taxi a Anh Duong',
      ko: '시즌별 케이블카 요금 + 아인즈엉역 택시비',
    }[lang];
  }
  if (item.modeId === 'trans_boat_ferry') {
    return {
      en: 'Private speedboat or shared tour (seasonal rate)',
      zh: '包艇或拼团快艇（按季更新价格）',
      fr: 'Hors-bord privé ou excursion groupée (tarif saisonnier)',
      ru: 'Индивидуальный катер или сборный тур (по сезону)',
      es: 'Lancha privada o tour compartido (tarifa de temporada)',
      ko: '단독 보트 또는 조인 투어 (시즌별 요금)',
    }[lang];
  }
  if (item.modeId === 'trans_motorbike') {
    return {
      en: 'Daily rental varies by model & shop',
      zh: '按天租赁，价格因车型与车行而异',
      fr: 'Location à la journée selon modèle et agence',
      ru: 'Посуточная аренда (зависит от модели и проката)',
      es: 'Alquiler diario según modelo y tienda',
      ko: '차종·업체별 일일 대여 요금 상이',
    }[lang];
  }
  if (item.modeId === 'trans_self_drive_car') {
    return {
      en: 'Daily/trip rate varies by vehicle class',
      zh: '按天或按程计费，视车型而定',
      fr: 'Tarif jour/trajet selon catégorie de véhicule',
      ru: 'Аренда по дням/поездкам (зависит от класса авто)',
      es: 'Tarifa por día/viaje según tipo de vehículo',
      ko: '차량 등급별 일일/구간 요금 상이',
    }[lang];
  }
  if (item.modeId === 'trans_lrt') {
    return {
      en: 'Fare TBA — under construction for APEC 2027',
      zh: '票价待公布 — 为 2027 年 APEC 建设中',
      fr: 'Tarif non communiqué — chantier APEC 2027',
      ru: 'Тариф не объявлен — строится к АТЭС-2027',
      es: 'Tarifa por anunciar — en obra para APEC 2027',
      ko: '요금 미정 — APEC 2027 대비 공사 중',
    }[lang];
  }
  return stripVietnameseDiacritics(item.costEstimate);
}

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
  const { lang, t } = useI18n();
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
          <CheckCircle2 className="w-3.5 h-3.5" /> {t.transport.statusOperating}
        </span>
      );
    }
    if (status === 'under_construction') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#AB69CE]">
          <AlertTriangle className="w-3.5 h-3.5" /> {t.transport.statusConstruction}
        </span>
      );
    }
    return <span className="text-xs font-medium text-slate-500">{t.transport.statusPlanned}</span>;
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
          {t.transport.eyebrow}
        </div>
        <h2 className="text-3xl md:text-4xl font-semibold text-slate-900 tracking-tight">
          {t.transport.title}
        </h2>
        <p className="text-sm text-slate-600 mt-2 max-w-3xl">
          {t.transport.subtitle}
        </p>
      </div>

      {/* A. 8 BASIC TRANSPORT GROUPS – 3D Elevated Selector + Inline Full Details */}
      <section className="space-y-6">
        <div>
          <h3 className="text-2xl font-semibold text-slate-900">
            {t.transport.groupsTitle}
          </h3>
          <p className="text-sm text-slate-600 mt-1">
            {t.transport.groupsSubtitle}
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
            const shortLabel = t.transport.shortGroupLabels[mode.group] || mode.name;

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
                      {operating ? t.transport.statusShortOperating : t.transport.statusShortPlanned}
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
                  <div className="font-semibold text-slate-900">{t.transport.coverageArea}</div>
                  <div className="text-slate-600 mt-1 leading-relaxed">
                    {activeMode.coverage_area}
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-slate-900">{t.transport.pickupDropoff}</div>
                  <div className="text-slate-600 mt-1 leading-relaxed">
                    {activeMode.pickup_dropoff}
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-slate-900">{t.transport.fareReference}</div>
                  <div className="text-slate-600 mt-1 leading-relaxed">
                    {activeMode.fare_reference || t.transport.updating}
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-slate-900">{t.transport.operatingHours}</div>
                  <div className="text-slate-600 mt-1 leading-relaxed">
                    {activeMode.operating_hours}
                  </div>
                </div>
              </div>

              {/* Routes or Coverage Areas + Integrated Public Transit / Infrastructure Routes */}
              <div className="space-y-4">
                <div>
                  <h5 className="text-sm font-semibold text-slate-900 mb-2">
                    {t.transport.routesOrAreas}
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
                      {t.transport.relatedRoutesHeading(activeTransitRoutes.length)}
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
                                {t.transport.frequencyLabel} {route.frequency}
                              </div>
                            )}
                          </div>
                          <div className="text-left md:text-right shrink-0 space-y-0.5 font-mono-data text-slate-700 md:max-w-[200px]">
                            <div className="font-medium">{route.fare || t.transport.updating}</div>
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
                  <div className="font-semibold text-[#2d8563]">{t.transport.prosLabel}</div>
                  {activeMode.pros.map((p, i) => (
                    <div key={i} className="text-slate-700 leading-relaxed">
                      + {p}
                    </div>
                  ))}
                </div>
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-1.5">
                  <div className="font-semibold text-[#E1674C]">{t.transport.consLabel}</div>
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
                  <div className="font-semibold text-slate-900">{t.transport.suitableForLabel}</div>
                  <div className="text-slate-600 leading-relaxed">
                    {activeMode.suitable_for.join(' · ')}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="font-semibold text-slate-900">{t.transport.usageGuideLabel}</div>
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
                {t.transport.sourcesLabel} {activeMode.source_urls.join(' · ')} ({t.transport.updatedLabel}{' '}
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
              <span>{t.transport.recommenderTitle}</span>
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              {t.transport.recommenderSubtitle}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-lg border border-slate-200">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t.transport.originLabel}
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
              {t.transport.destinationLabel}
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
              <span>{t.transport.select2To4}</span>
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
                {t.transport.deselectAll}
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
                      {localizeRecModeName(rec, lang)}
                    </div>
                    <div
                      className="text-[11px] font-medium mt-0.5 truncate"
                      style={{ color: rec.color }}
                    >
                      {localizeRecBadge(rec.badge, lang)}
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
                ? t.transport.promptTitle0
                : t.transport.promptTitle1(localizeRecModeName(selectedCompareItems[0], lang))}
            </div>
            <p className="text-xs text-slate-500">
              {selectedCompareItems.length === 0
                ? t.transport.promptDesc0
                : t.transport.promptDesc1}
            </p>
          </div>
        ) : (
          <div className="space-y-5 animate-region-slide-up">
            {/* Real-time Proportional Animated Motion Graph */}
            <TransportMotionRaceGraph
              items={selectedCompareItems}
              originName={
                originOptions.find((o) => o.id === originId)?.name || t.transport.defaultOrigin
              }
              destinationName={
                destinations.find((d) => d.id === destId)?.name || t.transport.defaultDest
              }
            />

            {/* Full Side-by-Side Detail Comparison Table */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] bg-white rounded-xl border border-slate-200 text-xs overflow-hidden border-separate border-spacing-0">
                <thead>
                  <tr className="bg-slate-100/80">
                    <th className="text-left font-semibold text-slate-600 px-4 py-3 border-b border-slate-200 w-[150px]">
                      {t.transport.compareHeader}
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
                          <span>{localizeRecModeName(item, lang)}</span>
                        </div>
                        <div
                          className="text-[11px] font-medium mt-0.5"
                          style={{ color: item.color }}
                        >
                          {localizeRecBadge(item.badge, lang)}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-700">
                      {t.transport.rowStatus}
                    </td>
                    {selectedCompareItems.map((item) => (
                      <td
                        key={item.compareKey}
                        className="px-4 py-2.5 border-l border-slate-100"
                      >
                        {item.availableNow ? (
                          <span className="text-[#2d8563] font-medium">
                            {t.transport.availableNow}
                          </span>
                        ) : (
                          <span className="text-[#AB69CE] font-medium">
                            {t.transport.notOperating2027}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-700">{t.transport.rowDistance}</td>
                    {selectedCompareItems.map((item) => (
                      <td
                        key={item.compareKey}
                        className="px-4 py-2.5 border-l border-slate-100 font-mono-data text-slate-800"
                      >
                        {item.distanceKm != null
                          ? `~${formatKm(item.distanceKm, lang)}`
                          : t.transport.variesByRoute}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-700">
                      {t.transport.rowRoute}
                    </td>
                    {selectedCompareItems.map((item) => (
                      <td
                        key={item.compareKey}
                        className="px-4 py-2.5 border-l border-slate-100 text-slate-700"
                      >
                        {item.routeNames.map((rn) => localizeRecRouteName(rn, lang)).join(', ')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-700">
                      {t.transport.rowStop}
                    </td>
                    {selectedCompareItems.map((item) => (
                      <td
                        key={item.compareKey}
                        className="px-4 py-2.5 border-l border-slate-100 text-slate-700"
                      >
                        {localizeStopNote(item.nearestStopName, lang) || t.transport.flexiblePickup}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-700">
                      {t.transport.rowEstTime}
                    </td>
                    {selectedCompareItems.map((item) => (
                      <td
                        key={item.compareKey}
                        className="px-4 py-2.5 border-l border-slate-100 text-slate-700"
                      >
                        {localizeTravelTimeNote(item, lang)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-700">
                      {t.transport.rowEstCost}
                    </td>
                    {selectedCompareItems.map((item) => (
                      <td
                        key={item.compareKey}
                        className="px-4 py-2.5 border-l border-slate-100 text-slate-800 font-medium"
                      >
                        {localizeCostEstimate(item, lang)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-700">
                      {t.transport.rowTransfers}
                    </td>
                    {selectedCompareItems.map((item) => (
                      <td
                        key={item.compareKey}
                        className="px-4 py-2.5 border-l border-slate-100 text-slate-700"
                      >
                        {item.transfers === 0
                          ? t.transport.directZero
                          : t.transport.transfersCount(item.transfers)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-700 align-top">
                      {t.transport.rowGuidance}
                    </td>
                    {selectedCompareItems.map((item) => (
                      <td
                        key={item.compareKey}
                        className="px-4 py-2.5 border-l border-slate-100 text-slate-600 leading-relaxed"
                      >
                        {localizeRecGuidance(item, lang)}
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
