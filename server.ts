import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type Request, type Response, type NextFunction } from 'express';
import dotenv from 'dotenv';
import QRCode from 'qrcode';
import {
  buildSeedUsers,
  buildSeedShelters,
  buildSeedOrganisations,
  buildSeedEssentials,
  buildSeedDataSources,
  buildSeedStateStatistics,
  buildSeedAuditLogs,
  hashPassword,
  verifyPassword,
  type StoredUser,
} from './server/seedData.ts';
import type {
  AuthUser,
  ShelterRecord,
  OrganisationRecord,
  EssentialItemRecord,
  ReservationRecord,
  ItemRequestRecord,
  DataSourceRecord,
  StateStatisticRecord,
  AuditLogRecord,
  CommunityReportRecord,
  CommunityReportStatus,
  PilotFeedbackRecord,
  VerificationStatus,
  AvailabilityConfidence,
  WarmStopSnapshot,
  CityWeatherRecord,
  WeatherResponse,
} from './src/types.ts';

dotenv.config();

interface DatabaseState {
  users: StoredUser[];
  shelters: ShelterRecord[];
  organisations: OrganisationRecord[];
  essentials: EssentialItemRecord[];
  reservations: ReservationRecord[];
  itemRequests: ItemRequestRecord[];
  dataSources: DataSourceRecord[];
  stateStatistics: StateStatisticRecord[];
  auditLogs: AuditLogRecord[];
  communityReports: CommunityReportRecord[];
  pilotFeedback: PilotFeedbackRecord[];
}

const DB_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'warmstop-db.json');
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const STALE_THRESHOLD_MS = 1000 * 60 * 60 * 24; // 24 hours

function ensureDemoBookableSpace(state: DatabaseState): boolean {
  const demoId = 'sh-demo-hyderabad-test';
  const now = new Date().toISOString();
  let changed = false;
  if (!state.shelters.some((s) => s.static.id === demoId)) {
    state.shelters.unshift({
      static: {
        id: demoId,
        name: '[Demo / Test] Community Warming Space — Online Booking Sandbox',
        category: 'temporary_warming_space',
        demographic: 'All Visitors (Hackathon Test Listing)',
        organisationId: 'org-yashoda-hyd',
        organisationName: 'WarmStop Demo Sandbox (Not a Real Municipal Shelter)',
        operatorType: 'community',
        address: 'Demo test entry — do not travel here (use real GHMC/DUSIB/GCC/BBMP listings below)',
        area: 'Hyderabad (Demo)',
        city: 'Hyderabad',
        state: 'Telangana',
        country: 'India',
        latitude: 17.4065,
        longitude: 78.4772,
        geocodingStatus: 'approximate_area',
        facilities: ['Test booking form', 'Instant QR confirmation', 'Real-time bed count'],
        openingHours: 'Demo sandbox — open 24×7 for testing reservations',
        supportsReservations: true,
        publishedCapacityNote:
          'Clearly labeled test record so visitors and judges can test the stay request form and QR code workflow immediately.',
        sourceName: 'WarmStop Hackathon Demo Sandbox (Test Record)',
        sourceUrl: 'https://warmstop.local/demo-sandbox',
        importedAt: now,
        verificationStatus: 'verified',
        verifiedDate: now,
        verifiedBy: 'Demo Sandbox',
        lastUpdatedAt: now,
        notes: 'DEMO/TEST RECORD ONLY — not a real overnight shelter.',
      },
      live: {
        shelterId: demoId,
        availableBeds: 12,
        totalOperationalCapacity: 20,
        isTemporarilyClosed: false,
        openingStatus: 'open',
        updatedAt: now,
        updatedByOrg: 'WarmStop Demo Sandbox',
        sourceType: 'organisation_dashboard',
        confidence: 'reported_by_organisation',
        statusNote: 'Test capacity — submitting a stay request updates this count in real time.',
        isStale: false,
      },
    });
    changed = true;
  }

  if (state.reservations.length === 0) {
    const checkInDate = now.slice(0, 10);
    const confirmationCode = 'WS-DEMO01';
    state.reservations.push({
      id: 'res-demo-01',
      shelterId: demoId,
      shelterName: '[Demo / Test] Community Warming Space — Online Booking Sandbox',
      city: 'Hyderabad',
      state: 'Telangana',
      userId: 'usr-citizen-01',
      guestName: 'Demo Test Visitor',
      phone: '9000000000',
      guests: 1,
      checkInDate,
      notes: 'Sample test reservation for demonstrating QR confirmation and check-in.',
      status: 'approved',
      confirmationCode,
      qrPayload: JSON.stringify({
        app: 'WarmStop',
        code: confirmationCode,
        shelterId: demoId,
        guests: 1,
        date: checkInDate,
      }),
      createdAt: now,
      updatedAt: now,
    });
    changed = true;
  }

  return changed;
}

function loadDatabase(): DatabaseState {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as DatabaseState;
      if (parsed && Array.isArray(parsed.shelters) && Array.isArray(parsed.users)) {
        if (!Array.isArray(parsed.communityReports)) parsed.communityReports = [];
        if (!Array.isArray(parsed.pilotFeedback)) parsed.pilotFeedback = [];
        if (ensureDemoBookableSpace(parsed)) {
          saveDatabase(parsed);
        }
        return parsed;
      }
    } catch (err) {
      console.error('Failed to read existing database, rebuilding clean seed:', err);
    }
  }
  const initial: DatabaseState = {
    users: buildSeedUsers(),
    shelters: buildSeedShelters(),
    organisations: buildSeedOrganisations(),
    essentials: buildSeedEssentials(),
    reservations: [],
    itemRequests: [],
    dataSources: buildSeedDataSources(),
    stateStatistics: buildSeedStateStatistics(),
    auditLogs: buildSeedAuditLogs(),
    communityReports: [],
    pilotFeedback: [],
  };
  ensureDemoBookableSpace(initial);
  saveDatabase(initial);
  return initial;
}

function saveDatabase(state: DatabaseState): void {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

const db: DatabaseState = loadDatabase();

// Connected Server-Sent Events clients for real-time updates
const sseClients = new Set<Response>();

function markStaleRecords(): number {
  const now = Date.now();
  let flagged = 0;
  for (const shelter of db.shelters) {
    if (shelter.live.updatedAt && shelter.live.confidence !== 'unknown') {
      const age = now - new Date(shelter.live.updatedAt).getTime();
      const shouldBeStale = age > STALE_THRESHOLD_MS;
      if (shouldBeStale && !shelter.live.isStale) {
        shelter.live.isStale = true;
        shelter.live.confidence = 'needs_confirmation';
        flagged++;
      }
    }
  }
  return flagged;
}

function getSnapshot(): WarmStopSnapshot {
  markStaleRecords();
  const nowMs = Date.now();
  // Only return non-expired community reports (3-hour freshness window)
  const activeCommunityReports = (db.communityReports || []).filter(
    (r) => new Date(r.expiresAt).getTime() > nowMs
  );
  return {
    shelters: db.shelters,
    organisations: db.organisations,
    essentials: db.essentials,
    reservations: db.reservations,
    itemRequests: db.itemRequests,
    dataSources: db.dataSources,
    stateStatistics: db.stateStatistics,
    auditLogs: db.auditLogs.slice(0, 120),
    communityReports: activeCommunityReports.slice(0, 200),
    pilotFeedback: (db.pilotFeedback || []).slice(0, 100),
    serverTime: new Date().toISOString(),
  };
}

function broadcastUpdate(reason: string): void {
  const payload = JSON.stringify({
    type: 'snapshot',
    reason,
    snapshot: getSnapshot(),
  });
  for (const client of sseClients) {
    try {
      client.write(`data: ${payload}\n\n`);
    } catch {
      sseClients.delete(client);
    }
  }
}

function recordAudit(
  actor: { id: string; name: string; role: AuthUser['role'] | 'system' },
  action: string,
  entityType: AuditLogRecord['entityType'],
  entityId: string,
  summary: string
): void {
  db.auditLogs.unshift({
    id: `aud-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action,
    entityType,
    entityId,
    summary,
    timestamp: new Date().toISOString(),
  });
  if (db.auditLogs.length > 500) {
    db.auditLogs = db.auditLogs.slice(0, 500);
  }
}

function signToken(user: AuthUser): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(
    JSON.stringify({
      ...user,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyToken(token: string): AuthUser | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expected = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(`${header}.${body}`)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8')) as AuthUser & {
      exp: number;
    };
    if (!payload.exp || Date.now() > payload.exp) return null;
    return {
      id: payload.id,
      name: payload.name,
      email: payload.email,
      role: payload.role,
      organisationId: payload.organisationId,
    };
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  user?: AuthUser;
}

function extractUser(req: AuthedRequest): AuthUser | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return verifyToken(auth.slice(7));
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const user = extractUser(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to perform this action.' });
    return;
  }
  req.user = user;
  next();
}

function requireRole(...roles: AuthUser['role'][]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const user = extractUser(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(user.role)) {
      res.status(403).json({ error: 'You do not have permission for this action.' });
      return;
    }
    req.user = user;
    next();
  };
}

function isValidUrl(value: unknown): boolean {
  if (typeof value !== 'string' || !value.trim()) return true;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeText(value: unknown, maxLen = 400): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

// Scheduled freshness check (simulating AWS EventBridge rule)
setInterval(() => {
  const flagged = markStaleRecords();
  if (flagged > 0) {
    recordAudit(
      { id: 'system', name: 'Freshness Monitor', role: 'system' },
      'EVENTBRIDGE_STALE_SCAN',
      'system',
      'freshness-job',
      `Flagged ${flagged} live status record(s) older than 24 hours as needing confirmation.`
    );
    saveDatabase(db);
    broadcastUpdate('stale_scan');
  }
}, 1000 * 60 * 15);

async function startServer(): Promise<void> {
  const app = express();
  const dynamoDb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: "us-east-1" }));
  app.use(express.json({ limit: '1mb' }));

  // AWS DEMO: Read-only DynamoDB connection
  app.get('/api/aws/demo-shelter', async (_req, res) => {
    try {
      const result = await dynamoDb.send(
        new GetCommand({
          TableName: 'WarmStopShelters',
          Key: { shelterID: 'HYD-DEMO-001' },
        })
      );

      res.status(200).json({
        source: 'AWS DynamoDB',
        demoOnly: true,
        connected: true,
        shelter: result.Item ?? null,
      });
    } catch (error) {
      console.error('AWS DynamoDB read failed:', error);

      res.status(200).json({
        source: 'AWS DynamoDB',
        demoOnly: true,
        connected: false,
        message: 'AWS service is currently unavailable. Showing demo status only.',
        shelter: null,
      });
    }
  });

  // Basic health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, serverTime: new Date().toISOString() });
  });

  // Real-time Server-Sent Events stream
  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const initialPayload = JSON.stringify({
      type: 'snapshot',
      reason: 'connected',
      snapshot: getSnapshot(),
    });
    res.write(`data: ${initialPayload}\n\n`);
    sseClients.add(res);

    const keepAlive = setInterval(() => {
      res.write(`: ping\n\n`);
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  // Snapshot read
  app.get('/api/snapshot', (_req, res) => {
    res.json(getSnapshot());
  });

  // Real-time Weather & Cold-Wave Alert proxy (Open-Meteo, no API key required)
  const WEATHER_CITIES = [
    { city: 'Hyderabad', state: 'Telangana', lat: 17.385, lng: 78.4867 },
    { city: 'New Delhi', state: 'Delhi', lat: 28.6139, lng: 77.209 },
    { city: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707 },
    { city: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
    { city: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.6868, lng: 83.2185 },
    { city: 'Vijayawada', state: 'Andhra Pradesh', lat: 16.5062, lng: 80.648 },
    { city: 'Mumbai', state: 'Maharashtra', lat: 19.076, lng: 72.8777 },
    { city: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
  ];
  let weatherCache: { expiresAt: number; payload: WeatherResponse } | null = null;

  function classifyColdRisk(minTemp: number | null): {
    riskLevel: CityWeatherRecord['riskLevel'];
    riskLabel: string;
  } {
    if (minTemp === null || Number.isNaN(minTemp)) {
      return { riskLevel: 'unavailable', riskLabel: 'Forecast unavailable' };
    }
    if (minTemp <= 8) return { riskLevel: 'cold_wave', riskLabel: 'Cold-Wave Alert' };
    if (minTemp <= 14) return { riskLevel: 'chilly', riskLabel: 'Chilly Night' };
    if (minTemp <= 19) return { riskLevel: 'cool', riskLabel: 'Cool Night' };
    return { riskLevel: 'mild', riskLabel: 'Mild Night' };
  }

  app.get('/api/weather', async (_req, res) => {
    const now = Date.now();
    if (weatherCache && now < weatherCache.expiresAt) {
      res.json({ ...weatherCache.payload, cached: true });
      return;
    }
    try {
      const lats = WEATHER_CITIES.map((c) => c.lat).join(',');
      const lngs = WEATHER_CITIES.map((c) => c.lng).join(',');
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lngs}&current=temperature_2m,wind_speed_10m&daily=temperature_2m_min&forecast_days=1&timezone=Asia%2FKolkata`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const upstream = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!upstream.ok) {
        throw new Error(`Open-Meteo returned HTTP ${upstream.status}`);
      }
      const raw = await upstream.json();
      const rows = Array.isArray(raw) ? raw : [raw];
      const fetchedAt = new Date().toISOString();

      const cities: CityWeatherRecord[] = WEATHER_CITIES.map((meta, idx) => {
        const row = rows[idx] || {};
        const currentTempC =
          typeof row?.current?.temperature_2m === 'number'
            ? row.current.temperature_2m
            : null;
        const windKmh =
          typeof row?.current?.wind_speed_10m === 'number'
            ? row.current.wind_speed_10m
            : null;
        const tonightMinTempC =
          typeof row?.daily?.temperature_2m_min?.[0] === 'number'
            ? row.daily.temperature_2m_min[0]
            : null;
        const { riskLevel, riskLabel } = classifyColdRisk(tonightMinTempC);
        return {
          city: meta.city,
          state: meta.state,
          latitude: meta.lat,
          longitude: meta.lng,
          currentTempC,
          tonightMinTempC,
          windKmh,
          riskLevel,
          riskLabel,
          observedAt:
            typeof row?.current?.time === 'string' ? row.current.time : fetchedAt,
          sourceName: 'Open-Meteo Weather API',
          sourceUrl: 'https://open-meteo.com/',
        };
      });

      const payload: WeatherResponse = {
        cities,
        fetchedAt,
        cached: false,
        sourceName: 'Open-Meteo Weather API',
        sourceUrl: 'https://open-meteo.com/',
      };
      weatherCache = { expiresAt: now + 1000 * 60 * 60, payload };
      res.json(payload);
        } catch (err) {
      console.error('Weather API failed:', err);

      if (weatherCache) {
        res.json({ ...weatherCache.payload, cached: true });
        return;
      }

      const fetchedAt = new Date().toISOString();

      const cities: CityWeatherRecord[] = WEATHER_CITIES.map((meta) => ({
        city: meta.city,
        state: meta.state,
        latitude: meta.lat,
        longitude: meta.lng,
        currentTempC: null,
        tonightMinTempC: null,
        windKmh: null,
        riskLevel: 'unavailable',
        riskLabel: 'Forecast unavailable',
        observedAt: fetchedAt,
        sourceName: 'Weather data unavailable',
        sourceUrl: 'https://open-meteo.com/',
      }));

      const payload: WeatherResponse = {
        cities,
        fetchedAt,
        cached: false,
        sourceName: 'Weather data unavailable',
        sourceUrl: 'https://open-meteo.com/',
      };

      res.json(payload);
    }
  });
  // --- AUTH ---
  app.post('/api/auth/register', (req, res) => {
    const name = sanitizeText(req.body?.name, 100);
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const requestedRole = req.body?.role === 'host' ? 'host' : 'citizen';

    if (!name || !email || !email.includes('@') || password.length < 6) {
      res.status(400).json({ error: 'Provide a valid name, email, and password (min 6 characters).' });
      return;
    }
    if (db.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const cred = hashPassword(password);
    const newUser: StoredUser = {
      id: `usr-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      name,
      email,
      role: requestedRole,
      passwordSalt: cred.salt,
      passwordHash: cred.hash,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    recordAudit(
      { id: newUser.id, name: newUser.name, role: newUser.role },
      'USER_REGISTERED',
      'system',
      newUser.id,
      `New ${newUser.role} account registered: ${newUser.email}`
    );
    saveDatabase(db);

    const authUser: AuthUser = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
    };
    res.status(201).json({ token: signToken(authUser), user: authUser });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const user = db.users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const authUser: AuthUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      organisationId: user.organisationId,
    };
    res.json({ token: signToken(authUser), user: authUser });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.user });
  });

  // --- WARMSTAY: Live Capacity Update (Type B ONLY — never overwrites Type A) ---
  app.patch('/api/shelters/:id/live', requireRole('host', 'admin'), (req: AuthedRequest, res) => {
    const shelter = db.shelters.find((s) => s.static.id === req.params.id);
    if (!shelter) {
      res.status(404).json({ error: 'Shelter record not found.' });
      return;
    }
    if (
      req.user!.role === 'host' &&
      shelter.static.organisationId &&
      shelter.static.organisationId !== req.user!.organisationId
    ) {
      res.status(403).json({ error: 'You may only update locations belonging to your organisation.' });
      return;
    }

    const rawBeds = req.body?.availableBeds;
    const rawCap = req.body?.totalOperationalCapacity;
    const isClosed = Boolean(req.body?.isTemporarilyClosed);
    const openingStatus = ['open', 'closed', 'seasonal', 'unknown'].includes(req.body?.openingStatus)
      ? req.body.openingStatus
      : isClosed
        ? 'closed'
        : 'open';
    const supportsReservations =
      typeof req.body?.supportsReservations === 'boolean'
        ? req.body.supportsReservations
        : shelter.static.supportsReservations;

    const availableBeds =
      rawBeds === null || rawBeds === '' || rawBeds === undefined ? null : Math.max(0, Number(rawBeds));
    const totalCap =
      rawCap === null || rawCap === '' || rawCap === undefined ? null : Math.max(0, Number(rawCap));

    if (availableBeds !== null && Number.isNaN(availableBeds)) {
      res.status(400).json({ error: 'Available beds must be a non-negative number or blank.' });
      return;
    }
    if (totalCap !== null && availableBeds !== null && availableBeds > totalCap) {
      res.status(400).json({ error: 'Available beds cannot exceed total operational capacity.' });
      return;
    }

    const confidence: AvailabilityConfidence = isClosed
      ? 'temporarily_unavailable'
      : availableBeds === null
        ? 'needs_confirmation'
        : req.user!.role === 'admin'
          ? 'confirmed_by_provider'
          : 'reported_by_organisation';

    const now = new Date().toISOString();
    shelter.live = {
      shelterId: shelter.static.id,
      availableBeds,
      totalOperationalCapacity: totalCap,
      isTemporarilyClosed: isClosed,
      openingStatus,
      updatedAt: now,
      updatedByOrg: sanitizeText(req.user!.name, 100),
      sourceType: req.user!.role === 'admin' ? 'admin_update' : 'organisation_dashboard',
      confidence,
      statusNote: sanitizeText(req.body?.statusNote, 260) || undefined,
      isStale: false,
    };
    shelter.static.supportsReservations = supportsReservations;
    shelter.static.lastUpdatedAt = now;

    recordAudit(
      req.user!,
      'SHELTER_LIVE_UPDATED',
      'live_status',
      shelter.static.id,
      `Updated live status for ${shelter.static.name}: ${
        availableBeds === null ? 'Unknown beds' : `${availableBeds} beds available`
      } (${confidence}).`
    );
    saveDatabase(db);
    broadcastUpdate('shelter_live_updated');
    res.json({ shelter });
  });

  // --- WARMSTAY: Add New Shelter / Warming Space ---
  app.post('/api/shelters', requireRole('host', 'admin'), (req: AuthedRequest, res) => {
    const name = sanitizeText(req.body?.name, 180);
    const address = sanitizeText(req.body?.address, 260);
    const city = sanitizeText(req.body?.city, 80);
    const state = sanitizeText(req.body?.state, 80);
    const area = sanitizeText(req.body?.area, 80) || city;
    const category = sanitizeText(req.body?.category, 60) as ShelterRecord['static']['category'];
    const sourceUrl = sanitizeText(req.body?.sourceUrl, 300) || 'https://nulm.gov.in';

    if (!name || !address || !city || !state) {
      res.status(400).json({ error: 'Name, address, city, and state are required.' });
      return;
    }
    if (!isValidUrl(sourceUrl)) {
      res.status(400).json({ error: 'Source URL must begin with https:// or http://.' });
      return;
    }

    const latRaw = req.body?.latitude;
    const lngRaw = req.body?.longitude;
    const lat = latRaw !== '' && latRaw !== undefined && latRaw !== null ? Number(latRaw) : null;
    const lng = lngRaw !== '' && lngRaw !== undefined && lngRaw !== null ? Number(lngRaw) : null;

    const validCategories: ShelterRecord['static']['category'][] = [
      'overnight_shelter',
      'hospital_attendant_shelter',
      'family_shelter',
      'womens_shelter',
      'special_shelter',
      'temporary_warming_space',
    ];
    const safeCategory = validCategories.includes(category) ? category : 'temporary_warming_space';

    const now = new Date().toISOString();
    const id = `sh-${city.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 6)}-${Date.now().toString(36)}`;
    const verificationStatus: VerificationStatus =
      req.user!.role === 'admin' ? 'verified' : 'pending_verification';

    const newShelter: ShelterRecord = {
      static: {
        id,
        name,
        category: safeCategory,
        demographic: sanitizeText(req.body?.demographic, 80) || 'General',
        organisationId: req.user!.organisationId,
        organisationName: sanitizeText(req.body?.organisationName, 140) || req.user!.name,
        operatorType: 'community',
        address,
        area,
        city,
        state,
        country: sanitizeText(req.body?.country, 80) || 'India',
        latitude: lat !== null && !Number.isNaN(lat) ? lat : null,
        longitude: lng !== null && !Number.isNaN(lng) ? lng : null,
        geocodingStatus:
          lat !== null && lng !== null && !Number.isNaN(lat) && !Number.isNaN(lng)
            ? 'exact_verified'
            : 'missing_coordinates',
        phone: sanitizeText(req.body?.phone, 60) || undefined,
        facilities: Array.isArray(req.body?.facilities)
          ? req.body.facilities.map((f: unknown) => sanitizeText(f, 50)).filter(Boolean)
          : ['Seating / warmth'],
        openingHours: sanitizeText(req.body?.openingHours, 120) || 'Confirm hours before visiting',
        supportsReservations: Boolean(req.body?.supportsReservations),
        sourceName: sanitizeText(req.body?.sourceName, 140) || 'Organisation Submission',
        sourceUrl,
        importedAt: now,
        verificationStatus,
        verifiedDate: verificationStatus === 'verified' ? now : undefined,
        verifiedBy: verificationStatus === 'verified' ? req.user!.name : undefined,
        lastUpdatedAt: now,
      },
      live: {
        shelterId: id,
        availableBeds: null,
        totalOperationalCapacity: null,
        isTemporarilyClosed: false,
        openingStatus: 'unknown',
        updatedAt: null,
        updatedByOrg: 'Pending live confirmation',
        sourceType: 'none',
        confidence: 'unknown',
        isStale: false,
      },
    };

    db.shelters.unshift(newShelter);
    recordAudit(
      req.user!,
      'SHELTER_CREATED',
      'shelter',
      id,
      `Submitted new ${safeCategory.replace(/_/g, ' ')}: ${name} (${city}, ${state}) — status: ${verificationStatus}.`
    );
    saveDatabase(db);
    broadcastUpdate('shelter_created');
    res.status(201).json({ shelter: newShelter });
  });

  // --- ADMIN: Verify / Change Shelter Type A Status ---
  app.patch('/api/shelters/:id/verify', requireRole('admin'), (req: AuthedRequest, res) => {
    const shelter = db.shelters.find((s) => s.static.id === req.params.id);
    if (!shelter) {
      res.status(404).json({ error: 'Shelter not found.' });
      return;
    }
    const allowed: VerificationStatus[] = [
      'source_listed',
      'pending_verification',
      'verified',
      'rejected',
      'needs_reverification',
      'inactive',
    ];
    const nextStatus = req.body?.verificationStatus as VerificationStatus;
    if (!allowed.includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid verification status.' });
      return;
    }
    const now = new Date().toISOString();
    shelter.static.verificationStatus = nextStatus;
    shelter.static.lastUpdatedAt = now;
    if (nextStatus === 'verified') {
      shelter.static.verifiedDate = now;
      shelter.static.verifiedBy = req.user!.name;
    }
    recordAudit(
      req.user!,
      'SHELTER_VERIFICATION_UPDATED',
      'shelter',
      shelter.static.id,
      `Changed verification status of ${shelter.static.name} to ${nextStatus}.`
    );
    saveDatabase(db);
    broadcastUpdate('shelter_verified');
    res.json({ shelter });
  });

  // --- WARMSTAY: Reservations with atomic check & real QR code ---
  app.post('/api/reservations', async (req: AuthedRequest, res) => {
    const user = extractUser(req);
    const shelterId = sanitizeText(req.body?.shelterId, 80);
    const guestName = sanitizeText(req.body?.guestName, 120) || user?.name || '';
    const phone = sanitizeText(req.body?.phone, 40);
    const guests = Math.max(1, Math.min(6, Number(req.body?.guests) || 1));
    const checkInDate = sanitizeText(req.body?.checkInDate, 20) || new Date().toISOString().slice(0, 10);
    const notes = sanitizeText(req.body?.notes, 240);

    const shelter = db.shelters.find((s) => s.static.id === shelterId);
    if (!shelter) {
      res.status(404).json({ error: 'Shelter not found.' });
      return;
    }
    if (!shelter.static.supportsReservations) {
      res.status(400).json({
        error: 'This location does not accept online reservations. Please confirm directly using the listed contact or helpline.',
      });
      return;
    }
    if (shelter.live.isTemporarilyClosed) {
      res.status(400).json({ error: 'This location is currently marked temporarily unavailable.' });
      return;
    }
    if (!guestName || !phone) {
      res.status(400).json({ error: 'Guest name and contact phone are required.' });
      return;
    }

    // Atomic conditional check against live reported beds (never trust frontend counts)
    if (shelter.live.availableBeds !== null) {
      if (shelter.live.availableBeds < guests) {
        res.status(409).json({
          error: `Only ${shelter.live.availableBeds} reported space(s) remain at this location.`,
        });
        return;
      }
      shelter.live.availableBeds -= guests;
      shelter.live.updatedAt = new Date().toISOString();
    }

    const confirmationCode = `WS-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const qrPayload = JSON.stringify({
      app: 'WarmStop',
      code: confirmationCode,
      shelterId: shelter.static.id,
      guests,
      date: checkInDate,
    });
    const now = new Date().toISOString();
    const reservation: ReservationRecord = {
      id: `res-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      shelterId: shelter.static.id,
      shelterName: shelter.static.name,
      city: shelter.static.city,
      state: shelter.static.state,
      userId: user?.id || 'guest',
      guestName,
      phone,
      guests,
      checkInDate,
      notes: notes || undefined,
      status: 'requested',
      confirmationCode,
      qrPayload,
      createdAt: now,
      updatedAt: now,
    };
    db.reservations.unshift(reservation);

    let qrDataUrl = '';
    try {
      qrDataUrl = await QRCode.toDataURL(qrPayload, { width: 200, margin: 1 });
    } catch {
      qrDataUrl = '';
    }

    recordAudit(
      user || { id: 'guest', name: guestName, role: 'citizen' },
      'RESERVATION_REQUESTED',
      'reservation',
      reservation.id,
      `Reservation ${confirmationCode} requested for ${guests} guest(s) at ${shelter.static.name}.`
    );
    saveDatabase(db);
    broadcastUpdate('reservation_created');
    res.status(201).json({ reservation, qrDataUrl });
  });

  app.get('/api/reservations/:code/qr', async (req, res) => {
    const reservation = db.reservations.find(
      (r) => r.confirmationCode.toUpperCase() === req.params.code.toUpperCase()
    );
    if (!reservation) {
      res.status(404).json({ error: 'Reservation code not found.' });
      return;
    }
    const qrDataUrl = await QRCode.toDataURL(reservation.qrPayload, { width: 220, margin: 1 });
    res.json({ reservation, qrDataUrl });
  });

  app.patch('/api/reservations/:id/status', requireRole('host', 'admin'), (req: AuthedRequest, res) => {
    const reservation = db.reservations.find((r) => r.id === req.params.id);
    if (!reservation) {
      res.status(404).json({ error: 'Reservation not found.' });
      return;
    }
    const allowed: ReservationRecord['status'][] = [
      'approved',
      'rejected',
      'checked_in',
      'checked_out',
      'cancelled',
      'expired',
    ];
    const nextStatus = req.body?.status as ReservationRecord['status'];
    if (!allowed.includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid status transition.' });
      return;
    }

    // Restore reserved bed on reject/cancel/checkout if shelter tracks live count
    const releasingStatuses = new Set(['rejected', 'cancelled', 'checked_out', 'expired']);
    const holdingStatuses = new Set(['requested', 'approved', 'checked_in']);
    if (holdingStatuses.has(reservation.status) && releasingStatuses.has(nextStatus)) {
      const shelter = db.shelters.find((s) => s.static.id === reservation.shelterId);
      if (shelter && shelter.live.availableBeds !== null) {
        shelter.live.availableBeds += reservation.guests;
        if (
          shelter.live.totalOperationalCapacity !== null &&
          shelter.live.availableBeds > shelter.live.totalOperationalCapacity
        ) {
          shelter.live.availableBeds = shelter.live.totalOperationalCapacity;
        }
        shelter.live.updatedAt = new Date().toISOString();
      }
    }

    reservation.status = nextStatus;
    reservation.updatedAt = new Date().toISOString();
    recordAudit(
      req.user!,
      'RESERVATION_STATUS_UPDATED',
      'reservation',
      reservation.id,
      `Reservation ${reservation.confirmationCode} moved to ${nextStatus}.`
    );
    saveDatabase(db);
    broadcastUpdate('reservation_updated');
    res.json({ reservation });
  });

  // --- ORGANISATIONS: Register & Verify ---
  app.post('/api/organisations/register', (req: AuthedRequest, res) => {
    const user = extractUser(req);
    const name = sanitizeText(req.body?.name, 160);
    const type = sanitizeText(req.body?.type, 50) as OrganisationRecord['type'];
    const address = sanitizeText(req.body?.address, 260);
    const city = sanitizeText(req.body?.city, 80);
    const state = sanitizeText(req.body?.state, 80);
    const website = sanitizeText(req.body?.website, 240);
    const phone = sanitizeText(req.body?.phone, 60);
    const email = sanitizeText(req.body?.email, 140);
    const servicesRaw = sanitizeText(req.body?.services, 300);
    const publishedWinterActivity = sanitizeText(req.body?.publishedWinterActivity, 400);

    if (!name || !address || !city || !state || !email) {
      res.status(400).json({ error: 'Organisation name, address, city, state, and email are required.' });
      return;
    }
    if (!isValidUrl(website)) {
      res.status(400).json({ error: 'Website must begin with https:// or http://.' });
      return;
    }

    const allowedTypes: OrganisationRecord['type'][] = [
      'government_shelter_operator',
      'ngo',
      'community_organisation',
      'warming_space_host',
    ];
    const now = new Date().toISOString();
    const org: OrganisationRecord = {
      id: `org-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
      name,
      type: allowedTypes.includes(type) ? type : 'community_organisation',
      address,
      city,
      state,
      country: sanitizeText(req.body?.country, 60) || 'India',
      website: website || undefined,
      phone: phone || undefined,
      email,
      services: servicesRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      publishedWinterActivity:
        publishedWinterActivity || 'Submitted via WarmStop partner registration (pending admin review).',
      sourceName: 'Direct Organisation Application',
      sourceUrl: website || 'https://warmstop.local/partner-application',
      lastCheckedDate: now.slice(0, 10),
      verificationStatus: 'pending_verification', // Never auto-verify!
      documentReference: sanitizeText(req.body?.documentReference, 180) || undefined,
      notes: 'Awaiting admin verification before listings display Verified badge.',
      createdAt: now,
      updatedAt: now,
    };

    db.organisations.unshift(org);
    recordAudit(
      user || { id: 'applicant', name, role: 'citizen' },
      'ORGANISATION_REGISTERED',
      'organisation',
      org.id,
      `Organisation application submitted: ${org.name} (${org.city}, ${org.state}) — Pending verification.`
    );
    saveDatabase(db);
    broadcastUpdate('organisation_registered');
    res.status(201).json({ organisation: org });
  });

  app.patch('/api/organisations/:id/verify', requireRole('admin'), (req: AuthedRequest, res) => {
    const org = db.organisations.find((o) => o.id === req.params.id);
    if (!org) {
      res.status(404).json({ error: 'Organisation not found.' });
      return;
    }
    const allowed: VerificationStatus[] = [
      'source_listed',
      'pending_verification',
      'verified',
      'rejected',
      'needs_reverification',
      'inactive',
    ];
    const nextStatus = req.body?.verificationStatus as VerificationStatus;
    if (!allowed.includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid verification status.' });
      return;
    }
    org.verificationStatus = nextStatus;
    org.lastCheckedDate = new Date().toISOString().slice(0, 10);
    org.updatedAt = new Date().toISOString();
    recordAudit(
      req.user!,
      'ORGANISATION_VERIFIED',
      'organisation',
      org.id,
      `Admin changed verification status for ${org.name} to ${nextStatus}.`
    );
    saveDatabase(db);
    broadcastUpdate('organisation_verified');
    res.json({ organisation: org });
  });

  // --- WARMKIT: Live Inventory & New Listings ---
  app.post('/api/essentials', requireRole('host', 'admin'), (req: AuthedRequest, res) => {
    const itemName = sanitizeText(req.body?.itemName, 140);
    const itemType = sanitizeText(req.body?.itemType, 40) as EssentialItemRecord['itemType'];
    const collectionLocation = sanitizeText(req.body?.collectionLocation, 240);
    const city = sanitizeText(req.body?.city, 80);
    const state = sanitizeText(req.body?.state, 80);
    const orgId = sanitizeText(req.body?.organisationId, 80) || req.user!.organisationId || '';
    const org = db.organisations.find((o) => o.id === orgId);

    const allowedTypes: EssentialItemRecord['itemType'][] = [
      'blanket',
      'jacket',
      'sweater',
      'gloves',
      'socks',
      'thermal_wear',
    ];
    if (!itemName || !allowedTypes.includes(itemType) || !collectionLocation || !city || !state) {
      res.status(400).json({ error: 'Complete all required item fields.' });
      return;
    }

    const rawQty = req.body?.availableQuantity;
    const qty =
      rawQty === '' || rawQty === null || rawQty === undefined ? null : Math.max(0, Number(rawQty));
    const now = new Date().toISOString();
    const item: EssentialItemRecord = {
      id: `kit-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
      itemName,
      itemType,
      organisationId: org?.id || 'org-custom',
      organisationName: org?.name || req.user!.name,
      city,
      state,
      country: 'India',
      collectionLocation,
      size: sanitizeText(req.body?.size, 60) || 'Assorted',
      distributionMode: req.body?.distributionMode === 'borrow' ? 'borrow' : 'donation',
      availableQuantity: qty !== null && !Number.isNaN(qty) ? qty : null,
      confidence:
        qty === null
          ? 'needs_confirmation'
          : req.user!.role === 'admin'
            ? 'confirmed_by_provider'
            : 'reported_by_organisation',
      verificationStatus:
        req.user!.role === 'admin' ? 'verified' : org?.verificationStatus || 'pending_verification',
      sourceName: `${org?.name || req.user!.name} Dashboard`,
      sourceUrl: org?.website || 'https://warmstop.local/warmkit',
      lastUpdatedAt: now,
      isCampaignOnly: qty === null,
      description: sanitizeText(req.body?.description, 300) || 'Published via WarmKit operator dashboard.',
    };

    db.essentials.unshift(item);
    recordAudit(
      req.user!,
      'ESSENTIAL_ADDED',
      'essential',
      item.id,
      `Added WarmKit listing: ${item.itemName} (${qty === null ? 'Quantity unconfirmed' : `${qty} units`}).`
    );
    saveDatabase(db);
    broadcastUpdate('essential_added');
    res.status(201).json({ item });
  });

  app.patch('/api/essentials/:id/inventory', requireRole('host', 'admin'), (req: AuthedRequest, res) => {
    const item = db.essentials.find((i) => i.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Item listing not found.' });
      return;
    }
    const rawQty = req.body?.availableQuantity;
    const qty =
      rawQty === '' || rawQty === null || rawQty === undefined ? null : Math.max(0, Number(rawQty));
    if (qty !== null && Number.isNaN(qty)) {
      res.status(400).json({ error: 'Quantity must be a non-negative number or blank.' });
      return;
    }
    const now = new Date().toISOString();
    item.availableQuantity = qty;
    item.isCampaignOnly = qty === null;
    item.confidence =
      qty === null
        ? 'needs_confirmation'
        : req.user!.role === 'admin'
          ? 'confirmed_by_provider'
          : 'reported_by_organisation';
    item.lastUpdatedAt = now;
    if (req.body?.collectionLocation) {
      item.collectionLocation = sanitizeText(req.body.collectionLocation, 240);
    }

    recordAudit(
      req.user!,
      'INVENTORY_UPDATED',
      'essential',
      item.id,
      `Updated inventory for ${item.itemName}: ${
        qty === null ? 'Needs confirmation' : `${qty} available`
      }.`
    );
    saveDatabase(db);
    broadcastUpdate('inventory_updated');
    res.json({ item });
  });

  // --- WARMKIT: Requests with backend quantity validation ---
  app.post('/api/item-requests', (req: AuthedRequest, res) => {
    const user = extractUser(req);
    const itemId = sanitizeText(req.body?.itemId, 80);
    const requesterName = sanitizeText(req.body?.requesterName, 120) || user?.name || '';
    const phone = sanitizeText(req.body?.phone, 40);
    const quantity = Math.max(1, Math.min(10, Number(req.body?.quantity) || 1));
    const sizePreference = sanitizeText(req.body?.sizePreference, 40);
    const notes = sanitizeText(req.body?.notes, 240);

    const item = db.essentials.find((i) => i.id === itemId);
    if (!item) {
      res.status(404).json({ error: 'Winter essential listing not found.' });
      return;
    }
    if (!requesterName || !phone) {
      res.status(400).json({ error: 'Name and phone number are required.' });
      return;
    }
    if (item.availableQuantity !== null && quantity > item.availableQuantity) {
      res.status(409).json({
        error: `Requested quantity exceeds currently reported stock (${item.availableQuantity}).`,
      });
      return;
    }

    const now = new Date().toISOString();
    const requestRecord: ItemRequestRecord = {
      id: `req-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
      itemId: item.id,
      itemName: item.itemName,
      itemType: item.itemType,
      organisationId: item.organisationId,
      organisationName: item.organisationName,
      userId: user?.id || 'guest',
      requesterName,
      phone,
      quantity,
      sizePreference: sizePreference || undefined,
      notes: notes || undefined,
      status: 'requested',
      createdAt: now,
      updatedAt: now,
    };

    db.itemRequests.unshift(requestRecord);
    recordAudit(
      user || { id: 'guest', name: requesterName, role: 'citizen' },
      'ITEM_REQUEST_SUBMITTED',
      'item_request',
      requestRecord.id,
      `Requested ${quantity} × ${item.itemName} from ${item.organisationName}.`
    );
    saveDatabase(db);
    broadcastUpdate('item_request_created');
    res.status(201).json({ itemRequest: requestRecord });
  });

  app.patch('/api/item-requests/:id/status', requireRole('host', 'admin'), (req: AuthedRequest, res) => {
    const reqRec = db.itemRequests.find((r) => r.id === req.params.id);
    if (!reqRec) {
      res.status(404).json({ error: 'Item request not found.' });
      return;
    }
    const allowed: ItemRequestRecord['status'][] = [
      'approved',
      'ready_for_collection',
      'collected',
      'rejected',
      'cancelled',
    ];
    const nextStatus = req.body?.status as ItemRequestRecord['status'];
    if (!allowed.includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid request status.' });
      return;
    }

    if (nextStatus === 'collected' && reqRec.status !== 'collected') {
      const item = db.essentials.find((i) => i.id === reqRec.itemId);
      if (item && item.availableQuantity !== null) {
        if (item.availableQuantity < reqRec.quantity) {
          res.status(409).json({
            error: `Insufficient reported stock (${item.availableQuantity}) to mark as collected.`,
          });
          return;
        }
        item.availableQuantity -= reqRec.quantity;
        item.lastUpdatedAt = new Date().toISOString();
      }
    }

    reqRec.status = nextStatus;
    reqRec.updatedAt = new Date().toISOString();
    recordAudit(
      req.user!,
      'ITEM_REQUEST_UPDATED',
      'item_request',
      reqRec.id,
      `Marked request for ${reqRec.itemName} as ${nextStatus}.`
    );
    saveDatabase(db);
    broadcastUpdate('item_request_updated');
    res.json({ itemRequest: reqRec });
  });

  // --- ADMIN: Trigger freshness scan & CSV/JSON record import ---
  app.post('/api/admin/freshness-scan', requireRole('admin'), (req: AuthedRequest, res) => {
    const flagged = markStaleRecords();
    recordAudit(
      req.user!,
      'MANUAL_FRESHNESS_SCAN',
      'system',
      'freshness-job',
      `Admin ran data freshness scan. Flagged ${flagged} outdated record(s).`
    );
    saveDatabase(db);
    broadcastUpdate('stale_scan');
    res.json({ flagged, serverTime: new Date().toISOString() });
  });

  app.post('/api/admin/import-source', requireRole('admin'), (req: AuthedRequest, res) => {
    const sourceName = sanitizeText(req.body?.sourceName, 140);
    const sourceUrl = sanitizeText(req.body?.sourceUrl, 260);
    const records = Array.isArray(req.body?.records) ? req.body.records : [];
    if (!sourceName || !isValidUrl(sourceUrl) || records.length === 0) {
      res.status(400).json({ error: 'Provide sourceName, valid sourceUrl, and at least one record.' });
      return;
    }
    const now = new Date().toISOString();
    let imported = 0;
    let skippedDuplicates = 0;

    for (const r of records.slice(0, 50)) {
      const name = sanitizeText(r?.name, 160);
      const address = sanitizeText(r?.address, 260);
      const city = sanitizeText(r?.city, 80);
      const state = sanitizeText(r?.state, 80);
      if (!name || !address || !city || !state) continue;

      const isDup = db.shelters.some(
        (s) =>
          s.static.name.toLowerCase() === name.toLowerCase() &&
          s.static.city.toLowerCase() === city.toLowerCase()
      );
      if (isDup) {
        skippedDuplicates++;
        continue;
      }

      const id = `imp-${Date.now().toString(36)}-${imported}`;
      const lat = typeof r?.latitude === 'number' && !Number.isNaN(r.latitude) ? r.latitude : null;
      const lng = typeof r?.longitude === 'number' && !Number.isNaN(r.longitude) ? r.longitude : null;
      db.shelters.push({
        static: {
          id,
          name,
          category: 'overnight_shelter',
          demographic: sanitizeText(r?.demographic, 80) || 'General',
          organisationName: sanitizeText(r?.organisationName, 140) || sourceName,
          operatorType: 'government',
          address,
          area: sanitizeText(r?.area, 80) || city,
          city,
          state,
          country: 'India',
          latitude: lat,
          longitude: lng,
          geocodingStatus: lat !== null && lng !== null ? 'approximate_area' : 'missing_coordinates',
          facilities: Array.isArray(r?.facilities) ? r.facilities.slice(0, 8) : ['Confirm on arrival'],
          openingHours: sanitizeText(r?.openingHours, 100) || 'Confirm locally',
          supportsReservations: false,
          sourceName,
          sourceUrl,
          importedAt: now,
          verificationStatus: 'source_listed',
          lastUpdatedAt: now,
        },
        live: {
          shelterId: id,
          availableBeds: null,
          totalOperationalCapacity: null,
          isTemporarilyClosed: false,
          openingStatus: 'unknown',
          updatedAt: null,
          updatedByOrg: 'No live provider feed connected',
          sourceType: 'none',
          confidence: 'unknown',
          isStale: false,
        },
      });
      imported++;
    }

    const ds: DataSourceRecord = {
      id: `src-imp-${Date.now().toString(36)}`,
      name: sourceName,
      url: sourceUrl,
      statesCovered: Array.from(new Set(records.map((r: Record<string, unknown>) => sanitizeText(r?.state, 80)).filter(Boolean))),
      dataCategory: 'government_shelters',
      accessType: 'manual_portal',
      apiAvailable: false,
      licenseNote: 'Imported via Admin Data Import panel.',
      permissionNote: 'Verify licence and accuracy prior to setting Verified status.',
      updateFrequency: 'Manual import',
      lastImportedDate: now,
      recordsImported: imported,
      status: 'connected_imported',
      importNotes: `Imported ${imported} new record(s), skipped ${skippedDuplicates} duplicate(s).`,
    };
    db.dataSources.unshift(ds);

    recordAudit(
      req.user!,
      'DATASET_IMPORTED',
      'data_source',
      ds.id,
      `Imported ${imported} records from ${sourceName} (skipped ${skippedDuplicates} duplicates).`
    );
    saveDatabase(db);
    broadcastUpdate('dataset_imported');
    res.status(201).json({ imported, skippedDuplicates, dataSource: ds });
  });

  // --- COMMUNITY CROWD-VERIFIED REPORT (auto-expires in 3h; never alters Type A or Host Type B) ---
  app.post('/api/shelters/:id/community-report', (req, res) => {
    const shelter = db.shelters.find((s) => s.static.id === req.params.id);
    if (!shelter) {
      res.status(404).json({ error: 'Shelter record not found.' });
      return;
    }
    const allowedStatuses: CommunityReportStatus[] = ['beds_available', 'full', 'closed'];
    const status = req.body?.status as CommunityReportStatus;
    if (!allowedStatuses.includes(status)) {
      res.status(400).json({ error: 'Select beds_available, full, or closed.' });
      return;
    }
    const rawEst = req.body?.estimatedBeds;
    const parsedEst =
      rawEst === null || rawEst === '' || rawEst === undefined ? null : Math.max(0, Math.min(500, Math.floor(Number(rawEst))));
    const estimatedBeds = parsedEst !== null && !Number.isNaN(parsedEst) ? parsedEst : null;
    const reporterName = sanitizeText(req.body?.reporterName, 60) || 'Community Visitor';
    const note = sanitizeText(req.body?.note, 220) || undefined;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 1000 * 60 * 60 * 3); // 3 hours

    const report: CommunityReportRecord = {
      id: `cr-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
      shelterId: shelter.static.id,
      shelterName: shelter.static.name,
      status,
      estimatedBeds: status === 'beds_available' ? estimatedBeds : null,
      reporterName,
      note,
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
    };

    db.communityReports.unshift(report);
    // Prune expired reports older than 24h so DB stays compact
    const pruneCutoff = now.getTime() - 1000 * 60 * 60 * 24;
    db.communityReports = db.communityReports.filter(
      (r) => new Date(r.expiresAt).getTime() > pruneCutoff
    );

    recordAudit(
      { id: 'community', name: reporterName, role: 'citizen' },
      'COMMUNITY_REPORT_SUBMITTED',
      'community_report',
      report.id,
      `Unverified 3h community report for ${shelter.static.name}: ${status.replace('_', ' ')}.`
    );
    saveDatabase(db);
    broadcastUpdate('community_report_added');
    res.status(201).json({ report });
  });

  // --- SMS / WHATSAPP CARETAKER CHECK-IN WEBHOOK (Twilio / AWS SNS compatible) ---
  app.post('/api/webhooks/sms-checkin', (req: AuthedRequest, res) => {
    // Allow authenticated host/admin from the dashboard simulator OR verified webhook secret
    const webhookSecret = process.env.SMS_WEBHOOK_SECRET;
    const providedSecret = req.headers['x-warmstop-webhook-secret'];
    const authedUser = extractUser(req);
    const isStaff = authedUser && (authedUser.role === 'host' || authedUser.role === 'admin');
    const isWebhookAuthorized = Boolean(
      webhookSecret && typeof providedSecret === 'string' && providedSecret === webhookSecret
    );

    if (!isStaff && !isWebhookAuthorized) {
      res.status(401).json({
        error: 'Sign in as a host/admin or provide a valid x-warmstop-webhook-secret header.',
      });
      return;
    }

    const shelterId = sanitizeText(req.body?.shelterId, 120);
    const fromPhone = sanitizeText(req.body?.from || req.body?.From, 40) || 'Registered Caretaker';
    const rawMsg = sanitizeText(req.body?.message || req.body?.Body, 160);
    const shelter = db.shelters.find((s) => s.static.id === shelterId);
    if (!shelter) {
      res.status(404).json({ error: 'Target shelter not found.' });
      return;
    }
    if (!rawMsg) {
      res.status(400).json({ error: 'Message text is required (e.g., BEDS 8, FULL, CLOSED, OPEN).' });
      return;
    }

    const upper = rawMsg.toUpperCase();
    let availableBeds: number | null = shelter.live.availableBeds;
    let isTemporarilyClosed = false;
    let openingStatus: ShelterRecord['live']['openingStatus'] = 'open';
    let confidence: AvailabilityConfidence = 'reported_by_organisation';
    let replyMessage = '';

    const bedsMatch = upper.match(/\bBEDS?\s+(\d{1,4})\b/);
    if (bedsMatch) {
      const count = Math.max(0, Math.min(2000, Number(bedsMatch[1])));
      if (shelter.live.totalOperationalCapacity !== null && count > shelter.live.totalOperationalCapacity) {
        shelter.live.totalOperationalCapacity = count;
      }
      availableBeds = count;
      openingStatus = 'open';
      replyMessage = `Updated ${shelter.static.name}: ${count} beds available (SMS check-in).`;
    } else if (/\bFULL\b/.test(upper)) {
      availableBeds = 0;
      openingStatus = 'open';
      replyMessage = `Updated ${shelter.static.name}: marked FULL (0 open beds).`;
    } else if (/\bCLOSED?\b/.test(upper)) {
      availableBeds = 0;
      isTemporarilyClosed = true;
      openingStatus = 'closed';
      confidence = 'temporarily_unavailable';
      replyMessage = `Updated ${shelter.static.name}: marked CLOSED for tonight.`;
    } else if (/\bOPEN\b/.test(upper)) {
      isTemporarilyClosed = false;
      openingStatus = 'open';
      confidence = 'needs_confirmation';
      replyMessage = `Updated ${shelter.static.name}: marked OPEN (exact bed count not yet reported).`;
    } else {
      res.status(400).json({
        error: 'Unrecognized SMS command. Reply with: "BEDS 8", "FULL", "CLOSED", or "OPEN".',
      });
      return;
    }

    const now = new Date().toISOString();
    shelter.live = {
      ...shelter.live,
      shelterId: shelter.static.id,
      availableBeds,
      isTemporarilyClosed,
      openingStatus,
      updatedAt: now,
      updatedByOrg: `SMS Check-In (${fromPhone})`,
      sourceType: 'provider_api',
      confidence,
      statusNote: `Received via SMS/WhatsApp command: "${rawMsg}"`,
      isStale: false,
    };
    shelter.static.lastUpdatedAt = now;

    recordAudit(
      authedUser || { id: 'sms-webhook', name: `SMS (${fromPhone})`, role: 'host' },
      'SMS_CHECKIN_UPDATED',
      'live_status',
      shelter.static.id,
      replyMessage
    );
    saveDatabase(db);
    broadcastUpdate('sms_checkin_updated');
    res.json({
      ok: true,
      reply: replyMessage,
      shelterId: shelter.static.id,
      live: shelter.live,
    });
  });

  // --- HONEST FIELD TEST / PILOT FEEDBACK LOG (empty by default — real testers only) ---
  app.post('/api/pilot-feedback', (req, res) => {
    const allowedRoles: PilotFeedbackRecord['role'][] = ['citizen', 'volunteer', 'caretaker', 'ngo'];
    const role = req.body?.role as PilotFeedbackRecord['role'];
    const city = sanitizeText(req.body?.city, 80);
    const comment = sanitizeText(req.body?.comment, 400);
    const name = sanitizeText(req.body?.name, 80) || 'Anonymous Tester';
    const helpful = Boolean(req.body?.helpful);

    if (!allowedRoles.includes(role) || !city || comment.length < 8) {
      res.status(400).json({
        error: 'Please select a role, enter your city, and write a brief note (at least 8 characters).',
      });
      return;
    }

    const entry: PilotFeedbackRecord = {
      id: `pf-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
      name,
      role,
      city,
      helpful,
      comment,
      createdAt: new Date().toISOString(),
    };
    db.pilotFeedback.unshift(entry);
    recordAudit(
      { id: 'field-test', name, role: 'citizen' },
      'PILOT_FEEDBACK_LOGGED',
      'pilot_feedback',
      entry.id,
      `Field test note logged from ${city} (${role}).`
    );
    saveDatabase(db);
    broadcastUpdate('pilot_feedback_added');
    res.status(201).json({ entry });
  });

  // --- Mount Vite middleware in dev, static dist in prod ---
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // Prevent Vite 8's dev client from opening dead HMR/ping WebSockets in preview environments
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code
          .replace(
            'await wsTransport.connect(handlers);',
            'return;'
          )
          .replace(
            'ws.send(JSON.stringify(data));',
            'ws?.send(JSON.stringify(data));'
          )
          .replace(
            'function ping() {',
            'function ping() { return Promise.resolve(true);'
          );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch {
        next();
      }
    });

    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`WarmStop server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start WarmStop server:', err);
  process.exit(1);
});

