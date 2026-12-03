import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  ExternalLink,
  Layers,
  Loader2,
  MapPin,
  Maximize2,
  Navigation,
  Search,
  Star,
  TrainFront,
  X,
} from 'lucide-react';
import type { TrainSnapshot, TrainStop } from '../dsa/ReservationEngine';

export interface HighlightedRouteSegment {
  trainNumber: number;
  fromCode: string;
  toCode: string;
}

interface CorridorMapProps {
  trains: TrainSnapshot[];
  selectedTrainNumber: number;
  onSelectTrain: (trainNumber: number) => void;
  highlightedSegment?: HighlightedRouteSegment | null;
  onClearSegment?: () => void;
  onBookTrain?: (trainNumber: number) => void;
  onExpandFullMap?: () => void;
  variant?: 'compact' | 'full';
}

type RoutingMode = 'corridor' | 'transit';

interface ResolvedStopMarker {
  stop: TrainStop;
  position: google.maps.LatLngLiteral;
  role: 'origin' | 'intermediate' | 'destination';
}

interface StationPlaceDetails {
  displayName: string;
  formattedAddress: string | null;
  rating: number | null;
  googleMapsURI: string | null;
}

interface CachedRouteEntry {
  stops: ResolvedStopMarker[];
  distanceText: string;
  durationText: string;
  path: google.maps.LatLngLiteral[];
  boundsLiteral: {
    north: number;
    south: number;
    east: number;
    west: number;
  } | null;
}

// Generic geographic center of India used strictly for initial camera framing
// before Route.computeRoutes() fits bounds to API-returned station locations.
const INITIAL_INDIA_CAMERA = { lat: 21.5, lng: 78.9 };

// Session-only in-memory cache to avoid redundant Routes API calls when switching tabs/trains.
const sessionRouteCache: Record<string, CachedRouteEntry> = {};
const sessionPlaceCache: Record<string, StationPlaceDetails> = {};

function isQuotaExhaustedError(err: unknown): boolean {
  if (!err) return false;
  const record = err as Record<string, unknown>;
  if (record.status === 429 || record.code === 429) return true;
  if (
    record.status === 'RESOURCE_EXHAUSTED' ||
    record.status === 'OVER_QUERY_LIMIT'
  ) {
    return true;
  }
  const msg = String(record.message ?? err).toUpperCase();
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('OVERQUOTAMAPERROR') ||
    msg.includes('QUOTAEXCEEDEDERROR') ||
    msg.includes('QUOTA EXCEEDED') ||
    msg.includes('429')
  );
}

function buildStationQuery(stop: TrainStop): string {
  return `${stop.name} Railway Station, India`;
}

function formatDistanceMeters(meters: number | null | undefined): string {
  if (typeof meters !== 'number' || !Number.isFinite(meters) || meters <= 0) {
    return '—';
  }
  return `${Math.round(meters / 1000).toLocaleString()} km`;
}

function formatDurationMillis(ms: number | null | undefined): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) {
    return '—';
  }
  const totalMins = Math.round(ms / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs === 0) return `${mins}m`;
  return `${hrs}h ${mins}m`;
}

interface StationMarkerProps {
  markerData: ResolvedStopMarker;
  stopIndex: number;
  isSelected: boolean;
  onSelect: (
    code: string,
    marker: google.maps.marker.AdvancedMarkerElement
  ) => void;
}

const StationAdvancedMarker: React.FC<StationMarkerProps> = ({
  markerData,
  stopIndex,
  isSelected,
  onSelect,
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const { stop, position, role } = markerData;

  const badgeColors =
    role === 'destination'
      ? 'bg-[#DF1F26] text-white border-white'
      : role === 'origin'
      ? 'bg-[#111318] text-white border-white'
      : 'bg-white text-[#111318] border-[#111318]';

  return (
    <AdvancedMarker
      ref={markerRef}
      position={position}
      title={`${stop.name} (${stop.code}) — ${stop.time}`}
      zIndex={role === 'intermediate' ? 10 : 25}
      onClick={() => {
        if (marker) {
          onSelect(stop.code, marker);
        }
      }}
    >
      <div
        className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border-2 shadow-md transition-transform cursor-pointer select-none ${badgeColors} ${
          isSelected ? 'scale-110 ring-2 ring-[#DF1F26]/40' : 'hover:scale-105'
        }`}
      >
        <span className="font-mono text-[10px] font-bold leading-none">
          {role === 'origin'
            ? 'DEP'
            : role === 'destination'
            ? 'ARR'
            : `S${stopIndex}`}
        </span>
        <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
          {stop.code}
        </span>
      </div>
    </AdvancedMarker>
  );
};

interface CustomPlacePinProps {
  place: {
    name: string;
    address: string | null;
    rating: number | null;
    uri: string | null;
    location: google.maps.LatLngLiteral;
  };
  onClear: () => void;
}

const CustomSearchedPlaceMarker: React.FC<CustomPlacePinProps> = ({
  place,
  onClear,
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [open, setOpen] = useState(true);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={place.location}
        title={place.name}
        zIndex={35}
        onClick={() => setOpen(true)}
      >
        <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2563EB] text-white border-2 border-white shadow-md text-[11px] font-semibold cursor-pointer">
          <MapPin className="w-3 h-3 shrink-0" />
          <span className="max-w-[120px] truncate">{place.name}</span>
        </div>
      </AdvancedMarker>
      {open && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={260}
          onCloseClick={() => setOpen(false)}
        >
          <div className="p-1 text-[#111318] space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="text-xs font-bold leading-snug">{place.name}</div>
              <button
                type="button"
                onClick={onClear}
                className="text-[10px] text-neutral-500 hover:text-[#DC2626] underline shrink-0 cursor-pointer"
              >
                Remove
              </button>
            </div>
            {place.address && (
              <p className="text-[11px] text-[#525866] leading-snug">
                {place.address}
              </p>
            )}
            <div className="flex items-center justify-between gap-2 pt-1">
              {typeof place.rating === 'number' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-[#D97706]">
                  <Star className="w-3 h-3 fill-[#D97706]" />
                  {place.rating.toFixed(1)}
                </span>
              )}
              {place.uri && (
                <a
                  href={place.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#DF1F26] hover:underline"
                >
                  Open in Google Maps
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

interface MapControllerProps {
  activeTrain: TrainSnapshot;
  activeStops: TrainStop[];
  routingMode: RoutingMode;
  showTransitLayer: boolean;
  onRouteResolved: (meta: {
    stops: ResolvedStopMarker[];
    distanceText: string;
    durationText: string;
    loading: boolean;
    error: string | null;
  }) => void;
  focusPosition: google.maps.LatLngLiteral | null;
}

const CorridorRouteLayer: React.FC<MapControllerProps> = ({
  activeTrain,
  activeStops,
  routingMode,
  showTransitLayer,
  onRouteResolved,
  focusPosition,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const mapsLib = useMapsLibrary('maps');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const transitLayerRef = useRef<google.maps.TransitLayer | null>(null);

  // Manage live Google Maps Transit Layer (rail & transit tracks)
  useEffect(() => {
    if (!map || !mapsLib) return;
    if (showTransitLayer) {
      if (!transitLayerRef.current) {
        transitLayerRef.current = new mapsLib.TransitLayer();
      }
      transitLayerRef.current.setMap(map);
    } else if (transitLayerRef.current) {
      transitLayerRef.current.setMap(null);
    }
    return () => {
      if (transitLayerRef.current) {
        transitLayerRef.current.setMap(null);
      }
    };
  }, [map, mapsLib, showTransitLayer]);

  // Smooth pan when user selects a station or searched place
  useEffect(() => {
    if (!map || !focusPosition) return;
    map.panTo(focusPosition);
    const currentZoom = map.getZoom() ?? 5;
    if (currentZoom < 8) {
      map.setZoom(8);
    }
  }, [map, focusPosition]);

  // Compute & draw route using Maps JS Routes Library (Route.computeRoutes)
  // Official docs: https://developers.google.com/maps/documentation/javascript/routes?utm_campaign=gmp_mcp_codeassist_v1_aistudio
  useEffect(() => {
    if (!map || !routesLib || !mapsLib || activeStops.length < 2) return;

    let cancelled = false;

    const clearPolylines = () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };

    const drawCachedRoute = (cached: CachedRouteEntry) => {
      clearPolylines();
      if (cached.path.length > 0) {
        const line = new mapsLib.Polyline({
          path: cached.path,
          geodesic: true,
          strokeColor: '#DF1F26',
          strokeOpacity: 0.92,
          strokeWeight: 4,
          map,
        });
        polylinesRef.current = [line];
      }
      if (cached.boundsLiteral) {
        map.fitBounds(cached.boundsLiteral, 42);
      }
      onRouteResolved({
        stops: cached.stops,
        distanceText: cached.distanceText,
        durationText: cached.durationText,
        loading: false,
        error: null,
      });
    };

    const firstStop = activeStops[0];
    const lastStop = activeStops[activeStops.length - 1];
    const cacheKey = `${activeTrain.trainNumber}:${routingMode}:${firstStop.code}:${lastStop.code}:${activeStops.length}`;

    if (sessionRouteCache[cacheKey]) {
      drawCachedRoute(sessionRouteCache[cacheKey]);
      return () => {
        cancelled = true;
        clearPolylines();
      };
    }

    clearPolylines();
    onRouteResolved({
      stops: [],
      distanceText: '—',
      durationText: '—',
      loading: true,
      error: null,
    });

    const intermediateStops = activeStops.slice(1, -1);

    const request: google.maps.routes.ComputeRoutesRequest =
      routingMode === 'transit'
        ? {
            origin: buildStationQuery(firstStop),
            destination: buildStationQuery(lastStop),
            travelMode: 'TRANSIT',
            language: 'en',
            region: 'IN',
            fields: [
              'path',
              'distanceMeters',
              'durationMillis',
              'viewport',
              'legs',
              'localizedValues',
            ],
          }
        : {
            origin: buildStationQuery(firstStop),
            destination: buildStationQuery(lastStop),
            intermediates: intermediateStops.map((s) => ({
              location: buildStationQuery(s),
            })),
            travelMode: 'DRIVING',
            language: 'en',
            region: 'IN',
            fields: [
              'path',
              'distanceMeters',
              'durationMillis',
              'viewport',
              'legs',
              'localizedValues',
            ],
          };

    routesLib.Route.computeRoutes(request)
      .then((response) => {
        if (cancelled) return;
        const primaryRoute = response?.routes?.[0];
        if (!primaryRoute) {
          onRouteResolved({
            stops: [],
            distanceText: '—',
            durationText: '—',
            loading: false,
            error:
              routingMode === 'transit'
                ? 'No live transit timetable route was returned for this corridor right now. Switch to Multi-Stop Corridor mode to view all stations.'
                : 'No route returned for this station pair.',
          });
          return;
        }

        // Render polylines natively with primaryRoute.createPolylines()
        const generatedPolylines = primaryRoute.createPolylines();
        generatedPolylines.forEach((polyline) => {
          polyline.setOptions({
            strokeColor: '#DF1F26',
            strokeOpacity: 0.92,
            strokeWeight: 4,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = generatedPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 42);
        }

        // Extract exact Google-returned station locations from route.legs
        const legs = primaryRoute.legs ?? [];
        const resolvedMarkers: ResolvedStopMarker[] = [];

        if (routingMode === 'corridor' && legs.length >= activeStops.length - 1) {
          const firstLoc = legs[0]?.startLocation;
          if (firstLoc) {
            resolvedMarkers.push({
              stop: activeStops[0],
              position: { lat: firstLoc.lat, lng: firstLoc.lng },
              role: 'origin',
            });
          }
          for (let i = 0; i < legs.length; i++) {
            const stopObj = activeStops[i + 1];
            const endLoc = legs[i]?.endLocation;
            if (stopObj && endLoc) {
              resolvedMarkers.push({
                stop: stopObj,
                position: { lat: endLoc.lat, lng: endLoc.lng },
                role: i === legs.length - 1 ? 'destination' : 'intermediate',
              });
            }
          }
        } else if (legs.length > 0) {
          const startLoc = legs[0]?.startLocation;
          const endLoc = legs[legs.length - 1]?.endLocation;
          if (startLoc) {
            resolvedMarkers.push({
              stop: firstStop,
              position: { lat: startLoc.lat, lng: startLoc.lng },
              role: 'origin',
            });
          }
          if (endLoc) {
            resolvedMarkers.push({
              stop: lastStop,
              position: { lat: endLoc.lat, lng: endLoc.lng },
              role: 'destination',
            });
          }
        }

        const distanceText =
          primaryRoute.localizedValues?.distance ||
          formatDistanceMeters(primaryRoute.distanceMeters);
        const durationText =
          primaryRoute.localizedValues?.duration ||
          formatDurationMillis(primaryRoute.durationMillis);

        const pathPoints: google.maps.LatLngLiteral[] = (
          primaryRoute.path ?? []
        ).map((pt) => ({ lat: pt.lat, lng: pt.lng }));

        const boundsLiteral = primaryRoute.viewport
          ? primaryRoute.viewport.toJSON()
          : null;

        sessionRouteCache[cacheKey] = {
          stops: resolvedMarkers,
          distanceText,
          durationText,
          path: pathPoints,
          boundsLiteral,
        };

        onRouteResolved({
          stops: resolvedMarkers,
          distanceText,
          durationText,
          loading: false,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error('Google Maps Routes API error:', err);
        if (isQuotaExhaustedError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onRouteResolved({
          stops: [],
          distanceText: '—',
          durationText: '—',
          loading: false,
          error:
            'Unable to compute live route on Google Maps right now. Check API connectivity or try another mode.',
        });
      });

    return () => {
      cancelled = true;
      clearPolylines();
    };
  }, [map, routesLib, mapsLib, activeTrain.trainNumber, activeStops, routingMode, onRouteResolved]);

  return null;
};

export const CorridorMap: React.FC<CorridorMapProps> = ({
  trains,
  selectedTrainNumber,
  onSelectTrain,
  highlightedSegment = null,
  onClearSegment,
  onBookTrain,
  onExpandFullMap,
  variant = 'compact',
}) => {
  const placesLib = useMapsLibrary('places');

  const activeTrain =
    trains.find((t) => t.trainNumber === selectedTrainNumber) ?? trains[0];

  const [routingMode, setRoutingMode] = useState<RoutingMode>('corridor');
  const [showTransitLayer, setShowTransitLayer] = useState<boolean>(true);
  const [routeMeta, setRouteMeta] = useState<{
    stops: ResolvedStopMarker[];
    distanceText: string;
    durationText: string;
    loading: boolean;
    error: string | null;
  }>({
    stops: [],
    distanceText: '—',
    durationText: '—',
    loading: true,
    error: null,
  });

  const [selectedStopCode, setSelectedStopCode] = useState<string | null>(null);
  const [selectedMarkerEl, setSelectedMarkerEl] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [focusPosition, setFocusPosition] =
    useState<google.maps.LatLngLiteral | null>(null);

  // On-demand Google Places (New) details for clicked station
  const [placeDetailsMap, setPlaceDetailsMap] = useState<
    Record<string, StationPlaceDetails>
  >({});
  const [placeLoadingCode, setPlaceLoadingCode] = useState<string | null>(null);
  const [placeError, setPlaceError] = useState<string | null>(null);

  // Live Google Places station search (Full Map mode)
  const [stationSearchQuery, setStationSearchQuery] = useState('');
  const [stationSearchLoading, setStationSearchLoading] = useState(false);
  const [stationSearchError, setStationSearchError] = useState<string | null>(
    null
  );
  const [searchedPlace, setSearchedPlace] = useState<{
    name: string;
    address: string | null;
    rating: number | null;
    uri: string | null;
    location: google.maps.LatLngLiteral;
  } | null>(null);

  // Determine active stop slice (either searched From->To segment or full train corridor)
  const activeSegmentMatchesTrain =
    highlightedSegment !== null &&
    highlightedSegment.trainNumber === activeTrain.trainNumber;

  const activeStops = useMemo(() => {
    if (!activeSegmentMatchesTrain || !highlightedSegment) {
      return activeTrain.stops;
    }
    const fromIdx = activeTrain.stops.findIndex(
      (s) => s.code === highlightedSegment.fromCode
    );
    const toIdx = activeTrain.stops.findIndex(
      (s) => s.code === highlightedSegment.toCode
    );
    if (fromIdx !== -1 && toIdx !== -1 && toIdx > fromIdx) {
      return activeTrain.stops.slice(fromIdx, toIdx + 1);
    }
    return activeTrain.stops;
  }, [activeSegmentMatchesTrain, highlightedSegment, activeTrain.stops]);

  // Reset open InfoWindow when switching trains or segments
  useEffect(() => {
    setSelectedStopCode(null);
    setSelectedMarkerEl(null);
    setPlaceError(null);
  }, [activeTrain.trainNumber, activeStops, routingMode]);

  const handleRouteResolved = useCallback(
    (meta: {
      stops: ResolvedStopMarker[];
      distanceText: string;
      durationText: string;
      loading: boolean;
      error: string | null;
    }) => {
      setRouteMeta(meta);
    },
    []
  );

  const handleMarkerClick = useCallback(
    (code: string, marker: google.maps.marker.AdvancedMarkerElement) => {
      setSelectedStopCode(code);
      setSelectedMarkerEl(marker);
      setPlaceError(null);
    },
    []
  );

  // On-demand Places API (New) lookup via Place.searchByText()
  // Official docs: https://developers.google.com/maps/documentation/javascript/place-search?utm_campaign=gmp_mcp_codeassist_v1_aistudio
  const handleLoadStationDetails = async (stop: TrainStop) => {
    if (sessionPlaceCache[stop.code]) {
      setPlaceDetailsMap((prev) => ({
        ...prev,
        [stop.code]: sessionPlaceCache[stop.code],
      }));
      return;
    }
    if (!placesLib) return;

    setPlaceLoadingCode(stop.code);
    setPlaceError(null);
    try {
      const { places } = await placesLib.Place.searchByText({
        textQuery: buildStationQuery(stop),
        fields: [
          'displayName',
          'formattedAddress',
          'location',
          'rating',
          'googleMapsURI',
        ],
        maxResultCount: 1,
        language: 'en',
        region: 'IN',
        internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
      });

      const found = places?.[0];
      if (!found) {
        setPlaceError('No additional station details returned.');
        return;
      }

      const details: StationPlaceDetails = {
        displayName: found.displayName || `${stop.name} Railway Station`,
        formattedAddress: found.formattedAddress ?? null,
        rating: typeof found.rating === 'number' ? found.rating : null,
        googleMapsURI: found.googleMapsURI ?? null,
      };
      sessionPlaceCache[stop.code] = details;
      setPlaceDetailsMap((prev) => ({ ...prev, [stop.code]: details }));
    } catch (err: unknown) {
      console.error('Google Places searchByText error:', err);
      if (isQuotaExhaustedError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      setPlaceError('Could not load station details from Google Places.');
    } finally {
      setPlaceLoadingCode(null);
    }
  };

  // Live Google Places station lookup bar (Full Map mode)
  const handleStationLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = stationSearchQuery.trim();
    if (!q || !placesLib) return;

    setStationSearchLoading(true);
    setStationSearchError(null);
    try {
      const { places } = await placesLib.Place.searchByText({
        textQuery: q.toLowerCase().includes('station')
          ? q
          : `${q} railway station, India`,
        fields: [
          'displayName',
          'formattedAddress',
          'location',
          'rating',
          'googleMapsURI',
        ],
        maxResultCount: 1,
        language: 'en',
        region: 'IN',
        internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
      });

      const found = places?.[0];
      if (!found || !found.location) {
        setStationSearchError(`No station found on Google Maps for "${q}".`);
        return;
      }

      const loc: google.maps.LatLngLiteral = {
        lat: found.location.lat(),
        lng: found.location.lng(),
      };
      setSearchedPlace({
        name: found.displayName || q,
        address: found.formattedAddress ?? null,
        rating: typeof found.rating === 'number' ? found.rating : null,
        uri: found.googleMapsURI ?? null,
        location: loc,
      });
      setFocusPosition(loc);
    } catch (err: unknown) {
      console.error('Station search error:', err);
      if (isQuotaExhaustedError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      setStationSearchError('Unable to search Google Maps Places right now.');
    } finally {
      setStationSearchLoading(false);
    }
  };

  const selectedStopMarker =
    routeMeta.stops.find((s) => s.stop.code === selectedStopCode) ?? null;
  const selectedPlaceInfo = selectedStopCode
    ? placeDetailsMap[selectedStopCode] ?? sessionPlaceCache[selectedStopCode]
    : null;

  const hasApiKey = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);
  const mapHeightClass =
    variant === 'full' ? 'h-[480px] lg:h-[540px]' : 'h-[310px]';

  return (
    <div className="flex flex-col h-full justify-between gap-4">
      {/* Top Toolbar: Mode & Transit Layer Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="inline-flex items-center p-0.5 bg-[#F2F4F7] rounded-lg border border-neutral-200/80">
            <button
              type="button"
              onClick={() => setRoutingMode('corridor')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                routingMode === 'corridor'
                  ? 'bg-white text-[#111318] shadow-xs'
                  : 'text-[#525866] hover:text-[#111318]'
              }`}
            >
              All Stops
            </button>
            <button
              type="button"
              onClick={() => setRoutingMode('transit')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                routingMode === 'transit'
                  ? 'bg-white text-[#111318] shadow-xs'
                  : 'text-[#525866] hover:text-[#111318]'
              }`}
            >
              Transit Mode
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowTransitLayer((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer ${
              showTransitLayer
                ? 'bg-[#111318] text-white border-[#111318]'
                : 'bg-white text-[#525866] border-neutral-200 hover:text-[#111318]'
            }`}
          >
            <Layers className="w-3 h-3" />
            Rail Layer
          </button>
        </div>

        {variant === 'compact' && onExpandFullMap && (
          <button
            type="button"
            onClick={onExpandFullMap}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[#111318] bg-[#F2F4F7] hover:bg-neutral-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Maximize2 className="w-3 h-3" />
            Full Map
          </button>
        )}

        {variant === 'full' && (
          <form
            onSubmit={handleStationLookupSubmit}
            className="flex items-center gap-2 w-full sm:w-auto"
          >
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={stationSearchQuery}
                onChange={(e) => setStationSearchQuery(e.target.value)}
                placeholder="Locate any station on Google Maps..."
                className="w-full h-8 pl-8 pr-3 text-xs text-[#111318] bg-[#F5F6F8] border border-neutral-200 focus:border-[#111318] focus:bg-white rounded-lg focus:outline-none transition-colors"
              />
            </div>
            <button
              type="submit"
              disabled={stationSearchLoading}
              className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-white bg-[#111318] hover:bg-neutral-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {stationSearchLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Navigation className="w-3.5 h-3.5" />
              )}
              Locate
            </button>
          </form>
        )}
      </div>

      {stationSearchError && (
        <div className="text-xs font-medium text-[#DC2626]">
          {stationSearchError}
        </div>
      )}

      {/* Highlighted From -> To Segment Banner */}
      {activeSegmentMatchesTrain && highlightedSegment && (
        <div className="px-3.5 py-2 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-between gap-2 text-xs">
          <span className="text-[#991B1B] font-medium">
            Showing searched segment:{' '}
            <strong className="font-mono">
              {activeStops[0]?.name} ({highlightedSegment.fromCode}) →{' '}
              {activeStops[activeStops.length - 1]?.name} (
              {highlightedSegment.toCode})
            </strong>
          </span>
          {onClearSegment && (
            <button
              type="button"
              onClick={onClearSegment}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#991B1B] hover:underline shrink-0 cursor-pointer"
            >
              <X className="w-3 h-3" />
              Full Route
            </button>
          )}
        </div>
      )}

      {/* Interactive Google Map Canvas */}
      <div className="relative bg-[#F5F6F8] border border-neutral-200/90 rounded-xl overflow-hidden">
        {!hasApiKey ? (
          <div
            className={`w-full ${mapHeightClass} flex flex-col items-center justify-center p-6 text-center text-xs text-[#525866] gap-2`}
          >
            <MapPin className="w-5 h-5 text-[#DF1F26]" />
            <p className="font-semibold text-[#111318]">
              Google Maps API key not detected
            </p>
            <p className="max-w-xs">
              Configure <code>VITE_GOOGLE_MAPS_API_KEY</code> in your AI Studio
              Google Maps settings to enable live corridor routing.
            </p>
          </div>
        ) : (
          <div className={`w-full ${mapHeightClass} relative`}>
            <GoogleMap
              style={{ width: '100%', height: '100%' }}
              mapId="DEMO_MAP_ID"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              defaultCenter={INITIAL_INDIA_CAMERA}
              defaultZoom={4.5}
              gestureHandling="greedy"
              streetViewControl={false}
              mapTypeControl={variant === 'full'}
              fullscreenControl={variant === 'full'}
              zoomControl={true}
            >
              <CorridorRouteLayer
                activeTrain={activeTrain}
                activeStops={activeStops}
                routingMode={routingMode}
                showTransitLayer={showTransitLayer}
                onRouteResolved={handleRouteResolved}
                focusPosition={focusPosition}
              />

              {routeMeta.stops.map((m, idx) => (
                <StationAdvancedMarker
                  key={`${activeTrain.trainNumber}-${m.stop.code}`}
                  markerData={m}
                  stopIndex={idx}
                  isSelected={selectedStopCode === m.stop.code}
                  onSelect={handleMarkerClick}
                />
              ))}

              {searchedPlace && (
                <CustomSearchedPlaceMarker
                  place={searchedPlace}
                  onClear={() => setSearchedPlace(null)}
                />
              )}

              {selectedStopMarker && selectedMarkerEl && (
                <InfoWindow
                  anchor={selectedMarkerEl}
                  maxWidth={270}
                  onCloseClick={() => {
                    setSelectedStopCode(null);
                    setSelectedMarkerEl(null);
                  }}
                >
                  <div className="p-1 text-[#111318] space-y-2">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold text-[#DF1F26]">
                          {selectedStopMarker.stop.code} ·{' '}
                          {selectedStopMarker.role.toUpperCase()}
                        </span>
                        <span className="font-mono text-[11px] font-semibold tabular-nums">
                          {selectedStopMarker.stop.time}
                        </span>
                      </div>
                      <div className="text-sm font-bold leading-snug mt-0.5">
                        {selectedStopMarker.stop.name}
                      </div>
                      <div className="text-[11px] text-[#525866] font-mono tabular-nums">
                        {activeTrain.trainNumber} {activeTrain.trainName} ·{' '}
                        {selectedStopMarker.stop.km} km
                      </div>
                    </div>

                    <div className="pt-1.5 border-t border-neutral-200 flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span
                        className={
                          activeTrain.availableSeats > 0
                            ? 'text-[#16A34A] font-semibold'
                            : 'text-[#DF1F26] font-semibold'
                        }
                      >
                        Seats: {activeTrain.bookedSeats}/{activeTrain.totalSeats}
                      </span>
                      <span className="text-[#D97706] font-semibold">
                        WL: {activeTrain.waitingCount}/{activeTrain.maxWaiting}
                      </span>
                    </div>

                    {selectedPlaceInfo ? (
                      <div className="pt-1.5 border-t border-neutral-200 space-y-1">
                        {selectedPlaceInfo.formattedAddress && (
                          <p className="text-[11px] text-[#525866] leading-snug">
                            {selectedPlaceInfo.formattedAddress}
                          </p>
                        )}
                        <div className="flex items-center justify-between gap-2">
                          {typeof selectedPlaceInfo.rating === 'number' && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-[#D97706]">
                              <Star className="w-3 h-3 fill-[#D97706]" />
                              {selectedPlaceInfo.rating.toFixed(1)}
                            </span>
                          )}
                          {selectedPlaceInfo.googleMapsURI && (
                            <a
                              href={selectedPlaceInfo.googleMapsURI}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#DF1F26] hover:underline"
                            >
                              Open in Google Maps
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          void handleLoadStationDetails(selectedStopMarker.stop)
                        }
                        disabled={
                          placeLoadingCode === selectedStopMarker.stop.code
                        }
                        className="w-full py-1.5 px-2.5 text-[11px] font-semibold text-[#111318] bg-[#F2F4F7] hover:bg-neutral-200 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {placeLoadingCode === selectedStopMarker.stop.code ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            Loading station info...
                          </>
                        ) : (
                          <>
                            <MapPin className="w-3 h-3 text-[#DF1F26]" />
                            Load Google Place Info
                          </>
                        )}
                      </button>
                    )}

                    {placeError && (
                      <p className="text-[11px] text-[#DC2626]">{placeError}</p>
                    )}
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>

            {/* Subtle Loading Indicator */}
            {routeMeta.loading && (
              <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs border border-neutral-200 rounded-lg px-3 py-1.5 shadow-sm flex items-center gap-2 text-xs font-medium text-[#111318]">
                <Loader2 className="w-3.5 h-3.5 text-[#DF1F26] animate-spin" />
                Computing Google Maps corridor...
              </div>
            )}

            {/* Route Error Overlay */}
            {!routeMeta.loading && routeMeta.error && (
              <div className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-xs border border-amber-200 rounded-lg px-3 py-2 shadow-sm text-xs text-[#92400E]">
                {routeMeta.error}
              </div>
            )}
          </div>
        )}

        {/* Bottom Route Telemetry Strip */}
        <div className="px-4 py-3 bg-white border-t border-neutral-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="min-w-0">
            <span className="font-semibold text-[#111318]">
              {activeTrain.trainNumber} {activeTrain.trainName}
            </span>
            <span className="text-neutral-300 mx-2">·</span>
            <span className="text-[#525866]">
              {activeStops[0]?.name} → {activeStops[activeStops.length - 1]?.name}
            </span>
          </div>
          <div className="font-mono tabular-nums text-[#525866] shrink-0">
            Google Routes: {routeMeta.distanceText} · {routeMeta.durationText}
          </div>
        </div>
      </div>

      {/* Interactive Station Stop Strip (Full Mode) */}
      {variant === 'full' && (
        <div className="bg-white border border-neutral-200/90 rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-xs font-semibold text-[#111318]">
                Station Stops — Click a stop to focus on Google Maps
              </h3>
              <p className="text-[11px] text-[#525866]">
                Every marker position is resolved live via Google Maps Platform Routes API
              </p>
            </div>
            {onBookTrain && (
              <button
                type="button"
                onClick={() => onBookTrain(activeTrain.trainNumber)}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#DF1F26] hover:bg-[#BF1920] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Book Train {activeTrain.trainNumber}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {activeStops.map((stop, idx) => {
              const resolved = routeMeta.stops.find(
                (m) => m.stop.code === stop.code
              );
              const isEndpoint = idx === 0 || idx === activeStops.length - 1;
              return (
                <button
                  key={stop.code}
                  type="button"
                  onClick={() => {
                    if (resolved) {
                      setFocusPosition({ ...resolved.position });
                      setSelectedStopCode(stop.code);
                    }
                  }}
                  disabled={!resolved}
                  className={`text-left p-3 rounded-xl border transition-colors cursor-pointer disabled:opacity-60 ${
                    selectedStopCode === stop.code
                      ? 'bg-[#111318] text-white border-[#111318]'
                      : 'bg-[#F9FAFB] text-[#111318] border-neutral-200 hover:border-neutral-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                    <span
                      className={
                        idx === activeStops.length - 1
                          ? 'text-[#DF1F26] font-bold'
                          : isEndpoint
                          ? 'font-bold'
                          : selectedStopCode === stop.code
                          ? 'text-neutral-400'
                          : 'text-[#525866]'
                      }
                    >
                      {stop.code}
                    </span>
                    <span className="tabular-nums">{stop.time}</span>
                  </div>
                  <div className="mt-1 text-xs font-semibold truncate">
                    {stop.name}
                  </div>
                  <div
                    className={`mt-0.5 font-mono text-[10px] tabular-nums ${
                      selectedStopCode === stop.code
                        ? 'text-neutral-400'
                        : 'text-[#525866]'
                    }`}
                  >
                    {stop.km} km
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Clickable Fleet Corridor Selector Cards */}
      <div
        className={
          variant === 'full'
            ? 'grid grid-cols-1 md:grid-cols-3 gap-3'
            : 'space-y-2'
        }
      >
        {trains.map((t) => {
          const isSelected = t.trainNumber === selectedTrainNumber;
          const pct = Math.round((t.bookedSeats / Math.max(1, t.totalSeats)) * 100);
          return (
            <button
              key={t.trainNumber}
              type="button"
              onClick={() => onSelectTrain(t.trainNumber)}
              className={`w-full text-left px-3.5 py-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                isSelected
                  ? 'bg-[#111318] text-white border-[#111318]'
                  : 'bg-white text-[#111318] border-neutral-200 hover:border-neutral-400'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <TrainFront
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isSelected ? 'text-[#DF1F26]' : 'text-neutral-400'
                    }`}
                  />
                  <span className="font-mono tabular-nums">{t.trainNumber}</span>
                  <span className="truncate">{t.trainName}</span>
                </div>
                <div
                  className={`mt-0.5 text-[11px] truncate ${
                    isSelected ? 'text-neutral-400' : 'text-[#525866]'
                  }`}
                >
                  {t.route}
                </div>
              </div>
              <div className="text-right font-mono text-xs tabular-nums shrink-0">
                <div className="font-semibold">
                  {t.bookedSeats}/{t.totalSeats} ({pct}%)
                </div>
                <div
                  className={`text-[11px] ${
                    t.waitingCount > 0
                      ? 'text-amber-400'
                      : isSelected
                      ? 'text-neutral-400'
                      : 'text-[#525866]'
                  }`}
                >
                  WL {t.waitingCount}/{t.maxWaiting}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
