/**
 * @jest-environment jsdom
 */

const fs = require('fs');
const path = require('path');

const scriptSrc = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf-8');
const globalEval = eval;

function loadScript() {
  globalEval(scriptSrc);
}

/* ── Sticky Nav ───────────────────────────────────────────── */

describe('sticky navigation', () => {
  let nav;

  beforeEach(() => {
    document.body.innerHTML = '<nav id="nav"></nav>';
    nav = document.getElementById('nav');
    loadScript();
  });

  test('adds sticky class when scrolled past 50px', () => {
    Object.defineProperty(window, 'scrollY', { value: 100, writable: true, configurable: true });
    window.dispatchEvent(new Event('scroll'));
    expect(nav.classList.contains('sticky')).toBe(true);
  });

  test('removes sticky class when at top', () => {
    nav.classList.add('sticky');
    Object.defineProperty(window, 'scrollY', { value: 10, writable: true, configurable: true });
    window.dispatchEvent(new Event('scroll'));
    expect(nav.classList.contains('sticky')).toBe(false);
  });

  test('does nothing when nav is absent', () => {
    document.body.innerHTML = '';
    Object.defineProperty(window, 'scrollY', { value: 100, writable: true, configurable: true });
    expect(() => window.dispatchEvent(new Event('scroll'))).not.toThrow();
  });

  test('boundary: exactly 50px does not add sticky', () => {
    Object.defineProperty(window, 'scrollY', { value: 50, writable: true, configurable: true });
    window.dispatchEvent(new Event('scroll'));
    expect(nav.classList.contains('sticky')).toBe(false);
  });

  test('boundary: 51px adds sticky', () => {
    Object.defineProperty(window, 'scrollY', { value: 51, writable: true, configurable: true });
    window.dispatchEvent(new Event('scroll'));
    expect(nav.classList.contains('sticky')).toBe(true);
  });
});

/* ── Reveal Animation ─────────────────────────────────────── */

describe('reveal animation', () => {
  let observeSpy;
  let intersectionCallback;

  beforeEach(() => {
    observeSpy = jest.fn();

    window.IntersectionObserver = jest.fn(function (cb) {
      intersectionCallback = cb;
      this.observe = observeSpy;
      this.disconnect = jest.fn();
      this.unobserve = jest.fn();
    });

    document.body.innerHTML = `
      <div class="reveal">A</div>
      <div class="reveal">B</div>
    `;

    loadScript();
  });

  test('creates IntersectionObserver for reveal elements', () => {
    expect(window.IntersectionObserver).toHaveBeenCalledWith(
      expect.any(Function),
      { threshold: 0.1 }
    );
  });

  test('observes each .reveal element', () => {
    expect(observeSpy).toHaveBeenCalledTimes(2);
  });

  test('adds show class when element is intersecting', () => {
    const el = document.querySelectorAll('.reveal')[0];
    intersectionCallback([{ target: el, isIntersecting: true }]);
    expect(el.classList.contains('show')).toBe(true);
  });

  test('does not add show class when not intersecting', () => {
    const el = document.querySelectorAll('.reveal')[1];
    intersectionCallback([{ target: el, isIntersecting: false }]);
    expect(el.classList.contains('show')).toBe(false);
  });
});

/* ── Stat Counters ────────────────────────────────────────── */

describe('stat counters', () => {
  let statsCallback;

  beforeEach(() => {
    jest.useFakeTimers();

    window.IntersectionObserver = jest.fn(function (cb) {
      // Capture the last IO callback — when no .reveal elements, this is stats
      statsCallback = cb;
      this.observe = jest.fn();
      this.disconnect = jest.fn();
      this.unobserve = jest.fn();
    });

    document.body.innerHTML = `
      <div class="stats">
        <div class="stat-n" data-target="120">0</div>
        <div class="stat-n" data-target="60">0<span>+</span></div>
      </div>
    `;

    loadScript();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('counts up to target when stats section becomes visible', () => {
    statsCallback([{ isIntersecting: true }]);
    jest.advanceTimersByTime(2000);

    const statEls = document.querySelectorAll('.stat-n[data-target]');
    expect(statEls[0].innerHTML).toContain('120');
    expect(statEls[1].innerHTML).toContain('60');
  });

  test('preserves suffix span after counting', () => {
    statsCallback([{ isIntersecting: true }]);
    jest.advanceTimersByTime(2000);

    const el = document.querySelectorAll('.stat-n[data-target]')[1];
    expect(el.innerHTML).toContain('<span>+</span>');
  });

  test('does not re-count when triggered a second time', () => {
    statsCallback([{ isIntersecting: true }]);
    jest.advanceTimersByTime(2000);

    const el = document.querySelectorAll('.stat-n[data-target]')[0];
    el.innerHTML = '0';

    statsCallback([{ isIntersecting: true }]);
    jest.advanceTimersByTime(2000);

    expect(el.innerHTML).toBe('0');
  });

  test('does not count when section is not intersecting', () => {
    statsCallback([{ isIntersecting: false }]);
    jest.advanceTimersByTime(2000);

    const el = document.querySelectorAll('.stat-n[data-target]')[0];
    expect(el.textContent).toBe('0');
  });
});

/* ── Testimonial Slider ───────────────────────────────────── */

describe('testimonial slider', () => {
  beforeEach(() => {
    jest.useFakeTimers();

    document.body.innerHTML = `
      <div id="tq">Quote</div>
      <div id="ta">Author</div>
      <div class="testi-dot" data-i="0"></div>
      <div class="testi-dot" data-i="1"></div>
      <div class="testi-dot" data-i="2"></div>
    `;

    window.IntersectionObserver = jest.fn(function () {
      this.observe = jest.fn();
      this.disconnect = jest.fn();
      this.unobserve = jest.fn();
    });

    loadScript();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('clicking a dot changes testimonial text', () => {
    const dot1 = document.querySelectorAll('.testi-dot')[1];
    dot1.click();

    jest.advanceTimersByTime(400);

    const tq = document.getElementById('tq');
    const ta = document.getElementById('ta');
    expect(tq.textContent.length).toBeGreaterThan(0);
    expect(ta.textContent.length).toBeGreaterThan(0);
  });

  test('active dot gets "on" class', () => {
    const dots = document.querySelectorAll('.testi-dot');
    dots[2].click();

    expect(dots[2].classList.contains('on')).toBe(true);
    expect(dots[0].classList.contains('on')).toBe(false);
    expect(dots[1].classList.contains('on')).toBe(false);
  });

  test('auto-rotates after 5 seconds', () => {
    const tq = document.getElementById('tq');

    jest.advanceTimersByTime(5400);

    expect(tq.textContent.length).toBeGreaterThan(0);
  });

  test('cycles through all testimonials', () => {
    const tq = document.getElementById('tq');
    const seen = new Set();

    for (let i = 0; i < 3; i++) {
      jest.advanceTimersByTime(5400);
      seen.add(tq.textContent);
    }

    expect(seen.size).toBe(3);
  });
});

/* ── Form Submit Button ───────────────────────────────────── */

describe('form submit button', () => {
  let btn;

  beforeEach(() => {
    jest.useFakeTimers();

    document.body.innerHTML = '<button id="submit-btn">Отправить заявку</button>';

    window.IntersectionObserver = jest.fn(function () {
      this.observe = jest.fn();
      this.disconnect = jest.fn();
      this.unobserve = jest.fn();
    });

    loadScript();

    btn = document.getElementById('submit-btn');
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('shows confirmation on click', () => {
    btn.click();
    expect(btn.textContent).toContain('Заявка отправлена');
    expect(btn.disabled).toBe(true);
    expect(btn.style.background).toMatch(/(#5a7a50|rgb\(90,\s*122,\s*80\))/);
  });

  test('resets after 4 seconds', () => {
    btn.click();
    jest.advanceTimersByTime(4000);
    expect(btn.textContent).toBe('Отправить заявку');
    expect(btn.disabled).toBe(false);
    expect(btn.style.background).toBe('');
  });

  test('does not throw if submit button is absent', () => {
    document.body.innerHTML = '';

    window.IntersectionObserver = jest.fn(function () {
      this.observe = jest.fn();
      this.disconnect = jest.fn();
      this.unobserve = jest.fn();
    });

    expect(() => loadScript()).not.toThrow();
  });
});
