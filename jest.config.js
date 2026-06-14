module.exports = {
  testEnvironment: 'jsdom',
  testMatch: ['**/tests/**/*.test.js'],
  collectCoverageFrom: [
    'haven-data.js',
    'script.js',
    'firebase-config.js'
  ]
};
