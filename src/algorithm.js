// "Kitty Count": the proposed upvote weighting. Pure functions, deterministic, no I/O.
// score(product) = sum over valid upvotes of weight(vote)
//   FOSS_PURE product:  weight = 1.0 for every non-fraud account. No caps, no damping, no trust discount.
//   any other product:  weight = m_tier * T(account) * d_burst * d_cluster          (each factor in [0,1])
import { CONFIG } from './algorithm.config.js';

const clamp01 = x => Math.max(0, Math.min(1, x));
const round4 = x => Math.round(x * 1e4) / 1e4;

/**
 * @typedef {{id:string, ageDays:number, eligibleVotes90d:number, distinctMakers90d:number, categoryEntropy:number,
 *   verification:keyof typeof CONFIG.verificationLevels, comments90d:number, launches:number,
 *   timingEntropy:number, clusterNovelty:number, ringRisk:number, fraudConfirmed:boolean}} Account
 * categoryEntropy, timingEntropy, clusterNovelty, ringRisk are normalised to [0,1] upstream (see docs/ALGORITHM.md).
 */

/** Trust factors, each in [0,1]. Exposed so the UI can show *why* an account weighs what it weighs. */
export function trustFactors(a, cfg = CONFIG) {
  return {
    age: 1 - Math.exp(-a.ageDays / cfg.ageHalfLifeDays),
    history: 1 - Math.exp(-a.eligibleVotes90d / cfg.historyVotesSaturation),
    diversity: clamp01(a.categoryEntropy) * clamp01(a.distinctMakers90d / 10),
    verification: cfg.verificationLevels[a.verification] ?? 0,
    engagement: clamp01((a.comments90d + 5 * a.launches) / 20),
    behavior: clamp01(a.timingEntropy),
    novelty: clamp01(a.clusterNovelty),
  };
}

export function trust(a, cfg = CONFIG) {
  const f = trustFactors(a, cfg);
  let t = 0;
  for (const k of Object.keys(cfg.trustWeights)) t += cfg.trustWeights[k] * f[k];
  return clamp01(t) * (1 - clamp01(a.ringRisk));
}

/** Per-product context computed from the ledger window (first 24h of a launch). */
export function burstDamping(freshShare, cfg = CONFIG) {
  const { freshShareThreshold: th, minDamping } = cfg.burst;
  if (freshShare <= th) return 1;
  const over = (freshShare - th) / (1 - th);
  return Math.max(minDamping, 1 - over * (1 - minDamping));
}
export const clusterDamping = (k, cfg = CONFIG) => 1 / Math.sqrt(1 + Math.max(0, k - 1) / cfg.cluster.kappa);

/**
 * @param {Account} account
 * @param {{tier:keyof typeof CONFIG.tiers}} product
 * @param {{freshShare:number, clusterVotes:number}} ctx
 */
export function voteWeight(account, product, ctx, cfg = CONFIG) {
  if (account.fraudConfirmed) return { weight: cfg.fraudConfirmedWeight, reason: 'fraud-confirmed' };
  const tier = cfg.tiers[product.tier];
  if (!tier) throw new Error('unknown tier ' + product.tier);
  if (tier.uncapped) return { weight: cfg.foss.weight, reason: 'foss-flat-plus-one' };
  const isFresh = account.ageDays < cfg.burst.freshAccountDays;
  // Burst damping hits only the fresh accounts' own votes, so a rival cannot grief a product by flooding it with bots.
  const t = trust(account, cfg), db = isFresh ? burstDamping(ctx.freshShare, cfg) : 1, dc = clusterDamping(ctx.clusterVotes, cfg);
  return { weight: round4(tier.multiplier * t * db * dc), reason: 'commercial-weighted', parts: { tier: tier.multiplier, trust: round4(t), burst: round4(db), cluster: round4(dc) } };
}

/** Score a whole launch. `votes` = [{account, clusterId}] */
export function scoreProduct(product, votes, cfg = CONFIG) {
  const fresh = votes.filter(v => v.account.ageDays < cfg.burst.freshAccountDays).length;
  const freshShare = votes.length ? fresh / votes.length : 0;
  const clusterCounts = new Map();
  for (const v of votes) clusterCounts.set(v.clusterId ?? v.account.id, (clusterCounts.get(v.clusterId ?? v.account.id) ?? 0) + 1);
  let score = 0, raw = 0, rejected = 0;
  for (const v of votes) {
    raw += 1;
    const r = voteWeight(v.account, product, { freshShare, clusterVotes: clusterCounts.get(v.clusterId ?? v.account.id) }, cfg);
    if (r.weight === 0) rejected++;
    score += r.weight;
  }
  return { rawVotes: raw, score: round4(score), fraudRejected: rejected, freshShare: round4(freshShare), efficiency: raw ? round4(score / raw) : 0 };
}

/** Transparency card for non-FOSS launches: everything a reader needs to judge the buzz. */
export function transparencyCard(product, votes, cfg = CONFIG) {
  const n = votes.length || 1;
  const s = scoreProduct(product, votes, cfg);
  const bucket = (fn) => { const o = {}; for (const v of votes) { const k = fn(v.account); o[k] = (o[k] ?? 0) + 1; } return Object.fromEntries(Object.entries(o).map(([k, c]) => [k, round4(c / n)])); };
  return {
    tier: product.tier, ...s,
    cohorts: {
      accountAge: bucket(a => a.ageDays < 7 ? '<7d' : a.ageDays < 90 ? '7-90d' : a.ageDays < 365 ? '90-365d' : '>1y'),
      verification: bucket(a => a.verification),
      trust: bucket(a => { const t = trust(a, cfg); return t < 0.2 ? 'very-low' : t < 0.4 ? 'low' : t < 0.6 ? 'medium' : t < 0.8 ? 'high' : 'very-high'; }),
      ringRisk: bucket(a => a.ringRisk > 0.5 ? 'high' : a.ringRisk > 0.2 ? 'some' : 'none'),
    },
  };
}
