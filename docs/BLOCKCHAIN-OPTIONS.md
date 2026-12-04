# Blockchain options, compared honestly

Product Hunt needs: public verifiability, tamper evidence, cheap writes, low latency, a privacy story, and no dependency that can take the site down. "Blockchain" is the brand; the engineering question is *which trust model*.

| Option | Trust model | Cost / write | Throughput | Verdict |
|---|---|---|---|---|
| **A. Transparency log** (RFC 9162 Merkle log, e.g. [Trillian-Tessera](https://github.com/transparency-dev/tessera)) + witnesses | Operator can't rewrite history without being caught by witnesses | ≈ 0 | 10⁴–10⁵/s | **Phase 1. Recommended core.** |
| **B. Public timestamp anchoring** (OpenTimestamps → Bitcoin; optional daily root on an Ethereum L2 such as Base/Optimism) | Independent of Product Hunt entirely | cents per day for batched roots | n/a (roots only) | **Phase 1–2. Add on top of A.** |
| **C. Permissioned BFT chain** (CometBFT, Hyperledger Fabric) with validators: PH + community orgs | Tolerates < 1/3 faulty validators | low | 10³–10⁴/s | **Phase 3, optional.** Real federation if PH wants shared custody. |
| **D. Each upvote as an L1/L2 transaction** | Maximal | $0.001–$5+ and gas spikes at launch time | 10–100/s | Rejected: cost, latency, permanent PII on-chain, cannot erase. |
| **E. Own public PoW/PoS chain + token** | Open | high | low | Rejected: invites speculation; solves nothing A+B don't. |
| **F. Verifiable DB (immudb, QLDB-style)** | Operator-attested | low | high | Fine internally; weaker for public proof than A+B. |

## Recommendation

**A + B now, C if governance demands it.**

- A gives continuous public proofs (inclusion, consistency).
- B makes it impossible even for Product Hunt to backdate or rewrite history *without a third party noticing*, at almost no cost.
- Settling roots (not votes) on an L2 buys "it is on a chain" for the marketing, with none of D's problems.
- Keep personal data **off any immutable chain**. The ledger holds salted pseudonymous references; erasure = destroy the salt (crypto-shredding).

## What we deliberately do not do

- No token. No coin. No NFT. Kitties are not for sale.
- No consensus theatre: one operator with witnesses is a *transparency log*, and we say so. Call it a blockchain in the logo; be precise in the spec.
