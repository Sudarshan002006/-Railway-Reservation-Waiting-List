import React from 'react';
import { ArrowRight, Trash2 } from 'lucide-react';
import type { TraceEvent, TrainSnapshot } from '../dsa/ReservationEngine';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

interface DsaMemoryStripProps {
  activeTrain: TrainSnapshot;
  lastTrace: TraceEvent;
  onCancelPnr: (pnr: string) => void;
}

export const DsaMemoryStrip: React.FC<DsaMemoryStripProps> = ({
  activeTrain,
  lastTrace,
  onCancelPnr,
}) => {
  const isHighlightedTrain = lastTrace.trainNumber === activeTrain.trainNumber;

  const traceTone = (() => {
    switch (lastTrace.type) {
      case 'BOOK_CONFIRMED':
      case 'SEARCH_FOUND':
        return 'text-[#16A34A]';
      case 'BOOK_WAITING':
      case 'CANCEL_CONFIRMED_PROMOTE':
        return 'text-[#D97706]';
      case 'BOOK_REGRET':
      case 'SEARCH_NOT_FOUND':
        return 'text-[#DF1F26]';
      default:
        return 'text-[#111318]';
    }
  })();

  return (
    <section className="bg-white border border-neutral-200/90 rounded-2xl shadow-[0_1px_3px_rgba(16,24,40,0.04)] p-5 space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-neutral-100">
        <div>
          <h2 className="text-base font-semibold text-[#111318]">
            Live Data Structure Memory — {activeTrain.trainNumber}{' '}
            {activeTrain.trainName}
          </h2>
          <p className="text-xs text-[#525866] mt-0.5">
            Real-time view of the custom Singly Linked List (<code className="text-[#111318]">ConfirmedList</code>) and Linked-List FIFO Queue (<code className="text-[#111318]">WaitingQueue</code>) backing this train.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-[#525866]">
          head ={' '}
          <strong className="text-[#111318]">
            {activeTrain.headAddr ?? 'NULL'}
          </strong>{' '}
          · front ={' '}
          <strong className="text-[#D97706]">
            {activeTrain.frontAddr ?? 'NULL'}
          </strong>{' '}
          · rear ={' '}
          <strong className="text-[#D97706]">
            {activeTrain.rearAddr ?? 'NULL'}
          </strong>
        </div>
      </div>

      {/* 1. Confirmed Singly Linked List Chain */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h3 className="text-xs font-semibold text-[#111318]">
            Confirmed Passengers · Singly Linked List ({activeTrain.confirmedNodes.length} nodes)
          </h3>
          <span className="text-[11px] font-mono text-[#525866]">
            Arbitrary PNR deletion via pointer re-link
          </span>
        </div>

        <div className="overflow-x-auto pb-2 terminal-scroll">
          <div className="flex items-center gap-2 min-w-max py-1">
            <div className="px-3 py-2 rounded-xl bg-[#111318] text-white font-mono text-xs shrink-0">
              <div className="text-[10px] text-neutral-400">ptr</div>
              <div className="font-semibold">head</div>
            </div>
            <ArrowRight className="w-4 h-4 text-neutral-400 shrink-0" />

            {activeTrain.confirmedNodes.length === 0 ? (
              <div className="px-4 py-2.5 rounded-xl border border-dashed border-neutral-300 bg-[#F5F6F8] font-mono text-xs text-[#525866]">
                NULL (Empty Singly Linked List)
              </div>
            ) : (
              <>
                {activeTrain.confirmedNodes.map((node) => {
                  const isPromoted =
                    isHighlightedTrain && lastTrace.promotedPnr === node.pnr;
                  const isHighlighted =
                    isHighlightedTrain && lastTrace.highlightedPnr === node.pnr;

                  return (
                    <React.Fragment key={node.pnr}>
                      <div
                        className={`w-52 rounded-xl border p-3 transition-all duration-150 shrink-0 ${
                          isPromoted
                            ? 'bg-amber-50/40 border-[#D97706] ring-1 ring-[#D97706]/30'
                            : isHighlighted
                            ? 'bg-red-50/30 border-[#DF1F26] ring-1 ring-[#DF1F26]/25'
                            : 'bg-[#F9FAFB] border-neutral-200 hover:border-neutral-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                          <span className="text-[#525866]">{node.memAddr}</span>
                          <span className="font-semibold text-[#16A34A]">
                            SEAT #{node.seatNumber}
                          </span>
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-7 h-7 rounded-full bg-[#111318] text-white text-[10px] font-semibold flex items-center justify-center shrink-0">
                              {getInitials(node.name)}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#111318] truncate">
                                {node.name}
                              </div>
                              <div className="font-mono text-[11px] text-[#525866] tabular-nums">
                                {node.pnr} · {node.age}/{node.gender}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onCancelPnr(node.pnr)}
                            title={`Cancel ${node.pnr}`}
                            className="p-1.5 text-neutral-400 hover:text-[#DF1F26] rounded-md transition-colors shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-neutral-200/80 flex items-center justify-between font-mono text-[11px] text-[#525866]">
                          <span>next</span>
                          <span className="font-medium text-[#111318]">
                            {node.nextAddr ?? 'NULL'}
                          </span>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#111318] shrink-0" />
                    </React.Fragment>
                  );
                })}
                <div className="px-3 py-2 rounded-xl border border-neutral-200 bg-[#F2F4F7] font-mono text-xs font-medium text-[#525866] shrink-0">
                  NULL
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 2. Waiting List Linked FIFO Queue */}
      <div className="pt-4 border-t border-neutral-100">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h3 className="text-xs font-semibold text-[#111318]">
            Waiting List · Linked-List FIFO Queue ({activeTrain.waitingNodes.length}/
            {activeTrain.maxWaiting})
          </h3>
          <span className="text-[11px] font-mono text-[#525866]">
            Dequeue at front (WL1) · Enqueue at rear
          </span>
        </div>

        <div className="overflow-x-auto pb-2 terminal-scroll">
          <div className="flex items-center gap-2 min-w-max py-1">
            <div className="px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 text-[#111318] font-mono text-xs shrink-0">
              <div className="text-[10px] text-[#D97706] font-semibold">
                dequeue
              </div>
              <div className="font-semibold">front</div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#D97706] shrink-0" />

            {activeTrain.waitingNodes.length === 0 ? (
              <div className="px-4 py-2.5 rounded-xl border border-dashed border-neutral-300 bg-[#F5F6F8] font-mono text-xs text-[#525866]">
                NULL (Waiting Queue Empty — front = rear = NULL)
              </div>
            ) : (
              <>
                {activeTrain.waitingNodes.map((node, index) => {
                  const isFront = index === 0;
                  const isRear = index === activeTrain.waitingNodes.length - 1;
                  const isHighlighted =
                    isHighlightedTrain && lastTrace.highlightedPnr === node.pnr;

                  return (
                    <React.Fragment key={node.pnr}>
                      <div
                        className={`w-52 rounded-xl border p-3 transition-all duration-150 shrink-0 ${
                          isHighlighted
                            ? 'bg-amber-50/70 border-[#D97706] ring-1 ring-[#D97706]/30'
                            : 'bg-amber-50/30 border-amber-200/90 hover:border-[#D97706]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                          <span className="text-[#525866]">{node.memAddr}</span>
                          <span className="font-semibold text-[#D97706]">
                            WL{node.waitingNumber}
                            {isFront ? ' · FRONT' : isRear ? ' · REAR' : ''}
                          </span>
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-7 h-7 rounded-full bg-amber-100 text-[#B45309] text-[10px] font-semibold flex items-center justify-center shrink-0">
                              {getInitials(node.name)}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#111318] truncate">
                                {node.name}
                              </div>
                              <div className="font-mono text-[11px] text-[#525866] tabular-nums">
                                {node.pnr} · {node.age}/{node.gender}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onCancelPnr(node.pnr)}
                            title={`Cancel waiting ticket ${node.pnr}`}
                            className="p-1.5 text-neutral-400 hover:text-[#DF1F26] rounded-md transition-colors shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-amber-200/70 flex items-center justify-between font-mono text-[11px] text-[#525866]">
                          <span>next</span>
                          <span className="font-medium text-[#D97706]">
                            {node.nextAddr ?? 'NULL'}
                          </span>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#D97706] shrink-0" />
                    </React.Fragment>
                  );
                })}
                <div className="px-3 py-2 rounded-xl border border-neutral-200 bg-[#F2F4F7] font-mono text-xs font-medium text-[#525866] shrink-0">
                  NULL
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 3. Pointer Mutation Trace Strip */}
      <div className="pt-4 border-t border-neutral-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
        <div className="min-w-0">
          <span className={`font-mono font-semibold ${traceTone}`}>
            {lastTrace.type.replace(/_/g, ' ')}
          </span>
          <span className="text-neutral-300 mx-2">·</span>
          <span className="text-[#111318]">{lastTrace.summary}</span>
        </div>
        <div className="font-mono text-[11px] text-[#525866] shrink-0 tabular-nums">
          {lastTrace.pointerSteps[lastTrace.pointerSteps.length - 1]}
        </div>
      </div>
    </section>
  );
};
