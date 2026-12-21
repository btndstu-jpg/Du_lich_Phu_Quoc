import React, { useMemo, useState } from 'react';
import { ArrowRight, Bus, Compass, FileText, MapPin, Search, X } from 'lucide-react';
import type { Article, Destination, Tour, TransitStop, TransportationMode } from '@/src/types/travel';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  destinations: Destination[];
  tours: Tour[];
  transportModes: TransportationMode[];
  stops: TransitStop[];
  articles: Article[];
  onSelectDestination: (d: Destination) => void;
  onSelectTour: (t: Tour) => void;
  onSelectTransport: (m: TransportationMode) => void;
  onSelectStop: (s: TransitStop) => void;
  onSelectArticle: (a: Article) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  open,
  onClose,
  destinations,
  tours,
  transportModes,
  stops,
  articles,
  onSelectDestination,
  onSelectTour,
  onSelectTransport,
  onSelectStop,
  onSelectArticle,
}) => {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        destinations: destinations.slice(0, 4),
        tours: tours.slice(0, 2),
        transportModes: transportModes.slice(0, 2),
        stops: stops.slice(0, 3),
        articles: articles.slice(0, 2),
      };
    }
    return {
      destinations: destinations.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.name_en.toLowerCase().includes(q) ||
          d.short_summary.toLowerCase().includes(q)
      ),
      tours: tours.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.overview.toLowerCase().includes(q) ||
          t.duration_label.toLowerCase().includes(q)
      ),
      transportModes: transportModes.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.summary.toLowerCase().includes(q) ||
          m.routes_or_areas.some((r) => r.toLowerCase().includes(q))
      ),
      stops: stops.filter(
        (s) => s.name.toLowerCase().includes(q) || s.address.toLowerCase().includes(q)
      ),
      articles: articles.filter(
        (a) => a.title.toLowerCase().includes(q) || a.excerpt.toLowerCase().includes(q)
      ),
    };
  }, [query, destinations, tours, transportModes, stops, articles]);

  if (!open) return null;

  const totalCount =
    results.destinations.length +
    results.tours.length +
    results.transportModes.length +
    results.stops.length +
    results.articles.length;

  return (
    <div
      className="fixed inset-0 z-[1000] bg-slate-900/45 backdrop-blur-xs flex items-start justify-center pt-16 px-4 pb-8 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm địa điểm, tour, tuyến VinBus, bến tàu, sân bay, bài viết..."
            className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs text-slate-500 hover:text-slate-800 px-2 py-1 cursor-pointer"
            >
              Xóa
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng tìm kiếm"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-4 space-y-5">
          {totalCount === 0 && (
            <div className="py-10 text-center text-sm text-slate-500">
              Không tìm thấy kết quả phù hợp với “{query}”. Hãy thử từ khóa khác như Bãi Sao, Grand World, VinBus, hoặc An Thới.
            </div>
          )}

          {results.destinations.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-slate-500 mb-2">Địa điểm du lịch</div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {results.destinations.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      onSelectDestination(d);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <MapPin className="w-4 h-4 text-[#42AE85] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">{d.name}</div>
                        <div className="text-xs text-slate-500 truncate">{d.short_summary}</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.tours.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-slate-500 mb-2">Tour gợi ý</div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {results.tours.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onSelectTour(t);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Compass className="w-4 h-4 text-[#24A4D3] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">{t.name}</div>
                        <div className="text-xs text-slate-500 truncate">{t.duration_label}</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {(results.transportModes.length > 0 || results.stops.length > 0) && (
            <div>
              <div className="text-xs font-semibold text-slate-500 mb-2">Phương tiện, Bến xe & Điểm dừng</div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {results.transportModes.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      onSelectTransport(m);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Bus className="w-4 h-4 text-[#E1674C] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">{m.name}</div>
                        <div className="text-xs text-slate-500 truncate">{m.summary}</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
                {results.stops.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      onSelectStop(s);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Bus className="w-4 h-4 text-[#AB69CE] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">{s.name}</div>
                        <div className="text-xs text-slate-500 truncate">{s.address}</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.articles.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-slate-500 mb-2">Bài viết & Kinh nghiệm</div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {results.articles.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      onSelectArticle(a);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText className="w-4 h-4 text-slate-600 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">{a.title}</div>
                        <div className="text-xs text-slate-500 truncate">{a.kicker} · {a.read_time}</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
