# Blockchain options, compared honestly

Short version: for a vote ledger, a transparency log with independent witnesses gives the same tamper-evidence as a permissioned blockchain at roughly a tenth of the operating cost, and puts no personal data on a permanent global copy. A public chain is useful for one thing here: a tiny, optional root registry.

| Option | Throughput | Cost per year (order of magnitude) | Finality | What goes public | Erasure | Verdict |
|---|---|---|---|---|---|---|
| Transparency log + witnesses + anchors (RFC 9162, C2SP, Tessera) | 10^3 to 10^4 events/s | about $2k to $10k infra (about $60 to $150/month) | 1 to 5 s cosigned | Whatever the operator serves; leaves hold commitments, not identity | Possible: keep identity out of leaves, crypto-shred the linking key | **Recommended** |
| Permissioned BFT (CometBFT, Hyperledger Fabric) | 10^2 to 10^3 events/s | about $20k to $100k (4 to 7 validators plus ops) | 1 to 6 s, deterministic | Replicated to every validator, so each validator is a controller | Needs every validator to cooperate | Only if Product Hunt wants shared write authority with partners |
| Public L2, roots only (Base, OP, Arbitrum) | n/a | under $10 | soft 2 s, L1-final in about 15 to 30 min | A 32-byte root | Unaffected | Optional, daily, for non-equivocation |
| Ethereum L1, roots only | n/a | about $20 to $700 | about 13 min | A 32-byte root | Unaffected | Possible but unnecessary |
| Every vote on-chain | L1 about 15/s; L2 about 10^2/s shared | L2 about $0.4M to $3.6M at 1M votes/day | 2 s soft, minutes hard | Permanent global copy of every vote | Impossible | **No** |

Cost figures are orders of magnitude and fee-volatile. They come from the model reviews in [RESEARCH.md](RESEARCH.md) and should be validated before budgeting.

## Anchoring: what each mechanism proves, and what it does not

| Mechanism | Precision | Proves | Does not prove |
|---|---|---|---|
| Witness cosignatures (C2SP tlog-witness) | seconds | The new root extends the old one, seen by time T, and there is one view (if fewer than 2k-n witnesses collude) | Anything if enough witnesses collude |
| RFC 3161 timestamp (2 independent TSAs, one eIDAS-qualified) | seconds | The hash existed at the TSA's time | Uniqueness: the operator can stamp two conflicting roots. Tokens expire and need re-stamping (RFC 4998). |
| OpenTimestamps (Bitcoin) | about hours (plus or minus 2 to 3 h) | The root existed before a Bitcoin block | Uniqueness, and fine-grained time. It does not prevent split views. |
| Daily L2 root contract (`submit(size, root)` reverts unless size increases) | minutes | Public non-equivocation for about $4/year | Entry-level correctness. A single sequencer can censor until L1-final. |

Two corrections to the v0.1 draft: OpenTimestamps is roughly hourly with hours of uncertainty, not "every 10 minutes", and anchoring a root does not stop a rewrite or a split view. Only witnesses (or a registry contract that accepts one root per size) give non-equivocation.

## Recommendation

1. Every checkpoint (5 to 10 s): require k-of-n witness cosignatures. 5-of-7 recommended; 3-of-5 is safe only if no witness ever colludes.
2. Every checkpoint or every 60 s: RFC 3161 tokens from two TSAs.
3. Hourly: OpenTimestamps to at least two calendars, upgraded proofs published beside the tiles. Present as long-term evidence that does not depend on Product Hunt, not as real-time proof.
4. Daily, optional: root registry contract on an L2.
5. Never per vote on-chain. A pseudonymous identifier stays personal data while the key exists, and a public chain cannot be edited.

Who should witness: independent parties across jurisdiction, cloud provider and incentive (a FOSS-interested body, a university security group, an archive or press organisation, a maker-community organisation, plus existing public witness operators). Exclude Product Hunt, its investors and its vendors.

## What the word "blockchain" is doing in the name

The playful name stays (the logo is a cat in thick glasses; the spec is an RFC 9162 log). Sigstore's Rekor v2 moved to the same tile-backed design on Trillian-Tessera ([Sigstore blog](https://blog.sigstore.dev/rekor-v2-ga/)), and Certificate Transparency has run this way since 2013. If a reviewer asks "where is the consensus mechanism", the answer is: there is none, on purpose. Consensus is for deciding what is true; a transparency log only makes it impossible to hide what was said.
