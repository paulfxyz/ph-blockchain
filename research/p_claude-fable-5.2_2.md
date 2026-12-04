## 1. What v1.1 fixes in the v1 draft

| PROBLEM (v1) | WHY IT MATTERS | SOLUTION (v1.1) | TRADE-OFF |
|---|---|---|---|
| `prev` hash chain plus a Merkle tree | The chain is redundant, since consistency proofs already prove append-only. It also forces serial hashing and is incompatible with C2SP `tlog-tiles` / Tessera. | Drop `prev`, `hash` and `seq`. An entry's index is its leaf position. | No "blockchain-looking" chain field; explain this in the README. |
| Leaf is defined as `canonical_json(entry)` while the entry contains its own `hash` | The spec is ambiguous, so two implementations will produce two roots. | Leaf = `SHA-256(0x00 ‖ JCS(entry))`, with no self-hash field. | None. |
| `voter` is a stable HMAC pseudonym or a public handle inside the leaf | A stable pseudonym is still personal data (GDPR Recital 26; EDPB Guidelines 02/2025 on blockchain). A handle in a leaf can never be erased. One de-anonymised vote exposes a user's whole history. | Leaf carries a random `ref`, a per-vote commitment `idc` and a per-product nullifier `nul`. Identity lives in a mutable projection. | Per-account history is public only for opted-in users. |
| `weightBp` and `tierAtCast` are stored at cast | Weight depends on `freshShare` and cluster counts, which are unknown at cast time. The stored value is either wrong or unverifiable. | Leaves hold only inputs. Weight is always derived by the published scorer. | Verifiers must run the scorer. |
| `account.attest` puts a stable account id and `factorsBp` in the log | It is a permanent behavioural profile and a linkage key. | Removed. Votes carry quantised bands at cast (`ab`, `vl`, `tb`). | Scoring uses 5% trust bands, not exact T. |
| Checkpoint uses a hex root and an in-body timestamp, yet claims C2SP compliance | It is not a valid C2SP `tlog-checkpoint`, so existing witnesses will reject it. | Exact C2SP format (§5). Time comes from `cosignature/v1`. | None. |
| `Math.exp`, `Math.sqrt` and `round4` on floats | ECMA-262 leaves `Math.exp` precision implementation-defined, so scores can differ across engines. | Integer-only scorer with lookup tables, shipped in a hashed bundle (§4.5). | Table granularity must be documented. |
| Dedup "by outbox id" is not visible in the log | Exactly-once delivery cannot be audited. | Envelope `id` is the outbox key; auditors reject duplicates. | 22 more bytes per entry. |

## 2. Entry envelope and canonicalisation

```json
{"body":{...},"id":"<22ch>","ts":1796342510123,"type":"vote.cast","v":"1.1"}
```

| field | rule |
|---|---|
| `v` | The string `"1.1"`. |
| `type` | A registered event type (§4). |
| `ts` | Integer Unix milliseconds, stamped by the sequencer. It MUST be non-decreasing in leaf order. |
| `id` | 16 random bytes, base64url without padding (RFC 4648 §5). It is the outbox idempotency key and MUST be unique log-wide. |
| `body` | The per-type sch