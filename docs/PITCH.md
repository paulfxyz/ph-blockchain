# How to pitch it

Do not open with Product Hunt leadership, a token or a character. Open with a public artefact that makes the status quo look sloppy. The ask is not "replace your ranking". The ask is "let a shadow score sit next to yours for 90 days, computed only from data you already show or choose to export".

## Sequence

1. Weeks 0 to 2: ship a third-party shadow leaderboard that uses only what a logged-out visitor can see ([SHADOW-MODE.md](SHADOW-MODE.md)). Label every missing field `unobserved`. Publish the gap list.
2. Weeks 2 to 4: send the mirror, not the manifesto, to two journalists who cover launch-day vote rings, five indie makers who lost a day to a suspicious #1, and one Product Hunt trust-and-safety engineer via a mutual. Journalists create the question, makers create the constituency, trust and safety is the only internal buyer who already feels the pain.
3. Weeks 4 to 8: a one-page memo to the head of product and general counsel together (never split them). The only request: a read-only daily export or a public tile feed, and permission to display "unofficial" beside the official count. No ranking change. No FOSS multiplier in the Product Hunt-facing experiment.
4. Only after a written "we looked" or 30 days of public non-response: publish the disagreement report (official order versus public-data score) and offer the ledger spec as an MIT reference implementation, not a fork of their product.

Who not to approach first: nostalgia posts, crypto Twitter, or a Product Hunt launch of "The Product Hunt Blockchain". That last one is how this dies in the replies.

## 30 seconds

"Product Hunt's daily ranking is a number nobody outside can recompute. We are not asking you to adopt our weights. We built a shadow score from public data only, with every missing field marked unknown. The useful part is an append-only log and a transparency card: who is in the cohort, how fresh the accounts are, and whether today's order holds when you hide accounts under seven days old. If the two rankings agree you have a free audit. If they do not, you have a story either way. No token, no chain per vote, one Merkle root every few seconds, witnessed by people who are not us."

## Two minutes

Launch day is an attention market with no tape. Makers, journalists and your own editors cannot show a third party which accounts moved a product, when the votes landed, or whether a retraction happened. That is an integrity problem, not a crypto problem.

We split it into two products so you can buy the first and refuse the second. Product A is a transparency log: append-only events, RFC 9162 inclusion and consistency proofs, witness cosignatures, timestamp anchors; the same family as Certificate Transparency and Sigstore Rekor. Voter identities stay off the public log. You can run it without changing a single rank.

Product B is the Kitty Count, an open weighting function. It is opinionated and you should argue with it: a fully free, open-source, no-upsell product gets a flat +1 for credible accounts, and commercial votes are discounted by account history and cluster. That is a policy, not a law of nature, and the experiment should ship with it off so we are testing observability, not ideology.

What we want from you in 90 days: shadow mode, both numbers on a page, a public disagreement report, and a witness who is not you. What we will not do: put votes on a public chain, issue a coin, or accuse an account in public without a reviewed state. If counsel says per-vote public identity is unlawful, the fallback is already the default: pseudonyms plus cohort aggregates. The proofs still work.

## One page

Title: A public tape for Product Hunt votes. Ranking policy sold separately.

| Flag | What ships | What does not change |
|---|---|---|
| Ledger | Outbox in the vote transaction, sequencer, static tiles | The live rank |
| Witnesses | Three to five external cosigners on every checkpoint | Who may vote |
| Card | Cohort mix, fresh share, cluster reasons, for every tier | Sort order |
| Shadow score | Clean (tier-neutral) and Kitty views, multipliers off | The official winner |

90-day success: (1) a third party reproduces yesterday's shadow score from tiles alone; (2) a witnessed checkpoint predates a disputed launch; (3) editors use one cohort report on three disputed days and publish whether the winner moved; (4) zero public fraud labels without an appeal path; (5) counsel signs off the data flow: no raw IP on the log, mutable identity sidecar, anchors receive only a root. Ask: a named owner in trust and safety, a sandbox export or permission to mirror public pages within robots and terms, and a 60-minute review with counsel before any identity link is published. We will kill or narrow the project if that review says no. What Product Hunt keeps: the brand, the vote button, the official rank, the right to set the multipliers. We keep MIT code and the right to publish disagreement from public data.

## Fifteen lines of copy that survive a board room

1. Count every kitty. Check the count.
2. A public tape for launch-day votes.
3. Not a coin. Not a chain per vote. A log anyone can audit.
4. Show your work: the arithmetic is public.
5. Tamper-evident, not truth-proving. We say which is which.
6. Free and open source gets a bonus, because we say so, in public.
7. Two numbers, side by side: clean and kitty.
8. Maker-invited newcomers are not cheaters. The page shows that cost.
9. Witnessed by people who are not us.
10. One config line to turn our opinion off.
11. We can be wrong. The bounty is open.
12. Pseudonymous by default, identity only if you opt in.
13. Appeals are part of the protocol.
14. MIT licensed, so a rival can fork us. That is the point.
15. Unofficial. Not affiliated with Product Hunt.

## Tone: Bubbles is a seasoning, not the spec

The parody helps in three places: the name of the score (Kitty Count), a short parable, and social posts aimed at makers. It sinks everywhere else: leadership, counsel and security engineers will read a TV-show bit as "this team cannot be put in front of the board", and journalists will quote the joke and bury the Merkle proof. Keep the voice out of `PROTOCOL.md`, the threat model, the legal one-pager and any email to Product Hunt. Default voice for everything structural: a Certificate Transparency engineer. The landing page has a "serious mode" toggle for exactly that reason. The protocol must still make sense after you delete every Bubbles sentence ([BRAND-SAFETY.md](BRAND-SAFETY.md)).
