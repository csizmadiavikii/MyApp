import { requireUser } from '../auth.js';
import { askCoach, buildCoachContext, coachInFlight, takeCoachSlot, validateCoachRequest } from '../coach.js';
import { readJson, sendJson } from '../http.js';
import { hasAiConsent } from '../users.js';

async function postAiCoach({ req, res, url, today, lang }) {
  const auth = await requireUser(req, res);
  if (!auth) return;

  const body = await readJson(req);
  const requestError = validateCoachRequest(body, lang);

  if (requestError) {
    sendJson(res, 400, { error: requestError });
    return;
  }

  const waitError = takeCoachSlot(auth.user.id, lang);

  if (waitError) {
    sendJson(res, 429, { error: waitError });
    return;
  }

  try {
    const result = await askCoach({
      message: body.message.trim(),
      history: body.history || [],
      ctx: buildCoachContext(auth.user, today, lang),
      consent: hasAiConsent(auth.user),
    }, lang);

    sendJson(res, 200, result);
  } finally {
    coachInFlight.delete(auth.user.id);
  }

  return;
}

export const routes = [
  { methods: ['POST'], path: '/ai/coach', handle: postAiCoach },
];
