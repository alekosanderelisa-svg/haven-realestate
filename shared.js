/* ============================================================
   HAVEN — shared.js
   Common utilities extracted from duplicated inline <script>
   blocks across apartments.html, houses.html, and index.html
   ============================================================ */

/* ── Language Switcher ── */
function initLangSwitcher(applyLangFn) {
  document.querySelectorAll('.lang-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      applyLangFn(btn.getAttribute('data-set-lang'));
    });
  });
}

function syncLangButtons(lang) {
  document.querySelectorAll('.lang-btn').forEach(function(b) {
    b.classList.toggle('active', b.getAttribute('data-set-lang') === lang);
  });
}

/* ── Mobile (Burger) Menu ── */
function initMobileMenu(applyLangFn) {
  var burger = document.getElementById('burger');
  var mob = document.getElementById('mobile-menu');
  var mobClose = document.getElementById('mob-close');
  if (!burger || !mob) return;

  function openMob() {
    mob.classList.add('open');
    burger.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeMob() {
    mob.classList.remove('open');
    burger.classList.remove('open');
    document.body.style.overflow = '';
  }

  burger.addEventListener('click', function() {
    mob.classList.contains('open') ? closeMob() : openMob();
  });
  if (mobClose) {
    mobClose.addEventListener('click', closeMob);
  }

  document.querySelectorAll('[data-mob-lang]').forEach(function(btn) {
    btn.addEventListener('click', function() {
      var l = btn.getAttribute('data-mob-lang');
      applyLangFn(l);
      document.querySelectorAll('[data-mob-lang]').forEach(function(b) {
        b.classList.toggle('active', b.getAttribute('data-mob-lang') === l);
      });
      closeMob();
    });
  });
}

/* ── Filter Buttons ── */
function initFilterButtons(onFilterChange) {
  var currentFilter = 'all';
  document.querySelectorAll('.filter-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.filter-btn').forEach(function(b) {
        b.classList.remove('active');
      });
      btn.classList.add('active');
      currentFilter = btn.getAttribute('data-filter');
      onFilterChange(currentFilter);
    });
  });
  return { getFilter: function() { return currentFilter; } };
}

/* ── Price Slider ── */
function initPriceSlider(sliderId, maxThreshold, getLangFn, getUIFn, renderFn) {
  var slider = document.getElementById(sliderId);
  if (!slider) return null;

  function updateDisplay() {
    var v = parseInt(slider.value);
    var t = getUIFn(getLangFn());
    var el = document.getElementById('f-price-val');
    if (el) {
      el.textContent = v >= maxThreshold ? t.any : '€ ' + v.toLocaleString('de-DE');
    }
    renderFn();
  }

  slider.addEventListener('input', updateDisplay);
  return slider;
}

/* ── Firebase Property Loading ── */
function loadPropertiesFromFirebase(type, callback) {
  var staticProps = HAVEN_PROPERTIES.filter(function(p) { return p.type === type; });

  var adminRaw = {};
  try { adminRaw = JSON.parse(localStorage.getItem('haven_props')) || {}; } catch(e) {}

  if (window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey &&
      window.FIREBASE_CONFIG.apiKey !== 'ВСТАВЬ_СЮДА') {
    try {
      if (!firebase.apps.length) firebase.initializeApp(window.FIREBASE_CONFIG);
      var db = firebase.database();
      db.ref('properties').on('value', function(snap) {
        adminRaw = snap.val() || {};
        buildPropertyList(staticProps, adminRaw, type, callback);
      });
      return;
    } catch(e) {}
  }

  buildPropertyList(staticProps, adminRaw, type, callback);
}

function buildPropertyList(staticProps, adminRaw, type, callback) {
  var adminFiltered = Object.values(adminRaw).filter(function(p) {
    return !p.sold && p.type === type;
  });

  var adminConverted = adminFiltered.map(function(p) {
    return window.havenConvertProp ? window.havenConvertProp(p) : null;
  }).filter(Boolean);

  adminConverted.forEach(function(p) {
    var exists = HAVEN_PROPERTIES.find(function(x) { return x.id === p.id; });
    if (!exists) HAVEN_PROPERTIES.push(p);
  });

  var allProps = staticProps.concat(adminConverted);
  if (callback) callback(allProps);
}

/* ── Listing Page ApplyLang ── */
function applyListingLang(lang, UI, slider, maxThreshold, renderFn) {
  window.havenLang = lang;
  localStorage.setItem('haven_lang', lang);
  var t = UI[lang];
  document.body.className = 'lang-' + lang;

  var bcHome = document.getElementById('bc-home');
  var bcCur = document.getElementById('bc-cur');
  var fLabel = document.getElementById('f-label');
  var fAll = document.getElementById('f-all');
  var fBuy = document.getElementById('f-buy');
  var fRent = document.getElementById('f-rent');
  var fPriceLabel = document.getElementById('f-price-label');
  var fPriceVal = document.getElementById('f-price-val');

  if (bcHome) bcHome.textContent = t.bcHome;
  if (bcCur) bcCur.textContent = t.bcCur;
  if (fLabel) fLabel.textContent = t.fLabel;
  if (fAll) fAll.textContent = t.all;
  if (fBuy) fBuy.textContent = t.buy;
  if (fRent) fRent.textContent = t.rent;
  if (fPriceLabel) fPriceLabel.textContent = t.priceLabel;

  if (slider && fPriceVal) {
    var v = parseInt(slider.value);
    fPriceVal.textContent = v >= maxThreshold ? t.any : '€ ' + v.toLocaleString('de-DE');
  }

  syncLangButtons(lang);
  renderFn();
}

/* ── Form Submit Animation ── */
function initFormSubmit(btnId, getDoneText, getDefaultText) {
  var btn = document.getElementById(btnId);
  if (!btn) return;
  btn.addEventListener('click', function() {
    btn.textContent = getDoneText();
    btn.style.background = '#5a7a50';
    btn.disabled = true;
    setTimeout(function() {
      btn.textContent = getDefaultText();
      btn.style.background = '';
      btn.disabled = false;
    }, 4000);
  });
}
