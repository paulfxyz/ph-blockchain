// Fixed, non-overlapping cohort reports with small-cell suppression and optional differential privacy.
// Why not arbitrary cohort filters? Two overlapping queries ("votes from 90-365d accounts", then "... that are also phone-verified")
// subtract to reveal one person. So the public API only serves the fixed reports below (docs/PRIVACY.md).
import { bandAge } from './privacy.js';
import { trustBp } from './algorithm.js';
import { CONFIG } from './algorithm.config.js';

export const CUTS = {
  age: b => bandAge(b.account.ageDays),
  verification: b => b.account.verification,
  trust: b => { const t = trustBp(b.account); return t < 2000 ? 'very-low' : t < 4000 ? 'low' : t < 6000 ? 'medium' : t < 8000 ? 'high' : 'very-high'; },
};

/** Deterministic seeded PRNG (mulberry32), so a published DP report can be re-derived and audited. */
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const laplace = (scale, r) => { const u = r() - 0.5; return -scale * Math.sign(u) * Math.log(1 - 2 * Math.abs(u)); };

/**
 * @param {Array} ballots eligible-or-not ballots of ONE launch
 * @param {{epsilon?:number, seed?:number}} [opts] epsilon = total budget per launch report (split evenly over the cuts). Omit for exact (suppressed) counts.
 */
export function launchReport(ballots, opts = {}, cfg = CONFIG) {
  const active = ballots.filter(b => b.active !== false);
  if (active.length < cfg.reportMinVotes) return { published: false, reason: `fewer than ${cfg.reportMinVotes} votes: no cohort report (individual votes are still in the public log as unlinkable events)` };
  const r = rng(opts.seed ?? 1);
  const cuts = Object.keys(CUTS);
  const eps = opts.epsilon ? opts.epsilon / cuts.length : null;
  const out = { published: true, total: active.length, epsilon: opts.epsilon ?? null, cuts: {} };
  for (const c of cuts) {
    const counts = {};
    for (const b of active) { const k = CUTS[c](b); counts[k] = (counts[k] ?? 0) + 1; }
    let cells = Object.entries(counts).map(([k, v]) => [k, eps ? Math.max(0, Math.round(v + laplace(1 / eps, r))) : v]);
    // primary suppression: small cells. complementary suppression: if exactly one cell is hidden, hide the smallest other one too.
    const hidden = new Set(cells.filter(([, v]) => v < cfg.reportMinCell).map(([k]) => k));
    if (hidden.size === 1) { const rest = cells.filter(([k]) => !hidden.has(k)).sort((a, b) => a[1] - b[1])[0]; if (rest) hidden.add(rest[0]); }
    out.cuts[c] = Object.fromEntries(cells.map(([k, v]) => [k, hidden.has(k) ? 'suppressed' : v]));
  }
  return out;
}

/** Shows why overlapping filters are unsafe: subtracting two "harmless" counts isolates one voter. */
export function differencingAttack(ballots) {
  const a = ballots.filter(b => b.account.ageDays >= 365).length;
  const b = ballots.filter(b => b.account.ageDays >= 365 && b.account.verification !== 'strongId').length;
  return { query1: 'age >= 1y', q1: a, query2: 'age >= 1y AND verification != strongId', q2: b, leaked: `${a - b} voter(s) are age>=1y AND strongId` };
}
