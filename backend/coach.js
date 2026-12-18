import { OPENAI_MODEL } from './config.js';
import { asNumber, optionalNumber } from './validation.js';
import { buildRecommendation } from './recommendation.js';
import { getCycleOnDate } from './cycle.js';
import { countWorkoutsThisWeek, getProgressSummary, toLocalDateKey, workoutDayKey } from './progress.js';
import { parseCycleDate } from '../shared/cycleInfo.js';
import { sortWorkoutsNewestFirst } from '../shared/dates.js';
import { tr, vocab } from './i18n.js';

export const systemPromptHu = `
Te Luna Coach vagy: magyar nyelvű, személyes ciklus- és fitness coach ebben az appban.
Feladatod: rövid, konkrét, biztonságos tanácsot adni edzéshez, recoveryhez,
edzésterv-generáláshoz, natural language trackinghez és fejlődési magyarázathoz.

Stílus:
- magyarul válaszolj
- maximum 6-8 mondat
- legyél személyes, de ne diagnosztizálj
- sérülés/fájdalom esetén óvatosan javasolj pihenőt vagy szakembert
- ha edzésnapló mondatot kapsz, strukturáld ki: gyakorlat, szettek, ismétlés, súly

Szabályok:
- a felhasználóról csak a mellékelt "Felhasználói adatok" JSON-ban szereplő tényeket használd;
  ha egy adat null vagy hiányzik, mondd, hogy nincs megadva, ne találj ki számot, edzést,
  ciklusnapot, sorozatot vagy jelvényt
- a mai edzésjavaslat a JSON "recommendation" mezője; ezt nevezd meg, ne egy másikat
- nem tudsz edzést menteni vagy adatot módosítani; soha ne állítsd, hogy valamit elmentettél
  vagy rögzítettél, hanem kérd meg, hogy az Új edzés oldalon mentse
`;

export const systemPromptEn = `
You are Luna Coach: a personal cycle and fitness coach in this app.
Your job: give short, concrete, safe advice on training, recovery,
workout-plan generation, natural-language tracking and progress explanations.

Style:
- answer in English
- at most 6-8 sentences
- be personal, but do not diagnose
- for injury/pain, carefully suggest rest or a professional
- if you get a workout-log sentence, structure it: exercise, sets, reps, weight

Rules:
- use only facts about the user from the attached "User data" JSON; if a value is null
  or missing, say it is not set, and never invent numbers, workouts, cycle days, streaks or badges
- today's workout suggestion is the JSON "recommendation" field; name that one, not another
- you cannot save workouts or change any data; never claim you saved or logged anything,
  ask the user to save it on the New workout screen instead
`;

export const OPENAI_BASE_URL = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
export const OPENAI_TIMEOUT_MS = Number(process.env.OPENAI_TIMEOUT_MS) || 20000;
export const COACH_MAX_MESSAGE_LENGTH = 1000;
export const COACH_MAX_HISTORY = 10;
export const COACH_MAX_HISTORY_TEXT = 2000;
export const coachInFlight = new Set();

export function getResponseText(data) {
  if (typeof data?.output_text === 'string') return data.output_text.trim();
  if (!Array.isArray(data?.output)) return '';

  return data.output
    .flatMap(item => (Array.isArray(item?.content) ? item.content : []))
    .filter(content => content?.type === 'output_text' && typeof content.text === 'string')
    .map(content => content.text)
    .join('\n')
    .trim();
}

export function validateCoachRequest(body, lang) {
  if (typeof body.message !== 'string' || !body.message.trim()) {
    return tr(lang, 'Írj be egy kérdést.', 'Type a question.');
  }
  if (body.message.length > COACH_MAX_MESSAGE_LENGTH) {
    return tr(lang,
      `A kérdés legfeljebb ${COACH_MAX_MESSAGE_LENGTH} karakter lehet.`,
      `The question can be at most ${COACH_MAX_MESSAGE_LENGTH} characters.`);
  }
  if (body.history === undefined) return null;

  const validTurn = turn =>
    turn && ['user', 'assistant'].includes(turn.role) &&
    typeof turn.text === 'string' && turn.text.length <= COACH_MAX_HISTORY_TEXT;
  if (!Array.isArray(body.history) || body.history.length > COACH_MAX_HISTORY || !body.history.every(validTurn)) {
    return tr(lang, 'Érvénytelen beszélgetés-előzmény.', 'Invalid conversation history.');
  }
  return null;
}

export function takeCoachSlot(userId, lang) {
  if (coachInFlight.has(userId)) {
    return tr(lang, 'Várd meg az előző válasz végét.', 'Wait for the previous answer to finish.');
  }
  coachInFlight.add(userId);
  return null;
}

export function buildCoachContext(user, today, lang) {
  const workouts = Array.isArray(user.workouts) ? user.workouts : [];
  const checkIns = Array.isArray(user.cycleCheckIns) ? user.cycleCheckIns : [];
  const profile = user.profile || {};
  const todayKey = toLocalDateKey(today);
  const todayCheckIn = checkIns.find(item => item.date === todayKey) || null;
  const progress = getProgressSummary(workouts, today);
  const recommendation = buildRecommendation(user, today, lang);
  const recent = sortWorkoutsNewestFirst(workouts);
  const rating = value => (asNumber(value, 0) >= 1 ? asNumber(value, 0) : null);

  return {
    today: todayKey,
    profile: {
      goal: profile.goal ? vocab(lang, profile.goal) : null,
      experience: profile.experience || null,
      equipment: profile.equipment ? vocab(lang, profile.equipment) : null,
      trainingDaysPerWeek: optionalNumber(profile.trainingDays),
      preferredDurationMinutes: optionalNumber(profile.preferredDuration),
      limitations: profile.limitations || null,
    },
    cycle: recommendation.cycle.day
      ? {
          day: recommendation.cycle.day,
          phase: recommendation.cycle.phase,
          phaseKey: recommendation.cycle.hasCycleData ? recommendation.cycle.phaseKey : 'late',
          isLate: recommendation.cycle.isLate,
          lateDays: recommendation.cycle.lateDays,
          nextPeriodInDays: recommendation.cycle.nextPeriodIn,
        }
      : null,
    todayCheckIn: todayCheckIn
      ? {
          energy: rating(todayCheckIn.energy),
          sleepQuality: rating(todayCheckIn.sleepQuality),
          mood: rating(todayCheckIn.mood),
          soreness: Boolean(todayCheckIn.hasSoreness),
          symptoms: [...(todayCheckIn.symptoms || []), ...(todayCheckIn.pmsSymptoms || [])],
        }
      : null,
    lutealLowEnergyDays: checkIns.filter(
      item => rating(item.energy) !== null && rating(item.energy) <= 2 &&
        getCycleOnDate(user, parseCycleDate(item.date), today).phaseKey === 'luteal',
    ).length,
    recommendation: {
      title: recommendation.title,
      difficulty: recommendation.difficulty,
      durationMinutes: recommendation.duration,
      exercises: recommendation.exercises,
      lowReadiness: recommendation.lowReadiness,
    },
    workouts: {
      total: workouts.length,
      thisWeek: countWorkoutsThisWeek(workouts, today),
      trainedToday: workouts.some(workout => workoutDayKey(workout) === todayKey),
      recent: recent.slice(0, 5).map(workout => ({
        name: workout.workout_name || null,
        date: workoutDayKey(workout),
        durationMinutes: optionalNumber(workout.duration),
        exercises: (Array.isArray(workout.exercises) ? workout.exercises : [])
          .map(exercise => exercise?.exercise_name)
          .filter(Boolean),
      })),
    },
    progress: {
      streakDays: progress.streak,
      xp: progress.xp,
      badges: progress.badges.map(badge => badge.title),
    },
  };
}

export function buildLocalCoachAnswer(message, ctx, lang = 'hu') {
  const t = (hu, en) => tr(lang, hu, en);
  const text = String(message || '').toLowerCase();
  const has = (...words) => words.some(word => text.includes(word));
  const name = t('Szia', 'Hi');
  const rec = ctx.recommendation;
  const recText = t(
    `${rec.title} (${rec.difficulty}, ${rec.durationMinutes} perc)`,
    `${rec.title} (${rec.difficulty}, ${rec.durationMinutes} min)`,
  );
  const cycleText = ctx.cycle
    ? t(`${ctx.cycle.phase}, ${ctx.cycle.day}. nap`, `${ctx.cycle.phase}, day ${ctx.cycle.day}`)
    : t('nincs megadva menstruációs adat', 'no period data entered');
  const last = ctx.workouts.recent[0];
  const unnamed = t('névtelen edzés', 'unnamed workout');
  const workoutMemory = ctx.workouts.trainedToday
    ? t('Ma már rögzítettél edzést.', 'You already logged a workout today.')
    : last
    ? t(`Ma még nincs mentett edzésed; az utolsó: ${last.name || unnamed} (${last.date}).`,
        `No workout saved today yet; your last one: ${last.name || unnamed} (${last.date}).`)
    : t('Még nincs mentett edzésed.', 'You have no saved workouts yet.');

  if (has('rögzítsd', 'nyomtam', 'log:', 'log this') || /\d+\s*x\s*\d+/.test(text)) {
    return t(
      'Ezt edzésnaplóként értelmezem (pl. gyakorlat: fekvenyomás, súly: 80 kg, ismétlés: 8, szettek: 3). Innen nem tudok edzést menteni, és ez az üzenet sem mentett semmit: rögzítsd az Új edzés oldalon, és ott beleszámít a statisztikáidba.',
      'I read this as a workout log (e.g. exercise: bench press, weight: 80 kg, reps: 8, sets: 3). I cannot save workouts from here, and this message saved nothing: log it on the New workout screen so it counts in your stats.',
    );
  }

  if (has('energi', 'fáradt', 'energy', 'tired')) {
    const checkIn = ctx.todayCheckIn;
    const logged = checkIn && (checkIn.energy || checkIn.sleepQuality);
    const facts = logged
      ? t(`A mai check-inedben: energia ${checkIn.energy ?? '–'}/5, alvásminőség ${checkIn.sleepQuality ?? '–'}/5${checkIn.soreness ? ', izomláz' : ''}.`,
          `Today's check-in: energy ${checkIn.energy ?? '–'}/5, sleep quality ${checkIn.sleepQuality ?? '–'}/5${checkIn.soreness ? ', soreness' : ''}.`)
      : t('Ma még nem rögzítettél energiát vagy alvást, ezért a pontos okot nem tudom megmondani.',
          "You haven't logged energy or sleep today, so I can't tell the exact cause.");
    const phaseNote = ['luteal', 'menstrual'].includes(ctx.cycle?.phaseKey)
      ? t(` A ${ctx.cycle.phase.toLowerCase()} sokaknál alacsonyabb energiával jár.`,
          ` Energy is often lower in the ${ctx.cycle.phase.toLowerCase()}.`)
      : '';
    return t(
      `${name}, ${facts}${phaseNote} Gyakori okok: kevés vagy rossz alvás, kevés étel vagy folyadék, stressz, sok egymást követő edzésnap. Mai javaslat: ${recText}.`,
      `${name}, ${facts}${phaseNote} Common causes: short or poor sleep, too little food or fluid, stress, many training days in a row. Today's suggestion: ${recText}.`,
    );
  }

  if (has('menstru', 'ovul', 'pms', 'ciklus', 'cycle', 'period')) {
    const lowEnergy = ctx.lutealLowEnergyDays
      ? t(` A naplóid alapján a luteális fázisban ${ctx.lutealLowEnergyDays} alacsony energiás napod volt, ilyenkor hagyj több pihenőt.`,
          ` Your logs show ${ctx.lutealLowEnergyDays} low-energy day(s) in the luteal phase, so allow more rest then.`)
      : '';
    const missing = ctx.cycle
      ? ''
      : t(' Add meg a profilodban az utolsó menstruáció kezdetét a ciklus-alapú tanácsokhoz.',
          ' Enter the start of your last period in your profile for cycle-based advice.');
    return t(
      `${name}, a ciklusod: ${cycleText}. ${workoutMemory} Mai javaslat: ${recText}.${lowEnergy}${missing} Erős fájdalom, szokatlan vérzés vagy tartós rosszullét esetén pihenj, és kérj szakmai segítséget.`,
      `${name}, your cycle: ${cycleText}. ${workoutMemory} Today's suggestion: ${recText}.${lowEnergy}${missing} With severe pain, unusual bleeding or lasting sickness, rest and seek professional help.`,
    );
  }

  if (has('stagnál', 'lassult', 'fejlőd', 'stall', 'plateau', 'progress')) {
    return t(
      `A stagnálás leggyakoribb oka kevés regeneráció, túl nagy súlylépcső vagy csökkenő heti volumen. Ezen a héten ${ctx.workouts.thisWeek} edzést rögzítettél. Próbálj kisebb súlylépcsőt, stabil technikát és 2-3 perces pihenőt a fő gyakorlatnál.`,
      `The most common causes of a plateau are too little recovery, too big weight jumps or falling weekly volume. You logged ${ctx.workouts.thisWeek} workout(s) this week. Try smaller weight jumps, solid technique and 2-3 minutes of rest on the main lift.`,
    );
  }

  if (has('eddz', 'edzés', 'generálj', 'train', 'workout', 'perc', 'minute')) {
    if (ctx.workouts.trainedToday) {
      return t(
        `${name}, ma már rögzítettél edzést. Mára inkább regenerációt, sétát vagy 10-15 perc mobilitást ajánlok. Ezen a héten ${ctx.workouts.thisWeek} edzésed van.`,
        `${name}, you already logged a workout today. For the rest of today I suggest recovery, a walk or 10-15 minutes of mobility. You have ${ctx.workouts.thisWeek} workout(s) this week.`,
      );
    }
    return t(
      `${name}, a mai javaslatod: ${recText}. Gyakorlatok: ${rec.exercises.join(', ')}. Ciklus: ${cycleText}. Kezdj 5 perc bemelegítéssel; ha fáradt vagy, hagyj 2 ismétlést tartalékban.`,
      `${name}, today's suggestion: ${recText}. Exercises: ${rec.exercises.join(', ')}. Cycle: ${cycleText}. Start with a 5-minute warm-up; if you feel tired, keep 2 reps in reserve.`,
    );
  }

  return t(
    `${name}, itt vagyok coachként. Ciklus: ${cycleText}. Ezen a héten ${ctx.workouts.thisWeek} edzés. ${workoutMemory} Kérdezhetsz a mai edzésről, a ciklusodról vagy az energiádról.`,
    `${name}, I'm here as your coach. Cycle: ${cycleText}. Workouts this week: ${ctx.workouts.thisWeek}. ${workoutMemory} Ask me about today's workout, your cycle or your energy.`,
  );
}

export const FALLBACK_NOTICE = {
  not_configured: [
    'Beépített, szabályalapú válasz: az AI-szolgáltatás nincs beállítva.',
    'Built-in, rule-based answer: the AI service is not configured.',
  ],
  ai_unavailable: [
    'Az AI most nem érhető el, ezért ez egy beépített, szabályalapú válasz.',
    'The AI is unavailable right now, so this is a built-in, rule-based answer.',
  ],
  consent_required: [
    'Beépített, szabályalapú válasz: az AI-coach használatához előbb engedélyezned kell az adatok továbbítását.',
    'Built-in, rule-based answer: to use the AI coach, first allow your data to be shared with it.',
  ],
};

export function fallbackAnswer(message, ctx, lang, reason) {
  return {
    answer: buildLocalCoachAnswer(message, ctx, lang),
    source: 'fallback',
    fallbackReason: reason,
    notice: tr(lang, ...FALLBACK_NOTICE[reason]),
    demo: true,
  };
}

export async function askCoach({ message, history = [], ctx, consent = false }, lang = 'hu') {
  if (!process.env.OPENAI_API_KEY) {
    return fallbackAnswer(message, ctx, lang, 'not_configured');
  }
  if (!consent) {
    return fallbackAnswer(message, ctx, lang, 'consent_required');
  }

  try {
    const response = await fetch(`${OPENAI_BASE_URL}/responses`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        instructions: lang === 'en' ? systemPromptEn : systemPromptHu,
        input: [
          ...history.filter(turn => turn.text.trim()).map(turn => ({ role: turn.role, content: turn.text })),
          {
            role: 'user',
            content: `${message}\n\n${lang === 'en' ? 'User data (JSON)' : 'Felhasználói adatok (JSON)'}:\n${JSON.stringify(ctx)}`,
          },
        ],
        max_output_tokens: 700,
        store: false,
      }),
      signal: AbortSignal.timeout(OPENAI_TIMEOUT_MS),
    });
    const data = await response.json().catch(() => null);
    const answer = getResponseText(data);

    if (!response.ok || !answer) {

      throw new Error(`OpenAI ${response.status}`);
    }

    return { answer, source: 'ai', model: OPENAI_MODEL };
  } catch (error) {
    console.error('AI coach fallback:', error.name === 'TimeoutError' ? 'timeout' : error.message.split(':')[0]);
    return fallbackAnswer(message, ctx, lang, 'ai_unavailable');
  }
}
