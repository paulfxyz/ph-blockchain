## Witnesses, gossip, split-view and completeness

### Three errors in the draft to fix first

1. **The checkpoint is not C2SP-compatible, so no existing witness will cosign it.** C2SP `tlog-checkpoint` requires line 1 to be an origin (e.g. `producthunt.com/kitty-ledger/v1`), line 2 the decimal size, and line 3 the root in **base64**, not hex. The whole thing is wrapped as a C2SP `signed-note`. Drop the timestamp line: the time belongs in each witness's `cosignature/v1` (C2SP `tlog-cosignature`), which signs `time <unix>` plus the checkpoint body.
2. **"k of n defeats split-view" is only true for the right k.** Two conflicting quorums overlap in 2k−n witnesses, and that many colluders are enough to fork.
3. **OpenTimestamps does not stop split views.** It proves a root existed before a Bitcoin block (with hours of latency). An operator can stamp two different roots. Only witnesses, or a single globally ordered anchor slot, give uniqueness.

| n | k | Colluding witnesses needed to fork (2k−n) | Witnesses that can be offline (n−k) |
|---|---|---|---|
| 5 | 3 | **1** | 2 |
| 5 | 4 | 3 | 1 |
| 7 | 5 | 3 | 2 |

The recommendation is 5-of-7. 3-of-5 is safe only if no witness ever colludes.

### What a cosignature does and does not attest

Under `tlog-witness`, the operator sends the old size, a consistency proof and the new checkpoint. The witness checks the log signature and the proof against the last head it stored, then signs. It returns 409 if the old size mismatches. It never sees entries.

| It prevents (for clients enforcing the quorum) | It does not prevent |
|---|---|
| Forks and rewrites: every verifier sees the same append-only prefix | Invalid or fabricated entries, wrong `weightBp`, forged `vote.retract` |
| Rollback and stale heads, via the cosignature timestamp | Backdating `castAt` between two checkpoints (the bound is only "existed before the cosignature time") |
| The need for client gossip | Votes that were never sequenced |

CT's client-gossip design (IETF draft "Gossiping in CT") was never deployed. Witness cosigning replaced it; see Syta et al., "Keeping Authorities 'Honest or Bust' with Decentralized Witness Cosigning", IEEE S&P 2016, and Meiklejohn et al., "Think Global, Act Local", 2020. Production users include Sigsum and the Go checksum database ecosystem.

### Who should witness

A witness stores about 100 bytes of state per log, so the cost is trivial. What matters is independence across jurisdiction, cloud provider and incentive:

- **Existing public witness operators** from the transparency-dev "omniwitness" / Armored Witness network and the Sigsum witnesses (e.g. Glasklar Teknik, Mullvad) [unverified current rosters].
- **One FOSS-interested body**, such as OSI or Software Freedom Conservancy.
- **One university security group.**
- **One archive or press organisation**, such as the Internet Archive.
- **One maker-community organisation.**

Exclude PH, its investors and its vendors.

### How a voter proves inclusion

1. **Receipt (promised inclusion, like CT's SCT).** The vote response returns `sign_PH("kitty-receipt/v1" || leaf_hash || issued_at || deadline)`. Set the maximum merge delay to 60 s; CT uses 24 h.
2. **Offline proof bundle.** After the deadline the client fetches the leaf index, the inclusion proof and a quorum-cosigned checkpoint, and stores them as one file.
3. **Accountability.** A receipt with no inclusion by the deadline is publishable, non-repudiable evidence of misbehaviour.

Three caveats:

- **Outbox backlog.** The draft's "the outbox just grows" silently breaks the deadline. Sign receipts at commit and publish backlog status.
- **Verifier independence.** The verifier must not be PH-served JavaScript. Ship a CLI or browser extension.
- **Pseudonymous voters.** They need their `salt_u` to find their own leaves.

### How monitors detect omission

- **Full replay.** Tail the tiles, recompute the root, and validate each entry against the schema and the active `algo.publish`.
- **Count binding.** Every displayed score states "as of tree size N", and monitors recompute it. A per-product verifiable map makes "all votes for product P" provable.
- **Canary votes.** If PH drops a random fraction p of votes, c canaries detect it with probability 1−(1−p)^c. At p = 1% and c = 500 that is 99.3%. Targeted drops (only rival X's votes) evade canaries that don't vote for X.

### Honest limits

A consistent, fully witnessed log proves that everyone sees what PH committed to. It does not prove that this matches what happened.

- **Dropped before receipt.** A vote rejected or shadow-dropped before a receipt is issued leaves no evidence.
- **Operator-authored entries.** Entries are not voter-signed, so PH can mint votes or retractions for real accounts. The fix is a per-device non-extractable WebCrypto P-256 key, registered through an `account.key` event, that signs each vote intent. Without it, the README's claim should read "tamper-evident record of PH's assertions".
- **Truth of the inputs.** Cluster IDs, `source` and trust factors remain operator testimony.