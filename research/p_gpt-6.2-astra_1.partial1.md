## Part 2 — Model critique and redesign: count support separately from ranking it

**Keep the flat FOSS count. Do not use it as an estimate of independent support.** If two sets of 600 accounts have identical observable histories, one set belongs to 600 enthusiasts, and the other belongs to one operator, a deterministic scorer must give both sets the same result. A Merkle proof cannot distinguish them. The draft’s “upside is bounded by public scrutiny” is wrong: scrutiny may detect abuse later; it imposes no bound on the score that wins launch-day attention.

Ship three numbers, with different names:

| Display | Definition | What it means |
|---|---|---|
| **Kitty Count** | One per distinct active, non-disqualified account on a launch. On verified `FOSS_PURE`, explicitly promise flat +1, uncapped. | Recorded support by accounts; not a count of people. |
| **Ranked support** | Sum of calibrated vote estimates, subject to a concentration limit on corroborated groups. Same integrity rules on every tier. | Evidence of independent, policy-compliant support, after a stated ranking safeguard. |
| **Openness-weighted rank score** | Ranked support × published tier multiplier. | Editorial preference, not a fraud estimate. Show the tier-neutral ordering alongside it. |

This **changes the promise about the default leaderboard**. Say that in the README rather than quietly redefining “valid upvote.” If PH insists that every non-disqualified FOSS account adds exactly one *leaderboard point*, keep that leaderboard explicitly labeled as an account count. There is no parameter setting that delivers both guarantees.

## 1. Where v1 breaks

| Problem | Why it matters, including actual behavior | Fix and trade-off |
|---|---|---|
| Additive trust buys substitution at fixed prices | Four launches saturate engagement even with zero comments; 20 comments do the same. Neither proves an independent vote. Age, history, diversity and engagement reward overlapping activity. A purchased established account inherits all four. | Estimate a **vote-level** outcome from pre-launch evidence. Drop features that fail time-split ablations. Do not call activity a humanity test. |
| Saturation constants masquerade as measurements | `ageHalfLifeDays:180` is an exponential **time constant**: age reaches 0.5 at 124.8 days and 0.632 at 180. History reaches 0.632 at 40 surviving votes and 0.865 at 80. “Survived review” mixes audited votes with votes nobody examined. | Rename the constants; distinguish audited, unaudited and overturned decisions. Compare saturating transforms against learned monotone curves. History during the current launch must not train its own scorer. |
| Verification and entropy impose unjustified orderings | Domain control is not intrinsically stronger evidence of uniqueness than a phone. Timing entropy depends on binning and sample size; a weekly human routine need not be less legitimate than irregular automation. `why=uses-daily` and `source=maker-invite` are perfectly compatible. | Encode evidence types separately, with missingness. Omit timing entropy and reason/source “mismatch” from the baseline. No ID requirement for raw support. |
| `(1−ringRisk)` treats suspicion as certainty | Moving `ringRisk` from 0.8 to 0.9 halves remaining weight, whatever the evidence quality. At 1 it zeroes an unreviewed account. Novelty, ring risk and cluster damping can all punish the same link. Novelty is product-specific, so it cannot also be a single monthly account attribute. | Separate account evidence, product-relative evidence and allocation policy. Do not publish “fraud rejected” for a zero caused by multiplication or rounding. |
| `freshShare` is endogenous and the sabotage guarantee is false | Start with 25 fresh and 75 established accounts: damping is 1. Add 200 **confirmed-fraud** fresh accounts: the code counts them in context before zeroing them. Fresh share becomes 225/300; damping becomes **0.5667** for the original 25 genuine newcomers. Established-account traffic can dilute the same statistic. | Exclude invalid votes before computing any context. Better: use fresh share as an audit diagnostic, not a vote multiplier. A successful launch can legitimately recruit PH newcomers. |
| Discontinuities mix integrity with calendar and pricing policy | At 100% fresh share, crossing age seven days changes the burst factor from 0.35 to 1 for that account, approximately a 2.86× jump. The 25% share threshold itself is a **kink**, not a jump. A pricing change can switch off every integrity control. | Freeze account features as of the launch cutoff; use continuous evidence where appropriate. Apply the same integrity estimator to all tiers. |
| Cluster damping neither caps influence nor protects existing support | For equal unit weights the group contributes \(k/\sqrt{1+(k-1)/3}\), asymptotically \(\sqrt{3k}\), not a constant. At 50 the multiplier is **0.2402**, not 0.27. One unit-weight vote plus nine zero-weight linked votes yields 0.5 rather than 1 before tier weighting. Missing cluster IDs get singleton treatment. | Cap **summed evidence**, not each member using the final headcount. Report missing-link coverage; “not linked” does not mean independent. |
| The replay contract is incomplete | Batch `scoreProduct` reprices old casts as context changes; immutable `weightBp` suggests a final price at cast. The function itself neither deduplicates voters nor resolves retractions. A tier-neutral multiplier does not restore neutrality while FOSS bypasses trust. | Define scores at a checkpoint, keyed by launch, model, classification revision and policy. Cast-time estimates are informational. A replay reducer, not the client, selects active votes. |

The simulation compares different honest baselines (420 versus 300). For each launch fixture publish the same honest votes **with and without** added traffic; report the change in honest contribution separately from the change in total. A small net change can conceal both a large false discount and a large false credit.

## 2. v1.1: estimate the vote, not the worth of the account

Define \(Y_v=1\) if review under a versioned policy would accept vote \(v\) as independently chosen, not purchased, reciprocally obligated or multiply controlled. A maker invitation is allowed; a promised return vote is not. “Unknown” is a review outcome, not a negative label. The model estimates **agreement with that review policy**, not personhood. Even a strong uniqueness credential does not establish independence from a bribe.

### Evidence and graph score

Start with constrained logistic regression, not a graph neural network. For evidence vector \(x\) and collusion feature \(g\):

\[
z=\beta_0+\sum_j f_j(x_j)-\gamma g,\qquad p_0=(1+e^{-z})^{-1},\quad\gamma\ge0.
\]

Use monotone piecewise-linear \(f_j\) **only where the ordering is defensible**, for example nondecreasing credit for additional independently audited clean history, conditional on recency. Allow it to plateau. Do not constrain every older account to outrank every younger one. Model missing evidence separately from adverse evidence. Compare a monotonic gradient-boosted tree challenger against the logistic baseline on held-out launches; complexity must improve calibration or ranking under a fixed false-discount budget.

One buildable \(g\): from the preceding 90 days, form a bipartite graph of accounts and makers they supported, excluding the current launch. For a pair \(i,j\), count distinct shared makers \(O_{ij}\). Estimate expected overlap and variance by randomized edge swaps preserving voter and maker degrees within weekly strata. For pairs with repeated overlap, compute

\[
r_{ij}=\frac{O_{ij}-E_0[O_{ij}]}{\sqrt{1+\operatorname{Var}_0(O_{ij})}}.
\]

For a vote on maker \(m\), take the maximum positive \(r_{ij}\) over prior accounts \(j\) controlled by \(m\) or previously adjudicated as participating in a reciprocal arrangement with \(m\); clip at 8 and divide by 8. No eligible pair: set \(g=0\) **and** mark graph coverage missing. Publish lookback, null-model seed, clipping and feature definition. The residual is a feature, not a p-value: scanning many pairs inflates maxima, and niche communities share tastes. Check a category-stratified null before assigning graph weight. *SybilRank*, in **“Aiding the Detection of Fake Accounts in Large Scale Social Online Services” (2012)**, is relevant prior art for graph-based prioritization, not proof that dense communities are fake.

For the **group limit** below, require corroboration of common control or coordinated obligation beyond overlap: for example, reviewed evidence of the same operator controlling multiple accounts. No grouping on ASN, campus NAT, invite link or one shared device alone. Freeze a disjoint group assignment per ranking revision; do not merge whole communities by transitive closure of weak pair links. The residual estimates a vote outcome; the group limit is a separate policy against correlated error. Measure the incremental harm of using both.

### Calibration, shrinkage and uncertainty

Reserve later, disjoint launches for calibration. Partition out-of-sample \(p_0\) into ordered bins. In bin \(b\), with \(s_b\) accepted votes among \(n_b\) independently sampled, adjudicated votes, shrink toward an earlier reference rate \(\pi_b\):

\[
\alpha_b=s_b+\lambda\pi_b,\quad
\delta_b=n_b-s_b+\lambda(1-\pi_b),\qquad
q_b=\alpha_b/(\alpha_b+\delta_b).
\]

Use ordered reference rates and pool adjacent violating bins until \(q_b\) is nondecreasing; sum successes, failures **and prior masses** when pooling. Export the fitted lookup table. This is shrinkage of the **calibration estimate**, not a bonus that multiplies with the number of votes an account has cast. Reference rates must come from separate evidence; absent representative labels, mark the model experimental rather than publishing hand-set probabilities as calibrated trust. For calibration background see **“Predicting Good Probabilities with Supervised Learning” (Niculescu-Mizil and Caruana, 2005)**.

Example: 8 accepts in 10 audits, reference 0.60, prior mass 20 → \(q=20/30=0.667\), not 0.80. With 80/100 the result is 0.767. For each vote export \(q\) and the bin’s uncertainty band. A beta posterior interval is a useful diagnostic under independent sampling; it describes uncertainty about the **bin rate**, not a 95% verdict on a voter. For deployment, refit the calibration table under launch/group block resampling and report percentile bands; do not sum individual variances as though a pod’s votes were independent. Keep uncertainty visible rather than automatically discounting every sparse cohort twice.

## 3. Aggregate with a bounded, monotone group contribution

At checkpoint \(t\), reduce casts, retractions, reinstatements and disqualifications to at most one active eligible vote per `(launch, account)`. For each frozen corroborated group \(c\), let \(S_c=\sum_{v\in c}q_v\); ungrouped accounts are singletons. Define

\[
K=|V_t|,\qquad R_C=\sum_c\min(S_c,C),\qquad L=m_{\rm tier}R_C .
\]

Illustrative \(C=5\) evidence points, **not five accounts**. A genuine sixth supporter still increases \(K\); the grouped contribution to \(R_C\) stops at five. For fixed evidence and assignments, adding a vote cannot lower \(R_C\), because each summand is nondecreasing. That guarantee does **not** span