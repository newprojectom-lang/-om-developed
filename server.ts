import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFile } from 'child_process';
import { promisify } from 'util';
import JSZip from 'jszip';
import { z } from 'zod';
import dotenv from 'dotenv';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';

dotenv.config();

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = process.cwd();
const DATA_DIR = path.join(ROOT_DIR, 'data');
const DB_FILE = path.join(DATA_DIR, 'om_developed_db.json');
const PYTHON_SCRIPT = path.join(ROOT_DIR, 'python_backend', 'red_green_engine.py');

// Ephemeral in-memory fallback signing key if SESSION_SECRET is unset
const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const RED_GREEN_SECRET =
  process.env.RED_GREEN_HMAC_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

interface DbUser {
  id: string;
  name: string;
  mobile: string;
  email: string;
  authMethod: 'google' | 'password';
  passwordHash?: string;
  referralCode: string;
  referredByCode: string | null;
  verifiedReferralsCount: number;
  referralRewardBatchesClaimed: number;
  agentsBalance: number;
  walletBalanceInr: number;
  gamePointsBalance: number;
  deviceId: string;
  createdAt: number;
}

interface PushTokenRecord { token: string; userId: string; platform: 'android' | 'ios' | 'web'; updatedAt: number; }
interface NotificationRecord { id: string; title: string; body: string; target: 'all' | 'user'; targetUserId: string | null; sent: number; failed: number; createdAt: number; }

interface DatabaseSchema {
  pushTokens: PushTokenRecord[];
  notificationHistory: NotificationRecord[];
  adminPasswordHash: string | null;
  users: DbUser[];
  deviceBindings: Record<string, string>; // deviceId -> userId
  registrationIpEvents: Array<{ ipHash: string; createdAt: number }>;
  passwordResetTokens: Array<{ userId: string; tokenHash: string; expiresAt: number }>;
  persistentSessions: Array<{ tokenHash: string; userId: string; deviceId: string; createdAt: number; lastUsedAt: number }>;
  agentOffers: Array<{
    id: string;
    title: string;
    priceInr: number;
    agentsCount: number;
    description: string;
    deliveryNote: string;
    active: boolean;
  }>;
  agentRequests: Array<{
    id: string;
    userId: string;
    userName: string;
    userMobile: string;
    offerId: string;
    offerTitle: string;
    priceInr: number;
    agentsCount: number;
    paymentMethod: 'WALLET' | 'UPI_REF';
    paymentRef: string;
    contactOptIn: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    createdAt: number;
    resolvedAt?: number;
    adminNote?: string;
  }>;
  referrals: Array<{
    id: string;
    referrerUserId: string;
    referrerCode: string;
    referredUserId: string;
    referredName: string;
    referredMobileMasked: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    createdAt: number;
    resolvedAt?: number;
  }>;
  botTasks: Array<{
    id: string;
    title: string;
    botHandle: string;
    description: string;
    rewardLabel: string;
    unlockFeeInr: number;
    active: boolean;
  }>;
  taskSubmissions: Array<{
    id: string;
    taskId: string;
    taskTitle: string;
    unlockFeeInr: number;
    userId: string;
    userName: string;
    paymentRef: string;
    telegramUsername: string;
    proofNote: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    createdAt: number;
    resolvedAt?: number;
  }>;
  walletTransactions: Array<{
    id: string;
    userId: string;
    type: 'DEPOSIT' | 'AGENT_PURCHASE' | 'AGENT_REFUND' | 'TASK_UNLOCK' | 'TASK_REWARD' | 'POINTS_GAME';
    currency: 'INR' | 'POINTS';
    amount: number;
    description: string;
    reference: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    createdAt: number;
  }>;
  depositRequests: Array<{
    id: string;
    userId: string;
    userName: string;
    userMobile: string;
    amountInr: number;
    servicePurpose: string;
    utrReference: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    createdAt: number;
    resolvedAt?: number;
  }>;
  withdrawalRequests: Array<{
    id: string;
    userId: string;
    userName: string;
    userMobile: string;
    amountInr: number;
    upiId: string;
    accountName: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    createdAt: number;
    resolvedAt?: number;
  }>;
  redGreenHistory: Array<{
    id: string;
    userId: string;
    userName: string;
    prediction: 'RED' | 'GREEN';
    result: 'RED' | 'GREEN';
    blockIndex: number;
    stake: number;
    won: boolean;
    multiplier: number;
    payout: number;
    netDelta: number;
    nonce: string;
    verificationHash: string;
    engine: string;
    timestamp: number;
  }>;
  elementalHistory: Array<{
    id: string;
    userId: string;
    outcome: 'WIN' | 'LOSS' | 'DRAW';
    turns: number;
    playerHpLeft: number;
    rivalHpLeft: number;
    pointsAwarded: number;
    timestamp: number;
  }>;
  gmailRequests: Array<{
    id: string;
    userId: string;
    userName: string;
    serviceType: 'EMAIL_SETUP' | 'INBOX_ORGANIZATION' | 'SIGNATURE_TEMPLATE';
    contactEmail: string;
    notes: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    createdAt: number;
    resolvedAt?: number;
  }>;
}

const DEFAULT_DB: DatabaseSchema = {
  pushTokens: [],
  notificationHistory: [],
  adminPasswordHash: null,
  users: [],
  deviceBindings: {},
  registrationIpEvents: [],
  passwordResetTokens: [],
  persistentSessions: [],
  agentOffers: [
    { id: 'offer_40_99_v2', title: '40 Agents', priceInr: 99, agentsCount: 40, description: 'Starter pack · 40 agent slots', deliveryNote: 'Processed after payment verification. Only lawful opt-in business contacts are provided.', active: true },
    { id: 'offer_50_149_v2', title: '50 Agents', priceInr: 149, agentsCount: 50, description: 'Growth pack · 50 agent slots', deliveryNote: 'Processed after payment verification. Only lawful opt-in business contacts are provided.', active: true },
    { id: 'offer_100_199_v2', title: '100 Agents', priceInr: 199, agentsCount: 100, description: 'Pro pack · 100 agent slots', deliveryNote: 'Processed after payment verification. Only lawful opt-in business contacts are provided.', active: true },
    { id: 'offer_140_249_v2', title: '140 Agents', priceInr: 249, agentsCount: 140, description: 'Ultimate pack · 140 agent slots', deliveryNote: 'Processed after payment verification. Only lawful opt-in business contacts are provided.', active: true },
  ],
  agentRequests: [],
  referrals: [],
  botTasks: [
    {
      id: 'task_ecash_telegram',
      title: 'eCash Telegram Channel Task',
      botHandle: 'https://t.me/ecashrefbot?start=8047685090',
      description: 'Join all channels shown by the Telegram bot, verify your joining there, then return to OM EARNS and submit your Telegram name and username for review.',
      rewardLabel: '₹3.5 per approved task',
      unlockFeeInr: 0,
      active: true,
    },
    {
      id: 'task_welcome_bot',
      title: 'Authorized Updates Bot Setup',
      botHandle: '@OMVerifiedUpdatesBot',
      description: 'Start the official owner-authorized updates bot, complete onboarding steps, and submit your Telegram username for verification.',
      rewardLabel: '1 Bonus Agent Credit',
      unlockFeeInr: 30,
      active: true,
    },
    {
      id: 'task_community_desk',
      title: 'Community Desk Check-In',
      botHandle: '@OMSupportDeskBot',
      description: 'Complete the legitimate support desk verification checklist inside the authorized bot. No spam or fake engagement.',
      rewardLabel: '75 Virtual Game Points',
      unlockFeeInr: 30,
      active: true,
    },
  ],
  taskSubmissions: [],
  walletTransactions: [],
  depositRequests: [],
  withdrawalRequests: [],
  redGreenHistory: [],
  elementalHistory: [],
  gmailRequests: [],
};



function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadDb(): DatabaseSchema {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    saveDb(DEFAULT_DB);
    return structuredClone(DEFAULT_DB);
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      ...structuredClone(DEFAULT_DB),
      ...parsed,
      agentOffers:
        Array.isArray(parsed.agentOffers) && parsed.agentOffers.length > 0 &&
        !parsed.agentOffers.some((offer) => ['offer_40_99', 'offer_50_120', 'offer_80_149', 'offer_100_199'].includes(offer.id))
          ? parsed.agentOffers
          : structuredClone(DEFAULT_DB.agentOffers),
      botTasks: (() => {
        const existing = Array.isArray(parsed.botTasks) ? parsed.botTasks : [];
        const seeded = structuredClone(DEFAULT_DB.botTasks).filter((task) => !existing.some((item) => item.id === task.id));
        return [...existing, ...seeded];
      })(),
    };
  } catch {
    return structuredClone(DEFAULT_DB);
  }
}

function saveDb(data: DatabaseSchema): void {
  ensureDataDir();
  const tmpPath = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_FILE);
}

let db = loadDb();
// Backward-compatible defaults for databases created before push notifications.
db.pushTokens = Array.isArray(db.pushTokens) ? db.pushTokens : [];
db.notificationHistory = Array.isArray(db.notificationHistory) ? db.notificationHistory : [];

function getFirebaseMessaging() {
  if (getApps().length === 0) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
    const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim() || '/.firebase-private/firebase-admin.json';
    const serviceAccount = raw ? JSON.parse(raw) : JSON.parse(fs.readFileSync(keyPath, 'utf8'));
    initializeApp({ credential: cert(serviceAccount) });
  }
  return getMessaging();
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function signToken(payload: { sub: string; role: 'user' | 'admin'; exp: number }): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): { sub: string; role: 'user' | 'admin'; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf-8');
  const expBuf = Buffer.from(expected, 'utf-8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8'));
    if (!parsed || typeof parsed.sub !== 'string' || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    if (parsed.role !== 'user' && parsed.role !== 'admin') return null;
    return parsed;
  } catch {
    return null;
  }
}

function sanitizeUser(u: DbUser) {
  return {
    id: u.id,
    name: u.name,
    mobile: u.mobile,
    email: u.email,
    authMethod: u.authMethod,
    referralCode: u.referralCode,
    referredByCode: u.referredByCode,
    verifiedReferralsCount: u.verifiedReferralsCount,
    referralRewardBatchesClaimed: u.referralRewardBatchesClaimed,
    agentsBalance: u.agentsBalance,
    walletBalanceInr: u.walletBalanceInr,
    gamePointsBalance: u.gamePointsBalance,
    createdAt: u.createdAt,
  };
}

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function makeReferralCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'OM-';
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i += 1) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

function maskMobile(mobile: string): string {
  if (!mobile || mobile.length < 4) return '****';
  return `${mobile.slice(0, 2)}******${mobile.slice(-2)}`;
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

interface AuthedRequest extends Request {
  userId?: string;
}

function requireUser(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = getBearerToken(req);
  if (!token) {
    res.status(401).json({ ok: false, error: 'Please sign in first.' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'user') {
    res.status(401).json({ ok: false, error: 'Session expired. Please sign in again.' });
    return;
  }
  const user = db.users.find((u) => u.id === payload.sub);
  if (!user) {
    res.status(401).json({ ok: false, error: 'Account not found.' });
    return;
  }
  req.userId = user.id;
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = getBearerToken(req);
  if (!token) {
    res.status(401).json({ ok: false, error: 'Admin authentication required.' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'admin') {
    res.status(403).json({ ok: false, error: 'Forbidden: admin access only.' });
    return;
  }
  next();
}

async function runPythonRedGreen(prediction: 'RED' | 'GREEN', stake: number) {
  const inputJson = JSON.stringify({ prediction, stake });
  try {
    const child = execFileAsync(
      'python3',
      [PYTHON_SCRIPT],
      {
        env: { ...process.env, RED_GREEN_HMAC_SECRET: RED_GREEN_SECRET },
        timeout: 4000,
      }
    );
    const proc = child.child;
    if (proc.stdin) {
      proc.stdin.write(inputJson);
      proc.stdin.end();
    }
    const { stdout } = await child;
    const parsed = JSON.parse(stdout.trim());
    if (!parsed?.ok || !parsed?.data) {
      throw new Error(parsed?.error || 'Python engine failed');
    }
    return parsed.data as {
      prediction: 'RED' | 'GREEN';
      result: 'RED' | 'GREEN';
      blockIndex: number;
      stake: number;
      won: boolean;
      multiplier: number;
      payout: number;
      netDelta: number;
      nonce: string;
      timestamp: number;
      verificationHash: string;
      engine: string;
    };
  } catch (err) {
    // Only fallback if python3 binary itself is unavailable in an unusual host
    console.warn('Python Red/Green engine fallback used:', (err as Error).message);
    const drawBit = crypto.randomInt(0, 2);
    const resultColor: 'RED' | 'GREEN' = drawBit === 0 ? 'RED' : 'GREEN';
    const blockIndex = crypto.randomInt(0, 16);
    const nonce = crypto.randomBytes(8).toString('hex');
    const timestamp = Date.now();
    const payload = `${nonce}:${timestamp}:${resultColor}:${blockIndex}`;
    const verificationHash = crypto
      .createHmac('sha256', RED_GREEN_SECRET)
      .update(payload)
      .digest('hex');
    const won = prediction === resultColor;
    const payout = won ? Math.round(stake * 1.7) : 0;
    return {
      prediction,
      result: resultColor,
      blockIndex,
      stake,
      won,
      multiplier: 1.7,
      payout,
      netDelta: payout - stake,
      nonce,
      timestamp,
      verificationHash,
      engine: 'node-csprng-hmac-fallback',
    };
  }
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

// CORS configuration for Android WebView and browser clients.
// Keep the device identifier header explicitly allowed: the app sends it on
// every API request, which causes a browser preflight before login/config calls.
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Device-Id');
  res.setHeader('Vary', 'Origin, Access-Control-Request-Headers');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json({ limit: '64kb' }));

// Basic security headers (compatible with AI Studio iframe embedding)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// ---------------- PUBLIC CATALOG ----------------
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'om-developed-api' });
});

app.get('/api/auth/config', (_req, res) => {
  res.json({
    ok: true,
    googleConfigured: Boolean(process.env.GOOGLE_OAUTH_CLIENT_ID?.trim()),
    googleClientId: process.env.GOOGLE_OAUTH_CLIENT_ID?.trim() || null,
  });
});

app.get('/api/catalog/agents', (_req, res) => {
  res.json({
    ok: true,
    offers: db.agentOffers.filter((o) => o.active),
  });
});

app.get('/api/catalog/tasks', (_req, res) => {
  res.json({
    ok: true,
    tasks: db.botTasks.filter((t) => t.active),
  });
});

app.get('/api/game/red-green/recent', (_req, res) => {
  res.json({
    ok: true,
    recent: db.redGreenHistory.slice(0, 20).map((r) => ({
      id: r.id,
      result: r.result,
      blockIndex: r.blockIndex,
      nonce: r.nonce,
      verificationHash: r.verificationHash.slice(0, 16),
      engine: r.engine,
      timestamp: r.timestamp,
    })),
  });
});

// ---------------- AUTH (EMAIL/PASSWORD + GOOGLE; SMS OTP DISABLED) ----------------
const passwordSchema = z.string().min(8, 'Password must be at least 8 characters.').max(100)
  .regex(/[a-z]/, 'Password must include a lowercase letter.')
  .regex(/[A-Z]/, 'Password must include an uppercase letter.')
  .regex(/\d/, 'Password must include a number.')
  .regex(/[^A-Za-z0-9]/, 'Password must include a special character.');

function getRequestIpHash(req: Request): string {
  const ip = (req.ip || req.socket.remoteAddress || 'unknown').replace(/^::ffff:/, '');
  return crypto.createHmac('sha256', SESSION_SECRET).update(ip).digest('hex');
}

function canCreateAccountFromIp(ipHash: string): boolean {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  db.registrationIpEvents = (db.registrationIpEvents || []).filter((event) => event.createdAt >= cutoff);
  return db.registrationIpEvents.filter((event) => event.ipHash === ipHash).length < 5;
}

function recordAccountIp(ipHash: string): void {
  db.registrationIpEvents.push({ ipHash, createdAt: Date.now() });
  if (db.registrationIpEvents.length > 5000) db.registrationIpEvents = db.registrationIpEvents.slice(-5000);
}

const passwordAuthSchema = z.object({
  name: z.string().trim().min(2).max(40).optional(),
  email: z.string().trim().email().max(254),
  password: passwordSchema,
  deviceId: z.string().trim().min(8).max(128),
});

// Persistent user sessions are separate from the existing password/Google login flows.
app.post('/api/auth/session/start', requireUser, (req: AuthedRequest, res) => {
  const parsed = z.object({ deviceId: z.string().trim().min(8).max(128) }).safeParse(req.body);
  if (!parsed.success || !req.userId) {
    res.status(400).json({ ok: false, error: 'Invalid session device.' });
    return;
  }
  const user = db.users.find((item) => item.id === req.userId);
  if (!user || user.deviceId !== parsed.data.deviceId) {
    res.status(403).json({ ok: false, error: 'This device is not linked to the account.' });
    return;
  }
  const refreshToken = crypto.randomBytes(32).toString('hex');
  db.persistentSessions = (db.persistentSessions || []).filter((item) => item.userId !== user.id || item.deviceId !== parsed.data.deviceId);
  db.persistentSessions.push({
    tokenHash: crypto.createHash('sha256').update(refreshToken).digest('hex'),
    userId: user.id,
    deviceId: parsed.data.deviceId,
    createdAt: Date.now(),
    lastUsedAt: Date.now(),
  });
  saveDb(db);
  res.json({ ok: true, refreshToken });
});

app.post('/api/auth/session/refresh', (req, res) => {
  const parsed = z.object({
    refreshToken: z.string().min(32).max(200),
    deviceId: z.string().trim().min(8).max(128),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Invalid saved session.' });
    return;
  }
  const tokenHash = crypto.createHash('sha256').update(parsed.data.refreshToken).digest('hex');
  const session = (db.persistentSessions || []).find((item) =>
    item.tokenHash === tokenHash && item.deviceId === parsed.data.deviceId
  );
  const user = session ? db.users.find((item) => item.id === session.userId && item.deviceId === parsed.data.deviceId) : undefined;
  if (!session || !user) {
    res.status(401).json({ ok: false, error: 'Saved session is no longer valid. Please sign in again.' });
    return;
  }
  // Keep the device-bound refresh token stable. If a response is lost during app
  // backgrounding, the saved token remains usable on the next launch instead of
  // being invalidated by a rotation the client never received.
  session.lastUsedAt = Date.now();
  saveDb(db);
  const token = signToken({ sub: user.id, role: 'user', exp: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  res.json({ ok: true, token, refreshToken: parsed.data.refreshToken, user: sanitizeUser(user) });
});

app.post('/api/auth/session/revoke', (req, res) => {
  const parsed = z.object({ refreshToken: z.string().min(32).max(200) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Invalid saved session.' });
    return;
  }
  const tokenHash = crypto.createHash('sha256').update(parsed.data.refreshToken).digest('hex');
  db.persistentSessions = (db.persistentSessions || []).filter((item) => item.tokenHash !== tokenHash);
  saveDb(db);
  res.json({ ok: true });
});

app.post('/api/auth/password/signup', (req, res) => {
  const parsed = passwordAuthSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: parsed.error.issues[0].message });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ ok: false, error: 'An account with this email already exists. Please log in.' });
    return;
  }
  const deviceId = parsed.data.deviceId;
  const boundUserId = db.deviceBindings[deviceId];
  if (boundUserId) {
    res.status(409).json({ ok: false, error: 'This device is already linked to an account. Multiple accounts are not allowed.' });
    return;
  }
  const ipHash = getRequestIpHash(req);
  if (!canCreateAccountFromIp(ipHash)) {
    res.status(429).json({ ok: false, error: 'Too many new accounts from this network today. Please try again later or contact support if this is a shared network.' });
    return;
  }
  const user: DbUser = {
    id: makeId('usr'),
    name: parsed.data.name || parsed.data.email.split('@')[0].slice(0, 40),
    mobile: '',
    email,
    authMethod: 'password',
    passwordHash: hashPassword(parsed.data.password),
    referralCode: makeReferralCode(),
    referredByCode: null,
    verifiedReferralsCount: 0,
    referralRewardBatchesClaimed: 0,
    agentsBalance: 0,
    walletBalanceInr: 0,
    gamePointsBalance: 500,
    deviceId,
    createdAt: Date.now(),
  };
  db.users.push(user);
  db.deviceBindings[deviceId] = user.id;
  recordAccountIp(ipHash);
  db.walletTransactions.unshift({
    id: makeId('tx'),
    userId: user.id,
    type: 'POINTS_GAME',
    currency: 'POINTS',
    amount: 500,
    description: 'Welcome starter virtual game points',
    reference: 'STARTER',
    status: 'APPROVED',
    createdAt: Date.now(),
  });
  saveDb(db);
  const token = signToken({ sub: user.id, role: 'user', exp: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  res.json({ ok: true, token, user: sanitizeUser(user) });
});

app.post('/api/auth/password/login', (req, res) => {
  const schema = z.object({
    email: z.string().trim().email().max(254),
    password: z.string().min(1).max(100),
    deviceId: z.string().trim().min(8).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Enter a valid email and password.' });
    return;
  }
  const user = db.users.find((u) => u.email.toLowerCase() === parsed.data.email.toLowerCase());
  if (!user?.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ ok: false, error: 'Incorrect email or password.' });
    return;
  }
  const deviceId = parsed.data.deviceId;
  const boundUserId = db.deviceBindings[deviceId];
  if (boundUserId && boundUserId !== user.id) {
    res.status(409).json({ ok: false, error: 'This device is already linked to another account. Multiple accounts are not allowed.' });
    return;
  }
  if (!boundUserId) {
    db.deviceBindings[deviceId] = user.id;
    saveDb(db);
  }
  const token = signToken({ sub: user.id, role: 'user', exp: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  res.json({ ok: true, token, user: sanitizeUser(user) });
});

// Email password reset. Configure RESEND_API_KEY, MAIL_FROM and APP_URL on the server.
app.post('/api/auth/password/request-reset', async (req, res) => {
  const parsed = z.object({ email: z.string().trim().email().max(254) }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ ok: false, error: 'Enter a valid email address.' }); return; }
  const user = db.users.find((u) => u.email.toLowerCase() === parsed.data.email.toLowerCase() && Boolean(u.passwordHash));
  // Keep account existence private. Do not reveal whether an email is registered.
  if (!user) { res.json({ ok: true, message: 'If an account exists for this email, a reset link has been sent.' }); return; }
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.MAIL_FROM?.trim();
  const appUrl = (process.env.APP_URL || '').trim().replace(/\/$/, '');
  if (!apiKey || !from || !appUrl) {
    res.status(503).json({ ok: false, error: 'Password reset email is not configured on the server. Please configure RESEND_API_KEY, MAIL_FROM and APP_URL.' });
    return;
  }
  try {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    db.passwordResetTokens = (db.passwordResetTokens || []).filter((t) => t.expiresAt > Date.now() && t.userId !== user.id);
    db.passwordResetTokens.push({ userId: user.id, tokenHash, expiresAt: Date.now() + 30 * 60 * 1000 });
    saveDb(db);
    const resetUrl = `${appUrl}/?resetToken=${rawToken}`;
    const mail = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from, to: [user.email], subject: 'Reset your OM EARNS password',
        html: `<p>We received a request to reset your OM EARNS password.</p><p><a href="${resetUrl}">Reset Password</a></p><p>This link expires in 30 minutes. If you did not request this, ignore this email.</p>`,
      }),
    });
    if (!mail.ok) throw new Error('Email provider rejected the request.');
    res.json({ ok: true, message: 'If an account exists for this email, a reset link has been sent.' });
  } catch {
    db.passwordResetTokens = (db.passwordResetTokens || []).filter((t) => t.userId !== user.id);
    saveDb(db);
    res.status(502).json({ ok: false, error: 'Could not send the reset email. Please try again later.' });
  }
});

app.post('/api/auth/password/reset', (req, res) => {
  const parsed = z.object({ token: z.string().min(32).max(200), password: passwordSchema }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ ok: false, error: parsed.error.issues[0]?.message || 'Invalid reset request.' }); return; }
  const tokenHash = crypto.createHash('sha256').update(parsed.data.token).digest('hex');
  const entry = (db.passwordResetTokens || []).find((t) => t.tokenHash === tokenHash && t.expiresAt > Date.now());
  if (!entry) { res.status(400).json({ ok: false, error: 'This password reset link is invalid or has expired. Request a new link.' }); return; }
  const user = db.users.find((u) => u.id === entry.userId && Boolean(u.passwordHash));
  if (!user) { res.status(400).json({ ok: false, error: 'This password reset link is invalid or has expired.' }); return; }
  user.passwordHash = hashPassword(parsed.data.password);
  db.passwordResetTokens = (db.passwordResetTokens || []).filter((t) => t.tokenHash !== tokenHash && t.userId !== user.id);
  saveDb(db);
  res.json({ ok: true, message: 'Password updated successfully. Please log in.' });
});

// Real Google ID token verification when GOOGLE_OAUTH_CLIENT_ID is configured
app.post('/api/auth/google', async (req, res) => {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID?.trim();
  if (!clientId) {
    res.status(503).json({
      ok: false,
      error:
        'Google Sign-In requires GOOGLE_OAUTH_CLIENT_ID to be configured on the server. Please use Email and password sign-in are also available.',
    });
    return;
  }
  const schema = z.object({
    idToken: z.string().min(20),
    deviceId: z.string().trim().min(8).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Missing Google sign-in token or device ID.' });
    return;
  }
  try {
    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(parsed.data.idToken)}`
    );
    if (!verifyRes.ok) {
      res.status(401).json({ ok: false, error: 'Invalid Google sign-in token.' });
      return;
    }
    const info = (await verifyRes.json()) as {
      aud?: string;
      email?: string;
      email_verified?: string;
      name?: string;
    };
    if (info.aud !== clientId || info.email_verified !== 'true' || !info.email) {
      res.status(401).json({ ok: false, error: 'Google token verification failed.' });
      return;
    }

    let user = db.users.find((u) => u.email.toLowerCase() === info.email!.toLowerCase());
    const boundUserId = db.deviceBindings[parsed.data.deviceId];

    if (user?.authMethod === 'password') {
      res.status(409).json({ ok: false, error: 'This email uses password login. Please sign in with your email and password.' });
      return;
    }

    if (boundUserId && boundUserId !== user?.id) {
      res.status(409).json({ ok: false, error: 'This device is already linked to another account. Multiple accounts are not allowed.' });
      return;
    }

    if (!user) {
      const ipHash = getRequestIpHash(req);
      if (!canCreateAccountFromIp(ipHash)) {
        res.status(429).json({ ok: false, error: 'Too many new accounts from this network today. Please try again later or contact support if this is a shared network.' });
        return;
      }
      if (boundUserId) {
        res.status(409).json({
          ok: false,
          error: 'This device is already bound to another account.',
        });
        return;
      }
      user = {
        id: makeId('usr'),
        name: (info.name || info.email.split('@')[0]).slice(0, 40),
        mobile: '',
        email: info.email,
        authMethod: 'google',
        referralCode: makeReferralCode(),
        referredByCode: null,
        verifiedReferralsCount: 0,
        referralRewardBatchesClaimed: 0,
        agentsBalance: 0,
        walletBalanceInr: 0,
        gamePointsBalance: 500,
        deviceId: parsed.data.deviceId,
        createdAt: Date.now(),
      };
      db.users.push(user);
      db.deviceBindings[parsed.data.deviceId] = user.id;
      recordAccountIp(ipHash);
      saveDb(db);
    } else if (!boundUserId) {
      db.deviceBindings[parsed.data.deviceId] = user.id;
      saveDb(db);
    }

    const token = signToken({
      sub: user.id,
      role: 'user',
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
    res.json({ ok: true, token, user: sanitizeUser(user) });
  } catch {
    res.status(502).json({ ok: false, error: 'Unable to verify Google Sign-In right now.' });
  }
});

// ---------------- USER PROFILE & HISTORY ----------------
app.get('/api/me', requireUser, (req: AuthedRequest, res) => {
  const user = db.users.find((u) => u.id === req.userId)!;
  res.json({ ok: true, user: sanitizeUser(user) });
});

app.patch('/api/me', requireUser, (req: AuthedRequest, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(40),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Name must be between 2 and 40 characters.' });
    return;
  }
  const user = db.users.find((u) => u.id === req.userId)!;
  user.name = parsed.data.name;
  saveDb(db);
  res.json({ ok: true, user: sanitizeUser(user) });
});

app.get('/api/me/history', requireUser, (req: AuthedRequest, res) => {
  const uid = req.userId!;
  const items: Array<{
    id: string;
    category: string;
    title: string;
    detail: string;
    status: string;
    timestamp: number;
  }> = [];

  for (const r of db.agentRequests.filter((x) => x.userId === uid)) {
    items.push({
      id: r.id,
      category: 'AGENT',
      title: r.offerTitle,
      detail: `${r.paymentMethod === 'WALLET' ? 'Wallet' : `UPI Ref ${r.paymentRef}`} · +${r.agentsCount} Agents`,
      status: r.status,
      timestamp: r.createdAt,
    });
  }
  for (const ref of db.referrals.filter((x) => x.referrerUserId === uid)) {
    items.push({
      id: ref.id,
      category: 'REFERRAL',
      title: `Referral: ${ref.referredName}`,
      detail: ref.referredMobileMasked,
      status: ref.status,
      timestamp: ref.createdAt,
    });
  }
  for (const t of db.taskSubmissions.filter((x) => x.userId === uid)) {
    items.push({
      id: t.id,
      category: 'TASK',
      title: t.taskTitle,
      detail: `${t.telegramUsername} · Fee ₹${t.unlockFeeInr}`,
      status: t.status,
      timestamp: t.createdAt,
    });
  }
  for (const d of db.depositRequests.filter((x) => x.userId === uid)) {
    items.push({
      id: d.id,
      category: 'WALLET',
      title: `Deposit ₹${d.amountInr}`,
      detail: `UTR ${d.utrReference} · ${d.servicePurpose}`,
      status: d.status,
      timestamp: d.createdAt,
    });
  }
  for (const g of db.redGreenHistory.filter((x) => x.userId === uid).slice(0, 30)) {
    items.push({
      id: g.id,
      category: 'RED_GREEN',
      title: `Red/Green · Pick ${g.prediction} → ${g.result}`,
      detail: `Stake ${g.stake} pts · ${g.won ? `+${g.netDelta} pts (1.7x)` : `${g.netDelta} pts`}`,
      status: g.won ? 'WON' : 'LOST',
      timestamp: g.timestamp,
    });
  }
  for (const m of db.elementalHistory.filter((x) => x.userId === uid).slice(0, 20)) {
    items.push({
      id: m.id,
      category: 'ELEMENTAL',
      title: `Elemental Clash · ${m.outcome}`,
      detail: `${m.turns} turns · +${m.pointsAwarded} virtual pts`,
      status: m.outcome,
      timestamp: m.timestamp,
    });
  }
  for (const gm of db.gmailRequests.filter((x) => x.userId === uid)) {
    items.push({
      id: gm.id,
      category: 'GMAIL',
      title: `Gmail Productivity · ${gm.serviceType.replace(/_/g, ' ')}`,
      detail: gm.contactEmail,
      status: gm.status,
      timestamp: gm.createdAt,
    });
  }

  items.sort((a, b) => b.timestamp - a.timestamp);
  res.json({ ok: true, history: items.slice(0, 80) });
});

// ---------------- AGENT BUY / SELL ----------------
app.post('/api/agent-requests', requireUser, (req: AuthedRequest, res) => {
  const schema = z.object({
    offerId: z.string().min(2).max(40),
    paymentMethod: z.enum(['WALLET', 'UPI_REF']),
    paymentRef: z.string().trim().max(64).optional().default(''),
    contactOptIn: z.string().trim().min(5).max(80),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: parsed.error.issues[0].message });
    return;
  }
  const offer = db.agentOffers.find((o) => o.id === parsed.data.offerId && o.active);
  if (!offer) {
    res.status(404).json({ ok: false, error: 'Offer not found.' });
    return;
  }
  const user = db.users.find((u) => u.id === req.userId)!;

  if (parsed.data.paymentMethod === 'UPI_REF' && parsed.data.paymentRef.length < 6) {
    res.status(400).json({ ok: false, error: 'Enter a valid UPI / payment reference ID.' });
    return;
  }

  if (parsed.data.paymentMethod === 'WALLET') {
    if (user.walletBalanceInr < offer.priceInr) {
      res.status(400).json({ ok: false, error: 'Insufficient INR wallet balance.' });
      return;
    }
    user.walletBalanceInr -= offer.priceInr;
    db.walletTransactions.unshift({
      id: makeId('tx'),
      userId: user.id,
      type: 'AGENT_PURCHASE',
      currency: 'INR',
      amount: -offer.priceInr,
      description: `Request: ${offer.title}`,
      reference: offer.id,
      status: 'PENDING',
      createdAt: Date.now(),
    });
  }

  const requestRecord = {
    id: makeId('agr'),
    userId: user.id,
    userName: user.name,
    userMobile: user.mobile || user.email,
    offerId: offer.id,
    offerTitle: offer.title,
    priceInr: offer.priceInr,
    agentsCount: offer.agentsCount,
    paymentMethod: parsed.data.paymentMethod,
    paymentRef: parsed.data.paymentMethod === 'WALLET' ? 'WALLET_DEBIT' : parsed.data.paymentRef,
    contactOptIn: parsed.data.contactOptIn,
    status: 'PENDING' as const,
    createdAt: Date.now(),
  };

  db.agentRequests.unshift(requestRecord);
  saveDb(db);
  res.json({ ok: true, request: requestRecord, user: sanitizeUser(user) });
});

app.get('/api/agent-requests/mine', requireUser, (req: AuthedRequest, res) => {
  res.json({
    ok: true,
    requests: db.agentRequests.filter((r) => r.userId === req.userId).slice(0, 30),
  });
});

// ---------------- REFER & EARN ----------------
app.get('/api/referrals/mine', requireUser, (req: AuthedRequest, res) => {
  const user = db.users.find((u) => u.id === req.userId)!;
  const mine = db.referrals.filter((r) => r.referrerUserId === user.id);
  res.json({
    ok: true,
    referralCode: user.referralCode,
    referredByCode: user.referredByCode,
    verifiedCount: user.verifiedReferralsCount,
    progressToNext: user.verifiedReferralsCount % 10,
    rewardBatchesClaimed: user.referralRewardBatchesClaimed,
    referrals: mine.slice(0, 30),
  });
});

app.post('/api/referrals/apply', requireUser, (req: AuthedRequest, res) => {
  const schema = z.object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^OM-[A-Z0-9]{6}$/, 'Enter a valid referral code (e.g. OM-ABC123).'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: parsed.error.issues[0].message });
    return;
  }
  const user = db.users.find((u) => u.id === req.userId)!;
  if (user.referredByCode) {
    res.status(400).json({ ok: false, error: 'You have already applied a referral code.' });
    return;
  }
  if (user.referralCode === parsed.data.code) {
    res.status(400).json({ ok: false, error: 'You cannot use your own referral code.' });
    return;
  }
  const referrer = db.users.find((u) => u.referralCode === parsed.data.code);
  if (!referrer) {
    res.status(404).json({ ok: false, error: 'Referral code not found.' });
    return;
  }
  user.referredByCode = referrer.referralCode;
  const record = {
    id: makeId('ref'),
    referrerUserId: referrer.id,
    referrerCode: referrer.referralCode,
    referredUserId: user.id,
    referredName: user.name,
    referredMobileMasked: maskMobile(user.mobile || user.email),
    status: 'PENDING' as const,
    createdAt: Date.now(),
  };
  db.referrals.unshift(record);
  saveDb(db);
  res.json({ ok: true, message: 'Referral code applied. Pending admin verification.', user: sanitizeUser(user) });
});

// ---------------- BOT TASKS ----------------
app.get('/api/tasks/submissions/mine', requireUser, (req: AuthedRequest, res) => {
  res.json({
    ok: true,
    submissions: db.taskSubmissions.filter((s) => s.userId === req.userId).slice(0, 30),
  });
});

app.post('/api/tasks/submit', requireUser, (req: AuthedRequest, res) => {
  const schema = z.object({
    taskId: z.string().min(2).max(40),
    paymentRef: z.string().trim().min(4).max(64).optional().default('NONE'),
    telegramUsername: z
      .string()
      .trim()
      .regex(/^@?[a-zA-Z0-9_]{4,32}$/, 'Enter a valid Telegram username.'),
    proofNote: z.string().trim().max(180).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: parsed.error.issues[0].message });
    return;
  }
  const task = db.botTasks.find((t) => t.id === parsed.data.taskId && t.active);
  if (!task) {
    res.status(404).json({ ok: false, error: 'Task not found.' });
    return;
  }
  const user = db.users.find((u) => u.id === req.userId)!;
  const submission = {
    id: makeId('tsk'),
    taskId: task.id,
    taskTitle: task.title,
    unlockFeeInr: task.unlockFeeInr,
    userId: user.id,
    userName: user.name,
    paymentRef: parsed.data.paymentRef,
    telegramUsername: parsed.data.telegramUsername.startsWith('@')
      ? parsed.data.telegramUsername
      : `@${parsed.data.telegramUsername}`,
    proofNote: parsed.data.proofNote,
    status: 'PENDING' as const,
    createdAt: Date.now(),
  };
  db.taskSubmissions.unshift(submission);
  saveDb(db);
  res.json({ ok: true, submission });
});

// ---------------- WALLET ----------------
app.get('/api/wallet/summary', requireUser, (req: AuthedRequest, res) => {
  const user = db.users.find((u) => u.id === req.userId)!;
  res.json({
    ok: true,
    walletBalanceInr: user.walletBalanceInr,
    gamePointsBalance: user.gamePointsBalance,
    agentsBalance: user.agentsBalance,
    transactions: db.walletTransactions.filter((t) => t.userId === user.id).slice(0, 40),
    depositRequests: db.depositRequests.filter((d) => d.userId === user.id).slice(0, 20),
    withdrawalRequests: (db.withdrawalRequests || []).filter((w) => w.userId === user.id).slice(0, 20),
  });
});

app.get('/api/wallet/config', (_req, res) => {
  res.json({ ok: true, depositUpiId: process.env.DEPOSIT_UPI_ID?.trim() || '' });
});

app.post('/api/wallet/deposit', requireUser, (req: AuthedRequest, res) => {
  const schema = z.object({
    amountInr: z.number().int().min(50, 'Minimum deposit amount is ₹50.').max(50000),
    utrReference: z.string().trim().min(6).max(64),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: parsed.error.issues[0].message });
    return;
  }
  const normalizedUtr = parsed.data.utrReference.replace(/\s+/g, '').toUpperCase();
  const duplicateUtr = db.depositRequests.some(
    (d) => d.utrReference.replace(/\s+/g, '').toUpperCase() === normalizedUtr
  );
  if (duplicateUtr) {
    res.status(409).json({ ok: false, error: 'This UTR has already been submitted. Each payment reference can be used only once.' });
    return;
  }

  const user = db.users.find((u) => u.id === req.userId)!;
  const reqRecord = {
    id: makeId('dep'),
    userId: user.id,
    userName: user.name,
    userMobile: user.mobile || user.email,
    amountInr: parsed.data.amountInr,
    servicePurpose: 'Wallet deposit',
    utrReference: parsed.data.utrReference,
    status: 'PENDING' as const,
    createdAt: Date.now(),
  };
  db.depositRequests.unshift(reqRecord);
  db.walletTransactions.unshift({
    id: makeId('tx'),
    userId: user.id,
    type: 'DEPOSIT',
    currency: 'INR',
    amount: parsed.data.amountInr,
    description: 'Deposit request',
    reference: parsed.data.utrReference,
    status: 'PENDING',
    createdAt: Date.now(),
  });
  saveDb(db);
  res.json({ ok: true, depositRequest: reqRecord });
});


app.post('/api/wallet/withdraw', requireUser, (req: AuthedRequest, res) => {
  const schema = z.object({
    amountInr: z.number().int().min(50, 'Minimum withdrawal amount is ₹50.').max(50000),
    upiId: z.string().trim().min(5).max(100).regex(/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/, 'Enter a valid UPI ID.'),
    accountName: z.string().trim().min(2).max(60),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: parsed.error.issues[0].message });
    return;
  }
  const user = db.users.find((u) => u.id === req.userId)!;
  if (parsed.data.amountInr > user.walletBalanceInr) {
    res.status(400).json({ ok: false, error: 'Insufficient wallet balance.' });
    return;
  }
  const pending = (db.withdrawalRequests || []).some((w) => w.userId === user.id && w.status === 'PENDING');
  if (pending) {
    res.status(409).json({ ok: false, error: 'You already have a pending withdrawal request.' });
    return;
  }
  const request = {
    id: makeId('wd'), userId: user.id, userName: user.name,
    userMobile: user.mobile || user.email, amountInr: parsed.data.amountInr,
    upiId: parsed.data.upiId, accountName: parsed.data.accountName,
    status: 'PENDING' as const, createdAt: Date.now(),
  };
  if (!db.withdrawalRequests) db.withdrawalRequests = [];
  db.withdrawalRequests.unshift(request);
  saveDb(db);
  res.json({ ok: true, withdrawalRequest: request });
});


// ---------------- PLAY & EARN: RED BALL / GREEN BALL (PYTHON BACKEND) ----------------
app.get('/api/game/red-green/history', requireUser, (req: AuthedRequest, res) => {
  res.json({
    ok: true,
    history: db.redGreenHistory.filter((r) => r.userId === req.userId).slice(0, 25),
    recentGlobal: db.redGreenHistory.slice(0, 18).map((r) => ({
      id: r.id,
      result: r.result,
      blockIndex: r.blockIndex,
      timestamp: r.timestamp,
      engine: r.engine,
    })),
  });
});

app.post('/api/game/red-green/play', requireUser, async (req: AuthedRequest, res) => {
  const schema = z.object({
    prediction: z.enum(['RED', 'GREEN']),
    stake: z.number().int().min(10).max(5000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Stake must be 10–5000 virtual points and prediction RED or GREEN.' });
    return;
  }

  const user = db.users.find((u) => u.id === req.userId)!;
  if (user.gamePointsBalance < parsed.data.stake) {
    res.status(400).json({ ok: false, error: 'Insufficient virtual game points.' });
    return;
  }

  // Call genuine Python 3 CSPRNG backend engine
  const engineResult = await runPythonRedGreen(parsed.data.prediction, parsed.data.stake);

  // Server-authoritative point balance update
  user.gamePointsBalance = Math.max(0, user.gamePointsBalance + engineResult.netDelta);

  const roundRecord = {
    id: makeId('rg'),
    userId: user.id,
    userName: user.name,
    ...engineResult,
  };
  db.redGreenHistory.unshift(roundRecord);
  if (db.redGreenHistory.length > 200) {
    db.redGreenHistory = db.redGreenHistory.slice(0, 200);
  }
  db.walletTransactions.unshift({
    id: makeId('tx'),
    userId: user.id,
    type: 'POINTS_GAME',
    currency: 'POINTS',
    amount: engineResult.netDelta,
    description: `Red/Green (${engineResult.prediction} → ${engineResult.result})`,
    reference: engineResult.nonce,
    status: 'APPROVED',
    createdAt: engineResult.timestamp,
  });
  saveDb(db);

  res.json({
    ok: true,
    round: roundRecord,
    gamePointsBalance: user.gamePointsBalance,
  });
});

// ---------------- PLAY & EARN: ELEMENTAL CLASH RECORD ----------------
app.post('/api/game/elemental/record', requireUser, (req: AuthedRequest, res) => {
  const schema = z.object({
    outcome: z.enum(['WIN', 'LOSS', 'DRAW']),
    turns: z.number().int().min(1).max(60),
    playerHpLeft: z.number().int().min(0).max(100),
    rivalHpLeft: z.number().int().min(0).max(100),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Invalid match summary.' });
    return;
  }
  const user = db.users.find((u) => u.id === req.userId)!;
  const lastMatch = db.elementalHistory.find((m) => m.userId === user.id);
  const now = Date.now();
  // Lightweight anti-spam throttle for virtual point awards
  const withinCooldown = lastMatch && now - lastMatch.timestamp < 5000;
  const pointsAwarded = withinCooldown
    ? 0
    : parsed.data.outcome === 'WIN'
    ? 25
    : parsed.data.outcome === 'DRAW'
    ? 10
    : 5;

  user.gamePointsBalance += pointsAwarded;
  const record = {
    id: makeId('el'),
    userId: user.id,
    outcome: parsed.data.outcome,
    turns: parsed.data.turns,
    playerHpLeft: parsed.data.playerHpLeft,
    rivalHpLeft: parsed.data.rivalHpLeft,
    pointsAwarded,
    timestamp: now,
  };
  db.elementalHistory.unshift(record);
  if (db.elementalHistory.length > 200) {
    db.elementalHistory = db.elementalHistory.slice(0, 200);
  }
  if (pointsAwarded > 0) {
    db.walletTransactions.unshift({
      id: makeId('tx'),
      userId: user.id,
      type: 'POINTS_GAME',
      currency: 'POINTS',
      amount: pointsAwarded,
      description: `Elemental Clash (${parsed.data.outcome})`,
      reference: record.id,
      status: 'APPROVED',
      createdAt: now,
    });
  }
  saveDb(db);

  res.json({ ok: true, record, gamePointsBalance: user.gamePointsBalance });
});

// ---------------- GMAIL PRODUCTIVITY SERVICES ----------------
app.post('/api/gmail-requests', requireUser, (req: AuthedRequest, res) => {
  const schema = z.object({
    serviceType: z.enum(['EMAIL_SETUP', 'INBOX_ORGANIZATION', 'SIGNATURE_TEMPLATE']),
    contactEmail: z.string().trim().email('Enter a valid email address.'),
    notes: z.string().trim().max(240).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: parsed.error.issues[0].message });
    return;
  }
  const user = db.users.find((u) => u.id === req.userId)!;
  const record = {
    id: makeId('gml'),
    userId: user.id,
    userName: user.name,
    serviceType: parsed.data.serviceType,
    contactEmail: parsed.data.contactEmail,
    notes: parsed.data.notes,
    status: 'PENDING' as const,
    createdAt: Date.now(),
  };
  db.gmailRequests.unshift(record);
  saveDb(db);
  res.json({ ok: true, request: record });
});

// ---------------- ADMIN AUTH & PANEL (SEPARATE, SERVER-CHECKED) ----------------
app.get('/api/admin/status', (_req, res) => {
  const envConfigured = Boolean(process.env.ADMIN_PASSWORD?.trim());
  const needsSetup = !envConfigured && !db.adminPasswordHash;
  res.json({ ok: true, needsSetup, envConfigured });
});

app.post('/api/admin/claim', (req, res) => {
  if (process.env.ADMIN_PASSWORD?.trim() || db.adminPasswordHash) {
    res.status(403).json({ ok: false, error: 'Admin password is already configured.' });
    return;
  }
  const schema = z.object({
    password: z.string().min(8, 'Admin password must be at least 8 characters.').max(100),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: parsed.error.issues[0].message });
    return;
  }
  db.adminPasswordHash = hashPassword(parsed.data.password);
  saveDb(db);
  const token = signToken({ sub: 'admin', role: 'admin', exp: Date.now() + 12 * 60 * 60 * 1000 });
  res.json({ ok: true, token });
});

app.post('/api/admin/login', (req, res) => {
  const schema = z.object({
    password: z.string().min(1).max(100),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Enter the admin password.' });
    return;
  }

  const envPass = process.env.ADMIN_PASSWORD?.trim();
  let valid = false;
  if (envPass) {
    const a = Buffer.from(parsed.data.password, 'utf-8');
    const b = Buffer.from(envPass, 'utf-8');
    valid = a.length === b.length && crypto.timingSafeEqual(a, b);
  } else if (db.adminPasswordHash) {
    valid = verifyPassword(parsed.data.password, db.adminPasswordHash);
  } else {
    res.status(400).json({ ok: false, error: 'Admin password has not been claimed yet.' });
    return;
  }

  if (!valid) {
    res.status(401).json({ ok: false, error: 'Invalid admin password.' });
    return;
  }

  const token = signToken({ sub: 'admin', role: 'admin', exp: Date.now() + 12 * 60 * 60 * 1000 });
  res.json({ ok: true, token });
});

app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
  res.json({
    ok: true,
    data: {
      agentOffers: db.agentOffers,
      agentRequests: db.agentRequests.slice(0, 60),
      referrals: db.referrals.slice(0, 60),
      botTasks: db.botTasks,
      taskSubmissions: db.taskSubmissions.slice(0, 60),
      depositRequests: db.depositRequests.slice(0, 60),
      withdrawalRequests: (db.withdrawalRequests || []).slice(0, 60),
      gmailRequests: db.gmailRequests.slice(0, 60),
      walletTransactions: db.walletTransactions.slice(0, 100),
      totalWalletBalanceInr: db.users.reduce((sum, user) => sum + user.walletBalanceInr, 0),
      stats: {
        usersCount: db.users.length,
        pendingAgentRequests: db.agentRequests.filter((r) => r.status === 'PENDING').length,
        pendingReferrals: db.referrals.filter((r) => r.status === 'PENDING').length,
        pendingDeposits: db.depositRequests.filter((r) => r.status === 'PENDING').length,
        pendingWithdrawals: (db.withdrawalRequests || []).filter((r) => r.status === 'PENDING').length,
        pendingTasks: db.taskSubmissions.filter((r) => r.status === 'PENDING').length,
        pendingGmail: db.gmailRequests.filter((r) => r.status === 'PENDING').length,
      },
    },
  });
});

// Read-only admin user list. Never return password hashes, device IDs, or session data.
app.get('/api/admin/users', requireAdmin, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    ok: true,
    users: db.users.map((user) => sanitizeUser(user)),
  });
});

// ---------------- FIREBASE CLOUD MESSAGING ----------------
app.post('/api/push/register', requireUser, (req: AuthedRequest, res) => {
  const parsed = z.object({
    token: z.string().trim().min(20).max(4096),
    platform: z.enum(['android', 'ios', 'web']).default('android'),
  }).safeParse(req.body);
  if (!parsed.success || !req.userId) {
    res.status(400).json({ ok: false, error: 'Invalid push registration.' });
    return;
  }
  // A device token belongs to one account only; refresh its owner and timestamp.
  db.pushTokens = db.pushTokens.filter((item) => item.token !== parsed.data.token);
  db.pushTokens.push({ token: parsed.data.token, userId: req.userId, platform: parsed.data.platform, updatedAt: Date.now() });
  saveDb(db);
  res.json({ ok: true });
});

app.post('/api/push/unregister', requireUser, (req: AuthedRequest, res) => {
  const parsed = z.object({ token: z.string().trim().min(20).max(4096) }).safeParse(req.body);
  if (!parsed.success || !req.userId) { res.status(400).json({ ok: false, error: 'Invalid push token.' }); return; }
  db.pushTokens = db.pushTokens.filter((item) => !(item.userId === req.userId && item.token === parsed.data.token));
  saveDb(db);
  res.json({ ok: true });
});

app.get('/api/admin/notifications', requireAdmin, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ok: true, history: db.notificationHistory.slice(0, 100), registeredDevices: db.pushTokens.length });
});

app.post('/api/admin/notifications/send', requireAdmin, async (req, res) => {
  const parsed = z.object({
    title: z.string().trim().min(1).max(80),
    body: z.string().trim().min(1).max(240),
    target: z.enum(['all', 'user']).default('all'),
    userId: z.string().trim().min(1).max(128).optional(),
  }).safeParse(req.body);
  if (!parsed.success || (parsed.data.target === 'user' && !parsed.data.userId)) {
    res.status(400).json({ ok: false, error: 'Enter a title, message and valid recipient.' });
    return;
  }
  const recipients = db.pushTokens.filter((item) => parsed.data.target === 'all' || item.userId === parsed.data.userId);
  if (recipients.length === 0) {
    res.status(409).json({ ok: false, error: 'No registered devices are available for this recipient.' });
    return;
  }
  try {
    const messaging = getFirebaseMessaging();
    let sent = 0;
    let failed = 0;
    const invalidTokens = new Set<string>();
    for (let offset = 0; offset < recipients.length; offset += 500) {
      const batch = recipients.slice(offset, offset + 500);
      const result = await messaging.sendEachForMulticast({
        tokens: batch.map((item) => item.token),
        notification: { title: parsed.data.title, body: parsed.data.body },
        android: { priority: 'high' },
      });
      sent += result.successCount;
      failed += result.failureCount;
      result.responses.forEach((response, index) => {
        const code = response.error?.code || '';
        if (code.includes('registration-token-not-registered') || code.includes('invalid-registration-token')) {
          invalidTokens.add(batch[index].token);
        }
      });
    }
    if (invalidTokens.size) db.pushTokens = db.pushTokens.filter((item) => !invalidTokens.has(item.token));
    const record: NotificationRecord = {
      id: makeId('ntf'), title: parsed.data.title, body: parsed.data.body,
      target: parsed.data.target, targetUserId: parsed.data.userId || null,
      sent, failed, createdAt: Date.now(),
    };
    db.notificationHistory.unshift(record);
    db.notificationHistory = db.notificationHistory.slice(0, 500);
    saveDb(db);
    res.json({ ok: true, notification: record });
  } catch (error) {
    console.error('FCM send failed:', error);
    res.status(503).json({ ok: false, error: 'Firebase messaging is not configured or the send failed. Check the server service-account access.' });
  }
});

app.post('/api/admin/agent-requests/:id/resolve', requireAdmin, (req, res) => {
  const schema = z.object({ action: z.enum(['APPROVED', 'REJECTED']), note: z.string().max(160).optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Invalid action.' });
    return;
  }
  const item = db.agentRequests.find((r) => r.id === req.params.id);
  if (!item || item.status !== 'PENDING') {
    res.status(404).json({ ok: false, error: 'Pending request not found.' });
    return;
  }
  item.status = parsed.data.action;
  item.resolvedAt = Date.now();
  item.adminNote = parsed.data.note || '';

  const user = db.users.find((u) => u.id === item.userId);
  if (user) {
    if (parsed.data.action === 'APPROVED') {
      user.agentsBalance += item.agentsCount;
    } else if (item.paymentMethod === 'WALLET') {
      user.walletBalanceInr += item.priceInr;
      db.walletTransactions.unshift({
        id: makeId('tx'),
        userId: user.id,
        type: 'AGENT_REFUND',
        currency: 'INR',
        amount: item.priceInr,
        description: `Refund: ${item.offerTitle}`,
        reference: item.id,
        status: 'APPROVED',
        createdAt: Date.now(),
      });
    }
  }
  saveDb(db);
  res.json({ ok: true, item });
});

app.post('/api/admin/deposits/:id/resolve', requireAdmin, (req, res) => {
  const schema = z.object({ action: z.enum(['APPROVED', 'REJECTED']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Invalid action.' });
    return;
  }
  const dep = db.depositRequests.find((d) => d.id === req.params.id);
  if (!dep || dep.status !== 'PENDING') {
    res.status(404).json({ ok: false, error: 'Pending deposit not found.' });
    return;
  }

  if (parsed.data.action === 'APPROVED') {
    const normalizedUtr = dep.utrReference.replace(/\s+/g, '').toUpperCase();
    const duplicateUtr = db.depositRequests.some(
      (other) => other.id !== dep.id &&
        other.utrReference.replace(/\s+/g, '').toUpperCase() === normalizedUtr
    );
    if (duplicateUtr) {
      res.status(409).json({ ok: false, error: 'Duplicate UTR detected. This deposit cannot be approved.' });
      return;
    }
  }

  dep.status = parsed.data.action;
  dep.resolvedAt = Date.now();
  const user = db.users.find((u) => u.id === dep.userId);
  const tx = db.walletTransactions.find(
    (t) => t.userId === dep.userId && t.reference === dep.utrReference && t.type === 'DEPOSIT'
  );
  if (tx) tx.status = parsed.data.action;
  if (parsed.data.action === 'APPROVED' && user) {
    user.walletBalanceInr += dep.amountInr;
  }
  saveDb(db);
  res.json({ ok: true, deposit: dep });
});


app.post('/api/admin/withdrawals/:id/resolve', requireAdmin, (req, res) => {
  const schema = z.object({ action: z.enum(['APPROVED', 'REJECTED']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Invalid action.' });
    return;
  }
  const item = (db.withdrawalRequests || []).find((w) => w.id === req.params.id);
  if (!item || item.status !== 'PENDING') {
    res.status(404).json({ ok: false, error: 'Pending withdrawal not found.' });
    return;
  }
  const user = db.users.find((u) => u.id === item.userId);
  if (parsed.data.action === 'APPROVED') {
    if (!user || user.walletBalanceInr < item.amountInr) {
      res.status(400).json({ ok: false, error: 'User wallet balance is no longer sufficient.' });
      return;
    }
    user.walletBalanceInr -= item.amountInr;
  }
  item.status = parsed.data.action;
  item.resolvedAt = Date.now();
  saveDb(db);
  res.json({ ok: true, withdrawal: item });
});

app.post('/api/admin/referrals/:id/resolve', requireAdmin, (req, res) => {
  const schema = z.object({ action: z.enum(['APPROVED', 'REJECTED']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Invalid action.' });
    return;
  }
  const ref = db.referrals.find((r) => r.id === req.params.id);
  if (!ref || ref.status !== 'PENDING') {
    res.status(404).json({ ok: false, error: 'Pending referral not found.' });
    return;
  }
  ref.status = parsed.data.action;
  ref.resolvedAt = Date.now();

  if (parsed.data.action === 'APPROVED') {
    const referrer = db.users.find((u) => u.id === ref.referrerUserId);
    if (referrer) {
      referrer.verifiedReferralsCount += 1;
      const eligibleBatches = Math.floor(referrer.verifiedReferralsCount / 10);
      if (eligibleBatches > referrer.referralRewardBatchesClaimed) {
        const newlyEarned = eligibleBatches - referrer.referralRewardBatchesClaimed;
        referrer.referralRewardBatchesClaimed = eligibleBatches;
        referrer.agentsBalance += newlyEarned * 5;
      }
    }
  }
  saveDb(db);
  res.json({ ok: true, referral: ref });
});

app.patch('/api/admin/offers/:id', requireAdmin, (req, res) => {
  const schema = z.object({ active: z.boolean() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'A valid active status is required.' });
    return;
  }
  const offer = db.agentOffers.find((item) => item.id === req.params.id);
  if (!offer) {
    res.status(404).json({ ok: false, error: 'Offer not found.' });
    return;
  }
  offer.active = parsed.data.active;
  saveDb(db);
  res.json({ ok: true, offer });
});

app.post('/api/admin/tasks', requireAdmin, (req, res) => {
  const schema = z.object({
    title: z.string().trim().min(3).max(60),
    botHandle: z.string().trim().min(3).max(200),
    description: z.string().trim().min(8).max(200),
    rewardLabel: z.string().trim().min(3).max(40),
    unlockFeeInr: z.number().int().min(0).max(5000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: parsed.error.issues[0].message });
    return;
  }
  const task = {
    id: makeId('task'),
    title: parsed.data.title,
    botHandle: /^https?:\/\//i.test(parsed.data.botHandle)
      ? parsed.data.botHandle
      : parsed.data.botHandle.startsWith('@') ? parsed.data.botHandle : `@${parsed.data.botHandle}`,
    description: parsed.data.description,
    rewardLabel: parsed.data.rewardLabel,
    unlockFeeInr: parsed.data.unlockFeeInr,
    active: true,
  };
  db.botTasks.unshift(task);
  saveDb(db);
  res.json({ ok: true, task });
});

app.patch('/api/admin/tasks/:id/toggle', requireAdmin, (req, res) => {
  const task = db.botTasks.find((t) => t.id === req.params.id);
  if (!task) {
    res.status(404).json({ ok: false, error: 'Task not found.' });
    return;
  }
  task.active = !task.active;
  saveDb(db);
  res.json({ ok: true, task });
});

app.post('/api/admin/task-submissions/:id/resolve', requireAdmin, (req, res) => {
  const schema = z.object({ action: z.enum(['APPROVED', 'REJECTED']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Invalid action.' });
    return;
  }
  const sub = db.taskSubmissions.find((s) => s.id === req.params.id);
  if (!sub || sub.status !== 'PENDING') {
    res.status(404).json({ ok: false, error: 'Pending submission not found.' });
    return;
  }
  sub.status = parsed.data.action;
  sub.resolvedAt = Date.now();
  if (parsed.data.action === 'APPROVED') {
    const task = db.botTasks.find((item) => item.id === sub.taskId);
    const rewardMatch = task?.rewardLabel.match(/₹\\s*(\\d+(?:\\.\\d+)?)/);
    const rewardInr = rewardMatch ? Number(rewardMatch[1]) : 0;
    const user = db.users.find((item) => item.id === sub.userId);
    if (user && Number.isFinite(rewardInr) && rewardInr > 0) {
      user.walletBalanceInr += rewardInr;
      db.walletTransactions.unshift({
        id: makeId('tx'),
        userId: user.id,
        type: 'TASK_REWARD',
        currency: 'INR',
        amount: rewardInr,
        description: `Bot task reward: ${sub.taskTitle}`,
        reference: sub.id,
        status: 'APPROVED',
        createdAt: Date.now(),
      });
    }
  }
  saveDb(db);
  res.json({ ok: true, submission: sub });
});

app.post('/api/admin/gmail-requests/:id/resolve', requireAdmin, (req, res) => {
  const schema = z.object({ action: z.enum(['APPROVED', 'REJECTED']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Invalid action.' });
    return;
  }
  const item = db.gmailRequests.find((g) => g.id === req.params.id);
  if (!item || item.status !== 'PENDING') {
    res.status(404).json({ ok: false, error: 'Pending request not found.' });
    return;
  }
  item.status = parsed.data.action;
  item.resolvedAt = Date.now();
  saveDb(db);
  res.json({ ok: true, item });
});

// ---------------- COMPLETE PROJECT ZIP DOWNLOAD ----------------
const SKIP_DIRS = new Set(['node_modules', 'dist', 'dist-server', '.git', 'data', '__pycache__']);
const SKIP_FILES = new Set(['.env', 'om_developed_db.json']);

function addFolderToZip(zip: JSZip, dirPath: string, zipBase: string): void {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name) || SKIP_FILES.has(entry.name)) continue;
    const fullPath = path.join(dirPath, entry.name);
    const relPath = zipBase ? `${zipBase}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      addFolderToZip(zip, fullPath, relPath);
    } else if (entry.isFile()) {
      zip.file(relPath, fs.readFileSync(fullPath));
    }
  }
}

app.get('/api/project/download-zip', async (_req, res) => {
  try {
    const zip = new JSZip();
    addFolderToZip(zip, ROOT_DIR, 'om-developed');
    const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="om-developed-project.zip"');
    res.setHeader('Content-Length', String(buffer.length));
    res.end(buffer);
  } catch {
    res.status(500).json({ ok: false, error: 'Failed to generate project ZIP.' });
  }
});

// ---------------- VITE / STATIC SERVING ----------------
async function startServer(): Promise<void> {
  const port = Number(process.env.PORT || process.env.SERVER_PORT || 25662);
  const isProd = process.env.NODE_ENV !== 'development';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`OM DEVELOPED server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
