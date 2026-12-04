## How to pitch it

Do not open with Product Hunt leadership, a token, or a character. Open with a public artifact that makes the status quo look sloppy. The ask is not “replace your ranking.” The ask is “let a shadow score sit next to yours for 90 days, computed only from data you already show or choose to export.”

**Sequence**

1. **Week 0–2.** Ship a third-party Kitty Count leaderboard that ingests only what a logged-out visitor can already see (launch name, public upvoter handles, timestamps if exposed, maker, topics). Label every missing field `unobserved`. Do not scrape private profiles, emails, or session cookies. Publish the gap list: “PH does not expose vote time / retraction / account age, so this mirror cannot prove fraud. That is the point.”
2. **Week 2–4.** Send the mirror, not the manifesto, to three audiences in this order: (a) two journalists who already cover launch-day vote rings, (b) five indie makers who lost a day to a suspicious #1, (c) one PH trust-and-safety engineer via a mutual, not via a cold CEO email. Journalists create the question PH will be asked; makers create the constituency; T&S is the only internal buyer who already feels the pain.
3. **Week 4–8.** One-page memo to PH’s head of product and general counsel together. Never split them. The memo’s only request is a read-only daily export (or a public tile feed) and permission to display “unofficial” beside the official count. No ranking change. No FOSS multiplier in the PH-facing experiment.
4. **Only after a written “we looked” from PH or a public non-response of 30 days:** publish the disagreement report (official order vs. public-data Kitty Count) and offer the ledger spec as an MIT reference implementation, not as a fork of their product.

**Who not to approach first:** Ryan Hoover-style founder nostalgia posts, crypto Twitter, or a Product Hunt launch of “The Product Hunt Blockchain.” That last one is how this dies in the replies.

### 30 seconds

“Product Hunt’s daily ranking is a number nobody outside can recompute. We are not asking you to adopt our weights. We published a shadow score from public data only, with every missing field marked unknown. The useful part is a hash-chained log and a transparency card: who is in the cohort, how fresh the accounts are, and whether today’s order still holds when you hide accounts under seven days old. If the two rankings agree, you have a free audit. If they don’t, you have a story either way. No token. No chain per vote. One Merkle root a day.”

### 2 minutes

“Launch day is an attention market with no tape. Makers, journalists, and your own editors cannot show a third party which accounts moved a product, when those votes landed, or whether a retraction happened. That is an integrity problem, not a crypto problem.

We split it into two products so you can buy the first and refuse the second.

Product A is a transparency log: append-only events, RFC 9162-style inclusion and consistency proofs, k-of-n witness cosignatures, OpenTimestamps on the root. Same family as Certificate Transparency and Sigstore Rekor. Personal data stays off Bitcoin. Erasure, if counsel allows it, is destroying a salt, not rewriting history. You can run this without changing a single rank.

Product B is Kitty Count, an open weighting function. It is opinionated and you should argue with it. v1 gives a fully free, OSI-licensed, no-upsell product a flat +1 and discounts commercial votes by account history, burst, and cluster. That discount is a policy, not a law of nature. The PH experiment should ship with `m_tier = 1` for every tier so we are testing observability, not ideology.

What we want from you in 90 days: shadow mode, both numbers on the launch page, a public disagreement report, and a witness who is not you. What we will not do: put votes on an L1, issue a coin, or accuse an account in public without a reviewed state.

If counsel says public per-vote identity is unlawful in the EU, the fallback is pseudonyms plus cohort aggregates. The proofs still work. The ranking debate can wait.”

### One page

**Title:** A public tape for Product Hunt votes. Ranking policy sold separately.

**Problem.** A Product Hunt day rank allocates press, customers, and fundraising attention. Outsiders cannot recompute it. Purchased or coordinated votes and honest launches are observationally similar. Your 2019-era public anti-manipulation stance [verify exact policy post and date before citing] is not checkable by a journalist with a laptop.

**Non-goals.** Not a new homepage. Not a token. Not “each upvote is an on-chain transaction” (cost, latency, and irreversible personal data; we reject this in `BLOCKCHAIN-OPTIONS.md`). Not a claim that open source is morally worth more than a paid product. That claim is in the draft algorithm; it is not the pitch.

**Proposal.** Four flags, each reversible:

| Flag | What ships | What does not change |
|---|---|---|
| Ledger | Outbox in the vote transaction; sequencer; static tiles | Live rank |
| Witnesses | 3 external cosigners on the daily tree head (C2SP tlog-witness style) | Who may vote |
| Card | Cohort mix, fresh-share, cluster damping reasons | Sort order |
| Shadow score | Kitty Count with tier multipliers **off** | Official winner |

**90-day success.** (1) A third party reproduces yesterday’s shadow score from tiles alone. (2) At least one witnessed checkpoint predates a disputed launch. (3) Editors use one cohort filter (`age > 1y`) on three disputed days and publish whether the winner moved. (4) Zero public fraud labels without an appeal path. (5) Counsel signs the data-flow: no raw IP on the log, salt table mutable, OpenTimestamps receives only a root.

**Ask.** A named owner in T&S, a sandbox export or permission to mirror public pages within your robots/ToS, and a 60-minute review with counsel before any identity link is published. We will kill or narrow the project if that review says no.

**What you keep.** The brand, the vote button, the official rank, the right to set `m_tier`. We keep MIT code and the right to publish disagreement from public data.

## Tone: Bubbles is a seasoning, not the spec

The parody helps in three places only: the name of the *score* (“Kitty Count”), a short README parable, and social posts aimed at makers. Bubbles counting kitties is a clean metaphor for “enumerate, don’t vibe.” It is warmer than “sybil resistance” and it signals you are not selling a chain.

It sinks you everywhere else. PH leadership, counsel, and crypto engineers will read a Trailer Park Boys bit as “this team cannot be put in front of the board.” Journalists will quote the joke and bury the Merkle proof. A character whose show runs on petty crime and slurs is a bad mascot for a GDPR memo. Do not do the voice in `PROTOCOL.md`, the threat model, the lawyer one-pager, or any email to PH.

**Calibration.**

- Repo name: `kitty-count` or `ph-ledger`. “The Product Hunt Blockchain” is a category error (you correctly reject a chain-per-vote) and a trademark magnet (their name plus “blockchain”).
- Character: allude, don’t perform. No likeness, no catchphrase that functions as a mark, no “property of” implication, no clips, no fonts that copy the show’s title treatment.
- Profanity: one controlled line in marketing (“count every kitty; f*** the cheaters”) is enough. It does not go in the hero of a page a GC will screenshot. Zero slurs, zero “drunk,” zero harassment of named makers.
- Default voice for everything structural: CT/Rekor engineer. Joke lives in `/site/copy.md`, not in the protocol.

**Parody and trademark safety (not legal advice; flag for counsel).** US trademark fair use for parody is fact-specific (*Campbell v. Acuff-Rose*, 510 U.S. 569 (1994), is copyright, not a free pass on marks). Nominative use wants you to use only what is necessary and not imply sponsorship (classic Ninth Circuit framing in *New Kids on the Block v. News America Publishing* [unverified pin cite]). Trailer Park Boys / Bubbles are someone else’s characters (Clattenburg / later rights holders; Netflix is a distributor, not a grant of rights) [verify current owner before any asset]. EU and Canadian moral-rights and trademark practice are stricter about “free advertising” vibes than US internet culture assumes. Product Hunt’s name and cat-adjacent branding are theirs; a third-party “Product Hunt Blockchain” will read as passing off even if you add “unofficial.”

**Fix:** original name, “unofficial public tape for Product Hunt launches,” one-sentence allusion, no images of the character, a `TRADEMARKS.md` that disclaims both PH and the show. If you want the joke to survive a takedown, the protocol must still make sense after you delete every Bubbles sentence.

## Embarrassing failures and the prevention

| Failure | Why it is fatal | Prevention |
|---|---|---|
| You accuse a real maker of a vote ring and you are wrong | You become the harassment vector your threat model names | No public fraud label without reviewed state; v1 cards show distributions, not “this person cheated” |
| FOSS +1 ships as the headline and a beloved paid tool loses to a license-gamed repo | VC founders and PH (whose customers are mostly commercial) dismiss the whole log | PH pilot forces `m_tier = 1`; FOSS bonus is a separate, labelled fork |
| Tier gaming on launch day (pricing page 404 until 00:10 UTC) | You look naive; your own `ALGORITHM.md` already admits this | Crawler must snapshot T-7 through T+7; strike is public; do not promise “we detect upsells” until the crawler exists |
| Crypto-shredding claimed as GDPR-complete | EDPB blockchain guidance is cautious; a DPA will not accept a README | Sentence in the pitch: “unsolved legal question”; kill identity-link if counsel says so |
| Salt leak or cluster-ID reidentification | You published a stalking dataset | Threat-model review before any handle→HMAC map exists; rotate cluster salt; no IP |
| Split view you cannot prove | Witness set is you and two friends | Name witnesses with a reputation to lose (a newspaper, a university transparency lab, a CT-operator style org); publish their keys before the first disputed day |
| Bitcoin anchoring mythology | Readers think votes are “on Bitcoin”; a reorg or OTS calendar delay becomes “the chain failed” | Docs say “a hash of a root, hours later, not consensus”; demo the failure mode |
| Third-party scrape violates PH ToS / CFAA-adjacent theories / GDPR | The educational repo becomes the incident | Public pages only; rate limit; honor robots; stop on a cease-and-desist; prefer a user-installed extension that annotates *their* browser over a server that republishes profiles |
| Extension is malware-adjacent | “We read your PH session” is a non-starter | Extension reads DOM of pages the user opened; no credential exfil; open source the diff; Chrome Web Store privacy disclosure matches code |
| Simulation treated as evidence | 420 vs 600 sybils is a toy; PH will check | Label `examples/simulation.json` as illustration; first real metric is rank correlation on a public day, with confidence intervals |
| Algorithm capture by the people who file the most GitHub issues | OSS community rewrites weights weekly; rankings thrash | `algo.publish` then a 7-day delay; PH remains the only official rank; your rank is version-pinned |
| Joke ages into contempt | Makers feel mocked for paying for ads or for not being OSI-pure | Warm copy; never punch down at a named launch; “cheaters” means confirmed fraud, not “commercial” |
| Maintainer disappearance | Witnesses and appeals need a human | Bus factor: two orgs can verify; no promise of a review panel you cannot staff |

**MVP in 14 days (so the pitch is not vapor).** Days 1–3: fetcher for public launch pages, fixture tests, `unobserved` schema. Days 4–7: score with tier multipliers off, fresh-share only if account age is actually visible (it often will not be — then the column is blank, not invented). Days 8–10: static site, one disputed historical day, methodology page. Days 11–14: extension that overlays the card on a launch the user is viewing. Success metric for the MVP: a journalist can reproduce one table from the repo without an account. Not: “we beat PH’s ranking.”

**Metrics that matter later.** Share of top-10 days where shadow rank (Spearman) differs from official by >0.2 under a pre-registered cohort. Number of external verifiers who check a consistency proof without your binary. Time-to-appeal. False-positive reviews per 1,000 votes. Counsel blockers closed. Vanity: GitHub stars, token price (there is none), “PH is scared.”

## 15 lines (Bubbles voice, warm, no slurs)

1. Hero: “I count every kitty. Nobody sneaks a fake one into the shed.”
2. Hero sub: “Same idea for upvotes. Who, when, and why — on a log you can check.”
3. CTA: “Count the kitties yourself. The shed door is open.”
4. CTA secondary: “Shadow score only. We don’t touch their ranking.”
5. Footer: “No coin. No NFT. Kitties are not for sale.”
6. Footer: “Unofficial. Not Product Hunt. Not a TV show. Just a tape.”
7. FAQ: “Why kitties? Because if you love them you count them. You don’t guess.”
8. FAQ: “Is this a blockchain? The logo winks. The spec is a transparency log plus a timestamp. Read that before you buy anyone a beer.”
9. FAQ: “Do you hate paid products? No. A good paid app is a good kitty. We just won’t pretend a rented crowd is the same as a real one.”
10. FAQ: “What about cheaters? f*** the cheaters. Politely, in writing, after a review, with an appeal. The rest of you are fine.”
11. Empty state: “No votes in the shed yet. That’s a zero, and zero is an honest number.”
12. Error: “The hash doesn’t match. Somebody moved a kitty. We’re not mad. We’re not shipping that number.”
13. Card label: “This card shows the mix. It does not call you a crook.”
14. OSS banner: “Free and open, no upsell: every real upvote counts as one. We wrote that down so we can’t quietly change it.”
15. Sign-off: “If you can’t recount it, it ain’t counted. — the shed.”

## Top 10 changes to make to our draft

1. Split the PH ask from the FOSS bonus: default pilot config sets every `m_tier` to 1 and treats uncapped +1 as a labelled fork, not the adoption path — `algorithm.config.js`.
2. Rename the project in the pitch to an unofficial public tape; stop leading with “The Product Hunt Blockchain” — `README`.
3. Move all Bubbles performance out of protocol docs into a single copy file and add a trademark disclaimer for PH and the show — `README` plus new `TRADEMARKS.md`.
4. State that the 420/600 simulation is not evidence and will not be cited in the PH memo — `ALGORITHM.md`.
5. Add an explicit “do not scrape / extension-only / stop on C&D” section before any mirror instructions — `ARCHITECTURE.md`.
6. Downgrade crypto-shredding from a design that “handles GDPR” to an open question for counsel, matching the cautious EDPB posture you already half-admit — `THREAT-MODEL.md`.
7. Forbid public fraud labels in v1 cards; publish cohort histograms only — `algorithm.js` `transparencyCard`.
8. Require the pricing crawler and T-7..T+7 snapshots to exist before any FOSS_PURE claim is scored, or the tier is `unverified` — `ALGORITHM.md`.
9. Pre-commit witness names and a 7-day `algo.publish` delay so parameter edits cannot land on launch morning — `PROTOCOL.md`.
10. Replace throughput hand-waves (“a laptop does this”) with a fixture: bytes/event, tile size, and a replay test a stranger can run — `PROTOCOL.md`.

## Landing-page and README content to add

**What we are not.** Two sentences: this is not Product Hunt, not an official rank, and not a chain that stores your upvote. The official site keeps its button; we publish a tape and a shadow number you can ignore.

**What you can verify today.** Three checks with commands: hash chain, inclusion proof, consistency against yesterday’s root. If a command fails, the number is void. No account required.

**What we cannot see.** A table of fields PH does not publish (true account age, retraction cause, IP-level clusters) marked `unobserved`, so readers do not confuse a public-page mirror with ground truth.

**Policy versus mechanism.** The log is the mechanism. The FOSS flat +1 is a policy fork. Say that a commercial product is not “less real,” and that PH can run the log with neutral weights.

**How a dispute works.** Who may file, what evidence lands on the log, how long the window is, and the sentence “absence of a reviewed label means we do not know,” not “they are clean.”

**Status of the law.** Identity link, erasure, and scraping are counsel-gated. If EU/UK review fails, pseudonymous aggregates remain and the marketing claim shrinks the same day.

**Beginner analogies.** (1) Certificate Transparency: browsers don’t trust a log because the operator is nice; they trust it because a missing certificate breaks a proof. (2) A shared spreadsheet with a notary stamp each night, not a casino chip. (3) Counting kitties by walking the shed, versus believing whoever shouts a number. (4) A referee’s score sheet the crowd can photograph, while the league still owns the official table. (5) Shredding a codebook (the salt) so old code groups become gibberish, which is not the same as the paper never having existed — a lawyer still has to agree.

## What would make you kill this project

- Counsel concludes that publishing per-vote identity or stable pseudonyms linked to PH accounts is unlawful in a major user jurisdiction and cohort aggregates are too coarse to change any decision.
- The only way to get data is ToS-breaking scraping or session theft, and PH sends a cease-and-desist you cannot design around with a user-local extension.
- Early cards produce a credible false accusation, or the community uses the ledger to harass a maker, and you cannot turn public identity off in a day.
- Witnesses are captive, proofs are theatre, or anchoring is marketed as “votes on Bitcoin” after you said you would not do that.
- The FOSS multiplier becomes the project’s identity and commercial makers, who are most of the audience, will not touch the log — at that point the educational protocol has been captured by a culture war and should be archived, not pitched.