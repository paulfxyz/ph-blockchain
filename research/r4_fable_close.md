## Top 10 changes to make to our draft

1. **Drop the `prev` hash chain and the in-entry `hash` field**: the RFC 9162 tree with consistency proofs already gives append-only, and the spec never says whether the leaf includes `hash`. → `docs/PROTOCOL.md`, `src/ledger.js`
2. **Remove `weightBp` from `vote.cast`**: it cannot be known at cast time because `d_burst` and `d_cluster` depend on later votes, so publish weights in a new `score.checkpoint` entry committing `(algoHash, inputTreeSize, window, Merkle root of per-vote weights, per-product totals)`. → `docs/PROTOCOL.md`, `src/algorithm.js`
3. **Replace `Math.exp`, `Math.sqrt` and float summation with integer fixed-point**: ECMA-262 leaves `Math.exp` precision implementation-defined and the code contradicts our own "no floats" rule, so use basis-point lookup tables, integer `isqrt`, BigInt sums in `seq` order and one stated rounding rule. → `src/algorithm.js`, `docs/ALGORITHM.md`
4. **Fix the outbox ordering**: Postgres sequence IDs are allocated before commit, so an "id > last_seen" poller silently skips late-committing rows; drain via logical decoding (commit order) or an xmin-horizon guard, let the sequencer alone assign `seq`, and dedupe on a unique `event_id`. → `db/001_ledger.sql`, `docs/ARCHITECTURE.md`
5. **Add a verifiable map**: a log proves inclusion, not that "these are all the votes for product X", so commit a sparse Merkle tree root (`product → vote-set root`, `account → latest attestation`) into the log each batch, as Key Transparency and Trillian's log-backed map design do. → `docs/PROTOCOL.md`, new `src/map.js`
6. **Fix the crypto-shredding claim**: a stable `HMAC(salt_u, user_id)` keeps a user's whole history linked after the salt is deleted, and vote patterns re-identify people, so derive per-(user, launch-day) pseudonyms from a deletable key and carry cohort labels in the entry. → `docs/THREAT-MODEL.md`, `docs/PROTOCOL.md`
7. **Correct the time claims**: OpenTimestamps only proves "existed before Bitcoin block B" (hours of latency, no lower bound), so bound each entry's `ts` between consecutive witness cosignature timestamps (C2SP `tlog-cosignature` carries one) and add an RFC 3161 token for an immediate bound that trusts the TSA. → `docs/PROTOCOL.md`, `docs/BLOCKCHAIN-OPTIONS.md`
8. **Write the key-management spec, which does not exist**: an offline root key certifies an HSM-held Ed25519 checkpoint key, with a rotation schedule, and on compromise the log freezes at the last witness-cosigned size and restarts under a new origin (as CT does with temporal shards). → new `docs/KEYS.md`
9. **Make `algo.publish` commit to code as well as config**: add `scorerWasmSha256` from a reproducible build and `sourceCommit`, and activate at `max(treeSize, cosigned time + 14 days)` rather than an operator-chosen `seq`. → `docs/PROTOCOL.md`, `docs/GOVERNANCE.md`
10. **Issue voter receipts and publish conformance vectors**: return `(index, leaf hash)` to each voter so they can audit their own vote, and add the RFC 6962 empty root (`e3b0c442…b855`), a 7-leaf inclusion and consistency case, a JCS Unicode entry and negative cases such as a wrong origin or a forked root. → `api/openapi.yaml`, new `test/vectors/`

## Landing-page and README content to add

### What you can verify, and what you still have to trust
The ledger proves that votes weren't edited, removed or reordered, and that the score is the published function of published inputs. It does not prove that `ringRisk`, cluster IDs or fraud labels are true; those are operator assertions, signed and permanent. We say this on page one.

### Verify your own vote in 30 seconds
Paste your receipt and the page fetches the tiles, recomputes the inclusion proof in the browser and checks the witness cosignatures. No account or server trust is needed, and the same check ships as a CLI.

### Recompute today's leaderboard yourself
Download the tiles, run the pinned WASM scorer and compare your root with `score.checkpoint`. Any mismatch is a publishable bug or a scandal.

### Who watches the watcher
List each witness with its organisation, key and last cosigned size, plus the k-of-n policy. Explain split-view with the CT precedent: gossip and witnesses exist because one signer can show different trees to different people.

### How time is proven
Three layers are compared: witness cosignatures (seconds, trusts k witnesses), RFC 3161 (seconds, trusts one TSA) and OpenTimestamps on Bitcoin (hours, trusts no one, upper bound only). An L2 root is optional and adds no new guarantee.

### What happens when things break
A public runbook covers key compromise, sequencer outage (votes queue in the outbox), witness loss and a detected fork. Each case names what the public will see and when.

### Beginner analogies

- **Merkle root:** Bubbles' headcount written on the shed door; change one kitty and the number is wrong.
- **Inclusion proof:** a coat-check ticket that proves your coat is in the room without touring the room.
- **Consistency proof:** today's guestbook still contains yesterday's pages, unedited.
- **Witness cosigning:** neighbours initial the headcount so Bubbles can't tell Ricky one number and Julian another.
- **Crypto-shredding:** the diary stays on the shelf, but the only key is melted.

## What would make you kill this project

- **Scoring inputs stay private.** If Product Hunt will not commit every input (cluster IDs, ring scores, fraud decisions) to the log, we would only be proving arithmetic over secret numbers, which is verifiability theatre.
- **No independent witnesses.** With fewer than three witnesses from separate organisations, each with a public key and uptime commitment, split-view defence is fiction.
- **Erasure requires deleting leaves.** If counsel or a data protection authority rules that per-day pseudonyms plus key deletion are still erasable personal data, append-only and Art. 17 cannot coexist.
- **No bit-identical recomputation.** If two independent implementations (JS and Go or Rust) cannot reproduce `score.checkpoint` roots on a 1M-vote replay, the central claim is false.
- **Opaque signals dominate rank.** If shadow mode shows operator-asserted signals explain most of the rank variance, the ledger adds ceremony without accountability.