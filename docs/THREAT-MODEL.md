# Threat model: eighteen attacks, honestly graded

Definition first. A witnessed ledger can establish that Product Hunt recorded a vote and did not later remove it from the witnessed history. It cannot establish that the voter is a distinct person, controlled the account at the time, tried the product, acted independently, or voted without compensation. Those are five different claims. Actionable violations are: duplicate control, unauthorized use, consideration contingent on voting, organized vote exchange, and material tier misrepresentation. An invitation, a shared network, correlated taste and a sudden influx of genuine users are not violations by themselves.

## The log: adversaries and defences

| Adversary | Attack | Defence | Residual risk |
|---|---|---|---|
| Operator | Edit or delete a past entry | Merkle root changes; checkpoints and witnesses expose it | None if clients check witnesses |
| Operator | Split view (different histories to different people) | k-of-n witnesses refuse inconsistent checkpoints (tested) | Needs 2k-n colluding witnesses to fork |
| Operator | Backdate or withhold a vote | Receipts with 60 s deadline, `late` flag after `day.close`, canary votes, witness timestamps | A vote dropped before any receipt leaves no evidence |
| Operator | Mint votes or retractions for real accounts | Per-device signed vote intents (optional `account.key`); sampled audits of nullifiers | Without device keys, the record is "PH's assertions" |
| Stolen log key | Forge entries | Witnesses will not cosign a fork; forged entries can only be appended; key revoked at `lastGoodSize` | Short window until detected |
| Outsider | Re-identify a voter | Two-plane design, no stable identifiers in leaves, banded inputs, bucketed time | Context attacks remain; see [PRIVACY.md](PRIVACY.md) |
| Outsider | Differencing on cohort filters | Fixed non-overlapping reports, suppression, optional DP | Residual leakage at small sizes |

## Voting abuse catalogue (what the scorer does, what it cannot)

Costs are units to estimate, not vendor quotes. "Signal" means a reason to investigate, never grounds to accuse a voter publicly. Mapped from the GPT review; benign alternatives are listed because false positives are the most expensive failure.

| # | Attack | Signal and benign alternative | What v1.1 does | What it cannot do |
|---|---|---|---|---|
| 1 | Disposable-account farm | Creation cohorts, repeated co-targeting. A press mention also recruits newcomers. | Discounted by age and history on paid launches; gated on FOSS | Under `flat`, every unflagged account counts +1 |
| 2 | Aged-account resale or rental | Abrupt change in session continuity. Travel and returning users look similar. | Nothing (age is the thing being bought) | Detect it. Needs continuity-of-control signals and owner verification |
| 3 | Unauthorized use of established accounts | Owner disputes a vote; unusual session then recovery | Retract the unauthorized event, not the victim's history | Prevent the vote |
| 4 | Slow-burn farming | Accounts mature together and converge on clients | Track repeated convergence across launches | Inputs are purchasable; "survived review" is not "verified honest" |
| 5 | Closed voting pod | Dense voter-maker overlap relative to category | Cluster cap; corroboration required | `ringRisk` is an input, not an implemented detector |
| 6 | Upvote-for-upvote clearing group | Multi-launch cycles plus evidence of exchange | Campaign-graph review | Pairwise reciprocity misses indirect settlement |
| 7 | Human task marketplace | Repeat campaign membership | Weight is real for real accounts | Tell paid from unpaid humans |
| 8 | Customer bribery | An email conditioning a benefit on voting | Private reporting channel; publish the rule on unconditional versus contingent incentives | Public voter histories can give the payer receipts, so identity is not public by default |
| 9 | Maker-invited cohort | High referral concentration. Usually not fraud. | Compare invited and organic cohorts; do not accuse | New legitimate accounts can be double-discounted (the simulation shows it) |
| 10 | Employer or investor pressure | Private reports of quotas or proof-of-vote requests | Cluster cap catches some colleagues | The coercion. Public handles make compliance checkable by the pressuring party |
| 11 | Rival flooding or framing | A hostile cohort overlaps a rival's legitimate cohort | Weights depend only on own account and own cluster, so floods cannot reduce honest ballots (tested) | Reputational harm from the flood being visible. Never infer the beneficiary commissioned it |
| 12 | Coordinated complaints against a rival | Duplicated allegations without independent evidence | Deduplicate by evidence, not petition size; publish latency | Eliminate review cost |
| 13 | False pure-FOSS claim | Binary or hosted service lacks components present in the marketed product | Evidence bound to a specific artefact, release and feature set; covenant window | Prove source completeness from a licence file alone |
| 14 | Stealth-commercial "free" tool | Affiliate destination, related-party checkout | Related-service disclosure; 90-day retroactive reclassification | Off-site consideration |
| 15 | Trust laundering through ordinary activity | Activity improves several factors without independent evidence | Cap engagement; track correlated activity | Additive points count correlated activity as multiple credentials |
| 16 | Cluster fragmentation or missing linkage | Unusually high missingness | Report unknown-cluster coverage separately | Privacy tools produce legitimate missingness |
| 17 | Early placement, late retraction | Early rank excursions then concentrated withdrawals | Log keeps casts and withdrawals; separate provisional rank, award-time rank, corrected rank | Claw back discovery traffic |
| 18 | Insider attestation or selective omission | Divergence between receipts, logged events and adjudications | Inclusion deadlines; separate attestor from appeals reviewer | A consistent witnessed history of false attestations |

## Findings from the reviews, now fixed

| Finding | Fix |
|---|---|
| Honest ballots lost weight when confirmed-fraud accounts joined their cluster | Excluded before context; regression test over every tier and policy |
| Launch-wide burst damping let a rival depress honest votes | Removed from scoring; audit signal only |
| FOSS flat +1 is a sybil surface | Policy knob plus gate, audit, adjudication; simulation shows the cost |
| `tierAtCast` preserved stolen weight after reclassification | Scorer uses latest resolved classification |
| 7-day challenge window is too short | Covenant and monitoring window of about 180 days; fast-track freeze under 2 hours on launch day for objective violations |
| Domain verification (0.85) above phone (0.70) was gameable with a $10 domain | Domain equals email until a curated allowlist exists |
| Stored per-vote weight was wrong by construction | Weights derived, published as `score.checkpoint` |
| Stable HMAC pseudonym linked a voter's whole history | Random vote ref, per-product nullifier, mutable opt-in identity |
| "OpenTimestamps every 10 minutes" and "anchoring stops split views" | Corrected; witnesses are the split-view defence |
| Math.exp makes scores non-reproducible across engines | Integer lookup tables with pinned hash |

## Residual risks we do not claim to solve

- Aged-account markets and slow-burn farms defeat any cheap-signal scorer.
- Humans paid to vote are real accounts.
- The classification of a product ("is it really free?") is a human judgment with incentive to game.
- A ledger that is consistent and witnessed still only shows what Product Hunt chose to put in it.
