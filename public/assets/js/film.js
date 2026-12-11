// Фильм «06:30 → 18:00»: 7 кадров k1–k7 + 6 клипов c1–c6 (скраб по скроллу). Механика — centro-espanol/film.js.
// Нет клипа → ken-burns + crossfade между кадрами (подложить клип в _notes/clips/ и запустить build.py — он попадёт в window.FILM).
const BM = window.BM || {};
const MIN = (window.FILM_MIN || ['06:30', '07:30', '09:00', '11:00', '13:00', '17:00', '18:00']).map(s => +s.slice(0, 2) * 60 + +s.slice(3));
const ATM = [['#0f1d2e', '#23364d', '#e8a95a'], ['#3a2a1a', '#b8703a', '#f6c968'], ['#3a3220', '#a88848', '#f4e2a8'], ['#3a1a16', '#8e3a2a', '#e86a4a'],
             ['#1e2624', '#55625c', '#e4ece6'], ['#3a2410', '#b8742c', '#f4b450'], ['#0b1420', '#1c2a40', '#e8a95a']];
const HOLD = 0.6, NK = 7, UNITS = NK * HOLD + (NK - 1);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };

export function initFilm(sec) {
  const F = window.FILM || { k: [], c: [] };
  const mob = matchMedia('(max-width: 760px)').matches, RM = !!BM.RM;
  const cv = sec.querySelector('.film-cv'), ctx = cv.getContext('2d', { alpha: false });
  const caps = [...sec.querySelectorAll('.cap')], clock = sec.querySelector('[data-clock]'), chn = sec.querySelector('[data-chn]');
  const hud = [...sec.querySelectorAll('.hud-sl i')], hint = sec.querySelector('.film-hint'), awn = sec.querySelector('.film-awn');
  const imgs = Array.from({ length: NK }, (_, i) => {
    const k = F.k && F.k[i]; if (!k) return null;
    const im = new Image(); im.decoding = 'async'; im.src = mob ? k.m : k.d; im._ok = false;
    im.onload = () => { im._ok = true; dirty = true; }; im.onerror = () => { im._ok = false; };
    return im;
  });
  BM.filmReady = new Promise(res => { const f = imgs[0]; if (!f) return res(); if (f.complete && f.naturalWidth) return res(); f.addEventListener('load', res); f.addEventListener('error', res); setTimeout(res, 3500); });
  const canH264 = !!document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028"');
  const vids = Array.from({ length: NK - 1 }, (_, i) => (F.c && F.c[i]) ? { src: mob ? F.c[i].m : (canH264 || !F.c[i].webm ? F.c[i].mp4 : F.c[i].webm), el: null, ok: false } : null);
  function loadClip(i) {
    const v = vids[i]; if (!v || v.el) return;
    const el = v.el = document.createElement('video');
    el.muted = true; el.playsInline = true; el.preload = 'auto'; el.setAttribute('muted', ''); el.setAttribute('playsinline', '');
    el.addEventListener('loadeddata', () => { v.ok = true; dirty = true; });
    el.addEventListener('seeked', () => { dirty = true; });
    el.addEventListener('error', () => { v.ok = false; v.bad = true; });
    el.src = v.src; el.load();
  }
  let W = 0, H = 0, dpr = 1, p = 0, ps = 0, dirty = true, vis = true, last = performance.now();
  function size() { dpr = Math.min(devicePixelRatio || 1, mob ? 1.5 : 1.75); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); dirty = true; }
  addEventListener('resize', size); size();
  function cover(src, sw, sh, scale = 1, ox = 0, oy = 0, alpha = 1) {
    if (!sw || !sh) return;
    const cw = cv.width, ch = cv.height, r = Math.max(cw / sw, ch / sh) * scale, dw = sw * r, dh = sh * r;
    ctx.globalAlpha = alpha; ctx.drawImage(src, (cw - dw) / 2 + ox * cw, (ch - dh) / 2 + oy * ch, dw, dh); ctx.globalAlpha = 1;
  }
  function atmos(i, alpha = 1) {
    const [a, b, c] = ATM[i], cw = cv.width, ch = cv.height;
    ctx.globalAlpha = alpha;
    let gr = ctx.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, a); gr.addColorStop(0.6, b); gr.addColorStop(1, a);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, cw, ch);
    gr = ctx.createRadialGradient(cw * 0.6, ch * 0.35, 0, cw * 0.6, ch * 0.36, Math.max(cw, ch) * 0.55); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha * 0.5; ctx.fillStyle = gr; ctx.fillRect(0, 0, cw, ch); ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = alpha * 0.35; ctx.fillStyle = '#c9a36b';                // силуэты ящиков
    for (let k = 0; k < 4; k++) ctx.fillRect(cw * (0.12 + k * 0.2), ch * 0.68, cw * 0.16, ch * 0.2);
    ctx.globalAlpha = 1;
  }
  function frame(i, scale, ox, alpha) { const im = imgs[i]; if (im && im._ok) cover(im, im.naturalWidth, im.naturalHeight, scale, ox, 0, alpha); else atmos(i, alpha); }
  function seg(p) {
    let u = clamp(p) * UNITS;
    for (let i = 0; i < NK; i++) {
      if (u <= HOLD) return { i, t: 0, hold: true, h: u / HOLD };
      u -= HOLD;
      if (i < NK - 1) { if (u <= 1) return { i, t: u, hold: false }; u -= 1; }
    }
    return { i: NK - 1, t: 0, hold: true, h: 1 };
  }
  function draw(p) {
    const s = seg(p);
    ctx.fillStyle = '#13231B'; ctx.fillRect(0, 0, cv.width, cv.height);
    if (s.hold) { frame(s.i, 1 + (RM ? 0 : 0.02 * s.h), 0, 1); return s; }          // кадр «дышит»
    const v = vids[s.i];
    if (v && v.ok && v.el && v.el.duration) {
      const target = s.t * (v.el.duration - 0.06);
      if (!v.el.seeking && Math.abs(v.el.currentTime - target) > 1 / 60) { try { v.el.currentTime = target; } catch (e) {} }
      cover(v.el, v.el.videoWidth, v.el.videoHeight, 1 + (RM ? 0 : 0.02 * (1 - s.t)));
      return s;
    }
    const t = s.t, kb = RM ? 0 : 1;
    frame(s.i, 1.02 + 0.09 * ss(t) * kb, -0.015 * t * kb, 1);
    const a = ss((t - 0.22) / 0.6);
    if (a > 0) frame(s.i + 1, 1.06 - 0.04 * ss(t) * kb, 0.012 * (1 - t) * kb, a);
    return s;
  }
  let cur = 0;
  function chapter(i) {
    if (i === cur) return;
    const prev = caps[cur], next = caps[i];
    if (prev) { prev.classList.remove('is-on'); BM.kasa && BM.kasa(prev.querySelector('.kh'), false, true); }
    if (next) { next.classList.add('is-on'); BM.kasa && BM.kasa(next.querySelector('.kh'), true); }
    cur = i;
  }
  const fmt = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');
  function hudUp(p, s) {
    const ci = s.hold ? s.i : (s.t > 0.5 ? s.i + 1 : s.i);
    const txt = fmt(MIN[ci]); if (clock.textContent !== txt) { clock.textContent = txt; if (window.gsap && !RM) window.gsap.fromTo(clock, { yPercent: -40, opacity: .2 }, { yPercent: 0, opacity: 1, duration: .45, ease: 'back.out(2)' }); }   // время = глава (как в подписи)
    chn.textContent = 'KASA 0' + (ci + 1) + ' / 07';
    hud.forEach((f, k) => f.classList.toggle('on', k <= ci));
    chapter(ci);
    if (hint) hint.style.opacity = p > 0.02 ? 0 : 1;
    // конец фильма: полосатый тент раскатывается сверху и закрывает кадр
    if (awn) { const c = ss((p - 0.95) / 0.05); awn.style.transform = `scaleY(${c.toFixed(4)})`; }
  }
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) vids.forEach((v, i) => v && loadClip(i)); }, { rootMargin: '100% 0px' }).observe(sec);
  function progress() { const r = sec.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); }
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;
    if (!vis) return;
    p = progress();
    const k = RM ? 1 : 1 - Math.exp(-9 * dt), np = ps + (p - ps) * k;
    if (Math.abs(np - ps) > 1e-5 || dirty) { ps = Math.abs(p - np) < 1e-4 ? p : np; const s = draw(ps); hudUp(ps, s); dirty = false; }
  }
  requestAnimationFrame(loop);
  BM.film = { seg, get p() { return ps; } };
}
