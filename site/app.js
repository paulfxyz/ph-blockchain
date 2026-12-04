import { scoreLaunch, trustBp, trustFactorsBp, explainBallot } from './lib/algorithm.js';
import { CONFIG, BP } from './lib/algorithm.config.js';
import { population } from './lib/synth.js';
import { canonical } from './lib/canonical.js';

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v); } for (const k of kids) e.append(k); return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const md = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2">$1</a>');
const fmt = (bp, d = 1) => (bp / BP).toFixed(d);
const j = async u => (await fetch(u)).json();
const GH = 'https://github.com/paulfxyz/ph-blockchain/blob/main/';

/* ---------- mode toggle and menu ---------- */
const modeBtn = $('#modeBtn');
function setMode(serious) {
  document.body.classList.toggle('serious', serious);
  document.querySelectorAll('[data-fun]').forEach(n => { n.hidden = serious; });
  document.querySelectorAll('[data-serious]').forEach(n => { n.hidden = !serious; });
  modeBtn.setAttribute('aria-pressed', String(serious));
  modeBtn.textContent = serious ? 'Fun mode' : 'Serious mode';
  try { localStorage.setItem('ph-serious', serious ? '1' : '0'); } catch {}
}
let startSerious = /[?&]serious/.test(location.search);
try { if (localStorage.getItem('ph-serious') === '1') startSerious = true; } catch {}
setMode(startSerious);
modeBtn.addEventListener('click', () => setMode(!document.body.classList.contains('serious')));
const burger = $('#burger'), menu = $('#menu');
burger.addEventListener('click', () => { const o = menu.classList.toggle('open'); burger.setAttribute('aria-expanded', String(o)); });
menu.addEventListener('click', e => { if (e.target.tagName === 'A') { menu.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); } });

/* ---------- problems vs solutions ---------- */
const PS = [
  ['Nobody outside can recompute the daily rank', 'A public, append-only Merkle log of vote events plus an open, integer-only scorer. Every displayed score says "as of tree size N" and anyone can replay it.', 'Inputs that stay private (device and network evidence) cannot be replayed by the public. Independent auditors and published methodology fill that gap.', 'docs/PROTOCOL.md'],
  ['An operator could show different histories to different people', 'Independent witnesses verify that each new checkpoint extends the last and only then cosign (C2SP). Clients require k of n. See the recorded split-view run above.', 'Needs genuinely independent witnesses and clients that enforce the quorum. 2k-n colluding witnesses can still fork.', 'docs/PROTOCOL.md'],
  ['"Anchored on Bitcoin" does not stop rewrites (v0.1 claimed it did)', 'Witnesses are the split-view defence. RFC 3161 timestamps from two authorities, hourly OpenTimestamps, and an optional daily root on an L2 add independent time evidence. Never per vote.', 'OpenTimestamps is accurate to hours, not minutes. Fewer "on-chain" headlines.', 'docs/BLOCKCHAIN-OPTIONS.md'],
  ['A stable voter pseudonym turns the log into a dossier', 'Random vote refs, per-product nullifiers (one vote per account per product, unlinkable across products), banded inputs, minute-bucketed time. Identity is an opt-in, mutable sidecar outside the log.', 'The public can no longer recompute an account\'s trust from its cross-product history; some inputs become operator-attested bands.', 'docs/PRIVACY.md'],
  ['Cohort filters let anyone single out one voter', 'Fixed, non-overlapping reports. None under 100 votes. Cells under 20 suppressed, plus a complementary cell. Optional seeded differential privacy.', 'Editors lose arbitrary slicing.', 'docs/PRIVACY.md'],
  ['Flat +1 for free and open source is a sybil surface', 'A named policy with a default admission gate, audit signals on every tier, adjudicated zeroing and a published simulation of the cost. Raw, Clean and Kitty shown side by side.', 'Honest newcomers invited by a maker are discounted by the gate. The lab shows by how much.', 'docs/ALGORITHM.md'],
  ['Honest votes lost weight when others cheated, and rivals could flood a launch', 'A ballot\'s weight depends only on its own account and its own linked cluster. Fraud-confirmed and ineligible ballots are excluded before any context is computed. Burst becomes an audit signal, never a penalty on others. Each rule is a test.', 'Some real farms go unpunished until reviewed by a human.', 'docs/ALGORITHM.md'],
  ['"Free and open source" is easy to fake', 'Four predicates (OSI-complete, zero-extraction free, no funnel, free entry), verification from source, 30-day multi-vantage monitoring, a covenant of about 180 days and an optional bond. The tier used is the latest resolved one, not the one at cast time.', 'More friction for makers; a review panel that costs money.', 'docs/CLASSIFICATION.md'],
  ['Floating-point scores differ between machines', 'Integer basis points and two committed lookup tables whose hash is pinned in the published algorithm event. A test fails the build if the scorer ever calls Math.*.', 'Parameters are tables, not formulas.', 'docs/ALGORITHM.md'],
  ['Votes could be dropped or backdated', 'Receipts with a 60 second inclusion deadline, canary votes, monitors, explicit day open and close entries, and a "late" flag. A receipt without inclusion is evidence.', 'A vote dropped before any receipt was issued leaves no trace. Votes during an outage miss the daily cut unless an outage entry covers them.', 'docs/PROTOCOL.md'],
  ['A public fraud label is an accusation', 'Three states: private review flag, weight held (shown as "pending"), then a reason-coded weight change. Appeals restore weight without a badge. No public offender list.', 'Less community shaming power. More reviewer workload.', 'docs/GOVERNANCE.md'],
];
const PD = [
  'Product Hunt\'s rank decides who gets the day, but there is no tape. Nobody outside can check which votes counted, when they landed, or how they were weighted.',
  'Whoever runs a log can sign one history for you and a different one for a journalist. A signature alone cannot tell the two apart.',
  'v0.1 said a Bitcoin timestamp every 10 minutes would stop rewrites. A timestamp only proves a root existed before a time; an operator can stamp two conflicting roots, and OpenTimestamps is accurate to hours.',
  'v0.1 published one stable pseudonym per voter. One timing join against any visible activity feed re-identifies the entire history, and deleting a salt does not unlink it.',
  'Two harmless-looking counts, "accounts over a year" and "the same, excluding strong ID", subtract to reveal one person.',
  'With a flat +1 and no damping, 600 undetected fake accounts add exactly 600 points. A licence says nothing about whether an account is a person, and "public scrutiny bounds it" was false.',
  'v0.1 counted fraud-confirmed accounts toward a cluster, so nine confirmed fakes halved an honest 0.6 vote to 0.3. Launch-wide "fresh share" damping also let a rival flood a launch to depress honest votes.',
  'A LICENSE file at the root can hide a closed core, a paid /ee folder, or a pricing page that appears on day 8. One false label upgrades hundreds of honest votes without buying a single voter.',
  'Math.exp and Math.sqrt are not required to be bit-identical across engines, so two machines can disagree about a score by one unit in the last place.',
  'An outbox poller reading "id greater than last seen" silently skips a vote that commits late, and an operator can blame "outbox lag" for backdated votes.',
  'Publishing "fraud-confirmed" beside a named account is the operator asserting a fact, in a log that cannot be edited.',
];
const ps = $('#ps');
PS.forEach(([p, s, t, d], i) => ps.append(el('details', { class: 'ps' }, el('summary', { html: `<span class="n">${i + 1}</span> ${esc(p)}` }),
  el('div', { class: 'psb', html: `<div><span class="pill r">Problem</span><p>${esc(PD[i])}</p></div><div><span class="pill g">Fix</span><p>${esc(s)}</p></div><div><span class="pill">Trade-off</span><p>${esc(t)}</p></div><p class="fine" style="grid-column:1/-1"><a href="${GH}${d}">${d}</a></p>` }))));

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
async function lgLoad() {
  LG = await j('data/ledger.sample.json'); cur = JSON.parse(JSON.stringify(LG.entries));
  origLeaves = await Promise.all(LG.entries.map(async e => hx(await leafOf(e))));
  await lgRender(false);
  await lgVerify();
}
async function lgRender(markBad) {
  const box = $('#lg-entries'); box.innerHTML = '';
  let blockStart = 0;
  for (let i = 0; i < cur.length; i++) {
    const e = cur[i]; const lh = hx(await leafOf(e)); const bad = lh !== origLeaves[i];
    const b = e.body; let desc = '';
    if (e.type === 'vote.cast') desc = `ref ${short(b.ref)}… → ${b.product} · ${b.ageBand}/${b.trustBand}${b.cl ? ' · cluster tag' : ''}`;
    else if (e.type === 'vote.retract') desc = `retract ref ${short(b.ref)}…`;
    else if (e.type === 'product.classify') desc = `${b.product} → ${b.tier}`;
    else if (e.type === 'weight.adjust') desc = `${b.action} ${short(b.ref)}… (${b.reason})`;
    else if (e.type === 'block.seal') desc = `seal height ${b.height} · prev tree ${b.prevSize} · prev root ${short(b.prevRoot)}…`;
    else desc = JSON.stringify(b).slice(0, 80);
    box.append(el('div', { class: 'entry' + (bad ? ' bad' : '') + (e.type === 'block.seal' ? ' seal' : '') },
      el('span', { class: 'n' }, String(i)), el('div', { html: `<span class="pill">${esc(e.type)}</span> ${esc(desc)}<br><span class="lh">leaf <b>${short(lh)}</b>${bad ? ' (changed)' : ''}</span>` })));
  }
}
async function lgVerify() {
  const out = $('#lg-checks'); out.innerHTML = '';
  const leaves = await Promise.all(cur.map(async e => leafOf(e)));
  let allOk = true; const rows = [];
  for (const cp of LG.checkpoints) {
    const sepI = cp.note.indexOf('\n\n'), body = cp.note.slice(0, sepI + 1), sigLine = cp.note.slice(sepI + 2).split('\n').filter(Boolean)[0];
    const [origin, sizeS, rootB64] = body.split('\n'); const size = Number(sizeS);
    const signed = hx(b64(rootB64)), calc = hx(await rootOf(leaves.slice(0, size)));
    const rootOk = signed === calc;
    const raw = b64(sigLine.split(' ').pop()); const sig = raw.slice(4);
    const sigOk = await edVerify(LG.publicKeyPem, enc.encode(body), sig);
    // witnesses
    let wOk = 0;
    if (cp === LG.checkpoints[LG.checkpoints.length - 1]) {
      for (const line of LG.cosignatures) {
        const m = line.trim().match(/^\u2014 (\S+) (\S+)$/); if (!m) continue; const w = LG.policy.witnesses.find(x => x.name === m[1]); if (!w) continue;
        const r = b64(m[2]); const dv = new DataView(r.buffer, r.byteOffset + 4, 8); const ts = dv.getBigUint64(0).toString();
        const ok = await edVerify(w.publicKeyPem, enc.encode(`cosignature/v1\ntime ${ts}\n${body}`), r.slice(12)); if (ok) wOk++;
      }
    }
    rows.push({ size, rootOk, sigOk, signed, calc, wOk, last: cp === LG.checkpoints[LG.checkpoints.length - 1] });
    if (!rootOk) allOk = false;
  }
  for (const r of rows) {
    out.append(el('div', { class: 'chk ' + (r.rootOk ? 'ok' : 'no') }, el('div', { html: `<b>Checkpoint at size ${r.size}</b>` }),
      el('div', { html: `${r.rootOk ? '✓' : '✗'} Merkle root: ${r.rootOk ? 'recomputed root matches the signed root' : 'MISMATCH, recomputed ' + short(r.calc) + '… but the log signed ' + short(r.signed) + '…'}` }),
      el('div', { html: `${r.sigOk === true ? '✓ Ed25519 signature verifies' : r.sigOk === false ? '✗ signature invalid' : '· signature check unavailable in this browser (hashes still verified)'}` }),
      r.last ? el('div', { html: `${r.wOk >= LG.policy.k ? '✓' : '✗'} ${r.wOk} of ${LG.policy.witnesses.length} witness cosignatures verify (policy needs ${LG.policy.k})` }) : ''));
  }
  const changed = cur.map((e, i) => (hx(leaves[i]) !== origLeaves[i] ? i : -1)).filter(i => i >= 0);
  if (changed.length) out.append(el('div', { class: 'chk no', html: `<b>Inclusion proof for entry #${changed[0]}</b><div>✗ its leaf hash no longer leads to the signed root. A verifier holding only the checkpoint knows <i>something</i> changed; an inclusion proof pinpoints <i>which</i> entry.</div>` }));
  const st = $('#lg-status'); st.className = 'status' + (allOk ? '' : ' bad');
  st.textContent = allOk ? `Valid: ${cur.length} events, every checkpoint root recomputed from the JSON in your browser.` : `TAMPERING DETECTED: ${changed.length} ${changed.length === 1 ? 'entry no longer matches' : 'entries no longer match'} the signed, witnessed roots.`;
  await lgRender(true);
}
$('#lg-verify').addEventListener('click', lgVerify);
$('#lg-tamper').addEventListener('click', async () => {
  const idx = cur.findIndex((e, i) => e.type === 'vote.cast' && i > 12); cur[idx].body.product = 'p_evil';
  await lgRender(true); $('#lg-status').className = 'status'; $('#lg-status').textContent = `Entry #${idx} was edited (product changed to "p_evil"). Press "Verify the log".`;
});
$('#lg-reset').addEventListener('click', async () => { cur = JSON.parse(JSON.stringify(LG.entries)); await lgRender(false); await lgVerify(); });
lgLoad().catch(e => { $('#lg-status').textContent = 'Could not load the sample ledger: ' + e.message; });

/* ---------- split view ---------- */
j('data/splitview.json').then(sv => {
  const box = $('#split');
  sv.steps.forEach((s, i) => box.append(el('div', { class: 'card step' + (s.clientAccepts ? ' ok' : ' no') },
    el('span', { class: 'pill ' + (s.clientAccepts ? 'g' : 'r') }, s.clientAccepts ? 'Client accepts' : 'Client rejects'),
    el('h3', {}, `${i + 1}. ${s.title}`), el('p', { class: 'mono' }, `size ${s.size} · root ${s.root.slice(0, 12)}…`),
    el('p', { class: 'fine' }, s.witnesses[0].startsWith('INCONSISTENT') ? 'Witnesses (all three): ' + s.witnesses[0] : 'Witnesses: cosigned by all three'))));
});

/* ---------- lab ---------- */
const KS = [['honest', 11, 'Honest regulars', 'honest'], ['newHonest', 12, 'Honest newcomers (maker-invited)', 'honest'], ['farm', 13, 'Cheap fresh farm', 'fake'], ['agedBought', 14, 'Aged bought accounts', 'fake']];
const ids = { honest: 'lab-h', newHonest: 'lab-n', farm: 'lab-f', agedBought: 'lab-a' };
function runLab() {
  const tier = $('#lab-tier').value, policy = $('#lab-policy').value;
  const per = {}, all = [];
  for (const [k, seed] of KS) { const n = +$('#' + ids[k]).value; $('#' + ids[k] + 'V').textContent = n; const b = population(k, n, seed, k); per[k] = b; all.push(...b); }
  const w = scoreLaunch({ tier }, all, { policy });
  const parts = KS.map(([k, , label, truth]) => ({ k, label, truth, r: scoreLaunch({ tier }, per[k], { policy }) }));
  const raw = w.rawBallots, clean = w.cleanBp / BP, kitty = w.kittyBp / BP;
  $('#lab-raw').textContent = raw; $('#lab-clean').textContent = clean.toFixed(1); $('#lab-kitty').textContent = kitty.toFixed(1);
  const max = Math.max(raw, clean, kitty, 1);
  $('#lab-bars').innerHTML = [['Raw', raw, ''], ['Clean', clean, 'g'], ['Kitty', kitty, 'r']].map(([n, v, c]) => `<div class="bar ${c}" role="img" aria-label="${n} ${v.toFixed(1)}"><i style="width:${(100 * v / max).toFixed(1)}%"></i></div>`).join('');
  const tb = $('#lab-table tbody'); tb.innerHTML = '';
  for (const p of parts) tb.append(el('tr', {}, el('td', {}, p.label), el('td', {}, String(p.r.rawBallots)), el('td', {}, (p.r.cleanBp / BP).toFixed(1)), el('td', {}, (p.r.kittyBp / BP).toFixed(1)), el('td', {}, el('span', { class: 'pill ' + (p.truth === 'fake' ? 'r' : 'g') }, p.truth))));
  const fakeK = parts.filter(p => p.truth === 'fake').reduce((s, p) => s + p.r.kittyBp, 0) / BP;
  const fakeC = parts.filter(p => p.truth === 'fake').reduce((s, p) => s + p.r.cleanBp, 0) / BP;
  const fakeRaw = parts.filter(p => p.truth === 'fake').reduce((s, p) => s + p.r.rawBallots, 0);
  const a = $('#lab-audit'); a.className = 'status' + (w.audit.flags.length ? ' warn' : '');
  a.textContent = w.audit.flags.length ? `Audit flags: ${w.audit.flags.join(', ')} → human review triggered (scores are not changed by flags)` : 'No audit flags.';
  const pct = (x, y) => (y ? Math.round(100 * x / y) : 0);
  const note = [];
  note.push(`Fake ballots are ${pct(fakeRaw, raw)}% of Raw, ${pct(fakeC, clean)}% of Clean and ${pct(fakeK, kitty)}% of Kitty.`);
  if (tier === 'FOSS_PURE' && policy === 'flat' && fakeK > 0.4 * kitty) note.push('Under flat +1, undetected sybils count in full. That is the honest weakness of the original rule.');
  if (+$('#lab-n').value > 0 && w.audit.flags.includes('fresh-heavy')) note.push('The honest newcomers look like a farm to any detector, and are discounted for it. That is the cost to honest newcomers.');
  if (+$('#lab-a').value > 0) note.push('Aged bought accounts look like regulars. Nothing in the scorer can see them.');
  $('#lab-read').textContent = note.join(' ');
}
['lab-tier', 'lab-policy', 'lab-h', 'lab-n', 'lab-f', 'lab-a'].forEach(id => $('#' + id).addEventListener('input', runLab));
const PRE = { honest: ['COMMERCIAL', 'gated', 420, 0, 0, 0], farm: ['FOSS_PURE', 'flat', 150, 0, 600, 0], aged: ['COMMERCIAL', 'gated', 300, 0, 0, 150], newcomers: ['FOSS_PURE', 'gated', 150, 250, 0, 0] };
document.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => { const [t, p, h, n, f, a] = PRE[b.dataset.preset]; $('#lab-tier').value = t; $('#lab-policy').value = p; $('#lab-h').value = h; $('#lab-n').value = n; $('#lab-f').value = f; $('#lab-a').value = a; runLab(); }));
runLab();

function runAcct() {
  const g = id => $('#' + id).value;
  ['age', 'hist', 'ring'].forEach(k => { $('#ac-' + k + 'V').textContent = g('ac-' + k); });
  const acct = { id: 'x', ageDays: +g('ac-age'), votes90d: +g('ac-hist'), makers90d: 10, catEntBp: 7000, verification: g('ac-ver'), comments90d: 10, launches: 0, timeEntBp: 8000, noveltyBp: 9000, ringBp: +g('ac-ring') * 100 };
  const tier = g('ac-tier'); const ex = explainBallot({ ref: 'x', account: acct }, { tier }); const f = trustFactorsBp(acct);
  $('#ac-w').textContent = fmt(ex.weightBp, 2); $('#ac-bar i').style.width = (ex.weightBp / 100) + '%';
  $('#ac-why').textContent = ex.reason === 'foss-flat-plus-one' || ex.reason === 'foss-gate-passed-plus-one' ? `Trust ${fmt(ex.trustBp, 2)}. Free + open source and the account passes the gate (7+ days, trust 0.20+): counts exactly +1.` : ex.reason === 'foss-gate-failed-trust-weight' ? `Trust ${fmt(ex.trustBp, 2)}. Fails the admission gate, so it counts at its trust weight.` : `Trust ${fmt(ex.trustBp, 2)} × tier multiplier ${fmt(ex.multBp, 2)} = ${fmt(ex.weightBp, 2)}.`;
  const names = { age: 'Account age', history: 'Reviewed history', diversity: 'Diversity', verification: 'Verification', engagement: 'Engagement', behavior: 'Behaviour', novelty: 'Novelty' };
  $('#ac-factors').innerHTML = Object.entries(f).map(([k, v]) => `<div class="factor"><span>${names[k]} (${CONFIG.trustWeightsBp[k] / 100}%)</span><span>${fmt(v, 2)}</span></div><div class="bar"><i style="width:${v / 100}%"></i></div>`).join('') + (ex.reason.startsWith('foss') ? '' : '') ;
}
['ac-age', 'ac-hist', 'ac-ver', 'ac-ring', 'ac-tier'].forEach(id => $('#' + id).addEventListener('input', runAcct));
runAcct();

/* ---------- attack table and day ---------- */
j('data/attacks.json').then(a => {
  const tb = $('#attackTable tbody');
  a.forEach(r => { const warn = r.tier === 'FOSS_PURE' && r.kittyFlat > 1.8 * r.clean;
    tb.append(el('tr', { class: r.name.includes('Honest') && !r.name.includes('+') ? '' : '' }, el('td', {}, r.name), el('td', {}, String(r.raw)), el('td', {}, r.clean.toFixed(0)), el('td', {}, r.kittyGated.toFixed(0)), el('td', { class: warn ? 'warn' : '' }, r.kittyFlat.toFixed(0)), el('td', {}, r.kittyFloor.toFixed(0)), el('td', {}, r.audit.flags.join(', ') || 'none'))); });
});
const VIEWS = [['raw', 'Raw'], ['clean', 'Clean'], ['kittyGated', 'Kitty (gated)'], ['kittyFlat', 'Kitty (flat)'], ['kittyFloor', 'Kitty (floor)'], ['honest', 'Truth']];
j('data/day.json').then(d => {
  const tabs = $('#dayTabs'); let view = 'raw';
  const render = () => {
    const rows = [...d.table].sort((a, b) => b[view] - a[view]);
    const tb = $('#dayTable tbody'); tb.innerHTML = '';
    rows.forEach((r, i) => tb.append(el('tr', { class: (i < 5 ? 'top5 ' : '') + (r.fake > 0.3 * r.honest ? 'fakey' : '') },
      el('td', {}, String(i + 1)), el('td', {}, r.name), el('td', {}, r.tier.replace('_', ' ')), el('td', {}, String(r.honest)), el('td', {}, String(r.fake)), el('td', {}, String(r.raw)), el('td', {}, r.clean.toFixed(0)),
      el('td', {}, (view === 'kittyFlat' ? r.kittyFlat : view === 'kittyFloor' ? r.kittyFloor : r.kittyGated).toFixed(0)), el('td', {}, '#' + r.rank.honest))));
    const top = rows.slice(0, 5); const tot = top.reduce((s, r) => s + r.honest + r.fake, 0), fk = top.reduce((s, r) => s + r.fake, 0);
    $('#dayTable th:nth-child(8)').textContent = view === 'kittyFlat' ? 'Kitty flat' : view === 'kittyFloor' ? 'Kitty floor' : 'Kitty gated';
    $('#daySummary').textContent = `Top 5 by ${VIEWS.find(v => v[0] === view)[1]}: ${top.map(r => r.name).join(', ')}. Fake ballots are ${Math.round(100 * fk / tot)}% of the ballots behind that top 5. The honest top 5 is ${d.summary.honestTop5.join(', ')}.`;
    [...tabs.children].forEach(b => b.setAttribute('aria-selected', String(b.dataset.v === view)));
  };
  VIEWS.forEach(([v, l]) => { const b = el('button', { class: 'tab', role: 'tab', type: 'button', 'data-v': v }, l); b.addEventListener('click', () => { view = v; render(); }); tabs.append(b); });
  render();
});

/* ---------- privacy demo ---------- */
(() => {
  const ps_ = [...population('honest', 150, 3, 'h'), ...population('agedBought', 1, 4, 'a')]; ps_[150].account.verification = 'strongId'; ps_[150].account.ageDays = 800;
  const q1 = ps_.filter(b => b.account.ageDays >= 365).length, q2 = ps_.filter(b => b.account.ageDays >= 365 && b.account.verification !== 'strongId').length;
  $('#dq1').textContent = q1; $('#dq2').textContent = q2; $('#dq3').textContent = q1 - q2;
  const bands = {}; ps_.forEach(b => { bands[b.account.verification] = (bands[b.account.verification] ?? 0) + 1; });
  let cells = Object.entries(bands); const hidden = new Set(cells.filter(([, v]) => v < CONFIG.reportMinCell).map(([k]) => k));
  if (hidden.size === 1) { const rest = cells.filter(([k]) => !hidden.has(k)).sort((a, b) => a[1] - b[1])[0]; if (rest) hidden.add(rest[0]); }
  $('#rep').innerHTML = `<div class="tw"><table><thead><tr><th>Verification</th><th>Votes</th></tr></thead><tbody>${cells.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${hidden.has(k) ? '<span class="pill r">suppressed</span>' : v}</td></tr>`).join('')}</tbody></table></div><p class="fine">${ps_.length} votes. Cells under ${CONFIG.reportMinCell} are hidden, and one more is hidden so subtraction cannot recover the first.</p>`;
})();

/* ---------- learning ---------- */
j('data/learning.json').then(L => {
  const gl = $('#gl'); const rg = () => { const q = $('#gl-q').value.toLowerCase(); gl.innerHTML = ''; L.glossary.filter(g => !q || (g.term + g.def).toLowerCase().includes(q)).forEach(g => gl.append(el('dt', {}, g.term), el('dd', { html: md(g.def) }))); };
  $('#gl-q').addEventListener('input', rg); rg();
  const my = $('#myths'); L.myths.forEach((m, i) => my.append(el('details', {}, el('summary', {}, `Myth ${i + 1}: “${m.myth}”`), el('p', { html: md('Reality: ' + m.reality) }))));
  const fq = $('#faq'); L.faq.forEach(f => fq.append(el('details', {}, el('summary', {}, f.q), el('p', { html: md(f.a) }))));
  const ex = $('#ex'); L.exercises.forEach((e, i) => { const parts = e.body.split(/```[a-z]*\n?/); const html = parts.map((p, k) => k % 2 ? `<pre>${esc(p.trim())}</pre>` : p.trim() ? `<p>${md(p.trim())}</p>` : '').join(''); ex.append(el('div', { class: 'card ex' }, el('h3', { html: `<span class="exn">${i + 1}</span> ${esc(e.title)}` }), el('div', { html }))); });
});
j('data/objections.json').then(O => { const ob = $('#ob'); O.forEach(o => ob.append(el('details', {}, el('summary', { html: `<span class="n">${o.n}</span> <span class="pill">${esc(o.who)}</span> ${md(o.objection)}` }), el('div', { class: 'obb', html: `<p><b>Honest answer.</b> ${md(o.answer)}</p><p class="fine">${md(o.status)}</p>` })))); });

/* ---------- roadmap ---------- */
const TL = [['0 · Reference', 'Spec, log, witnesses, scorer, simulations, vectors, this page. Done.'], ['1 · Shadow mode', 'Public-data collector, classifier with an "unknown" tier, proxy ranker, static board. No permission needed.'], ['2 · Counsel and DPIA', '60-minute counsel review. If it says no, the project narrows.'], ['3 · Read-only pilot', 'One historical day through the full pipeline on a sandbox export.'], ['4 · Dual-write', 'Outbox in the vote transaction, tiles, witnesses, anchors. No change to ranking.'], ['5 · Cards and reports', 'Transparency card for every tier; fixed cohort reports.'], ['6 · Clean and Kitty tabs', 'Both views live, labelled, with working appeals.'], ['7 · Bounty and audit', 'Public bounty and independent audit. Publish the embarrassing findings too.']];
const tl = $('#tl'); TL.forEach(([t, d]) => tl.append(el('div', { class: 'card' }, el('h3', {}, t), el('p', {}, d))));
