# How v1.1 was researched

Version 1.1 is the result of a structured review of the v0.1 proposal by five frontier models, accessed through OpenRouter, followed by a fact-check of the claims that could be checked and a rewrite of the code and docs. The raw outputs are in [`research/`](../research/) so anyone can audit what each model said. They are AI-generated, partly truncated, and partly unverified; treat them as review comments, not sources.

## Method

1. A 28 KB brief was assembled from the v0.1 repository (protocol, algorithm, config, architecture, threat model, simulation, README) and sent to each model with a different assignment, so the reviews would complement rather than echo each other.
2. Each model was asked for problems versus fixes versus trade-offs, concrete numbers where possible, explicit marking of anything it could not verify, and the strongest objections to its own recommendations.
3. Gateway responses are cut at about 100 seconds, so large assignments were split into short calls and some outputs are truncated (`*.partial*.md`). Where a section was cut off we say so in the docs (for example, the classification edge cases beyond row 14).
4. Claims with legal, factual or standards consequences were fact-checked against primary or authoritative sources (below). Unverified claims were removed or labelled.
5. Code was changed where a reviewer found a defect that could be demonstrated with a test.

| Model (OpenRouter id) | Assignment | Main contribution |
|---|---|---|
| Claude Fable 5.2 (`anthropic/claude-fable-5.2`) | Protocol and operations | Tile log design and sizing, C2SP checkpoint and witness protocol, anchoring corrections, sequencer and outbox ordering, key management, privacy-preserving verification, test vectors |
| GPT 6.2 Astra (`openai/gpt-6.2-astra`) | Threat model, economics, evaluation | 18-attack catalogue, price-the-swing economics, "honest votes never lose weight" counterexample, three-numbers redesign, evaluation plan |
| Gemini 4 Carbon (`google/gemini-4-carbon`) | Classification and mechanism design | Four predicates and decision tree, edge cases, Goodhart and Campbell analysis, equilibrium behaviours, tierAtCast bug, domain-verification bug, governance |
| Grok 4.7 (`x-ai/grok-4.7`) | Adversarial reviewer | Twenty objections, precedents, shadow mode without permission, pitch, tone and trademark calibration, kill criteria |
| Kimi K3.1 Pro (`moonshotai/kimi-k3.1-pro`) | Privacy, law and education | Lawful-basis table, retention, DPIA, re-identification, cohort-report policy, glossary, myths, FAQ, exercises |

## Where the models agreed

| Finding | Raised by |
|---|---|
| Flat +1 for FOSS is a sybil surface; "public scrutiny bounds it" is false | All five |
| The "no new personal data" claim is wrong; a stable pseudonym plus exact timestamps plus reasons is a dossier | Fable, Kimi, Grok, GPT |
| Anchoring does not prevent split views; only witnesses do. OpenTimestamps precision is hours | Fable, Grok, Kimi |
| Arbitrary cohort filters allow differencing attacks | Fable, Kimi, Grok |
| Stored per-vote weight and `tierAtCast` are conceptually wrong | GPT, Gemini |
| Honest ballots lose weight when fraud-confirmed accounts join their cluster | GPT, Kimi |
| Launch-wide burst damping enables rival sabotage | Gemini, GPT |
| `Math.exp` makes scores non-reproducible across engines | Fable, GPT |
| `d_cluster(50)` is 0.2402, not 0.27; `ageHalfLifeDays` is a time constant | Kimi |
| Domain verification above phone verification is gameable | Gemini |
| The simulation is cartoonish: it only has fresh bots, never aged bought accounts | GPT, Grok |

## Where they disagreed, and what we chose

See the table at the end of [OBJECTIONS.md](OBJECTIONS.md). In short: we kept Paul's FOSS +1 as a named policy with a gate rather than deleting it; we made pseudonymous-open the default while documenting full-public identity as a mode; we publish the arithmetic and delay live detector thresholds; we keep the L2 root registry optional; and we kept the Bubbles theme with original art plus a serious mode.

## What we verified independently

| Claim | Source |
|---|---|
| EDPB Guidelines 02/2025 on blockchain processing: keep personal data off-chain; erasure of off-chain data may only prevent future identification; permissioned preferred. Adopted 8 April 2025; final version 2.0 adopted July 2026 | [EDPB](https://www.edpb.europa.eu/documents/guideline/guidelines-022025-on-processing-of-personal-data-through-blockchain_en) |
| CJEU C-413/23 P, EDPS v SRB, 4 September 2025: pseudonymised data are not necessarily personal data for every recipient | [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=celex:62023CJ0413) |
| RFC 9162 (Certificate Transparency 2.0, Experimental, December 2021, obsoletes RFC 6962) | [RFC Editor](https://www.rfc-editor.org/info/rfc9162/) |
| C2SP specifications for signed notes, tlog-checkpoint, tlog-cosignature, tlog-witness | [C2SP](https://github.com/C2SP/C2SP) |
| Sigstore Rekor v2 is tile-backed on Trillian-Tessera | [Sigstore](https://blog.sigstore.dev/rekor-v2-ga/) |
| SybilRank, NSDI 2012 | [USENIX](https://www.usenix.org/conference/nsdi12/technical-sessions/presentation/cao) |
| Product Hunt rules on voting and manipulation | [Community Guidelines](https://help.producthunt.com/en/articles/3615694-community-guidelines), [fair voting](https://help.producthunt.com/en/articles/11869098-how-does-product-hunt-ensure-fair-voting-and-prevent-spam-or-vote-manipulation) |
| Product Hunt API v2 (GraphQL), vote connection on a post | [API reference](https://api-v2-docs.producthunt.com/query/post/), [docs](https://api.producthunt.com/v2/docs) |
| Product Hunt day resets at midnight Pacific; vote counts hidden for the first hours | [Hunted timeline](https://hunted.space/product-hunt-launch-day-timeline) |
| Rank-1 launches around a few hundred final upvotes (third-party analysis) | [Hunted](https://hunted.space/product-hunt-upvotes-to-rank-1) |

Could not verify, and therefore not claimed: that Product Hunt shows upvoter identities publicly; exact dates of Product Hunt's historical anti-gaming changes; any real Product Hunt vote data; the exact rightsholder of the TV show; the exact scope of Estonian KSI deployments; current witness operator rosters; market prices of purchased votes. Cost and fee figures are orders of magnitude from the reviews.

## What changed because of the review

Code: no hash chain in leaves, event ids and exactly-once, per-product nullifiers, random vote refs, receipts, C2SP checkpoints, a witness simulator, integer-only scorer with pinned tables, three views, four FOSS policies, cluster caps, audit signals, fixed cohort reports, honest simulations, reproducible vectors, a lab script. Tests grew from 17 to 37 (`npm test`).

Docs: new [LEARNING](LEARNING.md), [CLASSIFICATION](CLASSIFICATION.md), [ECONOMICS](ECONOMICS.md), [PRIVACY](PRIVACY.md), [OBJECTIONS](OBJECTIONS.md), [PRECEDENTS](PRECEDENTS.md), [SHADOW-MODE](SHADOW-MODE.md), [EVALUATION](EVALUATION.md), [KEYS](KEYS.md), [PITCH](PITCH.md), [FAILURE-MODES](FAILURE-MODES.md), [BRAND-SAFETY](BRAND-SAFETY.md); rewritten PROTOCOL, ALGORITHM, ARCHITECTURE, BLOCKCHAIN-OPTIONS, THREAT-MODEL, GOVERNANCE, ROADMAP, PROPOSAL.

## Limits of this review

Five models reading one brief share training biases and can agree on a wrong thing. They did not run the code. None of them had Product Hunt's data. We treated model output as hypotheses and kept only what a test, a source, or a coherent argument supported. The right next review is human: a transparency-log engineer, a data protection lawyer, a trust-and-safety practitioner, and a Product Hunt insider.
