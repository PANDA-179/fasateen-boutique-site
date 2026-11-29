import { DRESSES, WA_NUMBER, photo, srcset } from './data.js';
import { STATIC, T } from './i18n.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v) => Math.max(0, Math.min(1, v));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const byId = Object.fromEntries(DRESSES.map((d) => [d.id, d]));
const wa = (text) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
const STORY = ['yasmine', 'layali', 'annab'];

/* language */
let lang = new URLSearchParams(location.search).get('lang') || (() => { try { return localStorage.getItem('fb-lang'); } catch { return null; } })() || 'ar';
if (!T[lang]) lang = 'ar';
const t = () => T[lang], L = (o) => o[lang];

/* picked gowns, shared by every section */
const picked = new Set();
function toggle(id) { picked.has(id) ? picked.delete(id) : picked.add(id); sync(); }
function sync() {
  $$('[data-add]').forEach((b) => {
    const on = picked.has(b.dataset.add), n = L(byId[b.dataset.add].n);
    b.classList.toggle('added', on); b.setAttribute('aria-pressed', on);
    if (b.classList.contains('add')) { b.textContent = on ? '✓' : '+'; b.setAttribute('aria-label', on ? t().removeAria(n) : t().addAria(n)); }
    else b.textContent = on ? t().added : t().add;
  });
  $$('#pick input').forEach((i) => { i.checked = picked.has(i.value); });
  const c = $('#count'); c.textContent = picked.size; c.classList.toggle('on', picked.size > 0);
  if (picked.size) $('#eG').textContent = '';
}

/* every piece of text that depends on the language */
function render() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  for (const [sel, ar, en, html] of STATIC) {
    if (sel === 'title') { document.title = lang === 'ar' ? ar : en; continue; }
    const el = $(sel); if (el) el[html ? 'innerHTML' : 'textContent'] = lang === 'ar' ? ar : en;
  }
  [['#phPrev', 'prev'], ['#phNext', 'next'], ['#lbPrev', 'prev'], ['#lbNext', 'next'], ['#phZoom', 'zoom'], ['#lbX', 'close']].forEach(([q, k]) => $(q).setAttribute('aria-label', t()[k]));
  $('#lb').setAttribute('aria-label', t().galCap);
  const lb = $('#lang'); lb.textContent = t().langBtn; lb.lang = lang === 'ar' ? 'en' : 'ar'; lb.setAttribute('aria-label', t().langLabel);

  // chapters
  $('#copy').innerHTML = STORY.map((id, k) => { const d = byId[id];
    const chips = [...L(d.fabric).split(/[،,]/).slice(0, 2), t().cat[d.cat]].map((x) => `<span>${esc(x.trim())}</span>`).join('');
    return `<div class="txt"><div class="num" dir="ltr">0${k + 1} / 0${STORY.length}</div><h2>${esc(L(d.n))}</h2><div class="sub">${esc(L(d.sub))}</div><p>${esc(L(d.d))}</p><div class="chips">${chips}</div>
    <div class="acts"><button type="button" class="btn" data-add="${id}"></button><button type="button" class="link" data-try="${id}">${t().tryIt}</button></div></div>`; }).join('');
  txts = $$('.txt'); last = -1;
  $$('.gown .col img').forEach((im, k) => { im.alt = L(byId[STORY[k]].sub); });

  // strip, room thumbs, booking chips, times
  renderStrip();
  $('#thumbs').innerHTML = DRESSES.map((d) => `<button type="button" data-try="${d.id}" aria-label="${esc(L(d.n))}"><img src="${photo(d.photos[0])}" alt="" loading="lazy"></button>`).join('');
  $('#pick').innerHTML = DRESSES.map((d) => `<label><input type="checkbox" value="${d.id}"><span class="chip"><img src="${photo(d.photos[0])}" alt="" loading="lazy">${esc(L(d.n))}</span></label>`).join('');
  const ti = $('#time'), was = ti.selectedIndex;
  ti.innerHTML = `<option value="">${lang === 'ar' ? 'اختاري الوقت' : 'Choose a time'}</option>` + t().times.map((x) => `<option>${x}</option>`).join('');
  ti.selectedIndex = Math.max(0, was);
  ['eG', 'eD', 'eT', 'eN'].forEach((e) => { if ($('#' + e).textContent) $('#' + e).textContent = t()[e]; });
  if (current) fill(current);
  $('#footWa').href = wa(t().foot);
  if (!$('#done').hidden) buildRequest();
  sync(); chapters(); requestAnimationFrame(buildThread);
}
$('#lang').addEventListener('click', () => { lang = lang === 'ar' ? 'en' : 'ar'; try { localStorage.setItem('fb-lang', lang); } catch {} render(); });

/* sketch -> gown chapters (photos are built once) */
$('#gowns').innerHTML = STORY.map((id) => { const src = photo(byId[id].photos[0], 1200);
  const sk = photo(byId[id].photos[0]).replace('-640.webp', '-sketch.webp'); // the pencil look, baked once (a live SVG filter stuttered on phones)
  return `<div class="gown"><div class="rv sk"><img src="${sk}" alt=""></div><span class="paper-tag">CROQUIS</span><div class="rv col"><img src="${src}" alt=""></div><i class="seam"></i></div>`; }).join('');
$('#bars').innerHTML = STORY.map(() => '<i></i>').join('');
const ch = $('#ch'), gowns = $$('.gown'), bars = $$('#bars i'), na = $('#na'), nb = $('#nb');
let txts = [], last = -1;
const chTarget = () => { const r = ch.getBoundingClientRect(); return reduce ? 1 : clamp(-r.top / (r.height - innerHeight)); };
const put = new Map(); // write a style only when it changes
const set = (el, v) => { if (put.get(el) !== v) { put.set(el, v); el.style.transform = v; } };
const reveal = (el, hide, dir) => { const o = (dir * hide * 100).toFixed(3); set(el, `translate3d(0,${o}%,0)`); set(el.firstElementChild, `translate3d(0,${-o}%,0)`); };
function chapters(p = chTarget()) {
  const n = STORY.length;
  const i = Math.min(n - 1, Math.floor(p * n)), local = reduce ? 1 : clamp(p * n - i);
  if (i !== last) {
    gowns.forEach((g, k) => g.classList.toggle('on', k === i));
    txts.forEach((x, k) => x.classList.toggle('on', k === i));
    bars.forEach((b, k) => b.classList.toggle('on', k <= i));
    [na.textContent, nb.textContent] = t().notes[STORY[i]]; last = i;
  }
  const g = gowns[i], sk = clamp(local / .3), col = clamp((local - .38) / .45);
  reveal($('.sk', g), 1 - sk, -1); reveal($('.col', g), 1 - col, 1);
  const seam = $('.seam', g); set(seam, `translate3d(0,${((1 - col) * 100).toFixed(3)}%,0)`); seam.style.opacity = col > 0 && col < 1 ? 1 : 0;
  const on = sk > .6 && col < .45 ? 1 : 0; na.style.opacity = on; nb.style.opacity = on;
}

/* collection: a strip that drifts by itself; a touch or the mouse stops it so she can choose */
const strip = $('#strip'), track = $('#grid');
let filter = 'all', drawn = '', x = 0, period = 1, lastT = 0, paused = false, onScreen = false, resumeT = 0, drag = null, moved = false;
const CARD_SIZES = '(max-width: 820px) 62vw, 320px';
function card(d, clone) {
  const a = d.photos[0], b = d.photos[1] || a, ti = clone ? ' tabindex="-1"' : '';
  return `<article class="card" dir="${document.documentElement.dir}"${clone ? ' aria-hidden="true"' : ''}>
    <div class="ph" data-try="${d.id}" role="button"${clone ? ti : ' tabindex="0"'} aria-label="${esc(t().tryAria(L(d.n)))}"><img src="${photo(a)}" srcset="${srcset(a)}" sizes="${CARD_SIZES}" alt="${esc(L(d.sub))}" loading="lazy" draggable="false"><img src="${photo(b)}" srcset="${srcset(b)}" sizes="${CARD_SIZES}" alt="" loading="lazy" draggable="false"></div>
    <div class="meta"><div><h3>${esc(L(d.n))}</h3><small>${esc(L(d.sub))}</small></div><button type="button" class="add" data-add="${d.id}"${ti}></button></div>
  </article>`;
}
function renderStrip() {
  const list = DRESSES.filter((d) => filter === 'all' || d.cat === filter), n = list.length;
  track.innerHTML = list.map((d) => card(d, false)).join('') + list.map((d) => card(d, true)).join('');
  // repeat until one copy can scroll a full screen without a gap
  period = track.children[n].offsetLeft - track.children[0].offsetLeft || 1;
  const copies = Math.max(2, Math.ceil(strip.clientWidth / period) + 1);
  for (let k = 2; k < copies; k++) track.insertAdjacentHTML('beforeend', list.map((d) => card(d, true)).join(''));
  // same list again (late load, language): keep her place in the loop; a new filter starts at the first gown
  x = drawn === filter ? x % period : 0; drawn = filter; strip.scrollLeft = x; sync();
}
function drift(now) {
  const dt = lastT ? Math.min(50, now - lastT) : 16; lastT = now; // same speed at 60 and 120 Hz
  if (paused || reduce || !onScreen) x = strip.scrollLeft;
  else { x += dt * 0.027; strip.scrollLeft = x; }
  if (x >= period) { x -= period; strip.scrollLeft = x; } else if (x < 1 && paused && !drag) { x += period; strip.scrollLeft = x; }
  requestAnimationFrame(drift);
}
const pause = () => { paused = true; clearTimeout(resumeT); strip.classList.add('paused'); };
const resume = (ms) => { clearTimeout(resumeT); resumeT = setTimeout(() => { paused = false; strip.classList.remove('paused'); }, ms); };
strip.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pause(); });
strip.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !drag) resume(500); });
strip.addEventListener('touchstart', pause, { passive: true });
strip.addEventListener('touchend', () => resume(3000), { passive: true });
strip.addEventListener('focusin', pause);
strip.addEventListener('focusout', () => resume(800));
// mouse drag moves it by hand
strip.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button) return; drag = { x: e.clientX, s: strip.scrollLeft }; moved = false; });
addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 5) { moved = true; strip.classList.add('drag'); } if (moved) strip.scrollLeft = drag.s - dx; });
addEventListener('pointerup', () => { if (!drag) return; drag = null; strip.classList.remove('drag'); if (!strip.matches(':hover')) resume(500); });
strip.addEventListener('click', (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
new IntersectionObserver((es) => { onScreen = es[0].isIntersecting; }).observe(strip);
$$('.filters button').forEach((b) => b.addEventListener('click', () => {
  $$('.filters button').forEach((f) => f.setAttribute('aria-pressed', f === b)); filter = b.dataset.f; renderStrip();
}));

/* fitting room: the curtain closes, the gown changes, the curtain opens */
const booth = $('#booth'), roomImg = $('#roomImg');
let current = null, seen = false, shot = 0;
const multi = () => byId[current].photos.length > 1;
/* one gown's photos: the arrows, the row under the text and the full-screen viewer share one index */
function showShot(k, fade = true) {
  const d = byId[current], n = d.photos.length; shot = (k + n) % n;
  const src = photo(d.photos[shot], 1200);
  const swap = () => { roomImg.src = src; roomImg.alt = L(d.sub); roomImg.classList.remove('out'); };
  if (!roomImg.src.endsWith(src)) { if (fade && !reduce) { roomImg.classList.add('out'); setTimeout(swap, 220); } else swap(); }
  $('#phCount').textContent = n > 1 ? `${shot + 1} / ${n}` : '';
  booth.classList.toggle('multi', n > 1);
  $$('#rPhotos button').forEach((b) => b.setAttribute('aria-current', +b.dataset.shot === shot));
  if (!lbox.hidden) lbShow();
}
const lbox = $('#lb'), lbImg = $('#lbImg');
let lbFrom = null;
function lbShow() {
  const d = byId[current], n = d.photos.length;
  lbImg.src = photo(d.photos[shot], 1200); lbImg.alt = L(d.sub);
  $('#lbName').textContent = L(d.n); $('#lbCount').textContent = n > 1 ? `${shot + 1} / ${n}` : '';
  lbox.classList.toggle('multi', n > 1);
}
function lbOpen() { lbFrom = document.activeElement; lbox.hidden = false; lbShow(); document.body.style.overflow = 'hidden'; $('#lbX').focus(); }
function lbClose() { lbox.hidden = true; document.body.style.overflow = ''; lbFrom?.focus?.(); }
$('#phPrev').addEventListener('click', () => showShot(shot - 1));
$('#phNext').addEventListener('click', () => showShot(shot + 1));
$('#lbPrev').addEventListener('click', () => showShot(shot - 1));
$('#lbNext').addEventListener('click', () => showShot(shot + 1));
$('#phZoom').addEventListener('click', lbOpen);
roomImg.addEventListener('click', () => { if (booth.classList.contains('open')) lbOpen(); });
$('#lbX').addEventListener('click', lbClose);
lbox.addEventListener('click', (e) => { if (e.target === lbox) lbClose(); });
$('#rPhotos').addEventListener('click', (e) => { const b = e.target.closest('[data-shot]'); if (b) showShot(+b.dataset.shot); });
document.addEventListener('keydown', (e) => {
  if (lbox.hidden) return;
  const back = lang === 'ar' ? 'ArrowRight' : 'ArrowLeft', fwd = lang === 'ar' ? 'ArrowLeft' : 'ArrowRight';
  if (e.key === 'Escape') lbClose();
  else if (e.key === back) showShot(shot - 1);
  else if (e.key === fwd) showShot(shot + 1);
  else if (e.key === 'Tab') { const f = $$('button', lbox).filter((b) => b.offsetParent); const i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
});
// swipe between photos on the booth and in the viewer
[booth, lbox].forEach((el) => { let sx = null, sy = 0;
  el.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchend', (e) => { if (sx === null || !current || !multi()) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) showShot(shot + ((dx < 0) === (lang === 'ar') ? -1 : 1)); }, { passive: true });
});
function fill(id) {
  const d = byId[id], s = t().spec; if (id !== current) shot = 0; current = id;
  $('#rPhotos').innerHTML = d.photos.map((n, k) => `<button type="button" data-shot="${k}" aria-label="${esc(t().shotAria(k + 1, d.photos.length))}"><img src="${photo(n)}" alt="" loading="lazy"></button>`).join('');
  showShot(shot, false);
  $('#rName').textContent = L(d.n); $('#rSub').textContent = L(d.sub); $('#rDesc').textContent = L(d.d);
  $('#rSpec').innerHTML = [[s[0], d.fabric], [s[1], d.shape], [s[2], d.colors], [s[3], d.extra]].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(L(v))}</dd></div>`).join('');
  $('#rAdd').dataset.add = id;
  $$('#thumbs button').forEach((b) => b.setAttribute('aria-current', b.dataset.try === id));
  sync();
}
function tryOn(id, scroll) {
  if (scroll) $('#room').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  if (id === current) { booth.classList.add('open'); return; }
  booth.classList.remove('open');
  setTimeout(() => { fill(id); const open = () => booth.classList.add('open'); roomImg.decode ? roomImg.decode().then(open, open) : open(); }, reduce ? 0 : 950);
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-add]'); if (a) return toggle(a.dataset.add);
  const tr = e.target.closest('[data-try]'); if (tr) tryOn(tr.dataset.try, !tr.closest('#thumbs'));
});
document.addEventListener('keydown', (e) => { const tr = e.target.closest?.('.ph[data-try]'); if (tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tryOn(tr.dataset.try, true); } });
new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && !seen) { seen = true; setTimeout(() => booth.classList.add('open'), 400); } }), { threshold: .45 }).observe(booth);

/* booking */
$('#pick').addEventListener('change', (e) => { if (e.target.value) toggle(e.target.value); });
const today = (() => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); })();
$('#date').min = today;
const form = $('#form'), done = $('#done');
[['date', 'eD'], ['time', 'eT'], ['name', 'eN']].forEach(([f, e]) => $('#' + f).addEventListener('input', () => { $('#' + e).textContent = ''; }));
function buildRequest() {
  const m = t().msg, date = $('#date').value, name = $('#name').value.trim();
  const day = new Date(date + 'T12:00').toLocaleDateString(t().locale, { weekday: 'long', day: 'numeric', month: 'long' });
  const lines = [m.hi, m.gowns + [...picked].map((id) => L(byId[id].n)).join(t().sep), `${m.when}${day} · ${$('#time').value}`, m.name + name];
  const phone = $('#phone').value.trim(), note = $('#noteIn').value.trim();
  if (phone) lines.push(m.phone + phone);
  if (note) lines.push(m.note + note);
  const msg = lines.join('\n');
  $('#dTitle').textContent = t().doneTitle(name); $('#dMsg').textContent = msg; $('#dWa').href = wa(msg);
}
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const date = $('#date').value; let ok = true;
  if (!picked.size) { $('#eG').textContent = t().eG; ok = false; }
  if (!date || date < today) { $('#eD').textContent = t().eD; ok = false; }
  if (!$('#time').value) { $('#eT').textContent = t().eT; ok = false; }
  if (!$('#name').value.trim()) { $('#eN').textContent = t().eN; ok = false; }
  if (!ok) { form.querySelector('.err:not(:empty)')?.closest('fieldset, label')?.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); return; }
  buildRequest();
  form.hidden = true; done.hidden = false; done.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
});
$('#dEdit').addEventListener('click', () => { done.hidden = true; form.hidden = false; });

/* the gold thread from the first demo: it swings from side to side down the page as you scroll, behind the text */
// one small svg per swing, so only the piece being drawn changes; the knot moves by transform
const thread = $('#thread');
let pieces = [], len = 0, H = 1, knot = null, builtFor = '', vhW = 0, vhK = 0;
function buildThread() {
  const W = document.documentElement.clientWidth; H = document.documentElement.scrollHeight;
  if (W !== vhW) { vhW = W; vhK = innerHeight; } // a phone's address bar changes the height mid-scroll: keep the swing shape until the width changes
  const vh = vhK;
  if (builtFor === `${W}x${H}x${vh}`) return; builtFor = `${W}x${H}x${vh}`;
  const cx = W / 2, parts = [[`M ${cx} 0 C ${cx} ${vh * .12}, ${cx + 90} ${vh * .16}, ${cx + 60} ${vh * .22} S ${cx - 40} ${vh * .2}, ${cx} ${vh * .3}`, 0, vh * .3]];
  let y = vh * .3, side = 1;
  while (y < H - vh * .5) {
    const ny = Math.min(H - vh * .3, y + vh * .9), sx = W * (side > 0 ? .9 : .1);
    parts.push([`M ${cx} ${y} C ${cx} ${y + vh * .3}, ${sx} ${ny - vh * .45}, ${sx} ${ny - vh * .2} S ${cx} ${ny}, ${cx} ${ny}`, y, ny]);
    y = ny; side = -side;
  }
  thread.style.height = `${H}px`;
  thread.innerHTML = parts.map(([d, y0, y1]) => { const t = Math.floor(y0 - 8), h = Math.ceil(y1 - y0 + 16);
    return `<svg width="${W}" height="${h}" viewBox="0 ${t} ${W} ${h}" style="top:${t}px"><path d="${d}"/></svg>`; }).join('') + '<i class="knot"></i>';
  knot = $('.knot', thread); len = 0;
  pieces = $$('path', thread).map((p) => { const l = p.getTotalLength(), o = { p, l, at: len, s: null }; len += l; p.style.strokeDasharray = `${l} ${l + 2}`; p.style.strokeDashoffset = l; return o; });
  thShown = -1; drawThread(thTarget());
}
const thTarget = () => reduce ? 1 : clamp((scrollY + innerHeight * .75) / H);
function drawThread(f) {
  if (!len) return;
  const L = len * f; let tip = null;
  for (const o of pieces) {
    const s = L >= o.at + o.l ? 'full' : L <= o.at ? 'empty' : 'part';
    if (s === 'part') { o.p.style.strokeDashoffset = o.l - (L - o.at); tip = o; }
    else if (s !== o.s) o.p.style.strokeDashoffset = s === 'full' ? 0 : o.l;
    o.s = s;
  }
  const last = pieces[pieces.length - 1], pt = tip ? tip.p.getPointAtLength(L - tip.at) : (L <= 0 ? pieces[0].p.getPointAtLength(0) : last.p.getPointAtLength(last.l));
  knot.style.transform = `translate3d(${pt.x.toFixed(1)}px,${pt.y.toFixed(1)}px,0)`;
}

const hdr = $('#hdr');
/* one loop eases the thread and the chapters toward the scroll position, so a hard flick glides instead of jumping */
let raf = 0, prev = 0, chShown = -1, thShown = -1;
function loop(now) {
  const dt = Math.min(64, now - (prev || now - 16)); prev = now;
  const k = reduce ? 1 : 1 - Math.exp(-dt / 85);
  const ct = chTarget(), tt = thTarget();
  chShown = chShown < 0 ? ct : chShown + (ct - chShown) * k;
  thShown = thShown < 0 ? tt : thShown + (tt - thShown) * k;
  if (Math.abs(ct - chShown) < 2e-4) chShown = ct;
  if (Math.abs(tt - thShown) * len < .25) thShown = tt;
  chapters(chShown); drawThread(thShown);
  if (chShown !== ct || thShown !== tt) raf = requestAnimationFrame(loop); else { raf = 0; prev = 0; }
}
function frame() { hdr.classList.toggle('solid', scrollY > 40); if (!raf) raf = requestAnimationFrame(loop); }
addEventListener('scroll', frame, { passive: true });
addEventListener('resize', () => { buildThread(); frame(); });
addEventListener('load', () => { renderStrip(); buildThread(); frame(); });
new ResizeObserver(() => buildThread()).observe(document.body);
render(); fill('yasmine'); frame(); requestAnimationFrame(drift);
