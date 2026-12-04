# Evaluation plan: how to find out if this works

Evaluate three claims separately: fraud detection, ranking, and the FOSS policy. A fraud detector predicts a rule violation; a ranking allocates attention; a flat +1 expresses a preference. Do not use agreement with yesterday's leaderboard as evidence for any of them. A better detector can produce a worse leaderboard, and a FOSS launch can win purely because of the published policy.

## What the current simulation does and does not show

It is synthetic: the account profiles are assumed behaviours, not Product Hunt data. It shows the arithmetic of the design, the cost of the flat policy, and the false-positive cost to honest newcomers. It does not validate detection. The easiest counterexample is in it on purpose: purchased aged accounts the algorithm cannot see. Also note that retracting votes tomorrow does not return today's front-page exposure; evaluate at the time attention is awarded.

## Labels that do not simply reproduce the detector

| Unit | Evidence to seek | Do not infer |
|---|---|---|
| Vote | Corroborated purchase or exchange tied to that vote; independently reviewed policy finding; appeal outcome | That an old account is honest, a new account is fake, or all votes by a compromised account were purchased |
| Campaign | Confirmed coordination and evidence it violated the policy in force | That a maker invitation, newsletter, shared network or burst proves a prohibited exchange |
| Product tier | Dated licence, repository-control evidence, contemporaneous pricing evidence | That a pricing page observed next month proves a false claim at launch |
| Control | Randomly sampled activity reviewed under the same rubric; documented legitimate campaigns | That "not banned" means clean |

Use `substantiated`, `reviewed-no-violation-found`, `indeterminate`, with evidence grade, rule version, event time, decision time and appeal status. Two reviewers assess each case blind to the candidate score and a third resolves disagreements; report disagreement before arbitration and the unresolved fraction.

## Sampling

Draw a probability sample across all launches, including unflagged ones. Oversample rare confirmed campaigns, new-account cohorts and launches near the award cutoff and record inclusion probability. Estimate population rates with inverse-probability weights. Keep a separately named challenge set of hand-picked failures; it cannot estimate prevalence. Publish bounds treating unresolved cases first as violations and then as nonviolations.

## Replay without borrowing knowledge from tomorrow

- First split: 16 consecutive launch weeks for training, four for calibration, four sealed for testing; rolling-origin when enough data exists; outcome maturation period 30 days; hold out entire campaigns for an unseen-campaign test.
- Never manufacture a past trust snapshot from today's account profile; if historical evidence is missing, mark that experiment unavailable.
- Replay at horizons (15 min, 1 h, 6 h, close); record the as-shown and restated leaderboards; pin tie rules, classification revisions and rounding.
- Compare: raw eligible count, incumbent rank if available, v1.1 Clean, Kitty policies, FOSS policy alone, and candidate models. Setting all multipliers to 1 is not tier-neutral while FOSS bypasses trust, which is why `neutral` exists as a separate policy.
- Offline replay answers "what would these votes score", not "who would have voted under a different feed". Start with silent shadow scoring; for attention effects get approval for a randomised exposure trial.

## Metrics

| Metric | Use |
|---|---|
| Campaign precision@N | Of the first N distinct campaign referrals per day, the fraction substantiated; N equals staffed review capacity |
| Campaign recall@N | Substantiated campaigns in the queue divided by the estimated total violating campaigns, from the probability audit |
| Top-3 displacement | How often top-3 changes versus adjudicated replay |
| Calibration drift | By cohort and over time |
| False-positive burden | Honest newcomers discounted, appeals filed and upheld, time to resolution |
| Ablations | Graph-free, each trust factor removed, sensitivity to the seven-day cliff, the 40-vote scale, cluster cap and tier boundaries |
| Bootstrap | Resample whole campaigns, not individual votes, for launch-score intervals |

## Better modelling (later)

Predict a vote outcome, not a person's worth: `p = calibrate(sigmoid(b + beta . x))` for the probability a vote meets a written independence policy, with confirmed prior violations constrained to have a nonpositive effect, benchmarked against a monotone gradient-boosted model. Count collusion evidence once: replace the overlapping novelty, ring and cluster penalties with one lagged graph feature measuring excess repeated co-voting against a degree-preserving null, treating missing exposure as unknown, not proof. Shrink sparse cells toward pooled validity, `(valid + k p_pool) / (reviewed + k)`.

## Bounty

Run a public bounty with a pre-registered rubric: reproduce a score from tiles; find a log inconsistency; produce an undetected sybil campaign on a testbed (paid by the cost of evasion); find a re-identification in a cohort report. Publish all findings, including ones that embarrass the design.
