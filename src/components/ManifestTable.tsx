import React, { useMemo, useState } from 'react';
import { Download, Play, Plus, Search, Trash2, X } from 'lucide-react';
import {
  validatePassengerInput,
  type Gender,
  type TrainSnapshot,
} from '../dsa/ReservationEngine';

interface ManifestRow {
  pnr: string;
  name: string;
  age: number;
  gender: Gender;
  trainNumber: number;
  trainName: string;
  route: string;
  status: 'CONFIRMED' | 'WAITING';
  allocation: string;
  bookingTime: string;
  memAddr: string;
}

interface ManifestTableProps {
  trains: TrainSnapshot[];
  selectedTrainNumber: number;
  onBookPassenger: (
    trainNumber: number,
    name: string,
    age: number,
    gender: Gender
  ) => void;
  onCancelPnr: (pnr: string) => void;
  onInspectTrain: (trainNumber: number) => void;
  onRunDemo: () => void;
  onExportReceipt: (trainNumber: number) => void;
}

export const ManifestTable: React.FC<ManifestTableProps> = ({
  trains,
  selectedTrainNumber,
  onBookPassenger,
  onCancelPnr,
  onInspectTrain,
  onRunDemo,
  onExportReceipt,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'CONFIRMED' | 'WAITING'>('ALL');
  const [trainFilter, setTrainFilter] = useState<number | 'ALL'>('ALL');
  const [exportTrainNumber, setExportTrainNumber] = useState<number>(selectedTrainNumber);

  const effectiveExportTrainNumber =
    trainFilter !== 'ALL' ? trainFilter : exportTrainNumber;

  const [showBookingForm, setShowBookingForm] = useState(false);
  const [formTrain, setFormTrain] = useState<number>(selectedTrainNumber);
  const [formName, setFormName] = useState('');
  const [formAge, setFormAge] = useState('26');
  const [formGender, setFormGender] = useState<Gender>('M');
  const [formError, setFormError] = useState<string | null>(null);

  const allRows = useMemo<ManifestRow[]>(() => {
    const list: ManifestRow[] = [];
    for (const train of trains) {
      for (const c of train.confirmedNodes) {
        list.push({
          pnr: c.pnr,
          name: c.name,
          age: c.age,
          gender: c.gender,
          trainNumber: train.trainNumber,
          trainName: train.trainName,
          route: train.route,
          status: 'CONFIRMED',
          allocation: `Seat #${c.seatNumber}`,
          bookingTime: c.bookingTime,
          memAddr: c.memAddr,
        });
      }
      for (const w of train.waitingNodes) {
        list.push({
          pnr: w.pnr,
          name: w.name,
          age: w.age,
          gender: w.gender,
          trainNumber: train.trainNumber,
          trainName: train.trainName,
          route: train.route,
          status: 'WAITING',
          allocation: `WL${w.waitingNumber}`,
          bookingTime: w.bookingTime,
          memAddr: w.memAddr,
        });
      }
    }
    return list;
  }, [trains]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRows.filter((row) => {
      if (statusFilter !== 'ALL' && row.status !== statusFilter) return false;
      if (trainFilter !== 'ALL' && row.trainNumber !== trainFilter) return false;
      if (!q) return true;
      return (
        row.pnr.toLowerCase().includes(q) ||
        row.name.toLowerCase().includes(q) ||
        String(row.trainNumber).includes(q) ||
        row.allocation.toLowerCase().includes(q)
      );
    });
  }, [allRows, searchQuery, statusFilter, trainFilter]);

  const confirmedTotal = allRows.filter((r) => r.status === 'CONFIRMED').length;
  const waitingTotal = allRows.filter((r) => r.status === 'WAITING').length;

  const handleCreateBooking = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validatePassengerInput(formName, formAge, formGender);
    if (!res.valid) {
      setFormError(res.error);
      return;
    }
    setFormError(null);
    onBookPassenger(formTrain, res.name, res.age, res.gender);
    setFormName('');
    setShowBookingForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111318]">
            Fleet Passenger Manifest
          </h1>
          <p className="mt-1 text-sm text-[#525866]">
            Unified dispatch ledger reading directly from all 3 trains&apos; Singly Linked Lists and FIFO Waiting Queues.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center bg-white border border-neutral-200 rounded-lg overflow-hidden">
            <select
              aria-label="Select train for receipt export"
              value={effectiveExportTrainNumber}
              onChange={(e) => {
                const nextTrain = Number(e.target.value);
                setExportTrainNumber(nextTrain);
                if (trainFilter !== 'ALL') {
                  setTrainFilter(nextTrain);
                }
              }}
              className="h-8 pl-2.5 pr-2 text-xs font-mono font-medium text-[#111318] bg-transparent border-r border-neutral-200 focus:outline-none cursor-pointer"
            >
              {trains.map((t) => (
                <option key={t.trainNumber} value={t.trainNumber}>
                  {t.trainNumber} ({t.bookedSeats} CNF)
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onExportReceipt(effectiveExportTrainNumber)}
              className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-medium text-[#111318] hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#DF1F26]" />
              Export Receipt (.txt)
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setFormTrain(
                trainFilter !== 'ALL' ? trainFilter : selectedTrainNumber
              );
              setFormError(null);
              setShowBookingForm((prev) => !prev);
            }}
            className="h-8 inline-flex items-center gap-1.5 px-4 text-xs font-medium text-white bg-[#DF1F26] hover:bg-[#BF1920] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Reservation
          </button>
        </div>
      </div>

      {/* Inline Booking Form Drawer */}
      {showBookingForm && (
        <form
          onSubmit={handleCreateBooking}
          className="bg-white border border-neutral-200 rounded-xl p-5"
        >
          <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-neutral-100">
            <h2 className="text-sm font-semibold text-[#111318]">
              Book Passenger Ticket
            </h2>
            <button
              type="button"
              onClick={() => setShowBookingForm(false)}
              aria-label="Close booking form"
              className="p-1 text-neutral-400 hover:text-neutral-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-neutral-700">
              Train
              <select
                value={formTrain}
                onChange={(e) => setFormTrain(Number(e.target.value))}
                className="h-9 px-3 rounded-lg border border-neutral-200 bg-white text-sm text-[#111318] focus:outline-none focus:border-[#111318]"
              >
                {trains.map((t) => (
                  <option key={t.trainNumber} value={t.trainNumber}>
                    {t.trainNumber} · {t.trainName}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-medium text-neutral-700 lg:col-span-2">
              Passenger Name
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g., Rohan Verma"
                className="h-9 px-3 rounded-lg border border-neutral-200 bg-white text-sm text-[#111318] focus:outline-none focus:border-[#111318]"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-medium text-neutral-700">
              Age (1–120)
              <input
                type="number"
                min={1}
                max={120}
                value={formAge}
                onChange={(e) => setFormAge(e.target.value)}
                className="h-9 px-3 rounded-lg border border-neutral-200 bg-white text-sm font-mono tabular-nums text-[#111318] focus:outline-none focus:border-[#111318]"
              />
            </label>

            <div className="flex items-end gap-2">
              <label className="flex-1 flex flex-col gap-1.5 text-xs font-medium text-neutral-700">
                Gender
                <select
                  value={formGender}
                  onChange={(e) => setFormGender(e.target.value as Gender)}
                  className="h-9 px-3 rounded-lg border border-neutral-200 bg-white text-sm text-[#111318] focus:outline-none focus:border-[#111318]"
                >
                  <option value="M">M</option>
                  <option value="F">F</option>
                  <option value="O">O</option>
                </select>
              </label>

              <button
                type="submit"
                className="h-9 px-4 text-xs font-medium text-white bg-[#111318] hover:bg-neutral-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Confirm
              </button>
            </div>
          </div>

          {formError && (
            <p className="mt-3 text-xs font-medium text-[#DC2626]">{formError}</p>
          )}
        </form>
      )}

      {/* Filter & Search Toolbar + High-Density Dispatch Table */}
      <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-4">
          {/* Status Filter Tabs */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#F4F5F7] rounded-lg">
              {(
                [
                  { id: 'ALL', label: `All (${allRows.length})` },
                  { id: 'CONFIRMED', label: `Confirmed (${confirmedTotal})` },
                  { id: 'WAITING', label: `Waiting (${waitingTotal})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                    statusFilter === tab.id
                      ? 'bg-white text-[#111318] shadow-xs'
                      : 'text-[#525866] hover:text-[#111318]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by train"
              value={trainFilter}
              onChange={(e) =>
                setTrainFilter(
                  e.target.value === 'ALL' ? 'ALL' : Number(e.target.value)
                )
              }
              className="h-8 px-2.5 text-xs font-medium text-[#111318] bg-white border border-neutral-200 rounded-lg focus:outline-none focus:border-[#111318]"
            >
              <option value="ALL">All Trains</option>
              {trains.map((t) => (
                <option key={t.trainNumber} value={t.trainNumber}>
                  {t.trainNumber} {t.trainName}
                </option>
              ))}
            </select>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter PNR, name, seat..."
              className="w-full h-8 pl-8 pr-3 text-xs text-[#111318] bg-[#F4F5F7] border border-transparent focus:border-neutral-300 focus:bg-white rounded-lg focus:outline-none transition-colors"
            />
          </div>
        </div>

        {allRows.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <h3 className="text-sm font-semibold text-[#111318]">
              No active reservations in fleet memory
            </h3>
            <p className="mt-1 text-xs text-[#525866] max-w-md mx-auto">
              Book a passenger directly or run the guided demo to populate the Singly Linked Lists and FIFO Waiting Queues.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowBookingForm(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#111318] hover:bg-neutral-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Book First Passenger
              </button>
              <button
                type="button"
                onClick={onRunDemo}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#DF1F26] hover:bg-[#BF1920] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Run Guided Demo
              </button>
            </div>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="py-12 px-6 text-center text-xs text-[#525866]">
            No passengers match your current filter criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-neutral-200 bg-[#F9FAFB] text-[11px] font-semibold text-[#525866]">
                  <th className="py-2.5 px-4 whitespace-nowrap">PNR</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Passenger</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Age / Gen</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Train & Route</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Allocation</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Node Addr</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Booked</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredRows.map((row) => (
                  <tr
                    key={row.pnr}
                    className="h-11 hover:bg-[#F9FAFB] transition-colors"
                  >
                    <td className="px-4 font-mono font-semibold text-[#111318] tabular-nums whitespace-nowrap">
                      {row.pnr}
                    </td>
                    <td className="px-4 font-medium text-[#111318] whitespace-nowrap">
                      {row.name}
                    </td>
                    <td className="px-3 text-right font-mono tabular-nums text-[#525866] whitespace-nowrap">
                      {row.age} / {row.gender}
                    </td>
                    <td className="px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onInspectTrain(row.trainNumber)}
                        className="text-left hover:underline cursor-pointer"
                      >
                        <span className="font-mono font-semibold text-[#111318] tabular-nums">
                          {row.trainNumber}
                        </span>{' '}
                        <span className="text-[#525866]">{row.trainName}</span>
                      </button>
                    </td>
                    <td className="px-4 font-mono font-semibold whitespace-nowrap">
                      <span
                        className={
                          row.status === 'CONFIRMED'
                            ? 'text-[#16A34A]'
                            : 'text-[#D97706]'
                        }
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 font-mono font-semibold text-[#111318] tabular-nums whitespace-nowrap">
                      {row.allocation}
                    </td>
                    <td className="px-4 font-mono text-[#525866] tabular-nums whitespace-nowrap">
                      {row.memAddr}
                    </td>
                    <td className="px-4 text-right font-mono text-[#525866] tabular-nums whitespace-nowrap">
                      {row.bookingTime}
                    </td>
                    <td className="px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onCancelPnr(row.pnr)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#DC2626] hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Cancel
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
