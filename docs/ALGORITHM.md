# The Kitty Count algorithm, v1.1

Implemented in `src/algorithm.js` (about 130 lines, no dependencies, runs unchanged in Node and in the browser lab on the landing page). Parameters are in `src/algorithm.config.js`. All arithmetic is integer basis points (10000 = 1.0), driven by two committed lookup tables (`src/tables.js`, sha256-pinned); there are no `Math.exp`, `Math.sqrt` or floating-point rounding steps at runtime, so any engine in any language reproduces the same numbers. A unit test fails the build if `Math.` ever appears in the module.

## 1. Three numbers per launch, not one

A single opaque rank is the thing people distrust. So the scorer publishes three, each answering a different question.

| View | Question it answers | Definition |
|---|---|---|
| Raw | What would a plain counter show? | Every active ballot. |
| Clean | How many votes' worth of credible, independent support is this? | Each eligible ballot weighs its account's trust `T`; linked clusters are capped; tier-neutral for every product, FOSS included. |
| Kitty | Clean plus the openness policy | Clean weights multiplied by the tier multiplier, with the published FOSS policy applied to `FOSS_PURE`. |

Recommendation: ship Clean as the default leaderboard and Kitty as a co-equal tab. Anti-spam and openness preference are two different decisions, and mixing them in one number lets critics attack both at once.

## 2. Rules the code enforces (each is a unit test)

1. A ballot's weight depends only on its own account and its own cluster peers. Votes from unrelated accounts, fraud-confirmed accounts, or ineligible accounts never change it. In v0.1 a confirmed-fraud cluster-mate still counted toward `k` in the cluster discount, so "honest votes never lose weight" was false (one 0.6 vote halved to 0.3 when nine confirmed-bad accounts shared its cluster). v1.1 excludes them before any context is computed, and tests `score(H plus confirmedBad) == score(H)` for every tier, every policy.
2. Ineligible ballots (not admitted, fraud-confirmed, zeroed by adjudication) are excluded first.
3. Weights are derived, not stored. The ledger holds inputs (bands); the scorer computes weights and publishes `score.checkpoint` events. A weight stored at cast time was wrong by construction because it depended on later votes.
4. The tier used is the latest resolved classification, not the one at cast time (otherwise a product that cheats as FOSS at 08:00 and is reclassified at 16:00 keeps its stolen weight).
5. Launch-wide burst damping is not part of the score. In v0.1 a rival flooding a launch with fresh accounts could depress honest ballots through `freshShare`. Burst becomes an audit signal that triggers human review, never a penalty applied to others.

## 3. Account trust

`T = (sum of W_i * f_i) * (1 - ringRisk)`, with all values in bp.

| Factor | Weight | How it is computed | Known weakness (Goodhart) |
|---|---|---|---|
| Age | 20% | `AGE_BP[days]` = `10000 * (1 - e^(-days/180))` (time constant 180 days; half-life 124.8 days) | Aged accounts can be bought |
| History | 20% | `HIST_BP[n]` = `10000 * (1 - e^(-n/40))`, n = reviewed votes in 90 days | Farmable by slow-burn voting |
| Diversity | 15% | category entropy times the number of distinct makers (cap at 10) | Cheap to fake with scripted browsing |
| Verification | 15% | none 0, email 0.25, oauth 0.40, phone 0.70, domain 0.25, strongId 1.0 | `domain` is worth the same as `email` until there is a curated allowlist: a $10 domain with a catch-all mailbox mints unlimited "work" accounts |
| Engagement | 10% | `(comments + 5*launches) * 0.05`, capped at 1 | Four launches alone saturate it |
| Behaviour | 10% | timing entropy | Can be randomised |
| Novelty | 10% | share of the account's votes not shared with its cluster | Cheap with unlinked accounts |

Rule of thumb printed on the lab page: every factor above is an input a patient attacker can manufacture. The scorer is an anti-casual-abuse filter, not a proof of humanity. The simulation proves this by including aged bought accounts that no factor can catch.

Tables: `AGE_BP[30] = 1535`, `AGE_BP[180] = 6321`, `AGE_BP[365] = 8684`, `HIST_BP[40] = 6321`. v0.1's `ageHalfLifeDays: 180` was a time constant, not a half-life (the factor reaches 0.5 after 124.8 days); the parameter is renamed.

## 4. Linked accounts: a cap, not a square root

v0.1 discounted each ballot by `d_cluster(k)` with a square-root shape; at k = 50 the discount is 0.2402, not the 0.27 the docs said, and a farm of 50 still contributed too much. v1.1 caps the sum: all ballots sharing a cluster tag on one launch can add at most 2.0 vote-equivalents in total (`clusterCapBp = 20000`), scaled proportionally. Ten linked honest-looking accounts at 0.4349 each add 2.0, not 4.349. Unknown cluster = a singleton (the unknown-coverage share is an audit metric).

## 5. The openness multiplier and the FOSS policy

Tier multipliers (Kitty view only): FOSS_PURE 1.00, FREE_CLOSED 0.90, OPEN_CORE 0.80, FREEMIUM 0.70, COMMERCIAL 0.60. Classification rules and 28 edge cases are in [CLASSIFICATION.md](CLASSIFICATION.md).

Paul's original rule: every eligible upvote on a fully free, open-source, no-upsell product counts +1. That is kept, as a named policy, because the choice is explicitly a preference of the community and should be debated in the open. But the honest analysis, which three reviewers made independently, is that flat +1 is a sybil surface: 600 undetected fake accounts add 600 points, because the licence of a product says nothing about whether an account is a distinct person. "Public scrutiny bounds it" was wrong; scrutiny has no mathematical damping effect.

| Policy (`fossPolicy`) | Rule for FOSS_PURE ballots | When to use it |
|---|---|---|
| `flat` | +1.0000 per eligible ballot, no cap | The original proposal. Use only with an admission gate and adjudication. |
| `gated` (default) | +1.0000 if the account is at least 7 days old and `T >= 0.20`; otherwise its trust weight. Linked clusters capped at 5.0. | Recommended pilot: keeps the promise for credible accounts, removes the free lunch for brand-new ones. |
| `floor` | `max(0.40, T)` with a 5.0 cluster cap | A compromise if flat feels too generous. |
| `neutral` | Same as Clean | Control group, or if the community decides openness should not affect rank. |

What protects flat and gated from sybils is exactly three things: the eligibility gate, adjudicated fraud (`weight.adjust zero`, restored on appeal), and audit signals that trigger human review. They do not make flat sybil-proof. The simulation shows the cost honestly (section 7).

## 6. Audit signals (never change a score; printed on every transparency card, FOSS included)

| Signal | Fires when | Why it matters |
|---|---|---|
| `fresh-heavy` | 40% or more of eligible ballots are from accounts under 7 days | Farms. Also fires on honest maker-invited newcomers, which is a false positive the review process must handle. |
| `cluster-heavy` | The largest linked cluster holds 20% or more of ballots (at least 10 votes) | Rings and farms |
| `low-trust-heavy` | 50% or more of ballots have `T < 0.20` | Thin-history crowds |

Because the card is generated for every tier, a FOSS launch cannot skip scrutiny by being FOSS.

## 7. What the simulations show

All numbers come from `npm run simulate` (seeded, reproducible) and are synthetic: the account profiles are assumed behaviours, not Product Hunt data. See [EVALUATION.md](EVALUATION.md) for how to replace them with real labels.

Attack lab (one launch, one attack; vote-equivalents):

| Scenario | Raw | Clean | Kitty gated | Kitty flat | Kitty floor |
|---|---:|---:|---:|---:|---:|
| Honest commercial, 420 honest | 420 | 288 | 173 | 173 | 173 |
| Honest FOSS, 420 honest | 420 | 288 | 420 | 420 | 288 |
| Commercial + 600 cheap farm accounts | 900 | 219 | 132 | 132 | 132 |
| Commercial + 150 aged bought accounts (300 honest) | 450 | 288 | 173 | 173 | 173 |
| FOSS + 600 cheap farm accounts (150 honest) | 750 | 113 | 160 | 750 | 319 |
| FOSS + 150 aged bought accounts (150 honest) | 300 | 184 | 300 | 300 | 184 |
| FOSS + 250 honest maker-invited newcomers (150 honest) | 400 | 146 | 199 | 400 | 204 |
| Commercial + 250 honest maker-invited newcomers | 400 | 145 | 87 | 87 | 87 |

Read it straight: cheap farms are heavily discounted (900 raw ballots become 219 clean), but 150 aged bought accounts on a commercial launch are invisible to every factor (300 honest plus 150 bought scores 288, as much as 420 honest voters would), and under `flat` a 600-account farm on a FOSS launch scores 750. The gated policy cuts that to 160, which is the point of the gate; the cost is that honest maker-invited newcomers on a FOSS launch are also discounted (the 250 newcomers lift gated from about 150 to 199, not to 400). That is why the gate, the audit and the human appeal path exist, and why we say "honest limit" out loud.

A 20-launch Product Hunt day (`examples/day.json`) mixes honest launches, farms, aged-bought votes, maker-invited newcomers and one FOSS sybil worst case. Top 5 by view: Raw and Clean differ because farms inflate raw; flat lets the FOSS sybil (MiniMD, 120 honest + 450 farm) take #1, while gated drops it to #11 and keeps the honest FOSS launches high. Where a legitimate FOSS launch is filled with honest newcomers (Kitty.dev), Clean ranks it #10 because it cannot tell invited newcomers from a farm; gated keeps it #3. That trade-off is the content of the policy debate and the page shows it live.

## 8. Worked example

Account: 400 days old, 35 reviewed votes in 90 days, 10 distinct makers, category entropy 0.70, phone-verified, 10 comments, behaviour 0.80, novelty 0.90, no ring risk.

Factors (bp): age 8916, history 5831, diversity 7000, verification 7000, engagement 5000, behaviour 8000, novelty 9000. `T = 0.7249`. On a COMMERCIAL launch: `0.6 * 0.7249 = 0.4349`. On a FOSS_PURE launch with `flat` or `gated`: `1.0000`.

## 9. Versioning and governance

Any change to the config, tables or code is an `algo.publish` event at least 14 days before activation, with the config hash and tables hash. Old scores remain replayable by version. See [GOVERNANCE.md](GOVERNANCE.md).
