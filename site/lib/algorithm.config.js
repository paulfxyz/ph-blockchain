// Kitty Count v1.1 parameters. Public, versioned, hash-pinned in an `algo.publish` ledger event.
// Changing anything here is a governance event (docs/GOVERNANCE.md), never a silent deploy.
// All quantities are integers in basis points (bp): 10000 = 1.0. No floats anywhere in scoring.
export const BP = 10000;

export const CONFIG = Object.freeze({
  version: 'kitty-count/1.1.0',

  // Openness tiers -> multiplier (bp). Used by the "kitty" view only; the "clean" view is tier-neutral by construction.
  tiers: Object.freeze({
    FOSS_PURE:   { multBp: 10000, label: 'Free + open source, no upsell' },
    FREE_CLOSED: { multBp: 9000,  label: 'Free, closed source, no upsell' },
    OPEN_CORE:   { multBp: 8000,  label: 'Open source with a paid tier, hosting or support product' },
    FREEMIUM:    { multBp: 7000,  label: 'Free tier with upsell' },
    COMMERCIAL:  { multBp: 6000,  label: 'Paid / commercial' },
  }),

  // Policy for FOSS_PURE in the kitty view:
  //   'flat'    every eligible ballot = +1.0000, no cap, no trust discount   (the original proposal)
  //   'gated'   +1.0000 only for ballots that pass the admission gate (account >= minAgeDays AND trust >= minTrustBp),
  //             everything else counts at its trust weight; linked clusters capped at fossClusterCapBp   (recommended hardening)
  //   'floor'   max(floorBp, trust), with a per-cluster cap                  (compromise)
  //   'neutral' same as the clean view                                       (control group)
  fossPolicy: 'gated',
  gate: Object.freeze({ minAgeDays: 7, minTrustBp: 2000 }),
  fossFloorBp: 4000,
  fossClusterCapBp: 50000,      // 'floor' and 'gated' policies: a linked cluster can add at most 5.0

  // Trust T = sum(W_i * f_i), then * (1 - ringRisk). Weights sum to 10000.
  trustWeightsBp: Object.freeze({ age: 2000, history: 2000, diversity: 1500, verification: 1500, engagement: 1000, behavior: 1000, novelty: 1000 }),
  verificationBp: Object.freeze({ none: 0, email: 2500, oauth: 4000, phone: 7000, domain: 2500, strongId: 10000 }),
  // NOTE: `domain` is deliberately worth the same as `email` until a curated high-cost-org allowlist exists:
  // a $10 domain with a catch-all mailbox mints unlimited "work" accounts (found by the Gemini reviewer).

  // Non-FOSS and clean view: linked accounts (same cluster tag) can add at most this much in total.
  clusterCapBp: 20000,          // 2.0 vote-equivalents

  // Audit signals (never change a score; they trigger human review and are printed on every transparency card, FOSS included).
  audit: Object.freeze({ freshDays: 7, freshShareFlagBp: 4000, clusterShareFlagBp: 2000, minVotesForClusterFlag: 10, lowTrustBp: 2000, lowTrustShareFlagBp: 5000 }),

  // Reported separately from scores
  reportMinVotes: 100, reportMinCell: 20,
});
