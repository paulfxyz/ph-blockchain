// ---- Ledger demo (real SHA-256 via WebCrypto) ----
const enc = new TextEncoder();
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const canon = o => Array.isArray(o) ? '[' + o.map(canon).join(',') + ']' : (o && typeof o === 'object') ? '{' + Object.keys(o).sort().map(k => JSON.stringify(k) + ':' + canon(o[k])).join(',') + '}' : JSON.stringify(o);
const GEN = '0'.repeat(64);
const handles = ['u_bubbles', 'u_julian', 'u_ricky', 'u_lahey', 'u_randy', 'u_trinity', 'u_cory', 'u_throwaway9'];
const prods = ['p_jager', 'p_shiny', 'p_kittycam'];
const whys = ['uses-daily', 'tried-it', 'supporter', 'curious'];
let entries = [];
const el = id => document.getElementById(id);
const pick = a => a[Math.floor(Math.random() * a.length)];

async function hashOf(e) { const { hash, ...p } = e; return sha(canon(p)); }
async function append(body) {
  const seq = entries.length, prev = seq ? entries[seq - 1].hash : GEN;
  const e = { v: 1, seq, ts: 1796342400 + seq * 7, type: 'vote.cast', body, prev };
  e.hash = await hashOf(e); entries.push(e);
}
async function render() {
  let ok = true, firstBad = -1, prev = GEN;
  const rows = [];
  for (const e of entries) {
    const good = e.prev === prev && (await hashOf(e)) === e.hash;
    if (!good && ok) { ok = false; firstBad = e.seq; }
    prev = e.hash;
    rows.push(`<div class="entry ${ok ? '' : 'bad'}"><div class="n">#${e.seq}</div><div>${e.body.voter} → <b>${e.body.product}</b> · why: ${e.body.why}<br>prev ${e.prev.slice(0, 12)}… · hash <b>${e.hash.slice(0, 12)}…</b>${ok ? '' : '<br>✗ does not match its recorded hash or its link'}</div></div>`);
  }
  el('entries').innerHTML = rows.join('');
  const st = el('lstatus'); st.className = 'status' + (ok ? '' : ' bad');
  st.textContent = ok ? `Chain valid · ${entries.length} entries · Merkle root would be re-derivable by anyone.` : `TAMPERING DETECTED at entry #${firstBad}. Every entry after it is invalid too.`;
  el('entries').scrollTop = el('entries').scrollHeight;
}
async function seed() { entries = []; for (let i = 0; i < 4; i++) await append({ voter: pick(handles), product: pick(prods), why: pick(whys) }); await render(); }
el('cast').onclick = async () => { await append({ voter: pick(handles), product: pick(prods), why: pick(whys) }); render(); };
el('tamper').onclick = () => { if (entries[2]) { entries[2].body = { ...entries[2].body, product: 'p_shiny', voter: 'u_throwaway9' }; render(); } };
el('reset').onclick = seed;
seed();

// ---- Kitty Count calculator (mirrors src/algorithm.js) ----
const C = { tiers: { FOSS_PURE: 1, FREE_CLOSED: .9, OPEN_CORE: .8, FREEMIUM: .7, COMMERCIAL: .6 }, ver: { none: 0, email: .25, oauth: .4, phone: .7, domain: .85, strongId: 1 } };
const $ = id => el(id);
function calc() {
  const age = +$('age').value, hist = +$('hist').value, div = +$('div').value / 100, ring = +$('ring').value / 100, fresh = +$('fresh').value / 100, k = +$('clus').value;
  $('ageV').textContent = age; $('histV').textContent = hist; $('divV').textContent = Math.round(div * 100); $('ringV').textContent = Math.round(ring * 100); $('freshV').textContent = Math.round(fresh * 100); $('clusV').textContent = k;
  const f = { age: 1 - Math.exp(-age / 180), history: 1 - Math.exp(-hist / 40), diversity: div, verification: C.ver[$('ver').value], engagement: Math.min(1, hist / 40), behavior: .8, novelty: Math.max(0, 1 - (k - 1) / 20) };
  const W = { age: .2, history: .2, diversity: .15, verification: .15, engagement: .1, behavior: .1, novelty: .1 };
  let t = 0; for (const x in W) t += W[x] * f[x]; t *= (1 - ring);
  const tier = $('tier').value, isFresh = age < 7;
  const db = isFresh && fresh > .25 ? Math.max(.35, 1 - (fresh - .25) / .75 * .65) : 1, dc = 1 / Math.sqrt(1 + (k - 1) / 3);
  let w, why;
  if ($('fraud').checked) { w = 0; why = 'Fraud-confirmed by public review: counts 0 on every product. Appealable on the record.'; }
  else if (tier === 'FOSS_PURE') { w = 1; why = 'Free and open source, no upsell: flat +1. No cap, no discount, no damping.'; }
  else { w = C.tiers[tier] * t * db * dc; why = `${C.tiers[tier]} (tier) × ${t.toFixed(2)} (trust) × ${db.toFixed(2)} (burst, fresh accounts only) × ${dc.toFixed(2)} (cluster)`; }
  $('w').textContent = w.toFixed(2); $('wwhy').textContent = why;
  $('wbar').firstElementChild.style.width = Math.round(w * 100) + '%'; $('wbar').className = 'bar' + (tier === 'FOSS_PURE' && !$('fraud').checked ? '' : ' r');
  $('factors').innerHTML = (tier === 'FOSS_PURE' ? '' : Object.entries(f).map(([n, v]) => `<div class="factor"><span>${n}</span><span>${v.toFixed(2)}</span></div><div class="bar"><i style="width:${Math.round(v * 100)}%"></i></div>`).join(''));
}
document.querySelectorAll('.calc select,.calc input').forEach(i => i.addEventListener('input', calc)); calc();

// ---- Simulation bars ----
fetch('data/simulation.json').then(r => r.json()).then(d => {
  const max = Math.max(...d.map(x => x.rawVotes));
  $('sim').innerHTML = d.map(x => `<div class="line"><div><b>${x.name}</b><br><span class="pill ${x.tier === 'FOSS_PURE' ? 'g' : 'r'}">${x.tier}</span></div>
    <div class="tr" role="img" aria-label="${x.rawVotes} raw votes, Kitty Count ${x.score.toFixed(1)}"><div class="raw" style="width:${x.rawVotes / max * 100}%"></div><div class="sc ${x.tier === 'FOSS_PURE' ? '' : 'c'}" style="width:${x.score / max * 100}%"></div></div>
    <div class="v">${x.rawVotes} → ${x.score.toFixed(1)}</div></div>`).join('');
}).catch(() => { $('sim').textContent = 'Run npm run simulate to generate data/simulation.json.'; });
