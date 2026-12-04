<p align="center"><img src="site/assets/kitty.svg" alt="A cat in enormous glasses" width="180"></p>

# The Product Hunt Blockchain (`ph-blockchain`)

**Count the kitties. Check the count.**

An unofficial, MIT-licensed proposal for a public, witnessed log of Product Hunt upvote events, and an open, integer-only scoring function that publishes three numbers per launch: **Raw**, **Clean** and **Kitty**. It is a blockchain in the logo and an [RFC 9162](https://www.rfc-editor.org/info/rfc9162/) transparency log in the spec: no token, no chain per vote.

> "I'm Bubbles. I'm pure. I want to count my kitties. And f*** the cheaters."
> A parody and homage. Original artwork, no show assets, not affiliated with Product Hunt or the show ([brand note](docs/BRAND-SAFETY.md), [trademarks](TRADEMARKS.md)). The landing page has a **Serious mode** toggle that removes the voice and keeps the content. Delete every Bubbles sentence and the proposal still stands.

**Live demo:** [kitties.paulfleury.com](https://kitties.paulfleury.com) runs the real scoring module and verifies a real Merkle ledger in your browser.

**Status:** v1.1, reviewed by five frontier models (see [how it was researched](#how-v11-was-researched)). Reference implementation: zero dependencies, Node 20, 37 tests.

---

## Contents

1. [What this is, and what it is not](#what-this-is-and-what-it-is-not)
2. [The problem, in numbers](#the-problem-in-numbers)
3. [Problems versus solutions](#problems-versus-solutions)
4. [Three leaderboards, four policies](#three-leaderboards-four-policies)
5. [What the simulations show](#what-the-simulations-show)
6. [What the ledger proves, and what it cannot](#what-the-ledger-proves-and-what-it-cannot)
7. [How it works](#how-it-works)
8. [Privacy: two planes, three openness modes](#privacy-two-planes-three-openness-modes)
9. [Who counts as free and open source](#who-counts-as-free-and-open-source)
10. [Attack catalogue](#attack-catalogue)
11. [Objections](#objections)
12. [Precedents](#precedents)
13. [Rollout: shadow mode first](#rollout-shadow-mode-first)
14. [Learn it](#learn-it)
15. [How v1.1 was researched](#how-v11-was-researched)
16. [Repository map](#repository-map)
17. [Run it](#run-it)
18. [References](#references)

---

## What this is, and what it is not

| It is | It is not |
|---|---|
| A public, append-only Merkle log of vote events, with independent witnesses that cosign each checkpoint | A cryptocurrency, a token, or a chain with one transaction per vote |
| An open scoring function that anyone can replay: integer basis points, pinned lookup tables, no floats | A proof that voters are human, honest or uncompensated |
| Three published numbers per launch, so no single opaque rank has to be trusted | A replacement homepage. The credible ask is a 90-day shadow experiment |
| Pseudonymous by default, with identity as an opt-in, revocable layer | A public list of who upvoted what |
| A transparent policy preference for free, open-source, no-upsell products, with a neutral setting one parameter away | A moral claim that open source is better than paid software |

The idea, in one paragraph. Product Hunt's daily rank allocates press, customers and fundraising attention, and nobody outside can recompute it. We propose a public tape of vote events (so editing history is impossible to hide), an open scorer (so the arithmetic is checkable), and a transparency card for every launch (so cohorts and anomalies are visible). On top, a clearly labelled policy gives free, open-source products a flat +1 per credible account, and makes buzzing commercial launches show their cohort mix.

## The problem, in numbers

| Fact | Source |
|---|---|
| A #1 launch lands around a median of 344 final upvotes; #5 around 152 | [Hunted, third-party analysis](https://hunted.space/product-hunt-upvotes-to-rank-1) |
| About 40% of the #1's final votes are in by 4 AM Pacific | [Hunted](https://hunted.space/product-hunt-upvotes-to-rank-1) |
| The day resets at midnight Pacific and vote counts are hidden early in the day | [Hunted launch timeline](https://hunted.space/product-hunt-launch-day-timeline) |
| Product Hunt states rules against manipulation but publishes no audit trail | [Community Guidelines](https://help.producthunt.com/en/articles/3615694-community-guidelines), [fair voting](https://help.producthunt.com/en/articles/11869098-how-does-product-hunt-ensure-fair-voting-and-prevent-spam-or-vote-manipulation) |
| The US FTC rule on fake reviews and fake social-media indicators has applied since 21 October 2024 (16 CFR 465.8) | [LaunchRepo summary](https://launchrepo.dev/guides/product-hunt-launch-services/) |
| The public GraphQL API exposes a `votes` connection on a post, but we could not verify that voter identities are visible to non-owners (SDK docs say they are redacted) | [API reference](https://api-v2-docs.producthunt.com/query/post/), [SDK notes](https://pypi.org/project/producthunt-sdk/) |

Figures are third-party estimates, not Product Hunt data. The scale matters: a few hundred votes decide the day, so a few hundred bought votes matter, and the whole thing is small enough to audit.

## Problems versus solutions

Every row was found by the review or by a test, and is fixed in this repository.

| # | Problem (v0.1 or the status quo) | Solution in v1.1 | Trade-off | Where |
|---|---|---|---|---|
| 1 | Nobody outside can recompute the rank | Public Merkle log, open integer-only scorer, scores stated "as of tree size N" | Private anti-abuse inputs cannot be replayed; auditors fill the gap | [PROTOCOL](docs/PROTOCOL.md) |
| 2 | An operator could show different histories to different people | Witnesses verify each checkpoint extends the last, then cosign (C2SP); clients require k of n; a real split-view run is recorded | Needs independent witnesses and clients that enforce; 2k-n colluders can fork | [PROTOCOL](docs/PROTOCOL.md) |
| 3 | "Anchored on Bitcoin" does not stop rewrites; OpenTimestamps is hours, not minutes | Witnesses are the split-view defence; RFC 3161 plus hourly OTS add time evidence; optional daily L2 root; never per vote | Fewer on-chain headlines | [BLOCKCHAIN-OPTIONS](docs/BLOCKCHAIN-OPTIONS.md) |
| 4 | A stable voter pseudonym plus exact times is a behavioural dossier; "delete the salt" does not fix it | Random vote refs, per-product nullifiers, banded inputs, minute-bucketed time, opt-in identity sidecar | Public cannot recompute account trust from cross-product history | [PRIVACY](docs/PRIVACY.md) |
| 5 | Arbitrary cohort filters single out voters (differencing) | Fixed non-overlapping reports, minimum 100 votes, cells under 20 suppressed, optional seeded DP | Editors lose arbitrary slicing | [PRIVACY](docs/PRIVACY.md) |
| 6 | Flat +1 for FOSS is a sybil surface; "public scrutiny bounds it" was false | Named policy with an admission gate (default), audit signals on every tier, adjudicated zeroing, a simulation of the cost | Honest newcomers are discounted by the gate | [ALGORITHM](docs/ALGORITHM.md) |
| 7 | Honest votes lost weight when others cheated; a rival could flood a launch to depress honest ballots | Weight depends only on own account and own cluster; fraud-confirmed and ineligible ballots excluded first; burst is an audit signal only | Some farms go unpunished until human review | [ALGORITHM](docs/ALGORITHM.md) |
| 8 | "Free and open source" is easy to fake (licence file in the root, closed core, bait and switch) | Four predicates, source and dependency verification, 30-day monitoring, about 180-day covenant, optional bond; latest resolved tier is used | More friction for makers | [CLASSIFICATION](docs/CLASSIFICATION.md) |
| 9 | Floating-point scoring differs across machines | Integer basis points and two pinned tables; a test fails if the scorer calls `Math.*` | Parameters are tables | [ALGORITHM](docs/ALGORITHM.md) |
| 10 | Votes could be dropped or backdated | Receipts with a 60 s deadline, canary votes, monitors, explicit day open and close, `late` flag | A vote dropped before a receipt leaves no trace | [PROTOCOL](docs/PROTOCOL.md) |
| 11 | A public fraud label is an accusation | Private flag, then "weight held", then a reason-coded weight change; appeals restore without a badge; no offender list | Less community shaming | [GOVERNANCE](docs/GOVERNANCE.md) |
| 12 | The outbox poller `WHERE id > last_seen` silently loses late-committing votes | Logical decoding or `FOR UPDATE SKIP LOCKED`; `event_id` makes delivery exactly-once in the log | Log order is not id order | [ARCHITECTURE](docs/ARCHITECTURE.md) |

## Three leaderboards, four policies

A single opaque rank is the thing people distrust, so the scorer publishes three numbers, and the page shows them side by side.

| View | Question | Rule |
|---|---|---|
| **Raw** | What would a plain counter show? | Every active ballot |
| **Clean** | How much credible, independent support is this? | Each eligible ballot weighs its account trust; linked clusters capped at 2.0 total; tier-neutral for every product, FOSS included |
| **Kitty** | Clean plus the openness preference | Tier multipliers (FOSS 1.00, free-closed 0.90, open core 0.80, freemium 0.70, commercial 0.60) and the FOSS policy below |

Recommendation: ship **Clean as the default leaderboard** and **Kitty as a co-equal, labelled tab**. Anti-spam and openness preference are two different decisions, and mixing them lets critics attack both at once.

The original rule was "any upvote on a fully free, open-source, no-upsell product counts +1". That is kept as a policy, but three of the five reviewers showed it is also a sybil surface, so it is one of four published policies:

| Policy | FOSS ballot weight | Use |
|---|---|---|
| `flat` | +1.0000 for every eligible ballot | The original proposal. Needs a gate and adjudication |
| `gated` (default) | +1.0000 if the account is 7+ days old and trust is at least 0.20; otherwise its trust weight; linked clusters capped at 5.0 | Recommended pilot |
| `floor` | `max(0.40, trust)` with a 5.0 cluster cap | Compromise |
| `neutral` | Same as Clean | Control group |

Rules the code enforces, each as a unit test: a ballot's weight depends only on its own account and cluster; fraud-confirmed and ineligible ballots never change anyone else's weight; weights are derived, not stored; the latest resolved tier is used; burst is an audit signal, never a penalty on others; no floating point at runtime. Details and a worked example (trust 0.7249, commercial multiplier 0.6, weight 0.4349) in [ALGORITHM](docs/ALGORITHM.md).

## What the simulations show

Synthetic, seeded and reproducible (`npm run simulate`). The behaviours are assumed, not measured on Product Hunt. Numbers are vote-equivalents.

**Attack lab** (one launch, one attack):

| Scenario | Raw | Clean | Kitty gated | Kitty flat | Kitty floor |
|---|---:|---:|---:|---:|---:|
| Honest commercial, 420 honest | 420 | 288 | 173 | 173 | 173 |
| Honest FOSS, 420 honest | 420 | 288 | 420 | 420 | 288 |
| Commercial + 600 cheap farm accounts | 900 | 219 | 132 | 132 | 132 |
| Commercial + 150 aged bought accounts (300 honest) | 450 | 288 | 173 | 173 | 173 |
| FOSS + 600 cheap farm accounts (150 honest) | 750 | 113 | 160 | **750** | 319 |
| FOSS + 150 aged bought accounts (150 honest) | 300 | 184 | 300 | 300 | 184 |
| FOSS + 250 honest maker-invited newcomers (150 honest) | 400 | 146 | 199 | 400 | 204 |
| Commercial + 250 honest maker-invited newcomers | 400 | 145 | 87 | 87 | 87 |

Read it straight: cheap farms are heavily discounted (900 raw ballots become 219 clean), **aged bought accounts are invisible to every factor** (300 honest plus 150 bought scores 288, as much as 420 honest voters would), flat +1 lets a 600-account farm score 750, and honest newcomers are discounted along with farms.

**A 20-launch Product Hunt day** (honest launches, cheap farms, aged bought votes, maker-invited newcomers, one FOSS sybil worst case):

| View | Top 5 | Fake share of the ballots behind the top 5 |
|---|---|---:|
| Raw | SynapseAI, Beacon CRM, MiniMD, PromptPilot, Kitty.dev | 33% |
| Clean | SynapseAI, PromptPilot, Beacon CRM, OpenLedger, LedgerLite | 23% |
| Kitty gated | OpenLedger, SynapseAI, Kitty.dev, Beacon CRM, PromptPilot | 19% |
| Kitty flat | MiniMD, Kitty.dev, OpenLedger, SynapseAI, Beacon CRM | 31% |
| Kitty floor | SynapseAI, MiniMD, OpenLedger, Kitty.dev, Beacon CRM | 31% |
| Truth (honest votes only) | SynapseAI, PromptPilot, Kitty.dev, Beacon CRM, OpenLedger | n/a |

The FOSS sybil (MiniMD: 120 honest, 450 farm) ranks #1 under flat and #11 under gated. Kitty.dev, a FOSS launch with 250 honest maker-invited newcomers, ranks #10 in Clean and #3 in gated. That trade-off is the whole policy debate, and the landing page lets you move the sliders yourself. Full tables: [`examples/attacks.json`](examples/attacks.json), [`examples/day.json`](examples/day.json). How to evaluate this on real data: [EVALUATION](docs/EVALUATION.md). Economics and equilibrium behaviours: [ECONOMICS](docs/ECONOMICS.md).

## What the ledger proves, and what it cannot

| It proves | It does not prove |
|---|---|
| Product Hunt committed to these events and cannot silently edit or delete them | That an account is one distinct, honest person |
| Nobody was shown a different history than anyone else, if witnesses are independent and clients check | That a `why` reason was truthful or a vote was uncompensated |
| A published score is the correct integer arithmetic over published inputs, as of tree size N | That a classification is correct |
| A voter's receipt was or was not honoured by a deadline | That a vote dropped before a receipt was issued was ever cast |
| | That aged, bought accounts are fake. No cheap signal can tell |

Entries are authored by the operator, not signed by voters. The honest claim today is "a tamper-evident record of Product Hunt's assertions". Per-device signed vote intents are the upgrade. Anyone can verify inclusion, consistency, signatures and the arithmetic of published integer weights; reproducing trust inputs needs private evidence, handled by independent auditors.

## How it works

```
 PRIVATE PLANE (never leaves the database)             PUBLIC PLANE (anyone can mirror)
 ┌────────────────────────────────────┐   outbox      ┌─────────────────────────────────────────┐
 │ votes, accounts, keys, clusters,   │ ───────────►  │ static tile log (RFC 9162, C2SP tiles)   │
 │ review evidence, opt-in identity   │ (banded, no   │  vote.cast, vote.retract, classify, ...  │
 └────────────────────────────────────┘  user id)     │ signed checkpoint ─► 5-of-7 witnesses    │
                                                       │ RFC 3161 + hourly OTS + optional L2 root │
                                                       └─────────────────────────────────────────┘
        open scorer ─► score.checkpoint ─► Raw / Clean / Kitty leaderboards
```

- **Events**: `{v:2, id, ts, type, body}`, canonical JSON, integers only. Leaf = `SHA-256(0x00 || canonical(entry))`; node = `SHA-256(0x01 || l || r)`. No per-entry hash chain (consistency proofs already prove append-only). "Blocks" for explorers are `block.seal` entries. [PROTOCOL](docs/PROTOCOL.md).
- **Checkpoints** are C2SP signed notes (origin, size, base64 root), so existing witnesses can cosign. Time comes from witness cosignature timestamps.
- **Witnesses** verify the log signature and a consistency proof from the last checkpoint they cosigned, and only then cosign. Forks, rollbacks and unknown logs are refused (HTTP 422, 409, 404). With n witnesses and threshold k, it takes 2k-n colluders to fork; 5-of-7 recommended.
- **Anchors**: witnesses every checkpoint, two RFC 3161 timestamps, hourly OpenTimestamps (precision is hours), optional daily L2 root for about $4 a year, never per vote. [BLOCKCHAIN-OPTIONS](docs/BLOCKCHAIN-OPTIONS.md).
- **Tiles**: static immutable files on a CDN; clients compute their own proofs. At 50,000 entries a day: about 5.5 GB a year raw, about $60 to $150 a month. [ARCHITECTURE](docs/ARCHITECTURE.md).
- **Outbox**: logical decoding or `SKIP LOCKED` (never `id > last_seen`), unique `event_id`, fenced single writer, signer that refuses to sign inconsistent state. [`db/001_ledger.sql`](db/001_ledger.sql).
- **Keys**: offline 3-of-5 root, KMS checkpoint key, rotation by size ranges, compromise runbook. [KEYS](docs/KEYS.md).
- **Receipts**: a signed promise of inclusion with a 60-second merge delay, like a Certificate Transparency SCT.

| Option | Cost per year | What goes public | Verdict |
|---|---|---|---|
| Transparency log, witnesses, anchors | about $2k to $10k | Whatever the operator serves | **Recommended** |
| Permissioned BFT | about $20k to $100k | Replicated to every validator | Only for shared write authority |
| Public L2, roots only | under $10 | A 32-byte root | Optional |
| Every vote on-chain | about $0.4M to $3.6M on L2 | Permanent global copy | **No** |

## Privacy: two planes, three openness modes

We could not verify that Product Hunt displays upvoter identities, so the design no longer assumes it.

| Mode | What is public | Status |
|---|---|---|
| **A. Pseudonymous open** | Random vote ref, per-product nullifier, per-product cluster tag, age and trust bands, minute-bucketed time. No handle, no stable cross-product id | **Default, recommended** |
| **B. Opt-in public identity ("Open Hunters")** | A handle bound to chosen votes through a mutable, revocable sidecar outside the log | Available |
| **C. Full open book** | Stable handles, exact times, reasons for everyone | Documented, not recommended: maker pressure, harassment, erasure problems |

- One vote per account per product is publicly enforceable through nullifiers `HMAC(k_user, "nf" || product)`, unlinkable across products. Deleting `k_user` de-links an account's votes.
- Cohort reports are fixed and non-overlapping, never composable. The differencing attack is demonstrated in `test/privacy.test.js`.
- Regulatory anchors we checked: the [EDPB's Guidelines 02/2025](https://www.edpb.europa.eu/documents/guideline/guidelines-022025-on-processing-of-personal-data-through-blockchain_en) (keep personal data off-chain, prefer permissioned designs) and [C-413/23 P EDPS v SRB](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=celex:62023CJ0413) (identifiability depends on the recipient). Lawful basis per purpose, retention schedule, DPIA outline and rights workflow: [PRIVACY](docs/PRIVACY.md). Not legal advice.

## Who counts as free and open source

Four predicates over the product boundary (the artefact, its domain, its repository and any service run by the maker or an affiliate):

1. **OSI-complete**: every file to build and run it is public under an OSI-approved licence (no BSL, SSPL, Elastic, FSL, PolyForm, Commons Clause).
2. **Zero-extraction free**: $0 for everything, forever; no ads, data sale or affiliate injection; optional zero-gate donations are fine.
3. **No funnel**: no managed hosting, paid SSO, dual licence, packaged support, or parent SaaS the launch feeds; 90-day covenant against bait and switch.
4. **Free entry**: usable indefinitely without payment credentials; trials and one-time credits do not count.

All four: `FOSS_PURE`. Open source with a funnel: `OPEN_CORE`. Closed but free without a funnel: `FREE_CLOSED`. Free entry with upsell: `FREEMIUM`. Otherwise `COMMERCIAL`. Twenty-eight edge cases with rulings (Sentry, MongoDB, GitLab, Supabase, BYOK CLIs, "free during beta", one-time credits) are in [CLASSIFICATION](docs/CLASSIFICATION.md). One false label can upgrade hundreds of honest votes, so classification is the thing most worth defending.

## Attack catalogue

Eighteen attacks, each with a detection signal, a benign look-alike, what the scorer does, and what it cannot do, in [THREAT-MODEL](docs/THREAT-MODEL.md). Highlights:

| Attack | Result in v1.1 |
|---|---|
| Disposable-account farm | Discounted on paid launches; gated on FOSS |
| Aged-account resale | **Not detectable.** Age is what is being bought |
| Slow-burn farming | Inputs are purchasable; needs repeated-convergence review |
| Voting pod, upvote exchange | Cluster cap plus campaign-graph human review |
| Customer bribery | Private reporting; public identities would give the briber receipts, hence mode A |
| Maker-invited cohort | Usually not fraud; the page shows the cost to honest newcomers |
| Rival flooding | Cannot reduce honest weights any more (tested) |
| False pure-FOSS claim | Bound to a release; covenant; fast-track freeze |
| Operator split view | Witnesses refuse it (tested, recorded) |
| Operator omission or backdating | Receipts, canaries, `day.close`, `late` flag |

## Objections

Twenty objections from product, trust and safety, founders, open-source maintainers, press, lawyers and security engineers, with honest answers and what changed, in [OBJECTIONS](docs/OBJECTIONS.md). The strongest three: Product Hunt will read the multipliers as a subsidy and a hostile fork of the ranking (so the pitch leads with the log and ships multipliers off); a ledger cannot prove completeness without a relying party that refuses non-conforming data (so receipts, canaries and monitors); the word "blockchain" will be the headline and will be wrong (so the first screen says "transparency log"). Where the reviewers disagreed with each other, and what we chose, is in the same file.

## Precedents

What transferred and what did not, in [PRECEDENTS](docs/PRECEDENTS.md): Certificate Transparency (the only precedent that justifies the Merkle design, and it worked because Chrome could refuse certificates), [Sigstore Rekor v2](https://blog.sigstore.dev/rekor-v2-ga/) (tile-backed engineering reference), C2SP witnessing, key transparency, Reddit's public formula and vote fuzzing, X's 2023 algorithm release (a cautionary tale), Community Notes (an open ranker that runs), Hacker News, Wikipedia (verifiable actions, not identities), Amazon and Steam review purges, and the FTC rule. Academic Sybil defences ([SybilRank, NSDI 2012](https://www.usenix.org/conference/nsdi12/technical-sessions/presentation/cao)) depend on graph structure that a purchased veteran account already sits inside.

## Rollout: shadow mode first

1. **Shadow mode, no permission needed** ([SHADOW-MODE](docs/SHADOW-MODE.md)): a public-data proxy ranking, with every missing field marked unobserved, and a gap list. No logged-in collection, no ToS-breaking collector, never the word "fraud" about a real maker.
2. **Counsel and DPIA** before any identity link.
3. **Read-only pilot** on one historical day.
4. **Dual-write** with no ranking change.
5. **Clean and Kitty tabs** with appeals.
6. **Bounty and independent audit.**

The pitch, a 30-second and 2-minute version, a one-pager and fifteen lines of board-room copy: [PITCH](docs/PITCH.md). The ask is a named owner in trust and safety, a read-only export, and a 60-minute counsel review. Kill criteria: [FAILURE-MODES](docs/FAILURE-MODES.md). Roadmap: [ROADMAP](docs/ROADMAP.md).

## Learn it

[LEARNING](docs/LEARNING.md) has a five-level learning path, six diagrams, a 40-term glossary, twelve myths versus reality, thirty questions, five analogies and eight exercises. `npm run lab` executes the exercises: tamper with a ledger and watch the root change, verify a four-leaf proof by hand, run a split-view attack against three witnesses, break a cohort report and repair it, and forge a sybil attack under each policy. The landing page renders the same content.

## How v1.1 was researched

Five frontier models, each given a different assignment and the same 28 KB brief, via OpenRouter. We fact-checked what could be checked, and rewrote code where a defect could be proven by a test.

| Model | Assignment | Main contribution |
|---|---|---|
| Claude Fable 5.2 | Protocol and operations | Tile log, C2SP and witness corrections, anchoring corrections, outbox ordering bug, keys, privacy-preserving verification, vectors |
| GPT 6.2 Astra | Threats, economics, evaluation | 18-attack catalogue, "honest votes never lose weight" counterexample, evaluation plan |
| Gemini 4 Carbon | Classification and mechanism design | Four predicates, edge cases, Goodhart and Campbell analysis, tier-at-cast bug, domain-verification bug |
| Grok 4.7 | Adversary | Twenty objections, precedents, shadow mode, pitch, tone and trademark risk |
| Kimi K3.1 Pro | Privacy, law, education | Lawful bases, retention, DPIA, cohort-report policy, the learning pack |

All five agreed on the biggest findings: flat +1 is a sybil surface, a stable pseudonym is a dossier, anchoring does not prevent split views, and the simulation was too kind to the algorithm. They did not run the code, they share training biases, and some outputs were truncated by a gateway time limit. Raw outputs are in [`research/`](research/) with a disclaimer; the methodology, the agreements and disagreements, what we independently verified and what we could not are in [RESEARCH](docs/RESEARCH.md).

Dropped from v0.1: the per-entry hash chain, public per-account trust and tests, stored weight at cast time, launch-wide burst damping, arbitrary cohort filters, and the claim that upvoter lists are already visible. Added: C2SP checkpoints, a witness simulator, receipts, exactly-once ids, nullifiers, integer scoring with pinned tables, three views and four policies, cluster caps, audit signals, fixed cohort reports, honest simulations and reproducible vectors. Tests went from 17 to 37.

## Repository map

```
src/            canonical.js merkle.js ledger.js note.js witness.js privacy.js
                algorithm.js algorithm.config.js tables.js synth.js reports.js
test/           ledger, witness, algorithm, privacy tests; vectors.json (byte-reproducible)
scripts/        verify.js simulate.js lab.js make-sample.js gen-tables.js gen-vectors.js gen-splitview.js build-site.js
                i18n.js (string extraction and checks) translate-site.py (OpenRouter) make-cursors.js
db/001_ledger.sql   PostgreSQL migration sketch (two planes, nullifiers, outbox)
api/openapi.yaml    public read API over the tiles
docs/           PROPOSAL PROTOCOL ALGORITHM ARCHITECTURE BLOCKCHAIN-OPTIONS THREAT-MODEL PRIVACY CLASSIFICATION
                ECONOMICS OBJECTIONS PRECEDENTS SHADOW-MODE EVALUATION KEYS PITCH FAILURE-MODES BRAND-SAFETY
                GOVERNANCE ROADMAP LEARNING RESEARCH
research/       raw model reviews (AI-generated, partly unverified)
examples/       sample ledger with witness cosignatures, proofs, attack lab, day simulation, split view
site/           the landing page (static; uses the real scorer from site/lib)
i18n/           en.json (source strings) and fr.json (French pack, keyed by a hash of the English text)
```

## Run it

```bash
git clone https://github.com/paulfxyz/ph-blockchain && cd ph-blockchain
npm test            # 37 tests: log, witnesses, scorer, privacy, vectors
npm run verify      # independently verify the sample ledger and the witness policy
npm run simulate    # attack lab and 20-launch day (seeded, reproducible)
npm run lab         # the executable learning exercises
npm run build:site  # copy the scorer into site/lib, regenerate learning data and copy language packs
```

Node 20 or newer, no dependencies. To serve the landing page: `cd site && python3 -m http.server`.

## The landing page

- **Menu.** The top bar is the logo and one button. The button opens a full-window menu: all 15 sections with a hover preview, a search (`/`), a language switch, the Fun and Serious voices, the main calls to action and a copy-link button. Esc closes it.
- **Languages.** English and French. `?lang=fr` forces one, otherwise the browser language decides. Adding a language means adding one file in `i18n/`.
- **Serious mode.** `?serious` (or the menu) removes the Bubbles voice, the paw cursor and the motion effects. The content stays.
- **Cursor and motion.** A kitty-paw cursor and a short paw-print trail on fine pointers only. Reduced-motion users get fades and no movement.

Cache busting: `npm run build:site` stamps every stylesheet, script, module import and data fetch with `?v=<content hash>`. The page HTML itself has no stamp, so on a host with a page cache (SiteGround for example) flush that cache after each deploy.

Translating the page: `npm run i18n` extracts the English strings to `i18n/en.json`. Then `python3 scripts/translate-site.py fr` sends only missing strings to OpenRouter (the inference is billed to your OpenRouter account), and `--review` asks a second model to proofread. `npm run i18n:check` verifies that tags, placeholders, URLs, numbers and code spans survive translation. An edited English string falls back to English until it is translated again. The repository documents under `docs/` stay in English.

## References

Verified (opened and read while writing v1.1):

- [EDPB Guidelines 02/2025 on processing of personal data through blockchain technologies](https://www.edpb.europa.eu/documents/guideline/guidelines-022025-on-processing-of-personal-data-through-blockchain_en)
- [CJEU C-413/23 P, EDPS v SRB, 4 September 2025](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=celex:62023CJ0413)
- [RFC 9162, Certificate Transparency Version 2.0](https://www.rfc-editor.org/info/rfc9162/)
- [C2SP specifications](https://github.com/C2SP/C2SP): signed-note, tlog-checkpoint, tlog-cosignature, tlog-witness, tlog-tiles
- [Sigstore Rekor v2 GA](https://blog.sigstore.dev/rekor-v2-ga/)
- [SybilRank, NSDI 2012](https://www.usenix.org/conference/nsdi12/technical-sessions/presentation/cao)
- Product Hunt: [Community Guidelines](https://help.producthunt.com/en/articles/3615694-community-guidelines), [fair voting](https://help.producthunt.com/en/articles/11869098-how-does-product-hunt-ensure-fair-voting-and-prevent-spam-or-vote-manipulation), [API v2](https://api.producthunt.com/v2/docs)
- Third-party Product Hunt data: [Hunted: upvotes to rank 1](https://hunted.space/product-hunt-upvotes-to-rank-1), [Hunted: launch day timeline](https://hunted.space/product-hunt-launch-day-timeline), [LaunchRepo on the FTC rule](https://launchrepo.dev/guides/product-hunt-launch-services/)

Cited by the reviewers and **not independently verified**: dates of Product Hunt's historical anti-gaming changes; the scope of Estonian KSI deployments; current witness operator rosters; market prices of purchased votes; fee estimates (orders of magnitude only); the exact rightsholder of the TV show.

## Licence and affiliation

MIT. See [LICENSE](LICENSE), [CONTRIBUTING](CONTRIBUTING.md) and [TRADEMARKS](TRADEMARKS.md). Unofficial; not affiliated with, endorsed by or sponsored by Product Hunt. Simulations are synthetic and are not claims about any real maker.
