import { DATA_DIR, DB_PATH } from './config.js';
import { httpError } from './http.js';
import { existsSync } from 'node:fs';
import { mkdir, open, readFile, rename, writeFile } from 'node:fs/promises';

export const PRIVATE_FILE = { mode: 0o600 };
export const PRIVATE_DIR = { recursive: true, mode: 0o700 };

export function parseDb(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function ensureDb() {
  await mkdir(DATA_DIR, PRIVATE_DIR);

  if (!existsSync(DB_PATH)) {
    await writeFile(DB_PATH, JSON.stringify({ users: [] }, null, 2), PRIVATE_FILE);
  }
}

export async function readDb() {
  await ensureDb();
  const raw = await readFile(DB_PATH, 'utf8');
  const db = parseDb(raw);

  if (!db || !Array.isArray(db.users)) {
    console.error(`db.json is corrupt or has an unexpected shape: ${DB_PATH}`);
    throw httpError(503, 'Az adatbázis átmenetileg nem érhető el. / The database is temporarily unavailable.');
  }
  return db;
}

export async function writeDb(db) {
  await ensureDb();
  const now = Date.now();
  db.sessions = (db.sessions || []).filter(session => session.expiresAt > now);
  const tempPath = `${DB_PATH}.tmp`;
  const handle = await open(tempPath, 'w', PRIVATE_FILE.mode);
  try {
    await handle.writeFile(JSON.stringify(db, null, 2), 'utf8');
    await handle.sync();
  } finally {
    await handle.close();
  }
  await rename(tempPath, DB_PATH);
}

let requestQueue = Promise.resolve();

export function runQueued(task) {
  const run = requestQueue.then(task);
  requestQueue = run.catch(() => {});
  return run;
}

export function enqueue(task) {
  return runQueued(task).catch(error => console.error(error));
}
