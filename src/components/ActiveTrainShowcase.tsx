import React, { useState } from 'react';
import {
  Download,
  Radio,
  RotateCcw,
  SlidersHorizontal,
  TrainFront,
  X,
} from 'lucide-react';
import type {
  ConfirmedSnapshot,
  TraceEvent,
  TrainSnapshot,
} from '../dsa/ReservationEngine';

const TRAIN_IMAGES: Record<number, { src: string; alt: string; coachCode: string }> = {
  12951: {
    src: '/src/assets/images/train_rajdhani_profile_1795872257957.jpg',
    alt: '12951 Rajdhani Express modern high-speed locomotive side profile',
    coachCode: 'Coach A1 · Executive',
  },
  12009: {
    src: '/src/assets/images/train_shatabdi_profile_1795872258044.jpg',
    alt: '12009 Shatabdi Express aerodynamic intercity passenger train side profile',
    coachCode: 'Coach C1 · Chair Car',
  },
  12267: {
    src: '/src/assets/images/train_duronto_profile_1795872259519.jpg',
    alt: '12267 Duronto Express long-distance slate express train side profile',
    coachCode: 'Coach B1 · Sleeper',
  },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

interface ActiveTrainShowcaseProps {
  trains: TrainSnapshot[];
  selectedTrainNumber: number;
  onSelectTrain: (trainNumber: number) => void;
  lastTrace: TraceEvent;
  onReconfigureTrain: (
    trainNumber: number,
    totalSeats: number,
    maxWaiting: number
  ) => void;
  onQuickCancelPnr: (pnr: string) => void;
  onRequestBookFocus: () => void;
  onExportReceipt: (trainNumber: number) => void;
  onTrackLive: (trainNumber: number) => void;
}

export const ActiveTrainShowcase: React.FC<ActiveTrainShowcaseProps> = ({
  trains,
  selectedTrainNumber,
  onSelectTrain,
  lastTrace,
  onReconfigureTrain,
  onQuickCancelPnr,
  onRequestBookFocus,
  onExportReceipt,
  onTrackLive,
}) => {
  const activeTrain =
    trains.find((t) => t.trainNumber === selectedTrainNumber) ?? trains[0];

  const [configOpen, setConfigOpen] = useState(false);
  const [draftSeats, setDraftSeats] = useState(activeTrain.totalSeats);
  const [draftMaxWl, setDraftMaxWl] = useState(activeTrain.maxWaiting);
  const [selectedSeatNode, setSelectedSeatNode] =
    useState<ConfirmedSnapshot | null>(null);
  const [imgFailed, setImgFailed] = useState<Record<number, boolean>>({});

  const imageMeta = TRAIN_IMAGES[activeTrain.trainNumber] ?? TRAIN_IMAGES[12951];
  const [originStation, destStation] = activeTrain.route
    .split('→')
    .map((s) => s.trim());

  const seatOccupant = new Map<number, ConfirmedSnapshot>();
  for (const node of activeTrain.confirmedNodes) {
    seatOccupant.set(node.seatNumber, node);
  }

  const fillPct = Math.round(
    (activeTrain.bookedSeats / Math.max(1, activeTrain.totalSeats)) * 100
  );
  const isHighlightedTrain = lastTrace.trainNumber === activeTrain.trainNumber;

  const openConfig = () => {
    setDraftSeats(activeTrain.totalSeats);
    setDraftMaxWl(activeTrain.maxWaiting);
    setConfigOpen((prev) => !prev);
  };

  const applyConfig = () => {
    onReconfigureTrain(activeTrain.trainNumber, draftSeats, draftMaxWl);
    setSelectedSeatNode(null);
    setConfigOpen(false);
  };

  return (
    <section className="bg-white border border-neutral-200/90 rounded-2xl shadow-[0_1px_3px_rgba(16,24,40,0.04)] p-5 flex flex-col justify-between gap-5 h-full">
      {/* Top Row: Fleet Selector + Capacity Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-1 p-1 bg-[#F2F4F7] rounded-xl"
          role="tablist"
          aria-label="Select Fleet Train"
        >
          {trains.map((train) => {
            const active = train.trainNumber === activeTrain.trainNumber;
            return (
              <button
                key={train.trainNumber}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  onSelectTrain(train.trainNumber);
                  setSelectedSeatNode(null);
                  setConfigOpen(false);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#111318] text-white shadow-xs'
                    : 'text-[#525866] hover:text-[#111318]'
                }`}
              >
                <span className="font-mono tabular-nums font-semibold">
                  {train.trainNumber}
                </span>{' '}
                {train.trainName.replace(' Express', '')}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onTrackLive(activeTrain.trainNumber)}
            title={`Track live running status for Train ${activeTrain.trainNumber}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#111318] hover:bg-neutral-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Radio className="w-3.5 h-3.5 text-[#DF1F26]" />
            Track Live
          </button>

          <button
            type="button"
            onClick={() => onExportReceipt(activeTrain.trainNumber)}
            title={`Download confirmed manifest receipt for Train ${activeTrain.trainNumber}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111318] bg-white border border-neutral-200 rounded-lg hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#DF1F26]" />
            Export Receipt
          </button>

          <button
            type="button"
            onClick={openConfig}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111318] bg-white border border-neutral-200 rounded-lg hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-500" />
            Configure Capacity
          </button>
        </div>
      </div>

      {/* Inline Capacity Sliders Drawer */}
      {configOpen && (
        <div className="p-4 rounded-xl bg-[#F5F6F8] border border-neutral-200 flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6">
            <label className="flex flex-col gap-1.5 text-xs text-neutral-700">
              <span className="font-medium">
                Seats per Train:{' '}
                <strong className="font-mono tabular-nums text-[#111318]">
                  {draftSeats} seats
                </strong>
              </span>
              <input
                type="range"
                min={2}
                max={10}
                value={draftSeats}
                onChange={(e) => setDraftSeats(Number(e.target.value))}
                className="w-36 accent-[#DF1F26]"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs text-neutral-700">
              <span className="font-medium">
                Max Waiting List:{' '}
                <strong className="font-mono tabular-nums text-[#111318]">
                  {draftMaxWl} slots
                </strong>
              </span>
              <input
                type="range"
                min={2}
                max={8}
                value={draftMaxWl}
                onChange={(e) => setDraftMaxWl(Number(e.target.value))}
                className="w-36 accent-[#DF1F26]"
              />
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfigOpen(false)}
              className="px-3 py-1.5 text-xs font-medium text-neutral-600 hover:text-[#111318] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={applyConfig}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#DF1F26] hover:bg-[#BF1920] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Apply & Reset Train
            </button>
          </div>
        </div>
      )}

      {/* Signature SBB Active Fleet Locomotive Studio Showcase */}
      <div className="rounded-xl border border-neutral-200/80 bg-[#ECEEF2] overflow-hidden">
        <div className="relative h-48 sm:h-56 w-full flex items-center justify-center overflow-hidden">
          {!imgFailed[activeTrain.trainNumber] ? (
            <img
              src={imageMeta.src}
              alt={imageMeta.alt}
              referrerPolicy="no-referrer"
              onError={() =>
                setImgFailed((prev) => ({
                  ...prev,
                  [activeTrain.trainNumber]: true,
                }))
              }
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 text-neutral-500">
              <TrainFront className="w-10 h-10 text-[#111318]" />
              <span className="text-xs font-medium">
                {activeTrain.trainNumber} {activeTrain.trainName}
              </span>
            </div>
          )}
        </div>

        {/* Clean Below-Image Corridor Telemetry Strip */}
        <div className="bg-white px-4 py-3.5 border-t border-neutral-200/80 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#111318]">
              <span className="truncate">{originStation}</span>
              <span className="text-[#DF1F26] font-mono text-xs shrink-0">
                ──▶
              </span>
              <span className="truncate">{destStation}</span>
            </div>
            <div className="mt-0.5 text-xs text-[#525866] font-mono tabular-nums">
              {imageMeta.coachCode} · Load {fillPct}% · Next:{' '}
              <strong className="text-[#111318]">
                {activeTrain.nextFreeSeat !== null
                  ? `Seat #${activeTrain.nextFreeSeat}`
                  : activeTrain.waitingCount < activeTrain.maxWaiting
                  ? `WL${activeTrain.waitingCount + 1}`
                  : 'REGRET'}
              </strong>
            </div>
          </div>

          <div className="w-full sm:w-44 shrink-0">
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#525866] mb-1">
              <span>Coach Capacity</span>
              <span className="font-semibold text-[#111318]">
                {activeTrain.bookedSeats}/{activeTrain.totalSeats}
              </span>
            </div>
            <div className="h-2 w-full bg-[#ECEEF2] rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-200 rounded-full ${
                  fillPct === 100 ? 'bg-[#DF1F26]' : 'bg-[#111318]'
                }`}
                style={{ width: `${fillPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Coach Seat Floorplan (Boolean Seat Array) */}
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <h2 className="text-sm font-semibold text-[#111318]">
            Coach Seat Floorplan
          </h2>
          <div className="text-xs font-mono tabular-nums text-[#525866]">
            {activeTrain.availableSeats} free · {activeTrain.bookedSeats} booked · Click any seat
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#F5F6F8] border border-neutral-200/80">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {Array.from({ length: activeTrain.totalSeats }, (_, idx) => {
              const seatNo = idx + 1;
              const occupied = activeTrain.seats[seatNo];
              const occupant = seatOccupant.get(seatNo);
              const isRecent =
                isHighlightedTrain && lastTrace.highlightedSeat === seatNo;
              const isSelected =
                selectedSeatNode && occupant && selectedSeatNode.pnr === occupant.pnr;

              return (
                <button
                  key={seatNo}
                  type="button"
                  onClick={() => {
                    if (occupant) {
                      setSelectedSeatNode(occupant);
                    } else {
                      onRequestBookFocus();
                    }
                  }}
                  className={`text-left p-3 rounded-xl border transition-all duration-150 cursor-pointer ${
                    occupied
                      ? isRecent || isSelected
                        ? 'bg-[#111318] text-white border-[#DF1F26] ring-2 ring-[#DF1F26]/25'
                        : 'bg-[#111318] text-white border-[#111318] hover:bg-[#1E222B]'
                      : isRecent
                      ? 'bg-emerald-50 text-[#111318] border-[#16A34A] ring-2 ring-[#16A34A]/20'
                      : 'bg-white text-[#111318] border-neutral-200 hover:border-[#111318]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-mono text-[11px] tabular-nums">
                    <span
                      className={
                        occupied
                          ? 'text-neutral-400 font-semibold'
                          : 'text-[#111318] font-semibold'
                      }
                    >
                      S{String(seatNo).padStart(2, '0')}
                    </span>
                    <span
                      className={`font-semibold text-[10px] ${
                        occupied ? 'text-emerald-400' : 'text-[#16A34A]'
                      }`}
                    >
                      {occupied ? 'BOOKED' : 'FREE'}
                    </span>
                  </div>

                  {occupant ? (
                    <div className="mt-2.5 flex items-center gap-2 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-white/10 text-white text-[10px] font-semibold flex items-center justify-center shrink-0">
                        {getInitials(occupant.name)}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-white truncate">
                          {occupant.name.split(' ')[0]}
                        </div>
                        <div className="font-mono text-[10px] text-neutral-400 tabular-nums">
                          {occupant.pnr}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2.5 text-[11px] text-[#525866]">
                      Available seat
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Inline Seat Action Strip when a Booked Seat is Selected */}
          {selectedSeatNode &&
            seatOccupant.get(selectedSeatNode.seatNumber)?.pnr ===
              selectedSeatNode.pnr && (
              <div className="mt-3 pt-3 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#111318]">
                  <span className="font-mono font-semibold">
                    Seat #{selectedSeatNode.seatNumber} · {selectedSeatNode.pnr}
                  </span>{' '}
                  — {selectedSeatNode.name} ({selectedSeatNode.age}/
                  {selectedSeatNode.gender})
                  {activeTrain.waitingCount > 0 && (
                    <span className="text-[#D97706] ml-1.5 font-medium">
                      · Cancelling will auto-promote WL1 (
                      {activeTrain.waitingNodes[0].name})
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onQuickCancelPnr(selectedSeatNode.pnr);
                      setSelectedSeatNode(null);
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#DF1F26] hover:bg-[#BF1920] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Cancel & {activeTrain.waitingCount > 0 ? 'Promote WL1' : 'Free Seat'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSeatNode(null)}
                    aria-label="Dismiss seat selection"
                    className="p-1 text-neutral-400 hover:text-[#111318] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
        </div>
      </div>
    </section>
  );
};
