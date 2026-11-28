import { DRESSES, T, SPEC, WA_NUMBER, photo, srcset } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};
const wide = matchMedia('(min-width: 900px)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

let lang = root.lang === 'ar' ? 'ar' : 'en';
const t = (k, vars) => {
  let s = (T[k] && T[k][lang]) || k;
  if (vars) for (const [a, b] of Object.entries(vars)) s = s.replaceAll(`{${a}}`, b);
  return s;
};
const L = (o) => o[lang];
const byId = Object.fromEntries(DRESSES.map((d) => [d.id, d]));
const TITLE = {
  en: 'Fasateen Boutique · Evening and bridal gowns in Egypt',
  ar: 'فساتين بوتيك · فساتين سهرة وزفاف في مصر',
};

/* picked gowns, kept on this device only */
const picked = new Set((() => {
  try { return JSON.parse(store.get('fb-picked') || '[]').filter((id) => byId[id]); } catch { return []; }
})());
const savePicked = () => store.set('fb-picked', JSON.stringify([...picked]));

const el = (tag, cls, attrs = {}) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};
const svgUse = (cls, id, box) => {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('class', cls);
  s.setAttribute('aria-hidden', 'true');
  if (box) s.setAttribute('viewBox', box);
  const p = document.createElementNS(ns, id ? 'use' : 'path');
  if (id) p.setAttribute('href', id);
  else p.setAttribute('d', 'M12 20.4s-7.6-4.7-7.6-10.4A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.6 2.6c0 5.7-7.6 10.4-7.6 10.4Z');
  s.append(p);
  return s;
};

/* gown cards */
function card(d, i) {
  const c = el('article', 'card');
  c.dataset.id = d.id;
  const ph = el('button', 'card-ph ph', { type: 'button' });
  const img = el('img', '', {
    src: photo(d.photos[0]), srcset: srcset(d.photos[0]), width: 640, height: 799, loading: 'lazy', alt: '',
    sizes: d.cat === 'bridal' ? '(min-width: 900px) 32vw, (min-width: 640px) 50vw, 100vw'
      : i === 0 ? '(min-width: 900px) 33vw, 100vw' : '(min-width: 900px) 33vw, 50vw',
  });
  ph.append(img);
  ph.addEventListener('click', () => openSheet(d.id, ph));
  const flag = el('span', 'card-flag', { 'aria-hidden': 'true' });
  const meta = el('div', 'card-meta');
  const txt = el('div');
  const h = el('h3', 'card-name');
  const sub = el('p', 'card-sub');
  txt.append(h, sub);
  const add = el('button', 'add', { type: 'button' });
  add.append(svgUse('', '', '0 0 24 24'));
  add.addEventListener('click', () => toggle(d.id));
  meta.append(txt, add);
  c.append(ph, flag, meta);
  return c;
}
function paintCard(c) {
  const d = byId[c.dataset.id];
  const on = picked.has(d.id);
  $('.card-ph', c).setAttribute('aria-label', t('card.open', { name: L(d.n) }));
  $('.card-ph img', c).alt = L(d.sub);
  $('.card-name', c).textContent = L(d.n);
  $('.card-sub', c).textContent = L(d.sub);
  $('.card-flag', c).textContent = t('card.added');
  const add = $('.add', c);
  add.setAttribute('aria-pressed', on);
  add.setAttribute('aria-label', `${on ? t('card.added') : t('card.add')}: ${L(d.n)}`);
  c.classList.toggle('is-picked', on);
}

/* chips in the booking form */
function chip(d) {
  const b = el('button', 'chip', { type: 'button' });
  b.dataset.id = d.id;
  b.append(el('img', '', { src: photo(d.photos[0]), width: 640, height: 799, loading: 'lazy', alt: '' }));
  const s = el('span');
  s.append(document.createTextNode(''), el('small'));
  b.append(s);
  b.addEventListener('click', () => toggle(d.id));
  return b;
}
function paintChip(b) {
  const d = byId[b.dataset.id];
  const s = $('span', b);
  s.firstChild.textContent = L(d.n);
  $('small', s).textContent = t(`cat.${d.cat}`);
  b.setAttribute('aria-pressed', picked.has(d.id));
}

const gridB = $('#grid-bridal');
const gridE = $('#grid-evening');
const chips = $('#chips');
DRESSES.filter((d) => d.cat === 'bridal').forEach((d, i) => gridB.append(card(d, i)));
DRESSES.filter((d) => d.cat === 'evening').forEach((d, i) => gridE.append(card(d, i)));
DRESSES.forEach((d) => chips.append(chip(d)));

function toggle(id) {
  picked.has(id) ? picked.delete(id) : picked.add(id);
  savePicked();
  paintPicked();
  if (picked.size) hideErr('gowns');
  staleDone();
}
function paintPicked() {
  $$('.card').forEach(paintCard);
  $$('.chip').forEach(paintChip);
  const n = picked.size;
  $$('[data-count]').forEach((c) => { c.textContent = n; c.hidden = !n; });
  $('[data-chosen]').textContent = n ? `${t('chosen', { n })}: ${[...picked].map((id) => L(byId[id].n)).join(lang === 'ar' ? '، ' : ', ')}` : '';
  $('[data-bar-t]').textContent = n ? t('bar.count', { n }) : t('bar.none');
  if (sheetId) paintSheetAdd();
}

/* language */
function applyLang() {
  root.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = TITLE[lang];
  $$('[data-t]').forEach((n) => { n.textContent = t(n.dataset.t); });
  $$('[data-t-aria]').forEach((n) => n.setAttribute('aria-label', t(n.dataset.tAria)));
  paintPicked();
  paintWa();
  if (sheetId) paintSheet();
  if (!$('#done').hidden) showDone(false);
}
$('[data-lang]').addEventListener('click', () => {
  lang = lang === 'ar' ? 'en' : 'ar';
  store.set('fb-lang', lang);
  applyLang();
});

/* header, menu, phone bar */
const hdr = $('#hdr');
const hero = $('.hero');
const book = $('#book');
const bar = $('#bar');
const menu = $('#menu');
const menuBtn = $('[data-menu-btn]');
bar.hidden = false;

function onScroll() {
  const y = scrollY;
  hdr.classList.toggle('is-solid', y > 8 || !menu.hidden);
  const r = book.getBoundingClientRect();
  const atBook = r.top < innerHeight * 0.85 && r.bottom > 0;
  const foot = $('.foot').getBoundingClientRect().top < innerHeight;
  bar.classList.toggle('is-up', y > hero.offsetHeight * 0.6 && !atBook && !foot && menu.hidden);
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);

function setMenu(open) {
  menu.hidden = !open;
  menu.classList.toggle('is-open', open);
  menuBtn.setAttribute('aria-expanded', open);
  root.classList.toggle('is-locked', open);
  onScroll();
  if (open) $('a', menu).focus();
}
menuBtn.addEventListener('click', () => setMenu(menu.hidden));
$$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); }
});
wide.addEventListener('change', () => { if (wide.matches && !menu.hidden) setMenu(false); });

/* WhatsApp links */
const wa = (text) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
function paintWa() {
  $$('[data-wa-direct]').forEach((a) => {
    a.href = wa(t('msg.wa'));
    a.target = '_blank';
    a.rel = 'noopener';
  });
}

/* gown sheet */
const sheet = $('#sheet');
const track = $('[data-track]');
const dots = $('[data-dots]');
let sheetId = null;
let opener = null;

function openSheet(id, from) {
  sheetId = id;
  opener = from;
  const d = byId[id];
  track.replaceChildren(...d.photos.map((n) => {
    const f = el('figure');
    f.append(el('img', '', { src: photo(n, 1200), srcset: srcset(n), sizes: '(min-width: 900px) 640px, 100vw', width: 1200, height: 1499, alt: '' }));
    return f;
  }));
  dots.replaceChildren(...d.photos.map(() => el('i')));
  dots.hidden = d.photos.length < 2;
  paintSheet();
  root.classList.add('is-locked');
  sheet.showModal();
  track.scrollLeft = 0;
  sheet.scrollTop = 0;
  paintDots();
  $('[data-sheet-close]').focus();
}
function paintSheet() {
  const d = byId[sheetId];
  $('[data-sheet-cat]').textContent = t(`cat.${d.cat}`);
  $('[data-sheet-name]').textContent = L(d.n);
  $('[data-sheet-sub]').textContent = L(d.sub);
  $('[data-sheet-d]').textContent = L(d.d);
  $('[data-sheet-spec]').replaceChildren(...Object.keys(SPEC).map((k) => {
    const row = el('div');
    const dt = el('dt'); dt.textContent = L(SPEC[k]);
    const dd = el('dd'); dd.textContent = L(d[k]);
    row.append(dt, dd);
    return row;
  }));
  $$('img', track).forEach((img, i) => { img.alt = i === 0 ? `${L(d.n)}, ${L(d.sub)}` : t('sheet.photo', { i: i + 1, n: d.photos.length }); });
  paintSheetAdd();
  paintDots();
}
function paintSheetAdd() {
  const b = $('[data-sheet-add]');
  const on = picked.has(sheetId);
  b.textContent = on ? t('card.added') : t('card.add');
  b.setAttribute('aria-pressed', on);
  b.classList.toggle('btn-line', on);
}
const slide = () => Math.round(Math.abs(track.scrollLeft) / (track.clientWidth || 1));
function paintDots() {
  const n = track.children.length;
  const i = Math.min(slide(), n - 1);
  $$('i', dots).forEach((d, k) => d.classList.toggle('is-on', k === i));
  $('[data-prev]').disabled = i <= 0;
  $('[data-next]').disabled = i >= n - 1;
  $('[data-prev]').hidden = $('[data-next]').hidden = n < 2;
}
function go(step) {
  const n = track.children.length;
  const i = Math.max(0, Math.min(n - 1, slide() + step));
  track.children[i].scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'nearest', inline: 'start' });
}
track.addEventListener('scroll', () => requestAnimationFrame(paintDots), { passive: true });
$('[data-prev]').addEventListener('click', () => go(-1));
$('[data-next]').addEventListener('click', () => go(1));
track.addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  const fwd = e.key === 'ArrowRight';
  go((fwd !== (root.dir === 'rtl')) ? 1 : -1);
});
$('[data-sheet-close]').addEventListener('click', () => sheet.close());
sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
sheet.addEventListener('close', () => {
  root.classList.remove('is-locked');
  sheetId = null;
  if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
});
$('[data-sheet-add]').addEventListener('click', () => toggle(sheetId));
$('[data-sheet-book]').addEventListener('click', (e) => {
  e.preventDefault();
  if (sheetId && !picked.has(sheetId)) toggle(sheetId);
  opener = null;
  sheet.close();
  book.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
});

/* the craft photograph develops once */
const dev = $$('[data-develop]');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-dev'); io.unobserve(e.target); }
  }), { threshold: 0.3 });
  dev.forEach((n) => io.observe(n));
} else dev.forEach((n) => n.classList.add('is-dev'));

/* fitting chapters: the step in the middle of the screen sets the frame */
const steps = $$('[data-step]');
const frames = $$('.fit-frame img');
function setStep(i) {
  steps.forEach((s, k) => s.classList.toggle('is-on', k === i));
  frames.forEach((f, k) => f.classList.toggle('is-on', k === i));
}
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) setStep(+e.target.dataset.step);
  }), { rootMargin: '-45% 0px -45% 0px' });
  steps.forEach((s) => io.observe(s));
}

/* booking */
const form = $('#book-form');
const done = $('#done');
const f = (id) => $(`#f-${id}`);
const pad = (n) => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
f('day').min = today();
f('occ').min = today();

const loc = () => (lang === 'ar' ? 'ar-EG' : 'en-GB');
const asDate = (v) => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d); };
const fmtDay = (v) => new Intl.DateTimeFormat(loc(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(asDate(v));
const fmtTime = (v) => { const [h, m] = v.split(':').map(Number); return new Intl.DateTimeFormat(loc(), { hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(2000, 0, 1, h, m)); };

function showErr(key, msg, input) {
  const p = $(`#err-${key}`);
  p.textContent = msg;
  p.hidden = false;
  if (input) input.setAttribute('aria-invalid', 'true');
}
function hideErr(key) {
  const p = $(`#err-${key}`);
  if (!p) return;
  p.hidden = true;
  p.textContent = '';
  const input = { day: f('day'), time: f('time'), name: f('name') }[key];
  if (input) input.removeAttribute('aria-invalid');
}
function check() {
  const bad = [];
  if (!picked.size) { showErr('gowns', t('err.gowns')); bad.push($('.chip')); } else hideErr('gowns');
  const day = f('day').value;
  if (!day) { showErr('day', t('err.day'), f('day')); bad.push(f('day')); }
  else if (day < today()) { showErr('day', t('err.past'), f('day')); bad.push(f('day')); }
  else hideErr('day');
  if (!f('time').value) { showErr('time', t('err.time'), f('time')); bad.push(f('time')); } else hideErr('time');
  if (!f('name').value.trim()) { showErr('name', t('err.name'), f('name')); bad.push(f('name')); } else hideErr('name');
  return bad;
}
function message() {
  const lines = [t('msg.hello'), ''];
  lines.push(`${t('msg.gowns')}:`);
  [...picked].forEach((id) => lines.push(`- ${L(byId[id].n)} (${L(byId[id].sub)})`));
  lines.push('');
  lines.push(`${t('msg.day')}: ${fmtDay(f('day').value)}`);
  lines.push(`${t('msg.time')}: ${fmtTime(f('time').value)}`);
  if (f('occ').value) lines.push(`${t('msg.occasion')}: ${fmtDay(f('occ').value)}`);
  lines.push(`${t('msg.name')}: ${f('name').value.trim()}`);
  if (f('phone').value.trim()) lines.push(`${t('msg.phone')}: ${f('phone').value.trim()}`);
  if (f('notes').value.trim()) lines.push(`${t('msg.notes')}: ${f('notes').value.trim()}`);
  return lines.join('\n');
}
function showDone(move = true) {
  const text = message();
  $('[data-done-h]').textContent = t('done.h', { name: f('name').value.trim() });
  $('[data-msg]').textContent = text;
  $('[data-wa-send]').href = wa(text);
  done.hidden = false;
  if (move) {
    done.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
    done.focus({ preventScroll: true });
  }
}
function staleDone() { if (!done.hidden) done.hidden = true; }

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const bad = check();
  if (bad.length) {
    staleDone();
    bad[0].focus();
    return;
  }
  showDone();
});
form.addEventListener('input', (e) => {
  const id = e.target.id && e.target.id.replace('f-', '');
  if (id && e.target.value) hideErr(id);
  staleDone();
});

$('[data-copy]').addEventListener('click', async (e) => {
  const b = e.currentTarget;
  const text = $('[data-msg]').textContent;
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch {
    const ta = el('textarea', 'sr');
    ta.value = text;
    document.body.append(ta);
    ta.select();
    try { ok = document.execCommand('copy'); } catch {}
    ta.remove();
  }
  if (ok) {
    b.textContent = t('done.copied');
    setTimeout(() => { b.textContent = t('done.copy'); }, 2000);
  }
});

/* start */
applyLang();
onScroll();
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('is-entering')));
