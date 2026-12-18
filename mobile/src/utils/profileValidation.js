import { PROFILE_RANGES } from '../../../shared/rules';
import { daysBetween } from '../../../shared/dates';
import { parseCycleDate } from '../../../shared/cycleInfo';

const DATE_FIELDS = ['lastPeriodStart', 'lastPeriodEnd'];

function isEmpty(value) {
  return value === undefined || value === null || String(value).trim() === '';
}

function toNumber(value) {
  return Number(String(value).trim().replace(',', '.'));
}

export function validateProfileInput(fields, labels = {}, today = new Date()) {
  for (const [field, range] of Object.entries(PROFILE_RANGES)) {
    if (!(field in fields) || isEmpty(fields[field])) continue;
    const value = toNumber(fields[field]);
    const ok = Number.isFinite(value) && value >= range.min && value <= range.max && (!range.whole || Number.isInteger(value));
    if (!ok) {
      return {
        field,
        key: range.whole ? 'common.validation.wholeRange' : 'common.validation.range',
        params: { field: labels[field] || field, min: range.min, max: range.max },
      };
    }
  }

  const dates = {};
  for (const field of DATE_FIELDS) {
    if (!(field in fields) || isEmpty(fields[field])) continue;
    const date = parseCycleDate(fields[field]);
    if (!date) return { field, key: 'common.validation.date', params: { field: labels[field] || field } };
    if (daysBetween(today, date) > 0) {
      return { field, key: 'common.validation.futureDate', params: { field: labels[field] || field } };
    }
    dates[field] = date;
  }
  if (dates.lastPeriodStart && dates.lastPeriodEnd && daysBetween(dates.lastPeriodStart, dates.lastPeriodEnd) < 0) {
    return { field: 'lastPeriodEnd', key: 'common.validation.endBeforeStart', params: {} };
  }
  return null;
}
