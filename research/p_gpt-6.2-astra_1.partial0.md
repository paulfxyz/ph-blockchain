## Part 2 — Model critique and redesign: count support separately from awarding rank

**Change the promise before changing the coefficients.** “Every active FOSS upvote adds one to the public support count” is implementable and worth keeping. “Every undetected account adds one to competitive rank, uncapped” is also implementable, but incompatible with bounded damage from undetected accounts. A Merkle proof establishes that the kitty was counted, not that it was a different kitty. If the second promise is non-negotiable, publish that leaderboard as **unadjusted FOSS support**, not as a Sybil-resistant ranking. This is the identity problem in John Douceur’s *The Sybil Attack* (2002), not a rounding error.

### Where `kitty-count/1.0.0` breaks

| Problem | Why it matters | Fix | Trade-off |
|---|---|---|---|
| Additive trust lets one signal compensate for another at a fixed exchange rate. | Four historical launches max out engagement forever; 20 comments do the same within 90 days. Neither establishes that today’s vote was independent. Age, history and diversity partly reward the same activity. | Predict a defined **vote outcome**, not personal virtue. Use pre-launch features, regularization and held-out calibration. | Requires adjudicated examples; do not ship probabilities trained only on caught fraud. |
| The saturation constants look empirical but are policy guesses. | `ageHalfLifeDays=180` is an **e-folding time**: half credit at 124.8 days, 63.2% at 180. History gives 63.2% at 40 votes and 95.0% at 120. A quiet long-term reader cannot earn the latter. | Rename constants; compare against a model without activity volume. Require incremental predictive value within tenure bands. | Lower separation on synthetic new-account farms may be a worthwhile price for fewer excluded readers. |
| `ringRisk` multiplies the entire trust score; novelty and cluster damping can penalize the same evidence twice more. | Nothing establishes that `ringRisk=.8` means four fifths of otherwise legitimate support is invalid. Shared ASN, shared employer and common control are different claims. | Use historical coordination as a calibrated predictor. Reserve contribution limits for separately substantiated common control. | A dispersed vote pod may receive no cluster limit. That is preferable to declaring an entire university one voter. |
| `freshShare` is computed over **all rows**, including confirmed fraud. | Honest fresh voters **are** discounted by someone else’s fraud. An influx of older voters can conversely restore weight to earlier fresh votes. The denominator is a control input available to participants. | Remove launch-wide burst damping from the score. Use arrival anomalies for review, not collective punishment. | An anomaly can persist until review; show provisional standings. |
| The wrong discontinuities are being debated. | At 25% fresh the function is continuous, with a slope change; **age seven days** is a genuine step. At `freshShare=1`, crossing that birthday would change burst weight from .35 to 1 holding context fixed. Phone→domain also buys a discrete trust increase with no demonstrated identity benefit. | Freeze features as of a specified time; smooth tenure; evaluate verification methods separately rather than ordering them by presumed strength. | Hard decisions remain, but should correspond to explicit policy or adjudication. |
| Cluster damping is neither a cap nor safe against dilution. | For equal pre-damping weights, total contribution in vote equivalents is \(k\sqrt{3/(k+2)}\): 5 at \(k=10\), 12.01 at 50, 42.36 at 600. At 50 the individual multiplier is **.240**, not .27. Adding a zero-weight account to an existing cluster reduces existing votes. | Cap **summed eligible mass**, not row count. Fix the partition before scoring. | The guarantee applies per identified group, not per actual controller. |
| Published `weightBp` at cast conflicts with final-window rescoring. | The last voter changes the first voter’s denominator. Summing cast weights and running `scoreProduct` on the final array are different algorithms. Also, `fraudRejected` counts rounded-to-zero weights, not confirmed cases. | Specify an as-of reducer, versioned snapshots and separate counters for retracted, excluded and discounted. | Final standings may differ from live standings; preserve both checkpoints. |

**Regression fixture disproving the anti-sabotage claim:** start with 3 old and 1 fresh honest voter in distinct clusters. Give the fresh voter pre-burst weight .30. Add 12 fresh **confirmed-fraud** voters, each in a new cluster. `freshShare` rises from 1/4 to 13/16; damping becomes \(1-.65(.8125-.25)/.75=.5125\). Honest weight falls from .3000 to .1538 while the added accounts earn zero. No shared fingerprint, graph error or rare coincidence is needed. The simulation’s “roughly 2 points or fewer” is one scenario, not a bound.

### v1.1: three numbers with different meanings

At ledger checkpoint \(s\), reduce casts and retractions to at most one active ballot per `(launch, account)`. Count it in \(R\), **raw active support**, even if pending review; separately display exclusions. Let \(E\) comprise ballots admitted to ranking: active, not adjudicated invalid, and backed by a current eligibility attestation. Publish \(A=|E|\), **admitted support**. For verified FOSS, each admitted voter adds exactly one to \(A\), with no launch cap. Neither screen age nor an account-level probability defines “human.”

For the pilot, issue eligibility through a rate-limited uniqueness attestation from an approved issuer, or an appealable manual duplicate-control review. Require a launch-scoped redemption identifier so one credential cannot admit two accounts to one launch; define expiry, revocation and replacement. Multiple issuers without duplicate resolution create multiple entitlements. Email, OAuth, a CAPTCHA and a passkey **alone** do not establish uniqueness. Until the pilot measures duplicate issuance and legitimate-user completion, describe the gate as an experimental admission control, not proof of personhood. Keep \(R\) visible without enrollment.

Competitive rank is a **third** number. For vote \(i\), let \(p_i\) estimate policy-valid independent support. For a fixed partition into groups \(g\) of accounts with corroborated common control, define:

\[
 b_i=\begin{cases}
 1 & \text{verified FOSS}\\
 p_i & \text{otherwise}
 \end{cases},\quad
 H=\sum_g\min\left(C,\sum_{i\in E\cap g} b_i\right),\quad
 S=m_{\rm tier} H .
\]

Unlinked accounts are singletons. Publish \(H\) as **pre-policy points**, not “estimated humans”: FOSS bypasses probability weighting. Offer a genuinely tier-neutral comparison by setting **both** \(b_i=p_i\) for all tiers **and** \(m=1\); changing the multiplier alone does not accomplish it. Publish cards for FOSS too. A pending FOSS claim gets the neutral comparison and raw count, not verified-FOSS placement; adjudicate before launch where possible. A post-launch correction cannot give a displaced maker yesterday’s homepage.

**Worked failure budget:** 600 unknown Sybils always add 600 to \(R\). If 30 pass admission and are correctly assigned to two existing-empty groups of 15, \(A\) rises by 30 but FOSS \(S\) rises by 10 at \(C=5\). If all 30 appear independent, it rises by 30. If all 600 pass and remain singletons, **the failure is still +600**. In general the increment is at most \(\min(n_{\rm admitted},CG)\) for \(G\) touched groups with a fixed partition. A cap does not fix cluster splitting or bad credential issuance. Conversely a mistaken merge of 30 independent admitted voters into one group loses 25 points. Require corroboration and an appeal; never merge on IP, invitation source or a common vote alone.

### Estimate vote validity, not account prestige

Define the training outcome first: \(Y=1\) for an independently chosen vote allowed under published rules; \(Y=0\) for adjudicated duplicates, purchased votes or prohibited exchanges. An invited customer may be positive; a paid vote from a ten-year-old account may be negative. Unresolved is missing, **not positive**. Draw random launch-stratified audits alongside referrals, log sampling probabilities, and use inverse sampling weights where inclusion probabilities are known. Assess unresolved cases separately: sampling weights do not repair unobservable bribery.

Start with penalized logistic regression, not a graph neural net. For bounded pre-launch features \(x\), use

\[
 z=\beta_0+\sum_j\beta_j x_j-\gamma r,\qquad
 q=\sigma(z),\qquad \gamma\ge0 .
\]

Constrain coefficients nonnegative **only** for evidence with a defensible direction, e.g. independently reviewed prior ballots valid under the same policy, controlling for review opportunity. Constrain repeated settled violations in the opposite direction. Do not constrain “more comments” to mean “more honest.” Drop optional `why` and `why/source` disagreement: “uses daily” and “arrived by email” do not contradict each other. A monotone-constrained boosted tree is a challenger only if it improves out-of-time calibration and does not increase newcomer rejection at matched fraud recall.

**Graph feature \(r\):** on a trailing 90-day voter–maker graph ending **before launch**, count distinct prior makers \(u_i\) supported by voter \(i\) who also voted for a launch by \(i\). Estimate expected reciprocity \(\mu_i\) and spread \(s_i\) under degree-preserving edge swaps within time/category strata. Use \(r_i=\min(1,\max(0,(u_i-\mu_i)/\max(1,s_i))/5)\) as a feature, not a verdict. Five is an illustrative scale, not a significance level. For non-makers mark reciprocity **unobserved**, not evidence of innocence. This null asks whether reciprocity exceeds opportunity; tiny specialist communities can still exceed it legitimately. *SybilRank* (Cao et al., *Aiding the Detection of Fake Accounts in Large Scale Social Online Services*, 2012) ranks suspects from graph structure and trusted seeds; it does not certify independence. Keep graph suspicion separate from the common-control partition.

**Shrinkage and uncertainty:** let \(n_i\) be the number of distinct, previously audited launch days with usable evidence; use a pooled audit prior \(\pi\) for sparse histories:

\[
 t_i=(n_i q_i+\lambda\pi)/(n_i+\lambda),\qquad p_i=h(t_i).
\]

Fit nondecreasing isotonic calibrator \(h\) on a **later, disjoint** calibration window after shrinkage; evaluate on a still later launch window. This is a shrinkage heuristic, not a Beta posterior: \(q_i\) is a prediction, not \(n_i\) independent trials. At \(n_i=0\) it discards even strong model evidence; compare with a challenger that shrinks historical features rather than the whole prediction. Monotonicity holds at fixed \(n_i\), not necessarily across changes in evidence volume. See Niculescu-Mizil and Caruana, *Predicting Good Probabilities with Supervised Learning* (2005).

Refit the entire pipeline across launch-week block bootstraps; publish 10th/90th percentiles for predicted \(p_i\) as **model-instability bands**, not 80% guarantees about individual honesty. Recompute each launch score under each joint refit; summing independent per-vote variances understates shared errors. FOSS scores ignore \(p_i\), so these bands say nothing about their main uncertainty. Show separate admission and partition stress scenarios for every tier. If removing one disputed group’s contribution changes the winner, trigger review **without** silently suppressing the launch.

### Reference reducer: deterministic competitive points

Runnable JavaScript below starts **after** event reduction. Input is