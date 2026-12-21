import type { UserItinerary } from '@/src/types/travel';

const STORAGE_KEYS = {
  FAVORITE_DESTINATIONS: 'pq_guide_fav_destinations_v1',
  WISHLIST_DESTINATIONS: 'pq_guide_wishlist_destinations_v1',
  FAVORITE_TOURS: 'pq_guide_fav_tours_v1',
  SAVED_ITINERARIES: 'pq_guide_saved_itineraries_v1',
  ACTIVE_DRAFT: 'pq_guide_active_draft_v1',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export const storageService = {
  getFavoriteDestinations(): string[] {
    return readJson<string[]>(STORAGE_KEYS.FAVORITE_DESTINATIONS, []);
  },
  setFavoriteDestinations(ids: string[]): void {
    writeJson(STORAGE_KEYS.FAVORITE_DESTINATIONS, ids);
  },

  getWishlistDestinations(): string[] {
    return readJson<string[]>(STORAGE_KEYS.WISHLIST_DESTINATIONS, []);
  },
  setWishlistDestinations(ids: string[]): void {
    writeJson(STORAGE_KEYS.WISHLIST_DESTINATIONS, ids);
  },

  getFavoriteTours(): string[] {
    return readJson<string[]>(STORAGE_KEYS.FAVORITE_TOURS, []);
  },
  setFavoriteTours(ids: string[]): void {
    writeJson(STORAGE_KEYS.FAVORITE_TOURS, ids);
  },

  getSavedItineraries(): UserItinerary[] {
    return readJson<UserItinerary[]>(STORAGE_KEYS.SAVED_ITINERARIES, []);
  },
  setSavedItineraries(list: UserItinerary[]): void {
    writeJson(STORAGE_KEYS.SAVED_ITINERARIES, list);
  },

  getActiveDraft(): UserItinerary | null {
    return readJson<UserItinerary | null>(STORAGE_KEYS.ACTIVE_DRAFT, null);
  },
  setActiveDraft(draft: UserItinerary): void {
    writeJson(STORAGE_KEYS.ACTIVE_DRAFT, draft);
  },
};
