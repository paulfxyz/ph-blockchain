## Evaluate three claims separately: fraud detection, ranking, and replay

The 420-versus-600 simulation establishes what the code does on one author-selected input. It does **not** estimate fraud prevalence, launch-day resistance, or the chance an honest newcomer loses influence. Replace the headline with three separately testable claims:

| Claim | Unit and reference | What would falsify it |
|---|---|---|
| The review queue finds manipulation | A vote or campaign adjudicated against a written conduct policy | At the same reviewer-hours, it finds fewer confirmed campaigns than the existing queue, or disproportionately flags legitimate invitations |
| The ranking resists manipulation | A launch-day leaderboard compared with the same board after removing independently established manipulation, **under the same tier policy** | Manipulation changes the featured set as often as raw counting, or the improvement comes from suppressing honest launches |
| The published result is reproducible | A named checkpoint, scoring version, and input manifest | Two independent implementations disagree by one basis point, or an editor cannot tell which checkpoint produced the displayed board |

A valid vote is not necessarily an independent endorsement; an independent endorsement does not establish product quality. Do not train a “good product” model on yesterday’s winners. Do not report the FOSS policy preference as a fraud-detection gain.

### Labels: investigate actions, not identities

Define the positive class before collecting labels: for example, a vote exchanged for consideration or cast under common control in violation of a specified rule. A genuine user can sell one vote and cast ten legitimate ones. An invited user, a shared network, an unusual launch, and an appeal are **not** positive labels. Adjudicate tier misrepresentation separately; it is a maker-level finding, not evidence against every voter.

Use three sampling frames: (1) uniform random launch-days with random votes inside them, including unflagged votes; (2) stratified oversamples of alerts, newcomers, invited cohorts, disputed tiers, and nearly tied launches; (3) confirmed historical incidents for qualitative stress tests. Record selection probability for the first two; do not mix the incident file into prevalence estimates. For each case retain, privately, `unit`, `policy_version`, `sample_probability`, `evidence_as_of`, `decision_time`, `decision`, and `appeal_outcome`. Evidence might include corroborated payment records supplied by a complainant, operator-confirmed common control, or an investigated legitimate community invitation. A moderator ban alone is a lead, not independent corroboration.

Two reviewers blinded to the candidate score independently assign **substantiated / supported legitimate / unresolved**; a third resolves disagreements against a published rubric. Report initial agreement, unresolved fraction, overturn rate, and time to disposition by sampling stratum. Include non-appellants in re-review: appeals sample people with the knowledge and time to contest a finding. Estimate rates with design weights \(1/\pi_i\), where \(\pi_i\) includes both stages of sampling. Publish bounds assigning unresolved cases first to one class, then the other. If the bounds straddle the release gate, collect evidence; do not silently label unresolved votes honest.

### Historical replay: reproduce what was knowable at the time

Request launch eligibility, vote/retraction times, contemporaneous classifications, feature availability times, review decisions, historical board snapshots, and impression positions from PH under a retention agreement. If unavailable, publish a missing-data inventory and start prospective **private** shadow collection. Scraping today’s surviving launch pages cannot reconstruct yesterday’s deleted votes. Displaying a shadow score publicly is already an intervention.

Example preregistration: 26 weeks for fitting, four for calibration and threshold selection, eight untouched for evaluation; allow another 30 days for labels and report later reversals separately. Split by launch-day, not random votes. Fit feature transforms only on training history; add a held-out-maker and held-out-campaign slice to expose memorisation. At +15 minutes, +1 hour, +6 hours and close, replay only inputs **available** at that instant. A graph edge created tomorrow, a later ban and the eventual 24-hour fresh share are all leakage. Keep two boards: `as_displayed(checkpoint)` and `restated(checkpoint, correction_seq)`. A correction cannot undo front-page exposure.

| Measure | Calculation | Interpretation |
|---|---|---|
| Queue precision@N | Confirmed positives in first N reviewed / N, with unresolved bounds | Report at actual daily capacity, e.g. N=50, plus unique campaigns found per reviewer-hour |
| Queue recall@N | Estimated positive mass caught in first N / estimated positive mass in the **whole** eligible queue | Requires probability-sampled cases below cutoff; recall against previous bans measures rediscovery |
| Board precision@K and recall@K | Let \(A\) be displayed top K and \(C\) adjudicated reference top K; divide \(|A\cap C|\) by \(|A|\) and \(|C|\), respectively | For two full top tens these are identical: eight common launches means both are 0.8; also report winner flips and minutes of displaced exposure |
| Honest-vote collateral | Paired change in the weight of pre-existing legitimate votes when other votes are added | Report distribution by account tenure, invite source, and shared-network cohort; overall totals can hide losses |
| Probability calibration | For a predicted probability of prohibited voting, report reliability bins and weighted Brier loss \(\sum w_i(p_i-y_i)^2/\sum w_i\) | Apply to the probability model only; a tier-adjusted vote weight is **not** a probability |

Construct reference boards for deeply reviewed days; where unresolved votes could change membership, report possible top-K sets or bounds rather than declaring a winner. Bootstrap **paired launch-day blocks**, not millions of nominally independent votes; repeat excluding the largest campaign. Historical replay holds exposure fixed: it cannot tell how many organic votes an alternative first-place launch would have attracted. Assess that claim separately with a consented, limited rollout and exposure logging, not an offline causal claim.

### Adversarial trials, ablations, and release gates

Use a seeded offline event generator. Start with the **same** clean day, inject a labelled perturbation, replay both through every candidate, and compare at identical checkpoints. Cross fresh farms, aged or slow-burn accounts, reciprocal pods, paid genuine votes, rival-directed flooding, and temporary false FOSS claims with honest lookalikes: conference traffic, a university network, an invited newsletter, and a sudden release announcement. Include both commercial and genuine FOSS targets. Generate campaign-level dependence; 600 independent draws from one “bot” distribution mostly test whether the simulator agrees with its author.

Use hypothetical budgets, not claimed market prices. Example: a launch trails by 40 points; 41 additional eligible FOSS votes win absent other changes. At an **assumed** fully loaded $2 per vote, that costs $82. At an assumed $500 incremental launch payoff and 30% probability of retaining the placement long enough to earn it, expected net is \(0.30(500)-82=\$68\), before penalties. Vary cost, review latency, prize and margin independently. Report probability of a top-three flip before close, median cost conditional on success, failed runs, and time until correction. Public scrutiny puts **no numerical upper bound** on FOSS inflation.

Two regression fixtures should block the current release:

```text
commercial launch; one honest mature vote, trust T > 0; cluster A
append nine fraud-confirmed votes from A
expected: honest contribution unchanged; confirmed contributions zero
v1 actual: honest contribution falls from 0.6*T to 0.3*T before rounding

FOSS_PURE; 420 distinct valid votes, then 600 distinct unconfirmed farm votes
expected under stated policy: 1020 points until adjudication
after all 600 are invalidated: restated 420; original checkpoint still 1020
```

The first failure follows directly from `scoreProduct`: confirmed accounts enter `clusterCounts` and `freshShare` before rejection. Exclude invalid votes from context; then **repeat with unconfirmed votes**. Shared-context damping can still hurt honest voters. Withdraw the non-sabotage guarantee unless it holds for the latter test too. Test duplicate deliveries, tied boards, pending classification, appeal reinstatement, and an honest new voter amid a rival-directed burst. Count rejected votes by decision status, not `weight === 0`; rounding to zero is not a fraud finding.

Compare raw counts, valid-only counts, tier policy alone, v1, calibrated account model alone, and account-plus-graph. Remove burst, cluster and graph terms individually **and jointly** to detect double penalties. Setting all tier multipliers to one does not remove the FOSS bypass: include a genuinely tier-neutral control. Sweep the seven-day boundary, 25% threshold, cluster scale, missing telemetry and review delays; show paired rank changes, not just mean model loss.

Preregister illustrative promotion gates **before** opening the holdout: lower 95% bound on queue precision@50 ≥80%; positive lower bound on paired reduction in manipulated top-three placements versus valid-only counts; upper bound on excess false referral of supported-legitimate invited voters versus other supported-legitimate voters ≤2 percentage points; zero replay mismatches. Report coverage and power: failing to bound a gap in a small cohort is not passing. Select actual tolerances with reviewers and makers; record who accepted each trade-off.

### Drift, rollback, and a red-team bounty

Daily, monitor score quantiles, missingness, invite mix, tier transitions, checkpoint lag, and review backlog against same-weekday baselines. Weekly, once decisions mature, update sampled precision, collateral, calibration and appeal reversals by cohort. Example operating rule: a replay mismatch freezes board promotion immediately; two mature weeks below the precision gate revert to the previous approved ranking pending investigation. A traffic-distribution shift opens an investigation, not a mass sanction. Assign an on-call owner and publish the affected epochs and fallback semantics.

Fund a **synthetic-fixture bounty** for counterexamples: e.g. $250 for a new reproducible invariant failure, $1,000 for a previously unknown simulated featured-set reversal within a declared budget. Require a seed, baseline, changed inputs, expected result, observed harm and minimal fixture. Reward false-positive and privacy findings equally. No live vote purchases, real-account targeting, or collection of voter identities. An independent triager handles duplicates and conflicts; publish fixed fixtures and unresolved design limitations. Keep a rotating auditor-held challenge set; once a seed becomes public it is a regression test