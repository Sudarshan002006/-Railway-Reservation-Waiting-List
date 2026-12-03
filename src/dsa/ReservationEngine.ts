/**
 * From-scratch Data Structures mirroring the C++ implementation 1:1.
 * - ConfirmedLinkedList: Singly Linked List (head -> next -> null)
 * - WaitingQueue: Linked-List FIFO Queue (front -> next -> ... -> rear)
 * - Train: Boolean seat array (1-indexed) + own ConfirmedLinkedList + WaitingQueue
 * - ReservationSystem: Manages 3 independent trains and monotonic unique PNRs
 */

export type Gender = 'M' | 'F' | 'O';

export interface PassengerData {
  pnr: string;
  name: string;
  age: number;
  gender: Gender;
  trainNumber: number;
  bookingTime: string;
}

export interface ConfirmedSnapshot extends PassengerData {
  seatNumber: number;
  memAddr: string;
  nextAddr: string | null;
}

export interface WaitingSnapshot extends PassengerData {
  waitingNumber: number;
  memAddr: string;
  nextAddr: string | null;
}

export type TraceOperationType =
  | 'INIT'
  | 'BOOK_CONFIRMED'
  | 'BOOK_WAITING'
  | 'BOOK_REGRET'
  | 'CANCEL_CONFIRMED_PROMOTE'
  | 'CANCEL_CONFIRMED_FREE'
  | 'CANCEL_WAITING'
  | 'SEARCH_FOUND'
  | 'SEARCH_NOT_FOUND'
  | 'CONFIG_UPDATED'
  | 'RESET';

export interface TraceEvent {
  id: number;
  type: TraceOperationType;
  trainNumber: number;
  summary: string;
  pointerSteps: string[];
  highlightedPnr?: string;
  highlightedSeat?: number;
  promotedPnr?: string;
  timestamp: string;
}

export interface BookResult {
  status: 'CONFIRMED' | 'WAITING' | 'REGRET' | 'ERROR';
  message: string;
  pnr?: string;
  seatNumber?: number;
  waitingNumber?: number;
  trainNumber: number;
}

export interface CancelResult {
  status:
    | 'CANCELLED_AND_PROMOTED'
    | 'CANCELLED_SEAT_FREED'
    | 'CANCELLED_WAITING'
    | 'NOT_FOUND'
    | 'EMPTY_SYSTEM';
  message: string;
  cancelledPnr?: string;
  cancelledName?: string;
  freedSeat?: number;
  promotedPnr?: string;
  promotedName?: string;
  trainNumber?: number;
}

export interface PnrStatusResult {
  found: boolean;
  status: 'CONFIRMED' | 'WAITING' | 'NOT_FOUND';
  trainNumber?: number;
  trainName?: string;
  passenger?: PassengerData;
  seatNumber?: number;
  waitingNumber?: number;
  traversedCount: number;
}

export interface TrainStop {
  name: string;
  code: string;
  time: string;
  km: number;
}

export interface RouteSearchMatch {
  trainNumber: number;
  trainName: string;
  fullRoute: string;
  boardingStop: TrainStop;
  alightingStop: TrainStop;
  intermediateStops: TrainStop[];
  segmentKm: number;
  availableSeats: number;
  totalSeats: number;
  waitingCount: number;
  maxWaiting: number;
  bookingStatus: 'AVAILABLE' | 'WAITLIST' | 'REGRET';
  nextAllocationLabel: string;
}

export interface TrainSnapshot {
  trainNumber: number;
  trainName: string;
  route: string;
  stops: TrainStop[];
  totalSeats: number;
  maxWaiting: number;
  seats: boolean[]; // 1-indexed (index 0 unused)
  confirmedNodes: ConfirmedSnapshot[];
  waitingNodes: WaitingSnapshot[];
  availableSeats: number;
  bookedSeats: number;
  waitingCount: number;
  nextFreeSeat: number | null;
  headAddr: string | null;
  frontAddr: string | null;
  rearAddr: string | null;
}

let globalAddrCounter = 0x1040;
function allocateHexAddress(): string {
  const addr = '0x' + globalAddrCounter.toString(16).toUpperCase().padStart(4, '0');
  globalAddrCounter += 0x28;
  return addr;
}

function formatBookingTime(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/**
 * Singly Linked List Node for CONFIRMED passengers.
 */
export class ConfirmedNode {
  pnr: string;
  name: string;
  age: number;
  gender: Gender;
  seatNumber: number;
  trainNumber: number;
  bookingTime: string;
  memAddr: string;
  next: ConfirmedNode | null;

  constructor(data: PassengerData, seatNumber: number) {
    this.pnr = data.pnr;
    this.name = data.name;
    this.age = data.age;
    this.gender = data.gender;
    this.seatNumber = seatNumber;
    this.trainNumber = data.trainNumber;
    this.bookingTime = data.bookingTime;
    this.memAddr = allocateHexAddress();
    this.next = null;
  }
}

/**
 * Singly Linked List (from scratch) storing CONFIRMED passengers.
 * Mirrors C++ ConfirmedList with head pointer, append, removeByPNR, search, and clear.
 */
export class ConfirmedLinkedList {
  private head: ConfirmedNode | null = null;
  private count: number = 0;

  insert(data: PassengerData, seatNumber: number): ConfirmedNode {
    const newNode = new ConfirmedNode(data, seatNumber);
    if (this.head === null) {
      this.head = newNode;
    } else {
      let curr = this.head;
      while (curr.next !== null) {
        curr = curr.next;
      }
      curr.next = newNode;
    }
    this.count++;
    return newNode;
  }

  removeByPNR(pnr: string): ConfirmedNode | null {
    if (this.head === null) return null;

    if (this.head.pnr === pnr) {
      const removed = this.head;
      this.head = this.head.next;
      removed.next = null;
      this.count--;
      return removed;
    }

    let prev = this.head;
    let curr = this.head.next;
    while (curr !== null) {
      if (curr.pnr === pnr) {
        prev.next = curr.next;
        curr.next = null;
        this.count--;
        return curr;
      }
      prev = curr;
      curr = curr.next;
    }
    return null;
  }

  findByPNR(pnr: string): { node: ConfirmedNode | null; steps: number } {
    let curr = this.head;
    let steps = 0;
    while (curr !== null) {
      steps++;
      if (curr.pnr === pnr) {
        return { node: curr, steps };
      }
      curr = curr.next;
    }
    return { node: null, steps };
  }

  size(): number {
    return this.count;
  }

  isEmpty(): boolean {
    return this.head === null;
  }

  getHeadAddr(): string | null {
    return this.head ? this.head.memAddr : null;
  }

  toSnapshot(): ConfirmedSnapshot[] {
    const out: ConfirmedSnapshot[] = [];
    let curr = this.head;
    while (curr !== null) {
      out.push({
        pnr: curr.pnr,
        name: curr.name,
        age: curr.age,
        gender: curr.gender,
        seatNumber: curr.seatNumber,
        trainNumber: curr.trainNumber,
        bookingTime: curr.bookingTime,
        memAddr: curr.memAddr,
        nextAddr: curr.next ? curr.next.memAddr : null,
      });
      curr = curr.next;
    }
    return out;
  }

  clear(): number {
    let freed = 0;
    let curr = this.head;
    while (curr !== null) {
      const nextNode = curr.next;
      curr.next = null;
      curr = nextNode;
      freed++;
    }
    this.head = null;
    this.count = 0;
    return freed;
  }
}

/**
 * Linked-List Queue Node for WAITING LIST passengers.
 */
export class WaitingNode {
  pnr: string;
  name: string;
  age: number;
  gender: Gender;
  waitingNumber: number;
  trainNumber: number;
  bookingTime: string;
  memAddr: string;
  next: WaitingNode | null;

  constructor(data: PassengerData, waitingNumber: number) {
    this.pnr = data.pnr;
    this.name = data.name;
    this.age = data.age;
    this.gender = data.gender;
    this.waitingNumber = waitingNumber;
    this.trainNumber = data.trainNumber;
    this.bookingTime = data.bookingTime;
    this.memAddr = allocateHexAddress();
    this.next = null;
  }
}

/**
 * Linked-List FIFO Queue (from scratch) storing WAITING LIST passengers.
 * Operations: enqueue, dequeue, peek, isEmpty, size, removeByPNR, renumber, clear.
 */
export class WaitingQueue {
  private front: WaitingNode | null = null;
  private rear: WaitingNode | null = null;
  private count: number = 0;

  enqueue(data: PassengerData): WaitingNode {
    const newNode = new WaitingNode(data, this.count + 1);
    if (this.rear === null) {
      this.front = newNode;
      this.rear = newNode;
    } else {
      this.rear.next = newNode;
      this.rear = newNode;
    }
    this.count++;
    return newNode;
  }

  dequeue(): WaitingNode | null {
    if (this.front === null) return null;
    const removed = this.front;
    this.front = this.front.next;
    if (this.front === null) {
      this.rear = null;
    }
    removed.next = null;
    this.count--;
    this.renumber();
    return removed;
  }

  peek(): WaitingNode | null {
    return this.front;
  }

  isEmpty(): boolean {
    return this.front === null;
  }

  size(): number {
    return this.count;
  }

  renumber(): void {
    let curr = this.front;
    let num = 1;
    while (curr !== null) {
      curr.waitingNumber = num++;
      curr = curr.next;
    }
  }

  removeByPNR(pnr: string): WaitingNode | null {
    if (this.front === null) return null;

    if (this.front.pnr === pnr) {
      return this.dequeue();
    }

    let prev = this.front;
    let curr = this.front.next;
    while (curr !== null) {
      if (curr.pnr === pnr) {
        prev.next = curr.next;
        if (curr === this.rear) {
          this.rear = prev;
        }
        curr.next = null;
        this.count--;
        this.renumber();
        return curr;
      }
      prev = curr;
      curr = curr.next;
    }
    return null;
  }

  findByPNR(pnr: string): { node: WaitingNode | null; steps: number } {
    let curr = this.front;
    let steps = 0;
    while (curr !== null) {
      steps++;
      if (curr.pnr === pnr) {
        return { node: curr, steps };
      }
      curr = curr.next;
    }
    return { node: null, steps };
  }

  getFrontAddr(): string | null {
    return this.front ? this.front.memAddr : null;
  }

  getRearAddr(): string | null {
    return this.rear ? this.rear.memAddr : null;
  }

  toSnapshot(): WaitingSnapshot[] {
    const out: WaitingSnapshot[] = [];
    let curr = this.front;
    while (curr !== null) {
      out.push({
        pnr: curr.pnr,
        name: curr.name,
        age: curr.age,
        gender: curr.gender,
        waitingNumber: curr.waitingNumber,
        trainNumber: curr.trainNumber,
        bookingTime: curr.bookingTime,
        memAddr: curr.memAddr,
        nextAddr: curr.next ? curr.next.memAddr : null,
      });
      curr = curr.next;
    }
    return out;
  }

  clear(): number {
    let freed = 0;
    let curr = this.front;
    while (curr !== null) {
      const nextNode = curr.next;
      curr.next = null;
      curr = nextNode;
      freed++;
    }
    this.front = null;
    this.rear = null;
    this.count = 0;
    return freed;
  }
}

/**
 * Train instance owning its own boolean seat array, Singly Linked List, and FIFO Queue.
 */
export class TrainInstance {
  readonly trainNumber: number;
  readonly trainName: string;
  readonly route: string;
  readonly stops: TrainStop[];
  totalSeats: number;
  maxWaiting: number;
  seats: boolean[]; // 1-indexed: seats[1..totalSeats]
  confirmedList: ConfirmedLinkedList;
  waitingQueue: WaitingQueue;

  constructor(
    trainNumber: number,
    trainName: string,
    route: string,
    stops: TrainStop[],
    totalSeats: number = 5,
    maxWaiting: number = 5
  ) {
    this.trainNumber = trainNumber;
    this.trainName = trainName;
    this.route = route;
    this.stops = stops;
    this.totalSeats = totalSeats;
    this.maxWaiting = maxWaiting;
    this.seats = new Array<boolean>(totalSeats + 1).fill(false);
    this.confirmedList = new ConfirmedLinkedList();
    this.waitingQueue = new WaitingQueue();
  }

  getLowestFreeSeat(): number | null {
    for (let s = 1; s <= this.totalSeats; s++) {
      if (!this.seats[s]) return s;
    }
    return null;
  }

  getAvailableSeatCount(): number {
    let free = 0;
    for (let s = 1; s <= this.totalSeats; s++) {
      if (!this.seats[s]) free++;
    }
    return free;
  }

  reconfigure(totalSeats: number, maxWaiting: number): number {
    const freedConfirmed = this.confirmedList.clear();
    const freedWaiting = this.waitingQueue.clear();
    this.totalSeats = totalSeats;
    this.maxWaiting = maxWaiting;
    this.seats = new Array<boolean>(totalSeats + 1).fill(false);
    return freedConfirmed + freedWaiting;
  }

  toSnapshot(): TrainSnapshot {
    const bookedSeats = this.confirmedList.size();
    return {
      trainNumber: this.trainNumber,
      trainName: this.trainName,
      route: this.route,
      stops: this.stops,
      totalSeats: this.totalSeats,
      maxWaiting: this.maxWaiting,
      seats: [...this.seats],
      confirmedNodes: this.confirmedList.toSnapshot(),
      waitingNodes: this.waitingQueue.toSnapshot(),
      availableSeats: this.getAvailableSeatCount(),
      bookedSeats,
      waitingCount: this.waitingQueue.size(),
      nextFreeSeat: this.getLowestFreeSeat(),
      headAddr: this.confirmedList.getHeadAddr(),
      frontAddr: this.waitingQueue.getFrontAddr(),
      rearAddr: this.waitingQueue.getRearAddr(),
    };
  }
}

export const INITIAL_TRAINS: Array<{
  trainNumber: number;
  trainName: string;
  route: string;
  stops: TrainStop[];
}> = [
  {
    trainNumber: 12951,
    trainName: 'Rajdhani Express',
    route: 'Mumbai Central → New Delhi',
    stops: [
      { name: 'Mumbai Central', code: 'MMCT', time: '17:00', km: 0 },
      { name: 'Surat', code: 'ST', time: '19:42', km: 263 },
      { name: 'Vadodara', code: 'BRC', time: '21:08', km: 392 },
      { name: 'Kota', code: 'KOTA', time: '03:15', km: 920 },
      { name: 'New Delhi', code: 'NDLS', time: '08:32', km: 1386 },
    ],
  },
  {
    trainNumber: 12009,
    trainName: 'Shatabdi Express',
    route: 'Mumbai Central → Ahmedabad',
    stops: [
      { name: 'Mumbai Central', code: 'MMCT', time: '06:20', km: 0 },
      { name: 'Borivali', code: 'BVI', time: '06:51', km: 30 },
      { name: 'Surat', code: 'ST', time: '09:30', km: 263 },
      { name: 'Vadodara', code: 'BRC', time: '11:02', km: 392 },
      { name: 'Ahmedabad', code: 'ADI', time: '12:45', km: 493 },
    ],
  },
  {
    trainNumber: 12267,
    trainName: 'Duronto Express',
    route: 'Mumbai Central → Howrah',
    stops: [
      { name: 'Mumbai Central', code: 'MMCT', time: '17:15', km: 0 },
      { name: 'Nagpur', code: 'NGP', time: '04:05', km: 837 },
      { name: 'Bilaspur', code: 'BSP', time: '09:50', km: 1249 },
      { name: 'Tatanagar', code: 'TATA', time: '15:30', km: 1718 },
      { name: 'Howrah', code: 'HWH', time: '19:30', km: 1968 },
    ],
  },
];

export function validatePassengerInput(
  name: string,
  ageRaw: string | number,
  genderRaw: string
): { valid: true; name: string; age: number; gender: Gender } | { valid: false; error: string } {
  const trimmedName = name.trim();
  if (!trimmedName) {
    return { valid: false, error: 'Passenger name cannot be empty.' };
  }
  if (trimmedName.length > 28) {
    return { valid: false, error: 'Passenger name must be 28 characters or fewer.' };
  }

  const ageStr = String(ageRaw).trim();
  if (!/^\d+$/.test(ageStr)) {
    return { valid: false, error: 'Invalid age. Please enter a whole number between 1 and 120.' };
  }
  const age = Number(ageStr);
  if (age < 1 || age > 120) {
    return { valid: false, error: 'Age must be between 1 and 120.' };
  }

  const g = genderRaw.trim().toUpperCase();
  if (g !== 'M' && g !== 'F' && g !== 'O') {
    return { valid: false, error: 'Invalid gender. Enter M (Male), F (Female), or O (Other).' };
  }

  return { valid: true, name: trimmedName, age, gender: g };
}

/**
 * Core 3-Train Railway Reservation System.
 */
export class ReservationSystem {
  private trains: Map<number, TrainInstance> = new Map();
  private nextPnrCounter: number = 1001;
  private traceCounter: number = 1;
  private lastTrace: TraceEvent;

  constructor(defaultSeats: number = 5, defaultMaxWaiting: number = 5) {
    for (const t of INITIAL_TRAINS) {
      this.trains.set(
        t.trainNumber,
        new TrainInstance(
          t.trainNumber,
          t.trainName,
          t.route,
          t.stops,
          defaultSeats,
          defaultMaxWaiting
        )
      );
    }
    this.lastTrace = {
      id: this.traceCounter++,
      type: 'INIT',
      trainNumber: 12951,
      summary: 'Initialized 3 trains with empty Singly Linked Lists (head = NULL) and FIFO Queues (front = rear = NULL).',
      pointerSteps: [
        'seats[1..5] initialized to false (all free)',
        'ConfirmedList::head = NULL',
        'WaitingQueue::front = NULL, rear = NULL',
      ],
      timestamp: formatBookingTime(),
    };
  }

  getTrainNumbers(): number[] {
    return Array.from(this.trains.keys());
  }

  getTrain(trainNumber: number): TrainInstance | undefined {
    return this.trains.get(trainNumber);
  }

  getTrainSnapshot(trainNumber: number): TrainSnapshot {
    const train = this.trains.get(trainNumber);
    if (!train) {
      throw new Error(`Train ${trainNumber} not found`);
    }
    return train.toSnapshot();
  }

  getAllTrainSnapshots(): TrainSnapshot[] {
    return Array.from(this.trains.values()).map((t) => t.toSnapshot());
  }

  getLastTrace(): TraceEvent {
    return this.lastTrace;
  }

  isSystemEmpty(): boolean {
    for (const train of this.trains.values()) {
      if (!train.confirmedList.isEmpty() || !train.waitingQueue.isEmpty()) {
        return false;
      }
    }
    return true;
  }

  private generateUniquePNR(): string {
    return `PNR${this.nextPnrCounter++}`;
  }

  bookTicket(
    trainNumber: number,
    name: string,
    ageRaw: string | number,
    genderRaw: string
  ): BookResult {
    const train = this.trains.get(trainNumber);
    if (!train) {
      return {
        status: 'ERROR',
        message: `Train ${trainNumber} does not exist.`,
        trainNumber,
      };
    }

    const validation = validatePassengerInput(name, ageRaw, genderRaw);
    if (!validation.valid) {
      return {
        status: 'ERROR',
        message: validation.error,
        trainNumber,
      };
    }

    const freeSeat = train.getLowestFreeSeat();
    const nowStr = formatBookingTime();

    if (freeSeat !== null) {
      const pnr = this.generateUniquePNR();
      train.seats[freeSeat] = true;
      const node = train.confirmedList.insert(
        {
          pnr,
          name: validation.name,
          age: validation.age,
          gender: validation.gender,
          trainNumber,
          bookingTime: nowStr,
        },
        freeSeat
      );

      this.lastTrace = {
        id: this.traceCounter++,
        type: 'BOOK_CONFIRMED',
        trainNumber,
        summary: `Allocated lowest free seat #${freeSeat} to ${validation.name} (${pnr}) and appended ConfirmedNode @ ${node.memAddr}.`,
        pointerSteps: [
          `Scan seats[1..${train.totalSeats}] -> lowest free seat = ${freeSeat}`,
          `seats[${freeSeat}] = true`,
          `new ConfirmedNode(${pnr}, Seat ${freeSeat}) @ ${node.memAddr}`,
          train.confirmedList.size() === 1
            ? `ConfirmedList::head = ${node.memAddr}`
            : `tail->next = ${node.memAddr}; ${node.memAddr}->next = NULL`,
        ],
        highlightedPnr: pnr,
        highlightedSeat: freeSeat,
        timestamp: nowStr,
      };

      return {
        status: 'CONFIRMED',
        message: `Ticket CONFIRMED! PNR: ${pnr} | Train: ${trainNumber} | Seat: #${freeSeat}`,
        pnr,
        seatNumber: freeSeat,
        trainNumber,
      };
    }

    if (train.waitingQueue.size() < train.maxWaiting) {
      const pnr = this.generateUniquePNR();
      const prevRear = train.waitingQueue.getRearAddr();
      const node = train.waitingQueue.enqueue({
        pnr,
        name: validation.name,
        age: validation.age,
        gender: validation.gender,
        trainNumber,
        bookingTime: nowStr,
      });

      this.lastTrace = {
        id: this.traceCounter++,
        type: 'BOOK_WAITING',
        trainNumber,
        summary: `All ${train.totalSeats} seats booked. Enqueued ${validation.name} (${pnr}) at rear as WL${node.waitingNumber} @ ${node.memAddr}.`,
        pointerSteps: [
          `seats[1..${train.totalSeats}] all true (no free seat)`,
          `waitingQueue.size() < ${train.maxWaiting} -> FIFO enqueue()`,
          `new WaitingNode(${pnr}, WL${node.waitingNumber}) @ ${node.memAddr}`,
          prevRear
            ? `rear(${prevRear})->next = ${node.memAddr}; rear = ${node.memAddr}`
            : `front = rear = ${node.memAddr}`,
        ],
        highlightedPnr: pnr,
        timestamp: nowStr,
      };

      return {
        status: 'WAITING',
        message: `Added to WAITING LIST! PNR: ${pnr} | Train: ${trainNumber} | Position: WL${node.waitingNumber}`,
        pnr,
        waitingNumber: node.waitingNumber,
        trainNumber,
      };
    }

    this.lastTrace = {
      id: this.traceCounter++,
      type: 'BOOK_REGRET',
      trainNumber,
      summary: `Booking Closed / Regret on Train ${trainNumber}: ${train.totalSeats}/${train.totalSeats} seats booked and ${train.maxWaiting}/${train.maxWaiting} waiting slots full.`,
      pointerSteps: [
        `seats[1..${train.totalSeats}] full`,
        `waitingQueue.size() == maxWaiting (${train.maxWaiting})`,
        `No node allocated -> returned BOOKING CLOSED / REGRET`,
      ],
      timestamp: nowStr,
    };

    return {
      status: 'REGRET',
      message: `Booking Closed / Regret — No seats or waiting list slots available on Train ${trainNumber}.`,
      trainNumber,
    };
  }

  cancelTicket(rawPnr: string): CancelResult {
    const pnr = rawPnr.trim().toUpperCase();
    const nowStr = formatBookingTime();

    if (this.isSystemEmpty()) {
      this.lastTrace = {
        id: this.traceCounter++,
        type: 'SEARCH_NOT_FOUND',
        trainNumber: 12951,
        summary: `Cancellation aborted: system has zero active bookings.`,
        pointerSteps: ['All trains have head == NULL and front == NULL'],
        timestamp: nowStr,
      };
      return {
        status: 'EMPTY_SYSTEM',
        message: 'Cancellation failed: There are no active bookings in the system.',
      };
    }

    for (const train of this.trains.values()) {
      const removedConfirmed = train.confirmedList.removeByPNR(pnr);
      if (removedConfirmed !== null) {
        const freedSeat = removedConfirmed.seatNumber;
        train.seats[freedSeat] = false;

        if (!train.waitingQueue.isEmpty()) {
          const promotedWaiting = train.waitingQueue.dequeue()!;
          train.seats[freedSeat] = true;
          const promotedNode = train.confirmedList.insert(
            {
              pnr: promotedWaiting.pnr,
              name: promotedWaiting.name,
              age: promotedWaiting.age,
              gender: promotedWaiting.gender,
              trainNumber: train.trainNumber,
              bookingTime: promotedWaiting.bookingTime,
            },
            freedSeat
          );

          this.lastTrace = {
            id: this.traceCounter++,
            type: 'CANCEL_CONFIRMED_PROMOTE',
            trainNumber: train.trainNumber,
            summary: `Cancelled ${pnr} (freed Seat #${freedSeat}) -> Dequeued WL1 ${promotedWaiting.pnr} and promoted into Seat #${freedSeat}.`,
            pointerSteps: [
              `Unlink & delete ConfirmedNode(${pnr}) @ ${removedConfirmed.memAddr}; seats[${freedSeat}] = false`,
              `dequeue() front WaitingNode(${promotedWaiting.pnr}) @ ${promotedWaiting.memAddr}`,
              `seats[${freedSeat}] = true; insert ConfirmedNode(${promotedWaiting.pnr}, Seat ${freedSeat}) @ ${promotedNode.memAddr}`,
              train.waitingQueue.isEmpty()
                ? `WaitingQueue now empty (front = rear = NULL)`
                : `Renumbered remaining ${train.waitingQueue.size()} waiting passenger(s) starting at WL1`,
            ],
            highlightedPnr: promotedWaiting.pnr,
            promotedPnr: promotedWaiting.pnr,
            highlightedSeat: freedSeat,
            timestamp: nowStr,
          };

          return {
            status: 'CANCELLED_AND_PROMOTED',
            message: `Cancelled ${pnr} (${removedConfirmed.name}). Freed Seat #${freedSeat} automatically assigned to ${promotedWaiting.name} (${promotedWaiting.pnr}) from Waiting List!`,
            cancelledPnr: pnr,
            cancelledName: removedConfirmed.name,
            freedSeat,
            promotedPnr: promotedWaiting.pnr,
            promotedName: promotedWaiting.name,
            trainNumber: train.trainNumber,
          };
        }

        this.lastTrace = {
          id: this.traceCounter++,
          type: 'CANCEL_CONFIRMED_FREE',
          trainNumber: train.trainNumber,
          summary: `Cancelled ${pnr} (${removedConfirmed.name}). Waiting list empty, so Seat #${freedSeat} returned to available pool.`,
          pointerSteps: [
            `Unlink & delete ConfirmedNode(${pnr}) @ ${removedConfirmed.memAddr}`,
            `seats[${freedSeat}] = false (reusable on next booking)`,
            `waitingQueue.isEmpty() == true -> no promotion needed`,
          ],
          highlightedSeat: freedSeat,
          timestamp: nowStr,
        };

        return {
          status: 'CANCELLED_SEAT_FREED',
          message: `Cancelled ${pnr} (${removedConfirmed.name}). Waiting list is empty; Seat #${freedSeat} is now available.`,
          cancelledPnr: pnr,
          cancelledName: removedConfirmed.name,
          freedSeat,
          trainNumber: train.trainNumber,
        };
      }

      const removedWaiting = train.waitingQueue.removeByPNR(pnr);
      if (removedWaiting !== null) {
        this.lastTrace = {
          id: this.traceCounter++,
          type: 'CANCEL_WAITING',
          trainNumber: train.trainNumber,
          summary: `Removed ${pnr} (${removedWaiting.name}) from Waiting Queue (was WL${removedWaiting.waitingNumber}) and renumbered remaining nodes.`,
          pointerSteps: [
            `Traverse WaitingQueue -> match ${pnr} @ ${removedWaiting.memAddr}`,
            `Unlink node, update rear pointer if tail, delete node`,
            train.waitingQueue.isEmpty()
              ? `WaitingQueue now empty (front = rear = NULL)`
              : `renumber() updated remaining ${train.waitingQueue.size()} node(s) sequentially`,
          ],
          timestamp: nowStr,
        };

        return {
          status: 'CANCELLED_WAITING',
          message: `Cancelled waiting list ticket ${pnr} (${removedWaiting.name}, was WL${removedWaiting.waitingNumber}). Remaining waiting list renumbered.`,
          cancelledPnr: pnr,
          cancelledName: removedWaiting.name,
          trainNumber: train.trainNumber,
        };
      }
    }

    this.lastTrace = {
      id: this.traceCounter++,
      type: 'SEARCH_NOT_FOUND',
      trainNumber: 12951,
      summary: `PNR ${pnr} was not found in any train's Confirmed List or Waiting Queue.`,
      pointerSteps: [
        `Linear scan across all 3 ConfirmedLinkedLists -> no match`,
        `Linear scan across all 3 WaitingQueues -> no match`,
      ],
      timestamp: nowStr,
    };

    return {
      status: 'NOT_FOUND',
      message: `Error: PNR "${pnr}" not found in any train.`,
    };
  }

  checkPnrStatus(rawPnr: string): PnrStatusResult {
    const pnr = rawPnr.trim().toUpperCase();
    const nowStr = formatBookingTime();
    let totalSteps = 0;

    for (const train of this.trains.values()) {
      const cRes = train.confirmedList.findByPNR(pnr);
      totalSteps += cRes.steps;
      if (cRes.node) {
        this.lastTrace = {
          id: this.traceCounter++,
          type: 'SEARCH_FOUND',
          trainNumber: train.trainNumber,
          summary: `Found ${pnr} in Train ${train.trainNumber} Confirmed List at Seat #${cRes.node.seatNumber} after ${totalSteps} node check(s).`,
          pointerSteps: [
            `Traverse ConfirmedList::head -> matched ${pnr} @ ${cRes.node.memAddr}`,
            `Status: CONFIRMED | Seat #${cRes.node.seatNumber}`,
          ],
          highlightedPnr: pnr,
          highlightedSeat: cRes.node.seatNumber,
          timestamp: nowStr,
        };

        return {
          found: true,
          status: 'CONFIRMED',
          trainNumber: train.trainNumber,
          trainName: train.trainName,
          seatNumber: cRes.node.seatNumber,
          traversedCount: totalSteps,
          passenger: {
            pnr: cRes.node.pnr,
            name: cRes.node.name,
            age: cRes.node.age,
            gender: cRes.node.gender,
            trainNumber: train.trainNumber,
            bookingTime: cRes.node.bookingTime,
          },
        };
      }

      const wRes = train.waitingQueue.findByPNR(pnr);
      totalSteps += wRes.steps;
      if (wRes.node) {
        this.lastTrace = {
          id: this.traceCounter++,
          type: 'SEARCH_FOUND',
          trainNumber: train.trainNumber,
          summary: `Found ${pnr} in Train ${train.trainNumber} Waiting Queue at WL${wRes.node.waitingNumber} after ${totalSteps} node check(s).`,
          pointerSteps: [
            `Traverse WaitingQueue::front -> matched ${pnr} @ ${wRes.node.memAddr}`,
            `Status: WAITING | Position WL${wRes.node.waitingNumber}`,
          ],
          highlightedPnr: pnr,
          timestamp: nowStr,
        };

        return {
          found: true,
          status: 'WAITING',
          trainNumber: train.trainNumber,
          trainName: train.trainName,
          waitingNumber: wRes.node.waitingNumber,
          traversedCount: totalSteps,
          passenger: {
            pnr: wRes.node.pnr,
            name: wRes.node.name,
            age: wRes.node.age,
            gender: wRes.node.gender,
            trainNumber: train.trainNumber,
            bookingTime: wRes.node.bookingTime,
          },
        };
      }
    }

    this.lastTrace = {
      id: this.traceCounter++,
      type: 'SEARCH_NOT_FOUND',
      trainNumber: 12951,
      summary: `PNR ${pnr} NOT FOUND across all trains (${totalSteps} nodes inspected).`,
      pointerSteps: [`Checked all ConfirmedLinkedLists and WaitingQueues -> NULL`],
      timestamp: nowStr,
    };

    return {
      found: false,
      status: 'NOT_FOUND',
      traversedCount: totalSteps,
    };
  }

  reconfigureTrain(trainNumber: number, totalSeats: number, maxWaiting: number): void {
    const train = this.trains.get(trainNumber);
    if (!train) return;
    const freed = train.reconfigure(totalSeats, maxWaiting);
    this.lastTrace = {
      id: this.traceCounter++,
      type: 'CONFIG_UPDATED',
      trainNumber,
      summary: `Updated Train ${trainNumber} capacity to ${totalSeats} seats and ${maxWaiting} max waiting slots (freed ${freed} node(s)).`,
      pointerSteps: [
        `delete[] old seats array; new bool[${totalSeats + 1}] = {false}`,
        `Cleared ${freed} allocated node(s) -> head = NULL, front = rear = NULL`,
      ],
      timestamp: formatBookingTime(),
    };
  }

  resetAll(defaultSeats?: number, defaultMaxWaiting?: number): number {
    let freedTotal = 0;
    for (const train of this.trains.values()) {
      const s = defaultSeats ?? train.totalSeats;
      const w = defaultMaxWaiting ?? train.maxWaiting;
      freedTotal += train.reconfigure(s, w);
    }
    this.nextPnrCounter = 1001;
    globalAddrCounter = 0x1040;
    this.lastTrace = {
      id: this.traceCounter++,
      type: 'RESET',
      trainNumber: 12951,
      summary: `Destructor cleanup complete: freed ${freedTotal} dynamically allocated node(s) across all 3 trains.`,
      pointerSteps: [
        `~ConfirmedList() walked head -> next and deleted every node`,
        `~WaitingQueue() walked front -> next and deleted every node`,
        `All seats[] reset to false; PNR counter reset to PNR1001`,
      ],
      timestamp: formatBookingTime(),
    };
    return freedTotal;
  }

  seedSampleFleet(): void {
    this.resetAll(5, 5);
    // Train 12951 Rajdhani Express: full 5/5 seats + 2 waiting list (ready to demonstrate FIFO promotion)
    this.bookTicket(12951, 'Aarav Sharma', 24, 'M');
    this.bookTicket(12951, 'Meera Nair', 28, 'F');
    this.bookTicket(12951, 'Rohan Verma', 27, 'M');
    this.bookTicket(12951, 'Ananya Iyer', 22, 'F');
    this.bookTicket(12951, 'Kabir Patel', 31, 'M');
    this.bookTicket(12951, 'Priya Menon', 29, 'F');
    this.bookTicket(12951, 'Devansh Joshi', 34, 'M');

    // Train 12009 Shatabdi Express: 3/5 seats booked (2 free)
    this.bookTicket(12009, 'Sneha Kulkarni', 26, 'F');
    this.bookTicket(12009, 'Vikram Rao', 41, 'M');
    this.bookTicket(12009, 'Neha Deshmukh', 25, 'F');

    // Train 12267 Duronto Express: 2/5 seats booked (3 free)
    this.bookTicket(12267, 'Siddharth Bose', 36, 'M');
    this.bookTicket(12267, 'Ishita Sen', 23, 'F');

    this.lastTrace = {
      id: this.traceCounter++,
      type: 'INIT',
      trainNumber: 12951,
      summary:
        'Loaded live fleet state: Train 12951 is at 5/5 confirmed seats with WL1 (Priya Menon) & WL2 (Devansh Joshi) queued for FIFO promotion.',
      pointerSteps: [
        '12951 ConfirmedList: 5 linked nodes (Seat #1–#5), WaitingQueue: WL1 -> WL2',
        '12009 ConfirmedList: 3 linked nodes (Seat #1–#3), 2 free seats available',
        '12267 ConfirmedList: 2 linked nodes (Seat #1–#2), 3 free seats available',
      ],
      highlightedPnr: 'PNR1006',
      timestamp: formatBookingTime(),
    };
  }

  /* ──────────────── ASCII Table Formatters (matches C++ CLI output) ──────────────── */

  formatConfirmedTable(trainNumber: number): string[] {
    const snap = this.getTrainSnapshot(trainNumber);
    const lines: string[] = [];
    lines.push(`=== CONFIRMED PASSENGERS — ${snap.trainNumber} ${snap.trainName} ===`);
    if (snap.confirmedNodes.length === 0) {
      lines.push('  (No confirmed passengers on this train.)');
      return lines;
    }
    const sep = '+---------+--------------------+-----+-----+------+----------+';
    lines.push(sep);
    lines.push('| PNR     | Name               | Age | Gen | Seat | Booked   |');
    lines.push(sep);
    for (const n of snap.confirmedNodes) {
      const pnr = n.pnr.padEnd(7);
      const name = n.name.slice(0, 18).padEnd(18);
      const age = String(n.age).padStart(3);
      const gen = n.gender.padEnd(3);
      const seat = `#${n.seatNumber}`.padEnd(4);
      const time = n.bookingTime.padEnd(8);
      lines.push(`| ${pnr} | ${name} | ${age} | ${gen} | ${seat} | ${time} |`);
    }
    lines.push(sep);
    lines.push(`Total Confirmed: ${snap.confirmedNodes.length} / ${snap.totalSeats}`);
    return lines;
  }

  formatWaitingTable(trainNumber: number): string[] {
    const snap = this.getTrainSnapshot(trainNumber);
    const lines: string[] = [];
    lines.push(`=== WAITING LIST (FIFO QUEUE) — ${snap.trainNumber} ${snap.trainName} ===`);
    if (snap.waitingNodes.length === 0) {
      lines.push('  (Waiting list is currently empty.)');
      return lines;
    }
    const sep = '+------+---------+--------------------+-----+-----+----------+';
    lines.push(sep);
    lines.push('| WL#  | PNR     | Name               | Age | Gen | Queued   |');
    lines.push(sep);
    for (const n of snap.waitingNodes) {
      const wl = `WL${n.waitingNumber}`.padEnd(4);
      const pnr = n.pnr.padEnd(7);
      const name = n.name.slice(0, 18).padEnd(18);
      const age = String(n.age).padStart(3);
      const gen = n.gender.padEnd(3);
      const time = n.bookingTime.padEnd(8);
      lines.push(`| ${wl} | ${pnr} | ${name} | ${age} | ${gen} | ${time} |`);
    }
    lines.push(sep);
    lines.push(`Total Waiting: ${snap.waitingNodes.length} / ${snap.maxWaiting}`);
    return lines;
  }

  getAllStations(): Array<{ name: string; code: string }> {
    const seen = new Set<string>();
    const list: Array<{ name: string; code: string }> = [];
    for (const train of this.trains.values()) {
      for (const stop of train.stops) {
        if (!seen.has(stop.code)) {
          seen.add(stop.code);
          list.push({ name: stop.name, code: stop.code });
        }
      }
    }
    return list;
  }

  searchTrainsByRoute(fromQuery: string, toQuery: string): RouteSearchMatch[] {
    const f = fromQuery.trim().toLowerCase();
    const t = toQuery.trim().toLowerCase();
    if (!f || !t) return [];

    const matchesStop = (stop: TrainStop, query: string): boolean => {
      const nameLower = stop.name.toLowerCase();
      const codeLower = stop.code.toLowerCase();
      const combined = `${nameLower} (${codeLower})`;
      return (
        nameLower.includes(query) ||
        codeLower === query ||
        combined.includes(query) ||
        query.includes(nameLower) ||
        query.includes(`(${codeLower})`)
      );
    };

    const results: RouteSearchMatch[] = [];
    for (const train of this.trains.values()) {
      const fromIdx = train.stops.findIndex((s) => matchesStop(s, f));
      if (fromIdx === -1) continue;
      const toIdx = train.stops.findIndex(
        (s, idx) => idx > fromIdx && matchesStop(s, t)
      );
      if (toIdx === -1) continue;

      const boardingStop = train.stops[fromIdx];
      const alightingStop = train.stops[toIdx];
      const intermediateStops = train.stops.slice(fromIdx + 1, toIdx);
      const availableSeats = train.getAvailableSeatCount();
      const waitingCount = train.waitingQueue.size();
      const nextSeat = train.getLowestFreeSeat();

      let bookingStatus: RouteSearchMatch['bookingStatus'] = 'REGRET';
      let nextAllocationLabel = 'Booking Closed / Regret';
      if (availableSeats > 0 && nextSeat !== null) {
        bookingStatus = 'AVAILABLE';
        nextAllocationLabel = `${availableSeats} Free (Next #${nextSeat})`;
      } else if (waitingCount < train.maxWaiting) {
        bookingStatus = 'WAITLIST';
        nextAllocationLabel = `Waitlist WL${waitingCount + 1}`;
      }

      results.push({
        trainNumber: train.trainNumber,
        trainName: train.trainName,
        fullRoute: train.route,
        boardingStop,
        alightingStop,
        intermediateStops,
        segmentKm: alightingStop.km - boardingStop.km,
        availableSeats,
        totalSeats: train.totalSeats,
        waitingCount,
        maxWaiting: train.maxWaiting,
        bookingStatus,
        nextAllocationLabel,
      });
    }

    return results;
  }

  formatRouteSearchResults(fromQuery: string, toQuery: string): string[] {
    const matches = this.searchTrainsByRoute(fromQuery, toQuery);
    const lines: string[] = [
      `=== TRAIN ROUTE SEARCH: "${fromQuery.trim()}" -> "${toQuery.trim()}" ===`,
    ];
    if (matches.length === 0) {
      lines.push('  No direct trains found connecting these locations in this direction.');
      return lines;
    }
    for (const m of matches) {
      lines.push(
        `  [${m.trainNumber}] ${m.trainName.padEnd(17)} | ${m.boardingStop.code} (${m.boardingStop.time}) -> ${m.alightingStop.code} (${m.alightingStop.time}) | ${m.segmentKm} km | ${m.nextAllocationLabel}`
      );
    }
    return lines;
  }

  formatSeatAvailability(trainNumber: number): string[] {
    const snap = this.getTrainSnapshot(trainNumber);
    const seatTokens: string[] = [];
    for (let s = 1; s <= snap.totalSeats; s++) {
      seatTokens.push(`[S${s}:${snap.seats[s] ? 'BOOK' : 'FREE'}]`);
    }
    return [
      `=== SEAT AVAILABILITY — ${snap.trainNumber} ${snap.trainName} ===`,
      `Route           : ${snap.route}`,
      `Total Seats     : ${snap.totalSeats}`,
      `Booked Seats    : ${snap.bookedSeats}`,
      `Available Seats : ${snap.availableSeats}`,
      `Waiting Count   : ${snap.waitingCount} / ${snap.maxWaiting}`,
      `Seat Map        : ${seatTokens.join(' ')}`,
    ];
  }
}
