import React, { useMemo } from 'react';
import {
  Bookmark,
  Bus,
  Clock,
  Compass,
  ExternalLink,
  Heart,
  MapPin,
  Ticket,
  X,
} from 'lucide-react';
import type {
  CategoriesDataset,
  Destination,
  Tour,
  TransitRoute,
  TransitStop,
  TransportationMode,
} from '@/src/types/travel';
import { useI18n } from '@/src/i18n/context';
import {
  formatKm,
  localizeRecBadge,
  localizeRecGuidance,
  localizeRecModeName,
  localizeShortCostLabel,
} from '@/src/i18n/format';
import { findNearbyDestinations, recommendTransit } from '@/src/utils/geo';
import { EditorialImage } from './EditorialImage';

interface DestinationDetailModalProps {
  destination: Destination | null;
  allDestinations: Destination[];
  categories: CategoriesDataset;
  tours: Tour[];
  transportModes: TransportationMode[];
  transitStops: TransitStop[];
  transitRoutes: TransitRoute[];
  isFavorite: boolean;
  isWishlisted: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onToggleWishlist: (id: string) => void;
  onAddToItinerary: (dest: Destination) => void;
  onSelectDestination: (dest: Destination) => void;
  onSelectTour: (tour: Tour) => void;
}

export const DestinationDetailModal: React.FC<DestinationDetailModalProps> = ({
  destination,
  allDestinations,
  categories,
  tours,
  transportModes,
  transitStops,
  transitRoutes,
  isFavorite,
  isWishlisted,
  onClose,
  onToggleFavorite,
  onToggleWishlist,
  onAddToItinerary,
  onSelectDestination,
  onSelectTour,
}) => {
  const { lang, t } = useI18n();

  const nearbyList = useMemo(() => {
    if (!destination) return [];
    return findNearbyDestinations(destination, allDestinations, 4);
  }, [destination, allDestinations]);

  const airportSuggestions = useMemo(() => {
    if (!destination) return [];
    return recommendTransit(
      {
        name: t.destinationModal.airportOrigin,
        lat: 10.1716,
        lon: 103.9912,
        stopId: 'stop_airport',
      },
      destination,
      transitStops,
      transitRoutes
    );
  }, [destination, transitStops, transitRoutes, t.destinationModal.airportOrigin]);

  if (!destination) return null;

  const regionName = categories.regions.find((r) => r.id === destination.region)?.name || destination.region;
  const categoryName =
    categories.destination_categories.find((c) => c.id === destination.category)?.name || destination.category;

  const relatedTours = tours.filter(
    (t) => destination.related_tours.includes(t.id) || t.destination_ids.includes(destination.id)
  );
  const matchingTransports = transportModes.filter((m) => destination.transport_options.includes(m.id));

  return (
    <div
      className="fixed inset-0 z-[1000] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 md:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] bg-white rounded-xl border border-slate-200 shadow-2xl overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Editorial Cover */}
        <div className="relative h-64 md:h-80 bg-slate-100">
          <EditorialImage src={destination.images[0]} alt={destination.name} priority showCredit />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/20 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.destinationModal.closeAria}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/95 text-slate-900 flex items-center justify-center shadow-sm hover:bg-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="absolute bottom-5 left-6 right-6 text-white">
            <div className="text-xs font-medium text-white/85 mb-1.5">
              {regionName} · {categoryName} · {t.destinationModal.recommendedTime}: {destination.visit_duration}
            </div>
            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight">{destination.name}</h2>
          </div>
        </div>

        {/* Action Ribbon */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-slate-50 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleFavorite(destination.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                isFavorite
                  ? 'bg-[#E1674C] text-white border-[#E1674C]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Heart className="w-3.5 h-3.5" fill={isFavorite ? 'currentColor' : 'none'} />
              <span>{isFavorite ? t.destinationModal.liked : t.destinationModal.saveFavorite}</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleWishlist(destination.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                isWishlisted
                  ? 'bg-[#24A4D3] text-white border-[#24A4D3]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" fill={isWishlisted ? 'currentColor' : 'none'} />
              <span>{isWishlisted ? t.destinationModal.wishlisted : t.destinationModal.addWishlist}</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 md:p-8 space-y-8">
          {/* Description & Key Facts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <h3 className="text-lg font-semibold text-slate-900">{t.destinationModal.introHeading}</h3>
              <p className="text-sm leading-relaxed text-slate-700">{destination.description}</p>

              <ul className="space-y-2 pt-2">
                {destination.highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <span className="text-[#42AE85] font-semibold mt-0.5">•</span>
                    <span>{h}</span>
                  </li>
                ))}
              </ul>

              {destination.video_url && (
                <div className="pt-2">
                  <a
                    href={destination.video_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#24A4D3] hover:underline"
                  >
                    {t.destinationModal.watchVideo} <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>

            <div className="bg-slate-50 rounded-lg border border-slate-200 p-4 space-y-3.5 text-xs">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#E1674C] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900">{t.destinationModal.addressAndCoords}</div>
                  <div className="text-slate-600 mt-0.5">{destination.address}</div>
                  {destination.latitude && destination.longitude && (
                    <div className="font-mono-data text-[11px] text-slate-500 mt-1">
                      {destination.latitude.toFixed(4)}° N, {destination.longitude.toFixed(4)}° E
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-start gap-2.5 pt-2.5 border-t border-slate-200">
                <Clock className="w-4 h-4 text-[#24A4D3] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900">{t.destinationModal.hoursAndDuration}</div>
                  <div className="text-slate-600 mt-0.5">{destination.opening_hours || t.destinationModal.updating}</div>
                  <div className="text-slate-500 mt-0.5">{t.destinationModal.suggestedVisit}: {destination.visit_duration}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 pt-2.5 border-t border-slate-200">
                <Ticket className="w-4 h-4 text-[#42AE85] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900">{t.destinationModal.ticketReference}</div>
                  <div className="text-slate-600 mt-0.5">
                    {destination.ticket_price || t.destinationModal.updating}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Transport Suggestions from Airport */}
          <div className="pt-6 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <Bus className="w-4 h-4 text-[#24A4D3]" />
                <span>{t.destinationModal.transportHeading}</span>
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {airportSuggestions.slice(0, 4).map((item) => (
                <div
                  key={item.modeId}
                  className="p-3.5 rounded-lg border border-slate-200 bg-white space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {localizeRecModeName(item, lang)}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      {localizeRecBadge(item.badge, lang)}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600">{localizeRecGuidance(item, lang)}</div>
                  <div className="text-[11px] text-slate-500 font-mono-data">
                    {item.distanceKm ? `~${formatKm(item.distanceKm, lang)} · ` : ''}
                    {localizeShortCostLabel(item.shortCostLabel || item.costEstimate, lang)}
                  </div>
                </div>
              ))}
            </div>
            {matchingTransports.length > 0 && (
              <div className="text-xs text-slate-500">
                {t.destinationModal.otherAccessModes} {matchingTransports.map((m) => m.name).join(' · ')}
              </div>
            )}
          </div>

          {/* Nearby Discovery */}
          {nearbyList.length > 0 && (
            <div className="pt-6 border-t border-slate-200 space-y-3">
              <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#42AE85]" />
                <span>{t.destinationModal.nearbyHeading}</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {nearbyList.map(({ destination: near, distanceKm }) => (
                  <button
                    key={near.id}
                    type="button"
                    onClick={() => onSelectDestination(near)}
                    className="flex items-center gap-3 p-2.5 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-left transition-colors cursor-pointer"
                  >
                    <div className="w-16 h-14 rounded-md overflow-hidden shrink-0 bg-slate-100">
                      <EditorialImage src={near.images[0]} alt={near.name} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">{near.name}</div>
                      <div className="text-xs text-slate-500 font-mono-data mt-0.5">
                        {t.destinationModal.distanceAway(formatKm(distanceKm, lang))} · {near.visit_duration}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Related Tours */}
          {relatedTours.length > 0 && (
            <div className="pt-6 border-t border-slate-200 space-y-3">
              <h3 className="text-base font-semibold text-slate-900">{t.destinationModal.relatedToursHeading}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {relatedTours.map((tr) => (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectTour(tr);
                    }}
                    className="p-3.5 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-left transition-colors cursor-pointer"
                  >
                    <div className="text-xs text-[#24A4D3] font-medium">{tr.duration_label}</div>
                    <div className="text-sm font-semibold text-slate-900 mt-0.5">{tr.name}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Sources */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <div>
              {t.destinationModal.sourcesLabel}{' '}
              {destination.source_urls.map((u, i) => (
                <React.Fragment key={u}>
                  {i > 0 && ' · '}
                  <a href={u} target="_blank" rel="noreferrer" className="underline hover:text-slate-800">
                    {new URL(u).hostname}
                  </a>
                </React.Fragment>
              ))}
            </div>
            <div>{t.destinationModal.updatedLabel} {destination.updated_at}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
