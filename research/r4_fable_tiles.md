## What "tiles" are

A tile log stores the RFC 6962 Merkle tree as fixed, immutable files, and clients compute inclusion and consistency proofs themselves. There is no `get-proof` endpoint.

Lineage: Go checksum database (Russ Cox, "Transparent Logs for Skeptical Clients", 2019) → Sunlight / C2SP `static-ct-api` (2024) → C2SP `tlog-tiles` → Trillian-Tessera (Go library; POSIX, GCP, AWS and MySQL backends) → Sigstore Rekor v2 (built on Tessera; GA 2025 [unverified date]). Rekor v2 dropped v1's proof and search APIs in favour of tiles.

`tlog-tiles` layout:

```
<prefix>/checkpoint                      # mutable, short TTL
<prefix>/tile/<L>/<N>[.p/<W>]            # hash tiles: 256 × 32 B = 8,192 B when full
<prefix>/tile/entries/<N>[.p/<W>]        # entry bundles: 256 × (uint16 BE length || entry bytes)
# N = 1234067 → x001/x234/067 ; .p/<W> = partial tile of width W (1..255)
```

## Fixes to the v0.1 draft

| Problem | Why it matters | Fix | Trade-off |
|---|---|---|---|
| Checkpoint is a custom 4-line format with a hex root and a timestamp | Not C2SP `tlog-checkpoint`; existing witnesses will not cosign it | Use origin line, decimal size, **base64** root, in a C2SP `signed-note`; time comes from the witness `cosignature/v1` timestamp | Operator-asserted time moves to an entry field |
| `prev` hash chain alongside the Merkle tree | Redundant, since consistency proofs already give append-only; it also blocks parallel sequencing | Drop `prev` and `hash` from the envelope | Loses "blockchain-looking" JSON; keep a cosmetic view in the explorer |
| "Batch every ~1 s" for 1M votes/day | Sized about 20–50× too high; 1 s checkpoints strain witnesses | Checkpoint every 5–10 s | Inclusion latency ≤10 s (rank can show "pending") |
| `GET /products/{id}/votes?cohort=…` treated as a public source of truth | A query API can lie by omission, and tiles cannot prove completeness of a filter | The API is a convenience index; each row returns its `leaf_index`, and anyone can rebuild the index from the entry bundles | Client-side verification needs a full replay (small, see below) |
| Outbox is "at-least-once, deduplicated" with no stated mechanism | Duplicate leaves become double-counted kitties | Put `outbox_id` inside the leaf, enable Tessera's deduplication, and have the scorer reject repeated `outbox_id` | Needs a small dedup index |

## Sizing at Product Hunt scale

Assume 50,000 entries/day (votes, retractions, attestations) at about 300 B each.

| Item | Per day | Per year |
|---|---|---|
| Entries | 50,000 | 18.25M |
| Entry bundles (~77 KB raw each) | 196 | ~71,300 files, ~5.5 GB (~1.5 GB gzipped, est.) |
| Level-0 hash tiles | 196 | ~71,300 files, ~0.58 GB |
| Level-1 / level-2 tiles | <1 | ~279 / 2 |
| Tile fetches per inclusion proof | — | ≤4 (tree height ~25, 8 levels per tile), mostly cache hits |

The reset-time spike is irrelevant: even 200/s fills less than one bundle per second. A full offline replay of a year is a ~2 GB download, which a laptop can do.

One caveat: monthly `account.attest` for *all* accounts would dwarf the votes. Attest only accounts that voted in the epoch.

## Recommended architecture

1. **Sequencer:** one Tessera instance (active/standby with a lease). It reads the Postgres outbox in `outbox_id` order, appends, then marks the row with its `leaf_index`.
2. **Storage:** an S3-compatible bucket (e.g. Cloudflare R2, no egress fee) behind a CDN. Full tiles and bundles get `Cache-Control: immutable, max-age=31536000`; the checkpoint gets `max-age=5`.
3. **Signing:** Ed25519 key in KMS/HSM. At 10 s intervals that is about 260k signatures a month.
4. **Witnessing:** `tlog-witness` cosigning, with clients requiring k-of-n.
5. **Derived artefacts (not trusted):** a nightly Parquet/SQLite dump per day-range and the cohort API, both reproducible from the bundles.

**Rough monthly cost (my estimates, to validate):**

| Item | Cost |
|---|---|
| Storage (<10 GB in year 1) | <$1 |
| CDN egress | $0–20 |
| 2 small VMs | $30–60 |
| Managed DB for sequencing/dedup, if not using the POSIX backend | $30–70 |
| KMS | ~$2 |
| **Total** | **~$60–150** |

The people cost dominates, as the draft says.

## Why static tiles beat a query API

| Property | Static tiles on a CDN | Query/proof API |
|---|---|---|
| Trust | Client builds proofs from hashes | Server computes them: more code to trust and to keep available |
| Launch-day load | Served from CDN edge; origin idle | Needs rate limits, which will throttle journalists first |
| Mirroring | `wget -r`; the mirror is byte-identical and checkable against a cosigned checkpoint | Scraping and pagination |
| Reader privacy | Server sees a 256-entry range | Server sees exactly which voter or product you audited |
| Outage | Reads survive a sequencer outage | Reads die with the API |
| Search | **None**: needs a derived index | Built in |

One consequence for privacy: immutable, mirrored tiles cannot be recalled. Crypto-shredding therefore only works if bundles never contain anything but salted commitments. That includes "public mode" handles, which should be resolved through a mutable, deletable mapping outside the log.