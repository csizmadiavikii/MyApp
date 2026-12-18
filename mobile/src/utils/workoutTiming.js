export const MAX_CROSS_MIDNIGHT_MINUTES = 6 * 60;

function atDate(date, time) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    time.getHours(),
    time.getMinutes(),
  );
}

export function getWorkoutTiming(date, startTime, endTime) {
  const start = atDate(date, startTime);
  let end = atDate(date, endTime);
  let crossesMidnight = false;

  if (end < start) {
    end = new Date(end);
    end.setDate(end.getDate() + 1);
    crossesMidnight = true;
  }

  const minutes = Math.round((end - start) / 60000);
  const valid = !crossesMidnight || minutes <= MAX_CROSS_MIDNIGHT_MINUTES;

  return { start, end, minutes: valid ? minutes : 0, crossesMidnight, valid };
}
