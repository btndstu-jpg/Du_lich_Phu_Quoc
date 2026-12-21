export type ContentStatus = 'published' | 'draft' | 'archived';

export type RegionId = 'north' | 'duong_dong' | 'south' | 'east' | 'an_thoi';

export type DestinationCategoryId =
  | 'nature'
  | 'beach_island'
  | 'entertainment'
  | 'architecture_checkin'
  | 'heritage_culture'
  | 'fishing_village'
  | 'food_shopping';

export interface RegionMeta {
  id: RegionId;
  name: string;
  name_en: string;
  subtitle: string;
  color: string;
  center: [number, number];
  summary: string;
}

export interface CategoryMeta {
  id: DestinationCategoryId;
  name: string;
  name_en: string;
  color: string;
  icon: string;
}

export interface CategoriesDataset {
  regions: RegionMeta[];
  destination_categories: CategoryMeta[];
  tour_categories: { id: string; name: string; name_en: string }[];
  transport_groups: { id: string; name: string; name_en: string; color: string }[];
}

export interface Destination {
  id: string;
  name: string;
  name_en: string;
  slug: string;
  category: DestinationCategoryId;
  region: RegionId;
  popularity: 'signature' | 'popular' | 'hidden_gem';
  short_summary: string;
  description: string;
  images: string[];
  video_url: string | null;
  address: string;
  latitude: number | null;
  longitude: number | null;
  opening_hours: string;
  ticket_price: string | null;
  visit_duration: string;
  visit_duration_hours: number;
  highlights: string[];
  transport_options: string[];
  nearby_destinations: string[];
  related_tours: string[];
  source_urls: string[];
  updated_at: string;
  status: ContentStatus;
}

export interface TourDayPlan {
  day: number;
  title: string;
  stops: string[];
  activities: string[];
  transport_note: string;
}

export interface Tour {
  id: string;
  name: string;
  name_en: string;
  slug: string;
  category: 'day_tour' | '3d2n' | '4d3n' | 'north_island' | 'island_hopping';
  duration_days: number;
  duration_label: string;
  regions: RegionId[];
  experience_types: string[];
  image: string;
  overview: string;
  highlights: string[];
  price_note: string | null;
  transport_modes: string[];
  destination_ids: string[];
  itinerary: TourDayPlan[];
  organized_vs_self: {
    organized_pros: string[];
    organized_cons: string[];
    self_guided_pros: string[];
    self_guided_cons: string[];
  };
  source_urls: string[];
  updated_at: string;
  status: ContentStatus;
}

export type TransportGroupId =
  | 'bus'
  | 'taxi'
  | 'electric_car'
  | 'lrt'
  | 'coach'
  | 'motorbike'
  | 'self_drive_car'
  | 'boat_ferry';

export interface TransportationMode {
  id: string;
  group: TransportGroupId;
  name: string;
  name_en: string;
  operational_status: 'operating' | 'under_construction' | 'planned';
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
  color: string;
  source_urls: string[];
  updated_at: string;
  status: ContentStatus;
}

export type TransitLineStatus = 'operating' | 'under_construction' | 'planned' | 'proposed';

export interface TransitRoute {
  id: string;
  code: string;
  name: string;
  type: 'bus' | 'lrt' | 'ferry' | 'cable_car';
  operational_status: TransitLineStatus;
  color: string;
  fare: string | null;
  operating_hours: string;
  frequency: string;
  description: string;
  stop_ids: string[];
  coordinates: [number, number][];
  source_urls: string[];
  updated_at: string;
  status: ContentStatus;
}

export interface TransitStop {
  id: string;
  name: string;
  type: 'airport' | 'port' | 'bus_stop' | 'bus_station' | 'lrt_station' | 'taxi_hub';
  operational_status: TransitLineStatus;
  latitude: number;
  longitude: number;
  address: string;
  route_ids: string[];
  accessible_destination_ids: string[];
  notes: string;
  source_urls: string[];
  status: ContentStatus;
}

export interface Article {
  id: string;
  title: string;
  kicker: string;
  read_time: string;
  published_at: string;
  image: string;
  excerpt: string;
  content: string[];
  related_destination_ids: string[];
  source_urls: string[];
  status: ContentStatus;
}

export type TravelGroup = 'family' | 'couple' | 'friends' | 'solo';
export type TravelBudget = 'budget' | 'moderate' | 'luxury';
export type TravelStyle = 'relax' | 'nature' | 'entertainment' | 'culture' | 'food' | 'island';

export interface PlannedStop {
  uid: string;
  destinationId: string;
  day: number;
  startTime: string;
  durationHours: number;
  transportFromPrev: string;
  notes: string;
}

export interface UserItinerary {
  id: string;
  title: string;
  daysCount: number;
  startDate: string;
  originStopId: string;
  group: TravelGroup;
  budget: TravelBudget;
  styles: TravelStyle[];
  includeHotelLeisure?: boolean;
  stops: PlannedStop[];
  createdAt: string;
  updatedAt: string;
}

export type AppView = 'home' | 'destinations' | 'tours' | 'transport' | 'planner';
export type Language = 'vi' | 'en' | 'zh' | 'fr' | 'ru' | 'es' | 'ko';
