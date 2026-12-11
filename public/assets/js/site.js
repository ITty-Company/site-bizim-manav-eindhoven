// Bizim manav — site.js: Lenis + motion-kit, «Kasa dolsun»-заголовки, шапка, статус, шторка «Zonnescherm», курсор «Pit», прелоадер, корзина в шапке, эффекты секций, фильм/3D, демо.
// Механика (прелоадер, шторка между страницами, демо/стоп-кадры) — как у centro-espanol; приёмы секций — свои (см. _notes/SECTIONS.md).
import { MK } from '/assets/vendor/motion-kit.js';
const g = window.gsap, ST = window.ScrollTrigger;
const html = document.documentElement, body = document.body;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOB = matchMedia('(max-width: 760px)').matches;
const Q = new URLSearchParams(location.search);
const DEMO = Q.has('demo'), FP = Q.get('fp'), PP = Q.get('p');
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const BM = window.BM = window.BM || {};
Object.assign(BM, { RM, MOB, Q });
if (RM) html.classList.add('rm');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/* ── время Амстердама и статус: ma–za 09–18 ── */
BM.ams = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).map(x => [x.type, x.value]));
  return { wd: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday), m: (+p.hour % 24) * 60 + (+p.minute) };
};
function status() {
  const { wd, m } = BM.ams();
  const open = wd < 6 && m >= 540 && m < 1080;
  $$('[data-status]').forEach(el => {
    let t = {}; try { t = JSON.parse(el.dataset.t); } catch (e) {}
    let s = t.st_closed;
    if (open) s = t.st_open;
    else if (wd === 6) s = t.st_sun;
    else if (wd < 6 && m < 540) s = t.st_today;
    else if (wd === 5) s = t.st_sat;
    el.classList.toggle('is-open', open);
    const b = el.querySelector('b'); if (b && s) b.textContent = s;
  });
  $$('[data-day]').forEach(li => li.classList.toggle('is-today', +li.dataset.day === wd));
  $$('[data-hours] li .d').forEach(d => d.dataset.today = d.closest('[data-hours]').dataset.today);
}
status(); setInterval(status, 60000);

/* ── «Kasa dolsun»: слова падают в ящик, курсив катится гранатом ── */
const rnd = (i) => ((Math.sin(i * 91.7) * 43758.5) % 1);
function kasa(h, show = true, instant = false) {
  if (!h) return;
  const ws = $$('.wi', h), ems = ws.filter(w => w.querySelector('em')), plain = ws.filter(w => !w.querySelector('em'));
  if (RM || !g) { h.classList.toggle('is-in', show); return; }
  if (h._tl) h._tl.kill();
  const tl = h._tl = g.timeline();
  if (show) {
    h.classList.add('is-in'); h._shown = 1;
    tl.set(h, { skewY: 0 })
      .fromTo(plain, { yPercent: -150, xPercent: 0, rotate: (i) => rnd(i + 1) * 18, opacity: 0 }, { yPercent: 0, xPercent: 0, rotate: 0, opacity: 1, duration: 0.75, ease: 'back.out(1.6)', stagger: 0.06 }, 0)
      .fromTo(ems, { xPercent: -70, yPercent: 0, rotate: -360, opacity: 0 }, { xPercent: 0, yPercent: 0, rotate: 0, opacity: 1, duration: 1, ease: 'power3.out', stagger: 0.08 }, plain.length * 0.06 + 0.15);
    if (instant) tl.progress(1);
  } else {
    h._shown = 0;
    tl.to(h, { skewY: 4, duration: instant ? 0 : 0.25, ease: 'power2.out' })
      .to(ws, { yPercent: 80, xPercent: 30, opacity: 0, duration: instant ? 0 : 0.3, ease: 'power2.in', stagger: instant ? 0 : 0.02 }, 0.05)
      .add(() => { h.classList.remove('is-in'); g.set(h, { skewY: 0 }); });
    if (instant) tl.progress(1);
  }
  return tl;
}
BM.kasa = kasa;

/* ── корзина в шапке (общая для всех страниц) ── */
BM.KEY = 'bm_kist_v1';
BM.store = {
  get() { try { return JSON.parse(localStorage.getItem(BM.KEY) || '{}') || {}; } catch (e) { return {}; } },
  set(v) { try { localStorage.setItem(BM.KEY, JSON.stringify(v)); } catch (e) {} dispatchEvent(new CustomEvent('bm:cart', { detail: v })); },
};
function cartBadge(bump) {
  const S = BM.store.get(), n = Object.values(S.items || {}).filter(x => x && x.q > 0).length;
  $$('[data-cart-n]').forEach(b => { b.textContent = n; b.classList.toggle('has', n > 0); if (bump && !RM) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } });
}
cartBadge(); addEventListener('bm:cart', () => cartBadge(true)); addEventListener('storage', e => e.key === BM.KEY && cartBadge());

/* ── шторка Zonnescherm между страницами ── */
const AW = $('.awning');
function awningIn() {
  let t = null; try { t = sessionStorage.getItem('aw'); sessionStorage.removeItem('aw'); } catch (e) {}
  if (!AW || !g) return false;
  if (t && !RM) {
    html.classList.add('aw-on'); $('[data-aw-title]').textContent = t; g.set(AW, { yPercent: 0, scaleY: 1 });
    g.to(AW, { yPercent: -110, duration: 0.85, ease: 'power3.inOut', delay: 0.12, onComplete: () => html.classList.remove('aw-on') }); return true;
  }
  g.set(AW, { yPercent: -110 }); return false;
}
function isInternal(a) {
  const h = a.getAttribute('href'); if (!h || h.startsWith('#') || a.target || a.hasAttribute('download') || /^(tel|mailto|https?:)/.test(h)) return false;
  let u; try { u = new URL(h, location.href); } catch (e) { return false; }
  return u.origin === location.origin && u.pathname !== location.pathname;
}
function go(href, title) {
  if (RM || !g || !AW) { location.href = href; return; }
  $('[data-aw-title]').textContent = title || 'BİZİM MANAV'; html.classList.add('aw-on');
  try { sessionStorage.setItem('aw', title || 'BİZİM MANAV'); } catch (e) {}
  let done = false; const nav = () => { if (!done) { done = true; location.href = href; } };
  // тент раскатывается сверху, фестоны «подпрыгивают» от ветра
  g.timeline().set(AW, { yPercent: -110, scaleY: 1, transformOrigin: '50% 0' }).to(AW, { yPercent: 0, duration: 0.55, ease: 'power3.in' })
    .to(AW, { scaleY: 1.03, duration: 0.1, ease: 'power1.out' }).to(AW, { scaleY: 1, duration: 0.14, ease: 'power1.in', onComplete: nav });
  setTimeout(nav, 1500);
}
document.addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
  if (!isInternal(a)) return;
  e.preventDefault(); closeMenu(); go(a.href, a.dataset.rt);
});
addEventListener('pageshow', e => { if (e.persisted && AW && g) { g.set(AW, { yPercent: -110 }); html.classList.remove('aw-on'); } });

/* ── мобильное меню: планки ящика ── */
const burger = $('.hd-burger'), mnav = $('#mnav');
function closeMenu() { if (!mnav || !mnav.classList.contains('is-open')) return; mnav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); setTimeout(() => mnav.hidden = true, 600); BM.lenis && BM.lenis.start(); }
if (burger && mnav) {
  burger.addEventListener('click', () => {
    if (mnav.classList.contains('is-open')) return closeMenu();
    mnav.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => mnav.classList.add('is-open'))); burger.setAttribute('aria-expanded', 'true'); BM.lenis && BM.lenis.stop();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
}

/* ── курсор «Pit» ── */
function cursor() {
  if (RM || !g || !matchMedia('(pointer:fine)').matches) return;
  const P = $('.pit'), T = $('.pit-t'); if (!P) return;
  html.classList.add('has-pit'); addEventListener('mousemove', () => g.set(P, { opacity: 1 }), { once: true });
  const x = g.quickTo(P, 'x', { duration: 0.18, ease: 'power3' }), y = g.quickTo(P, 'y', { duration: 0.18, ease: 'power3' });
  addEventListener('mousemove', e => { x(e.clientX); y(e.clientY); }, { passive: true });
  const L = { nl: { kist: '+ in je kist', bel: 'ara / bel', laag: 'bak' }, tr: { kist: '+ kasaya', bel: 'ara', laag: 'katman' }, en: { kist: '+ to crate', bel: 'ara / call', laag: 'layer' } }[body.dataset.lang] || {};
  BM.cursorLabel = k => { if (k && L[k]) { T.textContent = L[k]; P.classList.add('has-t', 'is-big'); } else P.classList.remove('has-t', 'is-big'); };
  document.addEventListener('mouseover', e => {
    const el = e.target.closest('[data-cursor],a,button,select,label');
    if (!el) { P.classList.remove('is-big', 'has-t'); return; }
    P.classList.add('is-big'); const k = el.dataset && el.dataset.cursor;
    if (k && L[k]) { T.textContent = L[k]; P.classList.add('has-t'); } else P.classList.remove('has-t');
  });
  document.addEventListener('mouseleave', () => g.set(P, { opacity: 0 })); document.addEventListener('mouseenter', () => g.set(P, { opacity: 1 }));
}

/* ── шапка: прячется вниз, прогресс-рейка ── */
function header() {
  const hd = $('[data-hd]'); if (!hd) return; let last = 0;
  const on = y => {
    const max = document.documentElement.scrollHeight - innerHeight;
    hd.style.setProperty('--p', max > 0 ? Math.min(1, y / max) : 0);
    const hide = y > last + 3 && y > 240 && !(mnav && mnav.classList.contains('is-open'));
    if (hide) { hd.classList.add('is-hidden'); html.classList.add('hd-gone'); }
    else if (y < last - 3 || y < 240) { hd.classList.remove('is-hidden'); html.classList.remove('hd-gone'); }
    last = y;
  };
  if (BM.lenis) BM.lenis.on('scroll', l => on(l.scroll)); else addEventListener('scroll', () => on(scrollY), { passive: true });
  hd.addEventListener('focusin', () => hd.classList.remove('is-hidden'));
}

/* ── эффекты секций ── */
function sections() {
  if (!g || !ST) return;
  // заголовки по скроллу
  $$('.kh:not(.kh-manual)').forEach(h => {
    if (RM) { h.classList.add('is-in'); return; }
    ST.create({ trigger: h, start: 'top 90%', onEnter: () => kasa(h, true), onLeaveBack: () => kasa(h, false) });
  });
  if (!RM && 'IntersectionObserver' in window) {   // страховка: заголовок в кадре 1.5 с → доигран
    const io = new IntersectionObserver(es => es.forEach(en => {
      const h = en.target; clearTimeout(h._fb); if (!en.isIntersecting) return;
      h._fb = setTimeout(() => { if (!h._shown) kasa(h, true, true); else if (h._tl && h._tl.progress() < 1) h._tl.progress(1); }, 1500);
    }), { threshold: 0.3 });
    $$('.kh:not(.kh-manual)').forEach(h => io.observe(h));
  }
  // заливка слов
  $$('[data-fill]').forEach(p => {
    const words = p.textContent.trim().split(/\s+/); p.textContent = '';
    words.forEach((w, i) => { const s = document.createElement('span'); s.className = 'wd'; s.textContent = w; p.append(s, i < words.length - 1 ? ' ' : ''); });
    const ws = $$('.wd', p); if (RM) return ws.forEach(w => w.style.opacity = 1);
    g.to(ws, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 45%', scrub: true } });
  });
  // неделя: ящики наполняются скраб-скроллом
  $$('[data-week] .day.open').forEach((d, i) => {
    const dots = $$('.day-fill i', d);
    if (RM) return g.set(dots, { scale: 1 });
    g.to(dots, { scale: 1, ease: 'back.out(2)', stagger: 0.08, scrollTrigger: { trigger: '[data-week]', start: `top ${88 - i * 4}%`, end: `top ${40 - i * 4}%`, scrub: 0.6 } });
  });
  // весы: стрелка до 4,6 / 5
  $$('[data-terazi]').forEach(tz => {
    const n = $('[data-needle]', tz), v = $('[data-tz]', tz), o = { k: 0 };
    const set = () => { g.set(n, { rotate: -120 + o.k * 48, svgOrigin: '120 120' }); v.textContent = o.k.toFixed(1).replace('.', ','); };
    set(); if (RM) { o.k = 4.6; return set(); }
    g.to(o, { k: 4.6, ease: 'elastic.out(1,0.45)', duration: 2.4, onUpdate: set, scrollTrigger: { trigger: tz, start: 'top 75%', toggleActions: 'play none none reverse' } });
  });
  if (RM) return;
  // ящики падают на ступени полки с весом
  const shelf = $('.shelf');
  if (shelf) g.from($$('.crate', shelf), { yPercent: -60, y: -240, rotate: (i) => (i % 2 ? 6 : -5), opacity: 0, duration: 1.05, ease: 'bounce.out', stagger: 0.12, scrollTrigger: { trigger: shelf, start: 'top 78%' } });
  // ирис в тёмную сцену De Kasa
  const k3 = $('.kasa3d .k3-stage');
  if (k3) g.fromTo(k3, { '--iris': '0%' }, { '--iris': '150%', ease: 'power1.in', scrollTrigger: { trigger: '.kasa3d', start: 'top 95%', end: 'top top', scrub: true } });
  // кинетические строки навстречу
  $$('.why-row').forEach(r => g.fromTo(r, { xPercent: r.dataset.dir > 0 ? -2 : -40 }, { xPercent: r.dataset.dir > 0 ? -40 : -2, ease: 'none', scrollTrigger: { trigger: '.why', start: 'top bottom', end: 'bottom top', scrub: true } }));
  // footer: планки задвигаются над вордмарком, буквы поднимаются
  $$('[data-ftslats]').forEach(s => {
    const mk = s.parentElement;
    g.fromTo($$('i', s), { scaleX: 0 }, { scaleX: 1, ease: 'none', stagger: 0.05, scrollTrigger: { trigger: mk, start: 'top bottom', end: 'bottom bottom', scrub: 0.5 } });
    g.from($$('.ft-word span', mk), { yPercent: 70, rotate: (i) => (i % 2 ? 6 : -6), ease: 'none', stagger: 0.03, scrollTrigger: { trigger: mk, start: 'top bottom', end: 'bottom bottom', scrub: true } });
  });
  // слагерий: «разрез» рисуется, нож едет по линии
  const cut = $('[data-cut]'), knife = $('[data-knife]'), hs = $('.s-steps');
  if (cut && hs) {
    const L = cut.getTotalLength(); cut.style.strokeDasharray = `${L}`; cut.style.strokeDashoffset = `${L}`;
    ST.create({ trigger: hs, start: 'top top', end: () => '+=' + Math.max(1, ($('.track', hs).scrollWidth - innerWidth)), scrub: true, onUpdate: s => {
      cut.style.strokeDashoffset = `${L * (1 - s.progress)}`; const pt = cut.getPointAtLength(L * s.progress), pt2 = cut.getPointAtLength(Math.min(L, L * s.progress + 2));
      const saw = Math.sin(s.progress * 90) * 9, chop = Math.max(0, Math.sin(s.progress * Math.PI * 8)) * -16;
      knife.setAttribute('transform', `translate(${pt.x} ${pt.y + chop}) rotate(${Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * 57.3 + saw}) scale(1.6)`); } });
    const ph = $('.st-photo-in img', hs); if (ph) g.fromTo(ph, { xPercent: -8, scale: 1.15 }, { xPercent: 8, scale: 1.05, ease: 'none', scrollTrigger: { trigger: hs, start: 'top top', end: () => '+=' + Math.max(1, ($('.track', hs).scrollWidth - innerWidth)), scrub: true } });
  }
  // свёрток разворачивается
  $$('[data-parcel]').forEach(p => {
    g.fromTo(p, { clipPath: 'polygon(46% 0,54% 0,54% 100%,46% 100%,46% 0)' }, { clipPath: 'polygon(0% 0,100% 0,100% 100%,0% 100%,0% 0)', ease: 'none', scrollTrigger: { trigger: p, start: 'top 85%', end: 'top 35%', scrub: true } });
    g.fromTo($$('.twine', p), { scale: 1 }, { scaleX: (i) => i ? 1 : 0, scaleY: (i) => i ? 0 : 1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 45%', end: 'top 15%', scrub: true } });
  });
  // over: овал растёт
  $$('[data-oval]').forEach(o => g.fromTo(o, { clipPath: 'ellipse(30% 40% at 50% 50%)' }, { clipPath: 'ellipse(75% 75% at 50% 50%)', ease: 'none', scrollTrigger: { trigger: o, start: 'top 70%', end: 'bottom 20%', scrub: true } }));
  // табло: перебор букв стенсилом
  $$('[data-board]').forEach(b => {
    let words = []; try { words = JSON.parse(b.dataset.board); } catch (e) {}
    const el = $('[data-board-t]', b), AB = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ';
    let k = 0, timer = null;
    const flip = () => { const w = words[k % words.length]; k++; let f = 0; const N = 14;
      const t = setInterval(() => { f++; el.textContent = w.split('').map((c, i) => (c === ' ' || f > N * (i + 1) / w.length) ? c : AB[(Math.random() * AB.length) | 0].toLowerCase()).join(''); if (f > N) { clearInterval(t); el.textContent = w; } }, 45); };
    ST.create({ trigger: b, start: 'top 85%', end: 'bottom top', onToggle: s => { clearInterval(timer); if (s.isActive) { flip(); timer = setInterval(flip, 2600); } } });
  });
  // контакт: маршрут рисуется, пин падает с отскоком
  const route = $('[data-route]');
  if (route) { const L = route.getTotalLength(); g.fromTo(route, { strokeDasharray: `${L}`, strokeDashoffset: L }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '[data-map]', start: 'top 80%', end: 'center 50%', scrub: true } });
    g.from('[data-pin]', { y: -220, opacity: 0, duration: 1.1, ease: 'bounce.out', scrollTrigger: { trigger: '[data-map]', start: 'top 55%' } }); }
  $$('.festoon').forEach(f => g.fromTo(f, { scaleY: 0.4 }, { scaleY: 1, ease: 'elastic.out(1,0.3)', duration: 1.6, scrollTrigger: { trigger: f.parentElement, start: 'top 85%' } }));
  // ценники-бирки качаются при входе
  const tags = $$('.tag'); if (tags.length) ST.batch(tags, { start: 'top 92%', once: true, onEnter: b => g.from(b, { rotate: (i) => (i % 2 ? 7 : -7), y: 30, opacity: 0, duration: 1.1, ease: 'elastic.out(1,0.45)', stagger: 0.05 }) });
  // ленты въезжают
  $$('.tp').forEach((t, i) => g.from(t, { xPercent: i ? 30 : -30, duration: 1.3, ease: 'power3.out', scrollTrigger: { trigger: t, start: 'top 95%' } }));
  // 404: гранат катится за курсором
  const nar = $('[data-nar]');
  if (nar) { const x = g.quickTo(nar, 'x', { duration: 1.2, ease: 'power3' }); let lx = 0;
    addEventListener('mousemove', e => { const tx = e.clientX - 30; x(tx); g.to(nar, { rotate: '+=' + (tx - lx) * 1.9, duration: 1.2, ease: 'power3', overwrite: 'auto' }); lx = tx; }); }
}

/* ── карта по клику ── */
$$('[data-map-load]').forEach(b => b.addEventListener('click', () => {
  const m = b.closest('[data-map]'); const f = document.createElement('iframe');
  f.src = m.dataset.src; f.title = 'OpenStreetMap — Edisonstraat 30/32'; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
  m.append(f); b.remove(); const s = $('.small', m); s && s.remove();
}));

/* ── прелоадер «Kasa dolsun» (честный счёт) ── */
function preloader(fromAwning) {
  const pre = $('[data-pre]'); if (!pre) return Promise.resolve();
  const n = $('[data-pre-n]'), slats = $$('.pre-sl i', pre), seed = $('.pre-seed', pre);
  const fast = RM || DEMO || FP != null || PP != null || !g || fromAwning;
  const parts = { fonts: 0, film: 0, draw: 0 };
  document.fonts && document.fonts.ready.then(() => parts.fonts = 1);
  (BM.filmReady || Promise.resolve()).then(() => parts.film = 1);
  let fr = 0, lastT = performance.now(); const cnt = (t) => { if (t - lastT < 34) fr++; lastT = t; if (fr < 24) requestAnimationFrame(cnt); else parts.draw = 1; }; requestAnimationFrame(cnt);
  const t0 = performance.now(); let shown = 0, skip = false;
  if (!fast) setTimeout(() => { const s = () => skip = true; addEventListener('wheel', s, { once: true, passive: true }); addEventListener('touchstart', s, { once: true, passive: true }); addEventListener('keydown', s, { once: true }); }, 1000);
  return new Promise(res => {
    const tick = () => {
      const el = performance.now() - t0;
      const target = Math.min(1, parts.fonts * 0.3 + parts.film * 0.5 + parts.draw * 0.2);
      shown += Math.min(1 / 30, (target - shown) * 0.12);
      if (target >= 1 && shown > 0.99) shown = 1;
      if (el > 4000 || skip || fast) shown = 1;
      n.textContent = String(Math.round(shown * 100)).padStart(3, '0');
      slats.forEach((s, i) => s.style.transform = `scaleX(${clamp(shown * slats.length - i)})`);
      if (seed && g && !fast) g.set(seed, { y: shown * (innerHeight * 0.5) });
      if (shown >= 1 && el > (fast ? 0 : 600)) {
        if (!g || RM) { pre.remove(); return res(); }
        g.timeline({ onComplete: () => pre.remove() }).to(pre, { yPercent: -100, duration: fast ? 0.01 : 0.9, ease: 'power3.inOut' });
        setTimeout(res, fast ? 0 : 350); return;
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
}

/* ── демо и стоп-кадры ── */
const topOf = el => el.getBoundingClientRect().top + scrollY;
function scrollToY(y) { if (BM.lenis) BM.lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); }
function stops() {
  const film = $('#film'), k = $('#kasa');
  if (FP != null && film) scrollToY(topOf(film) + (+FP) * (film.offsetHeight - innerHeight));
  if (PP != null && k) scrollToY(topOf(k) + (+PP) * (k.offsetHeight - innerHeight));
}
function demo() {
  const len = +(Q.get('len') || 44), film = $('#film'), k = $('#kasa');
  const H = document.documentElement.scrollHeight - innerHeight;
  const fEnd = film ? topOf(film) + film.offsetHeight - innerHeight : H * 0.4, kEnd = k ? topOf(k) + k.offsetHeight - innerHeight : H * 0.7;
  const K = [[0, 0], [2, 0], [len * 0.46, fEnd], [len * 0.49, fEnd], [len * 0.83, kEnd], [len * 0.85, kEnd], [len, H]];
  const ss = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
  const t0 = performance.now(); window.__demo = { t: 0, len };
  const f = () => {
    const t = (performance.now() - t0) / 1000; window.__demo.t = t; let y = H;
    for (let i = 0; i < K.length - 1; i++) if (t <= K[i + 1][0]) { const a = K[i], b = K[i + 1]; y = a[1] + (b[1] - a[1]) * ss((t - a[0]) / ((b[0] - a[0]) || 1)); break; }
    scrollToY(y); if (t < len) requestAnimationFrame(f); else window.__demo.done = true;
  };
  f();
}

/* ── старт ── */
async function start() {
  const fromAwning = awningIn();
  if (g) { try { MK.init(); } catch (e) { console.warn('MK', e); } BM.lenis = MK.lenis; }
  const pre = $('[data-pre]'); if (pre && BM.lenis) BM.lenis.stop();
  header(); cursor();
  const film = $('[data-film]');
  if (film) { try { const m = await import('/assets/js/film.js?' + ((window.BM_V || {}).film || '')); m.initFilm(film); } catch (e) { console.warn('film', e); } }
  try { sections(); } catch (e) { console.warn('sections', e); }
  await preloader(fromAwning);
  body.classList.remove('is-locked', 'has-pre'); if (BM.lenis) BM.lenis.start();
  const hero = $('.cap.is-on .kh'); if (hero) kasa(hero, true);
  const kEls = $$('[data-kasa]');
  if (kEls.length) {
    const load = () => import('/assets/js/kasa.js?' + ((window.BM_V || {}).kasa || '')).then(m => kEls.forEach(el => m.initKasa(el, el.dataset.kasa))).catch(e => { console.warn('kasa', e); kEls.forEach(el => el.classList.add('no-gl')); });
    if (PP != null || DEMO || !$('[data-film]')) await load(); else ('requestIdleCallback' in window ? requestIdleCallback(load, { timeout: 1200 }) : setTimeout(load, 300));
  }
  if (ST) { ST.refresh(); setTimeout(() => ST.refresh(), 700); }
  if (location.hash) { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) setTimeout(() => BM.lenis ? BM.lenis.scrollTo(t, { offset: -130, immediate: true }) : t.scrollIntoView(), 150); }
  if (FP != null || PP != null) setTimeout(stops, 300);
  if (DEMO) setTimeout(demo, 400);
  dispatchEvent(new Event('bm:ready'));
}
start();
