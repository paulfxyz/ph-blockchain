## PART 1 — Twenty objections, and the best honest reply

Stakeholder tags: **PH** leadership, **T&S**, **VC** founders, **Indie**, **OSS**, **Press**, **Law**. “No good response” means the draft’s design, not a wording tweak, is the problem.

### 1. PH — This is a subsidy for non-customers, not an anti-cheat layer
**Objection.** `m_tier` tops out at 0.6 for `COMMERCIAL` and 1.0 uncapped for `FOSS_PURE`. A perfect, phone-verified, ten-year account on a paid product is worth 0.6; a day-old account on a claimed-pure repo is worth 1.0. Product Hunt’s paying surface is makers, Ship, and ads. You are asking them to demote that surface by policy and call it integrity.

**Response.** Say the quiet part in the pitch, not the appendix. Kitty Count is two products glued together: (a) a tamper-evident vote log, (b) an editorial industrial policy. (a) does not require (b). The only credible offer to leadership is: ship the log, cohorts, and transparency card with `m_tier = 1` for every tier (`ALGORITHM.md` already says this is one config line), and treat the FOSS flat-+1 as a **separately named, opt-in index** (“Kitty Count OSS”), never as a proposal to replace the homepage. If you lead with (b), they will bin (a). There is no good response to “replace your ranking with our politics.”

### 2. PH — You still cannot prove completeness
**Objection.** RFC 9162 inclusion and consistency proofs show that a signed tree head extends a previous one. They do not show that every upvote was entered. Certificate Transparency only closed omission because browsers demanded Signed Certificate Timestamps in the handshake (Chrome CT policy; RFC 6962 §3.2 / RFC 9162). Your outbox is an internal trigger. A hostile or embarrassed operator omits a vote, witnesses cosign the shorter log, OpenTimestamps stamps it, and the proofs are green.

**Response.** The fix is an SCT analogue, not more witnesses: at vote time the client receives a signed promise binding `(voter, product, seq-or-null, nonce)` that monitors can gossip. No promise in the UI, no claim of a complete ledger. The draft currently overclaims. Until that promise exists, “PH can’t hide votes” is false.

### 3. PH — Witnesses will not cosign your liability
**Objection.** C2SP `tlog-witness` cosignatures are for logs whose contents the witness can afford to touch. A log of voter identifiers, fraud labels, and “why” codes is personal data. A witness who cosigns may be argued to be a controller or joint controller (GDPR Art. 4(7), Art. 26). Serious orgs (universities, EFF-like groups, CT operators) will refuse.

**Response.** Split the signed artifact. Witnesses cosign a tree of **commitments** (`SHA-256` of entries), not a feed they must store and serve. They publish only checkpoint signatures. Even then, counsel for each witness decides; do not list imaginary witness logos in the README. No good response if the pitch requires “five NGOs already cosign voter histories.”

### 4. T&S — You published the evasion manual
**Objection.** Twitter/X released `the-algorithm` on 31 March 2023. Useful as a snapshot; useless as control. Weights and the Heavy Ranker were incomplete, the repo drifted from production, and manipulation discourse got worse, not better. Hacker News’ long-standing practice (dang, repeatedly; specific thread ids [unverified]) is to **not** document vote-ring detectors, because the audience that reads them is the audience that routes around them. Your `trustWeights`, `freshShareThreshold: 0.25`, `kappa: 3`, and 7-day fresh cut are a tuning guide: age accounts 8 days, keep cluster size ≤3, buy aged OAuth accounts, space votes so `timingEntropy` looks human.

**Response.** Publish the **score and the parts that affected a given product** (`transparencyCard` already does this). Do not publish live detector thresholds, or publish them only after a delay and rotate them via `algo.publish` faster than farms retool. “Fully open weights” and “survives adaptive sybils” are in conflict. Pick delayed openness. Pretending v1 hand-set priors are a defense is not serious — the draft already admits they are uncalibrated.

### 5. T&S — Appeals will eat the team you do not have
**Objection.** `ringRisk`, cluster IDs, and `fraud-confirmed` generate disputes. The cost sketch says “one small VM” and then admits people are the cost, without a queue model. A launch day with a few hundred votes/s is an easy hash problem and a brutal review problem. Steam’s off-topic review-bomb UI (Valve, ~2019) and Amazon’s review purges worked only with staff and opaque enforcement; both still whiffed often enough to become the story.

**Response.** Automate nothing into a public accusation (the draft is right here). Cap v1 public outputs at aggregates: fresh-share, cluster-size histogram, weight distribution. Named `fraud-confirmed` is phase 3, after 60 days of shadow review with a measured appeal rate. Staffing number to put in the repo: assume 1 appeal per 2,000 weighted votes and price a contractor panel before claiming “buildable.” If that rate is intolerable, drop named labels. No good response to “the community will moderate it for free.”

### 6. T&S / Law — A public fraud label is a defamation product
**Objection.** `fraudConfirmedWeight = 0` on all tiers, written to a mirrored, Bitcoin-anchored log. That is PH (or you) asserting fact, not hosting a user opinion. Section 230 will not reliably cover the operator’s own label. UK Defamation Act 2013 s.1 (serious harm) and US fact/opinion doctrine (`Milkovich`) both get tested the first time a known maker is zeroed and the appeal reverses — except the tiles already propagated. FTC’s Consumer Reviews and Testimonials Rule (16 CFR Part 465, 2024) is why bought votes matter; it is also why a false “fraud” stamp is not a toy.

**Response.** Three states only, and only the last is public: `review-flag` (private), `weight-held` (shown on the card as “pending”, not “fraud”), `fraud-confirmed` after a written