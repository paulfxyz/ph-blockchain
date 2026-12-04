// Motion and effects. Everything is optional: content is visible and usable without any of it.
import { t, onLang } from './i18n.js?v=d1551411';

const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
const mqFine = matchMedia('(pointer: fine)');
const reduced = () => mqReduce.matches;
const serious = () => document.body.classList.contains('serious');
const ease = 'cubic-bezier(.16,1,.3,1)';

/* ---------- small helpers other modules use ---------- */
export function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); el.addEventListener('animationend', () => el.classList.remove(cls), { once: true }); }

// Tween a number inside an element. Interruptible: a new target continues from the value currently on screen.
const tweens = new WeakMap();
export function tween(el, to, { dec = 0, dur = 480 } = {}) {
  const fmtv = v => v.toFixed(dec);
  const prev = tweens.get(el); if (prev) cancelAnimationFrame(prev.raf);
  const from = prev ? prev.cur : Number(el.dataset.v ?? to);
  el.dataset.v = String(to);
  if (reduced() || from === to) { el.textContent = fmtv(to); tweens.set(el, { cur: to, raf: 0 }); return; }
  const t0 = performance.now(); const st = { cur: from, raf: 0 }; tweens.set(el, st);
  const step = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); st.cur = from + (to - from) * e; el.textContent = fmtv(st.cur); if (k < 1) st.raf = requestAnimationFrame(step); else { el.textContent = fmtv(to); st.cur = to; } };
  st.raf = requestAnimationFrame(step);
}

// FLIP: run mutate(), then slide every keyed row from where it was to where it is now.
export function flip(rows, mutate, { dur = 520 } = {}) {
  const before = new Map(rows().map(r => [r.dataset.k, r.getBoundingClientRect().top]));
  mutate();
  if (reduced()) return;
  rows().forEach(r => {
    const was = before.get(r.dataset.k); if (was === undefined) return;
    const dy = was - r.getBoundingClientRect().top; if (Math.abs(dy) < 2) return;
    r.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: dur, easing: 'cubic-bezier(.4,0,.2,1)' });
    const cell = r.querySelector('td:first-child'); if (cell) cell.animate([{ background: dy > 0 ? '#cfe6d8' : '#f3c9bf' }], { duration: 1200, easing: 'ease-out' });
  });
}

/* ---------- paw prints under the pointer (mouse only) and under a tap (touch) ---------- */
const prints = []; let pIdx = 0;
function printEl() {
  if (prints.length < 16) { const d = document.createElement('div'); d.className = 'paw-print'; d.setAttribute('aria-hidden', 'true'); document.body.append(d); prints.push(d); return d; }
  return prints[pIdx++ % prints.length];
}
function stampPaw(x, y, deg, cls = '') {
  const d = printEl(); const sz = cls ? 17 : 11;
  d.className = 'paw-print ' + cls; d.style.transform = `translate(${x - sz}px,${y - sz}px) rotate(${deg}deg)`;
  void d.offsetWidth; d.classList.add('on');
}
function initTrail() {
  let lx = null, ly = null, dist = 0, side = 1;
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || !mqFine.matches || reduced() || serious()) { lx = null; return; }
    if (lx === null) { lx = e.clientX; ly = e.clientY; return; }
    const dx = e.clientX - lx, dy = e.clientY - ly, d = Math.hypot(dx, dy); dist += d; lx = e.clientX; ly = e.clientY;
    if (dist < 52) return; dist = 0; side = -side;
    const ang = Math.atan2(dy, dx), nx = -Math.sin(ang), ny = Math.cos(ang);
    stampPaw(e.clientX + nx * 9 * side, e.clientY + ny * 9 * side, ang * 180 / Math.PI + 90);
  }, { passive: true });
  document.addEventListener('pointerleave', () => { lx = null; });
  addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || reduced() || serious()) return;
    stampPaw(e.clientX, e.clientY, (Math.random() - .5) * 50, 'tap');
  }, { passive: true });
}
function pawBurst(cx, cy) { for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, r = 46 + (i % 3) * 22; setTimeout(() => stampPaw(cx + Math.cos(a) * r, cy + Math.sin(a) * r, a * 180 / Math.PI + 90, 'tap'), i * 40); } }

/* ---------- the kitty: eyes follow the pointer, a click counts a kitty ---------- */
function initKitty() {
  let tx = 0, ty = 0, raf = 0, hasPointer = false;
  const look = () => {
    raf = 0;
    document.querySelectorAll('.kitty').forEach(svg => {
      const r = svg.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
      const cx = r.left + r.width / 2, cy = r.top + r.height * .52, dx = tx - cx, dy = ty - cy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 260), m = 11;
      svg.querySelectorAll('.eye').forEach(e => { e.style.transform = `translate(${(dx / d) * k * m}px,${(dy / d) * k * m * .8}px)`; });
    });
  };
  addEventListener('pointermove', e => { if (reduced() || serious()) return; hasPointer = true; tx = e.clientX; ty = e.clientY; if (!raf) raf = requestAnimationFrame(look); }, { passive: true });
  // without a pointer (touch), the eyes wander now and then
  setInterval(() => { if (hasPointer || reduced() || serious() || document.hidden) return; document.querySelectorAll('.kitty .eye').forEach(e => { e.style.transform = `translate(${(Math.random() - .5) * 18}px,${(Math.random() - .5) * 10}px)`; }); }, 2600);
  document.querySelectorAll('.eye').forEach(e => { e.style.transition = 'transform .22s ease-out'; });

  const btn = document.getElementById('mascotBtn'), st = document.getElementById('sticker'), txt = document.getElementById('stickerTxt'); if (!btn) return;
  let n = 0;
  const label = () => { if (n) txt.textContent = t('KITTIES COUNTED: {n}', { n }); };
  onLang(label);
  btn.addEventListener('click', e => {
    n++; label();
    const box = btn.parentElement; const p = document.createElement('span'); p.className = 'plus'; p.textContent = '+1'; p.setAttribute('aria-hidden', 'true'); box.append(p); setTimeout(() => p.remove(), 950);
    if (!reduced()) { btn.classList.remove('squish'); void btn.offsetWidth; btn.classList.add('squish'); restart(st, 'tick'); }
    if (n % 10 === 0 && !reduced()) { const r = btn.getBoundingClientRect(); pawBurst(r.left + r.width / 2, r.top + r.height / 2); }
  });
}

/* ---------- reveal on scroll (opacity and blur only, so nothing shifts) and count-up numbers ---------- */
const REVEAL = 'section>.wrap>h2,section>.wrap>.lead,.stat,.cards>.card,.two>.card,.plane,.timeline>.card,.steps>.card,.three-n>div,.tw,.tabs,details.ps,#ob>details';
let io = null, cio = null;
export function revealScan(root = document, instant = false) {
  const items = [...root.querySelectorAll(REVEAL)].filter(el => !el.classList.contains('rv') && !el.closest('.menu') && !el.closest('.hero'));
  items.forEach(el => {
    const sibs = el.parentElement ? [...el.parentElement.children].filter(c => c.matches(REVEAL)) : [el];
    el.style.setProperty('--rv', Math.min(5, Math.max(0, sibs.indexOf(el))));
    el.classList.add('rv');
    if (instant || !io) el.classList.add('in', 'done'); else io.observe(el);
  });
}
function initReveal() {
  if (!('IntersectionObserver' in window)) return;
  io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const el = e.target; io.unobserve(el); el.classList.add('in'); el.addEventListener('transitionend', () => el.classList.add('done'), { once: true }); }), { threshold: .08, rootMargin: '0px 0px -6% 0px' });
  revealScan(document, reduced());
  // count-up for the headline numbers
  const parse = s => { const m = s.match(/^(\D*)(\d[\d,]*(?:\.\d+)?)(.*)$/); return m ? { pre: m[1], num: +m[2].replace(/,/g, ''), suf: m[3], dec: (m[2].split('.')[1] ?? '').length } : null; };
  cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; cio.unobserve(e.target); const el = e.target, p = el._cu; if (!p) return;
    if (reduced()) { el.textContent = p.final; return; }
    const t0 = performance.now(), dur = 900; const step = now => { const k = Math.min(1, (now - t0) / dur), v = p.num * (1 - Math.pow(1 - k, 3)); el.textContent = k < 1 ? p.pre + v.toFixed(p.dec) + p.suf : p.final; if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
  }), { threshold: .6 });
  document.querySelectorAll('.stat b:not([data-nocount])').forEach(el => { const p = parse(el.textContent.trim()); if (!p) return; el._cu = { ...p, final: el.textContent.trim() }; const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = el._cu.final; el.before(sr); el.setAttribute('aria-hidden', 'true'); el.textContent = p.pre + (0).toFixed(p.dec) + p.suf; cio.observe(el); });
}

export function initFx() {
  initTrail(); initKitty(); initReveal();
}
