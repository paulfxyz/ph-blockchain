# Architecture: adapting a real Product Hunt-style stack

Goal: add a verifiable public log without slowing the product, without moving personal data onto a public replica, and without a rewrite. Everything below is additive.

## 1. The shape

```
 PRIVATE PLANE (never leaves the database)              PUBLIC PLANE (anyone can mirror)
 ┌─────────────────────────────────────┐                ┌──────────────────────────────────────────┐
 │ votes, accounts, k_user keys,       │  outbox        │ tile log (RFC 9162 / C2SP tlog-tiles)     │
 │ device + network clusters, review   │ ─────────────► │  entries: vote.cast, vote.retract,        │
 │ evidence, opt-in identity sidecar   │  (banded,      │  product.classify, algo.publish, ...      │
 │                                     │   no user id)  │ signed checkpoint ─► 5-of-7 witnesses     │
 └─────────────────────────────────────┘                │ RFC 3161 + hourly OTS + optional L2 root  │
        │                                               └──────────────────────────────────────────┘
        ▼ open scorer (src/algorithm.js) ─► score.checkpoint events ─► three leaderboards (Raw / Clean / Kitty)
```

- The voter experience never waits on the log. A vote commits to Postgres together with its outbox row, in one transaction.
- A sequencer drains the outbox into the log. If the log, the witnesses or the anchors are down, voting continues; the UI shows "unwitnessed since HH:MM" and the daily rank stays provisional until the day closes with a cosigned checkpoint.

## 2. Database changes (`db/001_ledger.sql`)

- `votes`: add `vote_ref` (random 128-bit), `nullifier` (HMAC), `cluster_id` (private), optional `why_code`, `source`. Unique index on `(product_id, nullifier)`. No weight column.
- `voter_key`: one random 32-byte key per account, KMS-wrapped. Deleting it de-links that account's nullifiers.
- `public_identity_optin` and `public_vote_claim`: the mutable opt-in sidecar. Handles never enter leaves.
- `account_input`: scoring inputs, 90-day retention, only bands are ever published.
- `product_classification`: tier, predicates, evidence hash, covenant window and optional bond.
- `ledger_outbox`: `event_id` (UUID, unique) as the idempotency key, `sequenced_at`.
- `ledger_checkpoint`: signed note, witness cosignatures, anchor receipts.

## 3. The outbox, correctly

The v0.1 draft implied a poller reading `WHERE id > last_seen`. That silently loses votes: sequence ids are not commit-ordered. Transaction A takes id 100, transaction B takes 101 and commits first, the cursor moves past 101, and A's vote is never logged.

Fixes, in order of preference:

1. Logical decoding (pgoutput or wal2json), which is commit-ordered by construction.
2. `SELECT ... WHERE sequenced_at IS NULL ORDER BY id LIMIT 5000 FOR UPDATE SKIP LOCKED`, assigning the log index in the same transaction that marks the row. Tiles and checkpoints are then pure functions of the `seq` table, so republishing is idempotent.
3. A snapshot guard: only drain ids below the oldest in-flight transaction's snapshot boundary.

Delivery is at-least-once; the log is exactly-once because `event_id` is unique and the verifier rejects duplicates. Ordering guarantees to state in the spec: `seq` is a total, gap-free order from a single writer; per `(nullifier, product)` cast precedes retract; the scorer must not depend on cross-key order and never uses `castAt`.

A fenced single writer (advisory lock) with a synchronous replica (RPO 0) is enough. Restoring a stale backup and re-signing a different root at an old size is a self-inflicted split view that witnesses will refuse forever, so the signer persists the last `(size, root)` it signed in an HSM or separate store and refuses to sign anything inconsistent with it.

## 4. Static tiles instead of a query API

The log is published as static, immutable files (C2SP tlog-tiles): `checkpoint`, 256-hash tiles (8 KB), 256-entry bundles. Clients compute their own proofs.

| Property | Static tiles on a CDN | Query and proof API |
|---|---|---|
| Trust | The client builds proofs from hashes | The server computes them |
| Launch-day load | CDN edge; origin idle | Needs rate limits, which throttle journalists first |
| Mirroring | `wget -r`, byte-identical, checkable against a cosigned checkpoint | Scraping and pagination |
| Reader privacy | The server sees a 256-entry range | The server sees exactly what you audited |
| Outage | Reads survive a sequencer outage | Reads die with the API |
| Search | None; needs a derived index | Built in |

Sizing at Product Hunt scale (assumption: 50,000 entries per day at about 300 B): about 196 entry bundles per day, roughly 5.5 GB per year raw (about 1.5 GB gzipped, estimated), 0.58 GB of hash tiles, at most 4 tile fetches per inclusion proof. Even a 500-per-second reset spike fits in one bundle per second. A year of full replay is about a 2 GB download. Checkpoint every 5 to 10 seconds, never every second: that is 20 to 50 times more than needed and strains witnesses.

Infrastructure estimate: one Tessera instance with an active/standby lease, an S3-compatible bucket behind a CDN, an Ed25519 key in a KMS or HSM, witness cosigning. About $60 to $150 per month. People cost dominates (review, appeals, rights requests).

Derived, untrusted artefacts: a nightly Parquet or SQLite dump and the fixed cohort reports, both reproducible from the bundles.

## 5. Verifiable "all votes for product P"

Tiles cannot prove completeness of a filter. Two additions: every displayed score states "as of tree size N" and monitors recompute it; and an optional per-product verifiable map (a second tree keyed by product) makes "all votes for P" provable. Start with the first; add the map in v2.

## 6. Privacy plumbing (see [PRIVACY.md](PRIVACY.md))

Nullifier `HMAC(k_user, product)`, cluster tag `HMAC(k_epoch, cluster || product)`, banded inputs, minute-bucketed timestamps, random vote refs, opt-in identity sidecar. Fixed cohort reports (no arbitrary query composition) with small-cell suppression and optional differential privacy (`src/reports.js`).

## 7. Anchors and time (see [BLOCKCHAIN-OPTIONS.md](BLOCKCHAIN-OPTIONS.md))

Witness cosignatures every checkpoint; RFC 3161 from two TSAs; hourly OpenTimestamps; optional daily L2 root registry. Bind each checkpoint to a drand round or Bitcoin block hash for a not-before bound. Verifier rule: for an entry first covered by checkpoint `C_n`, `time(C_{n-1}) - 5s <= e.ts <= time(C_n) + 5s`, where `time(C)` is the median witness cosignature timestamp. A vote stamped 23:59:58 first appearing in a checkpoint cosigned at 00:03:10 (previous at 00:03:08) is rejected as backdated.

## 8. Operations runbook

| Alert | Threshold | Action |
|---|---|---|
| Outbox age (oldest unsequenced row) | over 30 s warn, over max-merge-delay page | Check the lock holder and replication lag |
| Checkpoint staleness | over 10 s | Fail over the sequencer |
| Cosignatures below k | over 2 min | Show the status banner; contact witnesses |
| Signer consistency refusal | any | Stop. Do not override. Run disaster recovery |
| Clock skew between time sources | over 2 s | Halt signing |
| Independent replayer root differs from the published root | any | Sev-1; publish a `log.incident` entry |
| OTS proof not upgraded | over 24 h | Re-stamp |

If consistency cannot be proven after a restore: freeze the log and start a new origin whose entry 0 commits to the last good checkpoint. Certificate Transparency precedent favours retiring a damaged log over repairing it.

## 9. Rollout path

Shadow mode with no permission needed ([SHADOW-MODE.md](SHADOW-MODE.md)), then a read-only pilot on one historical day, then dual-write for a month without changing rankings, then the Clean and Kitty tabs. See [ROADMAP.md](ROADMAP.md).
