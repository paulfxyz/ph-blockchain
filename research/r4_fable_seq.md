## Operations: sequencing, outbox, time, outages

### What is wrong in the draft

| Problem | Why it matters | Fix | Trade-off |
|---|---|---|---|
| "Deduplicated by outbox id", with a poller implied to read `id > cursor` | Postgres sequences are not commit-ordered: txn A takes id 100, B takes 101 and commits first, the cursor passes 101, and A's vote is **silently never logged** | Select `WHERE seq IS NULL … FOR UPDATE SKIP LOCKED` (or use logical decoding, which is commit-ordered) | Log order ≠ id order; document it |
| "At-least-once", but no named idempotency key | A retry after a crash appends duplicate leaves, permanently | `event_id = SHA-256(vote_pk ‖ action ‖ row_version)` with a `UNIQUE` constraint; assign `seq` in the **same PG transaction** that marks the row. Tiles and checkpoints are then pure functions of the `seq` table, so re-publishing is idempotent | Postgres is the source of truth; tiles are a derived artifact |
| Days defined by "midnight Pacific" | DST gives 23h and 25h days, so verifiers computing the timezone will disagree | Sequencer emits a `day.open`/`day.close` entry with explicit UTC seconds; the scorer buckets by those entries, never by tz math | Two extra entry types |
| `castAt` and `ts` are both operator clocks with no bound between them | The operator can backdate votes into yesterday's leaderboard and blame "outbox lag" | Publish an MMD (as in RFC 6962), e.g. 60 s. `ts` is monotone. `day.close(D)` asserts the outbox watermark has passed the boundary; any `castAt ∈ D` sequenced later is flagged `late` and excluded from the final rank for D | Votes cast during a long outage miss the daily cut unless a public `log.outage` entry covers the gap |
| "A laptop does this" | True for hashing, but the bottleneck is the witness round-trip and the signer | Integrate every 1 s; request cosignatures every 10 s; never block on witnesses | Witnessed freshness is about 10 s, not 1 s |
| No fork-safety on restore | Restoring a stale backup and re-signing a different root at an old size is a self-inflicted split view; witnesses will refuse the log forever | See disaster recovery below | Needs synchronous replication |

### Ordering guarantees (state these in the spec)

1. `seq` is a total order, gap-free, assigned by a single writer.
2. Per `(voter, product)`, cast precedes retract. A delete can only see a committed insert, so its id is higher and it commits later.
3. No cross-key fairness guarantee is made. The scorer must be order-insensitive across keys, or order by `seq` only, never by `castAt`.

### Sequencer loop

```python
while True:
    with pg.tx() as t:                                   # primary, sync replica (RPO=0)
        if not t.try_advisory_xact_lock(KITTY): sleep(1); continue   # fencing vs split-brain
        rows = t.q("""SELECT * FROM ledger_outbox WHERE seq IS NULL
                      ORDER BY id LIMIT 5000 FOR UPDATE SKIP LOCKED""")
        now = max(last_ts, trusted_clock())              # monotone; halt if skew > 2 s
        for r in rows:
            if t.exists("SELECT 1 FROM ledger WHERE event_id=%s", r.event_id):
                t.mark_dup(r); continue
            size += 1; t.insert_ledger(seq=size-1, ts=now, leaf=jcs(r))
            t.set_seq(r, size-1)
    publish_tiles(upto=size)                             # idempotent, content-derived
    root = merkle_root(size)
    assert consistent(signer.last_signed(), (size, root))  # signer persists and enforces
    cp = signer.sign(size, root, now)
    every(10s): cosign_async(cp)                         # C2SP tlog-witness
    every(600s): ots_stamp(root)
```

### Spike, backpressure, log-down

- **Spike size.** A reset spike of 500/s at 300 B per event is 150 kB/s. A one-hour sequencer outage leaves about 1.8 M rows (roughly 540 MB), which drains in 6 minutes at 5 k/s.
- **Backpressure.** Voters never see it; the outbox absorbs the load. The only hot-path cost is one extra insert per vote.
- **Log down.** Voting continues. The UI shows "unwitnessed since HH:MM". The daily rank stays **provisional** until `day.close` is cosigned.
- **Witnesses down below k.** Keep sequencing and publish operator-only checkpoints, labelled as such.

### Clock attacks

- **Time sources.** Use three or more NTS sources (RFC 8915) and refuse to sign if the clock moves backwards.
- **Independent bounds.** Witness cosignature timestamps (C2SP `tlog-cosignature`) give a seconds-level, non-operator upper bound. OpenTimestamps gives only an hours-level "existed before" bound. Neither proves a vote was not withheld, which is why the MMD and `late` flag exist.

### Disaster recovery

- **Signing guard.** The signer stores the last signed `(size, root)` in the HSM or a separate store and refuses to sign anything inconsistent with it.
- **Restore procedure.** Fetch the latest cosigned checkpoint from the witnesses, rebuild from Postgres, and prove consistency before signing again.
- **If consistency cannot be proven.** Freeze the log and start a new origin whose entry 0 commits to the last good checkpoint. Do not paper over it.
- **Precedent.** Google's Aviator CT log was disqualified in 2016 after missing its MMD under backlog. DigiCert's Yeti2022 was retired in 2021 after a bit-flip corrupted the tree [details unverified].

### Runbook alerts

| Alert | Threshold | Action |
|---|---|---|
| Outbox age (oldest unsequenced row) | > 30 s warn, > MMD page | Check lock holder and PG replication lag |
| Checkpoint staleness | > 10 s | Fail over the sequencer; lease is the advisory lock |
| Cosignatures below k | > 2 min | Show status banner; contact witnesses |
| Signer consistency refusal | any | **Stop. Do not override.** Run the DR procedure |
| Clock skew between sources | > 2 s | Halt signing |
| Independent replayer root ≠ published root | any | Sev-1; emit a public `log.incident` entry |
| OTS proof not upgraded | > 24 h | Re-stamp |