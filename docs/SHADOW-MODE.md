# Shadow mode: prove it without anyone's permission

Goal: show that a public, reproducible re-rank changes who looks like the winner, using only data a stranger can already see, without building a voter-surveillance product or a terms-of-service-breaking collector.

## What you may compute (public, no login)

Launch slug, title, tagline, maker handle, topics, comment count, displayed vote total, launch day, outbound URL; the product's own site (pricing, "upgrade", "book a demo"); the licence file in the linked repository (GitHub API plus an SPDX scan). Product Hunt's public GraphQL API v2 is documented ([API docs](https://api.producthunt.com/v2/docs)) and exposes vote `createdAt` timestamps on a post, which would let you study arrival curves; we could not verify that upvoter identities are exposed to non-owners, and SDK docs say they are redacted, so the plan assumes they are not.

Not available, and do not collect: voter lists behind a login; IPs, device ids or cluster fingerprints; anything a logged-in extension can see only because the user is logged in, if the plan is to upload it.

## The proxy score, named honestly

```
proxy(product) = displayed_votes x openness_multiplier(tier) x (optional, default 1.0) comment_substantiveness
label every row: "NOT a voter-weighted Kitty Count. The voter graph is private."
```

| Launch (public) | PH votes shown | Tier evidence | Multiplier | Proxy | Rank change |
|---|---:|---|---:|---:|---|
| MIT CLI, no pricing page, licence hash matches | 180 | FOSS_PURE candidate | 1.0 | 180 | up |
| Same votes, "Start free / $49/mo" on the homepage | 180 | FREEMIUM | 0.7 | 126 | down |
| 900 shown votes, pricing page, no repository | 900 | COMMERCIAL | 0.6 | 540 | may still win. Say so. |

If commercial launches still win on the proxy, publish that. A leaderboard that only flatters FOSS is a pamphlet.

## Architecture: two processes and one static site

1. Collector: daily, one IP, modest rate, identifies its user agent, honours robots.txt; stores raw HTML hashes; creates no accounts to "see more upvoters".
2. Classifier: GitHub licence and the maker's own homepage; evidence bundle with URL, fetch time, content hash, extracted SPDX, pricing-page hash. Disputes are GitHub issues.
3. Board: static JSON and HTML; every score links to its evidence; `npm run rank && diff` reproduces it.
4. Optional extension (week 2): runs locally on pages the user already opened, injects the proxy card and a "what we cannot see" panel; default is no network upload.

## Legal and platform hygiene (not legal advice)

- Product Hunt's terms of service likely restrict automated collection and derivative products; quote the live clause after reading it. Breach of contract is a risk even where computer-misuse law is not. The 2019 hiQ v. LinkedIn line is US-only, fact-specific and is not a permission slip.
- Do not create accounts to get around a login wall, rotate IPs, or ignore rate limits.
- Facts such as vote totals are safer than copying taglines, logos and comment bodies. Store hashes and links. An EU database right can cover substantial extraction, so a daily top-N for commentary is easier to defend than a full clone.
- Trademark: use nominative language ("unofficial commentary on public Product Hunt rankings"), never the Product Hunt logo, never a domain implying affiliation.
- Defamation: "sybil", "fraud" and "bought votes" are accusations. The proxy must never say them. Say "tier: commercial, multiplier 0.6, voter graph unavailable". The synthetic simulation tables are labelled synthetic and must never be captions on a real maker.
- Extension store policies ban surprising data collection; local-only is the compliant design.

Hard stop: if the only way to "prove" rings is to collect logged-in voter lists, do not do it. Publish the gap. The gap is the finding: the number that allocates attention is not publicly auditable.

## Two-week plan

| Day | Ship | Done when |
|---|---|---|
| 1 to 2 | Frozen `launches.json` schema: source URL, fetch hash, displayed votes, outbound URL | One historical day checked in |
| 3 to 4 | Licence and pricing classifier with `unknown` as a first-class tier | 30 launches hand-labelled; precision and recall printed |
| 5 to 6 | Proxy ranker; Spearman correlation against the displayed order | 14 days of tables, including days where order barely moves |
| 7 | Evidence pages | Every FOSS_PURE row has evidence or it is not FOSS_PURE |
| 8 to 9 | Methodology and "what this is not" | A hostile reader can find the caveats without scrolling past the joke |
| 10 to 11 | Daily GitHub Action, raw HTML hashes, `npm test` on the formula | A stranger reclones and matches scores |
| 12 to 14 | Optional local-only extension; outreach per [PITCH.md](PITCH.md) | Disagreement report ready |
