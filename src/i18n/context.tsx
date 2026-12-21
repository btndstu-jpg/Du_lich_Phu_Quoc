import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  Article,
  CategoriesDataset,
  Destination,
  Language,
  Tour,
  TransitRoute,
  TransitStop,
  TransportationMode,
} from '@/src/types/travel';
import { LANGUAGE_OPTIONS, type LanguageOption, type LocalizedDataBundle } from './types';
import { UI_STRINGS, type UiStrings } from './ui';
import { stripVietnameseDiacritics } from './format';
import { EN_DATA } from './data/en';
import { ZH_DATA } from './data/zh';
import { FR_DATA } from './data/fr';
import { RU_DATA } from './data/ru';
import { ES_DATA } from './data/es';
import { KO_DATA } from './data/ko';

const STORAGE_KEY = 'pq_lang';

const DATA_BUNDLES: Partial<Record<Language, LocalizedDataBundle>> = {
  en: EN_DATA,
  zh: ZH_DATA,
  fr: FR_DATA,
  ru: RU_DATA,
  es: ES_DATA,
  ko: KO_DATA,
};

function isValidLang(value: string | null): value is Language {
  return LANGUAGE_OPTIONS.some((o) => o.code === value);
}

function safeLatinProper(text: string, lang: Language): string {
  if (lang === 'en') {
    return stripVietnameseDiacritics(text);
  }
  return text;
}

export interface I18nContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  option: LanguageOption;
  t: UiStrings;
  localizeCategories: (raw: CategoriesDataset) => CategoriesDataset;
  localizeDestinations: (raw: Destination[]) => Destination[];
  localizeTours: (raw: Tour[]) => Tour[];
  localizeTransportModes: (raw: TransportationMode[]) => TransportationMode[];
  localizeTransitRoutes: (raw: TransitRoute[]) => TransitRoute[];
  localizeTransitStops: (raw: TransitStop[]) => TransitStop[];
  localizeArticles: (raw: Article[]) => Article[];
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (isValidLang(saved)) return saved;
    } catch {
      // Ignore storage restrictions
    }
    return 'vi';
  });

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const option = useMemo(
    () => LANGUAGE_OPTIONS.find((o) => o.code === lang) || LANGUAGE_OPTIONS[0],
    [lang]
  );

  const t = UI_STRINGS[lang];
  const bundle = DATA_BUNDLES[lang];

  useEffect(() => {
    document.documentElement.lang = option.htmlLang;
    document.title = t.pageTitle;
  }, [option.htmlLang, t.pageTitle]);

  const localizeCategories = useCallback(
    (raw: CategoriesDataset): CategoriesDataset => {
      if (lang === 'vi' || !bundle) return raw;
      return {
        regions: raw.regions.map((reg) => {
          const loc = bundle.regions[reg.id];
          return {
            ...reg,
            name: loc?.name ?? stripVietnameseDiacritics(reg.name),
            subtitle: loc?.subtitle ?? safeLatinProper(reg.subtitle, lang),
            summary: loc?.summary ?? safeLatinProper(reg.summary, lang),
          };
        }),
        destination_categories: raw.destination_categories.map((cat) => ({
          ...cat,
          name: bundle.destination_categories[cat.id] ?? stripVietnameseDiacritics(cat.name),
        })),
        tour_categories: raw.tour_categories.map((tc) => ({
          ...tc,
          name: bundle.tour_categories[tc.id] ?? stripVietnameseDiacritics(tc.name),
        })),
        transport_groups: raw.transport_groups.map((tg) => ({
          ...tg,
          name: bundle.transport_groups[tg.id] ?? stripVietnameseDiacritics(tg.name),
        })),
      };
    },
    [lang, bundle]
  );

  const localizeDestinations = useCallback(
    (raw: Destination[]): Destination[] => {
      if (lang === 'vi' || !bundle) return raw;
      return raw.map((d) => {
        const loc = bundle.destinations[d.id];
        return {
          ...d,
          name: loc?.name ?? stripVietnameseDiacritics(d.name),
          short_summary: loc?.short_summary ?? safeLatinProper(d.short_summary, lang),
          description: loc?.description ?? safeLatinProper(d.description, lang),
          address: loc?.address ?? stripVietnameseDiacritics(d.address),
          opening_hours: loc?.opening_hours ?? safeLatinProper(d.opening_hours, lang),
          ticket_price: loc ? loc.ticket_price : d.ticket_price ? safeLatinProper(d.ticket_price, lang) : null,
          visit_duration: loc?.visit_duration ?? safeLatinProper(d.visit_duration, lang),
          highlights: loc?.highlights ?? d.highlights.map((h) => safeLatinProper(h, lang)),
        };
      });
    },
    [lang, bundle]
  );

  const localizeTours = useCallback(
    (raw: Tour[]): Tour[] => {
      if (lang === 'vi' || !bundle) return raw;
      return raw.map((tour) => {
        const loc = bundle.tours[tour.id];
        return {
          ...tour,
          name: loc?.name ?? stripVietnameseDiacritics(tour.name),
          duration_label: loc?.duration_label ?? safeLatinProper(tour.duration_label, lang),
          experience_types: loc?.experience_types ?? tour.experience_types.map((e) => safeLatinProper(e, lang)),
          overview: loc?.overview ?? safeLatinProper(tour.overview, lang),
          highlights: loc?.highlights ?? tour.highlights.map((h) => safeLatinProper(h, lang)),
          price_note: loc ? loc.price_note : tour.price_note ? safeLatinProper(tour.price_note, lang) : null,
          transport_modes: loc?.transport_modes ?? tour.transport_modes.map((m) => safeLatinProper(m, lang)),
          itinerary: tour.itinerary.map((dayPlan, idx) => {
            const locDay = loc?.itinerary?.[idx];
            return {
              ...dayPlan,
              title: locDay?.title ?? stripVietnameseDiacritics(dayPlan.title),
              activities: locDay?.activities ?? dayPlan.activities.map((a) => safeLatinProper(a, lang)),
              transport_note: locDay?.transport_note ?? safeLatinProper(dayPlan.transport_note, lang),
            };
          }),
        };
      });
    },
    [lang, bundle]
  );

  const localizeTransportModes = useCallback(
    (raw: TransportationMode[]): TransportationMode[] => {
      if (lang === 'vi' || !bundle) return raw;
      return raw.map((m) => {
        const loc = bundle.transportation[m.id];
        return {
          ...m,
          name: loc?.name ?? stripVietnameseDiacritics(m.name),
          summary: loc?.summary ?? safeLatinProper(m.summary, lang),
          description: loc?.description ?? safeLatinProper(m.description, lang),
          coverage_area: loc?.coverage_area ?? safeLatinProper(m.coverage_area, lang),
          routes_or_areas: loc?.routes_or_areas ?? m.routes_or_areas.map((r) => safeLatinProper(r, lang)),
          pickup_dropoff: loc?.pickup_dropoff ?? safeLatinProper(m.pickup_dropoff, lang),
          fare_reference: loc ? loc.fare_reference : m.fare_reference ? safeLatinProper(m.fare_reference, lang) : null,
          operating_hours: loc?.operating_hours ?? safeLatinProper(m.operating_hours, lang),
          pros: loc?.pros ?? m.pros.map((p) => safeLatinProper(p, lang)),
          cons: loc?.cons ?? m.cons.map((c) => safeLatinProper(c, lang)),
          suitable_for: loc?.suitable_for ?? m.suitable_for.map((s) => safeLatinProper(s, lang)),
          usage_guide: loc?.usage_guide ?? m.usage_guide.map((u) => safeLatinProper(u, lang)),
        };
      });
    },
    [lang, bundle]
  );

  const localizeTransitRoutes = useCallback(
    (raw: TransitRoute[]): TransitRoute[] => {
      if (lang === 'vi' || !bundle) return raw;
      return raw.map((r) => {
        const loc = bundle.bus_routes[r.id];
        return {
          ...r,
          code: loc?.code ?? stripVietnameseDiacritics(r.code),
          name: loc?.name ?? stripVietnameseDiacritics(r.name),
          fare: loc ? loc.fare : r.fare ? safeLatinProper(r.fare, lang) : null,
          operating_hours: loc?.operating_hours ?? safeLatinProper(r.operating_hours, lang),
          frequency: loc?.frequency ?? safeLatinProper(r.frequency, lang),
          description: loc?.description ?? safeLatinProper(r.description, lang),
        };
      });
    },
    [lang, bundle]
  );

  const localizeTransitStops = useCallback(
    (raw: TransitStop[]): TransitStop[] => {
      if (lang === 'vi' || !bundle) return raw;
      return raw.map((s) => {
        const loc = bundle.bus_stops[s.id];
        return {
          ...s,
          name: loc?.name ?? stripVietnameseDiacritics(s.name),
          address: loc?.address ?? stripVietnameseDiacritics(s.address),
          notes: loc?.notes ?? safeLatinProper(s.notes, lang),
        };
      });
    },
    [lang, bundle]
  );

  const localizeArticles = useCallback(
    (raw: Article[]): Article[] => {
      if (lang === 'vi' || !bundle) return raw;
      return raw.map((a) => {
        const loc = bundle.articles[a.id];
        return {
          ...a,
          title: loc?.title ?? safeLatinProper(a.title, lang),
          kicker: loc?.kicker ?? safeLatinProper(a.kicker, lang),
          read_time: loc?.read_time ?? safeLatinProper(a.read_time, lang),
          excerpt: loc?.excerpt ?? safeLatinProper(a.excerpt, lang),
          content: loc?.content ?? a.content.map((p) => safeLatinProper(p, lang)),
        };
      });
    },
    [lang, bundle]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      setLang,
      option,
      t,
      localizeCategories,
      localizeDestinations,
      localizeTours,
      localizeTransportModes,
      localizeTransitRoutes,
      localizeTransitStops,
      localizeArticles,
    }),
    [
      lang,
      setLang,
      option,
      t,
      localizeCategories,
      localizeDestinations,
      localizeTours,
      localizeTransportModes,
      localizeTransitRoutes,
      localizeTransitStops,
      localizeArticles,
    ]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within a LanguageProvider');
  }
  return ctx;
}
