## Precedents: what actually transferred, and what did not

The draft treats “public ledger + open weights” as one product. History splits that into three different bets: **publish the formula**, **publish the inputs**, and **make history append-only**. Only the third has a mature adoption path. The first usually ships and then drifts. The second is where Product Hunt will say no, and where a third-party mirror will hit a wall.

| Precedent | What worked | What failed | Lesson for this repo |
|---|---|---|---|
| **X/Twitter recommendation code, 31 Mar 2023** (`twitter/the-algorithm`, `the-algorithm-ml`) | A real dump, not a blog post. Outsiders could name features (engagement weights, author diversity, “not interested”). Press and researchers had a shared artifact. | It was not the serving system. Ads, trust-and-safety models, and live parameters were absent or stale within weeks. No inclusion proofs, no commitment that production matched the repo. Community forks did not constrain the operator. | Open-sourcing Kitty Count **without a signed config hash and a consistency proof** repeats this. `algo.publish` before activation is the right fix; a Git tag is not. |
| **Reddit “hot” ranking** (long public; popularized via Randall Munroe’s explanation and Reddit’s own docs) plus **vote fuzzing** | A simple public formula let third parties reproduce *order of magnitude* ranks and taught a generation how ranking works. Fuzzing made exact vote totals useless to farmers. | Formula transparency did not stop brigades, and it did not survive as an accountability tool once API access was cut (2023). Farmers optimized the public formula. | Publish the formula **and** keep a private residual (reviewer flags, device graph) or farmers will fit Kitty Count in a week. Say that residual exists. The draft’s “no hidden penalties” claim is the failure mode. |
| **Hacker News** (guidelines ban voting rings; `dang`’s public moderation writing; flags and [dead] are visible) | Norms plus a named moderator plus visible penalties. Rings are socially expensive because the community can see patterns in public comments and submitter history. | Vote graph is **not** public. Karma is a coarse public signal. Ring detection stays inside YC. Outsiders cannot audit a specific morning’s ranking. | HN is the cultural cousin, not the technical one. Copy the *written reasons* and the *public dead/flag state*. Do not claim HN proves per-voter ledgers are acceptable. |
| **Wikipedia** (public diffs, page history, admin logs; CheckUser restricted) | Verifiability of *actions*, not of *identity*. Watchlists and revert culture scale because the artifact is the page, not a social graph of readers. | CheckUser and oversight exist precisely because full identity publication is harmful. Edit wars and paid-editing scandals (e.g. Wiki-PR, 2013) were not solved by transparency alone. | Closest social precedent for an append-only public log. Worst precedent for publishing voter identity. The draft’s “upvoter lists are already visible” line is doing too much work; Wikipedia never published reader identity. |
| **Community Notes** (open-source bridging / matrix-factorization scorer; helpfulness requires cross-group agreement) | Best modern case of an open ranker that **runs**. The bridging objective is legible. Researchers can reimplement. | Notes still depend on private rater graphs and platform distribution. Open code did not force X to keep the product neutral. Low coverage: most posts never get a note. | Steal the pattern: open scorer, **cohort-bridging** as an explicit objective, published disagreement cases. Do not steal the claim that open code equals open power. |
| **Certificate Transparency** (RFC 6962, 2013; RFC 9162, 2021). Motivating incident: **DigiNotar, 2011**. Chrome’s CT requirement for newly issued certs landed **30 Apr 2018**. | Browsers, not CAs, created demand. Logs were useless until a relying party *refused* certs absent a signed tree head. Gossip/witnesses came late; Chrome + SCT embedding did the enforcement. | Early logs were operator-trusted. Split views were a known gap for years (hence later witness work: C2SP signed-note / tlog-witness, Sigsum). CT does not store end-user PII. | This is the only precedent that justifies the Merkle design. Adoption order was **monitor → require SCTs → reject non-compliant issuers**. A PH ledger with no relying party (extension, journalist, app store) is a hobby log. |
| **Sigstore Rekor** (Linux Foundation; Trillian-backed transparency log for signatures) | Developers adopted it because `cosign verify` failed closed and identity was key material, not a social graph. Witness/cosignature work (C2SP) is the right witness model; the draft’s citation is directionally correct. | Rekor does not rank humans. Privacy story does not transfer. | Use Rekor as the **engineering** reference (tiles, signed notes), not as a governance analogy. |
| **Key transparency** (CONIKS, Melara et al., 2015; Google Key Transparency; later IETF KEYTRANS; WhatsApp’s public KT rollout) | Append-only directories of public keys, with user-auditable proofs, under a real privacy constraint. | Years from paper to product. Users do not check proofs; client enforcement does. | If you must bind an identity, bind a **key or handle commitment**, not a behavioral dossier. KT is the privacy-shaped cousin of CT; the draft is closer to publishing the social graph. |
| **Estonia / Guardtime KSI** (hash-calendar timestamping; Buldas et al.; used for log integrity claims by the Estonian state) | Periodic hash anchoring works and is cheap. It detects rewrite; it does not decide truth of the event. | Marketing constantly oversold KSI as “the blockchain that runs the country.” [Exact scope of which registries are KSI-anchored: verify before citing in the README.] | OpenTimestamps is the honest version of this idea. Do not let “blockchain” in the title repeat the KSI oversell. The draft’s BLOCKCHAIN-OPTIONS table is righter than the README title. |
| **Steam review-bomb responses; Amazon review purges; FTC** *Trade Regulation Rule on Consumer Reviews and Testimonials* (**2024**) | Platforms already down-rank or delete coordinated reviews and sometimes say so. Amazon has removed large volumes of suspect reviews; Steam has separated “review bomb” periods from the lifetime score. The FTC rule targets fake and purchased reviews, including suppression of negative ones. | Purges without a public log look like censorship. Purges with only a press post are not auditable. False positives hit indie sellers. | Kitty Count should be framed as **the missing audit trail for a purge the industry already does**, not as a new moral ranking of business models. The FOSS +1 is a policy overlay on top of anti-fraud, and precedents support the anti-fraud half far more than the +1 half. |
| **Product Hunt’s own anti-gaming changes** (hunter program, “coming soon,” restrictions on upvote solicitation, periodic ranking tweaks) | [Exact dates and policy texts: **unverified** — cite only after pulling PH’s historical changelog / blog.] The pattern is real: solicitation and rings have been policed by policy and quiet ranking changes, not by a public voter graph. | Quiet changes are exactly the legitimacy gap this project names. They also show PH already believes vote integrity is a core product, so an outside ledger that redefines “winner” will be read as a competing homepage, not a patch. | Ask for the **audit log of actions they already take**, not for them to adopt your multipliers. |

**Where the draft is wrong.** RFC 9162 plus witnesses is the right stack, and rejecting per-vote L1 writes is correct. The political story is not. CT succeeded because **Chrome could refuse certificates**. You cannot refuse a Product Hunt homepage. Community Notes succeeded as a *parallel* artifact, not a replacement rank. Twitter’s 2023 dump is the cautionary tale your README currently resembles: serious tone, incomplete inputs, no enforcement.

Also wrong, operationally: “upvoter lists are already visible, so the ledger adds no new personal data.” Logged-out launch pages expose a **count and a sample of faces**, not a complete, stable, machine-readable voter history with reasons and cluster labels. [Confirm current UI before shipping this sentence.] If that sentence is false, the GDPR section collapses, and so does any “public mirror of who voted.”

## Shadow mode without Product Hunt’s permission

Goal: prove that a **public, reproducible re-rank changes who looks like the winner**, using only data a stranger can already see, without building a voter-surveillance product or a ToS-breaking scraper farm.

### What you may compute

Public, no login:

- Launch slug, title, tagline, maker handle, topics, comment count, displayed vote total, launch day, outbound URL.
- The product’s own site: pricing, “upgrade,” “book a demo,” license file via the linked GitHub repo (GitHub API + SPDX scan).
- Comment text that is public, for a *manual* sample only. Do not run secret NLP “bot scores” and publish them as fact.

Not available, and **do not collect**:

- Full voter lists behind login.
- IPs, device IDs, “cluster” fingerprints.
- Anything an extension can see only because the user is logged in, if the plan is to upload it.

A third-party Kitty Count that claims `T(account)` without PH’s account graph is fiction. Ship a **proxy score** and name it so.

```
proxy(product) =
    displayed_votes
  * openness_multiplier(tier)          # same table as CONFIG.tiers, documented
  * comment_substantiveness_factor     # optional, default 1.0 in v0; do not fake precision
  * freshness_penalty                  # only if public evidence of solicitation posts exists

label every row: "NOT a voter-weighted Kitty Count. Voter graph is private."
```

Worked comparison you can actually publish (illustrative method, not PH’s numbers):

| Launch (public) | PH votes (shown) | Tier evidence | Proxy multiplier | Proxy score | Rank delta vs PH |
|---|---:|---|---:|---:|---|
| MIT CLI, no pricing page, LICENSE hash matches | 180 | FOSS_PURE candidate | 1.0 | 180 | up |
| Same votes, “Start free / $49/mo” on homepage | 180 | FREEMIUM | 0.7 | 126 | down |
| 900 shown votes, pricing page, no repo | 900 | COMMERCIAL | 0.6 | 540 | may still win — **say so** |

If commercial launches still win on proxy score, publish that. A leaderboard that only flatters FOSS is a pamphlet.

### Architecture (two processes, one static site)

1. **Collector** (daily, one IP, modest rate, identify the UA, honor `robots.txt`): fetch the public daily leaderboard HTML/JSON if it is served without credentials. Store raw HTML hashes. No account creation to “see more upvoters.”
2. **Classifier**: GitHub license + homepage crawl of the maker’s own site (their ToS, not PH’s). Evidence bundle: URL, fetch time, content hash, extracted SPDX, pricing-page hash. Dispute file is a GitHub issue, not a secret list.
3. **Board**: static JSON + HTML. Every score links to the evidence bundle. Recompute is `npm run rank && diff`.
4. **Extension (week 2, optional)**: runs **locally** on pages the user already opened. Injects the proxy card and a “what we cannot see” panel (voter ages, rings, why-codes). Default: no network upload. If you later add opt-in telemetry, it may include only launch slug + client-side tier guess, never other people’s handles.

### Legal / ToS: stay clean by being smaller

- **PH Terms of Service** almost certainly restrict scraping, automated collection, and derivative ranking products. [Quote the live section after you read it; do not invent clause numbers.] Breach of contract is a real risk even when the CFAA is not. *hiQ Labs v. LinkedIn* (9th Cir. 2019; Supreme Court GVR 2021 after *Van Buren v. United States*, 141 S. Ct. 1648) is **not** a permission slip: it is US-only, fact-specific, and about CFAA “without authorization,” not about contracts, copyright, or EU database rights.
- **Do not** create accounts to bypass a login wall, rotate IPs, or ignore technical rate limits. That is the line *Van Buren* does not protect you on if you circumvent an access control.
- **Copyright / database right**: facts (vote totals) are safer than copying taglines, logos, and comment bodies into your mirror. Store hashes and links; excerpt minimally. EU sui generis database right can cover a substantial extraction of PH’s listing database even if individual facts are not copyrighted. A daily top-N for commentary is easier to defend than a full historical clone.
- **Trademark**: “Product Hunt” is their mark. Nominative use: “unofficial commentary on public Product Hunt rankings.” Never the PH logo, never a domain like `producthunt-official` or `ph-blockchain.com` that implies affiliation. Title the board **Kitty Count**, subtitle “unofficial re-rank of public launch pages.”
- **Defamation / false-light**: “sybil,” “fraud,” “bought votes” are accusations. The proxy must not say them. Say “tier: commercial, multiplier 0.6, voter graph unavailable.” The draft’s simulation table (“600 sybils”) is fine as labeled synthetic data; it is not fine as a caption on a real maker.
- **Extension store policies** (Chrome Web Store) ban surprising data collection. Local-only is the compliant design.
- **Trailer Park Boys / Bubbles**: the character is someone else’s copyright (Clattenburg / Showcase; exact rightsholder **unverified**). US fair use (*Campbell v. Acuff-Rose*, 1994) and Canada’s parody exception (Copyright Act s. 29, as amended 2012) are defenses, not permissions. Do not use stills, the name “Bubbles” as the product name, or audio. “Kitty Count” plus a one-line homage is the safe dosage. A mascot that looks like the character is how you get a letter and lose the PH audience in the same week.

**Hard stop:** if the only way to “prove” rings is to scrape logged-in voter lists, do not do it. Publish the gap. The gap *is* the finding: “The number that allocates attention is not publicly auditable.”

## Two-week MVP

Ship a static site and a reproducible pipeline. No chain, no witnesses, no extension required for the claim.

| Day | Ship | Done when |
|---|---|---|
| 1–2 | Frozen schema: `launches.json` with source URL, fetch hash, displayed votes, outbound URL | One historical day fully checked in |
| 3–4 | License + pricing classifier, deterministic, with `unknown` as a first-class tier | 30 launches hand-labeled; precision/recall printed |
| 5–6 | Proxy ranker using the published multipliers; Spearman ρ vs displayed PH order | Table for 14 days, including days where PH order barely moves |
| 7 | Evidence pages: LICENSE hash, pricing screenshot hash, dispute link | Every FOSS_PURE row has evidence or it is not FOSS_PURE |
| 8–9 | Methodology + threat section: what this is not (not a voter ledger, not PH, not anti-fraud proof) | A hostile reader can find the caveats without scrolling past the joke |
| 10–11 | Daily GitHub Action, public raw HTML hashes, `npm test` on the formula | A stranger reclones and matches scores |
| 12–14 | Optional MV3 extension,