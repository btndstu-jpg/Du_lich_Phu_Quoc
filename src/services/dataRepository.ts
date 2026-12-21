import categoriesData from '@/src/data/categories.json';
import destinationsData from '@/src/data/destinations.json';
import toursData from '@/src/data/tours.json';
import transportationData from '@/src/data/transportation.json';
import busRoutesData from '@/src/data/bus_routes.json';
import busStopsData from '@/src/data/bus_stops.json';
import articlesData from '@/src/data/articles.json';
import sampleItinerariesData from '@/src/data/travel_itineraries.json';

import type {
  Article,
  CategoriesDataset,
  ContentStatus,
  Destination,
  Tour,
  TransitRoute,
  TransitStop,
  TransportationMode,
  UserItinerary,
} from '@/src/types/travel';

/**
 * Extensible Data Repository Layer
 * Tách biệt nguồn dữ liệu JSON khỏi giao diện, hỗ trợ trạng thái draft/published/archived
 * và sẵn sàng nâng cấp để đồng bộ qua Google Sheets API, Headless CMS hoặc Firebase/Supabase.
 */
const isVisible = (status: ContentStatus) => status === 'published';

export const dataRepository = {
  getCategories(): CategoriesDataset {
    return categoriesData as CategoriesDataset;
  },

  getDestinations(includeDrafts = false): Destination[] {
    const items = destinationsData as Destination[];
    return includeDrafts ? items : items.filter((d) => isVisible(d.status));
  },

  getDestinationById(id: string): Destination | undefined {
    return (destinationsData as Destination[]).find((d) => d.id === id);
  },

  getTours(includeDrafts = false): Tour[] {
    const items = toursData as Tour[];
    return includeDrafts ? items : items.filter((t) => isVisible(t.status));
  },

  getTourById(id: string): Tour | undefined {
    return (toursData as Tour[]).find((t) => t.id === id);
  },

  getTransportationModes(includeDrafts = false): TransportationMode[] {
    const items = transportationData as TransportationMode[];
    return includeDrafts ? items : items.filter((m) => isVisible(m.status));
  },

  getTransitRoutes(includeDrafts = false): TransitRoute[] {
    const items = busRoutesData as TransitRoute[];
    return includeDrafts ? items : items.filter((r) => isVisible(r.status));
  },

  getTransitStops(includeDrafts = false): TransitStop[] {
    const items = busStopsData as TransitStop[];
    return includeDrafts ? items : items.filter((s) => isVisible(s.status));
  },

  getArticles(includeDrafts = false): Article[] {
    const items = articlesData as Article[];
    return includeDrafts ? items : items.filter((a) => isVisible(a.status));
  },

  getSampleItineraries(): UserItinerary[] {
    return sampleItinerariesData as UserItinerary[];
  },
};
