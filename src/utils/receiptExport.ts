import type { TrainSnapshot } from '../dsa/ReservationEngine';

const RECEIPT_WIDTH = 66;

function padRight(text: string, width: number): string {
  if (text.length >= width) return text.slice(0, width);
  return text + ' '.repeat(width - text.length);
}

function centerLine(text: string, width: number = RECEIPT_WIDTH): string {
  if (text.length >= width) return text.slice(0, width);
  const left = Math.floor((width - text.length) / 2);
  return ' '.repeat(left) + text;
}

function keyValueLine(label: string, value: string): string {
  const cleanLabel = `${label}:`;
  const gap = Math.max(1, RECEIPT_WIDTH - cleanLabel.length - value.length);
  return `${cleanLabel}${' '.repeat(gap)}${value}`;
}

export function formatConfirmedManifestReceipt(
  train: TrainSnapshot,
  generatedAt: Date = new Date()
): string {
  const doubleRule = '='.repeat(RECEIPT_WIDTH);
  const singleRule = '-'.repeat(RECEIPT_WIDTH);
  const dottedRule = '.'.repeat(RECEIPT_WIDTH);

  const pad2 = (n: number) => String(n).padStart(2, '0');
  const datePart = `${generatedAt.getFullYear()}-${pad2(
    generatedAt.getMonth() + 1
  )}-${pad2(generatedAt.getDate())}`;
  const timePart = `${pad2(generatedAt.getHours())}:${pad2(
    generatedAt.getMinutes()
  )}:${pad2(generatedAt.getSeconds())}`;
  const receiptId = `RCPT-${train.trainNumber}-${datePart.replace(/-/g, '')}-${timePart.replace(/:/g, '')}`;

  const occupancyPct = Math.round(
    (train.bookedSeats / Math.max(1, train.totalSeats)) * 100
  );

  const firstStop = train.stops[0];
  const lastStop = train.stops[train.stops.length - 1];
  const routeLine =
    firstStop && lastStop
      ? `${firstStop.name} (${firstStop.code} ${firstStop.time}) -> ${lastStop.name} (${lastStop.code} ${lastStop.time})`
      : train.route;

  const lines: string[] = [
    doubleRule,
    centerLine('RAILQUEUE RAILWAY RESERVATION SYSTEM'),
    centerLine('CONFIRMED PASSENGER MANIFEST RECEIPT'),
    doubleRule,
    keyValueLine('Receipt No', receiptId),
    keyValueLine('Issued On', `${datePart} ${timePart}`),
    keyValueLine('Train', `${train.trainNumber} ${train.trainName}`),
    keyValueLine('Corridor', routeLine),
    singleRule,
    'CAPACITY SUMMARY',
    dottedRule,
    keyValueLine(
      'Confirmed Seats',
      `${train.bookedSeats} / ${train.totalSeats} (${occupancyPct}% Full)`
    ),
    keyValueLine('Available Seats', `${train.availableSeats}`),
    keyValueLine(
      'Waiting Queue',
      `${train.waitingCount} / ${train.maxWaiting} queued`
    ),
    keyValueLine(
      'Linked List Head',
      train.headAddr ? `${train.headAddr}` : 'NULL (empty)'
    ),
    singleRule,
    'CONFIRMED PASSENGERS (Singly Linked List Order)',
    singleRule,
  ];

  if (train.confirmedNodes.length === 0) {
    lines.push(centerLine('*** NO CONFIRMED PASSENGERS ON THIS TRAIN ***'));
    lines.push(centerLine('All seats are currently available for booking.'));
  } else {
    lines.push(
      `${padRight('SEAT', 6)} ${padRight('PNR', 9)} ${padRight(
        'PASSENGER NAME',
        22
      )} ${padRight('AGE/G', 7)} ${padRight('BOOKED', 9)} ${padRight('NODE', 7)}`
    );
    lines.push(dottedRule);

    for (const node of train.confirmedNodes) {
      const seatStr = `#${String(node.seatNumber).padStart(2, '0')}`;
      const ageGen = `${String(node.age).padStart(2, ' ')}/${node.gender}`;
      lines.push(
        `${padRight(seatStr, 6)} ${padRight(node.pnr, 9)} ${padRight(
          node.name,
          22
        )} ${padRight(ageGen, 7)} ${padRight(node.bookingTime, 9)} ${padRight(
          node.memAddr,
          7
        )}`
      );
    }
  }

  lines.push(singleRule);

  // Compact coach seat map
  const seatTokens: string[] = [];
  for (let s = 1; s <= train.totalSeats; s++) {
    seatTokens.push(`[S${pad2(s)}:${train.seats[s] ? 'BOOK' : 'FREE'}]`);
  }
  lines.push('COACH SEAT MAP');
  lines.push(dottedRule);
  for (let i = 0; i < seatTokens.length; i += 5) {
    lines.push('  ' + seatTokens.slice(i, i + 5).join('  '));
  }

  lines.push(singleRule);
  lines.push(
    keyValueLine('TOTAL CONFIRMED PASSENGERS', String(train.confirmedNodes.length))
  );
  lines.push(doubleRule);
  lines.push(centerLine('VALIDATED BY RAILQUEUE DISPATCH ENGINE'));
  lines.push(centerLine('Keep this manifest receipt for boarding & verification'));
  lines.push(doubleRule);

  return lines.join('\n') + '\n';
}

export function downloadConfirmedManifestReceipt(train: TrainSnapshot): {
  filename: string;
  content: string;
  confirmedCount: number;
} {
  const now = new Date();
  const content = formatConfirmedManifestReceipt(train, now);
  const safeName = train.trainName
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const filename = `RailQueue_Manifest_${train.trainNumber}_${safeName}.txt`;

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);

  return {
    filename,
    content,
    confirmedCount: train.confirmedNodes.length,
  };
}
