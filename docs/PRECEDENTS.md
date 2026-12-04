# Precedents: what transferred and what did not

The proposal combines three different bets: publish the formula, publish the inputs, make history append-only. Only the third has a mature adoption path. Verified facts are linked; items we could not verify are marked.

| Precedent | What worked | What failed | Lesson here |
|---|---|---|---|
| Certificate Transparency (RFC 6962, 2013; [RFC 9162](https://www.rfc-editor.org/info/rfc9162/), 2021, Experimental) | Browsers, not CAs, created demand. Logs were useless until a relying party refused certificates without a signed timestamp | Early logs were operator-trusted; split views were a known gap, later closed by witness work (C2SP) | The only precedent that justifies the Merkle design. Adoption order: monitor, then require, then reject. A log with no relying party is a hobby log |
| Sigstore Rekor v2 ([blog](https://blog.sigstore.dev/rekor-v2-ga/)) | Tile-backed log on Trillian-Tessera; clients compute proofs | Does not rank humans; privacy story does not transfer | Engineering reference for tiles and signed notes, not a governance analogy |
| C2SP tlog-witness, tlog-cosignature | Witness cosigning replaces undeployed CT client gossip | Roster of witnesses is small | Use the standard so existing witnesses can cosign |
| Go checksum database, Sigsum | Production witnessed logs | Domain-specific | Same stack, different payload |
| Key transparency (CONIKS, WhatsApp KT) | Append-only directory under a real privacy constraint | Years from paper to product; users do not check proofs, clients enforce | If you bind identity, bind a key commitment, not a behavioural dossier |
| Reddit hot ranking and vote fuzzing | A public formula taught a generation how ranking works; fuzzing blunts exact-count farming | Formula transparency did not stop brigades | Publish the arithmetic but keep a private residual; say it exists |
| X/Twitter recommendation code, 2023 | A real dump gave everyone a shared artefact | Not the serving system; no commitment that production matched the repo | Open-sourcing without a signed config hash and consistency proof repeats the failure; `algo.publish` fixes it |
| Community Notes | An open ranker that runs; bridging objective is legible | Open code did not force platform neutrality; low coverage | Steal the bridging idea; do not claim open code equals open power |
| Hacker News | Norms, a named moderator, visible dead and flag states | Vote graph not public; ring detection stays inside | Cultural cousin, not a technical one |
| Wikipedia | Verifiable actions (diffs, logs), not identities; CheckUser restricted | Paid-editing scandals not solved by transparency | Closest social precedent for an append-only log; the worst for publishing voter identity |
| Amazon review purges, Steam review-bomb handling, FTC fake-review rule | Platforms already purge coordinated votes; the FTC rule has applied since October 2024 | Purges without a log look like censorship | Frame as the missing audit trail for a purge the industry already does |
| Estonia and Guardtime KSI | Periodic anchoring is cheap and detects rewrite | Marketing oversold it as the "blockchain that runs the country" (exact scope unverified) | OpenTimestamps is the honest version; do not repeat the oversell |
| Product Hunt's own anti-gaming policy | Solicitation and rings are policed by policy ([Community Guidelines](https://help.producthunt.com/en/articles/3615694-community-guidelines), [fair voting](https://help.producthunt.com/en/articles/11869098-how-does-product-hunt-ensure-fair-voting-and-prevent-spam-or-vote-manipulation)) | Changes are quiet; no public audit trail | Ask for the audit log of actions they already take, not for them to adopt our multipliers |

Academic background on Sybil defences: SybilGuard (2006), SybilLimit (2008), [SybilRank](https://www.usenix.org/conference/nsdi12/technical-sessions/presentation/cao) (NSDI 2012) and SumUp (NSDI 2009) depend on structure separating honest from adversarial regions; a purchased veteran account already sits on the trusted side, which is why graph reputation is helpful but not decisive here.

Where the political story differs: CT succeeded because Chrome could refuse certificates. Nobody can refuse a Product Hunt homepage. The credible path is parallel artifacts, as Community Notes did, plus a relying party such as journalists, browser extensions and editors.
