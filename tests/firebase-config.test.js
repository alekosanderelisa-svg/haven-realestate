/**
 * @jest-environment jsdom
 */

const fs = require('fs');
const path = require('path');

const configSrc = fs.readFileSync(path.join(__dirname, '..', 'firebase-config.js'), 'utf-8');
const globalEval = eval;

function loadConfig() {
  globalEval(configSrc);
}

describe('FIREBASE_CONFIG', () => {
  beforeEach(() => {
    delete window.FIREBASE_CONFIG;
    loadConfig();
  });

  test('exports a config object', () => {
    expect(window.FIREBASE_CONFIG).toBeDefined();
    expect(typeof window.FIREBASE_CONFIG).toBe('object');
  });

  test('has all required Firebase keys', () => {
    const requiredKeys = [
      'apiKey',
      'authDomain',
      'databaseURL',
      'projectId',
      'storageBucket',
      'messagingSenderId',
      'appId'
    ];

    requiredKeys.forEach(key => {
      expect(window.FIREBASE_CONFIG).toHaveProperty(key);
    });
  });

  test('all config values are non-empty strings', () => {
    Object.entries(window.FIREBASE_CONFIG).forEach(([key, value]) => {
      expect(typeof value).toBe('string');
      expect(value.length).toBeGreaterThan(0);
    });
  });

  test('databaseURL is a valid https URL', () => {
    expect(window.FIREBASE_CONFIG.databaseURL).toMatch(/^https:\/\//);
  });

  test('authDomain follows expected pattern', () => {
    expect(window.FIREBASE_CONFIG.authDomain).toMatch(/\.firebaseapp\.com$/);
  });

  test('apiKey is not the placeholder value', () => {
    expect(window.FIREBASE_CONFIG.apiKey).not.toBe('ВСТАВЬ_СЮДА');
  });

  test('projectId matches authDomain prefix', () => {
    const prefix = window.FIREBASE_CONFIG.authDomain.replace('.firebaseapp.com', '');
    expect(window.FIREBASE_CONFIG.projectId).toBe(prefix);
  });
});
