import type { Language } from '@/src/types/travel';

export interface LanguageOption {
  code: Language;
  shortLabel: string;
  nativeName: string;
  htmlLang: string;
  intlLocale: string;
  flag: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'vi', shortLabel: 'VI', nativeName: 'Tiếng Việt', htmlLang: 'vi', intlLocale: 'vi-VN', flag: 'VN' },
  { code: 'en', shortLabel: 'EN', nativeName: 'English', htmlLang: 'en', intlLocale: 'en-US', flag: 'EN' },
  { code: 'zh', shortLabel: 'CN', nativeName: '中文', htmlLang: 'zh-CN', intlLocale: 'zh-CN', flag: 'CN' },
  { code: 'fr', shortLabel: 'FR', nativeName: 'Français', htmlLang: 'fr', intlLocale: 'fr-FR', flag: 'FR' },
  { code: 'ru', shortLabel: 'RU', nativeName: 'Русский', htmlLang: 'ru', intlLocale: 'ru-RU', flag: 'RU' },
  { code: 'es', shortLabel: 'ES', nativeName: 'Español', htmlLang: 'es', intlLocale: 'es-ES', flag: 'ES' },
  { code: 'ko', shortLabel: 'KR', nativeName: '한국어', htmlLang: 'ko', intlLocale: 'ko-KR', flag: 'KR' },
];

export interface LocalizedRegion {
  name: string;
  subtitle: string;
  summary: string;
}

export interface LocalizedDestination {
  name: string;
  short_summary: string;
  description: string;
  address: string;
  opening_hours: string;
  ticket_price: string | null;
  visit_duration: string;
  highlights: string[];
}

export interface LocalizedTourDay {
  day?: number;
  title: string;
  activities: string[];
  transport_note: string;
}

export interface LocalizedTour {
  name: string;
  duration_label: string;
  experience_types: string[];
  overview: string;
  highlights: string[];
  price_note: string | null;
  transport_modes: string[];
  itinerary: LocalizedTourDay[];
}

export interface LocalizedTransportMode {
  name: string;
  summary: string;
  description: string;
  coverage_area: string;
  routes_or_areas: string[];
  pickup_dropoff: string;
  fare_reference: string | null;
  operating_hours: string;
  pros: string[];
  cons: string[];
  suitable_for: string[];
  usage_guide: string[];
}

export interface LocalizedTransitRoute {
  code: string;
  name: string;
  fare: string | null;
  operating_hours: string;
  frequency: string;
  description: string;
}

export interface LocalizedTransitStop {
  name: string;
  address: string;
  notes: string;
}

export interface LocalizedArticle {
  title: string;
  kicker: string;
  read_time: string;
  excerpt: string;
  content: string[];
}

export interface LocalizedDataBundle {
  regions: Record<string, LocalizedRegion>;
  destination_categories: Record<string, string>;
  tour_categories: Record<string, string>;
  transport_groups: Record<string, string>;
  destinations: Record<string, LocalizedDestination>;
  tours: Record<string, LocalizedTour>;
  transportation: Record<string, LocalizedTransportMode>;
  bus_routes: Record<string, LocalizedTransitRoute>;
  bus_stops: Record<string, LocalizedTransitStop>;
  articles: Record<string, LocalizedArticle>;
}
