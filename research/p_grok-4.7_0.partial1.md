## Part 1 — Twenty objections, and the honest reply

Grouped by who will actually say them. “No good response” means the draft cannot answer this without changing the proposal, not that the speaker is rude.

### Product Hunt leadership

**1. This is a hostile fork of our ranking, branded as a gift.**  
The Kitty Count is not a measurement of “real upvotes.” It is a policy that a paid product’s best vote is worth 0.6 and a `FOSS_PURE` vote is worth 1.0 with no cap (`algorithm.config.js`). On the draft’s own simulation, 420 honest votes become 420 (FOSS) vs 175.3 (paid). That is a ~2.4× structural subsidy, before any fraud. PH monetises makers (promoted slots, Ship, newsletters). Leadership will read this as an attempt to seize the homepage.

**Response:** There is no good response if the subsidy stays in the default. The only honest pitch is: the ledger and cohort filters are the product; `m_tier` is a contested policy knob, default `1.0` for every tier, `FOSS_PURE` uncapped mode opt-in and labelled as advocacy. Shipping the subsidy as v1 makes adoption rationally impossible. Say that in the README. The current “tier-neutral is one config line away” footnote is not enough; it is the opposite of the headline.

**2. You are asking us to publish the evasion manual.**  
Thresholds are concrete: fresh &lt; 7 days, burst starts at 25% fresh share, floor 0.35, `d_cluster = 1/√(1+(k−1)/3)`, trust weights, verification ladder (`phone` 0.7 vs `email` 0.25). Twitter/X published the For You ranking on 31 March 2023; the useful lesson was not “openness failed,” it was that omitted and lagged signals were what still mattered, and published heuristics were gamed within days [public reporting of that gaming wave: treat magnitude as unverified]. Fraud models are adversarial. Certificate Transparency (RFC 6962, 2013; RFC 9162, 2021) works because a certificate is either in the log or not. A vote’s *weight* is a secret-dependent classifier. Opening it is not the same construction.

**Response:** Partial, and you should not pretend otherwise. Publish inputs that are already user-visible (who, when, public handle, self-declared `why`) and the *score after the fact*. Keep cluster-linking features, graph thresholds, and the fraud classifier out of the public formula, with a delayed transparency report (Community Notes publishes ranking code and pseudonymous contributor data; it does not publish the live spam model). The draft’s “no hidden penalties” goal conflicts with “stop farms.” Pick delayed disclosure (30–90 days) over same-day weights. There is no good response that keeps both full same-day reproducibility and a durable anti-sybil model.

**3. Witnesses do not make votes true. They make a lie append-only.**  
RFC 9162 inclusion and consistency proofs show that entry *n* is in the tree the operator signed, and that today’s tree extends yesterday’s. They do not show the upvote was cast by a human, that `source` was not spoofed, or that a vote was not omitted. Split-view defence (k-of-n cosignatures, C2SP tlog-witness) stops “different logs for different people.” It does not stop “one false log everyone agrees on.” Estonia’s KSI and Sigstore Rekor have the same limit: they timestamp what was submitted.

**Response:** This one you can win if you stop overclaiming. Rewrite the pitch: the log is a *commitment device against after-the-fact editing*, not a truth oracle. Omissions are the residual attack; mitigate with a public, monotonically increasing vote-id space and a daily “votes accepted / votes refused” counter signed into the checkpoint, so silent drops are visible as gaps. Still say plainly: a dishonest sequencer can log fake votes. Witnesses catch rewrites, not fraud.

**4. “Blockchain” in the name will be the headline, and it will be wrong.**  
Your own `BLOCKCHAIN-OPTIONS.md` rejects per-vote chain writes and tokens, and says call it a blockchain in the logo and a transparency log in the spec. Journalists and crypto engineers will quote the logo. PH will not put its brand on a term you have already falsified.

**Response:** No good response while the repo is named ph-blockchain. Rename the protocol (“Kitty Ledger”, “PH transparency log”). Keep Bitcoin anchoring as an optional timestamp (OpenTimestamps), described as a notary, not a chain of votes. If you need the joke, the joke is counting kitties, not blocks.

**5. Appeals, classification, and witnesses are a new trust-and-safety org you want us to staff.**  
You already price this honestly: the cost is people, not hashes. A 7-day challenge window, public strikes, fraud-confirmed labels, and k-of-n witnesses are an editorial board with defamation surface. Rollback of *ranking* is a flag; rollback of a public fraud label is not.

**Response:** Do not ask PH to adopt the panel in v1. A third-party mirror can publish *replays* of public data under a non-accusatory vocabulary (“cluster concentration,” not “fraud”). Binding labels only if PH’s counsel and existing moderation own them. There is no good response to “staff this for us by next launch day.”

### Trust-and-safety staff

**6. `FOSS_PURE` flat +1 is the farm’s new objective, and you exempted it from every damper.**  
`voteWeight` returns 1.0 for any non-`fraudConfirmed` account on that tier. Burst and cluster damping are commercial-only. A cheater who can pass the license/repo/pricing theatre — or who genuinely ships a thin MIT wrapper — gets uncapped +1, including from the same rings you damp everywhere else. You call this an accepted trade-off. Staff will call it the bug they will be paged for.

**Response:** No good response if the exemption remains. Fraud-confirmed zeroing is not a substitute: confirmation is slow, appealable, and after the daily reset the ranking damage is done. Apply the same sybil dampers to every tier; let the policy debate be only `m_tier`, and even that should not disable `d_cluster`. “Public scrutiny will bound the upside” is false on a 24-hour leaderboard.

**7. Sabotage is not solved.**  
Damping fresh votes on the victim does not stop a rival from (a) reporting the victim into review, (b) stuffing `why`/`source` mismatch noise, (c) farming a competing `FOSS_PURE` launch that is immune, or (d) using aged, warmed accounts (the draft’s history factor saturates around 40 eligible votes / 90 days — cheap at marketplace rates). Paid upvote markets sell aged accounts; your threat-model row “real-but-bought accounts” is hand-waved to entropy and diversity, which those vendors already optimise.

**Response:** Honest: v1 does not beat a professional upvote market. Say so next to the simulation, which uses cartoon sybils (600 fresh accounts), not 600 aged accounts. The ledger’s real T&S value is evidence for *human* review (cohort mix, reciprocal graph), not an automatic win. Do not claim the 600-sybil row proves robustness.

**8. Publishing “tested” and trust bands is a harassment feature with a moderation badge.**  
“Failed tests are private; only fraud-confirmed is public” is the right instinct and then undone by the transparency card: age buckets, verification mix, ring-risk buckets, per-vote weights. Cohort filters (`age:>1y, verified:phone`) invite brigades and pile-ons (“this #1 is 80% &lt;7d accounts”). Staff will own the tickets.

**Response:** Publish product-level aggregates with k-anonymity (suppress buckets under a threshold, e.g. n&lt;20) and never a public per-account “trust band” or “ring risk.” Per-account factors are for the voter looking at *their own* explanation (GDPR-style access), not for the crowd. There is no good response to a public per-person trust score. Cut it.

**9. Retroactive recompute makes yesterday’s honest ranking a lie.**  
False `FOSS_PURE` claims are “fixed” by reclassification and recompute. Launch-day press has already shipped. Makers will screenshot Kitty Count #1 and you will later say it was 40. That is a trust-and-safety incident generator, and it contradicts “append-only” in the pitch: the log is append-only; the number people act on is not.

**Response:** Scores for a launch day must be frozen at a published sequence number, with a separate “revised” series. Never mutate the historic ranking in place. Strikes apply forward. This is a spec bug, not a comms problem.

### VC-backed founders and indie makers

**10. You have defined our business model as a discount.**  
`OPEN_CORE` 0.8 and `FREEMIUM` 0.7 hit the tools PH’s maker base actually ships: open core with hosting (the GitLab / Sentry / PostHog pattern), free tier plus paid. “No upsell” is not how serious OSS sustains itself. A founder will not “prove the buzz” on a scale whose maximum is below a weekend MIT demo.

**Response:** No good response inside the current tier table. If the project’s political aim is “boost OSI-licensed software,” run that as a separate, clearly named index (“Kitty Count OSS board”), not as a replacement for the main ranking. Conflating the two is why makers will campaign against the repo rather than contribute.

**11. The openness test is un-auditable and easily gamed, and you know it.**  
You list the attack: strip the pricing page for launch day. Also undefined, and they will litigate it in public: dual license, BSL/SSPL (not OSI), CLA that allows later closing, “donation-gated,” GitHub Sponsors, paid support, a `.ph-blockchain` file on a fork they do not control, a crawler that misses a Stripe link in the app not the marketing site. SPDX-on-OSI is a license test, not a business-model test. The OSI list does not say “no commercial offering.”

**Response:** Narrow the claim to what a machine can check: LICENSE file hash plus repo-control proof. Drop “no upsell” from the automatic tier or accept a large false-positive/false-negative rate and a full-time adjudicator. “Crawler snapshots” will not survive a determined maker or a counsel letter. No good response that this classifier is “verified.”

**12. Self-declared `why` will be used against us.**  
Chips (`maker-asked`, `supporter`) become evidence in the transparency card. Makers who mobilise their users — normal, allowed launch behaviour — will look like rings because `source=maker-invite` is treated as suspicious by implication (“disagreement is itself a signal”).

**Response:** `why` is folklore unless you show it predicts fraud on labelled data you do not have. Ship it as optional colour, excluded from `w(v)`, or delete it. Using it as a signal punishes community launches, which are most of the honest distribution indie makers have.

### Open-source community

**13. You are laundering an ideology through a hash chain.**  
Flat +1 for “fully free, no paid tier, no upsell” splits OSS. It rewards license cosplay and punishes projects that fund maintainers. It also recreates a gate: your review panel decides who is pure. That is not “open”; it is a new OSI with a leaderboard.

**Response:** No good response if purity remains a ranking multiplier. Invite the community to publish *alternative* `algo.publish` configs and compete on reproducibility. The ledger can host many scores. A single official purity bit will be forked and resented, correctly.

**14. Public vote graphs are a doxxing and employment risk for contributors.**  
A stable pseudonym plus cohort history is a linkage key. Employers, harassers, and governments can join “this salted id always votes on surveillance-adjacent launches” once any side channel ties the salt to a person (the user posted a screenshot, or public-mode handle is optional and social-pressured). Crypto-shredding the salt does not un-mirror the log. CT logs have the same erasure problem; they log certificates, not people’s political-adjacent preferences.

**Response:** See objection 16. Technically, the honest design is cohort aggregates and short-lived voter tokens that are *not* stable across launches, which destroys the “audit the account’s history” goal. You cannot have stable identity, public history, and safe erasure. State the trilemma; do not imply HMAC solves it.

### Journalists

**15. This is a story about a leaderboard with a grievance, not about cryptography.**  
The Merkle tree is standard (Trillian/Tessera, RFC 9162). The news is “activists want PH to count OSS votes as worth more, and to name voters.” Anchoring a root in Bitcoin will be written as crypto cosplay, especially beside “no token.”

**Response:** Lead with a narrow, checkable claim: “Here is a public mirror of already-public upvotes, hash-chained so PH cannot quietly delete a vote after a reporter screenshots it.” That is a journalism tool (tamper-evident archive). The weighting manifesto is a second