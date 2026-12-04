## Draft bugs the suite must catch

- **Checkpoint format is not C2SP-compatible.** `tlog-checkpoint` requires an origin line, a decimal size, a **base64** root (not hex), then signed-note signature lines. A timestamp may only be an extension line; the witness's time lives in the cosignature.
- **`Math.exp` and `round4` on floats are not bit-reproducible.** ECMA-262 lets `Math.exp` be implementation-approximated. Replace with integer basis points and a published lookup table.
- **`freshShare` counts fraud-confirmed votes.** In `scoreProduct`, confirmed-bad votes inflate `freshShare` and `clusterCounts`, lowering honest fresh voters' weights on commercial tiers. This contradicts the "honest votes never lose weight" claim. Fix: drop `w = 0` votes before computing the context.

## Conformance suite (v1.1)

Vectors live in `testvectors/*.json`. Leaf inputs are single bytes `0x00`…`0x06` unless stated.

| # | Case | Input | Expected |
|---|---|---|---|
| 1 | Inclusion proof | size 7, index 6 | 2 hashes, recomputes root. Also empty-tree root = `e3b0c442…b855`, and leaf hash of the empty string = `6e340b9c…a01d` |
| 2 | Consistency proof | 4→7 and 3→7 | 1 hash and 4 hashes; both verify. 0→n is an empty proof; m>n is an error |
| 3 | Tampering | flip 1 bit in leaf 3's `why` | inclusion fails against the cosigned root; verifier exits ≠ 0 and names index 3 |
| 4 | Split view | two operator-signed checkpoints, size 7, different roots | verifier outputs both notes as a portable fraud proof; witness refuses the second (HTTP 422 per `tlog-witness` [unverified code]) |
| 5 | Rollback | witness holds size 100, offered size 90 | witness returns 409 with its size [unverified code]; client rejects any size below its persisted one |
| 6 | Idempotent duplicate | same `outbox_id` sent 3×, once mid-crash | exactly one leaf; all responses return the same index; tree size +1 |
| 7 | Retraction | `vote.cast` at index 10, `vote.retract` at 20 | leaf 10 still provable; score@19 includes it, score@20 does not |
| 8 | Appeal restoration | cast → `account.fraud` → `appeal.upheld` | score at final size equals the no-fraud baseline byte for byte; scores at earlier sizes unchanged |
| 9 | Checkpoint parsing | valid note, plus 6 malformed: hex root, leading-zero size, missing blank line, CRLF, unknown origin, extra unsigned line after signatures | 1 accepted, 6 rejected with distinct error codes |
| 10 | Cosignature timestamp | `cosignature/v1` line: 4-byte key ID, 8-byte big-endian time, 64-byte signature | verifies over `cosignature/v1\ntime T\n` + body; altered T fails; fewer than k of n fails |
| 11 | Scorer determinism | 10,000-vote fixture, all tiers | Node (V8), Bun (JSC), Go and Rust emit identical output SHA-256; CI fails on any float op in the scorer |
| 12 | Confirmed-bad never changes honest scores | 300 honest votes ± 600 fraud-confirmed, FOSS_PURE and COMMERCIAL | every honest per-vote `weightBp` identical in both runs; FOSS = 300 exactly. **The current code fails the COMMERCIAL case** |
| 13 | Cohort differencing | cohort queries A and A∖{1 pseudonymous voter}; a cohort tuple with <k members (k=20) | small buckets coarsened or suppressed in `account.attest`; API returns nothing not derivable from public tiles |
| 14 | Clock skew | entry `ts` 3,600 s before the previous one; checkpoint 10 min ahead of witness clock | sequencer clamps to non-decreasing `ts` and logs the raw value; verifier flags a non-monotonic log; witness cosigns with its own time; OpenTimestamps proof upper-bounds the checkpoint |
| 15 | Key rotation | `key.rotate` at seq R; overlap checkpoint signed by both keys; later checkpoint signed by old key only | overlap accepted; old-only after R rejected; key ID = first 4 bytes of SHA-256(name ‖ 0x0A ‖ 0x01 ‖ pubkey) |

Cases 8 and 15 need two event types the draft lacks: `account.fraud` / `appeal.upheld` and `key.rotate`.

Pass rule for case 12, pasteable:

```sql
SELECT count(*) FROM weights_clean c JOIN weights_attacked a USING (vote_id)
WHERE c.weight_bp <> a.weight_bp;   -- must be 0
```

## 12-week plan

**Roles:**
- **PL**: protocol lead.
- **SE**: sequencer/backend engineer.
- **SC**: scoring engineer.
- **VX**: verifier/UX engineer.
- **SR**: security/SRE for keys.
- **LC**: privacy counsel, part-time.
- **WL**: witness liaison, part-time.

| Week | Milestone | Owner | Exit test |
|---|---|---|---|
| 1 | Freeze v1.1 byte spec: entry, C2SP checkpoint, new event types | PL | spec review signed off |
| 2 | Merkle library and vectors | PL, VX | 1–3, 9 |
| 3 | Outbox to Tessera sequencer, dedup by `outbox_id` | SE | 6 |
| 4 | Burst test: 500/s for 10 min, crash injection | SE, SR | 6 under kill -9; p99 integration < 2 s |
| 5 | Integer scorer and lookup tables; fix `freshShare` bug | SC | 11, 12 |
| 6 | Retraction and appeal events; score as function of (size, algoHash) | SC, SE | 7, 8 |
| 7 | Witness client; 2 external witnesses in staging | WL, PL | 4, 5, 10 |
| 8 | Key ceremony, HSM/KMS, rotation runbook | SR | 15; compromise drill |
| 9 | Time rules; OpenTimestamps stamping every 10 min | SE | 14 |
| 10 | Cohort labels with k-anonymity; DPIA draft | LC, SC | 13 |
| 11 | Offline verifier CLI and browser verifier; reproducible build | VX | all 15 in CI on 4 engines |
| 12 | Public shadow mode; external audit; disagreement report | all | 7 days without verifier alarms |

**Go/no-go at week 12:** at least 3 independent witnesses live, all 15 cases green, and LC sign-off on pseudonymous-by-default.