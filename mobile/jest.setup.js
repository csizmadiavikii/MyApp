jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest'),
);

jest.mock('react-native-keychain', () => {
  const DEFAULT_SERVICE = '__default__';
  const entries = new Map();
  const serviceOf = options => options?.service || DEFAULT_SERVICE;
  return {
    ACCESSIBLE: { WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'AccessibleWhenUnlockedThisDeviceOnly' },
    setGenericPassword: jest.fn(async (username, password, options) => {
      entries.set(serviceOf(options), { username, password, service: serviceOf(options) });
      return true;
    }),
    getGenericPassword: jest.fn(async options => entries.get(serviceOf(options)) || false),
    resetGenericPassword: jest.fn(async options => entries.delete(serviceOf(options))),
    __reset: () => entries.clear(),
  };
});
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(async () => ({ didCancel: true })),
}));

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

globalThis.fetch = () =>
  Promise.reject(new Error('Real network is disabled in tests; mock fetch instead.'));
