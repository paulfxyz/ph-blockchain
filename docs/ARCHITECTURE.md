# Adapting Product Hunt's product and database

Not a rewrite. Four additive changes, each shippable alone behind a flag. SQL: [`db/001_ledger.sql`](../db/001_ledger.sql). API: [`api/openapi.yaml`](../api/openapi.yaml).

```
 ┌────────────┐  vote      ┌───────────────┐  trigger   ┌───────────────┐
 │  PH app    │──────────▶ │ votes (PG)    │──────────▶ │ ledger_outbox │   same transaction
 └────────────┘            └───────────────┘            └──────┬────────┘
                                                               │ drained by
        ┌──────────────────────────────────────────────────────▼───────┐
        │ SEQUENCER (single writer): canonicalise → append → batch     │
        │ every ~1s → signed checkpoint → witnesses cosign → anchors   │
        └──────┬──────────────────────┬───────────────────┬────────────┘
               ▼                      ▼                   ▼
        public tiles / API      OpenTimestamps       optional L2 root tx
        (static, CDN-cached)    (Bitcoin)            (daily)
               ▲
   ┌───────────┴─────────┐   ┌─────────────────────┐   ┌──────────────────┐
   │ SCORER (replayable) │◀──│ account attestor    │   │ product classifier│
   │ kitty-count/x.y.z   │   │ trust factors+tests │   │ license/pricing   │
   └─────────────────────┘   └─────────────────────┘   └──────────────────┘
```

## 1. Votes: enrich and emit

- Add `why_code`, `source`, `weight_bp`, `tier_at_cast` to `votes` (nullable; old rows untouched).
- An `AFTER INSERT/DELETE` trigger writes a `ledger_outbox` row **in the same transaction**. If the vote commits, the event exists. If the log is down, voting still works; the outbox just grows (at-least-once, deduplicated by outbox id).
- UI: a one-tap optional "why" chip after upvoting. Never blocks the vote.

## 2. Accounts: attest and test

- A monthly (and event-driven) job computes the trust factors and writes `account_attestation` + a public `account.attest` event with cohort labels.
- "Tested" means automated, privacy-preserving checks: liveness of session patterns, vote-timing entropy, device-cluster membership (salted), reciprocal-vote graph analysis. Failing a test raises a **review flag**, never an automatic public accusation. Only a reviewed `fraud-confirmed` state zeroes weights, and it is appealable on the record.

## 3. Products: classify openness

- `product_classification` + the verification flow in [ALGORITHM.md](ALGORITHM.md#how-a-product-becomes-foss_pure).
- Launch form gets one honest question: *"Is it free, open source, and without upsell?"* with the license/repo fields. Answers feed the crawler; the crawler's evidence is public.

## 4. Public surface

- Static, CDN-cacheable log tiles (Tessera/tlog-tiles layout) so the public can mirror at no cost to PH.
- `GET /products/{id}/votes?cohort=age:>1y,verified:phone,trust:>=0.6` for editorial filters; `GET /feeds/ranking?algo=…&cohort=…` for rankings anyone can reproduce.
- A "transparency card" on each launch: tier + evidence, cohort mix, burst and cluster stats, the weight applied and why.

## Rollout safety

1. **Shadow mode**: compute and publish Kitty Count next to the current rank; change nothing in the live ranking.
2. **Dual rank**: show both, let users toggle. Publish the disagreement report.
3. **Switch** only after a public comparison, a witness set exists, and the appeals path has run for 60 days.
Rollback is a config flag, because the existing vote count is never modified.

## Cost sketch (order of magnitude, to be validated)

Storage: ~300 bytes/event → 1M votes/day ≈ 110 GB/yr uncompressed; tiles compress well. Compute: one small VM for sequencer, a nightly batch for scoring. Anchoring: OpenTimestamps free; one L2 transaction per day is cents. The expensive parts are people: review panel, appeals, crawler maintenance.
