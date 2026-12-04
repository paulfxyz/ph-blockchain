## Timestamps and anchoring

### What the draft gets wrong

1. **"Stamped on Bitcoin every 10 minutes" overstates precision.** OpenTimestamps (OTS) calendars aggregate submissions and commit roughly hourly. Bitcoin header time is only loosely constrained (above the median of the past 11 blocks, under network time + 2 h). Honest precision is about ±2–3 h, which cannot settle a dispute about the daily reset.
2. **Anchoring does not stop rewrites or split views.** RFC 3161 and OTS prove existence-before, not uniqueness, so the operator can stamp two conflicting roots. Only witness cosignatures or a root-registry contract give non-equivocation. The BLOCKCHAIN-OPTIONS claim for option B is false as written.
3. **No lower bound on time.** Nothing proves a checkpoint was created after a given moment. Fix: embed the latest drand round or Bitcoin block hash in each checkpoint.
4. **The checkpoint format is not C2SP-compatible.** C2SP `tlog-checkpoint` has origin, size and a base64 root; time lives in the `tlog-cosignature` (`cosignature/v1`) signed timestamp. Drop the fourth line and the hex.

### Options (figures are orders of magnitude; fees are volatile, so treat them as [unverified])

| Option | Cost per anchor | Latency / finality | Trust assumption | Proves | Does NOT prove |
|---|---|---|---|---|---|
| **Witness cosignature** (C2SP `tlog-witness`) | ≈ $0 | 1–5 s | k-of-n witnesses honest, with sane clocks | Root is consistent with the prior one, seen by time T, and is the only view | Anything if k witnesses collude |
| **RFC 3161** (2001) TSA; eIDAS Art. 41 qualified stamps | Free (e.g. FreeTSA, Sigstore TSA) to about €0.01–0.30 for qualified | <1 s | One TSA's key and clock | Hash existed at TSA time, to the second, with legal presumption in the EU | Uniqueness. Tokens also expire with the cert and need re-stamping (RFC 4998) |
| **OpenTimestamps** (Todd, 2016) | $0 (calendars pay; a self-funded Bitcoin tx is about $0.3–5) | Pending in 1 s; confirmed in 1–6 h; 6 confirmations ≈ 1 h more | Bitcoin PoW; calendar availability until the proof is upgraded | Existed before block B (±2 h) | Uniqueness, fine-grained time |
| **L2 root** (Base/OP, post-EIP-4844) | About $0.001–0.01 | Soft 2 s (single sequencer); L1-final in about 15–30 min | Centralised sequencer until the batch is L1-final; then Ethereum | Existence, plus uniqueness if a contract enforces one root per size, strictly increasing | Entry-level correctness; sequencer may censor |
| **Ethereum L1 root** | About $0.05–2 (≈25–50k gas) | About 13 min | Ethereum PoS | As for L2, with fewer parties | Same |
| **Every vote on-chain** | L2: $0.001–0.01 × 1M/day ≈ $0.4–3.6M/yr. L1: infeasible, since 1M/day is about the whole chain's capacity | 2 s soft | Chain | Ordering, by the chain's clock | Voter authenticity; still needs PH to map accounts |

### Recommendation

- **Every checkpoint (1–2 s):** require k-of-n witness cosignatures. This is the primary clock and the only split-view defence.
- **Every checkpoint or every 60 s:** RFC 3161 tokens from 2 independent TSAs, at least one eIDAS-qualified. Second-level precision is what reset-boundary disputes need.
- **Hourly:** OTS to at least 2 calendars. Upgrade the proofs and publish them next to the tiles. Describe this as long-term evidence that does not depend on Product Hunt, not as real-time proof.
- **Daily, optional:** call `submit(size, root)` on a contract that reverts unless `size` is greater than the last one. This gives public non-equivocation for about $4/yr on L2.
- **Never per-vote on-chain.** The HMAC pseudonym remains personal data while the salt exists (see EDPB Guidelines 02/2025 on blockchains).

Verifier rule to paste into the spec:

```
for entry e first covered by checkpoint C_n (prev C_{n-1}):
  require time(C_{n-1}) - SKEW <= e.ts <= time(C_n) + SKEW        # SKEW = 5 s
  time(C) = median(witness cosignature timestamps)
  require C.beacon_round >= round_at(time(C) - 60 s)              # not-before
```

Worked example: a vote with `ts` 23:59:58 that first appears in a checkpoint cosigned at 00:03:10, when the previous checkpoint was cosigned at 00:03:08, is rejected as backdated.

## Architecture comparison for this use case (1M votes/day, bursts of ~300/s)

| | Throughput | Cost / yr | Finality | Privacy | Erasure |
|---|---|---|---|---|---|
| **Transparency log + witnesses + anchors** (Tessera) | 10³–10⁴/s | About $2–10k infra | 1–5 s cosigned | Operator controls what is served; leaves hold commitments | Crypto-shredding, and leaf data can be withheld while hashes remain |
| **Permissioned BFT** (CometBFT; Fabric) | About 10²–10³/s in practice | About $20–100k (4–7 validators plus ops) | 1–6 s deterministic | Replicated to every validator, so each is a controller | Needs all validators to cooperate; otherwise shredding only |
| **Public L2, roots only** | n/a | <$10 | 15–30 min L1-final | Only a 32-byte root is public | Unaffected |
| **On-chain per vote** | L2 about 10²/s shared; L1 about 15/s | $0.4–3.6M (L2) | 2 s soft, minutes hard | Permanent global copy | Impossible |

The log plus witnesses gives the same tamper-evidence as BFT at roughly a tenth of the operating cost. Unlike BFT it cannot stop a bad write, only expose it, which is sufficient for a vote ledger. BFT earns its cost only if Product Hunt wants shared write authority.