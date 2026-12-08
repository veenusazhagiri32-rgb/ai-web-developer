import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, 'buildsmart.sqlite');
const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'Creator',
    organization TEXT NOT NULL DEFAULT 'BuildSmart AI Studio',
    bio TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Project',
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS websites (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    brand_name TEXT NOT NULL,
    category TEXT NOT NULL,
    prompt TEXT NOT NULL,
    site_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    role TEXT NOT NULL,
    text TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS search_history (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    query TEXT NOT NULL,
    mode TEXT NOT NULL,
    answer TEXT NOT NULL,
    sources_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS media_metadata (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    kind TEXT NOT NULL,
    title TEXT NOT NULL,
    prompt TEXT NOT NULL,
    model TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

export interface PublicUser {
  id: string;
  displayName: string;
  email: string;
  role: 'Creator' | 'Developer' | 'Founder' | 'Student';
  organization: string;
  bio: string;
  updatedAt: string;
}

interface DbUserRow {
  id: string;
  display_name: string;
  email: string;
  password_hash: string;
  role: string;
  organization: string;
  bio: string;
  updated_at: string;
}

const VALID_ROLES = ['Creator', 'Developer', 'Founder', 'Student'] as const;

function normalizeRole(raw: string): PublicUser['role'] {
  return (VALID_ROLES as readonly string[]).includes(raw)
    ? (raw as PublicUser['role'])
    : 'Creator';
}

export function toPublicUser(row: DbUserRow): PublicUser {
  return {
    id: row.id,
    displayName: row.display_name,
    email: row.email,
    role: normalizeRole(row.role),
    organization: row.organization,
    bio: row.bio,
    updatedAt: row.updated_at,
  };
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

// Seed starter notes cleanly if table is empty
const noteCountRow = db.prepare('SELECT COUNT(*) as cnt FROM notes').get() as { cnt: number };
if (noteCountRow.cnt === 0) {
  const now = new Date().toISOString();
  const insertNote = db.prepare(
    'INSERT OR IGNORE INTO notes (id, user_id, title, category, created_at) VALUES (?, NULL, ?, ?, ?)'
  );
  insertNote.run('note-seed-1', 'Launch BuildSmart portfolio site', 'Project', now);
  insertNote.run('note-seed-2', 'Export standalone HTML package', 'Task', now);
}

export function createUserAccount(input: {
  displayName: string;
  email: string;
  password: string;
  role?: string;
  organization?: string;
}): PublicUser {
  const id = `usr_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanRole = normalizeRole(input.role || 'Creator');
  const cleanOrg = (input.organization || 'BuildSmart AI Studio').trim().slice(0, 120);

  db.prepare(
    `INSERT INTO users (id, display_name, email, password_hash, role, organization, bio, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.displayName.trim().slice(0, 80),
    cleanEmail,
    hashPassword(input.password),
    cleanRole,
    cleanOrg,
    'Building with BuildSmart AI (Founded by Veenus).',
    now,
    now
  );

  const created = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as DbUserRow;
  return toPublicUser(created);
}

export function findUserByEmail(email: string): DbUserRow | null {
  const row = db
    .prepare('SELECT * FROM users WHERE lower(email) = lower(?)')
    .get(email.trim()) as unknown as DbUserRow | undefined;
  return row ?? null;
}

export function findUserById(id: string): PublicUser | null {
  const row = db
    .prepare('SELECT * FROM users WHERE id = ?')
    .get(id) as unknown as DbUserRow | undefined;
  return row ? toPublicUser(row) : null;
}

export function updateUserProfile(
  userId: string,
  patch: { displayName?: string; role?: string; organization?: string; bio?: string }
): PublicUser | null {
  const existing = db
    .prepare('SELECT * FROM users WHERE id = ?')
    .get(userId) as unknown as DbUserRow | undefined;
  if (!existing) return null;

  const now = new Date().toISOString();
  const displayName = patch.displayName?.trim().slice(0, 80) || existing.display_name;
  const role = patch.role ? normalizeRole(patch.role) : normalizeRole(existing.role);
  const organization = patch.organization?.trim().slice(0, 120) ?? existing.organization;
  const bio = patch.bio?.trim().slice(0, 1000) ?? existing.bio;

  db.prepare(
    'UPDATE users SET display_name = ?, role = ?, organization = ?, bio = ?, updated_at = ? WHERE id = ?'
  ).run(displayName, role, organization, bio, now, userId);

  return findUserById(userId);
}

export function createSession(userId: string): { token: string; expiresAt: string } {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString();

  db.prepare(
    'INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
  ).run(hashToken(rawToken), userId, expiresAt, now.toISOString());

  return { token: rawToken, expiresAt };
}

export function getUserBySessionToken(rawToken: string | null | undefined): PublicUser | null {
  if (!rawToken) return null;
  const tokenHash = hashToken(rawToken);
  const session = db
    .prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?')
    .get(tokenHash) as unknown as { user_id: string; expires_at: string } | undefined;

  if (!session) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }

  return findUserById(session.user_id);
}

export function deleteSession(rawToken: string | null | undefined): void {
  if (!rawToken) return;
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(rawToken));
}

// Notes CRUD
export function listNotes(userId: string | null) {
  if (userId) {
    return db
      .prepare(
        'SELECT id, user_id, title, category, created_at FROM notes WHERE user_id = ? OR user_id IS NULL ORDER BY created_at DESC LIMIT 100'
      )
      .all(userId);
  }
  return db
    .prepare(
      'SELECT id, user_id, title, category, created_at FROM notes WHERE user_id IS NULL ORDER BY created_at DESC LIMIT 100'
    )
    .all();
}

export function insertNote(userId: string | null, title: string, category: string) {
  const id = `note_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const safeCategory = ['Project', 'Task', 'Idea'].includes(category) ? category : 'Project';
  db.prepare(
    'INSERT INTO notes (id, user_id, title, category, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(id, userId, title.trim().slice(0, 200), safeCategory, now);
  return { id, user_id: userId, title: title.trim().slice(0, 200), category: safeCategory, created_at: now };
}

export function removeNote(id: string, userId: string | null): boolean {
  const res = userId
    ? db.prepare('DELETE FROM notes WHERE id = ? AND (user_id = ? OR user_id IS NULL)').run(id, userId)
    : db.prepare('DELETE FROM notes WHERE id = ? AND user_id IS NULL').run(id);
  return Number(res.changes) > 0;
}

// Websites CRUD
export function saveWebsiteRecord(input: {
  userId: string | null;
  brandName: string;
  category: string;
  prompt: string;
  siteJson: Record<string, unknown>;
}) {
  const id = `site_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO websites (id, user_id, brand_name, category, prompt, site_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.userId,
    input.brandName.slice(0, 120),
    input.category.slice(0, 40),
    input.prompt.slice(0, 1000),
    JSON.stringify(input.siteJson),
    now,
    now
  );
  return id;
}

export function listWebsiteRecords(userId: string | null) {
  if (userId) {
    return db
      .prepare(
        'SELECT id, brand_name, category, prompt, site_json, created_at, updated_at FROM websites WHERE user_id = ? OR user_id IS NULL ORDER BY updated_at DESC LIMIT 30'
      )
      .all(userId);
  }
  return db
    .prepare(
      'SELECT id, brand_name, category, prompt, site_json, created_at, updated_at FROM websites WHERE user_id IS NULL ORDER BY updated_at DESC LIMIT 30'
    )
    .all();
}

export function deleteWebsiteRecord(id: string, userId: string | null): boolean {
  const res = userId
    ? db.prepare('DELETE FROM websites WHERE id = ? AND (user_id = ? OR user_id IS NULL)').run(id, userId)
    : db.prepare('DELETE FROM websites WHERE id = ? AND user_id IS NULL').run(id);
  return Number(res.changes) > 0;
}

// Workspace activity persistence
export function logChatTurn(userId: string | null, role: 'user' | 'model', text: string) {
  const id = `msg_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO chat_messages (id, user_id, role, text, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(id, userId, role, text.slice(0, 8000), now);
}

export function logSearchEntry(input: {
  userId: string | null;
  query: string;
  mode: string;
  answer: string;
  sources: Array<{ title: string; uri: string }>;
}) {
  const id = `srch_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO search_history (id, user_id, query, mode, answer, sources_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(
    id,
    input.userId,
    input.query.slice(0, 500),
    input.mode.slice(0, 40),
    input.answer.slice(0, 8000),
    JSON.stringify(input.sources),
    now
  );
}

export function logMediaMetadata(input: {
  userId: string | null;
  kind: string;
  title: string;
  prompt: string;
  model: string;
}) {
  const id = `med_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO media_metadata (id, user_id, kind, title, prompt, model, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(
    id,
    input.userId,
    input.kind.slice(0, 40),
    input.title.slice(0, 160),
    input.prompt.slice(0, 1000),
    input.model.slice(0, 80),
    now
  );
  return { id, ...input, created_at: now };
}



export function getDatabaseOverview(userId: string | null) {
  const counts = {
    notes: (db.prepare('SELECT COUNT(*) as c FROM notes').get() as { c: number }).c,
    websites: (db.prepare('SELECT COUNT(*) as c FROM websites').get() as { c: number }).c,
    chat_messages: (db.prepare('SELECT COUNT(*) as c FROM chat_messages').get() as { c: number }).c,
    search_history: (db.prepare('SELECT COUNT(*) as c FROM search_history').get() as { c: number }).c,
    media_metadata: (db.prepare('SELECT COUNT(*) as c FROM media_metadata').get() as { c: number }).c,
    users: (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c,
  };
  const totalRecords = Object.values(counts).reduce((a, b) => a + b, 0);
  return {
    engine: 'Node.js SQLite (Zero-Billing File Store)',
    dbFile: 'data/buildsmart.sqlite',
    scopedUserId: userId,
    counts,
    totalRecords,
  };
}

const ALLOWED_TABLES = [
  'notes',
  'websites',
  'chat_messages',
  'search_history',
  'media_metadata',
  'users',
] as const;

type AllowedTable = (typeof ALLOWED_TABLES)[number];

/**
 * Strictly parameterized read-only SQL query executor for the SQL Explorer.
 * Prevents injection, multi-statement execution, writes, and password_hash exposure.
 */
export function runSafeSelectQuery(sql: string, userId: string | null): {
  table: AllowedTable;
  rows: Array<Record<string, unknown>>;
} {
  const cleaned = sql.trim().replace(/;+\s*$/, '');
  if (!/^SELECT\s+/i.test(cleaned)) {
    throw new Error('Only read-only SELECT queries are permitted in the SQL Explorer.');
  }
  if (
    /[;]|--|\/\*|\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|ATTACH|PRAGMA|REPLACE|UNION|INTO)\b/i.test(
      cleaned
    )
  ) {
    throw new Error('Disallowed SQL keyword or multi-statement syntax detected.');
  }

  const fromMatch = cleaned.match(/\bFROM\s+([a-z_]+)\b/i);
  const rawTable = fromMatch?.[1]?.toLowerCase() || '';
  if (!(ALLOWED_TABLES as readonly string[]).includes(rawTable)) {
    throw new Error(
      `Unknown table "${rawTable}". Allowed tables: ${ALLOWED_TABLES.join(', ')}.`
    );
  }
  const table = rawTable as AllowedTable;

  const limitMatch = cleaned.match(/\bLIMIT\s+(\d+)\b/i);
  const limit = limitMatch ? Math.max(1, Math.min(100, Number(limitMatch[1]))) : 25;

  const likeMatch = cleaned.match(/\bLIKE\s+'%([^'%]+)%'/i);
  const eqMatch = cleaned.match(/=\s*'([^']+)'/i);
  const filterTerm = likeMatch?.[1] || eqMatch?.[1] || null;

  let baseCols = '*';
  let searchableCols: string[] = [];
  if (table === 'users') {
    baseCols = 'id, display_name, email, role, organization, updated_at';
    searchableCols = ['display_name', 'email', 'role', 'organization'];
  } else if (table === 'notes') {
    baseCols = 'id, title, category, created_at';
    searchableCols = ['title', 'category'];
  } else if (table === 'websites') {
    baseCols = 'id, brand_name, category, prompt, updated_at';
    searchableCols = ['brand_name', 'category', 'prompt'];
  } else if (table === 'chat_messages') {
    baseCols = 'id, role, substr(text, 1, 140) as preview, created_at';
    searchableCols = ['role', 'text'];
  } else if (table === 'search_history') {
    baseCols = 'id, mode, query, created_at';
    searchableCols = ['mode', 'query'];
  } else if (table === 'media_metadata') {
    baseCols = 'id, kind, title, model, created_at';
    searchableCols = ['kind', 'title', 'model'];
  }

  const whereClauses: string[] = [];
  const params: Array<string | number> = [];

  if (table !== 'users') {
    if (userId) {
      whereClauses.push('(user_id = ? OR user_id IS NULL)');
      params.push(userId);
    } else {
      whereClauses.push('user_id IS NULL');
    }
  } else if (userId) {
    whereClauses.push('id = ?');
    params.push(userId);
  }

  if (filterTerm && searchableCols.length > 0) {
    const pattern = `%${filterTerm}%`;
    const orParts = searchableCols.map((col) => `lower(CAST(${col} AS TEXT)) LIKE lower(?)`);
    whereClauses.push(`(${orParts.join(' OR ')})`);
    for (let i = 0; i < searchableCols.length; i += 1) {
      params.push(pattern);
    }
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
  const orderCol = table === 'users' || table === 'websites' ? 'updated_at' : 'created_at';
  const finalSql = `SELECT ${baseCols} FROM ${table} ${whereSql} ORDER BY ${orderCol} DESC LIMIT ?`;
  params.push(limit);

  const rows = db.prepare(finalSql).all(...params) as Array<Record<string, unknown>>;
  return { table, rows };
}

export function exportDatabaseSnapshot(userId: string | null) {
  return {
    exportedAt: new Date().toISOString(),
    app: 'BuildSmart AI',
    engine: 'Node.js SQLite',
    user: userId ? findUserById(userId) : null,
    notes: listNotes(userId),
    websites: listWebsiteRecords(userId),
    overview: getDatabaseOverview(userId),
  };
}

export function resetTransientHistory(userId: string | null) {
  if (userId) {
    db.prepare('DELETE FROM chat_messages WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM search_history WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM media_metadata WHERE user_id = ?').run(userId);
  } else {
    db.prepare('DELETE FROM chat_messages WHERE user_id IS NULL').run();
    db.prepare('DELETE FROM search_history WHERE user_id IS NULL').run();
    db.prepare('DELETE FROM media_metadata WHERE user_id IS NULL').run();
  }
}
