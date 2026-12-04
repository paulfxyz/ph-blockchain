// Kitty Count v1 parameters. Public, versioned, and published to the ledger as an `algo.publish` event.
// Changing anything here is a governance event (see docs/GOVERNANCE.md), never a silent deploy.
export const CONFIG = Object.freeze({
  version: 'kitty-count/1.0.0',

  // Product openness tiers -> base multiplier m_tier
  tiers: {
    FOSS_PURE:   { multiplier: 1.0,  uncapped: true,  label: 'Free + open source, no upsell' },
    FREE_CLOSED: { multiplier: 0.9,  uncapped: false, label: 'Free, closed source, no upsell' },
    OPEN_CORE:   { multiplier: 0.8,  uncapped: false, label: 'Open source with paid tier / hosting / freemium' },
    FREEMIUM:    { multiplier: 0.7,  uncapped: false, label: 'Freemium / free tier with upsell' },
    COMMERCIAL:  { multiplier: 0.6,  uncapped: false, label: 'Paid / commercial' },
  },

  // Trust score T = sum(weight_i * factor_i), then * (1 - ringRisk)
  trustWeights: { age: 0.20, history: 0.20, diversity: 0.15, verification: 0.15, engagement: 0.10, behavior: 0.10, novelty: 0.10 },
  ageHalfLifeDays: 180,       // age factor = 1 - exp(-days / 180)
  historyVotesSaturation: 40, // eligible past votes (90d) for history factor to reach ~63%
  verificationLevels: { none: 0, email: 0.25, oauth: 0.4, phone: 0.7, domain: 0.85, strongId: 1.0 },

  // Commercial-only damping (never applied to FOSS_PURE)
  burst: { freshAccountDays: 7, freshShareThreshold: 0.25, minDamping: 0.35 },
  cluster: { kappa: 3 },        // delta_cluster = 1 / sqrt(1 + (k-1)/kappa)

  // Account states
  fraudConfirmedWeight: 0,      // publicly failed test + review. Applies to ALL tiers. Reversible via appeal.
  foss: { weight: 1.0 },        // flat +1 for every non-fraud account on a FOSS_PURE product
});
