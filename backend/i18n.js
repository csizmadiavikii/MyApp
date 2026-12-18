export function getRequestLang(req) {
  const header = String(req?.headers?.['accept-language'] || '').trim().toLowerCase();
  return header.startsWith('en') ? 'en' : 'hu';
}

export function tr(lang, hu, en) {
  return lang === 'en' ? en : hu;
}

const VOCABULARY = {

  'Felsőtest fókuszú erősítés': 'Upper-body strength',
  'Metabolikus teljes test': 'Metabolic full body',
  'Erő fókuszú alapgyakorlatok': 'Strength-focused compound lifts',
  'Hipertrofia felsőtest + core': 'Hypertrophy upper body + core',
  'Teljes testes alapozó edzés': 'Full-body foundation workout',
  'Regeneráló mobilitás és séta': 'Recovery mobility and walk',
  'Kímélő teljes test': 'Gentle full body',
  'Technikás erősítés mérsékelt tempóban': 'Technique-focused strength, moderate pace',
  'Follikuláris erőépítő edzés': 'Follicular strength builder',
  'Stabil erőnap, rekord nélkül': 'Steady strength day, no PR attempts',
  'Ovulációs erőnap': 'Ovulation strength day',
  'Luteális kontroll + mobilitás': 'Luteal control + mobility',
  'Közepes intenzitású kontroll edzés': 'Moderate-intensity control workout',
  'Könnyű teljes test + mobilitás': 'Light full body + mobility',
  'Teljes testes erősítés': 'Full-body strength',

  'Könnyű': 'Easy',
  'Közepes': 'Moderate',
  'Közepes+': 'Moderate+',
  'Haladó': 'Advanced',
  'Nehéz': 'Hard',
  'Könnyű-közepes': 'Easy–moderate',

  'lábkímélő felsőtest': 'upper body, sparing the legs',
  'kalóriaégetés': 'calorie burn',
  'progresszív túlterhelés': 'progressive overload',
  'izomnövelés': 'muscle growth',
  'egyenletes terhelés': 'steady load',
  'ciklusbarát regeneráció': 'cycle-friendly recovery',
  'emelkedő energia és progresszió': 'rising energy and progression',
  'stabil terhelés': 'steady load',
  'magas intenzitás': 'high intensity',
  'stabil terhelés és regeneráció': 'steady load and recovery',
  'regeneráció': 'recovery',

  'Fekvenyomás': 'Bench press',

  'Csípőemelés': 'Hip thrust',
  'Glute bridge': 'Glute bridge',
  'Lehúzás mellhez': 'Lat pulldown',
  'Mellnyomó gép': 'Chest press machine',
  'Ülő evezés gépen': 'Seated cable row',
  'Lábtoló gép': 'Leg press',
  'Bicepsz': 'Biceps curl',
  'Tricepsz': 'Triceps extension',
  'Burpee': 'Burpee',
  'Evezés': 'Row',

  'Evezés döntött törzzsel': 'Bent-over row',
  'Kitörés kézisúlyzóval': 'Dumbbell lunge',
  'Román felhúzás': 'Romanian deadlift',
  'Mobilitás flow': 'Mobility flow',
  'Vállból nyomás': 'Shoulder press',
  'Oldalemelés': 'Lateral raise',
  'Bicepsz hajlítás': 'Biceps curl',
  'Goblet squat': 'Goblet squat',
  'Mountain climber': 'Mountain climber',
  'Burpee light': 'Burpee (light)',
  'Guggolás': 'Squat',
  'Felhúzás': 'Deadlift',
  'Húzódzkodás': 'Pull-up',
  'Tárogatás': 'Chest fly',
  'Tricepsz nyújtás': 'Triceps extension',
  'Plank': 'Plank',
  'Fekvőtámasz': 'Push-up',
  'Kitörés': 'Lunge',
  'Séta': 'Walk',
  'Csípőmobilizálás': 'Hip mobility',
  'Dead bug': 'Dead bug',
  'Bird dog': 'Bird dog',
  'Oldalsó plank': 'Side plank',
  'Könnyű guggolás': 'Light squat',
  'Hip thrust': 'Hip thrust',
  'Mobilitás': 'Mobility',

  'Általános erőnlét': 'General fitness',
  'Fogyás': 'Weight loss',
  'Erőnövelés': 'Strength',
  'Izomnövelés': 'Muscle gain',
  'Saját testsúly': 'Bodyweight',
  'Bármilyen eszköz': 'Any equipment',

  'Nincs megadva': 'Not set',
  'Menstruációs fázis': 'Menstrual phase',
  'Ovuláció': 'Ovulation',
  'Follikuláris fázis': 'Follicular phase',
  'Luteális fázis': 'Luteal phase',
  'Késik a menstruáció': 'Period is late',
  'Erősítsd meg a menstruáció kezdetét; addig közepes vagy könnyű intenzitás.':
    'Confirm when your period starts; until then, moderate or light intensity.',
  'rendszeres étkezés, elég folyadék': 'regular meals, enough fluids',

  'Add meg az utolsó menstruáció kezdetét a pontos ciklus-alapú ajánláshoz.':
    'Enter the start of your last period for an accurate cycle-based recommendation.',
  'A táplálkozási tippek a ciklusfázis alapján jelennek meg.':
    'Nutrition tips appear based on your cycle phase.',
  'séta, jóga, mobilitás vagy könnyű súlyzós edzés': 'walking, yoga, mobility or light weight training',
  'vasban gazdag ételek, folyadékbevitel': 'iron-rich foods, hydration',
  'erőfejlesztés, intenzívebb edzés vagy alsótest': 'strength work, more intense training or lower body',
  'fehérje, minőségi szénhidrát, folyadék': 'protein, quality carbs, fluids',
  'erősítő edzés, HIIT vagy új PR kísérlet': 'strength training, HIIT or a new PR attempt',
  'magasabb szénhidrát-tolerancia, edzés körüli energia': 'higher carb tolerance, energy around training',
  'közepes intenzitás, több regeneráció': 'moderate intensity, more recovery',
  'több fehérje, magnézium, rost': 'more protein, magnesium, fibre',
  'A becsült menstruáció időpontja elmúlt. Megérkezett a menstruációd?':
    'Your estimated period date has passed. Has your period started?',
  'Hamarosan várható a menstruációd. Megérkezett már?': 'Your period is due soon. Has it started?',
};

export function localizeCycle(cycle, lang) {
  if (lang !== 'en' || !cycle) return cycle;
  return {
    ...cycle,
    phase: vocab(lang, cycle.phase),
    workout: vocab(lang, cycle.workout),
    nutrition: vocab(lang, cycle.nutrition),
    ...(cycle.periodPrompt && {
      periodPrompt: { ...cycle.periodPrompt, text: vocab(lang, cycle.periodPrompt.text) },
    }),
  };
}

export function vocab(lang, hu) {
  return lang === 'en' && VOCABULARY[hu] ? VOCABULARY[hu] : hu;
}
