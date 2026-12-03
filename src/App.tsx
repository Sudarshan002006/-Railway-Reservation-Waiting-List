import React, { useCallback, useEffect, useRef, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import {
  BookOpen,
  Code2,
  Database,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Play,
  Radio,
  RotateCcw,
  Search,
  Table2,
  TrainFront,
  X,
} from 'lucide-react';
import {
  ReservationSystem,
  validatePassengerInput,
  type Gender,
} from './dsa/ReservationEngine';
import { ActiveTrainShowcase } from './components/ActiveTrainShowcase';
import {
  CorridorMap,
  type HighlightedRouteSegment,
} from './components/CorridorMap';
import {
  QuickDispatchPanel,
  type DispatchPanelMode,
} from './components/QuickDispatchPanel';
import { DsaMemoryStrip } from './components/DsaMemoryStrip';
import { RouteSearchBar } from './components/RouteSearchBar';
import type { ConsoleLine, DemoProgress } from './components/ConsoleTerminal';
import { ManifestTable } from './components/ManifestTable';
import { CppCodeHub } from './components/CppCodeHub';
import { DsaVivaHub } from './components/DsaVivaHub';
import { LiveTrainTracker } from './components/LiveTrainTracker';
import { downloadConfirmedManifestReceipt } from './utils/receiptExport';

type ActiveTab = 'simulator' | 'map' | 'tracker' | 'manifest' | 'code' | 'viva';

type CliStep =
  | 'MAIN_MENU'
  | 'BOOK_TRAIN'
  | 'BOOK_NAME'
  | 'BOOK_AGE'
  | 'BOOK_GENDER'
  | 'CANCEL_PNR'
  | 'CHECK_PNR'
  | 'VIEW_CONFIRMED_TRAIN'
  | 'VIEW_WAITING_TRAIN'
  | 'VIEW_SEATS_TRAIN'
  | 'SEARCH_FROM'
  | 'SEARCH_TO'
  | 'EXITED';

interface PendingBooking {
  trainNumber: number;
  name: string;
  age: number;
}

const SAMPLE_PASSENGERS: Array<{ name: string; age: number; gender: Gender }> = [
  { name: 'Arjun Malhotra', age: 30, gender: 'M' },
  { name: 'Divya Krishnan', age: 27, gender: 'F' },
  { name: 'Raghav Bansal', age: 33, gender: 'M' },
  { name: 'Tanvi Deshpande', age: 24, gender: 'F' },
  { name: 'Karan Mehta', age: 38, gender: 'M' },
  { name: 'Nandini Rao', age: 29, gender: 'F' },
  { name: 'Pranav Kulkarni', age: 26, gender: 'M' },
  { name: 'Shreya Chatterjee', age: 25, gender: 'F' },
  { name: 'Harshvardhan Gill', age: 42, gender: 'M' },
  { name: 'Aditi Joshi', age: 22, gender: 'F' },
];

const MENU_BANNER: Array<{ text: string; tone?: ConsoleLine['tone'] }> = [
  { text: '==============================================', tone: 'muted' },
  { text: '   RAILWAY RESERVATION WAITING LIST SYSTEM', tone: 'heading' },
  { text: '==============================================', tone: 'muted' },
  { text: '  1. Book Ticket' },
  { text: '  2. Cancel Ticket (by PNR)' },
  { text: '  3. Check PNR Status' },
  { text: '  4. Display Confirmed Passengers' },
  { text: '  5. Display Waiting List' },
  { text: '  6. Show Seat Availability' },
  { text: '  7. Exit' },
  { text: '  8. Search Trains (From -> To)' },
  { text: '----------------------------------------------', tone: 'muted' },
];

interface DemoStepDef {
  label: string;
  run: (
    engine: ReservationSystem,
    append: (entries: Array<{ text: string; tone?: ConsoleLine['tone'] }>) => void,
    selectTrain: (trainNo: number) => void
  ) => void;
}

const DEMO_STEPS: DemoStepDef[] = [
  {
    label: 'Book Seat #1 (Aarav Sharma)',
    run: (engine, append, selectTrain) => {
      selectTrain(12951);
      const r = engine.bookTicket(12951, 'Aarav Sharma', 24, 'M');
      append([
        { text: '> [Demo] Book 12951 | Aarav Sharma (24/M)', tone: 'input' },
        { text: `[SUCCESS] ${r.message}`, tone: 'success' },
      ]);
    },
  },
  {
    label: 'Book Seat #2 (Meera Nair)',
    run: (engine, append, selectTrain) => {
      selectTrain(12951);
      const r = engine.bookTicket(12951, 'Meera Nair', 28, 'F');
      append([
        { text: '> [Demo] Book 12951 | Meera Nair (28/F)', tone: 'input' },
        { text: `[SUCCESS] ${r.message}`, tone: 'success' },
      ]);
    },
  },
  {
    label: 'Book Seat #3 (Rohan Verma)',
    run: (engine, append, selectTrain) => {
      selectTrain(12951);
      const r = engine.bookTicket(12951, 'Rohan Verma', 27, 'M');
      append([
        { text: '> [Demo] Book 12951 | Rohan Verma (27/M)', tone: 'input' },
        { text: `[SUCCESS] ${r.message}`, tone: 'success' },
      ]);
    },
  },
  {
    label: 'Book Seat #4 (Ananya Iyer)',
    run: (engine, append, selectTrain) => {
      selectTrain(12951);
      const r = engine.bookTicket(12951, 'Ananya Iyer', 22, 'F');
      append([
        { text: '> [Demo] Book 12951 | Ananya Iyer (22/F)', tone: 'input' },
        { text: `[SUCCESS] ${r.message}`, tone: 'success' },
      ]);
    },
  },
  {
    label: 'Book Seat #5 (Kabir Patel — Full)',
    run: (engine, append, selectTrain) => {
      selectTrain(12951);
      const r = engine.bookTicket(12951, 'Kabir Patel', 31, 'M');
      append([
        { text: '> [Demo] Book 12951 | Kabir Patel (31/M)', tone: 'input' },
        { text: `[SUCCESS] ${r.message}`, tone: 'success' },
        {
          text: 'All 5 seats are now booked. Next passengers enter Waiting Queue.',
          tone: 'muted',
        },
      ]);
    },
  },
  {
    label: 'Enqueue WL1 (Priya Menon)',
    run: (engine, append, selectTrain) => {
      selectTrain(12951);
      const r = engine.bookTicket(12951, 'Priya Menon', 29, 'F');
      append([
        { text: '> [Demo] Book 12951 | Priya Menon (29/F)', tone: 'input' },
        { text: `[WAITLIST] ${r.message}`, tone: 'warning' },
      ]);
    },
  },
  {
    label: 'Enqueue WL2 (Devansh Joshi)',
    run: (engine, append, selectTrain) => {
      selectTrain(12951);
      const r = engine.bookTicket(12951, 'Devansh Joshi', 34, 'M');
      append([
        { text: '> [Demo] Book 12951 | Devansh Joshi (34/M)', tone: 'input' },
        { text: `[WAITLIST] ${r.message}`, tone: 'warning' },
      ]);
    },
  },
  {
    label: 'Cancel PNR1002 -> Promote WL1',
    run: (engine, append, selectTrain) => {
      selectTrain(12951);
      const r = engine.cancelTicket('PNR1002');
      append([
        {
          text: '> [Demo] Cancel Ticket PNR1002 (Meera Nair, Seat #2)',
          tone: 'input',
        },
        { text: `[PROMOTED] ${r.message}`, tone: 'warning' },
      ]);
    },
  },
  {
    label: 'Check PNR1006 Status',
    run: (engine, append, selectTrain) => {
      selectTrain(12951);
      const st = engine.checkPnrStatus('PNR1006');
      append([
        { text: '> [Demo] Check PNR Status: PNR1006', tone: 'input' },
        {
          text: `[PNR STATUS] PNR1006 -> ${st.status} (Seat #${st.seatNumber}) | ${st.passenger?.name} on ${st.trainNumber} ${st.trainName}`,
          tone: 'success',
        },
      ]);
    },
  },
  {
    label: 'Display Confirmed & Waiting',
    run: (engine, append, selectTrain) => {
      selectTrain(12951);
      const confirmedLines = engine
        .formatConfirmedTable(12951)
        .map((text) => ({ text, tone: 'default' as const }));
      const waitingLines = engine
        .formatWaitingTable(12951)
        .map((text) => ({ text, tone: 'default' as const }));
      append([
        {
          text: '> [Demo] Display Confirmed (4) & Waiting List (5)',
          tone: 'input',
        },
        ...confirmedLines,
        { text: '' },
        ...waitingLines,
      ]);
    },
  },
  {
    label: 'Show Seat Availability Map',
    run: (engine, append, selectTrain) => {
      selectTrain(12951);
      const avail = engine
        .formatSeatAvailability(12951)
        .map((text) => ({ text, tone: 'default' as const }));
      append([
        { text: '> [Demo] Show Seat Availability (6)', tone: 'input' },
        ...avail,
        { text: '' },
        {
          text: 'Guided demo complete. Continue testing via Quick Dispatch or CLI!',
          tone: 'success',
        },
      ]);
    },
  },
];

const TAB_BREADCRUMBS: Record<ActiveTab, string> = {
  simulator: 'Fleet Overview & Dispatch',
  map: 'Live Google Maps Corridor',
  tracker: 'Where is My Train — Live Status',
  manifest: 'Passenger Manifest',
  code: 'C++17 Source Code & Build',
  viva: 'DSA Architecture & Viva',
};

function createInitialEngine(): ReservationSystem {
  const sys = new ReservationSystem(5, 5);
  sys.seedSampleFleet();
  return sys;
}

export default function App() {
  const engineRef = useRef<ReservationSystem | null>(null);
  if (engineRef.current === null) {
    engineRef.current = createInitialEngine();
  }
  const lineIdRef = useRef<number>(1);
  const sampleIdxRef = useRef<number>(0);
  const bookNameInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('simulator');
  const [dispatchMode, setDispatchMode] = useState<DispatchPanelMode>('map');
  const [selectedTrainNumber, setSelectedTrainNumber] = useState<number>(12951);
  const [highlightedSegment, setHighlightedSegment] =
    useState<HighlightedRouteSegment | null>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState<boolean>(false);
  const [, setVersion] = useState<number>(0);
  const [cliStep, setCliStep] = useState<CliStep>('MAIN_MENU');
  const [pendingBooking, setPendingBooking] = useState<PendingBooking>({
    trainNumber: 12951,
    name: '',
    age: 0,
  });
  const [pendingSearchFrom, setPendingSearchFrom] = useState<string>('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [headerPnrSearch, setHeaderPnrSearch] = useState('');
  const [pnrBanner, setPnrBanner] = useState<{
    text: string;
    tone: 'success' | 'warning' | 'error';
  } | null>(null);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
    };
  }, []);

  const [demoState, setDemoState] = useState<{
    active: boolean;
    stepIndex: number;
    autoPlaying: boolean;
  }>({
    active: false,
    stepIndex: 0,
    autoPlaying: false,
  });

  const makeLines = useCallback(
    (
      entries: Array<{ text: string; tone?: ConsoleLine['tone'] }>
    ): ConsoleLine[] =>
      entries.map((entry) => ({
        id: lineIdRef.current++,
        text: entry.text,
        tone: entry.tone ?? 'default',
      })),
    []
  );

  const [consoleLines, setConsoleLines] = useState<ConsoleLine[]>(() => {
    const initial: ConsoleLine[] = [];
    let id = 1;
    for (const item of MENU_BANNER) {
      initial.push({ id: id++, text: item.text, tone: item.tone ?? 'default' });
    }
    initial.push({
      id: id++,
      text: 'Loaded sample fleet: Train 12951 (5/5 booked, WL1–WL2 queued), 12009 (3/5), 12267 (2/5).',
      tone: 'success',
    });
    lineIdRef.current = id;
    return initial;
  });

  const appendConsole = useCallback(
    (entries: Array<{ text: string; tone?: ConsoleLine['tone'] }>) => {
      setConsoleLines((prev) => [...prev, ...makeLines(entries)]);
    },
    [makeLines]
  );

  const forceSync = useCallback(() => {
    setVersion((v) => v + 1);
  }, []);

  const promptLabel = (() => {
    switch (cliStep) {
      case 'MAIN_MENU':
        return 'Choice (1-8) >';
      case 'BOOK_TRAIN':
      case 'VIEW_CONFIRMED_TRAIN':
      case 'VIEW_WAITING_TRAIN':
      case 'VIEW_SEATS_TRAIN':
        return 'Train (12951/12009/12267) >';
      case 'BOOK_NAME':
        return 'Passenger Name >';
      case 'BOOK_AGE':
        return 'Age (1-120) >';
      case 'BOOK_GENDER':
        return 'Gender (M/F/O) >';
      case 'CANCEL_PNR':
        return 'Cancel PNR >';
      case 'CHECK_PNR':
        return 'Check PNR >';
      case 'SEARCH_FROM':
        return 'From Station >';
      case 'SEARCH_TO':
        return 'To Station >';
      case 'EXITED':
        return 'Exited >';
    }
  })();

  const appendTrainListPrompt = useCallback(() => {
    const snaps = engineRef.current!.getAllTrainSnapshots();
    appendConsole([
      { text: 'Available Trains:', tone: 'muted' },
      ...snaps.map((t) => ({
        text: `  [${t.trainNumber}] ${t.trainName.padEnd(18)} | Free: ${t.availableSeats}/${t.totalSeats} | WL: ${t.waitingCount}/${t.maxWaiting}`,
        tone: 'default' as const,
      })),
      { text: 'Enter Train Number (12951, 12009, or 12267):', tone: 'muted' },
    ]);
  }, [appendConsole]);

  const handleCliInput = useCallback(
    (rawInput: string) => {
      const trimmed = rawInput.trim();
      const engine = engineRef.current!;

      appendConsole([{ text: `${promptLabel} ${rawInput}`, tone: 'input' }]);

      if (cliStep === 'MAIN_MENU') {
        if (!/^\d+$/.test(trimmed)) {
          appendConsole([
            {
              text: '[ERROR] Invalid menu input. Please enter a number from 1 to 8.',
              tone: 'error',
            },
          ]);
          return;
        }
        const choice = Number(trimmed);
        if (choice < 1 || choice > 8) {
          appendConsole([
            {
              text: '[ERROR] Choice out of range. Enter a number from 1 to 8.',
              tone: 'error',
            },
          ]);
          return;
        }

        if (choice === 1) {
          appendTrainListPrompt();
          setCliStep('BOOK_TRAIN');
        } else if (choice === 2) {
          appendConsole([
            { text: 'Enter PNR to cancel (e.g., PNR1002):', tone: 'muted' },
          ]);
          setCliStep('CANCEL_PNR');
        } else if (choice === 3) {
          appendConsole([
            {
              text: 'Enter PNR to check status (e.g., PNR1001):',
              tone: 'muted',
            },
          ]);
          setCliStep('CHECK_PNR');
        } else if (choice === 4) {
          appendTrainListPrompt();
          setCliStep('VIEW_CONFIRMED_TRAIN');
        } else if (choice === 5) {
          appendTrainListPrompt();
          setCliStep('VIEW_WAITING_TRAIN');
        } else if (choice === 6) {
          appendTrainListPrompt();
          setCliStep('VIEW_SEATS_TRAIN');
        } else if (choice === 7) {
          const freed = engine.resetAll();
          appendConsole([
            {
              text: 'Exiting Railway Reservation Waiting List System...',
              tone: 'heading',
            },
            {
              text: `Destructor cleanup complete: freed ${freed} dynamically allocated node(s) with zero memory leaks.`,
              tone: 'success',
            },
          ]);
          setDemoState({ active: false, stepIndex: 0, autoPlaying: false });
          setCliStep('EXITED');
          forceSync();
        } else if (choice === 8) {
          appendConsole([
            {
              text: 'Enter Departure Station or Code (e.g., Mumbai Central, Surat, ST, Nagpur):',
              tone: 'muted',
            },
          ]);
          setCliStep('SEARCH_FROM');
        }
        return;
      }

      if (
        cliStep === 'BOOK_TRAIN' ||
        cliStep === 'VIEW_CONFIRMED_TRAIN' ||
        cliStep === 'VIEW_WAITING_TRAIN' ||
        cliStep === 'VIEW_SEATS_TRAIN'
      ) {
        if (!/^\d+$/.test(trimmed)) {
          appendConsole([
            {
              text: '[ERROR] Please enter a valid numeric train number (12951, 12009, or 12267).',
              tone: 'error',
            },
          ]);
          return;
        }
        const trainNo = Number(trimmed);
        if (!engine.getTrain(trainNo)) {
          appendConsole([
            {
              text: `[ERROR] Train ${trainNo} not found. Valid trains: 12951, 12009, 12267.`,
              tone: 'error',
            },
          ]);
          return;
        }

        setSelectedTrainNumber(trainNo);

        if (cliStep === 'BOOK_TRAIN') {
          setPendingBooking({ trainNumber: trainNo, name: '', age: 0 });
          appendConsole([{ text: 'Enter Passenger Name:', tone: 'muted' }]);
          setCliStep('BOOK_NAME');
        } else if (cliStep === 'VIEW_CONFIRMED_TRAIN') {
          appendConsole(
            engine.formatConfirmedTable(trainNo).map((text) => ({ text }))
          );
          appendConsole([{ text: '' }, ...MENU_BANNER]);
          setCliStep('MAIN_MENU');
        } else if (cliStep === 'VIEW_WAITING_TRAIN') {
          appendConsole(
            engine.formatWaitingTable(trainNo).map((text) => ({ text }))
          );
          appendConsole([{ text: '' }, ...MENU_BANNER]);
          setCliStep('MAIN_MENU');
        } else if (cliStep === 'VIEW_SEATS_TRAIN') {
          appendConsole(
            engine.formatSeatAvailability(trainNo).map((text) => ({ text }))
          );
          appendConsole([{ text: '' }, ...MENU_BANNER]);
          setCliStep('MAIN_MENU');
        }
        return;
      }

      if (cliStep === 'BOOK_NAME') {
        if (!trimmed) {
          appendConsole([
            { text: '[ERROR] Passenger name cannot be empty.', tone: 'error' },
          ]);
          return;
        }
        if (trimmed.length > 28) {
          appendConsole([
            {
              text: '[ERROR] Name must be 28 characters or fewer.',
              tone: 'error',
            },
          ]);
          return;
        }
        setPendingBooking((prev) => ({ ...prev, name: trimmed }));
        appendConsole([{ text: 'Enter Age (1-120):', tone: 'muted' }]);
        setCliStep('BOOK_AGE');
        return;
      }

      if (cliStep === 'BOOK_AGE') {
        if (!/^\d+$/.test(trimmed)) {
          appendConsole([
            {
              text: '[ERROR] Invalid age. Enter an integer between 1 and 120.',
              tone: 'error',
            },
          ]);
          return;
        }
        const age = Number(trimmed);
        if (age < 1 || age > 120) {
          appendConsole([
            {
              text: '[ERROR] Age must be between 1 and 120.',
              tone: 'error',
            },
          ]);
          return;
        }
        setPendingBooking((prev) => ({ ...prev, age }));
        appendConsole([{ text: 'Enter Gender (M / F / O):', tone: 'muted' }]);
        setCliStep('BOOK_GENDER');
        return;
      }

      if (cliStep === 'BOOK_GENDER') {
        const check = validatePassengerInput(
          pendingBooking.name,
          pendingBooking.age,
          trimmed
        );
        if (!check.valid) {
          appendConsole([{ text: `[ERROR] ${check.error}`, tone: 'error' }]);
          return;
        }
        const res = engine.bookTicket(
          pendingBooking.trainNumber,
          check.name,
          check.age,
          check.gender
        );
        const tone: ConsoleLine['tone'] =
          res.status === 'CONFIRMED'
            ? 'success'
            : res.status === 'WAITING'
            ? 'warning'
            : 'error';
        const prefix =
          res.status === 'CONFIRMED'
            ? '[SUCCESS]'
            : res.status === 'WAITING'
            ? '[WAITLIST]'
            : '[REGRET]';
        appendConsole([
          { text: `${prefix} ${res.message}`, tone },
          { text: '' },
          ...MENU_BANNER,
        ]);
        setSelectedTrainNumber(pendingBooking.trainNumber);
        setCliStep('MAIN_MENU');
        forceSync();
        return;
      }

      if (cliStep === 'CANCEL_PNR') {
        if (!trimmed) {
          appendConsole([
            { text: '[ERROR] PNR cannot be empty.', tone: 'error' },
          ]);
          return;
        }
        const res = engine.cancelTicket(trimmed);
        if (res.trainNumber) {
          setSelectedTrainNumber(res.trainNumber);
        }
        const tone: ConsoleLine['tone'] =
          res.status === 'CANCELLED_AND_PROMOTED'
            ? 'warning'
            : res.status === 'CANCELLED_SEAT_FREED' ||
              res.status === 'CANCELLED_WAITING'
            ? 'success'
            : 'error';
        appendConsole([
          { text: res.message, tone },
          { text: '' },
          ...MENU_BANNER,
        ]);
        setCliStep('MAIN_MENU');
        forceSync();
        return;
      }

      if (cliStep === 'CHECK_PNR') {
        if (!trimmed) {
          appendConsole([
            { text: '[ERROR] PNR cannot be empty.', tone: 'error' },
          ]);
          return;
        }
        const res = engine.checkPnrStatus(trimmed);
        if (res.found && res.passenger && res.trainNumber) {
          setSelectedTrainNumber(res.trainNumber);
          const statusLine =
            res.status === 'CONFIRMED'
              ? `[PNR STATUS] ${res.passenger.pnr} -> CONFIRMED (Seat #${res.seatNumber})`
              : `[PNR STATUS] ${res.passenger.pnr} -> WAITING (WL${res.waitingNumber})`;
          appendConsole([
            {
              text: statusLine,
              tone: res.status === 'CONFIRMED' ? 'success' : 'warning',
            },
            {
              text: `  Passenger : ${res.passenger.name} (${res.passenger.age}/${res.passenger.gender})`,
            },
            {
              text: `  Train     : ${res.trainNumber} ${res.trainName}`,
            },
            {
              text: `  Time      : ${res.passenger.bookingTime} (located in ${res.traversedCount} node check(s))`,
              tone: 'muted',
            },
            { text: '' },
            ...MENU_BANNER,
          ]);
        } else {
          appendConsole([
            {
              text: `[PNR STATUS] ${trimmed.toUpperCase()} -> NOT FOUND`,
              tone: 'error',
            },
            { text: '' },
            ...MENU_BANNER,
          ]);
        }
        setCliStep('MAIN_MENU');
        forceSync();
        return;
      }

      if (cliStep === 'SEARCH_FROM') {
        if (!trimmed) {
          appendConsole([
            { text: '[ERROR] Departure location cannot be empty.', tone: 'error' },
          ]);
          return;
        }
        setPendingSearchFrom(trimmed);
        appendConsole([
          {
            text: 'Enter Destination Station or Code (e.g., New Delhi, Ahmedabad, Howrah, Surat):',
            tone: 'muted',
          },
        ]);
        setCliStep('SEARCH_TO');
        return;
      }

      if (cliStep === 'SEARCH_TO') {
        if (!trimmed) {
          appendConsole([
            { text: '[ERROR] Destination location cannot be empty.', tone: 'error' },
          ]);
          return;
        }
        const matches = engine.searchTrainsByRoute(pendingSearchFrom, trimmed);
        if (matches.length > 0) {
          setSelectedTrainNumber(matches[0].trainNumber);
        }
        appendConsole([
          ...engine
            .formatRouteSearchResults(pendingSearchFrom, trimmed)
            .map((text, idx) => ({
              text,
              tone:
                idx === 0
                  ? ('heading' as const)
                  : matches.length === 0
                  ? ('error' as const)
                  : ('success' as const),
            })),
          { text: '' },
          ...MENU_BANNER,
        ]);
        setCliStep('MAIN_MENU');
        forceSync();
      }
    },
    [
      appendConsole,
      appendTrainListPrompt,
      cliStep,
      forceSync,
      pendingBooking,
      pendingSearchFrom,
      promptLabel,
    ]
  );

  const handleQuickMenuChoice = useCallback(
    (choice: string) => {
      if (cliStep !== 'MAIN_MENU') {
        setCliStep('MAIN_MENU');
        appendConsole([
          { text: '(Switched to menu option ' + choice + ')', tone: 'muted' },
        ]);
      }
      const engine = engineRef.current!;
      if (choice === '4') {
        appendConsole([
          {
            text: `Choice (1-7) > 4 (Train ${selectedTrainNumber})`,
            tone: 'input',
          },
          ...engine
            .formatConfirmedTable(selectedTrainNumber)
            .map((text) => ({ text })),
        ]);
        setCliStep('MAIN_MENU');
        return;
      }
      if (choice === '5') {
        appendConsole([
          {
            text: `Choice (1-7) > 5 (Train ${selectedTrainNumber})`,
            tone: 'input',
          },
          ...engine
            .formatWaitingTable(selectedTrainNumber)
            .map((text) => ({ text })),
        ]);
        setCliStep('MAIN_MENU');
        return;
      }
      if (choice === '6') {
        appendConsole([
          {
            text: `Choice (1-7) > 6 (Train ${selectedTrainNumber})`,
            tone: 'input',
          },
          ...engine
            .formatSeatAvailability(selectedTrainNumber)
            .map((text) => ({ text })),
        ]);
        setCliStep('MAIN_MENU');
        return;
      }
      if (choice === '1') {
        appendConsole([
          { text: 'Choice (1-7) > 1', tone: 'input' },
          {
            text: `Booking on Train ${selectedTrainNumber}. Enter Passenger Name:`,
            tone: 'muted',
          },
        ]);
        setPendingBooking({
          trainNumber: selectedTrainNumber,
          name: '',
          age: 0,
        });
        setCliStep('BOOK_NAME');
        return;
      }
      if (choice === '2') {
        appendConsole([
          { text: 'Choice (1-7) > 2', tone: 'input' },
          { text: 'Enter PNR to cancel (e.g., PNR1002):', tone: 'muted' },
        ]);
        setCliStep('CANCEL_PNR');
        return;
      }
      if (choice === '3') {
        appendConsole([
          { text: 'Choice (1-7) > 3', tone: 'input' },
          { text: 'Enter PNR to check status (e.g., PNR1001):', tone: 'muted' },
        ]);
        setCliStep('CHECK_PNR');
        return;
      }
      if (choice === '7') {
        const freed = engine.resetAll();
        appendConsole([
          { text: 'Choice (1-8) > 7', tone: 'input' },
          {
            text: 'Exiting Railway Reservation Waiting List System...',
            tone: 'heading',
          },
          {
            text: `Destructor cleanup complete: freed ${freed} dynamically allocated node(s) with zero memory leaks.`,
            tone: 'success',
          },
        ]);
        setDemoState({ active: false, stepIndex: 0, autoPlaying: false });
        setCliStep('EXITED');
        forceSync();
        return;
      }
      if (choice === '8') {
        appendConsole([
          { text: 'Choice (1-8) > 8', tone: 'input' },
          {
            text: 'Enter Departure Station or Code (e.g., Mumbai Central, Surat, Nagpur):',
            tone: 'muted',
          },
        ]);
        setCliStep('SEARCH_FROM');
      }
    },
    [appendConsole, cliStep, forceSync, selectedTrainNumber]
  );

  const handleBookDirect = useCallback(
    (trainNumber: number, name: string, age: number, gender: Gender) => {
      const res = engineRef.current!.bookTicket(trainNumber, name, age, gender);
      const tone: ConsoleLine['tone'] =
        res.status === 'CONFIRMED'
          ? 'success'
          : res.status === 'WAITING'
          ? 'warning'
          : 'error';
      const prefix =
        res.status === 'CONFIRMED'
          ? '[SUCCESS]'
          : res.status === 'WAITING'
          ? '[WAITLIST]'
          : '[REGRET]';
      appendConsole([
        {
          text: `> [Dispatch] Book Train ${trainNumber} | ${name} (${age}/${gender})`,
          tone: 'input',
        },
        { text: `${prefix} ${res.message}`, tone },
      ]);
      setPnrBanner({
        text: res.message,
        tone:
          res.status === 'CONFIRMED'
            ? 'success'
            : res.status === 'WAITING'
            ? 'warning'
            : 'error',
      });
      setSelectedTrainNumber(trainNumber);
      setCliStep('MAIN_MENU');
      forceSync();
    },
    [appendConsole, forceSync]
  );

  const handleQuickBookSample = useCallback(() => {
    const sample =
      SAMPLE_PASSENGERS[sampleIdxRef.current % SAMPLE_PASSENGERS.length];
    sampleIdxRef.current += 1;
    handleBookDirect(
      selectedTrainNumber,
      sample.name,
      sample.age,
      sample.gender
    );
  }, [handleBookDirect, selectedTrainNumber]);

  const handleQuickCancelPnr = useCallback(
    (pnr: string) => {
      const res = engineRef.current!.cancelTicket(pnr);
      if (res.trainNumber) {
        setSelectedTrainNumber(res.trainNumber);
      }
      const tone: ConsoleLine['tone'] =
        res.status === 'CANCELLED_AND_PROMOTED'
          ? 'warning'
          : res.status === 'CANCELLED_SEAT_FREED' ||
            res.status === 'CANCELLED_WAITING'
          ? 'success'
          : 'error';
      appendConsole([
        { text: `> Cancel Ticket: ${pnr}`, tone: 'input' },
        { text: res.message, tone },
      ]);
      setPnrBanner({
        text: res.message,
        tone:
          res.status === 'CANCELLED_AND_PROMOTED'
            ? 'warning'
            : res.status === 'NOT_FOUND' || res.status === 'EMPTY_SYSTEM'
            ? 'error'
            : 'success',
      });
      setCliStep('MAIN_MENU');
      forceSync();
    },
    [appendConsole, forceSync]
  );

  const handleQuickCheckPnr = useCallback(
    (pnr: string) => {
      const cleaned = pnr.trim();
      if (!cleaned) return;
      const res = engineRef.current!.checkPnrStatus(cleaned);
      if (res.found && res.passenger && res.trainNumber) {
        setSelectedTrainNumber(res.trainNumber);
        const statusLine =
          res.status === 'CONFIRMED'
            ? `${res.passenger.pnr} → CONFIRMED (Seat #${res.seatNumber}) · ${res.passenger.name} on ${res.trainNumber} ${res.trainName}`
            : `${res.passenger.pnr} → WAITING (WL${res.waitingNumber}) · ${res.passenger.name} on ${res.trainNumber} ${res.trainName}`;
        appendConsole([
          {
            text: `> Check PNR Status: ${cleaned.toUpperCase()}`,
            tone: 'input',
          },
          {
            text: `[PNR STATUS] ${statusLine}`,
            tone: res.status === 'CONFIRMED' ? 'success' : 'warning',
          },
        ]);
        setPnrBanner({
          text: statusLine,
          tone: res.status === 'CONFIRMED' ? 'success' : 'warning',
        });
      } else {
        appendConsole([
          {
            text: `> Check PNR Status: ${cleaned.toUpperCase()}`,
            tone: 'input',
          },
          {
            text: `[PNR STATUS] ${cleaned.toUpperCase()} -> NOT FOUND`,
            tone: 'error',
          },
        ]);
        setPnrBanner({
          text: `PNR "${cleaned.toUpperCase()}" was not found in any train.`,
          tone: 'error',
        });
      }
      setActiveTab('simulator');
      forceSync();
    },
    [appendConsole, forceSync]
  );

  const handleHeaderPnrSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!headerPnrSearch.trim()) return;
    handleQuickCheckPnr(headerPnrSearch);
    setHeaderPnrSearch('');
  };

  const handleReconfigureTrain = useCallback(
    (trainNumber: number, totalSeats: number, maxWaiting: number) => {
      engineRef.current!.reconfigureTrain(trainNumber, totalSeats, maxWaiting);
      appendConsole([
        {
          text: `[CONFIG] Train ${trainNumber} reconfigured -> ${totalSeats} seats, ${maxWaiting} max waiting slots.`,
          tone: 'muted',
        },
      ]);
      setPnrBanner({
        text: `Train ${trainNumber} capacity updated to ${totalSeats} seats and ${maxWaiting} waiting slots.`,
        tone: 'success',
      });
      forceSync();
    },
    [appendConsole, forceSync]
  );

  const handleExportConfirmedReceipt = useCallback(
    (trainNumber: number) => {
      const snap = engineRef.current!.getTrainSnapshot(trainNumber);
      const { filename, confirmedCount } =
        downloadConfirmedManifestReceipt(snap);
      appendConsole([
        {
          text: `> [Export] Confirmed manifest receipt for Train ${snap.trainNumber} ${snap.trainName}`,
          tone: 'input',
        },
        {
          text: `[EXPORTED] Saved ${filename} (${confirmedCount} confirmed passenger${confirmedCount === 1 ? '' : 's'}).`,
          tone: 'success',
        },
      ]);
      setPnrBanner({
        text: `Downloaded receipt ${filename} (${confirmedCount} confirmed passenger${confirmedCount === 1 ? '' : 's'} on Train ${snap.trainNumber}).`,
        tone: 'success',
      });
    },
    [appendConsole]
  );

  const handleResetEmpty = useCallback(() => {
    engineRef.current!.resetAll(5, 5);
    sampleIdxRef.current = 0;
    setSelectedTrainNumber(12951);
    setCliStep('MAIN_MENU');
    setPnrBanner(null);
    setDemoState({ active: false, stepIndex: 0, autoPlaying: false });
    setConsoleLines(
      makeLines([
        ...MENU_BANNER,
        {
          text: 'All 3 trains cleared. Singly Linked Lists and FIFO Queues reset to NULL.',
          tone: 'muted',
        },
      ])
    );
    forceSync();
  }, [forceSync, makeLines]);

  const handleLoadSampleFleet = useCallback(() => {
    engineRef.current!.seedSampleFleet();
    sampleIdxRef.current = 0;
    setSelectedTrainNumber(12951);
    setCliStep('MAIN_MENU');
    setDemoState({ active: false, stepIndex: 0, autoPlaying: false });
    setPnrBanner({
      text: 'Loaded sample fleet: Train 12951 is full (5/5) with WL1 & WL2 ready for promotion.',
      tone: 'success',
    });
    setConsoleLines(
      makeLines([
        ...MENU_BANNER,
        {
          text: 'Sample fleet restored across all 3 trains.',
          tone: 'success',
        },
      ])
    );
    forceSync();
  }, [forceSync, makeLines]);

  const executeDemoStep = useCallback(
    (stepIdx: number) => {
      const def = DEMO_STEPS[stepIdx];
      if (!def) return;
      def.run(engineRef.current!, appendConsole, setSelectedTrainNumber);
      forceSync();
    },
    [appendConsole, forceSync]
  );

  const handleStartGuidedDemo = useCallback(() => {
    setActiveTab('simulator');
    setDispatchMode('console');
    setMobileNavOpen(false);
    setPnrBanner(null);
    engineRef.current!.resetAll(5, 5);
    sampleIdxRef.current = 0;
    setSelectedTrainNumber(12951);
    setCliStep('MAIN_MENU');
    setConsoleLines(
      makeLines([
        {
          text: '=== GUIDED DEMO: FILL SEATS -> WAITLIST -> CANCEL -> AUTO-PROMOTE ===',
          tone: 'heading',
        },
        {
          text: 'Running live scenario on Train 12951 Rajdhani Express (5 seats / 5 WL).',
          tone: 'muted',
        },
      ])
    );
    DEMO_STEPS[0].run(engineRef.current!, appendConsole, setSelectedTrainNumber);
    setDemoState({ active: true, stepIndex: 1, autoPlaying: true });
    forceSync();
  }, [appendConsole, forceSync, makeLines]);

  const handleDemoNextStep = useCallback(() => {
    setDemoState((prev) => {
      if (prev.stepIndex >= DEMO_STEPS.length) {
        return { ...prev, autoPlaying: false };
      }
      executeDemoStep(prev.stepIndex);
      const nextIndex = prev.stepIndex + 1;
      return {
        ...prev,
        stepIndex: nextIndex,
        autoPlaying: nextIndex >= DEMO_STEPS.length ? false : prev.autoPlaying,
      };
    });
  }, [executeDemoStep]);

  useEffect(() => {
    if (!demoState.active || !demoState.autoPlaying) return;
    if (demoState.stepIndex >= DEMO_STEPS.length) {
      setDemoState((prev) => ({ ...prev, autoPlaying: false }));
      return;
    }
    const timer = window.setTimeout(() => {
      handleDemoNextStep();
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [
    demoState.active,
    demoState.autoPlaying,
    demoState.stepIndex,
    handleDemoNextStep,
  ]);

  const trainSnapshots = engineRef.current!.getAllTrainSnapshots();
  const activeTrain =
    trainSnapshots.find((t) => t.trainNumber === selectedTrainNumber) ??
    trainSnapshots[0];
  const lastTrace = engineRef.current!.getLastTrace();

  const fleetConfirmedTotal = trainSnapshots.reduce(
    (sum, t) => sum + t.bookedSeats,
    0
  );
  const fleetSeatsTotal = trainSnapshots.reduce(
    (sum, t) => sum + t.totalSeats,
    0
  );
  const fleetWaitingTotal = trainSnapshots.reduce(
    (sum, t) => sum + t.waitingCount,
    0
  );
  const fleetOccupancyPct = Math.round(
    (fleetConfirmedTotal / Math.max(1, fleetSeatsTotal)) * 100
  );

  const demoProgress: DemoProgress = {
    active: demoState.active,
    stepIndex: demoState.stepIndex,
    totalSteps: DEMO_STEPS.length,
    nextLabel:
      demoState.stepIndex < DEMO_STEPS.length
        ? DEMO_STEPS[demoState.stepIndex].label
        : 'All steps completed',
    autoPlaying: demoState.autoPlaying,
  };

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'simulator', label: 'Fleet Overview', icon: LayoutDashboard },
    { id: 'map', label: 'Live Route Map', icon: MapIcon },
    { id: 'tracker', label: 'Where is My Train', icon: Radio },
    { id: 'manifest', label: 'Passenger Manifest', icon: Table2 },
    { id: 'code', label: 'C++ Source Code', icon: Code2 },
    { id: 'viva', label: 'DSA & Viva Hub', icon: BookOpen },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#111318] text-white">
      {/* Swiss Rail Brand Header */}
      <div className="h-16 px-5 border-b border-neutral-800/90 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            setActiveTab('simulator');
            setMobileNavOpen(false);
          }}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="w-7 h-7 rounded-md bg-[#DF1F26] flex items-center justify-center shrink-0">
            <svg
              viewBox="0 0 24 24"
              className="w-4 h-4 text-white"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="square"
              aria-hidden="true"
            >
              <path d="M12 5v14M4 12h16M7 8l-3 4 3 4M17 8l3 4-3 4" />
            </svg>
          </span>
          <span
            className="text-base font-bold tracking-tight text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            RailQueue
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 text-neutral-400 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation & Fleet List */}
      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-7 terminal-scroll">
        <nav aria-label="Operations" className="space-y-1">
          <div className="px-3 pb-1.5 text-[11px] font-medium text-neutral-500">
            Workspace
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#1D2028] text-white'
                    : 'text-neutral-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-[#DF1F26]' : 'text-neutral-500'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Fleet Trains */}
        <div>
          <div className="px-3 pb-2 text-[11px] font-medium text-neutral-500">
            Active Fleet Trains
          </div>
          <div className="space-y-1.5">
            {trainSnapshots.map((t) => {
              const selected = t.trainNumber === selectedTrainNumber;
              const pct = Math.round(
                (t.bookedSeats / Math.max(1, t.totalSeats)) * 100
              );
              return (
                <button
                  key={t.trainNumber}
                  type="button"
                  onClick={() => {
                    setSelectedTrainNumber(t.trainNumber);
                    setActiveTab('simulator');
                    setMobileNavOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#1D2028] text-white'
                      : 'text-neutral-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-medium truncate">
                      <TrainFront
                        className={`w-3.5 h-3.5 shrink-0 ${
                          selected ? 'text-[#DF1F26]' : 'text-neutral-500'
                        }`}
                      />
                      <span className="truncate">{t.trainName}</span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-neutral-400 shrink-0">
                      {t.trainNumber}
                    </span>
                  </div>
                  <div className="mt-2 h-1 w-full bg-neutral-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        pct === 100 ? 'bg-[#DF1F26]' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] tabular-nums text-neutral-400">
                    <span>
                      {t.bookedSeats}/{t.totalSeats} seats
                    </span>
                    <span
                      className={
                        t.waitingCount > 0
                          ? 'text-amber-400'
                          : 'text-neutral-500'
                      }
                    >
                      WL {t.waitingCount}/{t.maxWaiting}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Data State Actions */}
      <div className="p-3.5 border-t border-neutral-800/90 space-y-1.5">
        <button
          type="button"
          onClick={handleLoadSampleFleet}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-neutral-200 hover:text-white bg-[#1D2028] hover:bg-[#262A34] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <Database className="w-3.5 h-3.5 text-neutral-400" />
          Load Sample Fleet
        </button>
        <button
          type="button"
          onClick={handleResetEmpty}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-neutral-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Clear All Trains
        </button>
      </div>
    </div>
  );

  return (
    <APIProvider
      apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? ''}
      language="en"
      region="IN"
    >
      <div className="min-h-screen bg-[#F2F4F7] text-[#111318] flex flex-col">
        {gmpQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        <div className="flex-1 flex min-w-0">
          {/* Desktop Structural Sidebar (248px) */}
          <aside className="hidden lg:block w-[248px] shrink-0 sticky top-0 h-screen border-r border-neutral-800">
            {sidebarContent}
          </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[260px] max-w-[82vw] h-full shadow-xl">
            {sidebarContent}
          </div>
          <button
            type="button"
            aria-label="Close overlay"
            onClick={() => setMobileNavOpen(false)}
            className="flex-1 bg-black/50"
          />
        </div>
      )}

      {/* Main App Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Contextual Header */}
        <header className="h-16 bg-white border-b border-neutral-200/90 px-5 lg:px-7 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-neutral-600 hover:text-[#111318] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-[#525866] hidden sm:inline whitespace-nowrap">
                RailQueue
              </span>
              <span
                aria-hidden="true"
                className="text-neutral-300 hidden sm:inline"
              >
                /
              </span>
              <span className="font-semibold text-[#111318] truncate">
                {TAB_BREADCRUMBS[activeTab]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <form
              onSubmit={handleHeaderPnrSubmit}
              className="hidden md:flex items-center relative"
            >
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={headerPnrSearch}
                onChange={(e) => setHeaderPnrSearch(e.target.value)}
                placeholder="Search PNR (e.g. PNR1006)"
                className="h-9 w-56 pl-8 pr-3 text-xs font-mono bg-[#F2F4F7] border border-transparent focus:border-neutral-300 focus:bg-white rounded-xl focus:outline-none transition-colors"
              />
            </form>

            <button
              type="button"
              onClick={handleStartGuidedDemo}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#DF1F26] hover:bg-[#BF1920] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Run Demo
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-5 lg:p-7 max-w-[1440px] w-full mx-auto">
          {/* Dismissible Live Action Toast Banner */}
          {pnrBanner && (
            <div className="mb-5 px-4 py-3 rounded-xl bg-white border border-neutral-200 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`font-mono font-semibold shrink-0 ${
                    pnrBanner.tone === 'success'
                      ? 'text-[#16A34A]'
                      : pnrBanner.tone === 'warning'
                      ? 'text-[#D97706]'
                      : 'text-[#DF1F26]'
                  }`}
                >
                  {pnrBanner.tone === 'success'
                    ? 'UPDATED'
                    : pnrBanner.tone === 'warning'
                    ? 'WAITLIST / PROMOTION'
                    : 'NOTICE'}
                </span>
                <span className="text-neutral-300">·</span>
                <span className="text-[#111318] font-medium truncate">
                  {pnrBanner.text}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPnrBanner(null)}
                aria-label="Dismiss message"
                className="text-neutral-400 hover:text-[#111318] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeTab === 'simulator' && (
            <div className="space-y-5">
              {/* Row 0: Location-to-Location Train Route Search */}
              <RouteSearchBar
                stations={engineRef.current!.getAllStations()}
                onSearch={(from, to) => {
                  const matches = engineRef.current!.searchTrainsByRoute(from, to);
                  appendConsole([
                    {
                      text: `> [Route Search] ${from} -> ${to}`,
                      tone: 'input',
                    },
                    ...engineRef.current!
                      .formatRouteSearchResults(from, to)
                      .map((text, idx) => ({
                        text,
                        tone:
                          idx === 0
                            ? ('heading' as const)
                            : matches.length === 0
                            ? ('error' as const)
                            : ('success' as const),
                      })),
                  ]);
                  return matches;
                }}
                onSelectTrainForBooking={(trainNo) => {
                  setSelectedTrainNumber(trainNo);
                  setDispatchMode('dispatch');
                  setPnrBanner({
                    text: `Selected Train ${trainNo} from route search — ready to book in Quick Dispatch.`,
                    tone: 'success',
                  });
                  window.setTimeout(() => bookNameInputRef.current?.focus(), 60);
                }}
                onViewRouteOnMap={(match) => {
                  setSelectedTrainNumber(match.trainNumber);
                  setHighlightedSegment({
                    trainNumber: match.trainNumber,
                    fromCode: match.boardingStop.code,
                    toCode: match.alightingStop.code,
                  });
                  setActiveTab('map');
                }}
              />

              {/* Row 1: 4 Elevated SBB Logistics KPI Cards */}
              <section
                aria-label="Fleet KPI Metrics"
                className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
              >
                {/* KPI 1 */}
                <div className="bg-white border border-neutral-200/90 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs text-[#525866]">
                    <span>Fleet Occupancy</span>
                    <span className="font-mono font-semibold text-[#111318] tabular-nums">
                      {fleetOccupancyPct}%
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
                    <span className="text-2xl font-bold text-[#111318]">
                      {fleetConfirmedTotal}
                    </span>
                    <span className="text-xs text-[#525866]">
                      / {fleetSeatsTotal} seats booked
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-1.5">
                    {trainSnapshots.map((t) => {
                      const pct = Math.round(
                        (t.bookedSeats / Math.max(1, t.totalSeats)) * 100
                      );
                      return (
                        <div
                          key={t.trainNumber}
                          className="h-1.5 bg-[#ECEEF2] rounded-full overflow-hidden"
                          title={`${t.trainName}: ${pct}%`}
                        >
                          <div
                            className={`h-full rounded-full ${
                              pct === 100 ? 'bg-[#DF1F26]' : 'bg-[#111318]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* KPI 2 */}
                <div className="bg-white border border-neutral-200/90 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs text-[#525866]">
                    <span>Confirmed ({activeTrain.trainNumber})</span>
                    <span className="font-mono text-[11px] text-[#16A34A] font-semibold">
                      LINKED LIST
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
                    <span className="text-2xl font-bold text-[#111318]">
                      {activeTrain.bookedSeats}
                    </span>
                    <span className="text-xs text-[#525866]">
                      / {activeTrain.totalSeats} seats
                    </span>
                  </div>
                  <div className="mt-2.5 text-xs text-[#525866] truncate">
                    {activeTrain.trainName}
                  </div>
                </div>

                {/* KPI 3 */}
                <div className="bg-white border border-neutral-200/90 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs text-[#525866]">
                    <span>Waiting Queue</span>
                    <span className="font-mono text-[11px] text-[#D97706] font-semibold">
                      FIFO QUEUE
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
                    <span className="text-2xl font-bold text-[#D97706]">
                      {activeTrain.waitingCount}
                    </span>
                    <span className="text-xs text-[#525866]">
                      / {activeTrain.maxWaiting} slots ({fleetWaitingTotal} fleet)
                    </span>
                  </div>
                  <div className="mt-2.5 text-xs font-mono text-[#525866] truncate">
                    {activeTrain.waitingNodes[0]
                      ? `Front: ${activeTrain.waitingNodes[0].pnr} · ${activeTrain.waitingNodes[0].name}`
                      : 'Front: NULL (empty)'}
                  </div>
                </div>

                {/* KPI 4 */}
                <div className="bg-white border border-neutral-200/90 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs text-[#525866]">
                    <span>Available Seats</span>
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        activeTrain.availableSeats > 0
                          ? 'text-[#16A34A]'
                          : 'text-[#DF1F26]'
                      }`}
                    >
                      {activeTrain.availableSeats > 0 ? 'OPEN' : 'FULL'}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
                    <span className="text-2xl font-bold text-[#111318]">
                      {activeTrain.availableSeats}
                    </span>
                    <span className="text-xs text-[#525866]">
                      {activeTrain.nextFreeSeat !== null
                        ? `Next: Seat #${activeTrain.nextFreeSeat}`
                        : activeTrain.waitingCount < activeTrain.maxWaiting
                        ? `Next: WL${activeTrain.waitingCount + 1}`
                        : 'Booking Closed'}
                    </span>
                  </div>
                  <div className="mt-2.5 text-xs text-[#525866]">
                    Lowest free seat reused automatically
                  </div>
                </div>
              </section>

              {/* Row 2: Signature SBB 2-Column Hero Split (Active Locomotive Showcase + Quick Dispatch / Route Map / CLI) */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
                <div className="xl:col-span-7">
                  <ActiveTrainShowcase
                    trains={trainSnapshots}
                    selectedTrainNumber={selectedTrainNumber}
                    onSelectTrain={setSelectedTrainNumber}
                    lastTrace={lastTrace}
                    onReconfigureTrain={handleReconfigureTrain}
                    onQuickCancelPnr={handleQuickCancelPnr}
                    onRequestBookFocus={() => {
                      setDispatchMode('dispatch');
                      window.setTimeout(
                        () => bookNameInputRef.current?.focus(),
                        50
                      );
                    }}
                    onExportReceipt={handleExportConfirmedReceipt}
                    onTrackLive={(trainNo) => {
                      setSelectedTrainNumber(trainNo);
                      setActiveTab('tracker');
                    }}
                  />
                </div>
                <div className="xl:col-span-5">
                  <QuickDispatchPanel
                    mode={dispatchMode}
                    onChangeMode={setDispatchMode}
                    trains={trainSnapshots}
                    selectedTrainNumber={selectedTrainNumber}
                    onSelectTrain={setSelectedTrainNumber}
                    lastTrace={lastTrace}
                    onBookPassenger={handleBookDirect}
                    onQuickBookSample={handleQuickBookSample}
                    onCancelPnr={handleQuickCancelPnr}
                    consoleLines={consoleLines}
                    promptLabel={promptLabel}
                    isExited={cliStep === 'EXITED'}
                    onSubmitCliInput={handleCliInput}
                    onQuickMenuChoice={handleQuickMenuChoice}
                    onRestartSession={handleResetEmpty}
                    demoProgress={demoProgress}
                    onDemoStep={handleDemoNextStep}
                    onDemoToggleAuto={() =>
                      setDemoState((prev) => ({
                        ...prev,
                        autoPlaying: !prev.autoPlaying,
                      }))
                    }
                    onDemoStop={() =>
                      setDemoState({
                        active: false,
                        stepIndex: 0,
                        autoPlaying: false,
                      })
                    }
                    bookNameInputRef={bookNameInputRef}
                    highlightedSegment={highlightedSegment}
                    onClearSegment={() => setHighlightedSegment(null)}
                    onExpandFullMap={() => setActiveTab('map')}
                  />
                </div>
              </div>

              {/* Row 3: Live Singly Linked List & FIFO Queue Memory Strip */}
              <DsaMemoryStrip
                activeTrain={activeTrain}
                lastTrace={lastTrace}
                onCancelPnr={handleQuickCancelPnr}
              />
            </div>
          )}

          {activeTab === 'map' && (
            <div className="space-y-5">
              <RouteSearchBar
                stations={engineRef.current!.getAllStations()}
                onSearch={(from, to) => {
                  const matches = engineRef.current!.searchTrainsByRoute(from, to);
                  if (matches.length > 0) {
                    setSelectedTrainNumber(matches[0].trainNumber);
                    setHighlightedSegment({
                      trainNumber: matches[0].trainNumber,
                      fromCode: matches[0].boardingStop.code,
                      toCode: matches[0].alightingStop.code,
                    });
                  }
                  return matches;
                }}
                onSelectTrainForBooking={(trainNo) => {
                  setSelectedTrainNumber(trainNo);
                  setActiveTab('simulator');
                  setDispatchMode('dispatch');
                  window.setTimeout(() => bookNameInputRef.current?.focus(), 60);
                }}
                onViewRouteOnMap={(match) => {
                  setSelectedTrainNumber(match.trainNumber);
                  setHighlightedSegment({
                    trainNumber: match.trainNumber,
                    fromCode: match.boardingStop.code,
                    toCode: match.alightingStop.code,
                  });
                }}
              />

              <section className="bg-white border border-neutral-200/90 rounded-2xl shadow-[0_1px_3px_rgba(16,24,40,0.04)] p-5">
                <CorridorMap
                  trains={trainSnapshots}
                  selectedTrainNumber={selectedTrainNumber}
                  onSelectTrain={(trainNo) => {
                    setSelectedTrainNumber(trainNo);
                    if (
                      highlightedSegment &&
                      highlightedSegment.trainNumber !== trainNo
                    ) {
                      setHighlightedSegment(null);
                    }
                  }}
                  highlightedSegment={highlightedSegment}
                  onClearSegment={() => setHighlightedSegment(null)}
                  onBookTrain={(trainNo) => {
                    setSelectedTrainNumber(trainNo);
                    setActiveTab('simulator');
                    setDispatchMode('dispatch');
                    window.setTimeout(() => bookNameInputRef.current?.focus(), 60);
                  }}
                  variant="full"
                />
              </section>
            </div>
          )}

          {activeTab === 'tracker' && (
            <LiveTrainTracker
              trains={trainSnapshots}
              selectedTrainNumber={selectedTrainNumber}
              onSelectFleetTrain={setSelectedTrainNumber}
              onOpenOnGoogleMaps={(trainNo) => {
                setSelectedTrainNumber(trainNo);
                setActiveTab('map');
              }}
              onBookFleetTrain={(trainNo) => {
                setSelectedTrainNumber(trainNo);
                setActiveTab('simulator');
                setDispatchMode('dispatch');
                window.setTimeout(() => bookNameInputRef.current?.focus(), 60);
              }}
            />
          )}

          {activeTab === 'manifest' && (
            <ManifestTable
              trains={trainSnapshots}
              selectedTrainNumber={selectedTrainNumber}
              onBookPassenger={handleBookDirect}
              onCancelPnr={handleQuickCancelPnr}
              onInspectTrain={(trainNo) => {
                setSelectedTrainNumber(trainNo);
                setActiveTab('simulator');
              }}
              onRunDemo={handleStartGuidedDemo}
              onExportReceipt={handleExportConfirmedReceipt}
            />
          )}

          {activeTab === 'code' && <CppCodeHub />}

          {activeTab === 'viva' && <DsaVivaHub />}
        </main>
      </div>
    </div>
      </div>
    </APIProvider>
  );
}
