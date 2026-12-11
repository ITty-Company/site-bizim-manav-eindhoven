// Winkel + Bestellen: каталог (Flip-фильтр), корзина «Jouw kist» (localStorage, общая с шапкой) → WhatsApp / bel / mail / kopieer.
// Цен нет: «dagprijs in de winkel». Сайт ничего не отправляет сам — человек отправляет готовый текст.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const BM = window.BM || {}, T = window.BM_CART || {}, g = window.gsap;
const store = BM.store || { get: () => ({}), set: () => {} };
const ams = () => (BM.ams ? BM.ams() : { wd: (new Date().getDay() + 6) % 7, m: new Date().getHours() * 60 + new Date().getMinutes() });
let S = store.get(); S.items = S.items || {}; S.form = S.form || {};
const save = () => store.set(S);
const ids = () => Object.keys(S.items).filter(id => S.items[id] && S.items[id].q > 0 && T.prods[id]);
const SEED = 'M0 -5c2.5 0 4 2.3 4 4.4 0 2.3-1.8 3.8-4 3.8s-4-1.5-4-3.8C-4 -2.7-2.5 -5 0 -5z';

/* ── дни ma–za и время 09:00–17:30 ── */
function fillDays(sel) {
  const now = new Date(), { wd, m } = ams(), out = [];
  for (let d = 0; d < 14 && out.length < 6; d++) {
    const dt = new Date(now); dt.setDate(now.getDate() + d); const w = (wd + d) % 7;
    if (w === 6 || (d === 0 && m > 17 * 60)) continue;
    const v = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    out.push({ v, today: d === 0, label: `${T.days_l[w]} ${dt.getDate()}-${dt.getMonth() + 1}` });
  }
  out.forEach(o => { const op = document.createElement('option'); op.value = o.v; op.textContent = o.label; if (o.today) op.dataset.today = '1'; sel.append(op); });
}
function fillTimes(daySel, timeSel) {
  const op = daySel.selectedOptions[0], keep = timeSel.value; timeSel.length = 1;
  if (!op || !op.value) return;
  const { m } = ams();
  for (let t = 9 * 60; t <= 17 * 60 + 30; t += 30) {
    if (op.dataset.today && t < m + 30) continue;
    const s = `${String(t / 60 | 0).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`, o = document.createElement('option'); o.value = o.textContent = s; timeSel.append(o);
  }
  if ([...timeSel.options].some(o => o.value === keep)) timeSel.value = keep;
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {
    const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0'; document.body.append(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {} ta.remove(); return ok;
  }
}
const flash = (btn, txt) => { const o = btn.textContent; btn.textContent = txt; setTimeout(() => btn.textContent = o, 1800); };
const invalid = (el, on) => el && (on ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid'));

function setQ(id, q, unit) {
  q = Math.max(0, Math.min(99, q));
  if (q === 0) delete S.items[id]; else S.items[id] = { ...(S.items[id] || {}), q, u: unit || (S.items[id] || {}).u || T.prods[id].u[0] };
  save(); render();
}
function fly(fromEl) {
  if (!g || BM.RM) return;
  const r = fromEl.getBoundingClientRect(), d = document.createElement('i'); d.className = 'fly';
  d.innerHTML = `<svg viewBox="-6 -6 12 12"><path d="${SEED}"/></svg>`; d.style.left = r.left + r.width / 2 + 'px'; d.style.top = r.top + 'px'; document.body.append(d);
  const tgt = ([...$$('[data-cart-n]')].find(b => b.offsetParent) || $('.kist-h') || fromEl).getBoundingClientRect();
  g.to(d, { left: tgt.left + tgt.width / 2, top: tgt.top + tgt.height / 2, rotate: 540, scale: .6, duration: .75, ease: 'power2.in', onComplete: () => d.remove() });
  g.fromTo(d, { y: 0 }, { y: -90, duration: .35, ease: 'power2.out', yoyo: true, repeat: 1 });
}

/* ── список корзины (общий для winkel и bestellen) ── */
const list = $('[data-list]'), empty = $('[data-empty]');
function render() {
  const all = ids(), n = all.length;
  if (empty) empty.hidden = n > 0;
  if (list) {
    list.innerHTML = '';
    all.forEach(id => {
      const it = S.items[id], P = T.prods[id], li = document.createElement('li');
      li.innerHTML = `<b></b><span class="qty"><button type="button" aria-label="−">−</button><b>${it.q}</b><button type="button" aria-label="+">+</button></span><select></select><input type="text" maxlength="80">`;
      li.querySelector('b').textContent = P.n;
      const sel = li.querySelector('select'); sel.setAttribute('aria-label', T.unit + ' — ' + P.n);
      P.u.forEach(u => { const o = document.createElement('option'); o.value = u; o.textContent = T.units[u]; sel.append(o); }); sel.value = it.u || P.u[0];
      sel.addEventListener('change', () => { it.u = sel.value; save(); syncCards(); });
      const inp = li.querySelector('input'); inp.placeholder = T.note_item; inp.value = it.note || ''; inp.setAttribute('aria-label', T.note_item + ' — ' + P.n);
      inp.addEventListener('input', () => { it.note = inp.value; save(); });
      const [dec, inc] = li.querySelectorAll('.qty button'); dec.addEventListener('click', () => setQ(id, it.q - 1)); inc.addEventListener('click', () => setQ(id, it.q + 1));
      list.append(li);
    });
  }
  const kn = $('[data-kist-n]'); if (kn) kn.textContent = n === 1 ? T.cart_n1 : n ? T.cart_n.replace('{n}', n) : '';
  $$('.kist-sl i').forEach((s, k) => s.classList.toggle('on', k < Math.min(7, n)));
  syncCards(); summary();
}
function syncCards() {
  $$('.tag').forEach(c => { const it = S.items[c.dataset.id], q = it ? it.q : 0;
    c.classList.toggle('is-in', q > 0); $('[data-add]', c).hidden = q > 0; $('.qty', c).hidden = q === 0; $('[data-q]', c).textContent = q;
    if (it && it.u) { const s = $('[data-unit]', c); if (s && s.value !== it.u) s.value = it.u; } });
}

/* ── сообщение ── */
const form = $('[data-form]');
const fld = n => form && (form.elements[n] || document.querySelector(`[name="${n}"][form="${form.id}"]`));
const days = $('[data-days]'), times = $('[data-times]'), err = $('[data-err]');
function lijst() { return ids().map(id => { const it = S.items[id]; return `${it.q} ${T.units[it.u] || ''} ${T.prods[id].n}${it.note ? ' (' + it.note + ')' : ''}`.replace(/\s+/g, ' '); }).join(', '); }
function message(strict, stepOnly) {
  invalid(fld('naam'), false); invalid(days, false); invalid(times, false); if (err) err.textContent = '';
  const need = stepOnly == null ? [0, 1, 2] : [stepOnly];
  if (strict) {
    if (need.includes(0) && !ids().length) { err.textContent = T.err_empty; return null; }
    if (need.includes(1) && (!days.value || !times.value)) { invalid(days, !days.value); invalid(times, !times.value); err.textContent = T.err_day; (days.value ? times : days).focus(); return null; }
    if (need.includes(2) && !fld('naam').value.trim()) { invalid(fld('naam'), true); err.textContent = T.err_name; fld('naam').focus(); return null; }
  }
  const tel = fld('tel') && fld('tel').value.trim();
  return T.msg.replace('{dag}', (days.selectedOptions[0] && days.value ? days.selectedOptions[0].textContent : '—')).replace('{tijd}', times.value || '—').replace('{lijst}', lijst() || '—')
    .replace('{opm}', (fld('opm').value.trim() || '—')).replace('{naam}', fld('naam').value.trim() + (tel ? ' (' + tel + ')' : ''));
}
function summary() { const s = $('[data-sum]'); if (s) s.textContent = message(false) || ''; }
function wireForm() {
  if (!form || !days) return;
  fillDays(days);
  ['naam', 'opm', 'tel'].forEach(k => { const f = fld(k); if (f && S.form[k] != null) f.value = S.form[k]; });
  if (S.form.dag && [...days.options].some(o => o.value === S.form.dag)) days.value = S.form.dag;
  fillTimes(days, times); if (S.form.tijd) { times.value = S.form.tijd; if (times.value !== S.form.tijd) times.value = ''; }
  const keep = () => { S.form = { naam: fld('naam').value, opm: fld('opm').value, tel: fld('tel') ? fld('tel').value : '', dag: days.value, tijd: times.value }; save(); summary(); };
  [fld('naam'), fld('opm'), fld('tel'), days, times].forEach(el => el && el.addEventListener('input', keep));
  days.addEventListener('change', () => { fillTimes(days, times); keep(); }); times.addEventListener('change', keep);
  const done = () => { const d = $('[data-done]'); if (d) { d.hidden = false; g && !BM.RM && g.from(d, { scale: .6, rotate: -6, opacity: 0, duration: .8, ease: 'back.out(2)' }); } };
  $$('[data-wa]').forEach(b => b.addEventListener('click', () => { const m = message(true); if (m) { window.open(`https://wa.me/${T.wa}?text=${encodeURIComponent(m)}`, '_blank', 'noopener'); done(); } }));
  $$('[data-call]').forEach(b => b.addEventListener('click', () => { location.href = `tel:${T.tel}`; }));
  $$('[data-mail]').forEach(b => b.addEventListener('click', () => { const m = message(true); if (m) { location.href = `mailto:${T.mail}?subject=${encodeURIComponent(T.mail_subj.replace('{naam}', fld('naam').value.trim()))}&body=${encodeURIComponent(m)}`; done(); } }));
  $$('[data-copy]').forEach(b => b.addEventListener('click', async e => { const btn = e.currentTarget, m = message(true); if (m && await copy(m)) { flash(btn, T.copied); done(); } }));
}

/* ── WINKEL ── */
function winkel() {
  const cards = $$('.tag'); if (!cards.length) return;
  cards.forEach(c => {
    const id = c.dataset.id, unit = () => ($('[data-unit]', c) || {}).value;
    $('[data-add]', c).addEventListener('click', e => { setQ(id, 1, unit()); fly(e.currentTarget); if (g && !BM.RM) g.fromTo(c, { rotate: -4 }, { rotate: 0, duration: 1, ease: 'elastic.out(1,.35)' }); });
    $('[data-inc]', c).addEventListener('click', () => setQ(id, (S.items[id]?.q || 0) + 1, unit()));
    $('[data-dec]', c).addEventListener('click', () => setQ(id, (S.items[id]?.q || 0) - 1));
    $('[data-unit]', c).addEventListener('change', () => { if (S.items[id]) { S.items[id].u = unit(); save(); render(); } });
  });
  const cl = $('[data-clear]'); if (cl) cl.addEventListener('click', () => { S.items = {}; save(); render(); });
  const fab = $('[data-fab]');
  if (fab && 'IntersectionObserver' in window) { const seen = new Set(); const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); fab.style.display = seen.size ? 'none' : ''; }); [$('#kist'), $('.ft'), $('.w-hero')].forEach(el => el && io.observe(el)); }
  // Flip-фильтр
  const chips = $$('.chip'), heads = $$('.cat-h');
  function filter(f) {
    chips.forEach(c => c.classList.toggle('is-on', c.dataset.f === f));
    const all = [...cards, ...heads], Flip = window.Flip, state = Flip && g && !BM.RM ? Flip.getState(all) : null;
    all.forEach(el => el.style.display = (f === 'all' || el.dataset.cat === f) ? '' : 'none');
    if (state) Flip.from(state, { duration: .6, ease: 'power2.inOut', scale: true, onEnter: els => g.fromTo(els, { opacity: 0, y: 30, rotate: 5 }, { opacity: 1, y: 0, rotate: 0, duration: .55 }), onLeave: els => g.to(els, { opacity: 0, duration: .2 }) });
    window.ScrollTrigger && setTimeout(() => window.ScrollTrigger.refresh(), 650);
  }
  chips.forEach(c => c.addEventListener('click', () => { filter(c.dataset.f); const d = $('[data-tags]'), y = d.getBoundingClientRect().top + scrollY - 150; if (scrollY > y) (BM.lenis ? BM.lenis.scrollTo(y) : scrollTo(0, y)); }));
  addEventListener('hashchange', () => filter('all'));
  // бирки качаются от курсора (маятник)
  if (g && !BM.RM && matchMedia('(pointer:fine)').matches) cards.forEach(c => c.addEventListener('mouseenter', e => { const r = c.getBoundingClientRect(), s = (e.clientX - r.left) / r.width > .5 ? -1 : 1; g.fromTo(c, { rotate: s * 3.5 }, { rotate: 0, duration: 1.4, ease: 'elastic.out(1,.25)', overwrite: true }); }));
}

/* ── BESTELLEN: 4 шага ── */
function steps() {
  const wrap = $('[data-steps]'); if (!wrap) return;
  const panes = $$('[data-step]', wrap), tabs = $$('[data-tab]'), prev = $('[data-prev]'), next = $('[data-next]'), sl = $$('.b-sl i');
  let cur = 0;
  const show = i => {
    cur = i; panes.forEach((p, k) => p.classList.toggle('is-on', k === i));
    tabs.forEach((t, k) => { t.classList.toggle('is-on', k === i); t.classList.toggle('is-done', k < i); });
    sl.forEach((s, k) => s.classList.toggle('on', k <= i));
    prev.disabled = i === 0; next.hidden = i === panes.length - 1; summary();
    if (g && !BM.RM) g.from(panes[i], { y: 24, opacity: 0, duration: .45, ease: 'power3.out' });
  };
  next.addEventListener('click', () => { if (message(true, cur) == null) return; show(Math.min(panes.length - 1, cur + 1)); });
  prev.addEventListener('click', () => { if (err) err.textContent = ''; show(Math.max(0, cur - 1)); });
  tabs.forEach((t, k) => t.addEventListener('click', () => { if (k <= cur) show(k); }));
  show(0);
}

winkel(); wireForm(); steps(); render();
addEventListener('storage', e => { if (e.key === BM.KEY) { S = store.get(); S.items = S.items || {}; S.form = S.form || {}; render(); } });
