// Full-window menu: sections, preview, search, language, voice and calls to action in one place.
import { t, onLang, getLang } from './i18n.js?v=d1551411';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');

export function initMenu({ setLang, setMode, getMode }) {
  const btn = $('#menuBtn'), menu = $('#menu'), scroller = $('#menuScroll'), page = $('#page'), skip = $('.skip');
  const q = $('#menuQ'), groups = $('#menuGroups'), none = $('#menuNone');
  const links = $$('.ml', menu);
  let state = 'closed', target = 'closed', anim = null, geo = { x: 0, y: 0, r: 0 };

  /* stagger order: left column rows together, then the side column */
  q.parentElement.style.setProperty('--i', 0);
  $$('.mg', menu).forEach((g, gi) => $$('li', g).forEach((li, k) => li.style.setProperty('--i', 1 + k + (gi > 1 ? 1 : 0))));
  [$('.pvbox'), ...$$('.pref'), ...$$('.menu-ctas>*'), $('.menu-foot')].forEach((n, i) => n && n.style.setProperty('--i', 1 + i));

  /* the cat in the preview card is a copy of the hero cat, so its eyes follow the pointer too */
  const hero = $('#heroKitty'), slot = $('#menuCat');
  if (hero && slot) { const c = hero.cloneNode(true); c.removeAttribute('id'); c.setAttribute('aria-hidden', 'true'); c.removeAttribute('role'); c.removeAttribute('aria-label'); c.removeAttribute('data-ta'); slot.append(c); }

  /* external links open in a new tab; internal ones close the menu and scroll */
  links.forEach(a => { if (/^https?:/.test(a.getAttribute('href'))) { a.target = '_blank'; a.rel = 'noopener'; } });
  $$('.btn[href^="http"]', menu).forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });
  menu.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    e.preventDefault(); const id = a.getAttribute('href').slice(1), el = document.getElementById(id);
    finish(() => { if (el) { el.scrollIntoView({ behavior: mqReduce.matches ? 'auto' : 'smooth', block: 'start' }); try { history.replaceState(null, '', '#' + id); } catch { /* sandboxed frame */ } el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); } });
  });

  /* ---------- open and close: a circle grows from the button; interrupting reverses it from where it is ---------- */
  function circle(r) { return `circle(${Math.max(0, r)}px at ${geo.x}px ${geo.y}px)`; }
  function run(opening) {
    const reduce = mqReduce.matches;
    const frames = reduce ? [{ opacity: 0 }, { opacity: 1 }] : [{ clipPath: circle(0) }, { clipPath: circle(geo.r) }];
    anim = menu.animate(frames, { duration: reduce ? 160 : opening ? 640 : 420, easing: opening ? 'cubic-bezier(.16,1,.3,1)' : 'cubic-bezier(.4,0,.2,1)', fill: 'both', direction: opening ? 'normal' : 'reverse' });
    anim.onfinish = () => { const a = anim; anim = null; if (target === 'open') { state = 'open'; a.cancel(); } else { state = 'closed'; a.cancel(); menu.hidden = true; menu.classList.remove('is-open'); } };
  }
  function open(mode = 'pointer') {
    if (target === 'open') return; target = 'open';
    if (state === 'closing' && anim) { state = 'opening'; setOpenUi(true); anim.reverse(); return; }
    const r = btn.getBoundingClientRect(); geo = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: 0 }; geo.r = Math.hypot(Math.max(geo.x, innerWidth - geo.x), Math.max(geo.y, innerHeight - geo.y)) + 8;
    menu.hidden = false; menu.classList.add('is-open'); scroller.scrollTop = 0; setOpenUi(true); state = 'opening'; run(true); markCurrent();
    requestAnimationFrame(() => (mode === 'search' ? q : mode === 'key' ? (visibleLinks()[0] ?? menu) : menu).focus({ preventScroll: true }));
  }
  function close() {
    if (target === 'closed') return; target = 'closed';
    if (state === 'opening' && anim) { state = 'closing'; setOpenUi(false); anim.reverse(); return; }
    state = 'closing'; setOpenUi(false); run(false);
  }
  // close, then run fn on the next frame: the page scrolls under the collapsing circle
  function finish(fn) { close(); requestAnimationFrame(fn); }
  function setOpenUi(on) {
    document.documentElement.classList.toggle('menu-open', on); btn.setAttribute('aria-expanded', String(on));
    page.inert = on; if (skip) skip.inert = on;
    if (!on) { q.value = ''; filter(); idle(); btn.focus({ preventScroll: true }); }
  }
  btn.addEventListener('click', e => { target === 'open' ? close() : open(e.detail === 0 ? 'key' : 'pointer'); });
  $('.logo').addEventListener('click', e => { if (target === 'open') { e.preventDefault(); finish(() => scrollTo({ top: 0, behavior: mqReduce.matches ? 'auto' : 'smooth' })); } });

  /* ---------- keyboard ---------- */
  const visibleLinks = () => links.filter(a => !a.closest('li').hidden);
  const focusables = () => [$('.logo'), btn, ...$$('a[href],button:not([disabled]),input,[tabindex="0"]', menu).filter(el => el.offsetParent !== null && !el.closest('[hidden]') && el.tabIndex >= 0)];
  document.addEventListener('keydown', e => {
    if (target !== 'open') { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !e.metaKey && !e.ctrlKey) { e.preventDefault(); open('search'); } return; }
    if (e.key === 'Escape') { e.preventDefault(); if (document.activeElement === q && q.value) { q.value = ''; filter(); } else close(); return; }
    if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); q.focus(); q.select(); return; }
    if (e.key === 'Tab') { const f = focusables(); const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); } return; }
    const vl = visibleLinks(), cur = vl.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!vl.length) return; const inSeg = document.activeElement.closest('.seg'); if (inSeg) return; e.preventDefault();
      if (document.activeElement === q) { (e.key === 'ArrowDown' ? vl[0] : vl[vl.length - 1]).focus(); return; }
      if (cur < 0) { vl[0].focus(); return; }
      if (e.key === 'ArrowUp' && cur === 0) { q.focus(); return; }
      vl[(cur + (e.key === 'ArrowDown' ? 1 : -1) + vl.length) % vl.length].focus();
    } else if ((e.key === 'Home' || e.key === 'End') && cur >= 0) { e.preventDefault(); vl[e.key === 'Home' ? 0 : vl.length - 1].focus(); }
    else if (e.key === 'Enter' && document.activeElement === q) { e.preventDefault(); vl[0]?.click(); }
  });

  /* ---------- search ---------- */
  function filter() {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean); let any = false;
    $$('.mg', menu).forEach(g => {
      let n = 0;
      $$('li', g).forEach(li => { const a = $('.ml', li), hay = (a.textContent + ' ' + ($('.pv', li)?.textContent ?? '') + ' ' + (a.dataset.k ?? '')).toLowerCase(); const ok = words.every(w => hay.includes(w)); li.hidden = !ok; if (ok) n++; });
      g.hidden = n === 0; if (n) any = true;
    });
    none.hidden = any;
  }
  q.addEventListener('input', filter);

  /* ---------- preview card ---------- */
  const idleBox = $('#pvIdle'), live = $('#pvLive');
  function idle() { live.hidden = true; idleBox.hidden = false; }
  function preview(a) {
    const pv = $('.pv', a.closest('li')); if (!pv) return;
    $('#pvTitle').textContent = a.textContent.trim(); $('#pvDesc').textContent = $('p:not(.chips)', pv)?.textContent ?? '';
    const chips = $('.chips', pv)?.textContent.split('·').map(s => s.trim()).filter(Boolean) ?? [];
    const ul = $('#pvChips'); ul.innerHTML = ''; chips.forEach(c => { const li = document.createElement('li'); li.textContent = c; ul.append(li); });
    idleBox.hidden = true; live.hidden = false; live.style.animation = 'none'; void live.offsetWidth; live.style.animation = '';
  }
  links.forEach(a => { a.addEventListener('mouseenter', () => preview(a)); a.addEventListener('focus', () => preview(a)); });
  groups.addEventListener('mouseleave', () => { if (!groups.contains(document.activeElement)) idle(); });
  groups.addEventListener('focusout', e => { if (!groups.contains(e.relatedTarget)) idle(); });

  /* ---------- where you are ---------- */
  const secs = links.map(a => [a, document.getElementById(a.dataset.sec)]).filter(([, s]) => s);
  let ticking = false;
  function markCurrent() {
    let cur = null; for (const [a, s] of secs) if (s.getBoundingClientRect().top <= innerHeight * .4) cur = a;
    links.forEach(a => { if (a === cur) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
  }
  addEventListener('scroll', () => { if (ticking || target === 'open') return; ticking = true; requestAnimationFrame(() => { ticking = false; markCurrent(); }); }, { passive: true });

  /* ---------- language and voice ---------- */
  function seg(el, attr, onPick) {
    const bs = $$('button', el);
    const sync = v => bs.forEach(b => { const on = b.dataset[attr] === v; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    bs.forEach(b => b.addEventListener('click', () => onPick(b.dataset[attr])));
    el.addEventListener('keydown', e => { if (!/Arrow(Left|Right|Up|Down)/.test(e.key)) return; e.preventDefault(); const i = bs.findIndex(b => b.getAttribute('aria-checked') === 'true'); const n = bs[(i + (/Left|Up/.test(e.key) ? -1 : 1) + bs.length) % bs.length]; n.focus(); n.click(); });
    return sync;
  }
  const syncLang = seg($('#segLang'), 'lang', l => setLang(l));
  const syncVoice = seg($('#segVoice'), 'mode', m => setMode(m === 'serious'));
  syncLang(getLang()); syncVoice(getMode() ? 'serious' : 'fun');
  onLang(l => syncLang(l));
  addEventListener('phb:mode', e => syncVoice(e.detail ? 'serious' : 'fun'));

  /* ---------- copy link ---------- */
  const copy = $('#copyLink'); let copyTimer = 0;
  copy.addEventListener('click', async () => {
    const url = location.href.split('#')[0]; let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch { try { const ta = document.createElement('textarea'); ta.value = url; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.append(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); } catch { ok = false; } }
    const was = copy.dataset.was ?? copy.innerHTML; copy.dataset.was = was; copy.textContent = ok ? t('Link copied') : t('Copy failed');
    clearTimeout(copyTimer); copyTimer = setTimeout(() => { copy.innerHTML = was; delete copy.dataset.was; }, 1800);
  });

  markCurrent();
  return { open, close, isOpen: () => target === 'open' };
}
