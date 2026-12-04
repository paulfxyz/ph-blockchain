// "Kitty Count" v1.1: pure, deterministic, integer-only scoring. No Math calls, no floats, no I/O.
// Three published numbers per launch, so nobody has to trust a single opaque rank:
//   raw    every active ballot                                    (what a plain counter shows)
//   clean  tier-neutral, anti-spam weighted                       (the "who actually voted" view)
//   kitty  clean + the openness policy (flat +1 for FOSS_PURE)   (the proposal's headline number)
// Design rules (each one is a unit test):
//   1. A ballot's weight depends only on its own account and its own cluster peers. Votes by unrelated accounts,
//      confirmed-fraud accounts, or ineligible accounts can never change it (no collective punishment, no sabotage by flooding).
//   2. Ineligible and fraud-confirmed ballots are excluded BEFORE any context is computed.
//   3. FOSS_PURE flat +1 is a published POLICY, not a sybil defence: its protection is the eligibility gate, adjudicated
//      fraud (weight 0), and the audit signals that trigger human review. See docs/ALGORITHM.md.
import { CONFIG, BP } from './algorithm.config.js?v=d1551411';
import { AGE_BP, HIST_BP } from './tables.js?v=d1551411';

const mul = (a, b) => { const x = a * b; return (x - (x % BP)) / BP; };           // floor(a*b/BP), exact for ints < 2^53
const min = (a, b) => (a < b ? a : b);
const idx = (arr, i) => arr[i < 0 ? 0 : i >= arr.length ? arr.length - 1 : i];

/**
 * @typedef {{id:string, ageDays:number, votes90d:number, makers90d:number, catEntBp:number, verification:string,
 *   comments90d:number, launches:number, timeEntBp:number, noveltyBp:number, ringBp:number,
 *   admitted?:boolean, fraudConfirmed?:boolean}} Account
 * @typedef {{ref:string, account:Account, cluster?:string|null, active?:boolean, zeroed?:boolean}} Ballot
 */

export function trustFactorsBp(a, cfg = CONFIG) {
  return {
    age: idx(AGE_BP, a.ageDays),
    history: idx(HIST_BP, a.votes90d),
    diversity: mul(min(BP, a.catEntBp), min(BP, a.makers90d * 1000)),
    verification: cfg.verificationBp[a.verification] ?? 0,
    engagement: min(BP, (a.comments90d + 5 * a.launches) * 500),
    behavior: min(BP, a.timeEntBp),
    novelty: min(BP, a.noveltyBp),
  };
}

export function trustBp(a, cfg = CONFIG) {
  const f = trustFactorsBp(a, cfg);
  let sum = 0;
  for (const k of Object.keys(cfg.trustWeightsBp)) sum += cfg.trustWeightsBp[k] * f[k];
  const base = (sum - (sum % BP)) / BP;
  return mul(base, BP - min(BP, a.ringBp));
}

export const isEligible = b => b.active !== false && !b.zeroed && b.account.admitted !== false && !b.account.fraudConfirmed;

/** Scale weights down proportionally so that each cluster's total is at most `cap`. Unknown cluster = singleton. */
function capClusters(items, cap) {
  const sums = new Map();
  for (const it of items) if (it.cluster) sums.set(it.cluster, (sums.get(it.cluster) ?? 0) + it.w);
  for (const it of items) {
    const s = it.cluster ? sums.get(it.cluster) : 0;
    if (it.cluster && s > cap) { const x = it.w * cap; it.w = (x - (x % s)) / s; it.capped = true; }
  }
}

/** @param {{tier:string}} product @param {Ballot[]} ballots @param {{policy?:string}} [opts] */
export function scoreLaunch(product, ballots, opts = {}, cfg = CONFIG) {
  const policy = opts.policy ?? cfg.fossPolicy;
  const tier = cfg.tiers[product.tier];
  if (!tier) throw new Error('unknown tier ' + product.tier);
  const active = ballots.filter(b => b.active !== false);
  const E = active.filter(isEligible);                                   // context is computed over eligible ballots ONLY
  const items = E.map(b => ({ b, cluster: b.cluster ?? null, T: trustBp(b.account, cfg) }));

  const clean = items.map(it => ({ ...it, w: it.T }));
  capClusters(clean, cfg.clusterCapBp);

  const isFoss = product.tier === 'FOSS_PURE';
  let kitty;
  if (isFoss && policy === 'flat') kitty = items.map(it => ({ ...it, w: BP }));
  else if (isFoss && policy === 'gated') {
    kitty = items.map(it => ({ ...it, w: it.b.account.ageDays >= cfg.gate.minAgeDays && it.T >= cfg.gate.minTrustBp ? BP : it.T }));
    capClusters(kitty, cfg.fossClusterCapBp);
  } else if (isFoss && policy === 'floor') { kitty = items.map(it => ({ ...it, w: it.T > cfg.fossFloorBp ? it.T : cfg.fossFloorBp })); capClusters(kitty, cfg.fossClusterCapBp); }
  else if (isFoss || policy === 'neutral') kitty = clean.map(it => ({ ...it }));
  else { kitty = items.map(it => ({ ...it, w: mul(tier.multBp, it.T) })); capClusters(kitty, cfg.clusterCapBp); }

  const sum = xs => xs.reduce((s, x) => s + x.w, 0);
  const a = cfg.audit;
  const n = E.length;
  const fresh = E.filter(b => b.account.ageDays < a.freshDays).length;
  const lowT = items.filter(it => it.T < a.lowTrustBp).length;
  const cs = new Map(); for (const it of items) if (it.cluster) cs.set(it.cluster, (cs.get(it.cluster) ?? 0) + 1);
  let topCluster = 0; for (const v of cs.values()) if (v > topCluster) topCluster = v;
  const share = (x, d) => { if (!d) return 0; const y = x * BP; return (y - (y % d)) / d; };
  const audit = { freshShareBp: share(fresh, n), topClusterShareBp: share(topCluster, n), lowTrustShareBp: share(lowT, n), flags: [] };
  if (audit.freshShareBp >= a.freshShareFlagBp) audit.flags.push('fresh-heavy');
  if (n >= a.minVotesForClusterFlag && audit.topClusterShareBp >= a.clusterShareFlagBp) audit.flags.push('cluster-heavy');
  if (audit.lowTrustShareBp >= a.lowTrustShareFlagBp) audit.flags.push('low-trust-heavy');
  audit.reviewTrigger = audit.flags.length > 0;

  return {
    tier: product.tier, policy, algo: cfg.version,
    rawBallots: active.length,                                        // R: every active ballot
    ineligible: active.length - n,                                    // excluded (not admitted / fraud-confirmed / zeroed)
    eligible: n,                                                      // A
    cleanBp: sum(clean), kittyBp: sum(kitty),
    capped: kitty.filter(x => x.capped).length,
    audit,
  };
}

/** Per-ballot explanation for the transparency card / the in-browser lab. */
export function explainBallot(b, product, cfg = CONFIG) {
  if (!isEligible(b)) return { weightBp: 0, reason: b.account.fraudConfirmed ? 'fraud-confirmed' : 'not-eligible' };
  const T = trustBp(b.account, cfg), tier = cfg.tiers[product.tier];
  if (product.tier === 'FOSS_PURE' && cfg.fossPolicy === 'flat') return { weightBp: BP, reason: 'foss-flat-plus-one', trustBp: T };
  if (product.tier === 'FOSS_PURE' && cfg.fossPolicy === 'gated') return (b.account.ageDays >= cfg.gate.minAgeDays && T >= cfg.gate.minTrustBp) ? { weightBp: BP, reason: 'foss-gate-passed-plus-one', trustBp: T } : { weightBp: T, reason: 'foss-gate-failed-trust-weight', trustBp: T };
  return { weightBp: mul(tier.multBp, T), reason: 'weighted', multBp: tier.multBp, trustBp: T, factorsBp: trustFactorsBp(b.account, cfg) };
}

export const display = bp => (bp / BP).toFixed(2);
