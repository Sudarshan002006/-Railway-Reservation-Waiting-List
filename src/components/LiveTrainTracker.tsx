import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Map as MapIcon,
  Radio,
  RefreshCw,
  Search,
  Smartphone,
  Ticket,
  TrainFront,
} from 'lucide-react';
import type { TrainSnapshot } from '../dsa/ReservationEngine';

interface LiveStopStatus {
  name: string;
  code: string;
  scheduledTime: string;
  actualOrEta: string;
  status: 'departed' | 'current' | 'upcoming';
  delayText: string;
  platform: string;
  distanceKm: number | null;
}

interface LiveTrainPayload {
  trainNumber: string;
  trainName: string;
  routeSummary: string;
  runningStatus: string;
  delayMinutes: number | null;
  currentStation: string;
  currentStationCode: string;
  nextStation: string;
  nextStationEta: string;
  platformHint: string;
  lastUpdated: string;
  summary: string;
  stops: LiveStopStatus[];
}

interface GroundingSource {
  title: string;
  uri: string;
}

interface LiveStatusResponse {
  ok: boolean;
  data?: LiveTrainPayload;
  sources?: GroundingSource[];
  fetchedAt?: string;
  startDay?: 'today' | 'yesterday';
  error?: string;
}

interface LiveTrainTrackerProps {
  trains: TrainSnapshot[];
  selectedTrainNumber: number;
  onSelectFleetTrain: (trainNumber: number) => void;
  onOpenOnGoogleMaps: (trainNumber: number) => void;
  onBookFleetTrain: (trainNumber: number) => void;
}

const WHERE_IS_MY_TRAIN_PLAY_URL =
  'https://play.google.com/store/apps/details?id=com.whereismytrain.android';
const NTES_URL = 'https://enquiry.indianrail.gov.in/mntes/';

export const LiveTrainTracker: React.FC<LiveTrainTrackerProps> = ({
  trains,
  selectedTrainNumber,
  onSelectFleetTrain,
  onOpenOnGoogleMaps,
  onBookFleetTrain,
}) => {
  const [activeTrainNo, setActiveTrainNo] = useState<string>(
    String(selectedTrainNumber)
  );
  const [inputTrainNo, setInputTrainNo] = useState<string>(
    String(selectedTrainNumber)
  );
  const [startDay, setStartDay] = useState<'today' | 'yesterday'>('today');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [liveData, setLiveData] = useState<LiveTrainPayload | null>(null);
  const [sources, setSources] = useState<GroundingSource[]>([]);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [inputError, setInputError] = useState<string | null>(null);

  useEffect(() => {
    const nextStr = String(selectedTrainNumber);
    setActiveTrainNo(nextStr);
    setInputTrainNo(nextStr);
  }, [selectedTrainNumber]);

  const fetchLiveStatus = useCallback(
    async (trainNo: string, day: 'today' | 'yesterday') => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/live-train-status/${encodeURIComponent(trainNo)}?date=${encodeURIComponent(day)}`
        );
        const json = (await res.json()) as LiveStatusResponse;
        if (!res.ok || !json.ok || !json.data) {
          setError(
            json.error ||
              'Unable to retrieve live running status for this train right now.'
          );
          return;
        }
        setLiveData(json.data);
        setSources(json.sources ?? []);
        setFetchedAt(json.fetchedAt ?? new Date().toISOString());
      } catch {
        setError(
          'Network error contacting the live train status service. Please retry or open Where is my Train / NTES directly.'
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchLiveStatus(activeTrainNo, startDay);
  }, [activeTrainNo, startDay, fetchLiveStatus]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputTrainNo.trim();
    if (!/^\d{4,5}$/.test(cleaned)) {
      setInputError('Enter a valid 4- or 5-digit train number (e.g. 12951, 12301).');
      return;
    }
    setInputError(null);
    const num = Number(cleaned);
    if (trains.some((t) => t.trainNumber === num)) {
      onSelectFleetTrain(num);
    }
    setActiveTrainNo(cleaned);
  };

  const matchingFleetTrain =
    trains.find((t) => String(t.trainNumber) === activeTrainNo) ?? null;

  const googleLiveSearchUrl = `https://www.google.com/search?q=${encodeURIComponent(
    `${activeTrainNo} live train running status`
  )}`;

  // Fallback display stops from fleet timetable while initial fetch runs
  const displayStops: LiveStopStatus[] =
    liveData && liveData.stops.length > 0
      ? liveData.stops
      : matchingFleetTrain
      ? matchingFleetTrain.stops.map((s) => ({
          name: s.name,
          code: s.code,
          scheduledTime: s.time,
          actualOrEta: 'Loading...',
          status: 'upcoming',
          delayText: '—',
          platform: '—',
          distanceKm: s.km,
        }))
      : [];

  const isDelayed =
    typeof liveData?.delayMinutes === 'number' && liveData.delayMinutes > 5;
  const isOnTime =
    liveData !== null &&
    (liveData.delayMinutes === 0 ||
      liveData.runningStatus.toLowerCase().includes('on time'));

  return (
    <div className="space-y-5">
      {/* Top Header & Any-Train Live Lookup Bar */}
      <section className="bg-white border border-neutral-200/90 rounded-2xl shadow-[0_1px_3px_rgba(16,24,40,0.04)] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-[#DF1F26]" />
              <h1 className="text-xl font-bold tracking-tight text-[#111318]">
                Where is My Train — Live Running Status
              </h1>
            </div>
            <p className="mt-1 text-xs text-[#525866] max-w-2xl">
              Live Indian Railways running status, station-by-station progress timeline, and direct handoff to the{' '}
              <strong className="text-[#111318]">Where is my Train</strong> app, Google Live Status, and Indian Railways NTES.
            </p>
          </div>

          {/* Direct External App Handoff Links */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={WHERE_IS_MY_TRAIN_PLAY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#111318] hover:bg-neutral-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Smartphone className="w-3.5 h-3.5 text-[#DF1F26]" />
              Where is my Train App
              <ExternalLink className="w-3 h-3 text-neutral-400" />
            </a>
            <a
              href={googleLiveSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111318] bg-white hover:bg-neutral-50 border border-neutral-200 rounded-lg transition-colors whitespace-nowrap"
            >
              Google Live Status
              <ExternalLink className="w-3 h-3 text-neutral-400" />
            </a>
            <a
              href={NTES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111318] bg-white hover:bg-neutral-50 border border-neutral-200 rounded-lg transition-colors whitespace-nowrap"
            >
              NTES Official
              <ExternalLink className="w-3 h-3 text-neutral-400" />
            </a>
          </div>
        </div>

        {/* Fleet Train Quick Tabs + Any 5-Digit Train Search */}
        <div className="pt-3 border-t border-neutral-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F2F4F7] rounded-xl">
            {trains.map((t) => {
              const active = String(t.trainNumber) === activeTrainNo;
              return (
                <button
                  key={t.trainNumber}
                  type="button"
                  onClick={() => {
                    setInputError(null);
                    onSelectFleetTrain(t.trainNumber);
                    setActiveTrainNo(String(t.trainNumber));
                    setInputTrainNo(String(t.trainNumber));
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#111318] text-white shadow-xs'
                      : 'text-[#525866] hover:text-[#111318]'
                  }`}
                >
                  <span className="font-mono font-semibold tabular-nums">
                    {t.trainNumber}
                  </span>{' '}
                  {t.trainName.replace(' Express', '')}
                </button>
              );
            })}
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-wrap items-center gap-2"
          >
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                inputMode="numeric"
                value={inputTrainNo}
                onChange={(e) => setInputTrainNo(e.target.value)}
                placeholder="Any train no. (e.g. 12301)"
                className="h-9 w-48 pl-8 pr-3 text-xs font-mono tabular-nums text-[#111318] bg-[#F5F6F8] border border-neutral-200 focus:border-[#111318] focus:bg-white rounded-xl focus:outline-none transition-colors"
              />
            </div>

            <div className="inline-flex items-center p-0.5 bg-[#F2F4F7] rounded-lg border border-neutral-200/80">
              {(['today', 'yesterday'] as const).map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setStartDay(day)}
                  className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md capitalize transition-colors cursor-pointer ${
                    startDay === day
                      ? 'bg-white text-[#111318] shadow-xs'
                      : 'text-[#525866] hover:text-[#111318]'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-9 px-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#DF1F26] hover:bg-[#BF1920] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <TrainFront className="w-3.5 h-3.5" />
              )}
              Spot Train
            </button>

            <button
              type="button"
              onClick={() => void fetchLiveStatus(activeTrainNo, startDay)}
              disabled={loading}
              title="Refresh live running status"
              aria-label="Refresh live running status"
              className="h-9 w-9 inline-flex items-center justify-center text-[#111318] bg-[#F5F6F8] hover:bg-neutral-200 border border-neutral-200 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
              />
            </button>
          </form>
        </div>

        {inputError && (
          <p className="text-xs font-medium text-[#DC2626]">{inputError}</p>
        )}
      </section>

      {/* Main Split: Live Running Timeline (Left 8 cols) + Fleet Sync & Status Summary (Right 4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Where-is-my-Train Vertical Live Station Timeline */}
        <section className="xl:col-span-8 bg-white border border-neutral-200/90 rounded-2xl shadow-[0_1px_3px_rgba(16,24,40,0.04)] overflow-hidden">
          {/* Dark Graphite Live Telemetry Header */}
          <div className="bg-[#111318] text-white px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-mono text-xs text-neutral-400">
                <span className="font-bold text-white tabular-nums">
                  {activeTrainNo}
                </span>
                <span>·</span>
                <span className="truncate">
                  {liveData?.routeSummary ??
                    matchingFleetTrain?.route ??
                    'Indian Railways Live Corridor'}
                </span>
              </div>
              <h2 className="mt-1 text-base font-bold text-white truncate">
                {liveData?.trainName ??
                  matchingFleetTrain?.trainName ??
                  `Train ${activeTrainNo}`}
              </h2>
            </div>

            <div className="text-right shrink-0">
              <div
                className={`font-mono text-xs font-semibold ${
                  loading
                    ? 'text-neutral-300'
                    : isDelayed
                    ? 'text-amber-400'
                    : isOnTime
                    ? 'text-emerald-400'
                    : 'text-white'
                }`}
              >
                {loading
                  ? 'SPOT CHECKING LIVE STATUS...'
                  : liveData?.runningStatus ?? 'Awaiting update'}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-neutral-400 tabular-nums">
                {fetchedAt
                  ? `Checked ${new Date(fetchedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}`
                  : 'Real-time rail status'}
              </div>
            </div>
          </div>

          {/* 3-Column Live Snapshot Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 border-b border-neutral-200 bg-[#F9FAFB]">
            <div className="p-4">
              <div className="text-[11px] font-medium text-[#525866]">
                Current / Last Station
              </div>
              <div className="mt-1 text-sm font-bold text-[#111318] truncate">
                {loading
                  ? 'Locating...'
                  : liveData?.currentStation ?? '—'}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[#525866]">
                Code: {liveData?.currentStationCode ?? '—'} · PF:{' '}
                {liveData?.platformHint ?? '—'}
              </div>
            </div>

            <div className="p-4">
              <div className="text-[11px] font-medium text-[#525866]">
                Next Upcoming Halt
              </div>
              <div className="mt-1 text-sm font-bold text-[#111318] truncate">
                {loading ? 'Checking...' : liveData?.nextStation ?? '—'}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[#525866] tabular-nums">
                ETA: {liveData?.nextStationEta ?? '—'}
              </div>
            </div>

            <div className="p-4">
              <div className="text-[11px] font-medium text-[#525866]">
                Running Punctuality
              </div>
              <div
                className={`mt-1 text-sm font-bold font-mono tabular-nums ${
                  isDelayed
                    ? 'text-[#D97706]'
                    : isOnTime
                    ? 'text-[#16A34A]'
                    : 'text-[#111318]'
                }`}
              >
                {loading
                  ? '—'
                  : typeof liveData?.delayMinutes === 'number'
                  ? liveData.delayMinutes === 0
                    ? 'On Time (0m)'
                    : `+${liveData.delayMinutes} min late`
                  : liveData?.runningStatus ?? '—'}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[#525866] truncate">
                {liveData?.lastUpdated ?? `Journey day: ${startDay}`}
              </div>
            </div>
          </div>

          {/* Error Notice */}
          {error && (
            <div className="m-5 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-xs text-[#991B1B]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DF1F26]" />
              <div className="space-y-1">
                <div className="font-semibold">Live feed temporarily unavailable</div>
                <p>{error}</p>
              </div>
            </div>
          )}

          {/* Live Summary Bar */}
          {liveData?.summary && !error && (
            <div className="px-5 py-3.5 border-b border-neutral-100 bg-white text-xs text-[#374151] leading-relaxed">
              {liveData.summary}
            </div>
          )}

          {/* Vertical Station-by-Station Rail Track Timeline */}
          <div className="p-5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#525866] pb-3 border-b border-neutral-100">
              <span>STATION TIMELINE (WHERE IS MY TRAIN VIEW)</span>
              <span className="font-mono">SCH / ETA · PLATFORM</span>
            </div>

            {loading && displayStops.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-[#525866]">
                <Loader2 className="w-5 h-5 text-[#DF1F26] animate-spin" />
                <span>Querying live rail running status for Train {activeTrainNo}...</span>
              </div>
            ) : displayStops.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#525866]">
                No intermediate station timetable returned for Train {activeTrainNo}. Use the NTES or Google Live Status links above for official updates.
              </div>
            ) : (
              <div className="mt-3 divide-y divide-neutral-100">
                {displayStops.map((stop, idx) => {
                  const isCurrent = stop.status === 'current';
                  const isDeparted = stop.status === 'departed';
                  const isLast = idx === displayStops.length - 1;

                  return (
                    <div
                      key={`${stop.code}-${stop.name}-${idx}`}
                      className={`relative flex items-center justify-between gap-4 py-3.5 pl-10 pr-2 rounded-xl transition-colors ${
                        isCurrent ? 'bg-[#FEF2F2]' : ''
                      }`}
                    >
                      {/* Vertical Track Rail Line */}
                      {!isLast && (
                        <span
                          aria-hidden="true"
                          className={`absolute left-[18px] top-7 bottom-[-14px] w-0.5 ${
                            isDeparted ? 'bg-[#111318]' : 'bg-neutral-200'
                          }`}
                        />
                      )}

                      {/* Station Status Node */}
                      <span
                        className={`absolute left-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center border-2 ${
                          isCurrent
                            ? 'bg-[#DF1F26] border-white text-white shadow-md scale-110'
                            : isDeparted
                            ? 'bg-[#111318] border-[#111318] text-white'
                            : 'bg-white border-neutral-300 text-neutral-400'
                        }`}
                      >
                        {isCurrent ? (
                          <TrainFront className="w-3 h-3" />
                        ) : isDeparted ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-neutral-300" />
                        )}
                      </span>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-sm font-semibold truncate ${
                              isCurrent ? 'text-[#DF1F26]' : 'text-[#111318]'
                            }`}
                          >
                            {stop.name}
                          </span>
                          <span className="font-mono text-[11px] font-semibold text-[#525866]">
                            {stop.code}
                          </span>
                          {isCurrent && (
                            <span className="font-mono text-[10px] font-bold text-[#DF1F26]">
                              LIVE LOCATION
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#525866] tabular-nums">
                          <span>
                            {stop.distanceKm !== null ? `${stop.distanceKm} km` : 'Halt'}
                          </span>
                          <span>·</span>
                          <span>Platform: {stop.platform}</span>
                          <span>·</span>
                          <span
                            className={
                              stop.delayText.toLowerCase().includes('on time')
                                ? 'text-[#16A34A] font-medium'
                                : stop.delayText !== '—'
                                ? 'text-[#D97706] font-medium'
                                : ''
                            }
                          >
                            {stop.delayText}
                          </span>
                        </div>
                      </div>

                      <div className="text-right font-mono tabular-nums shrink-0">
                        <div className="text-xs font-bold text-[#111318]">
                          {stop.actualOrEta}
                        </div>
                        <div className="text-[11px] text-[#525866] inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-neutral-400" />
                          Sch {stop.scheduledTime}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Right: RailQueue Reservation Sync + Grounding Sources + Integration Note */}
        <aside className="xl:col-span-4 space-y-5">
          {/* Fleet DSA Seat & Waitlist Sync Card */}
          {matchingFleetTrain ? (
            <section className="bg-white border border-neutral-200/90 rounded-2xl shadow-[0_1px_3px_rgba(16,24,40,0.04)] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#111318]">
                  RailQueue Seat &amp; Waitlist Sync
                </h3>
                <span className="font-mono text-[11px] font-semibold text-[#DF1F26] tabular-nums">
                  {matchingFleetTrain.trainNumber}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[#F5F6F8] border border-neutral-200/80">
                  <div className="text-[11px] text-[#525866]">Confirmed List</div>
                  <div className="mt-1 font-mono text-lg font-bold text-[#111318] tabular-nums">
                    {matchingFleetTrain.bookedSeats}/{matchingFleetTrain.totalSeats}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#F5F6F8] border border-neutral-200/80">
                  <div className="text-[11px] text-[#525866]">Waiting Queue</div>
                  <div className="mt-1 font-mono text-lg font-bold text-[#D97706] tabular-nums">
                    {matchingFleetTrain.waitingCount}/{matchingFleetTrain.maxWaiting}
                  </div>
                </div>
              </div>

              <div className="text-xs text-[#525866]">
                {matchingFleetTrain.nextFreeSeat !== null
                  ? `Next booking allocates Seat #${matchingFleetTrain.nextFreeSeat} immediately.`
                  : matchingFleetTrain.waitingCount <
                    matchingFleetTrain.maxWaiting
                  ? `All seats booked — next passenger enters FIFO Waiting Queue at WL${matchingFleetTrain.waitingCount + 1}.`
                  : 'Coach & Waiting Queue full (Regret).'}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onBookFleetTrain(matchingFleetTrain.trainNumber)}
                  className="h-9 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-[#DF1F26] hover:bg-[#BF1920] rounded-xl transition-colors cursor-pointer"
                >
                  <Ticket className="w-3.5 h-3.5" />
                  Book Seat
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenOnGoogleMaps(matchingFleetTrain.trainNumber)
                  }
                  className="h-9 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#111318] bg-[#F2F4F7] hover:bg-neutral-200 rounded-xl transition-colors cursor-pointer"
                >
                  <MapIcon className="w-3.5 h-3.5 text-[#DF1F26]" />
                  Google Maps
                </button>
              </div>
            </section>
          ) : (
            <section className="bg-white border border-neutral-200/90 rounded-2xl shadow-[0_1px_3px_rgba(16,24,40,0.04)] p-5 space-y-2">
              <h3 className="text-sm font-semibold text-[#111318]">
                External Train Lookup ({activeTrainNo})
              </h3>
              <p className="text-xs text-[#525866] leading-relaxed">
                This train is tracked live outside your 3 local DSA fleet trains (12951, 12009, 12267). Switch back to any fleet train above to book or test linked-list cancellations.
              </p>
            </section>
          )}

          {/* Verified Live Sources */}
          <section className="bg-white border border-neutral-200/90 rounded-2xl shadow-[0_1px_3px_rgba(16,24,40,0.04)] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#111318]">
              Live Web Sources
            </h3>
            {sources.length > 0 ? (
              <ul className="space-y-2">
                {sources.slice(0, 6).map((src) => (
                  <li key={src.uri}>
                    <a
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 text-xs text-[#111318] hover:text-[#DF1F26] transition-colors"
                    >
                      <span className="truncate">{src.title}</span>
                      <ExternalLink className="w-3 h-3 text-neutral-400 shrink-0" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#525866]">
                Live web sources appear here as soon as a train status query completes.
              </p>
            )}

            <div className="pt-3 border-t border-neutral-100 text-[11px] text-[#525866] leading-relaxed">
              Note: Google&apos;s <strong className="text-[#111318]">Where is my Train</strong> mobile app does not expose a public developer API. This tracker retrieves live Indian Railways web running feeds server-side and links directly to the official app and NTES.
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
