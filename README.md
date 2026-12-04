<p align="center"><img src="site/assets/kitty.svg" width="220" alt="A kitten in very thick glasses"></p>

<h1 align="center">The Product Hunt Blockchain</h1>
<p align="center"><b>ph-blockchain</b> · a public, verifiable upvote ledger and an open ranking algorithm<br>
<i>"I'm Bubbles. I'm pure. I want to count my kitties. F*** the cheaters."</i></p>

<p align="center">MIT · unofficial proposal · zero-dependency reference code · <code>npm test</code> is green</p>

---

> **Unofficial.** This is an independent, open-source proposal addressed to the Product Hunt team. It is not affiliated with or endorsed by Product Hunt. The Bubbles/kitties theme is an affectionate parody of a Canadian mockumentary; all art here is original. No kitties were harmed. A few were counted.

## The joke, and the very serious point

Bubbles loves his kitties and counts every one of them. Nobody gets to sneak a fake kitty into the shed. We want the same for upvotes.

Every Product Hunt launch day, a number decides what gets attention. Today that number is a black box: you cannot see **who** voted, **when**, **why**, or whether the account was real. Honest makers, free tools and open-source projects compete against launches buzzing with purchased or coordinated votes, and nobody outside can prove it either way.

This repo proposes, with working code:

1. **A public upvote ledger**: every upvote, retraction, account health snapshot and product classification is an entry in an append-only, hash-chained Merkle log that anyone can verify offline, witnessed by third parties and timestamped on Bitcoin.
2. **Open cohorts**: editors and users filter by account age, verification level, trust band, reason, source, and so on, over public data.
3. **The Kitty Count**: an upvote algorithm based on account history and anti-spam signals, which **gives every upvote on a fully free, open-source, no-upsell product a flat +1 with no cap and no discount**, while making commercial launches show their work through a public transparency card.

## What is in the box

| path | what |
|---|---|
| [`docs/PROPOSAL.md`](docs/PROPOSAL.md) | The pitch to the Product Hunt team: problem, solution, asks |
| [`docs/PROTOCOL.md`](docs/PROTOCOL.md) | Ledger spec: entries, events, checkpoints, proofs |
| [`docs/BLOCKCHAIN-OPTIONS.md`](docs/BLOCKCHAIN-OPTIONS.md) | Transparency log vs BFT chain vs L2 vs "every vote on-chain" |
| [`docs/ALGORITHM.md`](docs/ALGORITHM.md) | Kitty Count formula, trust factors, FOSS verification, weaknesses |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | How to adapt PH's product and database, rollout safety |
| [`docs/THREAT-MODEL.md`](docs/THREAT-MODEL.md) | Attackers, privacy, GDPR and crypto-shredding |
| [`docs/GOVERNANCE.md`](docs/GOVERNANCE.md) · [`docs/ROADMAP.md`](docs/ROADMAP.md) | Who decides, and the phased plan |
| [`src/`](src) | Ledger, RFC 6962 Merkle proofs, scoring (pure JS, no deps) |
| [`db/001_ledger.sql`](db/001_ledger.sql) | PostgreSQL migration: outbox, attestations, classification |
| [`api/openapi.yaml`](api/openapi.yaml) | Public read API with cohort filters |
| [`site/`](site) | The landing page (static, deploys anywhere) |

## Try it

```bash
git clone https://github.com/paulfxyz/ph-blockchain && cd ph-blockchain
npm test                 # 13 tests: tamper detection, inclusion/consistency proofs, algorithm properties
npm run verify           # verify the sample ledger offline
npm run simulate         # honest vs sybil launches, FOSS vs commercial
```

## The Kitty Count in one screen

```
fraud-confirmed account                → 0         (every tier, public, appealable)
FOSS_PURE product (free+OSI+no upsell) → +1        (every upvote, no cap, no discount)
anything else                          → m_tier × Trust(account) × d_burst × d_cluster   (each ≤ 1)
```

A commercial vote can never outweigh a FOSS vote. The simulation shows 600 sybil upvotes adding about two points to a paid launch, while 420 honest votes on a free open-source tool score exactly 420. Read the caveats in [`docs/ALGORITHM.md`](docs/ALGORITHM.md#known-weaknesses-we-would-rather-say-it-ourselves); honest commercial products are discounted by design, and that is a policy knob worth debating in public.

## Honest engineering notes

- It is a **transparency log with witnesses and Bitcoin/L2 anchoring**, not a token and not a coin. Putting each upvote on a public chain is rejected for cost, latency and erasure reasons ([why](docs/BLOCKCHAIN-OPTIONS.md)).
- Public per-vote identity has real privacy and legal costs. The design keeps personal data off the immutable log and treats legal review as a launch gate ([threat model](docs/THREAT-MODEL.md)).
- Coefficients in v1 are hand-set priors, not fitted values. Publishing the ledger lets others beat them.

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md). Better ideas, harsher critiques and counter-proposals are welcome.

## License

MIT, see [`LICENSE`](LICENSE).
