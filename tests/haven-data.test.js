/**
 * @jest-environment jsdom
 */

const fs = require('fs');
const path = require('path');

const havenDataSrc = fs.readFileSync(path.join(__dirname, '..', 'haven-data.js'), 'utf-8');

const globalEval = eval;

function loadHavenData() {
  // localStorage mock
  const store = {};
  jest.spyOn(Storage.prototype, 'getItem').mockImplementation(k => store[k] || null);
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation((k, v) => { store[k] = String(v); });

  // Indirect eval runs in global scope — var declarations land on window
  globalEval(havenDataSrc);
}

/* ── HAVEN_PROPERTIES data ────────────────────────────────── */

describe('HAVEN_PROPERTIES', () => {
  beforeEach(() => loadHavenData());

  test('is a non-empty array', () => {
    expect(Array.isArray(window.HAVEN_PROPERTIES)).toBe(true);
    expect(window.HAVEN_PROPERTIES.length).toBeGreaterThan(0);
  });

  test('every property has required top-level keys', () => {
    window.HAVEN_PROPERTIES.forEach(p => {
      expect(p).toHaveProperty('id');
      expect(p).toHaveProperty('type');
      expect(p).toHaveProperty('deal');
      expect(p).toHaveProperty('priceNum');
      expect(p).toHaveProperty('images');
      expect(p).toHaveProperty('ru');
      expect(p).toHaveProperty('en');
      expect(p).toHaveProperty('es');
    });
  });

  test('every property id is a non-empty string and unique', () => {
    const ids = window.HAVEN_PROPERTIES.map(p => p.id);
    ids.forEach(id => expect(typeof id).toBe('string'));
    ids.forEach(id => expect(id.length).toBeGreaterThan(0));
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('type is either "house" or "apartment"', () => {
    window.HAVEN_PROPERTIES.forEach(p => {
      expect(['house', 'apartment']).toContain(p.type);
    });
  });

  test('deal is either "buy" or "rent"', () => {
    window.HAVEN_PROPERTIES.forEach(p => {
      expect(['buy', 'rent']).toContain(p.deal);
    });
  });

  test('priceNum is a positive number', () => {
    window.HAVEN_PROPERTIES.forEach(p => {
      expect(typeof p.priceNum).toBe('number');
      expect(p.priceNum).toBeGreaterThan(0);
    });
  });

  test('images has exactly 3 URLs', () => {
    window.HAVEN_PROPERTIES.forEach(p => {
      expect(p.images).toHaveLength(3);
      p.images.forEach(url => {
        expect(typeof url).toBe('string');
        expect(url.startsWith('http')).toBe(true);
      });
    });
  });

  test('each locale has required fields', () => {
    const requiredFields = ['badge', 'name', 'loc', 'price', 'desc', 'specs', 'amen', 'det', 'deal', 'agent', 'aRole'];
    window.HAVEN_PROPERTIES.forEach(p => {
      ['ru', 'en', 'es'].forEach(lang => {
        requiredFields.forEach(field => {
          expect(p[lang]).toHaveProperty(field);
        });
      });
    });
  });

  test('specs is always an array of objects with i, v, l', () => {
    window.HAVEN_PROPERTIES.forEach(p => {
      ['ru', 'en', 'es'].forEach(lang => {
        expect(Array.isArray(p[lang].specs)).toBe(true);
        p[lang].specs.forEach(s => {
          expect(s).toHaveProperty('i');
          expect(s).toHaveProperty('v');
          expect(s).toHaveProperty('l');
        });
      });
    });
  });
});

/* ── HAVEN_UI translations ────────────────────────────────── */

describe('HAVEN_UI', () => {
  beforeEach(() => loadHavenData());

  test('has ru, en, es locales', () => {
    expect(window.HAVEN_UI).toHaveProperty('ru');
    expect(window.HAVEN_UI).toHaveProperty('en');
    expect(window.HAVEN_UI).toHaveProperty('es');
  });

  test('all locales have the same keys', () => {
    const ruKeys = Object.keys(window.HAVEN_UI.ru).sort();
    const enKeys = Object.keys(window.HAVEN_UI.en).sort();
    const esKeys = Object.keys(window.HAVEN_UI.es).sort();
    expect(enKeys).toEqual(ruKeys);
    expect(esKeys).toEqual(ruKeys);
  });

  test('no translation value is empty', () => {
    ['ru', 'en', 'es'].forEach(lang => {
      Object.entries(window.HAVEN_UI[lang]).forEach(([key, value]) => {
        expect(typeof value).toBe('string');
        expect(value.length).toBeGreaterThan(0);
      });
    });
  });
});

/* ── havenSetLang ─────────────────────────────────────────── */

describe('havenSetLang', () => {
  beforeEach(() => loadHavenData());

  test('updates window.havenLang', () => {
    window.havenSetLang('en');
    expect(window.havenLang).toBe('en');
  });

  test('persists language to localStorage', () => {
    window.havenSetLang('es');
    expect(localStorage.setItem).toHaveBeenCalledWith('haven_lang', 'es');
  });

  test('defaults to "ru" on first load', () => {
    expect(window.havenLang).toBe('ru');
  });
});

/* ── havenConvertProp ─────────────────────────────────────── */

describe('havenConvertProp', () => {
  beforeEach(() => loadHavenData());

  test('converts minimal admin object with defaults', () => {
    const input = { id: 'test-1' };
    const result = window.havenConvertProp(input);

    expect(result.id).toBe('test-1');
    expect(result.type).toBe('apartment');
    expect(result.deal).toBe('buy');
    expect(result.priceNum).toBe(0);
    expect(result.images).toHaveLength(3);
  });

  test('uses p.name for all locales when locale-specific names are absent', () => {
    const result = window.havenConvertProp({ id: 'x', name: 'Test Villa' });
    expect(result.ru.name).toBe('Test Villa');
    expect(result.en.name).toBe('Test Villa');
    expect(result.es.name).toBe('Test Villa');
  });

  test('prefers locale-specific names when provided', () => {
    const result = window.havenConvertProp({
      id: 'x',
      nameRu: 'Вилла',
      nameEn: 'Villa',
      nameEs: 'Chalet'
    });
    expect(result.ru.name).toBe('Вилла');
    expect(result.en.name).toBe('Villa');
    expect(result.es.name).toBe('Chalet');
  });

  test('sets badge based on deal type', () => {
    const buy = window.havenConvertProp({ id: 'b', deal: 'buy' });
    expect(buy.ru.badge).toBe('Продажа');
    expect(buy.en.badge).toBe('For Sale');
    expect(buy.es.badge).toBe('En Venta');

    const rent = window.havenConvertProp({ id: 'r', deal: 'rent' });
    expect(rent.ru.badge).toBe('Аренда');
    expect(rent.en.badge).toBe('For Rent');
    expect(rent.es.badge).toBe('Alquiler');
  });

  test('sets bc class for rent deal', () => {
    const rent = window.havenConvertProp({ id: 'r', deal: 'rent' });
    expect(rent.ru.bc).toBe('rent');
    expect(rent.en.bc).toBe('rent');

    const buy = window.havenConvertProp({ id: 'b', deal: 'buy' });
    expect(buy.ru.bc).toBe('');
  });

  test('builds correct specs from admin data', () => {
    const result = window.havenConvertProp({
      id: 'x', beds: '3', area: '120', location: 'Torrevieja, Spain', type: 'house'
    });
    expect(result.ru.specs[0].v).toBe('3');
    expect(result.ru.specs[1].v).toBe('120');
    expect(result.ru.specs[2].v).toBe('Torrevieja');
    expect(result.ru.specs[3].v).toBe('Дом');
    expect(result.en.specs[3].v).toBe('House');
    expect(result.es.specs[3].v).toBe('Casa');
  });

  test('uses fallback dash when fields are missing', () => {
    const result = window.havenConvertProp({ id: 'x' });
    expect(result.ru.specs[0].v).toBe('—');
    expect(result.ru.specs[1].v).toBe('—');
    expect(result.ru.loc).toBe('—');
  });

  test('generates default details table when detailsRu is absent', () => {
    const result = window.havenConvertProp({ id: 'x', type: 'apartment', deal: 'buy' });
    expect(result.ru.det.length).toBe(6);
    expect(result.ru.det[0][0]).toBe('Тип');
    expect(result.ru.det[0][1]).toBe('Квартира');
    expect(result.en.det[0][1]).toBe('Apartment');
    expect(result.es.det[0][1]).toBe('Apartamento');
  });

  test('uses custom details when provided', () => {
    const customDet = [['Custom', 'Value']];
    const result = window.havenConvertProp({ id: 'x', detailsRu: customDet });
    expect(result.ru.det).toEqual(customDet);
  });

  test('uses imgBase64 when available', () => {
    const result = window.havenConvertProp({ id: 'x', imgBase64: 'data:image/png;base64,abc' });
    result.images.forEach(img => {
      expect(img).toBe('data:image/png;base64,abc');
    });
  });

  test('uses p.img fallback over default unsplash images', () => {
    const result = window.havenConvertProp({ id: 'x', img: 'https://example.com/photo.jpg' });
    result.images.forEach(img => {
      expect(img).toBe('https://example.com/photo.jpg');
    });
  });

  test('uses amenities arrays when provided', () => {
    const result = window.havenConvertProp({
      id: 'x',
      amenities: ['Pool', 'Gym'],
      amenitiesEn: ['Swimming pool'],
      amenitiesEs: ['Piscina']
    });
    expect(result.ru.amen).toEqual(['Pool', 'Gym']);
    expect(result.en.amen).toEqual(['Swimming pool']);
    expect(result.es.amen).toEqual(['Piscina']);
  });

  test('house type label for each locale', () => {
    const h = window.havenConvertProp({ id: 'h', type: 'house', deal: 'buy' });
    expect(h.ru.det[0][1]).toBe('Дом / Вилла');
    expect(h.en.det[0][1]).toBe('House / Villa');
    expect(h.es.det[0][1]).toBe('Casa / Villa');
  });
});

/* ── havenLoadFirebaseProps ────────────────────────────────── */

describe('havenLoadFirebaseProps', () => {
  beforeEach(() => loadHavenData());

  test('calls callback with empty array when firebase is undefined', done => {
    delete window.firebase;
    window.havenLoadFirebaseProps(result => {
      expect(result).toEqual([]);
      done();
    });
  });

  test('calls callback with empty array when FIREBASE_CONFIG is missing', done => {
    window.firebase = {};
    delete window.FIREBASE_CONFIG;
    window.havenLoadFirebaseProps(result => {
      expect(result).toEqual([]);
      done();
    });
  });

  test('calls callback with empty array when apiKey is placeholder', done => {
    window.firebase = {};
    window.FIREBASE_CONFIG = { apiKey: 'ВСТАВЬ_СЮДА' };
    window.havenLoadFirebaseProps(result => {
      expect(result).toEqual([]);
      done();
    });
  });

  test('calls callback with empty array when apiKey is falsy', done => {
    window.firebase = {};
    window.FIREBASE_CONFIG = { apiKey: '' };
    window.havenLoadFirebaseProps(result => {
      expect(result).toEqual([]);
      done();
    });
  });

  test('filters out sold properties from firebase', done => {
    const mockSnapshot = {
      val: () => ({
        p1: { id: 'p1', name: 'Active', sold: false },
        p2: { id: 'p2', name: 'Sold', sold: true },
        p3: { id: 'p3', name: 'Also Active' }
      })
    };

    window.firebase = {
      apps: [],
      initializeApp: jest.fn(),
      database: () => ({
        ref: () => ({
          once: (event, success) => success(mockSnapshot)
        })
      })
    };
    window.FIREBASE_CONFIG = { apiKey: 'real-key' };

    window.havenLoadFirebaseProps(result => {
      expect(result).toHaveLength(2);
      expect(result.map(p => p.id)).toEqual(['p1', 'p3']);
      done();
    });
  });

  test('calls callback with empty array on firebase read error', done => {
    window.firebase = {
      apps: [],
      initializeApp: jest.fn(),
      database: () => ({
        ref: () => ({
          once: (event, success, error) => error(new Error('read failed'))
        })
      })
    };
    window.FIREBASE_CONFIG = { apiKey: 'real-key' };

    window.havenLoadFirebaseProps(result => {
      expect(result).toEqual([]);
      done();
    });
  });

  test('does not re-initialize firebase when apps already exist', done => {
    const initSpy = jest.fn();
    const mockSnapshot = { val: () => ({}) };
    window.firebase = {
      apps: [{}],
      initializeApp: initSpy,
      database: () => ({
        ref: () => ({
          once: (event, success) => success(mockSnapshot)
        })
      })
    };
    window.FIREBASE_CONFIG = { apiKey: 'real-key' };

    window.havenLoadFirebaseProps(result => {
      expect(initSpy).not.toHaveBeenCalled();
      expect(result).toEqual([]);
      done();
    });
  });

  test('calls callback with empty array when initializeApp throws', done => {
    window.firebase = {
      apps: [],
      initializeApp: () => { throw new Error('init failed'); }
    };
    window.FIREBASE_CONFIG = { apiKey: 'real-key' };

    window.havenLoadFirebaseProps(result => {
      expect(result).toEqual([]);
      done();
    });
  });
});

/* ── havenOpenProperty / havenCloseOverlay ─────────────────── */

describe('overlay management', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    loadHavenData();
    // havenInjectOverlay is called from HTML pages; call it explicitly
    havenInjectOverlay();
  });

  test('havenInjectOverlay creates the overlay element', () => {
    const overlay = document.getElementById('haven-overlay');
    expect(overlay).not.toBeNull();
  });

  test('havenOpenProperty fills overlay with property data', () => {
    const firstProp = window.HAVEN_PROPERTIES[0];
    window.havenLang = 'en';
    window.havenOpenProperty(firstProp.id);

    const overlay = document.getElementById('haven-overlay');
    expect(overlay.classList.contains('active')).toBe(true);

    expect(document.getElementById('hov-title').textContent).toBe(firstProp.en.name);
    expect(document.getElementById('hov-price').textContent).toBe(firstProp.en.price);
    expect(document.getElementById('hov-desc').textContent).toBe(firstProp.en.desc);
    expect(document.body.style.overflow).toBe('hidden');
  });

  test('havenOpenProperty with ru locale', () => {
    const firstProp = window.HAVEN_PROPERTIES[0];
    window.havenLang = 'ru';
    window.havenOpenProperty(firstProp.id);

    expect(document.getElementById('hov-title').textContent).toBe(firstProp.ru.name);
    expect(document.getElementById('hov-badge').textContent).toBe(firstProp.ru.badge);
  });

  test('havenOpenProperty does nothing for unknown id', () => {
    window.havenOpenProperty('nonexistent-id');
    const overlay = document.getElementById('haven-overlay');
    expect(overlay.classList.contains('active')).toBe(false);
  });

  test('havenCloseOverlay removes active class and restores overflow', () => {
    const firstProp = window.HAVEN_PROPERTIES[0];
    window.havenOpenProperty(firstProp.id);
    window.havenCloseOverlay();

    const overlay = document.getElementById('haven-overlay');
    expect(overlay.classList.contains('active')).toBe(false);
    expect(document.body.style.overflow).toBe('');
  });

  test('back button triggers close', () => {
    const firstProp = window.HAVEN_PROPERTIES[0];
    window.havenOpenProperty(firstProp.id);

    const backBtn = document.getElementById('hov-back-btn');
    backBtn.click();

    const overlay = document.getElementById('haven-overlay');
    expect(overlay.classList.contains('active')).toBe(false);
  });

  test('havenOpenProperty populates images', () => {
    const firstProp = window.HAVEN_PROPERTIES[0];
    window.havenOpenProperty(firstProp.id);

    expect(document.getElementById('hov-img0').src).toBe(firstProp.images[0]);
    expect(document.getElementById('hov-img1').src).toBe(firstProp.images[1]);
    expect(document.getElementById('hov-img2').src).toBe(firstProp.images[2]);
  });

  test('havenOpenProperty populates specs', () => {
    const firstProp = window.HAVEN_PROPERTIES[0];
    window.havenLang = 'en';
    window.havenOpenProperty(firstProp.id);

    const specs = document.getElementById('hov-specs');
    expect(specs.children.length).toBe(firstProp.en.specs.length);
  });

  test('havenOpenProperty populates amenities', () => {
    const firstProp = window.HAVEN_PROPERTIES[0];
    window.havenLang = 'en';
    window.havenOpenProperty(firstProp.id);

    const amen = document.getElementById('hov-amen');
    expect(amen.children.length).toBe(firstProp.en.amen.length);
  });

  test('havenOpenProperty populates details table', () => {
    const firstProp = window.HAVEN_PROPERTIES[0];
    window.havenLang = 'en';
    window.havenOpenProperty(firstProp.id);

    const tbl = document.getElementById('hov-tbl');
    expect(tbl.rows.length).toBe(firstProp.en.det.length);
  });

  test('havenOpenProperty sets agent info', () => {
    const firstProp = window.HAVEN_PROPERTIES[0];
    window.havenLang = 'en';
    window.havenOpenProperty(firstProp.id);

    expect(document.getElementById('hov-aname').textContent).toBe(firstProp.en.agent);
    expect(document.getElementById('hov-arole').textContent).toBe(firstProp.en.aRole);
  });

  test('havenOpenProperty sets rent badge class', () => {
    const rentProp = window.HAVEN_PROPERTIES.find(p => p.deal === 'rent');
    if (!rentProp) return;
    window.havenLang = 'en';
    window.havenOpenProperty(rentProp.id);

    const badge = document.getElementById('hov-badge');
    expect(badge.classList.contains('rent')).toBe(true);
  });

  test('overlay scrolls to top on open', () => {
    const firstProp = window.HAVEN_PROPERTIES[0];
    const overlay = document.getElementById('haven-overlay');
    overlay.scrollTop = 500;
    window.havenOpenProperty(firstProp.id);
    expect(overlay.scrollTop).toBe(0);
  });
});

/* ── Language persistence (DOMContentLoaded handler) ──────── */

describe('language persistence', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    document.body.innerHTML = '';
  });

  afterEach(() => {
    jest.useRealTimers();
    delete window.applyLang;
  });

  test('restores saved language on DOMContentLoaded', () => {
    const store = { haven_lang: 'en' };
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(k => store[k] || null);
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation((k, v) => { store[k] = String(v); });

    window.applyLang = jest.fn();

    globalEval(havenDataSrc);

    document.dispatchEvent(new Event('DOMContentLoaded'));

    jest.runAllTimers();
    expect(window.applyLang).toHaveBeenCalledWith('en');
  });

  test('does not call applyLang when saved lang is ru', () => {
    const store = { haven_lang: 'ru' };
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(k => store[k] || null);
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation((k, v) => { store[k] = String(v); });

    window.applyLang = jest.fn();

    globalEval(havenDataSrc);

    document.dispatchEvent(new Event('DOMContentLoaded'));

    jest.runAllTimers();
    expect(window.applyLang).not.toHaveBeenCalled();
  });
});
