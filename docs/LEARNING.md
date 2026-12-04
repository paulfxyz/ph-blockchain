# Learning pack

For makers, journalists, engineers and lawyers who want to understand every claim in this project, and to check it themselves. Run `npm run lab` for the executable parts of the exercises. Adapted from the Kimi review (see [RESEARCH.md](RESEARCH.md)) and updated for protocol v1.1.

## Learning path

1. Verify: hashes, canonical JSON, leaves, roots, inclusion, offline verification.
2. Understand trust: checkpoints, witnesses, split views, and what timestamping proves.
3. Replay scoring: integer weights, caps, tiers, simulations, governance events.
4. Attack the design: sybils, rings, tier gaming, cohort differencing, operator equivocation.
5. Operate responsibly: DPIAs, de-linking experiments, appeals, differential privacy, witness failure, incident response.

Each level ends with a machine-checked exercise and a one-page "what this does not prove" note.

## Six diagrams

### 1. Two planes
```
PRIVATE PLANE                         PUBLIC PLANE
account / IP / device                 random vote ref
trust inputs / review evidence  --->  product + time bucket + bands + nullifier
mutable opt-in identity         --->  Merkle log -> checkpoint -> witnesses
        |                                      |
        +-- erasure / appeal controls           +-- roots only -> timestamps
```

### 2. Four-leaf Merkle proof
```
                 ROOT
             /          \
          h01            h23
         /  \           /   \
       h0    h1       h2*    h3 [proof]
                       e2*
       proof for e2 = [h3, h01]
```

### 3. Checkpoint verification
```
sequencer -> checkpoint -> witness A ┐
                        -> witness B ├-> k-of-n -> client
                        -> witness C ┘
client A <------ compare checkpoints ------> client B
```

### 4. Identity withdrawal
```
public opt-in -> mutable handle sidecar -> public UI
                     |
withdraw -> remove sidecar + indexes -> destroy linkage key
         -> notify downstream recipients -> keep only the assessed residual event
```

### 5. Cohort differencing
```
Query A: all matching voters             = 100
Query B: A without phone-verified voters =  99
A - B: one phone-verified voter          =   1  -> fixed reports + suppression
```

### 6. Appeal and correction
```
vote -> review flag -> weight held -> notice -> human appeal
  |                                               |
  +--------------- immutable event history -------+-> restore event -> regenerated card
```

## Glossary (40 terms)

1. **Hash**: a fixed-length fingerprint that changes unpredictably when its input changes.
2. **Canonicalisation**: rules that make equivalent data serialise to exactly the same bytes.
3. **Hash chain**: records that each commit to the previous record's hash. (v1.1 drops it from leaves; consistency proofs replace it.)
4. **Merkle tree**: a tree of hashes that authenticates many records with one root.
5. **Leaf**: the hash committing to one log entry.
6. **Root hash**: the top hash committing to the whole tree.
7. **Inclusion proof**: sibling hashes showing a particular entry belongs to a claimed root.
8. **Consistency proof**: evidence that one signed tree is an append-only extension of another.
9. **Transparency log**: an append-only service designed so unauthorised history changes are detectable.
10. **Sequencer**: the component that orders entries and builds the tree.
11. **Checkpoint**: a signed statement of a log's size and root.
12. **Witness**: an independent party that verifies and cosigns checkpoints.
13. **Cosignature**: a witness's signature endorsing a checkpoint it verified.
14. **Split-view attack**: showing different people incompatible histories.
15. **Gossip**: comparing checkpoints among clients and witnesses to detect inconsistency.
16. **Anchoring**: committing a log root to an external timestamp system.
17. **OpenTimestamps**: Bitcoin-backed existence proofs, batched, with hours of precision.
18. **Commitment**: a value that fixes later verification to particular content.
19. **Ed25519**: the modern signature scheme used to sign checkpoints.
20. **Replay**: recomputing outputs deterministically from recorded inputs and parameters.
21. **Sybil attack**: one operator creating many apparently independent accounts.
22. **Voting ring**: accounts coordinating reciprocal upvotes.
23. **Trust score**: a model's estimate of how much weight an account's vote deserves.
24. **Weight**: a vote's numerical contribution to a score.
25. **Basis point**: one ten-thousandth; used so signed data has no floating point.
26. **Cohort**: a group defined by a shared attribute such as account age.
27. **Transparency card**: a product-level explanation of classification, scoring and aggregate vote patterns.
28. **Cluster cap**: a rule limiting how much linked accounts can add in total.
29. **Pseudonymisation**: replacing identifiers while keeping the possibility of re-linking with extra information.
30. **Anonymisation**: processing so a person is no longer identifiable by any means reasonably likely to be used.
31. **HMAC**: a keyed hash used to make keyed pseudonymous references.
32. **Nullifier**: a per-context keyed value that prevents double use without revealing who used it.
33. **Crypto-shredding / de-linking**: destroying keys so keyed references become unlinkable.
34. **Data minimisation**: publishing only what a defined purpose needs.
35. **Lawful basis**: the legal ground that permits a specific processing purpose.
36. **DPIA**: a structured assessment of high-risk processing.
37. **k-anonymity / suppression**: releasing only groups of at least k records.
38. **Differential privacy**: a formal bound on how much one person's data can change a released output.
39. **Goodhart's law**: a measure that becomes a target stops being a good measure.
40. **Re-identification**: linking apparently anonymous data back to a person.

## Twelve myths versus reality

| # | Myth | Reality |
|---|---|---|
| 1 | "The ledger proves votes are genuine" | It proves the committed records were not silently changed, not that the voters were honest |
| 2 | "Immutable means accurate" | False data can be immutably false |
| 3 | "A hash contains no personal data" | A hash can stay linkable and personal in context |
| 4 | "Deleting a salt always satisfies erasure" | Residual context and public copies can still identify someone. That is why leaves hold no identity |
| 5 | "Witnesses make it decentralised" | They stop unilateral rewriting; they do not create open consensus |
| 6 | "k-of-n witnesses automatically defeat split views" | Only for the right k (2k-n colluders can fork), and with independent witnesses and a client that enforces |
| 7 | "OpenTimestamps proves the exact server time" | It proves existence before a Bitcoin block, plus or minus hours, and does not prevent two conflicting stamps |
| 8 | "Open algorithms are automatically fair" | Fairness depends on inputs, errors, objectives, governance and who is harmed |
| 9 | "More public data means more accountability" | It can mean surveillance, harassment and gaming |
| 10 | "k-anonymity makes arbitrary filters safe" | Differencing and background knowledge defeat it |
| 11 | "Differential privacy protects raw public rows" | It protects defined aggregate releases, not publication of rows |
| 12 | "Flat +1 is sybil-resistant because the product is open source" | A licence says nothing about whether an account is an independent person |

## Thirty questions

1. **Is this a cryptocurrency?** No token, no transfers, no investment asset.
2. **Why "blockchain" then?** The logo is playful; the spec correctly says transparency log.
3. **Why drop the hash chain from entries?** Consistency proofs already prove append-only; a chain blocks parallel sequencing. The explorer's "blocks" are `block.seal` entries.
4. **Can Product Hunt secretly edit a vote?** Not without invalidating later commitments or showing an inconsistent history to someone who checks witnessed checkpoints.
5. **Can it silently exclude a vote?** Inclusion proofs cannot show completeness. Receipts with a deadline, canary votes and monitors are the answer.
6. **What does a receipt add?** A signed promise of inclusion that you can demand once the deadline passes.
7. **Do witnesses see voter identities?** No; they see checkpoints (size and root).
8. **Why anchor anywhere else?** An external anchor adds evidence against later backdating; it does not stop split views.
9. **Are votes written to Bitcoin?** No; at most a batched root is timestamped.
10. **Can anyone verify offline?** Yes: hashes, proofs, signatures and the arithmetic of published integer weights.
11. **Can anyone reproduce trust scores?** Not the private inputs; that boundary is stated, and auditors fill the gap.
12. **Why not publish those inputs?** They would expose behaviour and investigations, and help attackers.
13. **Is my handle public by default?** No.
14. **Is my reason public?** Only if you opt in or as part of a protected aggregate.
15. **Can I withdraw public mode?** Yes; display stops and the sidecar link is removed.
16. **Does withdrawal erase every mirror?** No one can promise that; the system will tell you exactly what remains.
17. **What remains after de-linking?** A pseudonymous event with a random ref, subject to a residual-identifiability assessment.
18. **Why not delete the leaf?** Deleting breaks append-only verification; the safer move is not to put identity in the leaf.
19. **Are cohort reports anonymous?** Not automatically; they use fixed buckets, suppression and optional DP.
20. **Why suppress small cells?** To avoid singling out.
21. **Why add noise?** Properly budgeted DP limits what a release reveals about any one person.
22. **Does a low trust score mean cheating?** No; it may just be a new account.
23. **Why hide individual trust scores?** Permanent public reputation labels invite harassment.
24. **Why does FOSS get a bonus?** It is a policy preference, labelled as such, with a neutral setting.
25. **Can FOSS be brigaded?** Yes, which is why the default policy is gated and why audit signals apply to every tier.
26. **Can a rival sabotage a commercial launch?** Floods cannot reduce honest weights; they can still create bad optics, which is a reviewer's job to read correctly.
27. **Can makers game FOSS classification?** Yes, so classification is bonded, monitored and reversible.
28. **How are algorithm changes governed?** `algo.publish` at least 14 days before activation, versioned replay.
29. **What happens after a successful appeal?** A restore event; no badge remains.
30. **What is the minimum viable success?** Independent verification, useful aggregate transparency, working appeals, and no avoidable public voter profiling.

## Eight exercises

Run `npm run lab` to see the executable ones.

### 1. Reproduce the sample root
`npm run verify`. Then change only the algorithm version in `examples/ledger.sample.json` and explain why the root must change even though no vote changed.

### 2. Tamper and localise the damage
Edit one `product` field in `examples/ledger.sample.json` without touching anything else. Verification fails with a root mismatch at the checkpoint covering that entry. Rebuild the whole tree yourself and ask why a witness would still refuse the rewritten history.

### 3. Verify a four-leaf proof by hand
```text
h0 = SHA256(00 || JCS(e0))      h1 = SHA256(00 || JCS(e1))
h2 = SHA256(00 || JCS(e2))      h3 = SHA256(00 || JCS(e3))
h01 = SHA256(01 || h0 || h1)    h23 = SHA256(01 || h2 || h3)
root = SHA256(01 || h01 || h23)
```
For e2 the proof is `h3`, then `h01`. Check against `test/vectors.json`.

### 4. Detect a split view
Make two checkpoints of the same size and different roots, sign both with the same key, and show that witnesses cosign at most one. Then imagine all witnesses collude, and see why independence matters (`scripts/gen-splitview.js`).

### 5. De-link honestly
Generate 100 nullifiers with `src/privacy.js`, destroy one account's key, and confirm nobody can link its votes. Then attach an exact time, a handle and a rare reason to one event and explain why you have not anonymised anything.

### 6. Break a cohort report, then repair it
Query counts `all = 100`, `not-phone = 99`, and identify the phone-verified voter. Replace arbitrary filters with the fixed report, add seeded Laplace noise, and measure error over 1,000 seeds.

### 7. Forge a sybil attack and meet the FOSS exception
100 honest ballots, then 600 fresh farm ballots. On COMMERCIAL they add about 6 points; on FOSS under `flat` they add 600; under `gated` about 10; under `floor` about 216. Decide which policy you would defend in public and why.

### 8. Run an appeal without rewriting history
Zero a ballot with `weight.adjust`, publish the product-level correction, then append a restore event. Replay: old roots stay valid, current scores change, and no accusation remains.

## Five beginner analogies

- Merkle log: a notebook where every page's seal depends on all the pages before it, so quietly changing page 3 shows up in every later seal.
- Inclusion proof: showing a few branch labels from a family tree instead of bringing every relative to prove where someone belongs.
- Witness: several independent shopkeepers signing today's closing total so the shop cannot show each customer a different ledger tomorrow.
- De-linking: throwing away the only key to a labelled safe, while remembering a photograph of the safe's surroundings may still say whose it is.
- Differential privacy: reporting a neighbourhood's noisy headcount so readers learn the crowd size without learning whether one neighbour attended.
