// Deterministic simulations. Same seeds => same numbers. Output feeds the landing page and docs.
//   1. attack lab: one launch, one attack at a time, all views and policies
//   2. a 20-launch Product Hunt day with honest launches, cheap farms, aged-bought votes, maker-invited newcomers and a FOSS sybil worst case
import { writeFileSync, mkdirSync } from 'node:fs';
import { scoreLaunch } from '../src/algorithm.js';
import { population } from '../src/synth.js';
import { BP } from '../src/algorithm.config.js';

const vote = bp => Math.round(bp / 100) / 100;       // bp -> vote-equivalents, 2 decimals
const mk = (spec, seed) => spec.flatMap((s, i) => population(s[0], s[1], seed + i * 101, s[0] + i));
const views = (tier, ballots) => {
  const flat = scoreLaunch({ tier }, ballots, { policy: 'flat' });
  const floor = scoreLaunch({ tier }, ballots, { policy: 'floor' });
  const gated = scoreLaunch({ tier }, ballots, { policy: 'gated' });
  return { raw: flat.rawBallots, clean: vote(flat.cleanBp), kittyFlat: vote(flat.kittyBp), kittyGated: vote(gated.kittyBp), kittyFloor: vote(floor.kittyBp), audit: flat.audit, capped: flat.capped };
};

// ---- 1. attack lab ----
const attacks = [
  ['Honest commercial launch',                    'COMMERCIAL', [['honest', 420]]],
  ['Honest FOSS launch',                          'FOSS_PURE',  [['honest', 420]]],
  ['Commercial + 600 cheap farm accounts',        'COMMERCIAL', [['honest', 300], ['farm', 600]]],
  ['Freemium + 600 cheap farm accounts',          'FREEMIUM',   [['honest', 300], ['farm', 600]]],
  ['Commercial + 150 aged bought accounts',       'COMMERCIAL', [['honest', 300], ['agedBought', 150]]],
  ['FOSS + 600 cheap farm accounts (worst case)', 'FOSS_PURE',  [['honest', 150], ['farm', 600]]],
  ['FOSS + 150 aged bought accounts',             'FOSS_PURE',  [['honest', 150], ['agedBought', 150]]],
  ['FOSS + 250 honest maker-invited newcomers',   'FOSS_PURE',  [['honest', 150], ['newHonest', 250]]],
  ['Commercial + 250 honest maker-invited newcomers', 'COMMERCIAL', [['honest', 150], ['newHonest', 250]]],
].map(([name, tier, spec], i) => { const b = mk(spec, 1000 + i * 17); return { name, tier, composition: Object.fromEntries(spec), ...views(tier, b) }; });

// ---- 2. a 20-launch day ----
const day = [
  ['SynapseAI',   'COMMERCIAL', [['honest', 520], ['agedBought', 150]]],
  ['Beacon CRM',  'FREEMIUM',   [['honest', 380], ['farm', 200]]],
  ['OpenLedger',  'FOSS_PURE',  [['honest', 340]]],
  ['PromptPilot', 'COMMERCIAL', [['honest', 410], ['farm', 120]]],
  ['Kitty.dev',   'FOSS_PURE',  [['honest', 150], ['newHonest', 250]]],
  ['ShipFast Pro','FREEMIUM',   [['honest', 300]]],
  ['Quill',       'OPEN_CORE',  [['honest', 290]]],
  ['PixelForge',  'FREE_CLOSED',[['honest', 260]]],
  ['LedgerLite',  'COMMERCIAL', [['honest', 240], ['agedBought', 90]]],
  ['MiniMD',      'FOSS_PURE',  [['honest', 120], ['farm', 450]]],
  ['TrackIt',     'FREEMIUM',   [['honest', 220]]],
  ['Hushmail2',   'COMMERCIAL', [['honest', 200]]],
  ['Orbit',       'OPEN_CORE',  [['honest', 190]]],
  ['Nimbus',      'FREEMIUM',   [['honest', 180], ['farm', 90]]],
  ['DocuBot',     'COMMERCIAL', [['honest', 170]]],
  ['Fern',        'FOSS_PURE',  [['honest', 160]]],
  ['Lumen',       'FREE_CLOSED',[['honest', 150]]],
  ['Pipeline',    'COMMERCIAL', [['honest', 140]]],
  ['Tidy',        'FREEMIUM',   [['honest', 130]]],
  ['Notebook',    'FOSS_PURE',  [['honest', 120]]],
].map(([name, tier, spec], i) => {
  const b = mk(spec, 5000 + i * 31);
  const fake = spec.filter(s => s[0] === 'farm' || s[0] === 'agedBought').reduce((a, s) => a + s[1], 0);
  const honest = spec.filter(s => s[0] === 'honest' || s[0] === 'newHonest').reduce((a, s) => a + s[1], 0);
  return { name, tier, honest, fake, ...views(tier, b) };
});
const rank = (arr, key) => { const o = [...arr].sort((a, b) => b[key] - a[key]).map(x => x.name); return Object.fromEntries(o.map((n, i) => [n, i + 1])); };
const keys = { raw: rank(day, 'raw'), clean: rank(day, 'clean'), kittyFlat: rank(day, 'kittyFlat'), kittyGated: rank(day, 'kittyGated'), kittyFloor: rank(day, 'kittyFloor'), honest: rank(day, 'honest') };
const table = day.map(d => ({ ...d, rank: Object.fromEntries(Object.keys(keys).map(k => [k, keys[k][d.name]])) }));
const top5 = k => table.filter(d => d.rank[k] <= 5);
const summary = Object.fromEntries(['raw', 'clean', 'kittyFlat', 'kittyGated', 'kittyFloor'].map(k => [k, {
  top5: top5(k).sort((a, b) => a.rank[k] - b.rank[k]).map(d => d.name),
  fakeShareInTop5: Math.round(100 * top5(k).reduce((s, d) => s + d.fake, 0) / top5(k).reduce((s, d) => s + d.fake + d.honest, 0)),
}]));
summary.honestTop5 = table.filter(d => d.rank.honest <= 5).sort((a, b) => a.rank.honest - b.rank.honest).map(d => d.name);

mkdirSync('site/data', { recursive: true });
for (const d of ['site/data', 'examples']) {
  writeFileSync(d + '/attacks.json', JSON.stringify(attacks, null, 2));
  writeFileSync(d + '/day.json', JSON.stringify({ note: 'Synthetic. Assumed behaviours, not Product Hunt data. See docs/EVALUATION.md.', table, summary }, null, 2));
}
console.table(attacks.map(a => ({ name: a.name, raw: a.raw, clean: a.clean, flat: a.kittyFlat, gated: a.kittyGated, floor: a.kittyFloor, flags: a.audit.flags.join(',') })));
console.table(table.map(d => ({ name: d.name, tier: d.tier, honest: d.honest, fake: d.fake, raw: d.raw, clean: d.clean, flat: d.kittyFlat, gated: d.kittyGated, floor: d.kittyFloor, rRaw: d.rank.raw, rClean: d.rank.clean, rFlat: d.rank.kittyFlat, rGated: d.rank.kittyGated, rFloor: d.rank.kittyFloor, rTruth: d.rank.honest })));
console.log(JSON.stringify(summary, null, 1));
