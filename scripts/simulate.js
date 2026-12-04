// Deterministic launch-day simulation. Same seed => same numbers. Output feeds the landing page.
import { writeFileSync, mkdirSync } from 'node:fs';
import { scoreProduct, transparencyCard } from '../src/algorithm.js';

let s = 42; const rnd = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
const pick = (a, b) => a + (b - a) * rnd();

const organic = i => ({ account: { id: 'o' + i, ageDays: pick(30, 1800), eligibleVotes90d: pick(5, 120), distinctMakers90d: pick(3, 40), categoryEntropy: pick(0.4, 0.95),
  verification: ['email','oauth','phone','oauth','domain'][Math.floor(rnd()*5)], comments90d: pick(0, 30), launches: rnd() < 0.08 ? 1 : 0,
  timingEntropy: pick(0.5, 0.95), clusterNovelty: pick(0.7, 1), ringRisk: pick(0, 0.08), fraudConfirmed: false } });
const sybil = (i, c) => ({ clusterId: 'c' + (i % c), account: { id: 's' + i, ageDays: pick(0, 6), eligibleVotes90d: pick(0, 2), distinctMakers90d: pick(0, 2), categoryEntropy: pick(0, 0.15),
  verification: ['none','email'][Math.floor(rnd()*2)], comments90d: 0, launches: 0, timingEntropy: pick(0, 0.2), clusterNovelty: pick(0, 0.2), ringRisk: pick(0.4, 0.9), fraudConfirmed: false } });
const org = n => Array.from({ length: n }, (_, i) => organic(i));
const bot = (n, c) => Array.from({ length: n }, (_, i) => sybil(i, c));

const scenarios = [
  { name: 'Honest FOSS tool',            tier: 'FOSS_PURE',  votes: [...org(420)] },
  { name: 'Honest paid app',             tier: 'COMMERCIAL', votes: [...org(420)] },
  { name: 'Paid app + 600 sybil upvotes', tier: 'COMMERCIAL', votes: [...org(300), ...bot(600, 20)] },
  { name: 'Freemium + 600 sybil upvotes', tier: 'FREEMIUM',   votes: [...org(300), ...bot(600, 20)] },
  { name: 'FOSS tool, small honest crowd', tier: 'FOSS_PURE', votes: [...org(180)] },
];
const out = scenarios.map(sc => ({ name: sc.name, tier: sc.tier, ...scoreProduct({ tier: sc.tier }, sc.votes), card: transparencyCard({ tier: sc.tier }, sc.votes) }));
mkdirSync('site/data', { recursive: true });
writeFileSync('site/data/simulation.json', JSON.stringify(out, null, 2));
writeFileSync('examples/simulation.json', JSON.stringify(out, null, 2));
console.table(out.map(({ name, tier, rawVotes, score, efficiency, fraudRejected }) => ({ name, tier, rawVotes, score, efficiency, fraudRejected })));
