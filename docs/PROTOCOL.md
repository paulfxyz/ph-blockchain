# Protocol: the Kitty Ledger v1

An append-only log of public events. Two guarantees, from two cheap, well-understood structures:

1. **Chain** — every entry commits to the hash of the previous entry. Remove or edit anything and every later hash breaks.
2. **Tree** — every entry is a leaf of an RFC 6962 / RFC 9162 Merkle tree. A tiny proof shows an entry is in the log (inclusion), and another shows today's log extends yesterday's (consistency). This is the same construction Certificate Transparency uses to keep the web's TLS certificates honest.

Reference implementation: [`src/ledger.js`](../src/ledger.js), [`src/merkle.js`](../src/merkle.js).

## Entry envelope

```json
{ "v": 1, "seq": 5, "ts": 1796342510, "type": "vote.cast",
  "body": { "...": "..." }, "prev": "<sha256 hex of entry 4>", "hash": "<sha256 hex>" }
```

- `hash = SHA-256(canonical_json({v, seq, ts, type, body, prev}))`. Canonicalisation is RFC 8785 (JCS). **No floats** in signed data: weights and scores are integers in basis points (10000 = 1.0), so every implementation reproduces the same bytes.
- Merkle leaf = `SHA-256(0x00 || canonical_json(entry))`; interior node = `SHA-256(0x01 || left || right)`.

## Event types

| type | purpose | body (essentials) |
|---|---|---|
| `vote.cast` | an upvote: **who, when, why** | `voter`, `product`, `why`, `source`, `weightBp`, `tierAtCast`, `castAt` |
| `vote.retract` | removed upvote (user, or fraud review) | `voter`, `product`, `reason` |
| `account.attest` | periodic public account health snapshot | `account`, `epoch`, `trustBp`, `factorsBp`, `cohorts[]`, `tests[]`, `algoVersion` |
| `product.classify` | openness tier claim / verification / dispute | `product`, `tier`, `spdx`, `repo`, `evidence`, `status` |
| `algo.publish` | a new algorithm version and its parameters | `version`, `configSha256`, `activatesAtSeq` |

### The "who / when / why"

- **who**: `voter` is the public handle if the user is in public mode, otherwise a salted pseudonym (see [PRIVACY](THREAT-MODEL.md#privacy-and-gdpr)). Either way it is stable, so history can be audited.
- **when**: `castAt` (account's clock is irrelevant — the server stamps it) plus the log's own `ts`.
- **why**: an optional, structured reason chosen at upvote time — `tried-it`, `uses-daily`, `supporter`, `community`, `curious`, `maker-asked`. Plus a `source`: `feed`, `search`, `direct-link`, `email`, `external`, `maker-invite`. Reasons are self-declared and labelled that way; `source` is observed by the server. Disagreement between the two is itself a signal.

## Checkpoints (signed tree heads)

```
ph-blockchain/v1
<tree size>
<root hash hex>
<unix timestamp>
```

Signed with Ed25519 by the operator, then co-signed by independent **witnesses** following the C2SP `tlog-witness` / `tlog-cosignature` conventions. A client trusts a checkpoint only if *k of n* witnesses cosigned it, which defeats split-view attacks (showing different histories to different people).

## Verification (anyone, offline)

```bash
npm run verify          # hash chain + Merkle roots + signatures on examples/ledger.sample.json
npm test                # inclusion and consistency proofs for every tree size 1..33
```

## Anchoring

Every N minutes (default 10) the checkpoint root is stamped with [OpenTimestamps](https://opentimestamps.org) (free, Bitcoin-anchored). Daily, it is optionally also published as a calldata/event on an Ethereum L2. See [BLOCKCHAIN-OPTIONS](BLOCKCHAIN-OPTIONS.md) for why this is the recommended default and why we do not put each upvote on a chain.

## Throughput assumptions (to be replaced with Product Hunt's real numbers)

Assumption: ≤ 1M upvotes/day average ≈ 12/s, with launch-day peaks of a few hundred/s right after the daily reset. A sequencer batching every 1–2 s with a Merkle tree needs one hash per leaf plus O(log n) per batch. A laptop does this. The hard part is governance, not hashing.
