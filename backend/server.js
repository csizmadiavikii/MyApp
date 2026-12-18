import http from 'node:http';
import { PORT } from './config.js';
import { runQueued } from './db.js';
import { getRequestToday, sendJson } from './http.js';
import { getRequestLang, tr } from './i18n.js';
import { routes as accountRoutes } from './routes/account.js';
import { routes as authRoutes } from './routes/auth.js';
import { routes as coachRoutes } from './routes/coach.js';
import { routes as cycleRoutes } from './routes/cycle.js';
import { routes as workoutRoutes } from './routes/workouts.js';

const ROUTES = [...authRoutes, ...accountRoutes, ...cycleRoutes, ...workoutRoutes, ...coachRoutes];

function isCoachRequest(req) {
  return req.method === 'POST' && req.url.split('?')[0] === '/ai/coach';
}

const server = http.createServer((req, res) => {
  const coach = isCoachRequest(req);
  const handled = coach ? Promise.resolve().then(() => handleRequest(req, res)) : runQueued(() => handleRequest(req, res));
  handled
    .catch(error => {
      console.error(error);
      if (!res.headersSent) {
        sendJson(res, error.statusCode || 500, {
          error: error.statusCode
            ? error.message
            : tr(getRequestLang(req), 'Szerverhiba.', 'Server error.'),
        });
      } else {
        res.end();
      }
    });
});

async function handleRequest(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const today = getRequestToday(req);
  const lang = getRequestLang(req);

  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  if (req.method === 'GET' && url.pathname === '/health') {
    sendJson(res, 200, { ok: true });
    return;
  }

  for (const route of ROUTES) {
    if (!route.methods.includes(req.method)) continue;
    const params = route.pattern ? url.pathname.match(route.pattern) : url.pathname === route.path ? [url.pathname] : null;
    if (params) {
      await route.handle({ req, res, url, today, lang, params });
      return;
    }
  }

  sendJson(res, 404, { error: tr(lang, 'Nem található.', 'Not found.') });
}

server.listen(PORT, () => {
  console.log(`Fitness backend listening on http://localhost:${PORT}`);
});
