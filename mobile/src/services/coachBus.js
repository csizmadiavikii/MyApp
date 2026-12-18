const listeners = new Set();

export function onAskCoach(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function askCoachAbout(question) {
  listeners.forEach(listener => listener(question));
}
