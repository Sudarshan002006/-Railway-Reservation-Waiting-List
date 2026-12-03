import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const FLEET_TRAINS: Record<
  string,
  { name: string; route: string }
> = {
  '12951': {
    name: 'Mumbai Central - New Delhi Tejas Rajdhani Express',
    route: 'Mumbai Central (MMCT) -> Surat (ST) -> Vadodara (BRC) -> Kota (KOTA) -> New Delhi (NDLS)',
  },
  '12009': {
    name: 'Mumbai Central - Gandhinagar Capital Shatabdi Express',
    route: 'Mumbai Central (MMCT) -> Borivali (BVI) -> Surat (ST) -> Vadodara (BRC) -> Ahmedabad (ADI)',
  },
  '12267': {
    name: 'Mumbai Central - Hapa / Howrah Duronto Express',
    route: 'Mumbai Central (MMCT) -> Nagpur (NGP) -> Bilaspur (BSP) -> Tatanagar (TATA) -> Howrah (HWH)',
  },
};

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

function getSafeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function extractJsonObject(rawText: string): Record<string, unknown> | null {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(candidate.slice(start, end + 1));
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function sanitizeStop(item: unknown): LiveStopStatus | null {
  if (!item || typeof item !== 'object') return null;
  const obj = item as Record<string, unknown>;
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  if (!name) return null;
  const rawStatus =
    typeof obj.status === 'string' ? obj.status.toLowerCase() : 'upcoming';
  const status: LiveStopStatus['status'] =
    rawStatus === 'departed' || rawStatus === 'current' || rawStatus === 'upcoming'
      ? rawStatus
      : 'upcoming';

  return {
    name,
    code:
      typeof obj.code === 'string' && obj.code.trim()
        ? obj.code.trim().toUpperCase().slice(0, 8)
        : '—',
    scheduledTime:
      typeof obj.scheduledTime === 'string' && obj.scheduledTime.trim()
        ? obj.scheduledTime.trim()
        : '—',
    actualOrEta:
      typeof obj.actualOrEta === 'string' && obj.actualOrEta.trim()
        ? obj.actualOrEta.trim()
        : '—',
    status,
    delayText:
      typeof obj.delayText === 'string' && obj.delayText.trim()
        ? obj.delayText.trim()
        : 'On Time',
    platform:
      typeof obj.platform === 'string' && obj.platform.trim()
        ? obj.platform.trim()
        : '—',
    distanceKm:
      typeof obj.distanceKm === 'number' && Number.isFinite(obj.distanceKm)
        ? Math.round(obj.distanceKm)
        : null,
  };
}

let cachedAiClient: GoogleGenAI | null = null;
function getGenAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'railqueue-server' });
  });

  app.get('/api/live-train-status/:trainNumber', async (req, res) => {
    const rawTrainNo = String(req.params.trainNumber ?? '').trim();
    if (!/^\d{4,5}$/.test(rawTrainNo)) {
      res.status(400).json({
        ok: false,
        error: 'Please enter a valid 4- or 5-digit Indian Railways train number (e.g., 12951).',
      });
      return;
    }

    const rawDate = String(req.query.date ?? 'today').trim().toLowerCase();
    const startDay = rawDate === 'yesterday' ? 'yesterday' : 'today';

    const ai = getGenAiClient();
    if (!ai) {
      res.status(503).json({
        ok: false,
        error:
          'Live train status lookup is unavailable because GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    const knownTrain = FLEET_TRAINS[rawTrainNo];
    const trainHint = knownTrain
      ? ` (${knownTrain.name})`
      : '';

    const prompt = [
      `Find the current live running status and major station schedule for Indian Railways train ${rawTrainNo}${trainHint} for journey start day: ${startDay}.`,
      `Search live Indian Railways running status sources (such as NTES / RailYatri / Ixigo / ConfirmTkt / Trainman / etrain.info).`,
      `Return ONLY a single valid JSON object (no markdown outside the JSON) matching this exact structure:`,
      `{`,
      `  "trainNumber": "${rawTrainNo}",`,
      `  "trainName": "Official train name",`,
      `  "routeSummary": "Origin Station -> Destination Station",`,
      `  "runningStatus": "Short status like Running On Time, Delayed by 15 min, Yet to Start, Arrived at Destination, or Live GPS Unavailable",`,
      `  "delayMinutes": 0,`,
      `  "currentStation": "Current or last passed station name (or origin if yet to start)",`,
      `  "currentStationCode": "Station code e.g. ST",`,
      `  "nextStation": "Next upcoming halt station name",`,
      `  "nextStationEta": "ETA or scheduled time at next station",`,
      `  "platformHint": "Expected platform number if reported, else —",`,
      `  "lastUpdated": "Reported update time or current IST note",`,
      `  "summary": "2 concise factual sentences describing today's live running status based strictly on search results. If real-time GPS position is not published on the web right now, state the official schedule and note that exact live GPS is on NTES / Where is my Train.",`,
      `  "stops": [`,
      `    {`,
      `      "name": "Station Name",`,
      `      "code": "CODE",`,
      `      "scheduledTime": "HH:MM",`,
      `      "actualOrEta": "HH:MM or On Time",`,
      `      "status": "departed | current | upcoming",`,
      `      "delayText": "On Time or +12m",`,
      `      "platform": "PF 1 or —",`,
      `      "distanceKm": 0`,
      `    }`,
      `  ]`,
      `}`,
      `Include 5 to 8 key major stops along the route in order. Never invent fake delays if live delay data is not found in search results.`,
    ].join('\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const rawText = response.text ?? '';
      const parsed = extractJsonObject(rawText);

      // Extract verified grounding web sources
      const chunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const seenUris = new Set<string>();
      const sources: GroundingSource[] = [];
      for (const chunk of chunks) {
        const web = chunk.web;
        const safeUri = getSafeHttpUrl(web?.uri);
        if (safeUri && !seenUris.has(safeUri)) {
          seenUris.add(safeUri);
          sources.push({
            title:
              typeof web?.title === 'string' && web.title.trim()
                ? web.title.trim()
                : new URL(safeUri).hostname,
            uri: safeUri,
          });
        }
      }

      const rawStops = Array.isArray(parsed?.stops) ? parsed.stops : [];
      const stops = rawStops
        .map(sanitizeStop)
        .filter((s): s is LiveStopStatus => s !== null);

      const payload: LiveTrainPayload = {
        trainNumber: rawTrainNo,
        trainName:
          typeof parsed?.trainName === 'string' && parsed.trainName.trim()
            ? parsed.trainName.trim()
            : knownTrain?.name ?? `Train ${rawTrainNo}`,
        routeSummary:
          typeof parsed?.routeSummary === 'string' && parsed.routeSummary.trim()
            ? parsed.routeSummary.trim()
            : knownTrain?.route ?? 'Indian Railways Corridor',
        runningStatus:
          typeof parsed?.runningStatus === 'string' && parsed.runningStatus.trim()
            ? parsed.runningStatus.trim()
            : 'Status Retrieved',
        delayMinutes:
          typeof parsed?.delayMinutes === 'number' &&
          Number.isFinite(parsed.delayMinutes)
            ? Math.round(parsed.delayMinutes)
            : null,
        currentStation:
          typeof parsed?.currentStation === 'string' &&
          parsed.currentStation.trim()
            ? parsed.currentStation.trim()
            : stops[0]?.name ?? 'See summary',
        currentStationCode:
          typeof parsed?.currentStationCode === 'string' &&
          parsed.currentStationCode.trim()
            ? parsed.currentStationCode.trim().toUpperCase().slice(0, 8)
            : stops[0]?.code ?? '—',
        nextStation:
          typeof parsed?.nextStation === 'string' && parsed.nextStation.trim()
            ? parsed.nextStation.trim()
            : '—',
        nextStationEta:
          typeof parsed?.nextStationEta === 'string' &&
          parsed.nextStationEta.trim()
            ? parsed.nextStationEta.trim()
            : '—',
        platformHint:
          typeof parsed?.platformHint === 'string' && parsed.platformHint.trim()
            ? parsed.platformHint.trim()
            : '—',
        lastUpdated:
          typeof parsed?.lastUpdated === 'string' && parsed.lastUpdated.trim()
            ? parsed.lastUpdated.trim()
            : new Date().toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
              }),
        summary:
          typeof parsed?.summary === 'string' && parsed.summary.trim()
            ? parsed.summary.trim()
            : rawText.trim().slice(0, 400) ||
              'Live schedule retrieved. Check NTES or Where is my Train for exact cell-tower GPS.',
        stops,
      };

      res.json({
        ok: true,
        data: payload,
        sources,
        fetchedAt: new Date().toISOString(),
        startDay,
      });
    } catch (err: unknown) {
      console.error('Live train status lookup failed:', err);
      const errMsg =
        err instanceof Error ? err.message : 'Upstream live train lookup error.';
      const status =
        errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 502;
      res.status(status).json({
        ok: false,
        error:
          status === 429
            ? 'Live status lookup rate limit reached. Please retry in a moment or check NTES directly.'
            : 'Unable to fetch live train running status right now. You can open Where is my Train or NTES directly below.',
      });
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RailQueue server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start RailQueue server:', err);
  process.exit(1);
});
