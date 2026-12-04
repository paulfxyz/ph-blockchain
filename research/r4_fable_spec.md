## 1. The `prev` chain: drop it from leaves, move "blocks" into a seal entry

**Decision: remove `prev` and `hash` from the entry.** The chain adds nothing the tree lacks, and it costs you compatibility.

| Problem | Why it matters | Fix | Trade-off |
|---|---|---|---|
| `prev` duplicates consistency proofs | Chain verification is O(n); an RFC 9162 consistency proof is O(log n) and is what witnesses actually check | Tree only | Loses the naive "each entry points back" picture |
| `prev` forces strictly serial hashing | Batches cannot be canonicalised in parallel, and one bad entry poisons every later byte | Leaf is self-contained | None |
| `hash` inside the entry is ambiguous | The v1 leaf is `canonical_json(entry)`. With `hash`, or without? Two implementations will get two roots | Leaf bytes never contain their own hash | None |
| The v1 checkpoint is not C2SP `tlog-checkpoint` | That format is origin line, decimal size, **base64** root, inside a signed note. The time lives in the witness's `cosignature/v1`, not the body. Stock witnesses will refuse hex plus a timestamp line | Adopt the C2SP format verbatim | None |

**Keeping the "blockchain" honestly:** add a `block.seal` leaf, one per checkpoint interval:

```json
{"v":2,"id":"0193a1f0-7c3e-7000-8000-000000000001","ts":1796342520000,"type":"block.seal",
 "body":{"height":8841,"prevSize":1204000,"prevRoot":"<hex of root at prevSize>"}}
```

Blocks are leaf ranges between seals, each committing to the previous block's root. This is a real hash chain you can show in a block explorer. It is fully derivable from the tiles, so a wrong seal is publicly provable. It also adds no new trust and stays compatible with C2SP `tlog-tiles`, because it is just a leaf.

## 2. Entry envelope v2

```json
{"v":2,"id":"<UUIDv7>","ts":1796342510123,"type":"vote.cast","body":{}}
```

- **Leaf bytes** are `JCS(entry)` (RFC 8785). The leaf hash is `SHA-256(0x00 || bytes)`. Entries must be at most 65,535 bytes, the uint16 length prefix of a `tlog-tiles` entry bundle.
- **Canonicalisation profile**, stricter than JCS:
  - integers only, with |n| ≤ 2⁵³−1;
  - no floats, no `null`, no unknown keys;
  - strings in NFC;
  - hashes in lowercase hex.
- **No `seq` in the leaf.** The index is the tree position, proven by the inclusion proof.
- **`id`** is the outbox row's UUIDv7 (RFC 9562). The sequencer keeps a unique index on it, and a replay returns the existing leaf index. Verifiers MUST reject a log with a duplicate `id` or a duplicate vote `ref`. This makes exactly-once publicly checkable rather than an operator promise.
- **`ts`** is in milliseconds, assigned by the sequencer, and non-decreasing in leaf index.
  - Upper bound: it MUST be ≤ the timestamp in any cosignature covering it.
  - Honest limit: witnesses and OpenTimestamps bound backdating to one checkpoint interval. Neither proves an entry was not created earlier.
- **`body.castAt`** is app-server time and MUST be ≤ `ts`. Scoring windows use `castAt` if `ts − castAt ≤ 120000`, otherwise `ts`. Outage lag is therefore visible and cannot be used to slip votes into a closed window.

## 3. Event schemas

**The draft is wrong to store `weightBp` in `vote.cast`.** `d_burst` and `d_cluster` depend on the whole launch window, so the weight is unknowable at cast time. A stored weight also cannot be re-scored under a new algorithm. Leaves should carry inputs, and the scorer derives weights.

**A stable `voter` also contradicts crypto-shredding.** A pseudonym with a full public history is re-identifiable from the history itself. Use a random per-vote reference instead.

```json
{"type":"vote.cast","body":{
  "ref":"9f2c4a1b7d3e4f60a1b2c3d4e5f60718",
  "product":"p_48211","castAt":1796342509900,"why":"tried-it","source":"feed",
  "own":"<HMAC-SHA256(k_vote, user_id)>",
  "nul":"<HMAC-SHA256(k_product, user_id)>",
  "cluster":"<HMAC-SHA256(k_product, cluster_id), truncated to 8 bytes>",
  "in":{"ageDays":412,"votes90d":23,"makers90d":9,"catEntPpm":710000,"verif":"phone",
        "comments90d":4,"launches":0,"timeEntPpm":820000,"ringPpm":20000}}}
```

- **`ref`** is 128 random bits and is the only handle other events use.
- **`own`** uses a per-vote key held in a mutable table. The user can prove a vote is theirs, and deleting the key shreds the link.
- **`nul`** is a per-product nullifier. It gives one vote per account per product without linking votes across products. Because it is operator-keyed, it does not stop the operator minting accounts. That needs external identity, not cryptography.
- **`in`** is a quasi-identifier risk: exact input vectors re-link votes across products. Before launch, bucket the inputs (age in weeks, counts capped) and publish the bucket edges in the algorithm config.
- **Public handles** go in a mutable signed sidecar mapping `ref` to handle, never in a leaf.

```json
{"type":"vote.retract","body":{"ref":"9f2c…0718","by":"user","reason":"user-undo"}}

{"type":"product.classify","body":{"product":"p_48211","tier":"FOSS_PURE","status":"verified",
  "spdx":"MIT","repo":"github.com/acme/tool","licenseSha256":"…","evidence":["<sha256 of pricing snapshot>"],
  "effectiveFrom":1796256000000,"supersedes":"<id of prior classify, optional>"}}

{"type":"algo.publish","body":{"version":"kitty-count/1.1.0","bundleSha256":"…","configSha256":"…",
  "tablesSha256":"…","vectorsSha256":"…","activatesAt":1796947200000}}

{"type":"weight.adjust","body":{"refs":["9f2c…0718"],"action":"restore","case":"appeal-2026-0412",
  "reasonSha256":"<hash of published decision>","supersedes":"<id of the zeroing adjust>"}}
```

- **`weight.adjust`** has `action` in `{zero, restore}` and targets refs, not accounts. The latest adjust per `ref` wins. A restore recomputes the weight from the original `in`, so an appeal provably returns exactly what was taken.
- **`algo.publish`** has `activatesAt ≥ ts + 7 days`. The scorer rejects earlier activation.
- **Tier lookup** uses the latest `verified` classification with `effectiveFrom ≤ castAt`.

## 4. Deterministic integer scorer

**Why it matters.** ECMA-262 specifies `Math.exp` as returning an *implementation-approximated* value. V8, JavaScriptCore and a Python or Go re-implementation may differ in the last ulp. `round4` then flips at .5 boundaries, and float summation order changes totals. "Anyone can recompute" then fails on disagreements that look exactly like tampering.

The draft already shows the cost of informal maths:

- It lists `d_cluster(50) = 0.27`. The formula gives 1/√(1+49/3) = **0.2402**.
- `ageHalfLifeDays: 180` is a time constant. The real half-life is 124.8 days. Rename it `ageTauDays`.

**Rules.**

- **Units:** all quantities are integers in ppm (1,000,000 = 1.0). Scores are in micro-kitties (µK).
- **Exponentials:** `AGE[d]`, for d = 0..3650 and saturating above, is `round(1e6·(1−e^(−d/180)))`. `HIST[n]` is built the same way. Both are generated once with arbitrary-precision arithmetic, shipped as JSON, and committed by `tablesSha256`. For example, `AGE[30]=153518` and `AGE[180]=632121`.
- **Cluster damping:** `dc = isqrt(10^12·κ / (κ+k−1))` using integer division and floor square root. With κ=3, k=10 gives 500000 and k=50 gives 240192.
- **Multiplication:** fixed order, floor after each step. Every product is ≤ 10¹² < 2⁵³.

```
w = m_tier
w = floor(w * T  / 1e6)
w = floor(w * db / 1e6)
w = floor(w * dc / 1e6)
score = Σ w        // integer µK; display as score / 1e6
```

Worked example: m=600000, T=700000, db=1000000, dc=500000 gives 420000, then 420000, then **210000 µK**.

**Shipping.**

- **Pinned bundle:** `bundleSha256` covers a reproducibly built tarball of scorer, config and tables.
- **Lint:** CI bans `Math.*` and non-integer literals in the scorer.
- **Second implementation:** an independent Go or Python version must reproduce every case in `vectors.json` byte for byte.
- **Minimum vectors:** the worked example above, a FOSS vote that is zeroed and then restored, and a k=50 cluster.