import { scoreLaunch, trustFactorsBp, explainBallot } from './lib/algorithm.js?v=d1551411';
import { CONFIG, BP } from './lib/algorithm.config.js?v=d1551411';
import { population } from './lib/synth.js?v=d1551411';
import { canonical } from './lib/canonical.js?v=d1551411';
import { t, setLang, getLang, onLang, detectLang, VQ } from './js/i18n.js?v=d1551411';
import { initFx, tween, flip, restart, revealScan } from './js/fx.js?v=d1551411';
import { initMenu } from './js/menu.js?v=d1551411';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v); } for (const k of kids) e.append(k); return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const md = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2">$1</a>');
const fmt = (bp, d = 1) => (bp / BP).toFixed(d);
const j = async u => { const r = await fetch(u + VQ); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
const GH = 'https://github.com/paulfxyz/ph-blockchain/blob/main/';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const N = s => s; // marks a string for the translation extractor; it is translated where it is displayed

/* ---------- voice (fun or serious) ---------- */
let isSerious = false;
function setMode(s) {
  isSerious = !!s; document.body.classList.toggle('serious', isSerious);
  $$('[data-fun]').forEach(n => { n.hidden = isSerious; });
  $$('[data-serious]').forEach(n => { n.hidden = !isSerious; });
  try { const u = new URL(location.href); if (isSerious) u.searchParams.set('serious', ''); else u.searchParams.delete('serious'); history.replaceState(null, '', u); } catch { /* sandboxed frame */ }
  dispatchEvent(new CustomEvent('phb:mode', { detail: isSerious }));
}
let startSerious = /[?&]serious/.test(location.search);

/* ---------- accessible tabs ---------- */
function tabs(list, onPick) {
  const bs = $$('[role=tab]', list);
  const pick = (i, focus) => { bs.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; }); if (focus) bs[i].focus(); onPick(bs[i], i); };
  bs.forEach((b, i) => b.addEventListener('click', () => pick(i)));
  list.addEventListener('keydown', e => { const i = bs.indexOf(document.activeElement); if (i < 0) return; const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: bs.length - 1 }[e.key]; if (k === undefined) return; e.preventDefault(); pick((k + bs.length) % bs.length, true); });
  return { pick, bs };
}

/* ---------- data ---------- */
const D = {};
const settle = (p, key) => p.then(v => { D[key] = v; }).catch(e => { console.warn('data', key, e); });

/* ---------- problems versus solutions and the roadmap ---------- */
function renderPS() {
  const box = $('#ps'); if (!D.content) return;
  const open = new Set($$('details[open]', box).map(d => d.dataset.i)); box.innerHTML = '';
  D.content.ps.forEach((x, i) => {
    const d = el('details', { class: 'ps', 'data-i': String(i) },
      el('summary', { html: `<span class="n">${i + 1}</span> ${esc(t(x.p))}` }),
      el('div', { class: 'psb', html: `<div><span class="pill r">${esc(t('Problem'))}</span><p>${esc(t(x.problem))}</p></div><div><span class="pill g">${esc(t('Fix'))}</span><p>${esc(t(x.fix))}</p></div><div><span class="pill">${esc(t('Trade-off'))}</span><p>${esc(t(x.tradeoff))}</p></div><p class="doc"><a href="${GH}${x.doc}">${x.doc}</a></p>` }));
    if (open.has(String(i))) d.open = true; box.append(d);
  });
}
function renderTL() { const tl = $('#tl'); if (!D.content) return; tl.innerHTML = ''; D.content.tl.forEach(x => tl.append(el('div', { class: 'card' }, el('h3', {}, t(x.t)), el('p', {}, t(x.d))))); }

/* ---------- ledger demo: real Merkle verification in the browser ---------- */
const enc = new TextEncoder();
const hx = u => [...u].map(b => b.toString(16).padStart(2, '0')).join('');
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function sha(...ps_) { const n = ps_.reduce((s, p) => s + p.length, 0), buf = new Uint8Array(n); let o = 0; for (const p of ps_) { buf.set(p, o); o += p.length; } return new Uint8Array(await crypto.subtle.digest('SHA-256', buf)); }
const leafOf = e => sha(new Uint8Array([0]), enc.encode(canonical(e)));
const nodeOf = (l, r) => sha(new Uint8Array([1]), l, r);
async function rootOf(ls) { const n = ls.length; if (!n) return sha(new Uint8Array(0)); if (n === 1) return ls[0]; let k = 1; while (k * 2 < n) k *= 2; return nodeOf(await rootOf(ls.slice(0, k)), await rootOf(ls.slice(k))); }
async function edVerify(pubB64pem, msg, sig) {
  try {
    const der = b64(pubB64pem.replace(/-----[^-]+-----|\s/g, ''));
    const key = await crypto.subtle.importKey('spki', der, { name: 'Ed25519' }, false, ['verify']);
    return await crypto.subtle.verify({ name: 'Ed25519' }, key, sig, msg);
  } catch { return null; }
}
const short = h => h.slice(0, 8);
let LG = null, cur = null, origLeaves = [];
let lgView = { kind: 'loading' }, lgChecks = { rows: [], changed: [] }, lgBad = new Set();

function statusSet(cls, text, anim) { const st = $('#lg-status'); st.className = 'status' + (cls ? ' ' + cls : ''); st.textContent = text; if (anim && !reduced()) restart(st, anim); }
function paintStatus(anim) {
  const v = lgView;
  if (v.kind === 'loading') return statusSet('', t('Loading and verifying the sample log...'));
  if (v.kind === 'error') return statusSet('bad', t('Could not load the sample ledger: {msg}', { msg: v.msg }));
  if (v.kind === 'edited') return statusSet('', t('Entry #{n} was edited (product changed to "p_evil"). Press "Verify the log".', { n: v.idx }), anim);
  if (v.kind === 'ok') return statusSet('', t('Valid: {n} events, every checkpoint root recomputed from the JSON in your browser.', { n: cur.length }), anim);
  statusSet('bad', v.changed.length === 1 ? t('TAMPERING DETECTED: 1 entry no longer matches the signed, witnessed roots.') : t('TAMPERING DETECTED: {n} entries no longer match the signed, witnessed roots.', { n: v.changed.length }), anim);
}
async function lgRender() {
  const box = $('#lg-entries'); box.innerHTML = '';
  for (let i = 0; i < cur.length; i++) {
    const e = cur[i]; const lh = hx(await leafOf(e)); const bad = lh !== origLeaves[i];
    const b = e.body; let desc = '';
    if (e.type === 'vote.cast') desc = `ref ${short(b.ref)}… → ${b.product} · ${b.ageBand}/${b.trustBand}${b.cl ? ' · cluster tag' : ''}`;
    else if (e.type === 'vote.retract') desc = `retract ref ${short(b.ref)}…`;
    else if (e.type === 'product.classify') desc = `${b.product} → ${b.tier}`;
    else if (e.type === 'weight.adjust') desc = `${b.action} ${short(b.ref)}… (${b.reason})`;
    else if (e.type === 'block.seal') desc = `seal height ${b.height} · prev tree ${b.prevSize} · prev root ${short(b.prevRoot)}…`;
    else desc = JSON.stringify(b).slice(0, 80);
    const row = el('div', { class: 'entry' + (bad ? ' bad' : '') + (e.type === 'block.seal' ? ' seal' : ''), 'data-i': String(i) },
      el('span', { class: 'n' }, String(i)), el('div', { html: `<span class="pill">${esc(e.type)}</span> ${esc(desc)}<br><span class="lh">leaf <b>${short(lh)}</b>${bad ? ' ' + esc(t('(changed)')) : ''}</span>` }));
    if (bad && !lgBad.has(i) && !reduced()) row.classList.add('pulse-bad');
    box.append(row);
  }
  lgBad = new Set($$('.entry.bad', box).map(r => +r.dataset.i));
}
function paintChecks() {
  const out = $('#lg-checks'); out.innerHTML = ''; let n = 0;
  for (const r of lgChecks.rows) {
    const sig = r.sigOk === true ? '✓ ' + t('Ed25519 signature verifies') : r.sigOk === false ? '✗ ' + t('Signature invalid') : '· ' + t('Signature check unavailable in this browser (hashes still verified)');
    const root = r.rootOk ? '✓ ' + t('Merkle root: the recomputed root matches the signed root') : '✗ ' + t('Merkle root: MISMATCH. Recomputed {calc}… but the log signed {signed}…', { calc: short(r.calc), signed: short(r.signed) });
    const box = el('div', { class: 'chk ' + (r.rootOk ? 'ok' : 'no') }, el('div', { html: `<b>${esc(t('Checkpoint at size {size}', { size: r.size }))}</b>` }), el('div', {}, root), el('div', {}, sig));
    if (r.last) box.append(el('div', {}, `${r.wOk >= LG.policy.k ? '✓' : '✗'} ${t('{ok} of {n} witness cosignatures verify (policy needs {k})', { ok: r.wOk, n: LG.policy.witnesses.length, k: LG.policy.k })}`));
    box.style.setProperty('--i', String(n++)); out.append(box);
  }
  if (lgChecks.changed.length) { const b = el('div', { class: 'chk no', html: `<b>${esc(t('Inclusion proof for entry #{n}', { n: lgChecks.changed[0] }))}</b><div>✗ ${t('Its leaf hash no longer leads to the signed root. A verifier holding only the checkpoint knows <i>something</i> changed; an inclusion proof pinpoints <i>which</i> entry.')}</div>` }); b.style.setProperty('--i', String(n)); out.append(b); }
}
async function lgVerify() {
  const leaves = await Promise.all(cur.map(async e => leafOf(e)));
  let allOk = true; const rows = [];
  for (const cp of LG.checkpoints) {
    const sepI = cp.note.indexOf('\n\n'), body = cp.note.slice(0, sepI + 1), sigLine = cp.note.slice(sepI + 2).split('\n').filter(Boolean)[0];
    const [, sizeS, rootB64] = body.split('\n'); const size = Number(sizeS);
    const signed = hx(b64(rootB64)), calc = hx(await rootOf(leaves.slice(0, size)));
    const rootOk = signed === calc;
    const raw = b64(sigLine.split(' ').pop()); const sig = raw.slice(4);
    const sigOk = await edVerify(LG.publicKeyPem, enc.encode(body), sig);
    let wOk = 0; const last = cp === LG.checkpoints[LG.checkpoints.length - 1];
    if (last) {
      for (const line of LG.cosignatures) {
        const m = line.trim().match(/^\u2014 (\S+) (\S+)$/); if (!m) continue; const w = LG.policy.witnesses.find(x => x.name === m[1]); if (!w) continue;
        const r = b64(m[2]); const dv = new DataView(r.buffer, r.byteOffset + 4, 8); const ts = dv.getBigUint64(0).toString();
        const ok = await edVerify(w.publicKeyPem, enc.encode(`cosignature/v1\ntime ${ts}\n${body}`), r.slice(12)); if (ok) wOk++;
      }
    }
    rows.push({ size, rootOk, sigOk, signed, calc, wOk, last });
    if (!rootOk) allOk = false;
  }
  const changed = cur.map((e, i) => (hx(leaves[i]) !== origLeaves[i] ? i : -1)).filter(i => i >= 0);
  lgChecks = { rows, changed }; lgView = allOk ? { kind: 'ok' } : { kind: 'bad', changed };
  await lgRender(); paintChecks(); paintStatus(allOk ? 'stamp' : 'shake');
  if (allOk && !reduced()) $$('#lg-entries .entry').forEach((r, i) => setTimeout(() => restart(r, 'scan'), Math.min(i, 40) * 18));
}
async function lgLoad() {
  try { LG = await j('data/ledger.sample.json'); } catch (e) { lgView = { kind: 'error', msg: e.message }; paintStatus(); return; }
  cur = JSON.parse(JSON.stringify(LG.entries)); origLeaves = await Promise.all(LG.entries.map(async e => hx(await leafOf(e))));
  await lgRender(); await lgVerify();
}
$('#lg-verify').addEventListener('click', () => { if (LG) lgVerify(); });
$('#lg-tamper').addEventListener('click', async () => {
  if (!LG) return; const idx = cur.findIndex((e, i) => e.type === 'vote.cast' && i > 12); cur[idx].body.product = 'p_evil';
  lgView = { kind: 'edited', idx }; await lgRender(); paintStatus('stamp');
  const row = $(`#lg-entries .entry[data-i="${idx}"]`), box = $('#lg-entries'); if (row) box.scrollTo({ top: row.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - box.clientHeight / 2, behavior: reduced() ? 'auto' : 'smooth' });
});
$('#lg-reset').addEventListener('click', async () => { if (!LG) return; cur = JSON.parse(JSON.stringify(LG.entries)); lgBad = new Set(); await lgRender(); await lgVerify(); });

/* ---------- split view ---------- */
function renderSplit() {
  const box = $('#split'); if (!D.split) return; box.innerHTML = '';
  D.split.steps.forEach((s, i) => box.append(el('div', { class: 'card step' + (s.clientAccepts ? ' ok' : ' no') },
    el('span', { class: 'pill ' + (s.clientAccepts ? 'g' : 'r') }, s.clientAccepts ? t('Client accepts') : t('Client rejects')),
    el('h3', {}, `${i + 1}. ${t(s.title)}`), el('p', { class: 'mono' }, `size ${s.size} · root ${s.root.slice(0, 12)}…`),
    el('p', { class: 'fine' }, s.witnesses[0].startsWith('INCONSISTENT') ? t('Witnesses (all three): {msg}', { msg: t(s.witnesses[0]) }) : t('Witnesses: cosigned by all three')))));
}

/* ---------- lab ---------- */
const TRUTH = { honest: N('honest'), fake: N('fake') };
const KS = [['honest', 11, N('Honest regulars'), 'honest'], ['newHonest', 12, N('Honest newcomers (maker-invited)'), 'honest'], ['farm', 13, N('Cheap fresh farm'), 'fake'], ['agedBought', 14, N('Aged bought accounts'), 'fake']];
const ids = { honest: 'lab-h', newHonest: 'lab-n', farm: 'lab-f', agedBought: 'lab-a' };
function runLab() {
  const tier = $('#lab-tier').value, policy = $('#lab-policy').value;
  const per = {}, all = [];
  for (const [k, seed] of KS) { const n = +$('#' + ids[k]).value; $('#' + ids[k] + 'V').textContent = n; const b = population(k, n, seed, k); per[k] = b; all.push(...b); }
  const w = scoreLaunch({ tier }, all, { policy });
  const parts = KS.map(([k, , label, truth]) => ({ k, label, truth, r: scoreLaunch({ tier }, per[k], { policy }) }));
  const raw = w.rawBallots, clean = w.cleanBp / BP, kitty = w.kittyBp / BP;
  tween($('#lab-raw'), raw); tween($('#lab-clean'), clean, { dec: 1 }); tween($('#lab-kitty'), kitty, { dec: 1 });
  const max = Math.max(raw, clean, kitty, 1);
  $('#lab-bars').innerHTML = [['Raw', raw, ''], ['Clean', clean, 'g'], ['Kitty', kitty, 'r']].map(([n, v, c]) => `<div class="bar ${c}" role="img" aria-label="${n} ${v.toFixed(1)}"><i style="width:${(100 * v / max).toFixed(1)}%"></i></div>`).join('');
  const tb = $('#lab-table tbody'); tb.innerHTML = '';
  for (const p of parts) tb.append(el('tr', {}, el('td', {}, t(p.label)), el('td', {}, String(p.r.rawBallots)), el('td', {}, (p.r.cleanBp / BP).toFixed(1)), el('td', {}, (p.r.kittyBp / BP).toFixed(1)), el('td', {}, el('span', { class: 'pill ' + (p.truth === 'fake' ? 'r' : 'g') }, t(TRUTH[p.truth])))));
  const fakeK = parts.filter(p => p.truth === 'fake').reduce((s, p) => s + p.r.kittyBp, 0) / BP;
  const fakeC = parts.filter(p => p.truth === 'fake').reduce((s, p) => s + p.r.cleanBp, 0) / BP;
  const fakeRaw = parts.filter(p => p.truth === 'fake').reduce((s, p) => s + p.r.rawBallots, 0);
  const a = $('#lab-audit'); a.className = 'status' + (w.audit.flags.length ? ' warn' : '');
  a.textContent = w.audit.flags.length ? t('Audit flags: {flags} → human review triggered (scores are not changed by flags)', { flags: w.audit.flags.join(', ') }) : t('No audit flags.');
  const pct = (x, y) => (y ? Math.round(100 * x / y) : 0);
  const note = [];
  note.push(t('Fake ballots are {a}% of Raw, {b}% of Clean and {c}% of Kitty.', { a: pct(fakeRaw, raw), b: pct(fakeC, clean), c: pct(fakeK, kitty) }));
  if (tier === 'FOSS_PURE' && policy === 'flat' && fakeK > 0.4 * kitty) note.push(t('Under flat +1, undetected sybils count in full. That is the honest weakness of the original rule.'));
  if (+$('#lab-n').value > 0 && w.audit.flags.includes('fresh-heavy')) note.push(t('The honest newcomers look like a farm to any detector, and are discounted for it. That is the cost to honest newcomers.'));
  if (+$('#lab-a').value > 0) note.push(t('Aged bought accounts look like regulars. Nothing in the scorer can see them.'));
  $('#lab-read').textContent = note.join(' ');
}
['lab-tier', 'lab-policy', 'lab-h', 'lab-n', 'lab-f', 'lab-a'].forEach(id => $('#' + id).addEventListener('input', runLab));
const PRE = { honest: ['COMMERCIAL', 'gated', 420, 0, 0, 0], farm: ['FOSS_PURE', 'flat', 150, 0, 600, 0], aged: ['COMMERCIAL', 'gated', 300, 0, 0, 150], newcomers: ['FOSS_PURE', 'gated', 150, 250, 0, 0] };
$$('[data-preset]').forEach(b => b.addEventListener('click', () => { const [tr, p, h, n, f, a] = PRE[b.dataset.preset]; $('#lab-tier').value = tr; $('#lab-policy').value = p; $('#lab-h').value = h; $('#lab-n').value = n; $('#lab-f').value = f; $('#lab-a').value = a; runLab(); if (!reduced()) $$('.three-n div').forEach(d => restart(d, 'flash')); }));

function runAcct() {
  const g = id => $('#' + id).value;
  ['age', 'hist', 'ring'].forEach(k => { $('#ac-' + k + 'V').textContent = g('ac-' + k); });
  const acct = { id: 'x', ageDays: +g('ac-age'), votes90d: +g('ac-hist'), makers90d: 10, catEntBp: 7000, verification: g('ac-ver'), comments90d: 10, launches: 0, timeEntBp: 8000, noveltyBp: 9000, ringBp: +g('ac-ring') * 100 };
  const tier = g('ac-tier'); const ex = explainBallot({ ref: 'x', account: acct }, { tier }); const f = trustFactorsBp(acct);
  tween($('#ac-w'), ex.weightBp / BP, { dec: 2, dur: 300 }); $('#ac-bar i').style.width = (ex.weightBp / 100) + '%';
  const trust = fmt(ex.trustBp, 2);
  $('#ac-why').textContent = ex.reason === 'foss-flat-plus-one' || ex.reason === 'foss-gate-passed-plus-one' ? t('Trust {trust}. Free + open source and the account passes the gate (7+ days, trust 0.20+): counts exactly +1.', { trust })
    : ex.reason === 'foss-gate-failed-trust-weight' ? t('Trust {trust}. Fails the admission gate, so it counts at its trust weight.', { trust })
      : t('Trust {trust} × tier multiplier {mult} = {weight}.', { trust, mult: fmt(ex.multBp, 2), weight: fmt(ex.weightBp, 2) });
  const names = { age: t('Account age'), history: t('Reviewed history'), diversity: t('Diversity'), verification: t('Verification'), engagement: t('Engagement'), behavior: t('Behaviour'), novelty: t('Novelty') };
  $('#ac-factors').innerHTML = Object.entries(f).map(([k, v]) => `<div class="factor"><span>${esc(names[k])} (${CONFIG.trustWeightsBp[k] / 100}%)</span><span>${fmt(v, 2)}</span></div><div class="bar"><i style="width:${v / 100}%"></i></div>`).join('');
}
['ac-age', 'ac-hist', 'ac-ver', 'ac-ring', 'ac-tier'].forEach(id => $('#' + id).addEventListener('input', runAcct));

/* ---------- attack table and the 20-launch day ---------- */
function renderAttack() {
  if (!D.attacks) return; const tb = $('#attackTable tbody'); tb.innerHTML = '';
  D.attacks.forEach(r => { const warn = r.tier === 'FOSS_PURE' && r.kittyFlat > 1.8 * r.clean;
    tb.append(el('tr', {}, el('td', {}, t(r.name)), el('td', {}, String(r.raw)), el('td', {}, r.clean.toFixed(0)), el('td', {}, r.kittyGated.toFixed(0)), el('td', { class: warn ? 'warn' : '' }, r.kittyFlat.toFixed(0)), el('td', {}, r.kittyFloor.toFixed(0)), el('td', {}, r.audit.flags.join(', ') || t('none')))); });
}
const VIEWS = [['raw', N('Raw')], ['clean', N('Clean')], ['kittyGated', N('Kitty (gated)')], ['kittyFlat', N('Kitty (flat)')], ['kittyFloor', N('Kitty (floor)')], ['honest', N('Truth')]];
let dayView = 'raw'; const dayRowEls = new Map(); let dayTabs = null;
function paintDay(animate) {
  if (!D.day) return; const d = D.day, view = dayView;
  const sorted = [...d.table].sort((a, b) => b[view] - a[view]); const tb = $('#dayTable tbody');
  const apply = () => sorted.forEach((r, i) => {
    let tr = dayRowEls.get(r.name); if (!tr) { tr = el('tr', { 'data-k': r.name }); dayRowEls.set(r.name, tr); }
    tr.className = (i < 5 ? 'top5 ' : '') + (r.fake > 0.3 * r.honest ? 'fakey' : '');
    tr.replaceChildren(el('td', {}, String(i + 1)), el('td', {}, r.name), el('td', {}, r.tier.replace('_', ' ')), el('td', {}, String(r.honest)), el('td', {}, String(r.fake)), el('td', {}, String(r.raw)), el('td', {}, r.clean.toFixed(0)),
      el('td', {}, (view === 'kittyFlat' ? r.kittyFlat : view === 'kittyFloor' ? r.kittyFloor : r.kittyGated).toFixed(0)), el('td', {}, '#' + r.rank.honest));
    tb.append(tr);
  });
  if (animate && tb.children.length) flip(() => [...tb.children], apply); else apply();
  $('#dayKittyTh').textContent = view === 'kittyFlat' ? t('Kitty flat') : view === 'kittyFloor' ? t('Kitty floor') : t('Kitty gated');
  const top = sorted.slice(0, 5); const tot = top.reduce((s, r) => s + r.honest + r.fake, 0), fk = top.reduce((s, r) => s + r.fake, 0);
  $('#daySummary').textContent = t('Top 5 by {view}: {names}. Fake ballots are {pct}% of the ballots behind that top 5. The honest top 5 is {honest}.', { view: t(VIEWS.find(v => v[0] === view)[1]), names: top.map(r => r.name).join(', '), pct: Math.round(100 * fk / tot), honest: d.summary.honestTop5.join(', ') });
}
function buildDayTabs() {
  const box = $('#dayTabs'); box.innerHTML = '';
  VIEWS.forEach(([v, l]) => box.append(el('button', { class: 'tab', role: 'tab', type: 'button', 'data-v': v, 'aria-controls': 'dayTable', 'aria-selected': String(v === dayView), tabindex: v === dayView ? '0' : '-1' }, t(l))));
  dayTabs = tabs(box, b => { const changed = dayView !== b.dataset.v; dayView = b.dataset.v; if (changed) paintDay(true); });
}
function labelDayTabs() { $$('#dayTabs .tab').forEach((b, i) => { b.textContent = t(VIEWS[i][1]); }); }

/* ---------- privacy demo ---------- */
const PRIV = (() => {
  const ps_ = [...population('honest', 150, 3, 'h'), ...population('agedBought', 1, 4, 'a')]; ps_[150].account.verification = 'strongId'; ps_[150].account.ageDays = 800;
  const q1 = ps_.filter(b => b.account.ageDays >= 365).length, q2 = ps_.filter(b => b.account.ageDays >= 365 && b.account.verification !== 'strongId').length;
  const bands = {}; ps_.forEach(b => { bands[b.account.verification] = (bands[b.account.verification] ?? 0) + 1; });
  const cells = Object.entries(bands); const hidden = new Set(cells.filter(([, v]) => v < CONFIG.reportMinCell).map(([k]) => k));
  if (hidden.size === 1) { const rest = cells.filter(([k]) => !hidden.has(k)).sort((a, b) => a[1] - b[1])[0]; if (rest) hidden.add(rest[0]); }
  return { n: ps_.length, q1, q2, cells, hidden };
})();
function renderPriv() {
  $('#dq1').textContent = PRIV.q1; $('#dq2').textContent = PRIV.q2; $('#dq3').textContent = PRIV.q1 - PRIV.q2;
  $('#rep').innerHTML = `<div class="tw" tabindex="0" role="region" aria-label="${esc(t('Example cohort report'))}"><table><thead><tr><th>${esc(t('Verification'))}</th><th>${esc(t('Votes'))}</th></tr></thead><tbody>${PRIV.cells.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${PRIV.hidden.has(k) ? `<span class="pill r">${esc(t('suppressed'))}</span>` : v}</td></tr>`).join('')}</tbody></table></div><p class="fine">${esc(t('{n} votes. Cells under {min} are hidden, and one more is hidden so subtraction cannot recover the first.', { n: PRIV.n, min: CONFIG.reportMinCell }))}</p>`;
}

/* ---------- learning pack and objections ---------- */
function renderGlossary() {
  if (!D.learning) return; const gl = $('#gl'), q = $('#gl-q').value.toLowerCase(); gl.innerHTML = '';
  D.learning.glossary.forEach(g => { const term = t(g.term), def = t(g.def); if (q && !(term + ' ' + def).toLowerCase().includes(q)) return; gl.append(el('dt', {}, term), el('dd', { html: md(def) })); });
}
function renderLearn() {
  if (!D.learning) return; const L = D.learning;
  renderGlossary();
  const my = $('#myths'), myOpen = new Set($$('details[open]', my).map(d => d.dataset.i)); my.innerHTML = '';
  L.myths.forEach((m, i) => { const d = el('details', { 'data-i': String(i) }, el('summary', {}, t('Myth {n}: “{myth}”', { n: i + 1, myth: t(m.myth) })), el('p', { html: md(t('Reality:') + ' ' + t(m.reality)) })); if (myOpen.has(String(i))) d.open = true; my.append(d); });
  const fq = $('#faq'), fqOpen = new Set($$('details[open]', fq).map(d => d.dataset.i)); fq.innerHTML = '';
  L.faq.forEach((f, i) => { const d = el('details', { 'data-i': String(i) }, el('summary', {}, t(f.q)), el('p', { html: md(t(f.a)) })); if (fqOpen.has(String(i))) d.open = true; fq.append(d); });
  const ex = $('#ex'); ex.innerHTML = '';
  L.exercises.forEach((e, i) => { const html = e.parts.map(p => p.type === 'code' ? `<pre>${esc(p.text)}</pre>` : `<p>${md(t(p.text))}</p>`).join(''); ex.append(el('div', { class: 'card ex' }, el('h3', { html: `<span class="exn">${i + 1}</span> ${esc(t(e.title))}` }), el('div', { html }))); });
}
function renderObj() {
  if (!D.objections) return; const ob = $('#ob'), open = new Set($$('details[open]', ob).map(d => d.dataset.i)); ob.innerHTML = '';
  D.objections.forEach((o, i) => { const d = el('details', { 'data-i': String(i) }, el('summary', { html: `<span class="n">${o.n}</span> <span class="pill">${esc(t(o.who))}</span> ${md(t(o.objection))}` }), el('div', { class: 'obb', html: `<p><b>${esc(t('Honest answer.'))}</b> ${md(t(o.answer))}</p><p class="fine">${md(t(o.status))}</p>` })); if (open.has(String(i))) d.open = true; ob.append(d); });
}

/* tables that turn into labelled cards on phones take their labels from the header row */
function labelTables() {
  $$('table.stack').forEach(tb => { const heads = $$('thead th', tb).map(th => th.textContent.trim()); $$('tbody tr', tb).forEach(tr => $$('td', tr).forEach((td, i) => { if (i) td.dataset.label = heads[i] ?? ''; })); });
}

/* the ticker needs its text twice to loop without a seam */
function dupTape() { const d = $('#tapeTxt'); if (d && !d.dataset.dup) { d.dataset.dup = '1'; } if (d) d.textContent = d.textContent.trim() + ' ' + d.textContent.trim() + ' '; }

/* ---------- boot ---------- */
function paintAll() {
  renderPS(); renderTL(); renderSplit(); runLab(); runAcct(); renderAttack(); labelDayTabs(); paintDay(false); renderPriv(); renderLearn(); renderObj(); labelTables();
  if (LG) { paintChecks(); paintStatus(); lgRender(); } else paintStatus();
}

await setLang(detectLang(), { persist: false });
setMode(startSerious);
await Promise.all([settle(j('data/content.json'), 'content'), settle(j('data/learning.json'), 'learning'), settle(j('data/objections.json'), 'objections'), settle(j('data/attacks.json'), 'attacks'), settle(j('data/day.json'), 'day'), settle(j('data/splitview.json'), 'split')]);
dupTape();
buildDayTabs();
paintAll();
tabs($('#learnTabs'), b => { $$('.tp').forEach(p => { p.hidden = p.id !== b.getAttribute('aria-controls'); }); });
$('#gl-q').addEventListener('input', renderGlossary);
onLang(() => { dupTape(); paintAll(); revealScan(document, true); });
lgLoad();
initFx();
initMenu({ setLang: l => setLang(l), setMode, getMode: () => isSerious });
