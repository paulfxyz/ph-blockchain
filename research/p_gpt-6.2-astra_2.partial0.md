## Evaluate three claims separately: fraud detection, ranking, and FOSS policy

A fraud detector predicts a rule violation. A ranking allocates attention. A flat +1 for eligible FOSS votes expresses a preference. **Do not use agreement with yesterday’s leaderboard as evidence for any of the three.** A better detector can produce a worse leaderboard; a FOSS launch can win entirely because of the published policy, with no evidence of fraud on either side.

The current simulation establishes none of these claims. It compares launches with different honest populations, gives no uncertainty interval, and omits the easiest counterexample: 420 eligible honest votes versus 421 eligible, as-yet-undetected purchased votes on another `FOSS_PURE` launch. The second launch wins. Retraction tomorrow does not return today’s front-page exposure. Evaluate at the time attention is awarded, not just after cleanup.

### Build labels that do not simply reproduce the detector

| Unit | Evidence to seek | What **not** to infer |
|---|---|---|
| Vote | Corroborated purchase or exchange tied to that vote; independently reviewed policy finding; appeal outcome | An old account is honest, a new account is fake, or all votes by a compromised account were purchased |
| Campaign | Confirmed coordination **and** evidence it violated the policy in force; record affected interval and launches | A maker invitation, popular newsletter, shared network, or burst proves a prohibited exchange |
| Product tier | Dated license, repository-control evidence, contemporaneous pricing and entitlement evidence; separately adjudicated challenges | A pricing page observed next month proves a false claim at launch |
| Negative/control | Randomly sampled activity reviewed under the same evidence rubric; independently documented legitimate campaigns | “Not banned” means clean, or a successful appeal proves every related vote legitimate |

Use `substantiated`, `reviewed-no-violation-found`, and `indeterminate`, with evidence grade, rule version, event time, decision time, and appeal status. Keep vote, account, campaign, and tier labels separate. Two reviewers independently assess each evaluation case blind to candidate score and proposed action; a third resolves disagreements. Report disagreement **before** arbitration and the fraction unresolved. Do not turn a `why=maker-asked` vote arriving from `source=email` into a contradiction: one describes motivation, the other transport.

Draw a probability sample across **all** launches, including unflagged launches and zero-report days. Oversample rare confirmed campaigns, new-account cohorts, and launches near the award cutoff; record inclusion probability \(\pi_i\). Estimate population rates using inverse-probability weights, not the enriched case mix. Maintain a separately named challenge set for hand-picked failures; it cannot estimate prevalence. Publish bounds treating unresolved cases first as violations and then as nonviolations. If the bounds straddle a release gate, buy more independent review, not another decimal place.

### Replay historical launch days without borrowing knowledge from tomorrow

Request authorized, minimized PH records; the repo currently supplies **no historical PH validation**. Inventory feature coverage by month. If historical device evidence, impressions, tier history, or decision timestamps are missing, mark that experiment unavailable. Never manufacture a past trust snapshot from today’s account profile.

Proposed first split: 16 consecutive launch weeks for training, four for calibration and threshold selection, four sealed for testing. Repeat as a rolling-origin exercise when enough data exists. Train only on decisions actually available at training cutoff; allow a declared outcome-maturation period, initially 30 days, for test labels. Report later appeal revisions separately. Hold out entire related campaigns for a second, unseen-campaign test: recurring makers in a chronological replay are realistic, but they can disguise memorization.

```text
for day in sealed_launch_days:                 # PH's actual reset calendar
  for horizon in [15min, 1h, 6h, close]:
    cut = day.open + horizon                   # close denotes actual close time
    state = replay(events with known_at <= cut, in committed sequence)
    for model in frozen_candidates:
      save(day, cut, model.hash, rank(state, model, fixed_tie_rule))
# Only now join matured outcomes; never feed them into state above.
```

Record both the **as-shown** leaderboard and the **restated** leaderboard after corrections. Pin tie rules, classification revisions, rounding, missing-feature policy, and checkpoint. Compare raw eligible count, incumbent rank if available, v1, tier-neutral trust weighting, FOSS policy alone, and the candidate model. Merely setting `m_tier=1` is **not** tier-neutral while FOSS bypasses trust and damping.

Observed votes were cast under incumbent exposure. Offline replay answers “what would these votes score?”, not “who would have voted under a different feed?” Start with genuinely silent shadow scoring: publishing a parallel count is already an intervention. For attention effects, obtain approval for a limited randomized exposure trial with assignment and impression logging; compare outcomes by assignment and account for competition between launches sharing a slate.

### Score the review queue and the leaderboard separately

| Metric | Definition and decision use |
|---|---|
| Campaign precision@N | Of the first \(N\) distinct campaign referrals per day, fraction substantiated; set \(N\) to staffed review capacity, not the prettiest point on a curve |
| Campaign recall@N | Substantiated campaigns in that queue divided by estimated total violating campaigns in the same eligible population, using the probability audit outside the queue |
| Ranking agreement@K | Compare the displayed top \(K\) with a reference top \(K\) computed using the **same policy** and adjudicated eligibility; report overlap and indeterminate rank ranges, not “best products” |
| Award capture and displacement | Probability a simulated prohibited campaign changes the winner or top-five membership; number of legitimate launches displaced and duration before correction |
| Honest collateral | Change in the **same honest votes’** total weight before/after contamination, plus review and reversal rates for newcomers, maker invitees, shared networks, and small launches |
| Calibration and operations | For a predicted violation probability, report reliability bins and Brier score \(\sum_i(p_i-y_i)^2/n\) on a representative labeled sample; report investigation minutes, appeal delay, and errors still live at award time |

Example: review all top 20 referrals and confirm 15. Independently sample 40 of the other 200 campaign candidates uniformly and confirm two. Precision@20 is 75%; estimated recall@20 is \(15/(15+2\times200/40)=60\%\), **not** 15/17. This is recall within the enumerated frame; campaigns absent from that frame remain a blind spot. Report paired uncertainty intervals resampling launch days in blocks, with campaign-level sensitivity and the outside-queue sampling error. Five hundred votes from one pod are not 500 independent demonstrations of robustness.

Pre-register practical gates before unsealing. Example proposals, **not PH measurements**: at 20 reviews/day, lower 95% precision bound ≥70%; upper 95% bound on excess legitimate referral rate versus incumbent ≤2 percentage points in each sufficiently sampled protected operational cohort; zero replay mismatches. Specify minimum sample sizes by power analysis and mark underpowered cohorts “not cleared.” A gate needs an owner empowered to stop rollout.

### Adversarial simulation, regression tests, and ablations

Use fictional entities and an offline event generator. Pair each contaminated trace with an identical clean trace: same honest population, launch mix, arrivals, and tie seed. Vary campaign budget, head start, account-history distribution, coordination, review latency, and product tier. Include purchased aged votes, slow-grown accounts, reciprocal pods, bribed genuine users, rival contamination, and temporary false FOSS claims. Pair each suspicious-looking pattern with a legitimate counterpart: campus NAT, newsletter, returning enthusiast community, or maker invitation. Include genuine paid votes statistically indistinguishable from honest votes; report that detection limit rather than encoding a giveaway in the generator.

For each budget \(B\), estimate incremental payoff as `ΔP(award by close) × assumed award value − B`; sweep both uncertain inputs. At a hypothetical $2,000 award value and a 0.15 increase in win probability, break-even spend is $300, excluding other benefits. That is a sensitivity calculation, **not** an observed marketplace price. Publish scenario distributions, seeds, median and tail displacement; keep an independently generated sealed family for each release. A single deterministic seed is a regression fixture, not a security evaluation.

**A failing test already exists on paper.** Start with one trusted mature commercial voter alone in a cluster. Its weight is 0.6000 at \(T=1\). Append nine fraud-confirmed votes in that cluster. `scoreProduct` counts all ten in `clusterCounts` before assigning nine zero weights: the honest vote falls to 0.3000. Even excluding confirmed votes from context does not protect honest fresh voters from undetected votes changing `freshShare`. Delete “honest votes never lose weight”; either freeze each accepted contribution or quantify and disclose contextual repricing.

Required fixtures: duplicate delivery counts once; retraction then appeal restoration is replayable; unknown evidence is not fraud; every eligible FOSS vote adds exactly 10,000 basis points; an ordinary zero-rounded weight is not `fraudRejected`; corrections never overwrite the as-shown result. Ablate graph risk, novelty, cluster damping, burst damping, and tier policy individually **and jointly** to expose double penalties. Sweep the seven-day boundary, cluster constant, missing-network rate, and review delay. Report rank flips alongside mean scores: a tiny numerical change can award the whole day.

### Drift, bounty, and release ownership

Daily monitor feature missingness, version mix, queue size, cohort weight distributions, and replay divergence; weekly inspect matured precision, calibration, reversal rate, and award displacement by tier. Compare like launch weekdays. A feature outage is not proof of suddenly honest voters. Example runbook: any replay mismatch freezes promotion immediately; a doubling of missingness from 5% to 10% for two daily windows pages the data owner and activates a prepublished fallback. Never silently substitute zero trust. Keep an untouched random-audit stream after release so the detector does not become its own source of truth.

Fund a ranking-integrity bounty with synthetic fixtures, written scope, safe harbor for authorized offline testing, independent triage, and a public remediation deadline. Example awards: $500 for a reproducible erroneous discount, $2,000 for a novel synthetic award reversal surviving baseline controls. Require a paired clean trace, affected version, and measurable harm; reward legitimate-cohort failures equally. No live vote purchases, real-user linkage, unsolicited contact, or production manipulation. Publish minimized regression cases after repair; pay for valid findings even when the fix is to retract a claim.

## Open mechanism, private evidence, explicit residual trust

Goodhart’s *Problems of Monetary Management: The U.K. Experience* (1975) explains the incentive problem: once history and diversity buy ranking weight, their historical association with integrity need not persist. Apache SpamAssassin illustrates the useful distinction: open scoring rules coexist with changing reputation inputs and locally trained Bayesian evidence. Neither openness nor secrecy establishes continued accuracy. RFC 9162, *Certificate Transparency Version 2.0* (2021), offers the better accountability analogy: a