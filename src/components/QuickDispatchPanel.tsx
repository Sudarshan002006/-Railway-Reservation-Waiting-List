import React, { useState } from 'react';
import {
  ArrowRight,
  Map as MapIcon,
  Send,
  Terminal,
  Ticket,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  validatePassengerInput,
  type Gender,
  type TraceEvent,
  type TrainSnapshot,
} from '../dsa/ReservationEngine';
import { CorridorMap, type HighlightedRouteSegment } from './CorridorMap';
import {
  ConsoleTerminal,
  type ConsoleLine,
  type DemoProgress,
} from './ConsoleTerminal';

export type DispatchPanelMode = 'dispatch' | 'map' | 'console';

interface QuickDispatchPanelProps {
  mode: DispatchPanelMode;
  onChangeMode: (mode: DispatchPanelMode) => void;
  trains: TrainSnapshot[];
  selectedTrainNumber: number;
  onSelectTrain: (trainNumber: number) => void;
  lastTrace: TraceEvent;
  onBookPassenger: (
    trainNumber: number,
    name: string,
    age: number,
    gender: Gender
  ) => void;
  onQuickBookSample: () => void;
  onCancelPnr: (pnr: string) => void;
  // Console Terminal props
  consoleLines: ConsoleLine[];
  promptLabel: string;
  isExited: boolean;
  onSubmitCliInput: (value: string) => void;
  onQuickMenuChoice: (choice: string) => void;
  onRestartSession: () => void;
  demoProgress: DemoProgress;
  onDemoStep: () => void;
  onDemoToggleAuto: () => void;
  onDemoStop: () => void;
  bookNameInputRef: React.RefObject<HTMLInputElement | null>;
  highlightedSegment?: HighlightedRouteSegment | null;
  onClearSegment?: () => void;
  onExpandFullMap?: () => void;
}

export const QuickDispatchPanel: React.FC<QuickDispatchPanelProps> = ({
  mode,
  onChangeMode,
  trains,
  selectedTrainNumber,
  onSelectTrain,
  lastTrace,
  onBookPassenger,
  onQuickBookSample,
  onCancelPnr,
  consoleLines,
  promptLabel,
  isExited,
  onSubmitCliInput,
  onQuickMenuChoice,
  onRestartSession,
  demoProgress,
  onDemoStep,
  onDemoToggleAuto,
  onDemoStop,
  bookNameInputRef,
  highlightedSegment,
  onClearSegment,
  onExpandFullMap,
}) => {
  const activeTrain =
    trains.find((t) => t.trainNumber === selectedTrainNumber) ?? trains[0];

  const [name, setName] = useState('');
  const [age, setAge] = useState('28');
  const [gender, setGender] = useState<Gender>('M');
  const [formError, setFormError] = useState<string | null>(null);

  const handleBookSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validatePassengerInput(name, age, gender);
    if (!res.valid) {
      setFormError(res.error);
      return;
    }
    setFormError(null);
    onBookPassenger(activeTrain.trainNumber, res.name, res.age, res.gender);
    setName('');
  };

  const isFullRegret =
    activeTrain.availableSeats === 0 &&
    activeTrain.waitingCount >= activeTrain.maxWaiting;

  const nextPromotionTarget = activeTrain.waitingNodes[0] ?? null;
  const sampleCancelTarget =
    activeTrain.confirmedNodes[1] ?? activeTrain.confirmedNodes[0] ?? null;

  return (
    <section className="bg-white border border-neutral-200/90 rounded-2xl shadow-[0_1px_3px_rgba(16,24,40,0.04)] p-5 flex flex-col h-full">
      {/* Mode Switcher Tabs */}
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-neutral-100">
        <div
          className="flex items-center gap-1 p-1 bg-[#F2F4F7] rounded-xl w-full"
          role="tablist"
          aria-label="Dispatch Mode"
        >
          {(
            [
              { id: 'dispatch', label: 'Quick Dispatch', icon: Ticket },
              { id: 'map', label: 'Route Map', icon: MapIcon },
              { id: 'console', label: 'CLI Console', icon: Terminal },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeMode(tab.id)}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-[#111318] shadow-xs'
                    : 'text-[#525866] hover:text-[#111318]'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    active ? 'text-[#DF1F26]' : 'text-neutral-400'
                  }`}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode 1: Quick Dispatch Desk */}
      {mode === 'dispatch' && (
        <div className="pt-4 flex-1 flex flex-col justify-between gap-5">
          {/* Booking Form */}
          <form onSubmit={handleBookSubmit} className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#111318]">
                  Book Ticket — {activeTrain.trainNumber}
                </h2>
                <p className="text-xs text-[#525866]">
                  {activeTrain.availableSeats > 0
                    ? `Assigns lowest free Seat #${activeTrain.nextFreeSeat} in Confirmed List`
                    : activeTrain.waitingCount < activeTrain.maxWaiting
                    ? `Seats full — enqueues at rear as WL${activeTrain.waitingCount + 1}`
                    : 'Coach & Waiting Queue full — returns Regret'}
                </p>
              </div>
              <button
                type="button"
                onClick={onQuickBookSample}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#111318] bg-[#F2F4F7] hover:bg-neutral-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="w-3 h-3" />
                + Sample
              </button>
            </div>

            <div>
              <label
                htmlFor="dispatch-name"
                className="block text-xs font-medium text-neutral-700 mb-1"
              >
                Passenger Full Name
              </label>
              <input
                ref={bookNameInputRef}
                id="dispatch-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter passenger name"
                className="w-full h-10 px-3 text-sm text-[#111318] bg-[#F5F6F8] border border-neutral-200 focus:border-[#111318] focus:bg-white rounded-xl focus:outline-none transition-colors"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="dispatch-age"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  Age (1–120)
                </label>
                <input
                  id="dispatch-age"
                  type="number"
                  min={1}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums text-[#111318] bg-[#F5F6F8] border border-neutral-200 focus:border-[#111318] focus:bg-white rounded-xl focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="dispatch-gender"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  Gender
                </label>
                <select
                  id="dispatch-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender)}
                  className="w-full h-10 px-3 text-sm text-[#111318] bg-[#F5F6F8] border border-neutral-200 focus:border-[#111318] focus:bg-white rounded-xl focus:outline-none transition-colors"
                >
                  <option value="M">Male (M)</option>
                  <option value="F">Female (F)</option>
                  <option value="O">Other (O)</option>
                </select>
              </div>
            </div>

            {formError && (
              <p className="text-xs font-medium text-[#DC2626]">{formError}</p>
            )}

            <button
              type="submit"
              className={`w-full h-10 inline-flex items-center justify-center gap-2 text-xs font-semibold text-white rounded-xl transition-colors cursor-pointer ${
                isFullRegret
                  ? 'bg-neutral-800 hover:bg-neutral-900'
                  : 'bg-[#DF1F26] hover:bg-[#BF1920]'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              {activeTrain.availableSeats > 0
                ? `Confirm Seat #${activeTrain.nextFreeSeat}`
                : activeTrain.waitingCount < activeTrain.maxWaiting
                ? `Enqueue to Waiting List (WL${activeTrain.waitingCount + 1})`
                : 'Attempt Booking (Test Regret)'}
            </button>
          </form>

          {/* FIFO Auto-Promotion Showcase Box */}
          <div className="pt-4 border-t border-neutral-100 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#111318]">
                FIFO Waiting Queue Priority
              </h3>
              <span className="font-mono text-[11px] tabular-nums text-[#525866]">
                {activeTrain.waitingCount}/{activeTrain.maxWaiting} queued
              </span>
            </div>

            {nextPromotionTarget ? (
              <div className="p-3.5 rounded-xl bg-[#F5F6F8] border border-neutral-200/80 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] font-semibold text-[#D97706]">
                      NEXT TO PROMOTE · WL1 ({nextPromotionTarget.pnr})
                    </div>
                    <div className="text-sm font-semibold text-[#111318] truncate mt-0.5">
                      {nextPromotionTarget.name}{' '}
                      <span className="text-xs font-normal text-[#525866]">
                        ({nextPromotionTarget.age}/{nextPromotionTarget.gender})
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCancelPnr(nextPromotionTarget.pnr)}
                    title={`Cancel waiting ticket ${nextPromotionTarget.pnr}`}
                    className="p-1.5 text-neutral-400 hover:text-[#DC2626] rounded-lg transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {sampleCancelTarget && (
                  <button
                    type="button"
                    onClick={() => onCancelPnr(sampleCancelTarget.pnr)}
                    className="w-full px-3 py-2 text-xs font-medium text-[#111318] bg-white hover:bg-neutral-50 border border-neutral-200 rounded-lg transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="truncate">
                      Cancel Seat #{sampleCancelTarget.seatNumber} (
                      {sampleCancelTarget.pnr}) → Promote WL1
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#DF1F26] shrink-0" />
                  </button>
                )}
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-[#F5F6F8] border border-neutral-200/80 text-xs text-[#525866]">
                Waiting queue is empty. Fill all {activeTrain.totalSeats} seats on Train {activeTrain.trainNumber} to enqueue WL1.
              </div>
            )}

            {/* Latest Event Feedback */}
            <div className="text-[11px] font-mono text-[#525866] leading-relaxed">
              <span className="font-semibold text-[#111318]">Latest:</span>{' '}
              {lastTrace.summary}
            </div>
          </div>
        </div>
      )}

      {/* Mode 2: Interactive Rail Corridor Map (Google Maps) */}
      {mode === 'map' && (
        <div className="pt-4 flex-1">
          <CorridorMap
            trains={trains}
            selectedTrainNumber={selectedTrainNumber}
            onSelectTrain={onSelectTrain}
            highlightedSegment={highlightedSegment}
            onClearSegment={onClearSegment}
            onExpandFullMap={onExpandFullMap}
            variant="compact"
          />
        </div>
      )}

      {/* Mode 3: Full Menu-Driven CLI Console */}
      {mode === 'console' && (
        <div className="pt-4 flex-1">
          <ConsoleTerminal
            lines={consoleLines}
            promptLabel={promptLabel}
            isExited={isExited}
            onSubmitInput={onSubmitCliInput}
            onQuickMenuChoice={onQuickMenuChoice}
            onQuickBookSample={onQuickBookSample}
            onRestartSession={onRestartSession}
            demoProgress={demoProgress}
            onDemoStep={onDemoStep}
            onDemoToggleAuto={onDemoToggleAuto}
            onDemoStop={onDemoStop}
          />
        </div>
      )}
    </section>
  );
};
