import { MAX_BODY_BYTES } from './config.js';
import { daysBetween, startOfDay } from '../shared/dates.js';
import { getRequestLang, tr } from './i18n.js';
import { parseCycleDate } from '../shared/cycleInfo.js';

export const SECURITY_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

export function sendJson(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Local-Date',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    ...SECURITY_HEADERS,
  });
  res.end(JSON.stringify(body));
}

export function httpError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

export async function readJson(req, maxBytes = MAX_BODY_BYTES) {
  const chunks = [];
  let size = 0;

  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) {
      throw httpError(413, tr(getRequestLang(req), 'A kérés túl nagy.', 'The request is too large.'));
    }
    chunks.push(chunk);
  }

  const rawBody = Buffer.concat(chunks).toString('utf8');

  let body;
  try {
    body = rawBody ? JSON.parse(rawBody) : {};
  } catch {
    body = undefined;
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw httpError(400, tr(getRequestLang(req), 'Érvénytelen JSON.', 'Invalid JSON.'));
  }
  return body;
}

export function getRequestToday(req) {
  const serverToday = startOfDay(new Date());
  const header = String(req.headers['x-local-date'] || '');
  const local = /^\d{4}-\d{2}-\d{2}$/.test(header) ? parseCycleDate(header) : null;

  if (local && Math.abs(daysBetween(serverToday, local)) <= 1) return local;
  return serverToday;
}
