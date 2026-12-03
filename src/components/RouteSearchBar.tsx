import React, { useState } from 'react';
import { ArrowLeftRight, ArrowRight, Map as MapIcon, MapPin, Search, X } from 'lucide-react';
import type { RouteSearchMatch } from '../dsa/ReservationEngine';

interface RouteSearchBarProps {
  stations: Array<{ name: string; code: string }>;
  onSearch: (from: string, to: string) => RouteSearchMatch[];
  onSelectTrainForBooking: (trainNumber: number) => void;
  onViewRouteOnMap?: (match: RouteSearchMatch) => void;
}

const POPULAR_ROUTES = [
  { from: 'Mumbai Central', to: 'New Delhi', label: 'Mumbai → New Delhi' },
  { from: 'Mumbai Central', to: 'Surat', label: 'Mumbai → Surat (2 trains)' },
  { from: 'Surat', to: 'Ahmedabad', label: 'Surat → Ahmedabad' },
  { from: 'Nagpur', to: 'Howrah', label: 'Nagpur → Howrah' },
];

export const RouteSearchBar: React.FC<RouteSearchBarProps> = ({
  stations,
  onSearch,
  onSelectTrainForBooking,
  onViewRouteOnMap,
}) => {
  const [fromLocation, setFromLocation] = useState('Mumbai Central');
  const [toLocation, setToLocation] = useState('Surat');
  const [hasSearched, setHasSearched] = useState(false);
  const [lastQuery, setLastQuery] = useState<{ from: string; to: string }>({
    from: '',
    to: '',
  });
  const [results, setResults] = useState<RouteSearchMatch[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);

  const runSearch = (fromVal: string, toVal: string) => {
    const f = fromVal.trim();
    const t = toVal.trim();
    if (!f || !t) {
      setValidationError('Please enter both a departure location and a destination.');
      return;
    }
    if (f.toLowerCase() === t.toLowerCase()) {
      setValidationError('Departure and destination locations must be different.');
      return;
    }
    setValidationError(null);
    const matches = onSearch(f, t);
    setResults(matches);
    setLastQuery({ from: f, to: t });
    setHasSearched(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(fromLocation, toLocation);
  };

  const handleSwap = () => {
    const nextFrom = toLocation;
    const nextTo = fromLocation;
    setFromLocation(nextFrom);
    setToLocation(nextTo);
    if (hasSearched) {
      runSearch(nextFrom, nextTo);
    }
  };

  const handlePreset = (from: string, to: string) => {
    setFromLocation(from);
    setToLocation(to);
    runSearch(from, to);
  };

  const handleClear = () => {
    setHasSearched(false);
    setResults([]);
    setValidationError(null);
  };

  return (
    <section
      aria-label="Search Trains Between Locations"
      className="bg-white border border-neutral-200/90 rounded-2xl shadow-[0_1px_3px_rgba(16,24,40,0.04)] p-4 lg:p-5"
    >
      <form
        onSubmit={handleSubmit}
        className="flex flex-col lg:flex-row items-stretch lg:items-end gap-3"
      >
        {/* From Station */}
        <div className="flex-1 min-w-0">
          <label
            htmlFor="route-from"
            className="block text-xs font-medium text-[#525866] mb-1.5"
          >
            From Location
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 text-[#111318] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="route-from"
              list="station-options"
              type="text"
              value={fromLocation}
              onChange={(e) => setFromLocation(e.target.value)}
              placeholder="City or code (e.g. Mumbai Central, ST)"
              className="w-full h-10 pl-9 pr-3 text-sm font-medium text-[#111318] bg-[#F5F6F8] border border-neutral-200 focus:border-[#111318] focus:bg-white rounded-xl focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Swap Locations Button */}
        <button
          type="button"
          onClick={handleSwap}
          title="Swap From and To locations"
          aria-label="Swap departure and destination"
          className="h-10 w-10 self-center lg:self-end rounded-xl border border-neutral-200 bg-[#F5F6F8] hover:bg-neutral-200 text-[#111318] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
        >
          <ArrowLeftRight className="w-4 h-4" />
        </button>

        {/* To Station */}
        <div className="flex-1 min-w-0">
          <label
            htmlFor="route-to"
            className="block text-xs font-medium text-[#525866] mb-1.5"
          >
            To Location
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 text-[#DF1F26] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="route-to"
              list="station-options"
              type="text"
              value={toLocation}
              onChange={(e) => setToLocation(e.target.value)}
              placeholder="City or code (e.g. New Delhi, ADI, HWH)"
              className="w-full h-10 pl-9 pr-3 text-sm font-medium text-[#111318] bg-[#F5F6F8] border border-neutral-200 focus:border-[#111318] focus:bg-white rounded-xl focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Submit & Clear */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="submit"
            className="flex-1 lg:flex-none h-10 px-5 inline-flex items-center justify-center gap-2 text-xs font-semibold text-white bg-[#111318] hover:bg-neutral-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            Find Trains
          </button>

          {hasSearched && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Close route search results"
              className="h-10 w-10 rounded-xl border border-neutral-200 text-neutral-500 hover:text-[#111318] hover:bg-neutral-50 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </form>

      <datalist id="station-options">
        {stations.map((s) => (
          <option key={s.code} value={`${s.name} (${s.code})`} />
        ))}
      </datalist>

      {/* Popular Route Shortcuts */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#525866]">
        <span className="font-medium text-neutral-500">Quick routes:</span>
        {POPULAR_ROUTES.map((route) => (
          <button
            key={route.label}
            type="button"
            onClick={() => handlePreset(route.from, route.to)}
            className="text-[#111318] hover:text-[#DF1F26] underline-offset-4 hover:underline transition-colors whitespace-nowrap cursor-pointer"
          >
            {route.label}
          </button>
        ))}
      </div>

      {validationError && (
        <p className="mt-3 text-xs font-medium text-[#DC2626]">{validationError}</p>
      )}

      {/* Matching Trains Results Drawer */}
      {hasSearched && (
        <div className="mt-4 pt-4 border-t border-neutral-200">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
            <div className="font-semibold text-[#111318]">
              {results.length > 0
                ? `${results.length} direct train${results.length > 1 ? 's' : ''} found for ${lastQuery.from} → ${lastQuery.to}`
                : `No direct trains found for ${lastQuery.from} → ${lastQuery.to}`}
            </div>
            <div className="font-mono text-[11px] text-[#525866]">
              Live seat &amp; waiting list availability
            </div>
          </div>

          {results.length === 0 ? (
            <div className="p-4 rounded-xl bg-[#F5F6F8] border border-neutral-200/80 flex flex-wrap items-center justify-between gap-3 text-xs text-[#525866]">
              <span>
                No direct train runs in this exact direction. Try swapping the stations or pick a station along the Mumbai Central, New Delhi, Ahmedabad, or Howrah corridors.
              </span>
              <button
                type="button"
                onClick={handleSwap}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-[#111318] bg-white border border-neutral-200 hover:bg-neutral-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                Swap Direction
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {results.map((match) => (
                <div
                  key={match.trainNumber}
                  className="p-4 rounded-xl bg-[#F9FAFB] border border-neutral-200 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#111318]">
                        <span className="font-mono tabular-nums">
                          {match.trainNumber}
                        </span>
                        <span>{match.trainName}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs text-[#111318] font-mono tabular-nums">
                        <span>
                          {match.boardingStop.name} ({match.boardingStop.code}){' '}
                          <strong>{match.boardingStop.time}</strong>
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#DF1F26] shrink-0" />
                        <span>
                          {match.alightingStop.name} ({match.alightingStop.code}){' '}
                          <strong>{match.alightingStop.time}</strong>
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-[#525866] font-mono tabular-nums">
                        {match.segmentKm} km ·{' '}
                        {match.intermediateStops.length === 0
                          ? 'Non-stop segment'
                          : `${match.intermediateStops.length} stop${
                              match.intermediateStops.length > 1 ? 's' : ''
                            }: ${match.intermediateStops.map((s) => s.name).join(', ')}`}
                      </div>
                    </div>

                    <div className="text-right font-mono text-xs shrink-0">
                      <div
                        className={`font-semibold ${
                          match.bookingStatus === 'AVAILABLE'
                            ? 'text-[#16A34A]'
                            : match.bookingStatus === 'WAITLIST'
                            ? 'text-[#D97706]'
                            : 'text-[#DF1F26]'
                        }`}
                      >
                        {match.bookingStatus}
                      </div>
                      <div className="text-[11px] text-[#525866] tabular-nums mt-0.5">
                        {match.nextAllocationLabel}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-neutral-200/80 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-[#525866] truncate">
                      Full route: {match.fullRoute}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      {onViewRouteOnMap && (
                        <button
                          type="button"
                          onClick={() => onViewRouteOnMap(match)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111318] bg-white hover:bg-neutral-100 border border-neutral-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <MapIcon className="w-3.5 h-3.5 text-[#DF1F26]" />
                          View on Map
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectTrainForBooking(match.trainNumber)}
                        className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#DF1F26] hover:bg-[#BF1920] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Select &amp; Book
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
