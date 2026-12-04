// Tiny translation layer. English is the source: every translatable string is looked up by a hash of its English text,
// so a string that changed in English simply falls back to English until it is re-translated (npm run i18n:check lists them).
// No dependencies, no DOM access at import time, so the Node tooling can import { h } too.

export const LANGS = { en: 'English', fr: 'Français' };

// The page script is loaded as app.js?v=<content hash>; data and language files reuse that suffix so hosts that cache by URL serve fresh copies.
export const VQ = (() => { try { return new URL(document.querySelector('script[type=module][src]').src).search; } catch { return ''; } })();

// cyrb53: small, fast, 53-bit string hash; identical in the browser and in Node.
export function h(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
export const norm = s => s.replace(/\s+/g, ' ').trim();

let lang = 'en', dict = null;
const cache = {}, subs = new Set();
export const getLang = () => lang;
export const onLang = fn => { subs.add(fn); return () => subs.delete(fn); };

export function t(s, vars) {
  let o = dict ? (dict[h(norm(s))] ?? s) : s;
  if (vars) o = o.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  return o;
}

export function detectLang() {
  try { const q = new URLSearchParams(location.search).get('lang'); if (q && LANGS[q]) return q; } catch { /* no URL access */ }
  for (const l of navigator.languages ?? [navigator.language ?? 'en']) { const c = String(l).slice(0, 2).toLowerCase(); if (LANGS[c]) return c; }
  return 'en';
}

export function applyDom(root = document) {
  root.querySelectorAll('[data-t]').forEach(el => {
    const key = el.dataset.t; if (!key) return;
    const isTitle = el.tagName === 'TITLE';
    if (el.__en === undefined) el.__en = isTitle ? el.textContent : el.innerHTML;
    const v = dict?.[key];
    const next = v ?? el.__en;
    if (isTitle) { if (el.textContent !== next) el.textContent = next; } else if (el.innerHTML !== next) el.innerHTML = next;
  });
  root.querySelectorAll('[data-ta]').forEach(el => {
    el.__ta ??= {};
    for (const a of el.dataset.ta.split(/\s+/).filter(Boolean)) {
      if (!(a in el.__ta)) el.__ta[a] = el.getAttribute(a) ?? '';
      const src = el.__ta[a]; const v = dict?.[h(norm(src))];
      el.setAttribute(a, v ?? src);
    }
  });
}

export async function setLang(l, { persist = true } = {}) {
  if (!LANGS[l]) l = 'en';
  if (l !== 'en' && !cache[l]) {
    try { const r = await fetch(`i18n/${l}.json${VQ}`); if (!r.ok) throw new Error(r.status); cache[l] = await r.json(); }
    catch (e) { console.warn('Language pack unavailable, staying in English', e); l = 'en'; }
  }
  dict = l === 'en' ? null : cache[l];
  lang = l;
  document.documentElement.lang = l;
  applyDom();
  if (persist) { try { const u = new URL(location.href); u.searchParams.set('lang', l); history.replaceState(null, '', u); } catch { /* sandboxed frame */ } }
  subs.forEach(f => f(l));
}
