# Protocol v1.1 (Kitty Ledger)

This is the wire-level specification of the public log. It is deliberately small. Everything here is implemented in `src/ledger.js`, `src/note.js`, `src/witness.js`, `src/privacy.js` and pinned by the vectors in `test/vectors.json` (regenerate with `npm run vectors`).

> What changed since v0.1 (and why): the per-entry `prev`/`hash`/`seq` chain was removed (RFC 9162 consistency proofs already prove append-only); checkpoints are now real C2SP signed notes that existing witnesses can cosign; leaves no longer carry a stable voter pseudonym, a handle, or a stored weight; exactly-once is enforced by event id; voters receive signed receipts. See [RESEARCH.md](RESEARCH.md) for who found what.

## 1. What this is, in one paragraph

An append-only, publicly readable Merkle log of events (RFC 9162, the Certificate Transparency construction). The operator signs a short `checkpoint` (size + root) as a C2SP signed note; independent witnesses verify that each new checkpoint extends the previous one and add cosignatures. Anyone can download the log, recompute every hash, verify inclusion and consistency proofs, and re-run the open scorer. The word "blockchain" is a nod to the culture; the spec calls it what it is: a transparency log with witnesses and anchors.

## 2. Event envelope

```json
{ "v": 2, "id": "evt-vote-4", "ts": 1796342400000, "type": "vote.cast", "body": { } }
```

| Field | Rule |
|---|---|
| `v` | Always `2` for this protocol revision. |
| `id` | Idempotency key, unique across the log. The sequencer rejects replays (returns the existing entry), and verifiers reject a log that contains a duplicate. This is how at-least-once delivery from the database outbox becomes exactly-once in the log. |
| `ts` | Unix milliseconds, non-decreasing across the log. For votes it is bucketed to the minute (see [PRIVACY.md](PRIVACY.md)). It is operator testimony. Independent time comes from witness cosignature timestamps. |
| `type` | One of the event types below. |
| `body` | Type-specific, integers only (no floats anywhere in signed data). |

Serialization: canonical JSON (RFC 8785 JCS subset, `src/canonical.js`): sorted keys, no whitespace, UTF-8, integers only.

Leaf hash: `SHA-256(0x00 || canonical(entry))`. Node hash: `SHA-256(0x01 || left || right)`. Empty tree: `SHA-256("")` = `e3b0c442...b855` (RFC 6962 test vector, pinned in `test/vectors.json`).

## 3. Event types

| Type | Body (all fields public) | Notes |
|---|---|---|
| `vote.cast` | `ref` (random 128-bit hex), `product`, `nul` (per-product nullifier), `cl?` (per-product cluster tag), `ageBand`, `trustBand`, `why?` (optional, voter-chosen enum), `src` | No handle, no user id, no stored weight. Bands, not exact inputs. |
| `vote.retract` | `ref`, `reason` (`user`, `fraud-adjudicated`, `appeal-upheld`) | References the random `ref`, never an account. |
| `product.classify` | `product`, `tier`, `predicates[]`, `evidence` (sha256 of the evidence bundle) | Re-classification is a new event; the scorer uses the latest resolved classification, not the one at cast time. |
| `algo.publish` | `version`, `configSha256`, `tablesSha256` | Published at least 14 days before activation. |
| `weight.adjust` | `ref`, `product`, `action` (`zero`, `restore`), `reason` code, `evidence` | An adjudicated outcome with a reason code, never a public offender list. |
| `score.checkpoint` | `product`, `algo`, `tickSize`, `rawBallots`, `cleanBp` ... | A published result at a log size, so anyone can verify "score as of tree size N". |
| `block.seal` | `height`, `prevSize`, `prevRoot` | The "block" for explorers: commits to the previous seal's tree root, so you can draw a real chain of blocks over the tree. Not needed for security. |

Removed from v0.1: `account.attest` (public per-account trust factors, cohorts and test outcomes were a permanent behavioural dossier), and the stored `weightBp` and `tierAtCast` on votes (weights depend on later votes; the scorer derives them).

## 4. Validity rules a verifier enforces

1. Every entry has `v = 2`, a known `type`, a unique `id`, and a `ts` not earlier than the previous entry.
2. Nullifier rule: per `(product, nul)`, events alternate cast, retract, cast. Two live casts make the log invalid. (A nullifier is `HMAC(k_user, "ph-kitty/v1.1/nf" || 0x00 || product)`: one vote per account per product, unlinkable across products.)
3. A retract must reference a known `ref`.
4. Every checkpoint's root equals the Merkle root of the first `size` leaves, its origin matches, and its Ed25519 signature verifies.
5. Between consecutive checkpoints, a consistency proof must hold (verifiers recompute from leaves; light clients verify the proof).
6. Policy (client-side): a checkpoint is trusted only with `k` valid cosignatures from the pinned witness set.

`node scripts/verify.js examples/ledger.sample.json` runs rules 1 to 4 and the witness policy.

## 5. Checkpoint format (C2SP signed note)

```
ph-blockchain.example/ledger-v1
70
<base64 root hash>

— ph-blockchain.example/ledger-v1 <base64 key id || Ed25519 signature>
— witness-1.example <base64 key id || timestamp || cosignature>
```

Origin line, decimal size, base64 root, per [C2SP tlog-checkpoint](https://github.com/C2SP/C2SP). Time is not in the body; it lives in each witness's `cosignature/v1` (C2SP tlog-cosignature). The origin string never changes, so key rotation never breaks old proofs.

## 6. Witnessing and what it buys

A witness is told `(old size, consistency proof, new checkpoint)`, checks the log signature and the proof against the last checkpoint it stored, and only then cosigns. It never sees entries (it stores about 100 bytes per log).

| k of n | Colluding witnesses needed to fork (2k - n) | Offline tolerated (n - k) |
|---|---|---|
| 3 of 5 | 1 | 2 |
| 4 of 5 | 3 | 1 |
| 5 of 7 (recommended) | 3 | 2 |

`scripts/gen-splitview.js` records a real attack run: same key, two histories at the same size, and only one gets cosigned. The tested behaviours: forks refused (HTTP 422), rollback refused (409), unknown log refused (404).

## 7. Receipts, completeness and the honest limits

- Receipt: on vote, the voter gets `sign_PH("kitty-receipt/v1\n" || leaf_hash || issued_at || deadline)` with a maximum merge delay of 60 seconds (`Ledger.receipt`, `verifyReceipt`). A receipt with no inclusion by the deadline is non-repudiable evidence of misbehaviour.
- Monitors replay the tiles and recompute the root; every displayed score states "as of tree size N".
- Canary votes: if the operator drops a random fraction `p` of votes, `c` canaries detect it with probability `1 - (1-p)^c` (p = 1%, c = 500: 99.3%). Targeted drops of one rival's votes evade canaries that did not vote for that rival.
- What the log proves: PH committed to these events and cannot silently rewrite them or show different histories to different people. What it does not prove: that an account is a distinct human, that a `why` was truthful, that a classification was correct, that a vote dropped before a receipt was ever issued. Entries are authored by the operator, not signed by voters; the optional fix is a per-device non-extractable WebCrypto key registered in an `account.key` event, which signs each vote intent. Until then the honest claim is "a tamper-evident record of Product Hunt's assertions".

## 8. Time and days

Product Hunt's day resets at midnight Pacific, which is 23, 24 or 25 hours long across DST. The sequencer therefore emits explicit `day.open` / `day.close` entries with UTC seconds; scorers bucket by those entries and never do timezone math. Votes sequenced after `day.close` for a `castAt` inside the day are flagged `late` and excluded from that day's final rank, unless a public `log.outage` entry covers the gap.

## 9. Test vectors

`test/vectors.json` contains: the RFC 6962 empty root, 4-leaf and 7-leaf roots with inclusion and consistency proofs, canonical JSON of a Unicode and nested object, a fixed-seed Ed25519 ledger whose signed note is byte-reproducible, per-product nullifier examples, and the scoring worked example. Any independent implementation should reproduce these byte for byte.
