## Privacy-preserving verification: what is real in 2026

### What is wrong in the draft

1. **The stable pseudonym is the privacy failure.** `voter = HMAC(salt_u, user_id)` is one identifier across every vote. One timing join against Product Hunt's visible upvoter list de-anonymises the whole history.
2. **Crypto-shredding does not fix this.** Deleting `salt_u` leaves the same pseudonym on every entry, so the history stays linked and re-identifiable. See CJEU *Breyer* (C-582/14, 2016) and EDPB Guidelines 02/2025 on blockchains [number unverified].
3. **Wrong adversary for blind signatures.** Product Hunt sees the logged-in vote request anyway. Privacy is therefore against the *public*; blind signatures and ZK add nothing there. Their only real use here is proving the *operator* did not stuff votes.

### (a) One account, one vote per product: build this now

```
k_u   = 32 random bytes per account (mutable table, KMS-wrapped)
nf    = HMAC-SHA256(k_u, "ph-kitty/v1.1/nf" || 0x00 || u64be(product_id))
cl    = HMAC-SHA256(k_epoch, "ph-kitty/v1.1/cl" || 0x00 || cluster_id || u64be(product_id))
entry = { type:"vote.cast", product, nf, cl, bands, weightBp, tsBucket }
```

- **Public rule:** per `(product, nf)`, events must alternate cast → retract → cast. Two live casts make the log invalid.
- **Cluster damping:** `cl` lets anyone count `k` for `d_cluster` within a product, but is unlinkable across products.
- **Erasure:** deleting `k_u` makes that account's nullifiers unlinkable to each other and to the person. This is what the draft claimed but did not deliver.
- **Receipt:** show each user their `nf` and inclusion proof. They can check their own vote was counted.
- **Timing:** for pseudonymous votes, bucket `ts` to 60 s and shuffle within the batch. Exclude them from the UI upvoter list, or the join returns.
- **Public mode:** add an optional `handle` field, which is linkable by choice.

**What this cannot do:** prove that each `nf` belongs to a real account. The operator can mint nullifiers. Two fixes exist.

- **Now: sampled audit.** A witness under NDA samples `n` entries and the operator opens `k_u` against the account database. Detection probability is `1 − (1 − f)^n`; with `n = 300`, 1% stuffing is caught with about 95% probability.
- **Deferred: ZK membership (Semaphore-style, v4, 2024).**
  - Mechanism: a client-held secret, a Merkle root of account commitments on the ledger, a nullifier of `Poseidon(scope = product, secret)`, and a Groth16 proof generated in the browser in seconds.
  - Blockers: users must manage keys, with loss and recovery to solve. Per-account weighting and retroactive fraud-zeroing need linkage, which this design removes.
  - Scope: at most an opt-in for FOSS_PURE flat +1 votes.

**Cost, stated honestly:** the public can no longer recompute `T` from cross-product history. Diversity and `ringRisk` become operator-attested bands.

### (b) The score is the correct function of the ledger: no ZK needed

If every input is public, recomputation *is* the proof. So make the inputs public and the arithmetic exact.

- **Entry content:** each vote carries `bands` and `weightBp`. `weightBp` comes from an integer lookup table whose hash is in `algo.publish`.
- **Verification:** the score is `Σ weightBp`, checked with one SQL `SUM`.
- **Fix the reference code:** `Math.exp`, `Math.sqrt` and `round4` on doubles are not bit-reproducible, because ECMAScript does not require correctly rounded `exp`. Replace them with tables.

**Limit:** this proves the arithmetic, not the truth of the inputs. `ringRisk` and `timingEntropy` come from private data.

- **Deferred:** a zkVM (RISC Zero, SP1) could prove nightly that committed private features produced the bands. It still would not prove the features are true.
- **Research-grade:** graph ring-detection in ZK.

### (c) This voter is in cohort X

| Stage | Mechanism | Caveat |
|---|---|---|
| **Now** | Coarse bands inside the entry (age 4 × verification 3 × trust 3 = 36 cells), operator-attested and spot-audited as above | Band combinations are quasi-identifiers (Sweeney, 2000). Suppress any per-product cell with fewer than 5 votes, and never publish per-account `factorsBp`. |
| **Defer** | One issuer key per cohort with publicly verifiable blind-RSA tokens (RFC 9474; Privacy Pass RFC 9576/9578) | Unlinkability holds only if issuance and redemption are decoupled in time. Over-issuance is still checked only through issuance counts. |
| **Defer** | BBS selective-disclosure credentials (CFRG draft, status [unverified]) | Same key-management burden as Semaphore. |
| **Research** | ZK proof that a trust band was derived correctly from private behaviour | None of this is deployable today. |

### Test vectors to ship

Compute and commit these with fixed `k_u = 0x00..1f`:

1. `nf` for `product_id = 1` and for `product_id = 2`; the two must differ.
2. A ledger with a duplicate live `nf`; the verifier must reject it.
3. cast → retract → cast on the same `nf`; the verifier must accept it and count 1.