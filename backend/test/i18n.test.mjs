import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { vocab } from '../i18n.js';

const plans = JSON.parse(readFileSync(new URL('../../shared/workoutPlans.json', import.meta.url), 'utf8'));
const appCatalog = readFileSync(new URL('../../mobile/src/i18n/locales/en/catalog.js', import.meta.url), 'utf8');

test('every plan exercise has the app catalog\'s English name', () => {
  for (const exercise of plans.exercises) {
    const english = vocab('en', exercise.name);
    const appName = appCatalog.match(new RegExp(`\\n\\s+${exercise.id}: '([^']+)'`))?.[1];
    assert.ok(appName, `${exercise.id} is in the app catalog`);
    assert.equal(english, appName, `${exercise.id} (${exercise.name})`);
  }
});
