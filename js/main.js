/* FIZRUK: интро со штангой, грузовой стек, горизонтальная стойка, помост с ценами, таймер. Без библиотек. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var fmt = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };

  /* число плавно доезжает до нового значения */
  function roll(el, to, ms, decimals) {
    if (!el) return;
    var from = parseFloat(String(el.textContent).replace(/[^\d,.-]/g, '').replace(',', '.')) || 0;
    var show = function (v) { el.textContent = decimals ? v.toFixed(decimals).replace('.', ',') : fmt(v); };
    if (calm || !ms) { show(to); return; }
    var t0 = performance.now();
    cancelAnimationFrame(el._raf);
    (function tick(now) {
      var p = clamp((now - t0) / ms, 0, 1), e = 1 - Math.pow(1 - p, 3);
      show(from + (to - from) * e);
      if (p < 1) el._raf = requestAnimationFrame(tick);
    })(t0);
  }

  /* ---------- интро: на гриф навешивают блины, вес растёт, штангу снимают ---------- */
  (function intro() {
    var el = $('#intro');
    if (!el || !root.classList.contains('has-intro')) { root.classList.add('ready'); if (el) el.remove(); return; }
    var bb = $('.bb', el), kg = $('[data-intro-kg]', el), done = false, timers = [];
    [[430, 1, 70], [670, 2, 110], [910, 3, 140], [1150, 4, 160]].forEach(function (s) {
      timers.push(setTimeout(function () { bb.dataset.load = s[1]; roll(kg, s[2], 220); }, s[0]));
    });
    function finish() {
      if (done) return; done = true;
      timers.forEach(clearTimeout);
      bb.dataset.load = 4; roll(kg, 160, 120);
      el.classList.add('is-lift');
      setTimeout(function () { el.classList.add('is-out'); root.classList.add('ready'); }, 300);
      setTimeout(function () { root.classList.remove('has-intro'); el.remove(); }, 1350);
      try { sessionStorage.setItem('fz-intro', '1'); } catch (e) {}
      ['click', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) { window.removeEventListener(ev, finish); });
    }
    timers.push(setTimeout(finish, 1800));
    ['click', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, finish, { passive: true }); });
  })();

  /* ---------- время в Махачкале и статус «открыто» ---------- */
  function mskNow() {
    try {
      var parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Moscow', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
      var h = 0, m = 0;
      parts.forEach(function (p) { if (p.type === 'hour') h = +p.value % 24; if (p.type === 'minute') m = +p.value; });
      return { h: h, m: m };
    } catch (e) { var n = new Date(); return { h: n.getHours(), m: n.getMinutes() }; }
  }
  var dial = $('[data-dial]'), dialOn = false;
  function tickClock() {
    var t = mskNow(), open = t.h >= 8, status = $('[data-status]');
    if (status) { status.classList.toggle('is-open', open); $('span', status).textContent = open ? 'Открыто до 24:00' : 'Откроемся в 8:00'; }
    if (!dial) return;
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    $('[data-dial-time]', dial).textContent = pad(t.h) + ':' + pad(t.m);
    $('[data-dial-state]', dial).textContent = open ? 'Открыто' : 'Закрыто';
    var left = (24 * 60) - (t.h * 60 + t.m), lh = Math.floor(left / 60), lm = left % 60;
    $('[data-dial-left]', dial).textContent = open ? 'ещё ' + (lh ? lh + ' ч ' : '') + lm + ' мин' : 'откроемся в 8:00';
    if (dialOn) $('[data-dial-hand]', dial).style.setProperty('--a', ((t.h + t.m / 60) * 15) + 'deg');
  }
  (function buildDial() {
    var g = $('[data-dial-ticks]'); if (!g) return;
    var ns = 'http://www.w3.org/2000/svg';
    for (var h = 0; h < 24; h++) {
      var a = (h * 15 - 90) * Math.PI / 180, major = h % 4 === 0, r1 = 158, r2 = major ? 144 : 151;
      var line = d.createElementNS(ns, 'line');
      line.setAttribute('x1', 200 + Math.cos(a) * r1); line.setAttribute('y1', 200 + Math.sin(a) * r1);
      line.setAttribute('x2', 200 + Math.cos(a) * r2); line.setAttribute('y2', 200 + Math.sin(a) * r2);
      g.appendChild(line);
      if (major) {
        var tx = d.createElementNS(ns, 'text');
        tx.setAttribute('x', 200 + Math.cos(a) * 126); tx.setAttribute('y', 200 + Math.sin(a) * 126);
        tx.textContent = h === 0 ? '24' : h;
        g.appendChild(tx);
      }
    }
  })();
  tickClock(); setInterval(tickClock, 30000);

  /* ---------- появление по скроллу ---------- */
  var bbDeck = $('[data-bb]'), checked = $('.plan input:checked');
  if (bbDeck && !calm) bbDeck.dataset.load = 0;
  function onReveal(el) {
    el.classList.add('in');
    if (el === dial) { dialOn = true; tickClock(); }
    if (el.classList.contains('deck') && bbDeck) setTimeout(function () { bbDeck.dataset.load = ($('.plan input:checked') || checked).value; }, 500);
    if (el.classList.contains('board')) $$('[data-count]', el).forEach(function (n, i) {
      var to = parseFloat(n.dataset.count), dec = to % 1 ? 1 : 0;
      n.textContent = '0';
      setTimeout(function () { roll(n, to, 1100, dec); }, i * 110);
    });
  }
  /* то, что раскрывается маской, IntersectionObserver не видит (маска обнуляет видимую область): ловим по скроллу */
  var pendingClip = calm ? [] : $$('[data-reveal="clip"]');
  function checkClip(vh) {
    if (!pendingClip.length) return;
    pendingClip = pendingClip.filter(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.86 && r.bottom > 0) { onReveal(el); return false; }
      return true;
    });
  }
  var targets = $$('[data-reveal]:not([data-reveal="clip"])').concat($$('.board')).concat(dial ? [dial] : []);
  if (calm) $$('[data-reveal="clip"]').forEach(function (t) { t.classList.add('in'); });
  if ('IntersectionObserver' in window && !calm) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); onReveal(e.target); } });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (t) { io.observe(t); });
  } else {
    targets.forEach(function (t) { t.classList.add('in'); });
    dialOn = true; tickClock();
    if (bbDeck) bbDeck.dataset.load = checked ? checked.value : 2;
  }

  /* ---------- цены: выбрали абонемент — блины встали на гриф ---------- */
  var SINGLE = 300;
  $$('.plan input').forEach(function (inp) {
    inp.addEventListener('change', function () {
      var n = +inp.dataset.n, price = +inp.dataset.price;
      if (bbDeck) bbDeck.dataset.load = inp.value;
      roll($('[data-price]'), price, 550);
      roll($('[data-per]'), price / n, 550);
      roll($('[data-save]'), n * SINGLE - price, 550);
    });
  });

  /* ---------- железо: вертикальный скролл двигает стойку вбок ---------- */
  var iron = $('#iron'), track = $('[data-iron-track]'), viewport = $('[data-iron-viewport]');
  /* на телефоне то же самое, что на десктопе: стойка едет от вертикального скролла; обычная лента — только при «без анимаций» */
  var ironMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var ironPin = $('.iron__pin'), lastW = window.innerWidth;
  var ironNative = true, ironDist = 0, ironNow = $('[data-iron-now]'), ironBar = $('[data-iron-bar]');
  function ironProgress(p) {
    var n = 1 + Math.round(p * 7);
    if (ironNow) ironNow.textContent = '0' + n;
    if (ironBar) ironBar.style.setProperty('--p', n / 8);
  }
  function ironUpdate() {
    if (!iron) return;
    if (ironNative) {
      var max = viewport.scrollWidth - viewport.clientWidth;
      ironProgress(max > 0 ? clamp(viewport.scrollLeft / max, 0, 1) : 0);
      return;
    }
    var p = ironDist ? clamp(-iron.getBoundingClientRect().top / ironDist, 0, 1) : 0;
    track.style.transform = 'translate3d(' + (-p * ironDist).toFixed(1) + 'px,0,0)';
    ironProgress(p);
  }
  function ironSetup() {
    if (!iron) return;
    ironNative = ironMq.matches;
    iron.classList.toggle('iron--native', ironNative);
    if (ironNative) { iron.style.height = ''; track.style.transform = ''; ironDist = 0; }
    else { ironDist = Math.max(0, track.scrollWidth - window.innerWidth); iron.style.height = ((ironPin ? ironPin.offsetHeight : window.innerHeight) + ironDist) + 'px'; }
    ironUpdate();
  }
  if (viewport) viewport.addEventListener('scroll', function () { if (ironNative) ironUpdate(); }, { passive: true });

  /* ---------- шапка, грузовой стек, параллакс, нижняя кнопка ---------- */
  var header = $('#header'), stack = $('.stack'), stackLinks = $$('.stack a'), navLinks = $$('.top__nav a');
  var ids = ['top', 'halls', 'iron', 'prices', 'hours', 'faq', 'contacts'], secs = ids.map(function (id) { return d.getElementById(id); });
  var heroPhoto = $('.hero__photo'), plate = $('.plate'), dock = $('[data-dock]'), contacts = $('#contacts');
  var cur = -1;
  function frame() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset, vh = window.innerHeight;
    if (header) header.classList.toggle('is-solid', y > 24);
    var idx = 0;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= vh * 0.45) idx = i; });
    if (idx !== cur) {
      cur = idx;
      stackLinks.forEach(function (a, i) { a.classList.toggle('is-lifted', i <= idx); a.classList.toggle('is-current', i === idx); });
      if (stack) stack.classList.toggle('on-light', ids[idx] === 'prices');
      navLinks.forEach(function (a) { a.classList.toggle('is-current', a.getAttribute('href') === '#' + ids[idx]); });
    }
    if (!calm && y < vh * 1.2) {
      if (heroPhoto) heroPhoto.style.setProperty('--py', (y * 0.07).toFixed(1));
      if (plate) plate.style.setProperty('--r', (y * 0.22).toFixed(1));
    }
    ironUpdate();
    checkClip(vh);
    if (dock) {
      /* кнопка не лежит на подписях стойки и не дублирует контакты */
      var ir = iron ? iron.getBoundingClientRect() : null, inIron = ir && ir.top < vh * 0.4 && ir.bottom > vh * 0.6;
      dock.classList.toggle('is-on', y > vh * 0.75 && !inIron && contacts.getBoundingClientRect().top > vh * 0.8);
    }
  }
  var ticking = false;
  function onScroll() { checkClip(window.innerHeight); if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  /* страховка: если кадры придержаны (вкладка в фоне), раскрытия всё равно доедут */
  var clipTimer = setInterval(function () { checkClip(window.innerHeight); if (!pendingClip.length) clearInterval(clipTimer); }, 500);
  window.addEventListener('scroll', onScroll, { passive: true });
  var rz;
  window.addEventListener('resize', function () {
    clearTimeout(rz);
    rz = setTimeout(function () {
      /* на телефоне адресная строка меняет только высоту: длину секции из-за этого не пересчитываем, иначе страница дёргается */
      if (window.innerWidth !== lastW) { lastW = window.innerWidth; ironSetup(); }
      frame();
    }, 120);
  });
  if (ironMq.addEventListener) ironMq.addEventListener('change', ironSetup);
  window.addEventListener('load', function () { ironSetup(); frame(); });
  ironSetup(); frame();

  /* ---------- меню на телефоне ---------- */
  var burger = $('.burger'), menu = $('#menu');
  function setMenu(open) {
    if (!burger || !menu) return;
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    menu.hidden = !open;
    d.body.style.overflow = open ? 'hidden' : '';
    if (header) header.classList.toggle('is-solid', open || window.scrollY > 24);
  }
  if (burger) burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
  if (menu) menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
})();
