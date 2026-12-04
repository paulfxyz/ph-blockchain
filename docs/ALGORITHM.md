# The Kitty Count: upvote algorithm v1 (`kitty-count/1.0.0`)

Reference: [`src/algorithm.js`](../src/algorithm.js) · parameters: [`src/algorithm.config.js`](../src/algorithm.config.js) · tests: [`test/algorithm.test.js`](../test/algorithm.test.js)

## Design goals

1. **Free and open source gets a flat +1, uncapped.** If a product is fully free, OSI-licensed open source, with no freemium, no paid tier and no upsell, *every* upvote it receives counts exactly 1. No trust discount, no velocity damping, no cap.
2. **Buzzing commercial products must prove the buzz.** Weight depends on who voted (history, verification, behaviour) and on how the votes arrived (bursts, clusters). Everything is public.
3. **Transparent, reproducible, contestable.** Anyone can recompute any ranking from the ledger. Parameters are versioned and published to the ledger before they activate.
4. **No hidden penalties.** Every discount is shown with its reason on the product's transparency card.

## Formula

```
score(product) = Σ over valid upvotes v of  w(v)

if account is fraud-confirmed:           w = 0            (all tiers; appealable; public)
else if tier == FOSS_PURE:               w = 1
else:                                    w = m_tier · T(account) · d_burst(product) · d_cluster(v)
```

| symbol | meaning | range |
|---|---|---|
| `m_tier` | openness multiplier: FREE_CLOSED 0.9 · OPEN_CORE 0.8 · FREEMIUM 0.7 · COMMERCIAL 0.6 | (0,1) |
| `T(account)` | trust score, below | [0,1] |
| `d_burst` | damping on *fresh-account votes only* when a launch's votes are dominated by brand-new accounts | [0.35,1] |
| `d_cluster` | damping for many votes from one linked cluster (shared device/IP/ASN fingerprint, reciprocal-vote ring) | (0,1] |

Consequence: **a commercial vote can never weigh more than a FOSS vote** (tested). The best-case commercial account at best-case conditions weighs 0.6 on a paid product.

### Trust score

```
T = (0.20·age + 0.20·history + 0.15·diversity + 0.15·verification
   + 0.10·engagement + 0.10·behavior + 0.10·novelty) · (1 − ringRisk)
```

| factor | definition | anti-abuse role |
|---|---|---|
| age | `1 − e^(−days/180)` (180 is a time constant; the factor hits 0.5 at ≈125 days) | throwaway accounts |
| history | `1 − e^(−eligibleVotes90d/40)`; only votes that survived review | accounts that exist only to vote once |
| diversity | normalised category entropy × min(1, distinctMakers/10) | accounts that only ever vote for one maker/cluster |
| verification | none 0 · email .25 · OAuth .4 · phone .7 · domain .85 · strong ID 1 | cost of creating accounts |
| engagement | (comments + 5·launches)/20, capped | real participation |
| behavior | normalised entropy of vote timing (bots are metronomes) | automation |
| novelty | 1 − share of this account's device/network cluster in the product's votes | sybil farms |
| ringRisk | graph score: reciprocal maker↔voter edges, dense small subgraphs | voting rings, "upvote for upvote" |

### Damping (commercial tiers only)

- `d_burst`: applies only to votes cast by accounts younger than 7 days (so a rival cannot sabotage a product by flooding it with bots: honest votes are never discounted by someone else's fraud). If the share of votes from accounts younger than 7 days exceeds 25%, weight declines linearly to a floor of 0.35 at 100% fresh.
- `d_cluster = 1 / √(1 + (k−1)/3)` where k = votes from the same cluster on this product. 1 vote → 1.0, 10 → 0.5, 50 → 0.24.

## How a product becomes FOSS_PURE

All must hold, and the evidence is on the ledger as a `product.classify` event:

1. **License**: SPDX identifier on the [OSI-approved list](https://opensource.org/licenses), verified from the repo's LICENSE file (hash recorded).
2. **Control**: maker proves control of the repo (file `.ph-blockchain` in the default branch, or a signed commit).
3. **Free**: no paid plan, paywalled feature, hosted-for-money option, donation-gated feature, or sales funnel on the product's own pages. A crawler snapshots pricing/CTA pages; hashes go on the ledger. Donations/sponsor links that gate nothing are allowed.
4. **Challenge window**: 7 days for public disputes; disputes are decided by the review panel with written reasons on the ledger.
5. **Penalty for false claims**: reclassification, retroactive recompute from the ledger, public note. No silent punishment, no secret list.

`OPEN_CORE` covers open-source products that also sell hosting, support-as-product, or paid editions: still favoured over closed products, but not flat +1.

## Simulation

`npm run simulate` writes [`examples/simulation.json`](../examples/simulation.json). Deterministic seed. Headline (420 honest voters vs. 600 sybils):

| scenario | raw votes | Kitty Count |
|---|---|---|
| Honest FOSS tool | 420 | **420** |
| Honest paid app | 420 | 175.3 |
| Paid app + 600 sybil upvotes | 900 | 127.2* |
| Freemium + 600 sybil upvotes | 900 | 145.9* |

\* 300 honest voters plus 600 sybils. The 300 honest voters alone score about 125 (paid) and 146 (freemium), so 600 sybil upvotes add roughly 2 points or fewer, and they cannot reduce the honest score.

## Known weaknesses (we would rather say it ourselves)

- **Honest commercial products are discounted.** At 0.6–0.9 × trust, a good paid product loses ground to a good free one by design. This is a *policy choice*, not a measurement truth; the multipliers are the knob to debate publicly. A tier-neutral mode (`m_tier = 1` for all) is one config line away.
- **Tier gaming**: makers will strip pricing pages for launch day. Mitigation: crawler re-checks, retro-reclassification, a public strike history per maker.
- **Cluster fingerprints are privacy-sensitive**; only coarse, salted cluster IDs are published, never raw IP or device IDs.
- **Weights are a model.** Trust scores should be calibrated against labelled fraud; v1 coefficients are hand-set priors. Publishing the ledger lets third parties propose better ones, which is the point.
- **FOSS flat +1 can be brigaded** by a cheater who is *also* on a FOSS product. Accepted trade-off: the upside is bounded by public scrutiny, and fraud-confirmed accounts are zeroed on every tier.
