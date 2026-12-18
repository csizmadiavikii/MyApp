module.exports = {
  root: true,
  extends: '@react-native',

  env: { es2020: true },
  overrides: [
    {
      files: ['testUtils/**/*.js', 'jest.setup.js', 'jest.afterEnv.js'],
      env: { jest: true },
    },
  ],
};
