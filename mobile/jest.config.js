module.exports = {
  preset: '@react-native/jest-preset',

  testPathIgnorePatterns: ['/node_modules/', '/\\._'],
  modulePathIgnorePatterns: ['/\\._'],

  modulePaths: ['<rootDir>/node_modules'],
  testTimeout: 20000,
  globalSetup: './jest.globalSetup.js',
  setupFiles: ['./jest.setup.js'],
  setupFilesAfterEnv: ['./jest.afterEnv.js'],

  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native[^/]*|@react-native(-community)?|@react-native-async-storage|@react-navigation)/)',
  ],
};
