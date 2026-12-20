import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type {NextFunction, Request, Response} from 'express';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {db, firebaseConfig} from './src/lib/firebase.ts';

dotenv.config();

type VisualKey = 'fieldnotes' | 'kanso' | 'sketchbook' | 'paperline';
type ProjectCategory = 'Web Design' | 'Illustration' | 'Identity';

interface HeroSettings {
  heading: string;
  body: string;
  buttonLabel: string;
  contactEmail: string;
  dribbbleHandle: string;
}

interface ProjectItem {
  id: string;
  title: string;
  category: ProjectCategory;
  year: string;
  client: string;
  summary: string;
  role: string;
  details: string[];
  visualKey: VisualKey;
  createdAt?: string;
}

interface BlogPost {
  id: string;
  title: string;
  date: string;
  readTime: string;
  excerpt: string;
  body: string[];
  createdAt?: string;
}

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  read: boolean;
}

interface AdminAuthRecord {
  username: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

interface SessionRecord {
  username: string;
  authSource: 'env' | 'setup';
  expiresAt: number;
}

interface AuthedRequest extends Request {
  adminSession?: SessionRecord;
  adminToken?: string;
}

const PORT = Number(process.env.PORT) || 3000;
const SESSION_TTL_MS = 1000 * 60 * 60 * 12;
const LOGIN_WINDOW_MS = 1000 * 60 * 15;
const MAX_LOGIN_ATTEMPTS = 8;
const MESSAGE_WINDOW_MS = 1000 * 60 * 10;
const MAX_MESSAGES_PER_WINDOW = 10;
const ALLOWED_VISUAL_KEYS: VisualKey[] = ['fieldnotes', 'kanso', 'sketchbook', 'paperline'];
const ALLOWED_CATEGORIES: ProjectCategory[] = ['Web Design', 'Illustration', 'Identity'];

const DATA_DIR = path.resolve(process.cwd(), 'data');
const ADMIN_AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');

const DEFAULT_HERO: HeroSettings = {
  heading: 'Say hello!',
  body: "I'd love to hear from you and always welcome any feedback, please don't hesitate to get in touch!",
  buttonLabel: 'Say hey!',
  contactEmail: 'hello@sayhello.studio',
  dribbbleHandle: '@sayhellostudio',
};

const DEFAULT_PROJECTS: ProjectItem[] = [
  {
    id: 'fieldnotes-journal',
    title: 'Fieldnotes Journal',
    category: 'Web Design',
    year: '2026',
    client: 'Fieldnotes Press',
    summary: 'An editorial reading site built around calm typography and generous white margins.',
    role: 'Art direction, UI design, front-end build',
    details: [
      'Removed sidebar clutter so essays stay centered and comfortable to read on both laptop and phone screens.',
      'Paired crisp grotesk headings with a quiet hairline index for browsing past issues by year.',
      'Designed an understated print-ready stylesheet for readers who archive long-form interviews.',
    ],
    visualKey: 'fieldnotes',
    createdAt: '2026-01-15T00:00:00.000Z',
  },
  {
    id: 'kanso-tea-room',
    title: 'Kanso Tea Room',
    category: 'Identity',
    year: '2025',
    client: 'Kanso Kyoto',
    summary: 'Packaging labels, menu cards, and a single-color ink stamp system for a neighborhood tea bar.',
    role: 'Visual identity, packaging, illustration',
    details: [
      'Built the whole identity around black ink on uncoated white cotton paper to keep production simple.',
      'Drew four loose brush marks representing morning, afternoon, roasted, and iced infusions.',
      'Laid out seasonal tasting cards with clear origin notes and steeping times.',
    ],
    visualKey: 'kanso',
    createdAt: '2025-11-10T00:00:00.000Z',
  },
  {
    id: 'everyday-people-set',
    title: 'Everyday People',
    category: 'Illustration',
    year: '2025',
    client: 'Personal Series',
    summary: 'A set of twenty-four friendly black-and-white character sketches for onboarding and empty states.',
    role: 'Character sketching, vector cleanup',
    details: [
      'Drawn with a uniform rounded brush so every gesture keeps a warm hand-inked rhythm.',
      'Balanced open white silhouettes with solid black hair and sleeve accents for instant contrast at small sizes.',
      'Prepared in modular framing so characters can sit comfortably against the edge of a card or modal.',
    ],
    visualKey: 'sketchbook',
    createdAt: '2025-07-05T00:00:00.000Z',
  },
  {
    id: 'paperline-notes',
    title: 'Paperline Notes',
    category: 'Web Design',
    year: '2024',
    client: 'Paperline Tools',
    summary: 'Marketing page and interactive product tour for a distraction-free markdown notebook.',
    role: 'Product design, prototyping',
    details: [
      'Replaced crowded comparison tables with three clear writing scenarios and live keyboard previews.',
      'Kept interactive buttons outlined in crisp charcoal rather than bright gradient fills.',
      'Trimmed page load weight so visitors land directly on the live notebook demo.',
    ],
    visualKey: 'paperline',
    createdAt: '2024-09-20T00:00:00.000Z',
  },
];

const DEFAULT_POSTS: BlogPost[] = [
  {
    id: 'leaving-room-to-breathe',
    title: 'Leaving room to breathe on a screen',
    date: 'November 12, 2026',
    readTime: '4 min read',
    excerpt: 'Why empty white space often does more work than adding another box, border, or label.',
    body: [
      'When a page feels slightly unfinished, the instinct is almost always to add something. A badge here, a subtle box behind a paragraph, another secondary link in the corner. Most of the time, that instinct makes the page harder to read.',
      'Good white space works like quiet conversation. When there is nothing extra competing for attention, a simple greeting, a short note, and one clear button feel confident and welcoming.',
      'Before adding a new element to any layout, I try removing one instead. If the message gets clearer and the page feels lighter, the cut was worth making.',
    ],
    createdAt: '2026-11-12T00:00:00.000Z',
  },
  {
    id: 'drawing-with-one-pen',
    title: 'Notes on drawing with a single black pen',
    date: 'September 4, 2026',
    readTime: '3 min read',
    excerpt: 'Limiting character sketches to black ink on white paper forces clearer silhouettes and expressions.',
    body: [
      'Color can hide weak shapes. When you restrict yourself to one solid black stroke on a pure white surface, every curve has to carry its own weight. An awkward hand or rushed eyebrow stands out immediately.',
      'I start with quick thumbnail gestures in pencil, looking for a pose that reads cleanly in under a second. A raised peace sign, a slight tilt of the head, and a generous smile say plenty without intricate shading.',
      'Solid black fills act like anchors. Placing them deliberately on hair or a sleeve cuff draws the eye straight toward the expression.',
    ],
    createdAt: '2026-09-04T00:00:00.000Z',
  },
  {
    id: 'writing-short-interfaces',
    title: 'Writing shorter interface copy',
    date: 'July 19, 2026',
    readTime: '3 min read',
    excerpt: 'A friendly sentence usually beats a clever headline when someone just wants to get in touch.',
    body: [
      'Visitors rarely want to decode clever wordplay on a contact page. They want to know whether you are open to hearing from them and which button sends a note.',
      'Reading your copy out loud is still the quickest edit tool I know. If a sentence sounds stiff or overly formal, shorten it until it sounds like something you would actually say over coffee.',
      'Keep buttons direct and human. Saying hello does not need a complicated pitch.',
    ],
    createdAt: '2026-07-19T00:00:00.000Z',
  },
];

const sessions = new Map<string, SessionRecord>();
const loginAttempts = new Map<string, {count: number; resetAt: number}>();
const messageAttempts = new Map<string, {count: number; resetAt: number}>();

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true, mode: 0o700});
  }
}

function writeJsonAtomic(filePath: string, data: unknown) {
  ensureDataDir();
  const tempPath = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), {encoding: 'utf8', mode: 0o600});
  fs.renameSync(tempPath, filePath);
}

function loadAdminAuthRecord(): AdminAuthRecord | null {
  ensureDataDir();
  if (!fs.existsSync(ADMIN_AUTH_FILE)) {
    return null;
  }
  try {
    const raw = fs.readFileSync(ADMIN_AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AdminAuthRecord>;
    if (
      typeof parsed.username === 'string' &&
      parsed.username.length > 0 &&
      typeof parsed.salt === 'string' &&
      typeof parsed.passwordHash === 'string'
    ) {
      return {
        username: parsed.username,
        salt: parsed.salt,
        passwordHash: parsed.passwordHash,
        createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function getEnvAdminCredentials(): {username: string; password: string} | null {
  const username = (process.env.ADMIN_USERNAME || '').trim();
  const password = process.env.ADMIN_PASSWORD || '';
  if (username.length > 0 && password.length > 0) {
    return {username, password};
  }
  return null;
}

function hashPassword(password: string, salt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(derivedKey.toString('hex'));
    });
  });
}

function safeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function createSession(username: string, authSource: 'env' | 'setup'): string {
  const now = Date.now();
  for (const [key, session] of sessions.entries()) {
    if (session.expiresAt <= now) {
      sessions.delete(key);
    }
  }
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, {
    username,
    authSource,
    expiresAt: now + SESSION_TTL_MS,
  });
  return token;
}

function checkRateLimit(
  store: Map<string, {count: number; resetAt: number}>,
  key: string,
  maxAttempts: number,
  windowMs: number,
): boolean {
  const now = Date.now();
  const current = store.get(key);
  if (!current || current.resetAt <= now) {
    store.set(key, {count: 1, resetAt: now + windowMs});
    return true;
  }
  if (current.count >= maxAttempts) {
    return false;
  }
  current.count += 1;
  return true;
}

function clearRateLimit(store: Map<string, {count: number; resetAt: number}>, key: string) {
  store.delete(key);
}

function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

function isValidEmail(email: string): boolean {
  return email.length > 4 && email.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function makeSlugId(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = crypto.randomBytes(3).toString('hex');
  return base ? `${base}-${suffix}` : `item-${suffix}`;
}

function describeFirestoreError(err: unknown): {status: number; code: string; message: string} {
  const code = typeof (err as {code?: unknown})?.code === 'string' ? (err as {code: string}).code : 'unknown';
  if (code === 'permission-denied') {
    return {
      status: 403,
      code,
      message: `Firestore permission denied for project ${firebaseConfig.projectId}. Check your Firestore security rules in Firebase Console.`,
    };
  }
  if (code === 'not-found') {
    return {
      status: 503,
      code,
      message: `Firestore database was not found in project ${firebaseConfig.projectId}. Create Cloud Firestore in Firebase Console first.`,
    };
  }
  if (code === 'unavailable' || code === 'deadline-exceeded') {
    return {
      status: 503,
      code,
      message: 'Firestore is temporarily unreachable. Please try again.',
    };
  }
  if (code === 'resource-exhausted') {
    return {
      status: 429,
      code,
      message: 'Firestore daily quota exceeded. Try again after the quota resets.',
    };
  }
  return {
    status: 500,
    code,
    message: `Could not reach Firestore (${code}). Check that Cloud Firestore is enabled for ${firebaseConfig.projectId}.`,
  };
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({error: 'Unauthorized'});
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const session = sessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    if (token) {
      sessions.delete(token);
    }
    res.status(401).json({error: 'Session expired. Please sign in again.'});
    return;
  }
  req.adminSession = session;
  req.adminToken = token;
  next();
}

function mapHeroDoc(raw: Record<string, unknown> | undefined): HeroSettings {
  if (!raw) {
    return DEFAULT_HERO;
  }
  return {
    heading: typeof raw.heading === 'string' && raw.heading.trim() ? raw.heading : DEFAULT_HERO.heading,
    body: typeof raw.body === 'string' && raw.body.trim() ? raw.body : DEFAULT_HERO.body,
    buttonLabel: typeof raw.buttonLabel === 'string' && raw.buttonLabel.trim() ? raw.buttonLabel : DEFAULT_HERO.buttonLabel,
    contactEmail: typeof raw.contactEmail === 'string' && raw.contactEmail.trim() ? raw.contactEmail : DEFAULT_HERO.contactEmail,
    dribbbleHandle: typeof raw.dribbbleHandle === 'string' && raw.dribbbleHandle.trim() ? raw.dribbbleHandle : DEFAULT_HERO.dribbbleHandle,
  };
}

function mapProjectDoc(id: string, raw: Record<string, unknown>): ProjectItem {
  const cat = typeof raw.category === 'string' ? (raw.category as ProjectCategory) : 'Web Design';
  const visual = typeof raw.visualKey === 'string' ? (raw.visualKey as VisualKey) : 'fieldnotes';
  const details = Array.isArray(raw.details)
    ? raw.details.filter((line): line is string => typeof line === 'string' && line.trim().length > 0)
    : [];
  return {
    id,
    title: typeof raw.title === 'string' ? raw.title : 'Untitled Project',
    category: ALLOWED_CATEGORIES.includes(cat) ? cat : 'Web Design',
    year: typeof raw.year === 'string' ? raw.year : '',
    client: typeof raw.client === 'string' ? raw.client : '',
    summary: typeof raw.summary === 'string' ? raw.summary : '',
    role: typeof raw.role === 'string' ? raw.role : '',
    details,
    visualKey: ALLOWED_VISUAL_KEYS.includes(visual) ? visual : 'fieldnotes',
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : undefined,
  };
}

function mapPostDoc(id: string, raw: Record<string, unknown>): BlogPost {
  const body = Array.isArray(raw.body)
    ? raw.body.filter((line): line is string => typeof line === 'string' && line.trim().length > 0)
    : [];
  return {
    id,
    title: typeof raw.title === 'string' ? raw.title : 'Untitled Post',
    date: typeof raw.date === 'string' ? raw.date : '',
    readTime: typeof raw.readTime === 'string' ? raw.readTime : '',
    excerpt: typeof raw.excerpt === 'string' ? raw.excerpt : '',
    body,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : undefined,
  };
}

function buildApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({limit: '128kb'}));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Public site content loaded from Firestore (falls back gracefully to starter defaults)
  app.get('/api/site', async (_req, res) => {
    try {
      const [heroSnap, projectsSnap, postsSnap] = await Promise.all([
        getDoc(doc(db, 'site', 'hero')),
        getDocs(query(collection(db, 'projects'), orderBy('createdAt', 'desc'), limit(50))),
        getDocs(query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(50))),
      ]);

      const hero = heroSnap.exists()
        ? mapHeroDoc(heroSnap.data() as Record<string, unknown>)
        : DEFAULT_HERO;
      const projects = projectsSnap.empty
        ? DEFAULT_PROJECTS
        : projectsSnap.docs.map((item) => mapProjectDoc(item.id, item.data() as Record<string, unknown>));
      const posts = postsSnap.empty
        ? DEFAULT_POSTS
        : postsSnap.docs.map((item) => mapPostDoc(item.id, item.data() as Record<string, unknown>));

      res.json({hero, projects, posts});
    } catch {
      res.json({
        hero: DEFAULT_HERO,
        projects: DEFAULT_PROJECTS,
        posts: DEFAULT_POSTS,
      });
    }
  });

  // Public contact message submission stored directly in Firestore
  app.post('/api/messages', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(messageAttempts, clientIp, MAX_MESSAGES_PER_WINDOW, MESSAGE_WINDOW_MS)) {
      res.status(429).json({error: 'Too many messages sent. Please wait a few minutes.'});
      return;
    }

    const name = cleanText(req.body?.name, 100);
    const email = cleanText(req.body?.email, 160);
    const message = cleanText(req.body?.message, 2000);

    if (!name || !email || !message) {
      res.status(400).json({error: 'Please fill in your name, email, and message.'});
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({error: 'Please enter a valid email address.'});
      return;
    }

    try {
      const payload = {
        name,
        email,
        message,
        createdAt: new Date().toISOString(),
        read: false,
      };
      const ref = await addDoc(collection(db, 'messages'), payload);
      res.status(201).json({ok: true, id: ref.id});
    } catch (err) {
      const info = describeFirestoreError(err);
      res.status(info.status).json({error: info.message});
    }
  });

  // Public admin configuration check (never exposes username, password, or hash)
  app.get('/api/admin/status', (_req, res) => {
    const envCreds = getEnvAdminCredentials();
    const storedAuth = loadAdminAuthRecord();
    res.json({
      configured: Boolean(envCreds || storedAuth),
      usesEnv: Boolean(envCreds),
    });
  });

  // One-time first-run admin account setup when env credentials are not set
  let setupInProgress = false;
  app.post('/api/admin/setup', async (req, res) => {
    const envCreds = getEnvAdminCredentials();
    const existing = loadAdminAuthRecord();
    if (envCreds || existing || setupInProgress) {
      res.status(403).json({error: 'Admin account is already configured.'});
      return;
    }

    const username = cleanText(req.body?.username, 64);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (username.length < 3 || !/^[a-zA-Z0-9._-]+$/.test(username)) {
      res.status(400).json({error: 'Username must be at least 3 characters (letters, numbers, dot, dash, underscore).'});
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({error: 'Password must be between 8 and 128 characters.'});
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({error: 'Passwords do not match.'});
      return;
    }

    setupInProgress = true;
    try {
      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = await hashPassword(password, salt);
      if (getEnvAdminCredentials() || loadAdminAuthRecord()) {
        res.status(403).json({error: 'Admin account is already configured.'});
        return;
      }
      const record: AdminAuthRecord = {
        username,
        salt,
        passwordHash,
        createdAt: new Date().toISOString(),
      };
      writeJsonAtomic(ADMIN_AUTH_FILE, record);
      const token = createSession(username, 'setup');
      res.status(201).json({token, username, authSource: 'setup'});
    } catch {
      res.status(500).json({error: 'Could not save admin account. Please try again.'});
    } finally {
      setupInProgress = false;
    }
  });

  // Admin sign-in verified strictly on the server
  app.post('/api/admin/login', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(loginAttempts, clientIp, MAX_LOGIN_ATTEMPTS, LOGIN_WINDOW_MS)) {
      res.status(429).json({error: 'Too many failed attempts. Please wait 15 minutes and try again.'});
      return;
    }

    const username = cleanText(req.body?.username, 64);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      res.status(400).json({error: 'Please enter both username and password.'});
      return;
    }

    const envCreds = getEnvAdminCredentials();
    if (envCreds) {
      const userOk = safeEqualString(username, envCreds.username);
      const passOk = safeEqualString(password, envCreds.password);
      if (userOk && passOk) {
        clearRateLimit(loginAttempts, clientIp);
        const token = createSession(envCreds.username, 'env');
        res.json({token, username: envCreds.username, authSource: 'env'});
        return;
      }
      res.status(401).json({error: 'Invalid username or password.'});
      return;
    }

    const storedAuth = loadAdminAuthRecord();
    if (!storedAuth) {
      res.status(403).json({error: 'Admin account is not set up yet.'});
      return;
    }

    try {
      const derivedHash = await hashPassword(password, storedAuth.salt);
      const userOk = safeEqualString(username, storedAuth.username);
      const passOk = safeEqualString(derivedHash, storedAuth.passwordHash);
      if (userOk && passOk) {
        clearRateLimit(loginAttempts, clientIp);
        const token = createSession(storedAuth.username, 'setup');
        res.json({token, username: storedAuth.username, authSource: 'setup'});
        return;
      }
      res.status(401).json({error: 'Invalid username or password.'});
    } catch {
      res.status(500).json({error: 'Sign-in failed. Please try again.'});
    }
  });

  app.post('/api/admin/logout', requireAdmin, (req: AuthedRequest, res) => {
    if (req.adminToken) {
      sessions.delete(req.adminToken);
    }
    res.json({ok: true});
  });

  app.get('/api/admin/me', requireAdmin, (req: AuthedRequest, res) => {
    res.json({
      authenticated: true,
      username: req.adminSession?.username,
      authSource: req.adminSession?.authSource,
    });
  });

  // Protected Firebase connection check
  app.get('/api/admin/firebase-status', requireAdmin, async (_req, res) => {
    try {
      await getDoc(doc(db, 'site', 'hero'));
      res.json({
        connected: true,
        projectId: firebaseConfig.projectId,
        code: 'ok',
        message: `Connected to Firestore project ${firebaseConfig.projectId}.`,
      });
    } catch (err) {
      const info = describeFirestoreError(err);
      res.json({
        connected: false,
        projectId: firebaseConfig.projectId,
        code: info.code,
        message: info.message,
      });
    }
  });

  // Protected one-time starter content seed into Firestore
  app.post('/api/admin/seed', requireAdmin, async (_req, res) => {
    try {
      await setDoc(doc(db, 'site', 'hero'), DEFAULT_HERO, {merge: true});
      await Promise.all([
        ...DEFAULT_PROJECTS.map((project) =>
          setDoc(doc(db, 'projects', project.id), {
            title: project.title,
            category: project.category,
            year: project.year,
            client: project.client,
            summary: project.summary,
            role: project.role,
            details: project.details,
            visualKey: project.visualKey,
            createdAt: project.createdAt || new Date().toISOString(),
          }),
        ),
        ...DEFAULT_POSTS.map((post) =>
          setDoc(doc(db, 'posts', post.id), {
            title: post.title,
            date: post.date,
            readTime: post.readTime,
            excerpt: post.excerpt,
            body: post.body,
            createdAt: post.createdAt || new Date().toISOString(),
          }),
        ),
      ]);
      res.json({
        ok: true,
        hero: DEFAULT_HERO,
        projects: DEFAULT_PROJECTS,
        posts: DEFAULT_POSTS,
      });
    } catch (err) {
      const info = describeFirestoreError(err);
      res.status(info.status).json({error: info.message});
    }
  });

  app.post('/api/admin/credentials', requireAdmin, async (req: AuthedRequest, res) => {
    if (getEnvAdminCredentials()) {
      res.status(400).json({error: 'Admin credentials are managed via server environment variables.'});
      return;
    }
    const storedAuth = loadAdminAuthRecord();
    if (!storedAuth) {
      res.status(404).json({error: 'Admin account not found.'});
      return;
    }

    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newUsername = cleanText(req.body?.newUsername, 64) || storedAuth.username;
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword) {
      res.status(400).json({error: 'Please enter your current password.'});
      return;
    }
    if (newUsername.length < 3 || !/^[a-zA-Z0-9._-]+$/.test(newUsername)) {
      res.status(400).json({error: 'Username must be at least 3 characters (letters, numbers, dot, dash, underscore).'});
      return;
    }
    if (newPassword && (newPassword.length < 8 || newPassword.length > 128)) {
      res.status(400).json({error: 'New password must be between 8 and 128 characters.'});
      return;
    }

    try {
      const currentHash = await hashPassword(currentPassword, storedAuth.salt);
      if (!safeEqualString(currentHash, storedAuth.passwordHash)) {
        res.status(401).json({error: 'Current password is incorrect.'});
        return;
      }

      const nextSalt = newPassword ? crypto.randomBytes(16).toString('hex') : storedAuth.salt;
      const nextHash = newPassword ? await hashPassword(newPassword, nextSalt) : storedAuth.passwordHash;
      const updated: AdminAuthRecord = {
        username: newUsername,
        salt: nextSalt,
        passwordHash: nextHash,
        createdAt: storedAuth.createdAt,
      };
      writeJsonAtomic(ADMIN_AUTH_FILE, updated);

      if (req.adminSession) {
        req.adminSession.username = newUsername;
      }
      res.json({ok: true, username: newUsername});
    } catch {
      res.status(500).json({error: 'Could not update credentials.'});
    }
  });

  // Protected messages routes backed by Firestore
  app.get('/api/admin/messages', requireAdmin, async (_req, res) => {
    try {
      const snap = await getDocs(query(collection(db, 'messages'), orderBy('createdAt', 'desc'), limit(100)));
      const messages: ContactMessage[] = snap.docs.map((item) => {
        const raw = item.data() as Record<string, unknown>;
        return {
          id: item.id,
          name: typeof raw.name === 'string' ? raw.name : 'Unknown',
          email: typeof raw.email === 'string' ? raw.email : '',
          message: typeof raw.message === 'string' ? raw.message : '',
          createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
          read: Boolean(raw.read),
        };
      });
      res.json({messages});
    } catch (err) {
      const info = describeFirestoreError(err);
      res.status(info.status).json({error: info.message});
    }
  });

  app.patch('/api/admin/messages/:id', requireAdmin, async (req, res) => {
    const id = cleanText(req.params.id, 128);
    const read = Boolean(req.body?.read);
    try {
      const ref = doc(db, 'messages', id);
      const existing = await getDoc(ref);
      if (!existing.exists()) {
        res.status(404).json({error: 'Message not found.'});
        return;
      }
      await updateDoc(ref, {read});
      const raw = existing.data() as Record<string, unknown>;
      res.json({
        message: {
          id,
          name: typeof raw.name === 'string' ? raw.name : 'Unknown',
          email: typeof raw.email === 'string' ? raw.email : '',
          message: typeof raw.message === 'string' ? raw.message : '',
          createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
          read,
        },
      });
    } catch (err) {
      const info = describeFirestoreError(err);
      res.status(info.status).json({error: info.message});
    }
  });

  app.delete('/api/admin/messages/:id', requireAdmin, async (req, res) => {
    const id = cleanText(req.params.id, 128);
    try {
      await deleteDoc(doc(db, 'messages', id));
      res.json({ok: true});
    } catch (err) {
      const info = describeFirestoreError(err);
      res.status(info.status).json({error: info.message});
    }
  });

  // Protected hero & contact info update backed by Firestore
  app.put('/api/admin/hero', requireAdmin, async (req, res) => {
    const heading = cleanText(req.body?.heading, 80);
    const body = cleanText(req.body?.body, 360);
    const buttonLabel = cleanText(req.body?.buttonLabel, 40);
    const contactEmail = cleanText(req.body?.contactEmail, 160);
    const dribbbleHandle = cleanText(req.body?.dribbbleHandle, 60);

    if (!heading || !body || !buttonLabel || !contactEmail) {
      res.status(400).json({error: 'Heading, body copy, button label, and email are required.'});
      return;
    }
    if (!isValidEmail(contactEmail)) {
      res.status(400).json({error: 'Please enter a valid contact email address.'});
      return;
    }

    const hero: HeroSettings = {
      heading,
      body,
      buttonLabel,
      contactEmail,
      dribbbleHandle: dribbbleHandle || '@sayhellostudio',
    };
    try {
      await setDoc(doc(db, 'site', 'hero'), hero);
      res.json({hero});
    } catch (err) {
      const info = describeFirestoreError(err);
      res.status(info.status).json({error: info.message});
    }
  });

  // Protected portfolio projects CRUD backed by Firestore
  app.post('/api/admin/projects', requireAdmin, async (req, res) => {
    const title = cleanText(req.body?.title, 100);
    const category = cleanText(req.body?.category, 40) as ProjectCategory;
    const year = cleanText(req.body?.year, 10);
    const client = cleanText(req.body?.client, 100);
    const summary = cleanText(req.body?.summary, 400);
    const role = cleanText(req.body?.role, 160);
    const visualKey = cleanText(req.body?.visualKey, 40) as VisualKey;
    const rawDetails = Array.isArray(req.body?.details) ? req.body.details : [];
    const details = rawDetails.map((line: unknown) => cleanText(line, 400)).filter(Boolean).slice(0, 8);

    if (!title || !year || !client || !summary) {
      res.status(400).json({error: 'Title, year, client, and summary are required.'});
      return;
    }

    const id = makeSlugId(title);
    const newProject: ProjectItem = {
      id,
      title,
      category: ALLOWED_CATEGORIES.includes(category) ? category : 'Web Design',
      year,
      client,
      summary,
      role: role || 'Design and build',
      details: details.length > 0 ? details : [summary],
      visualKey: ALLOWED_VISUAL_KEYS.includes(visualKey) ? visualKey : 'fieldnotes',
      createdAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'projects', id), {
        title: newProject.title,
        category: newProject.category,
        year: newProject.year,
        client: newProject.client,
        summary: newProject.summary,
        role: newProject.role,
        details: newProject.details,
        visualKey: newProject.visualKey,
        createdAt: newProject.createdAt,
      });
      res.status(201).json({project: newProject});
    } catch (err) {
      const info = describeFirestoreError(err);
      res.status(info.status).json({error: info.message});
    }
  });

  app.put('/api/admin/projects/:id', requireAdmin, async (req, res) => {
    const id = cleanText(req.params.id, 128);
    const title = cleanText(req.body?.title, 100);
    const category = cleanText(req.body?.category, 40) as ProjectCategory;
    const year = cleanText(req.body?.year, 10);
    const client = cleanText(req.body?.client, 100);
    const summary = cleanText(req.body?.summary, 400);
    const role = cleanText(req.body?.role, 160);
    const visualKey = cleanText(req.body?.visualKey, 40) as VisualKey;
    const rawDetails = Array.isArray(req.body?.details) ? req.body.details : [];
    const details = rawDetails.map((line: unknown) => cleanText(line, 400)).filter(Boolean).slice(0, 8);

    if (!title || !year || !client || !summary) {
      res.status(400).json({error: 'Title, year, client, and summary are required.'});
      return;
    }

    try {
      const ref = doc(db, 'projects', id);
      const existing = await getDoc(ref);
      const existingCreated = existing.exists()
        ? (existing.data() as Record<string, unknown>).createdAt
        : undefined;
      const updated: ProjectItem = {
        id,
        title,
        category: ALLOWED_CATEGORIES.includes(category) ? category : 'Web Design',
        year,
        client,
        summary,
        role: role || 'Design and build',
        details: details.length > 0 ? details : [summary],
        visualKey: ALLOWED_VISUAL_KEYS.includes(visualKey) ? visualKey : 'fieldnotes',
        createdAt: typeof existingCreated === 'string' ? existingCreated : new Date().toISOString(),
      };
      await setDoc(ref, {
        title: updated.title,
        category: updated.category,
        year: updated.year,
        client: updated.client,
        summary: updated.summary,
        role: updated.role,
        details: updated.details,
        visualKey: updated.visualKey,
        createdAt: updated.createdAt,
      });
      res.json({project: updated});
    } catch (err) {
      const info = describeFirestoreError(err);
      res.status(info.status).json({error: info.message});
    }
  });

  app.delete('/api/admin/projects/:id', requireAdmin, async (req, res) => {
    const id = cleanText(req.params.id, 128);
    try {
      await deleteDoc(doc(db, 'projects', id));
      res.json({ok: true});
    } catch (err) {
      const info = describeFirestoreError(err);
      res.status(info.status).json({error: info.message});
    }
  });

  // Protected blog posts CRUD backed by Firestore
  app.post('/api/admin/posts', requireAdmin, async (req, res) => {
    const title = cleanText(req.body?.title, 140);
    const date = cleanText(req.body?.date, 60);
    const readTime = cleanText(req.body?.readTime, 40);
    const excerpt = cleanText(req.body?.excerpt, 360);
    const rawBody = Array.isArray(req.body?.body) ? req.body.body : [];
    const body = rawBody.map((line: unknown) => cleanText(line, 2500)).filter(Boolean).slice(0, 30);

    if (!title || !excerpt || body.length === 0) {
      res.status(400).json({error: 'Title, excerpt, and article text are required.'});
      return;
    }

    const id = makeSlugId(title);
    const newPost: BlogPost = {
      id,
      title,
      date: date || new Date().toLocaleDateString('en-US', {month: 'long', day: 'numeric', year: 'numeric'}),
      readTime: readTime || `${Math.max(1, Math.round(body.join(' ').split(/\s+/).length / 180))} min read`,
      excerpt,
      body,
      createdAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'posts', id), {
        title: newPost.title,
        date: newPost.date,
        readTime: newPost.readTime,
        excerpt: newPost.excerpt,
        body: newPost.body,
        createdAt: newPost.createdAt,
      });
      res.status(201).json({post: newPost});
    } catch (err) {
      const info = describeFirestoreError(err);
      res.status(info.status).json({error: info.message});
    }
  });

  app.put('/api/admin/posts/:id', requireAdmin, async (req, res) => {
    const id = cleanText(req.params.id, 128);
    const title = cleanText(req.body?.title, 140);
    const date = cleanText(req.body?.date, 60);
    const readTime = cleanText(req.body?.readTime, 40);
    const excerpt = cleanText(req.body?.excerpt, 360);
    const rawBody = Array.isArray(req.body?.body) ? req.body.body : [];
    const body = rawBody.map((line: unknown) => cleanText(line, 2500)).filter(Boolean).slice(0, 30);

    if (!title || !excerpt || body.length === 0) {
      res.status(400).json({error: 'Title, excerpt, and article text are required.'});
      return;
    }

    try {
      const ref = doc(db, 'posts', id);
      const existing = await getDoc(ref);
      const existingCreated = existing.exists()
        ? (existing.data() as Record<string, unknown>).createdAt
        : undefined;
      const updated: BlogPost = {
        id,
        title,
        date: date || new Date().toLocaleDateString('en-US', {month: 'long', day: 'numeric', year: 'numeric'}),
        readTime: readTime || `${Math.max(1, Math.round(body.join(' ').split(/\s+/).length / 180))} min read`,
        excerpt,
        body,
        createdAt: typeof existingCreated === 'string' ? existingCreated : new Date().toISOString(),
      };
      await setDoc(ref, {
        title: updated.title,
        date: updated.date,
        readTime: updated.readTime,
        excerpt: updated.excerpt,
        body: updated.body,
        createdAt: updated.createdAt,
      });
      res.json({post: updated});
    } catch (err) {
      const info = describeFirestoreError(err);
      res.status(info.status).json({error: info.message});
    }
  });

  app.delete('/api/admin/posts/:id', requireAdmin, async (req, res) => {
    const id = cleanText(req.params.id, 128);
    try {
      await deleteDoc(doc(db, 'posts', id));
      res.json({ok: true});
    } catch (err) {
      const info = describeFirestoreError(err);
      res.status(info.status).json({error: info.message});
    }
  });

  return app;
}

async function startServer() {
  const app = buildApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({error: 'Not found'});
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    process.env.DISABLE_HMR = 'true';
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const patched = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR websocket disabled */',
        );
        res.setHeader('Content-Type', 'text/javascript');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT} (Firebase project: ${firebaseConfig.projectId})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
