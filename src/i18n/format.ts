import type { Language } from '@/src/types/travel';
import { LANGUAGE_OPTIONS } from './types';

export function getIntlLocale(lang: Language): string {
  return LANGUAGE_OPTIONS.find((l) => l.code === lang)?.intlLocale || 'vi-VN';
}

/**
 * Removes Vietnamese diacritics from proper nouns for foreign-language editions
 * (Latin scripts retain ASCII base characters; e.g. "Phú Quốc" -> "Phu Quoc", "Đảo Ngọc" -> "Dao Ngoc").
 */
export function stripVietnameseDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

export function formatNumber(value: number, lang: Language, maxFractionDigits = 1): string {
  return new Intl.NumberFormat(getIntlLocale(lang), {
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

export function formatKm(km: number, lang: Language, decimals = 1): string {
  const num = new Intl.NumberFormat(getIntlLocale(lang), {
    minimumFractionDigits: decimals === 0 ? 0 : 0,
    maximumFractionDigits: decimals,
  }).format(km);
  if (lang === 'zh') return `${num} 公里`;
  if (lang === 'ru') return `${num} км`;
  return `${num} km`;
}

export function formatMinutes(min: number, lang: Language): string {
  const rounded = Math.round(min);
  const num = formatNumber(rounded, lang, 0);
  switch (lang) {
    case 'vi': return `${num} phút`;
    case 'en': return `${num} min`;
    case 'zh': return `${num} 分钟`;
    case 'fr': return `${num} min`;
    case 'ru': return `${num} мин`;
    case 'es': return `${num} min`;
    case 'ko': return `${num}분`;
  }
}

export function formatMinutesShort(min: number, lang: Language): string {
  const rounded = Math.round(min);
  const num = formatNumber(rounded, lang, 0);
  switch (lang) {
    case 'vi': return `${num}p`;
    case 'en': return `${num}m`;
    case 'zh': return `${num}分钟`;
    case 'fr': return `${num} min`;
    case 'ru': return `${num} мин`;
    case 'es': return `${num} min`;
    case 'ko': return `${num}분`;
  }
}

export function formatHours(hours: number, lang: Language): string {
  const num = formatNumber(hours, lang, 1);
  switch (lang) {
    case 'vi': return `${num} giờ`;
    case 'en': return `${num} hrs`;
    case 'zh': return `${num} 小时`;
    case 'fr': return `${num} h`;
    case 'ru': return `${num} ч`;
    case 'es': return `${num} h`;
    case 'ko': return `${num}시간`;
  }
}

export function formatDays(days: number, lang: Language): string {
  const num = formatNumber(days, lang, 0);
  switch (lang) {
    case 'vi': return `${num} ngày`;
    case 'en': return days === 1 ? '1 day' : `${num} days`;
    case 'zh': return `${num} 天`;
    case 'fr': return days === 1 ? '1 jour' : `${num} jours`;
    case 'ru': return days === 1 ? '1 день' : days >= 2 && days <= 4 ? `${num} дня` : `${num} дней`;
    case 'es': return days === 1 ? '1 día' : `${num} días`;
    case 'ko': return `${num}일`;
  }
}

export function formatVnd(amount: number, lang: Language): string {
  const formatted = new Intl.NumberFormat(getIntlLocale(lang), {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  switch (lang) {
    case 'vi': return `${formatted} VNĐ`;
    case 'en': return `${formatted} VND`;
    case 'zh': return `${formatted} 越南盾`;
    case 'fr': return `${formatted} VND`;
    case 'ru': return `${formatted} донгов`;
    case 'es': return `${formatted} VND`;
    case 'ko': return `${formatted}동`;
  }
}

export function formatVndRange(low: number, high: number, lang: Language): string {
  const l = new Intl.NumberFormat(getIntlLocale(lang), { maximumFractionDigits: 0 }).format(Math.round(low));
  const h = new Intl.NumberFormat(getIntlLocale(lang), { maximumFractionDigits: 0 }).format(Math.round(high));
  switch (lang) {
    case 'vi': return `~${l} – ${h} VNĐ`;
    case 'en': return `~${l}–${h} VND`;
    case 'zh': return `约 ${l}–${h} 越南盾`;
    case 'fr': return `~${l}–${h} VND`;
    case 'ru': return `~${l}–${h} донгов`;
    case 'es': return `~${l}–${h} VND`;
    case 'ko': return `약 ${l}~${h}동`;
  }
}

export function formatStopsCount(count: number, lang: Language): string {
  const num = formatNumber(count, lang, 0);
  switch (lang) {
    case 'vi': return `${num} điểm`;
    case 'en': return count === 1 ? '1 stop' : `${num} stops`;
    case 'zh': return `${num} 个景点`;
    case 'fr': return count === 1 ? '1 étape' : `${num} étapes`;
    case 'ru': return count === 1 ? '1 точка' : count >= 2 && count <= 4 ? `${num} точки` : `${num} точек`;
    case 'es': return count === 1 ? '1 parada' : `${num} paradas`;
    case 'ko': return `${num}곳`;
  }
}

export function formatDayLabel(day: number, lang: Language, padded = true): string {
  const num = padded ? String(day).padStart(2, '0') : String(day);
  switch (lang) {
    case 'vi': return `Ngày ${num}`;
    case 'en': return `Day ${num}`;
    case 'zh': return `第 ${day} 天`;
    case 'fr': return `Jour ${num}`;
    case 'ru': return `День ${num}`;
    case 'es': return `Día ${num}`;
    case 'ko': return `${day}일차`;
  }
}

export function formatDayShort(day: number, lang: Language): string {
  switch (lang) {
    case 'vi': return `N${day}`;
    case 'en': return `D${day}`;
    case 'zh': return `第${day}天`;
    case 'fr': return `J${day}`;
    case 'ru': return `Д${day}`;
    case 'es': return `D${day}`;
    case 'ko': return `D${day}`;
  }
}

export function localizePaceLabel(paceLevel: 1 | 2 | 3, lang: Language): string {
  const table: Record<Language, [string, string, string]> = {
    vi: ['Thư thái', 'Cân đối', 'Khám phá dày'],
    en: ['Relaxed', 'Balanced', 'Packed'],
    zh: ['悠闲', '均衡', '紧凑'],
    fr: ['Paisible', 'Équilibré', 'Soutenu'],
    ru: ['Спокойный', 'Сбалансированный', 'Насыщенный'],
    es: ['Relajado', 'Equilibrado', 'Intenso'],
    ko: ['여유로움', '균형 잡힘', '알참'],
  };
  return table[lang][paceLevel - 1];
}

export function localizeShortCostLabel(raw: string, lang: Language): string {
  if (lang === 'vi') return raw;
  const low = raw.toLowerCase();
  if (low.includes('miễn phí')) {
    return { en: 'Free', zh: '免费', fr: 'Gratuit', ru: 'Бесплатно', es: 'Gratis', ko: '무료' }[lang];
  }
  if (low.includes('50.000đ/lượt')) {
    return { en: '50,000 VND/ride', zh: '50,000越南盾/次', fr: '50 000 VND/trajet', ru: '50 000 донгов', es: '50.000 VND/viaje', ko: '50,000동/회' }[lang];
  }
  if (low.includes('50.000đ')) {
    return { en: '50,000 VND', zh: '50,000越南盾', fr: '50 000 VND', ru: '50 000 донгов', es: '50.000 VND', ko: '50,000동' }[lang];
  }
  if (low.includes('50k') && low.includes('100k')) {
    return { en: '50k–100k VND', zh: '5万–10万越南盾', fr: '50k–100k VND', ru: '50–100 тыс. донгов', es: '50k–100k VND', ko: '5만~10만동' }[lang];
  }
  if (low.includes('vé cáp')) {
    return { en: 'Cable car + taxi', zh: '缆车票+出租车', fr: 'Téléphérique + taxi', ru: 'Канатная дорога + такси', es: 'Teleférico + taxi', ko: '케이블카+택시' }[lang];
  }
  if (low.includes('gói cano')) {
    return { en: 'Speedboat package', zh: '快艇套餐', fr: 'Forfait hors-bord', ru: 'Пакет катера', es: 'Paquete lancha', ko: '스피드보트 패키지' }[lang];
  }
  if (low.includes('thuê theo ngày/chuyến')) {
    return { en: 'Daily/trip rental', zh: '按天/按程租赁', fr: 'Location jour/trajet', ru: 'Аренда день/поездка', es: 'Alquiler día/viaje', ko: '일일/구간 대여' }[lang];
  }
  if (low.includes('thuê theo ngày')) {
    return { en: 'Daily rental', zh: '按天租赁', fr: 'Location/jour', ru: 'Аренда в день', es: 'Alquiler/día', ko: '일일 대여' }[lang];
  }
  if (low.includes('chưa công bố') || low.includes('dự kiến')) {
    return { en: 'TBA (2027)', zh: '待公布 (2027)', fr: 'À annoncer (2027)', ru: 'Не объявлено (2027)', es: 'Por anunciar (2027)', ko: '미정 (2027)' }[lang];
  }
  // Convert taxi range like "~180k–240k" -> localized VND range
  const rangeMatch = raw.match(/(\d+)k[–-](\d+)k/i);
  if (rangeMatch) {
    return formatVndRange(Number(rangeMatch[1]) * 1000, Number(rangeMatch[2]) * 1000, lang);
  }
  return stripVietnameseDiacritics(raw);
}

export function localizeRecModeName(item: { modeId: string; modeName: string }, lang: Language): string {
  if (lang === 'vi') return item.modeName;
  const low = item.modeName.toLowerCase();
  if (item.modeId === 'trans_bus' || low.includes('vinbus')) {
    if (low.includes('nối chuyến')) {
      return {
        en: 'VinBus (1 transfer)',
        zh: 'VinBus 电动巴士（换乘1次）',
        fr: 'VinBus (1 correspondance)',
        ru: 'VinBus (1 пересадка)',
        es: 'VinBus (1 transbordo)',
        ko: '빈버스 (환승 1회)',
      }[lang];
    }
    return {
      en: 'VinBus Electric Bus',
      zh: 'VinBus 电动巴士',
      fr: 'Bus électrique VinBus',
      ru: 'Электробус VinBus',
      es: 'Autobús eléctrico VinBus',
      ko: '빈버스 전기버스',
    }[lang];
  }
  if (item.modeId === 'trans_boat_ferry' && low.includes('cáp treo')) {
    return {
      en: 'Hon Thom Cable Car',
      zh: '香岛跨海缆车',
      fr: 'Téléphérique de Hon Thom',
      ru: 'Канатная дорога Хонтхом',
      es: 'Teleférico de Hon Thom',
      ko: '혼톰 케이블카',
    }[lang];
  }
  if (item.modeId === 'trans_boat_ferry') {
    return {
      en: 'Speedboat (An Thoi)',
      zh: '快艇（安泰港出发）',
      fr: 'Hors-bord (An Thoi)',
      ru: 'Катер (Антхой)',
      es: 'Lancha rápida (An Thoi)',
      ko: '스피드보트 (안터이항)',
    }[lang];
  }
  if (item.modeId === 'trans_taxi') {
    return {
      en: 'Electric Taxi / Taxi',
      zh: '电动出租车 / 出租车',
      fr: 'Taxi électrique / Taxi',
      ru: 'Электротакси / Такси',
      es: 'Taxi eléctrico / Taxi',
      ko: '전기 택시 / 택시',
    }[lang];
  }
  if (item.modeId === 'trans_motorbike') {
    return {
      en: 'Self-Drive Motorbike',
      zh: '自驾摩托车',
      fr: 'Moto en location',
      ru: 'Аренда байка',
      es: 'Moto de alquiler',
      ko: '오토바이 대여',
    }[lang];
  }
  if (item.modeId === 'trans_self_drive_car') {
    return {
      en: 'Self-Drive Car / Driver',
      zh: '自驾汽车 / 包车司机',
      fr: 'Voiture / Chauffeur privé',
      ru: 'Авто / Личный водитель',
      es: 'Coche / Conductor privado',
      ko: '렌터카 / 전용 기사',
    }[lang];
  }
  if (item.modeId === 'trans_lrt') {
    return {
      en: 'Phu Quoc LRT (2027)',
      zh: '富国轻轨 LRT（2027）',
      fr: 'Tramway LRT Phu Quoc (2027)',
      ru: 'ЛРТ Фукуок (2027)',
      es: 'LRT Phu Quoc (2027)',
      ko: '푸꾸옥 경전철 LRT (2027)',
    }[lang];
  }
  return stripVietnameseDiacritics(item.modeName);
}

export function localizeRecBadge(badge: string, lang: Language): string {
  if (lang === 'vi') return badge;
  const low = badge.toLowerCase();
  if (low.includes('vượt biển')) {
    return { en: 'Sea crossing', zh: '跨海必乘', fr: 'Traversée maritime', ru: 'Через море', es: 'Cruce marítimo', ko: '해상 이동 필수' }[lang];
  }
  if (low.includes('ra đảo')) {
    return { en: 'Island transfer', zh: '登岛必乘', fr: 'Accès îles', ru: 'На острова', es: 'Acceso islas', ko: '섬 이동 필수' }[lang];
  }
  if (low.includes('1 lần chuyển')) {
    return { en: '1 transfer', zh: '换乘1次', fr: '1 correspondance', ru: '1 пересадка', es: '1 transbordo', ko: '환승 1회' }[lang];
  }
  if (low.includes('tiết kiệm') && low.includes('chủ động')) {
    return { en: 'Flexible · Budget', zh: '自由 · 经济', fr: 'Flexible · Éco', ru: 'Свободно · Эконом', es: 'Flexible · Económico', ko: '자유 · 실속' }[lang];
  }
  if (low.includes('tiết kiệm')) {
    return { en: 'Operating · Budget', zh: '运营中 · 实惠', fr: 'En service · Éco', ru: 'Действует · Эконом', es: 'Operativo · Económico', ko: '운행 중 · 알뜰' }[lang];
  }
  if (low.includes('tận nơi')) {
    return { en: 'Door-to-door', zh: '门到门接送', fr: 'Porte-à-porte', ru: 'От двери до двери', es: 'Puerta a puerta', ko: '도어 투 도어' }[lang];
  }
  if (low.includes('êm ái')) {
    return { en: 'Comfort · Family', zh: '舒适 · 家庭', fr: 'Confort · Famille', ru: 'Комфорт · Семья', es: 'Cómodo · Familia', ko: '쾌적 · 가족' }[lang];
  }
  if (low.includes('đang thi công') || low.includes('2027')) {
    return { en: 'Under construction (2027)', zh: '建设中（2027）', fr: 'En construction (2027)', ru: 'Строится (2027)', es: 'En construcción (2027)', ko: '공사 중 (2027)' }[lang];
  }
  return stripVietnameseDiacritics(badge);
}

export function localizeRecRouteName(routeName: string, lang: Language): string {
  if (lang === 'vi') return routeName;
  const low = routeName.toLowerCase();
  if (low.includes('cáp treo hòn thơm')) {
    return {
      en: 'Hon Thom Cable Car (Anh Duong → Hon Thom)',
      zh: '香岛跨海缆车（阳光站 → 香岛）',
      fr: 'Téléphérique Hon Thom (Anh Duong → Hon Thom)',
      ru: 'Канатная дорога (Аньзыонг → Хонтхом)',
      es: 'Teleférico Hon Thom (Anh Duong → Hon Thom)',
      ko: '혼톰 케이블카 (아인즈엉역 → 혼톰)',
    }[lang];
  }
  if (low.includes('tuyến cano')) {
    return {
      en: 'Speedboat: An Thoi Port ↔ Islets',
      zh: '快艇航线：安泰港 ↔ 南部群岛',
      fr: 'Hors-bord : Port An Thoi ↔ Îlots',
      ru: 'Катер: порт Антхой ↔ острова',
      es: 'Lancha: Puerto An Thoi ↔ Islotes',
      ko: '스피드보트: 안터이항 ↔ 부속섬',
    }[lang];
  }
  if (low.includes('đường bộ ngắn nhất')) {
    return {
      en: 'Direct main road',
      zh: '主干道直达',
      fr: 'Route principale directe',
      ru: 'Прямой маршрут по дороге',
      es: 'Carretera principal directa',
      ko: '주요 도로 직통',
    }[lang];
  }
  if (low.includes('tự chọn cung đường')) {
    return {
      en: 'Coastal road or DT.973 / DT.975',
      zh: '滨海路或 DT.973 / DT.975 省道',
      fr: 'Route côtière ou DT.973 / DT.975',
      ru: 'Прибрежная дорога или DT.973 / DT.975',
      es: 'Ruta costera o DT.973 / DT.975',
      ko: '해안도로 또는 DT.973 / DT.975',
    }[lang];
  }
  if (low.includes('trục đường nhựa chính')) {
    return {
      en: 'Main roads DT.973 / DT.975 / DT.47',
      zh: '主干道 DT.973 / DT.975 / DT.47',
      fr: 'Axes principaux DT.973 / DT.975 / DT.47',
      ru: 'Трассы DT.973 / DT.975 / DT.47',
      es: 'Ejes DT.973 / DT.975 / DT.47',
      ko: '주요 간선 DT.973 / DT.975 / DT.47',
    }[lang];
  }
  return stripVietnameseDiacritics(routeName);
}

export function localizeRecGuidance(item: { modeId: string; guidance: string; distanceKm: number | null }, lang: Language): string {
  if (lang === 'vi') return item.guidance;
  if (item.modeId === 'trans_bus' || item.modeId === 'trans_vinbus') {
    return item.guidance.includes('trung chuyển')
      ? {
          en: 'Transfer at Duong Dong or Grand World T2 Parking via the VinBus app.',
          zh: '可在阳东镇或 Grand World T2 停车场换乘，并通过 VinBus 应用查询时刻。',
          fr: 'Correspondance à Duong Dong ou au parking T2 de Grand World via l’application VinBus.',
          ru: 'Пересадка в Зыонгдонге или у парковки T2 Grand World (расписание в приложении VinBus).',
          es: 'Transbordo en Duong Dong o aparcamiento T2 de Grand World usando la app VinBus.',
          ko: '즈엉동 또는 그랜드 월드 T2 주차장에서 환승하며 VinBus 앱에서 시간을 확인하세요.',
        }[lang]
      : {
          en: 'Board the direct VinBus electric route and check live bus locations in the VinBus app.',
          zh: '搭乘直达 VinBus 电动巴士，可在 VinBus 应用上实时查看车辆位置。',
          fr: 'Montez à bord de la ligne directe VinBus et suivez les horaires en direct sur l’application.',
          ru: 'Садитесь на прямой рейс электробуса VinBus; отслеживание в приложении VinBus.',
          es: 'Tome la línea directa de VinBus y consulte la ubicación en tiempo real en la app.',
          ko: '직통 VinBus 전기버스를 이용하고 앱에서 실시간 위치를 확인하세요.',
        }[lang];
  }
  if (item.modeId === 'trans_boat_ferry' && item.guidance.toLowerCase().includes('cáp treo')) {
    return {
      en: 'Take a taxi to Anh Duong Station (Sunset Town), then ride the 3-wire cable car to Hon Thom.',
      zh: '乘出租车前往阳光站（日落小镇），随后乘坐三索跨海缆车抵达香岛。',
      fr: 'Prenez un taxi jusqu’à la station Anh Duong (Sunset Town), puis le téléphérique vers Hon Thom.',
      ru: 'Доезжайте на такси до станции Аньзыонг (Сансет-Таун), далее канатной дорогой до Хонтхома.',
      es: 'Tome un taxi hasta la estación Anh Duong (Sunset Town) y luego el teleférico hacia Hon Thom.',
      ko: '택시로 아인즈엉역(선셋 타운)까지 이동한 뒤 3선 케이블카로 혼톰섬에 건너갑니다.',
    }[lang];
  }
  if (item.modeId === 'trans_boat_ferry') {
    return {
      en: 'Head to An Thoi Port before 09:00 to board a tourist speedboat to the southern islets.',
      zh: '建议 09:00 前抵达安泰港，搭乘快艇或游船游览南部群岛。',
      fr: 'Rendez-vous au port d’An Thoi avant 09h00 pour embarquer vers les îlots du Sud.',
      ru: 'Приезжайте в порт Антхой до 09:00 для посадки на катер к южным островам.',
      es: 'Llegue al puerto de An Thoi antes de las 09:00 para embarcar hacia los islotes del sur.',
      ko: '오전 9시 전 안터이항에 도착해 스피드보트로 남부 부속섬 투어에 탑승하세요.',
    }[lang];
  }
  if (item.modeId === 'trans_taxi') {
    return (item.distanceKm ?? 0) > 22
      ? {
          en: 'Long distance: ideal for groups of 3–4 sharing the fare or booking a round-trip.',
          zh: '路程较长，适合 3–4 人拼车分摊费用或预订往返包车。',
          fr: 'Longue distance : idéal à 3–4 pour partager les frais ou réserver un aller-retour.',
          ru: 'Дальняя поездка: выгодно для компании из 3–4 человек или заказа туда-обратно.',
          es: 'Larga distancia: ideal para grupos de 3–4 personas o reserva de ida y vuelta.',
          ko: '장거리 구간이므로 3~4인 일행과 요금을 나누거나 왕복 예약을 권장합니다.',
        }[lang]
      : {
          en: 'Convenient with luggage, families, or senior travelers with door-to-door pickup.',
          zh: '携带行李、亲子或长辈同行时的舒适之选，支持门到门接送。',
          fr: 'Pratique avec bagages, en famille ou avec des seniors grâce à la prise en charge à la porte.',
          ru: 'Удобно с багажом, для семей и пожилых пассажиров — подача прямо к двери.',
          es: 'Cómodo con equipaje, familias o mayores gracias a la recogida puerta a puerta.',
          ko: '짐이 많거나 가족·어르신 동반 시 도어 투 도어 이동에 편리합니다.',
        }[lang];
  }
  if (item.modeId === 'trans_motorbike') {
    return item.guidance.toLowerCase().includes('rạch vẹm')
      ? {
          en: 'The final stretch to Rach Vem includes unpaved dirt road—ride slowly and watch carefully.',
          zh: '前往拉维姆（Rach Vem）末段为土路，请减速慢行注意安全。',
          fr: 'La dernière portion vers Rach Vem est en terre : roulez lentement et prudemment.',
          ru: 'Последний участок к Ратьвему — грунтовая дорога; двигайтесь осторожно.',
          es: 'El último tramo hacia Rach Vem es de tierra: conduzca despacio y con precaución.',
          ko: '락벰 진입 마지막 구간은 비포장도로이므로 서행 및 안전 운전에 유의하세요.',
        }[lang]
      : {
          en: 'Main asphalt roads are smooth; carry a valid license and always wear a helmet.',
          zh: '主干道铺装良好，请携带有效驾照并规范佩戴头盔。',
          fr: 'Les axes principaux sont asphaltés ; munissez-vous d’un permis valide et d’un casque.',
          ru: 'Основные трассы асфальтированы; нужны права и защитный шлем.',
          es: 'Las carreteras principales están asfaltadas; lleve licencia válida y casco.',
          ko: '주요 도로 포장이 양호합니다. 유효한 면허증 지참과 헬멧 착용은 필수입니다.',
        }[lang];
  }
  if (item.modeId === 'trans_self_drive_car') {
    return {
      en: 'Air-conditioned comfort with luggage space—great for combining multiple stops in one day.',
      zh: '遮阳挡雨、行李空间充裕，非常适合单日串联多个景点。',
      fr: 'Climatisé et spacieux pour les bagages, parfait pour enchaîner plusieurs étapes.',
      ru: 'Комфорт от жары и дождя, удобно для багажа и маршрутов с несколькими остановками.',
      es: 'Comodidad climatizada y espacio para equipaje, ideal para combinar varias paradas.',
      ko: '햇빛·비를 피하고 짐을 싣기 좋아 하루에 여러 명소를 묶어 이동하기 좋습니다.',
    }[lang];
  }
  return stripVietnameseDiacritics(item.guidance);
}
