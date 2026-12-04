## Top 10 changes to make to our draft

1. **Separate the policy from the estimate:** publish raw eligible support, estimated uncompensated independent support, and the policy leaderboard side by side; setting all tier multipliers to one does **not** make v1 tier-neutral because `FOSS_PURE` still bypasses every discount (`docs/ALGORITHM.md`).
2. **Delete the no-sabotage claim:** one honest voter with pre-cluster weight 0.60 scores 0.60 alone but only 0.30 after nine negligible-trust votes join its cluster; test that unrelated later votes cannot reduce a cast weight absent an explicit adjudication (`test/algorithm.test.js`).
3. **Choose one clock:** pin the model, tier decision, and feature snapshot to the sequence preceding each cast, then represent retractions, upheld appeals, and retroactive tier corrections as explicit adjustments so both “winner at deadline” and “corrected winner” replay exactly (`docs/PROTOCOL.md`).
4. **Predict a vote outcome, not a person’s worth:** replace additive account trust with `p = calibrate(sigmoid(b + β·x))` for the probability a vote meets a written independence policy, constrain substantiated prior violations to have nonpositive effect, and benchmark a monotone gradient-boosted model on the same held-out launches (`docs/ALGORITHM.md`).
5. **Count collusion evidence once:** replace the overlapping novelty, ring, and cluster penalties with a lagged graph feature measuring excess repeated co-voting against a degree-preserving null conditioned on topic and exposure, treating missing exposure as unknown rather than proof of coordination (`src/algorithm.js`).
6. **Expose uncertainty:** shrink sparse calibration cells toward pooled validity via `(valid + κ·p_pool)/(reviewed + κ)` on representative audits, tune `κ` out of time, and bootstrap whole campaigns rather than individual votes for launch-score intervals (`docs/CALIBRATION.md`).
7. **Stop calling zero weight fraud:** count `fraudRejected` by adjudication reason, not `weight === 0`, and test an unconfirmed zero-history account, duplicate casts, successful appeals, and exact integer-basis-point replay (`src/algorithm.js`).
8. **Price attacks against the actual winning margin:** replace the single 600-bot demonstration with budget curves for fresh farms, purchased aged accounts, slow-grown inventory, pods, bribes, rival sabotage, and false tier claims, including honest maker invitations as negative controls (`scripts/simulate.js`).
9. **Build a leakage-resistant benchmark:** use chronological launch-day splits, hold out linked campaigns, blind reviewers to model scores, combine appeal-resolved cases with randomly sampled unflagged votes, and use recorded sampling probabilities to estimate population errors (`docs/EVALUATION.md`).
10. **Pre-register the shadow report:** publish campaign precision and recall at daily review capacity `N`, top-three displacement versus adjudicated replay, calibration drift by cohort, graph-free ablations, and sensitivity to the seven-day cliff, 40-vote scale, cluster constant, and tier boundaries (`docs/SHADOW-REPORT.md`).

## Landing-page and README content to add

### One kitty, one count is a promise—not a census

An eligible vote on verified `FOSS_PURE` counts exactly +1: a new contributor need not accumulate platform reputation before supporting a dependency they actually use. Label that number **eligible accounts**, not people, customers, or independent endorsements; show the transparency card on FOSS launches too, without using the card to quietly discount their votes.

### What is first place worth buying?

Illustrative assumptions, not market quotes: at a 12-point deficit, a purchased vote averaging 0.40 needs 31 deliveries to win outright; at $3 per delivery that costs $93, versus $300 expected incremental payoff if the win is worth $1,000 and survives with probability 0.30. Price slow farming by amortized maintenance, aged inventory by acquisition and loss, reciprocal pods by favors owed, and bribery by accepted offers—not by account creation cost. For stealth-commercial launches, include affiliate funnels and post-launch monetization: distinguish concealed terms at launch from a later business-model change, because only the former warrants correction of the original result.

### A maker invitation is not a bribe

An invitation solicits attention; a reciprocal group promises future votes; a bribe conditions a benefit on voting—three different mechanisms that can produce the same burst of established accounts. Seek independently corroborated exchange evidence, not a `maker-asked` chip or a shared campus network; relevant precedents are *The Reviewers’ Social Network: A Key to Understanding the Fake Review Problem* (2022, Amazon reviews) and the FTC’s *Rule on the Use of Consumer Reviews and Testimonials* (2024, 16 CFR Part 465), not a presumption that every upvote is legally a review.

### What graph reputation can—and cannot—borrow

*SybilGuard* (2006), *SybilLimit* (2008), and the SybilRank paper *Aiding the Detection of Fake Accounts in Large Scale Social Online Services* (2012) depend on structure separating honest and adversarial regions; a purchased veteran account already sits on the trusted side. *The EigenTrust Algorithm for Reputation Management in P2P Networks* (2003) and *Combating Web Spam with TrustRank* (2004) illustrate seed-dependent trust propagation related to personalized PageRank: publish seed-selection sensitivity, not an unexplained “graph trust” number. X Community Notes’ bridging criterion seeks agreement across perspectives, not identity uniqueness; benchmark any graph neural net against simple repeated-co-vote residuals before paying its auditability cost.

### Why we don’t rank by a confidence bound

Wilson’s *Probable Inference, the Law of Succession, and Statistical Inference* (1927) estimates uncertainty in a proportion: without a denominator of comparable exposures, 30 upvotes are not 30 successes in 30 trials. Use Bayesian shrinkage for audited validity rates, not as a substitute for missing impressions; Hacker News and Reddit supply ranking precedents, not labeled ground truth, and Stack Exchange’s serial-voting reversals and Wikipedia’s sockpuppetry investigations illustrate why conduct-specific remedies beat permanent reputation verdicts.

### What you can reproduce offline

Like a Certificate Transparency monitor under RFC 9162 (2021), you can verify the record and inspect it for anomalies; a consistent log can still contain a mistaken attestation. Publish scoring code, model parameters, signed scoring inputs, decisions, corrections, and audit error rates; keep device observations, complainants, and investigative leads private, with independent confidential review. As with Apache SpamAssassin’s public rules, assume adversaries read the implementation: promise reproducible arithmetic, **not** independently reproducible private evidence.

**Five beginner analogies**

- **Ledger:** a receipt proves what the till recorded, not who paid.
- **Calibration:** of 100 comparable votes marked 80% likely independent, roughly 80 should pass blind audit.
- **Shrinkage:** one clean inspection is encouraging, not a lifetime safety record.
- **Correlation:** ten signatures from one household are ten signatures, not ten independent samples.
- **Tier policy:** a FOSS bonus is a judging rule, not a better thermometer for demand.

## What would make you kill this project

- **No measurable advantage:** after a pre-registered shadow period, campaign-held-out results cannot distinguish the model from raw eligible counts on adjudicated top-three displacement; keep the ledger, do not deploy weighted ranking.
- **Cheap repeatable placement:** under independently reviewed, plausible cost and payoff ranges, simulated campaigns repeatedly buy podium positions profitably even after accounting for reversals before the attention window closes.
- **Rival suppression survives:** adding negligible-weight votes can demote an otherwise unchanged rival without adjudication; reject that scorer even if its average fraud recall improves.
- **The labels are circular:** investigators cannot distinguish incentives from invitations without consulting the score, or reviewers cannot sample unflagged traffic; no amount of calibration against those labels validates independence.
- **Correction comes after the prize:** if review and appeals routinely settle only after homepage exposure is spent, and provisional tiers or disputed placements cannot be shown before the deadline, retire competitive use rather than advertise retrospective accuracy as prevention.