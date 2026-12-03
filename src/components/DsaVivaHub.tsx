import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { COMPLEXITY_ROWS, VIVA_QUESTIONS } from '../data/cppSourceFiles';

export const DsaVivaHub: React.FC = () => {
  const [openIds, setOpenIds] = useState<number[]>([1]);

  const allOpen = openIds.length === VIVA_QUESTIONS.length;

  const toggleQuestion = (id: number) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((q) => q !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (allOpen) {
      setOpenIds([]);
    } else {
      setOpenIds(VIVA_QUESTIONS.map((q) => q.id));
    }
  };

  return (
    <div className="space-y-8">
      {/* Intro */}
      <div className="max-w-3xl">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Data Structure Architecture, Big-O Complexity & Viva Guide
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
          Step-by-step memory layout of every custom node, rationale behind selecting a Singly Linked List and a Linked-List FIFO Queue, exact operation complexities, and 6 likely college viva questions with concise answers.
        </p>
      </div>

      {/* 01. Step-by-Step Data Structure Blueprints */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          01. Data Structure Memory Design
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Each of the 3 trains encapsulates three independent structures working in concert—no STL containers are used anywhere.
        </p>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Blueprint 1: ConfirmedNode */}
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/50">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="font-semibold text-[#059669]">CONFIRMED LIST</span>
              <span className="text-slate-500">Singly Linked List</span>
            </div>
            <h3 className="mt-1.5 text-sm font-semibold text-slate-900">
              struct ConfirmedNode
            </h3>
            <pre className="mt-3 p-3 bg-[#0F172A] text-slate-200 rounded-md font-mono text-[11px] leading-[1.6] overflow-x-auto">
{`┌────────────────────────────┐
│ pnr         : std::string  │
│ name        : std::string  │
│ age         : int (1..120) │
│ gender      : char (M/F/O) │
│ seatNumber  : int (1..S)   │
│ trainNumber : int          │
│ bookingTime : std::string  │
├────────────────────────────┤
│ next        : Confirmed* ──┼──> next node
└────────────────────────────┘`}
            </pre>
          </div>

          {/* Blueprint 2: WaitingNode */}
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/50">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="font-semibold text-[#D97706]">WAITING QUEUE</span>
              <span className="text-slate-500">Linked FIFO Queue</span>
            </div>
            <h3 className="mt-1.5 text-sm font-semibold text-slate-900">
              struct WaitingNode
            </h3>
            <pre className="mt-3 p-3 bg-[#0F172A] text-slate-200 rounded-md font-mono text-[11px] leading-[1.6] overflow-x-auto">
{`┌────────────────────────────┐
│ pnr           : std::string│
│ name          : std::string│
│ age           : int        │
│ gender        : char       │
│ waitingNumber : WL1, WL2.. │
│ trainNumber   : int        │
│ bookingTime   : std::string│
├────────────────────────────┤
│ next          : Waiting* ──┼──> rear
└────────────────────────────┘`}
            </pre>
          </div>

          {/* Blueprint 3: Seat Array + Train */}
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/50">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="font-semibold text-[#0284C7]">SEAT TRACKING</span>
              <span className="text-slate-500">Boolean Array</span>
            </div>
            <h3 className="mt-1.5 text-sm font-semibold text-slate-900">
              struct Train (×3 Instances)
            </h3>
            <pre className="mt-3 p-3 bg-[#0F172A] text-slate-200 rounded-md font-mono text-[11px] leading-[1.6] overflow-x-auto">
{`┌────────────────────────────┐
│ seats[1..S] : bool*        │
│   false -> FREE (reusable) │
│   true  -> BOOKED          │
├────────────────────────────┤
│ confirmedList : head -> .. │
│ waitingQueue  : front/rear │
│ totalSeats / maxWaiting    │
└────────────────────────────┘`}
            </pre>
          </div>
        </div>
      </section>

      {/* 02. Why Queue vs. Why Linked List */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <article className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="text-xs font-mono font-semibold text-[#D97706]">
            FIFO FAIRNESS
          </div>
          <h2 className="mt-1.5 text-lg font-semibold text-slate-900">
            02. Why a Queue for the Waiting List?
          </h2>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            A railway waiting list must honor strict arrival order: the first passenger who receives <code className="text-slate-800">WL1</code> must be the very first passenger promoted when any confirmed ticket is cancelled. A <strong>Queue (First-In, First-Out)</strong> enforces this invariant natively by inserting new waitlisted passengers at <code className="text-slate-800">rear</code> (<code className="text-slate-800">enqueue</code> in O(1)) and promoting exclusively from <code className="text-slate-800">front</code> (<code className="text-slate-800">dequeue</code> in O(1)).
          </p>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            Backing the queue with linked nodes instead of a fixed array eliminates O(W) element shifting on every dequeue and lets us cleanly unlink a middle waiting passenger on cancellation without leaving empty array holes.
          </p>
        </article>

        <article className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="text-xs font-mono font-semibold text-[#059669]">
            DYNAMIC INSERT & DELETE
          </div>
          <h2 className="mt-1.5 text-lg font-semibold text-slate-900">
            03. Why a Singly Linked List for Confirmed Tickets?
          </h2>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            Unlike waiting passengers who leave mainly from the front, confirmed passengers can cancel in <strong>arbitrary order</strong> by PNR—whether they hold Seat #1, Seat #3, or Seat #5. Removing a record from the middle of a contiguous array would require shifting every subsequent struct or maintaining tombstone markers.
          </p>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            A <strong>Singly Linked List</strong> handles arbitrary deletions by updating a single pointer (<code className="text-slate-800">prev-&gt;next = curr-&gt;next</code>) and calling <code className="text-slate-800">delete curr</code>, while dynamically allocating heap memory only for active bookings and growing smoothly if train capacity is configured higher.
          </p>
        </article>
      </section>

      {/* 04. Time & Space Complexity Analysis */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 pb-4">
          <h2 className="text-lg font-semibold text-slate-900">
            04. Time & Space Complexity Analysis
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Where <code className="text-slate-800">S</code> = total seats per train, <code className="text-slate-800">N</code> = current confirmed passengers (N &le; S), <code className="text-slate-800">W</code> = current waiting passengers, and <code className="text-slate-800">T</code> = number of trains (3).
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                <th className="py-3 px-6 whitespace-nowrap">Operation</th>
                <th className="py-3 px-4 whitespace-nowrap">Data Structure(s)</th>
                <th className="py-3 px-4 whitespace-nowrap">Time</th>
                <th className="py-3 px-4 whitespace-nowrap">Aux Space</th>
                <th className="py-3 px-6">Explanation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {COMPLEXITY_ROWS.map((row) => (
                <tr key={row.operation} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-6 font-medium text-slate-900 whitespace-nowrap">
                    {row.operation}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {row.structure}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#DF1F26] tabular-nums whitespace-nowrap">
                    {row.timeComplexity}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-neutral-700 tabular-nums whitespace-nowrap">
                    {row.spaceComplexity}
                  </td>
                  <td className="py-3.5 px-6 text-xs text-[#525866] leading-relaxed">
                    {row.notes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 05. Likely Viva Questions & Answers */}
      <section className="bg-white border border-neutral-200 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-semibold text-[#111318]">
              05. Likely Viva Questions & Model Answers
            </h2>
            <p className="mt-1 text-sm text-[#525866]">
              Practice the 6 most common examiner questions covering pointer manipulation, FIFO fairness, memory leaks, and scaling trade-offs.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleAll}
            className="px-3.5 py-2 text-xs font-medium text-[#111318] bg-white border border-neutral-200 hover:bg-[#F4F5F7] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {allOpen ? 'Collapse All' : 'Reveal All Answers'}
          </button>
        </div>

        <div className="divide-y divide-neutral-200 border-t border-neutral-200">
          {VIVA_QUESTIONS.map((item) => {
            const isOpen = openIds.includes(item.id);
            return (
              <div key={item.id} className="py-4">
                <button
                  type="button"
                  onClick={() => toggleQuestion(item.id)}
                  aria-expanded={isOpen}
                  className="w-full text-left flex items-start justify-between gap-4 cursor-pointer group"
                >
                  <div>
                    <div className="text-xs font-mono text-[#525866] tabular-nums">
                      Question 0{item.id} · {item.conceptTag}
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-[#111318] group-hover:text-[#DF1F26] transition-colors">
                      {item.question}
                    </h3>
                  </div>
                  <span className="p-1 text-slate-400 group-hover:text-slate-700 shrink-0 mt-1">
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </span>
                </button>

                {isOpen && (
                  <p className="mt-3 text-sm text-slate-600 leading-relaxed max-w-4xl">
                    {item.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
