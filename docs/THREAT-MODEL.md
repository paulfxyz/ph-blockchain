# Threat model, privacy and GDPR

## Adversaries and what stops them

| attacker | attack | defence |
|---|---|---|
| Vote farm / sybil swarm | thousands of fresh accounts upvote a commercial launch | trust factors, `d_burst` on fresh votes, `d_cluster`, public cohort card makes it visible |
| Voting ring | friends upvote each other | ring-risk graph score, reciprocal-edge detection, public attestation |
| Paid upvote marketplaces | real-but-bought accounts | history/diversity/behaviour factors; `why`/`source` mismatch; community reporting |
| Operator tampering (incl. PH) | edit/delete/backdate a vote | hash chain, Merkle inclusion + consistency proofs, witnesses, OpenTimestamps |
| Split view | show journalists a different log | witness cosignatures; clients require k-of-n |
| Sabotage | flood a rival with bot votes to get it penalised | damping applies to the offending fresh votes only; honest votes never lose weight (tested) |
| Tier gaming | fake "free and open source" claim | verified licence + repo control + crawler evidence + challenge window + public strikes |
| Algorithm capture | quiet parameter changes | `algo.publish` event precedes activation; governance process |
| Doxxing / harassment | vote history used against people | see below |

## Privacy and GDPR

Public per-vote records are the core idea and also the main risk. Our position:

1. **Product Hunt upvoter lists are already visible on launches, to our knowledge.** The ledger adds time, structured reason, and a verifiable history; it must not add new personal data.
2. **No personal data on any immutable chain.** The log stores `voter = HMAC-SHA256(salt_u, user_id)` (or the public handle for users in public mode). The salt lives in a mutable table.
3. **Erasure by crypto-shredding.** Deleting `salt_u` makes historic entries unlinkable to the person while aggregate counts stay verifiable. Whether this satisfies Art. 17 depends on counsel and the DPA; we flag it as a legal question, not a solved one (EDPB guidance on blockchains is explicitly cautious).
4. **Public vs pseudonymous mode** is a user choice for the *identity link*. Weighted scoring uses the same inputs either way. Pseudonymous accounts are still tested and still have cohort labels.
5. **No raw network identifiers** (IPs, device IDs) are ever published. Only salted, rotating cluster IDs.
6. **"Why" is optional** and never required to vote.
7. **Public accusation is a harm.** Failed automated tests produce review flags, not public labels. Only reviewed, appealable states are published.
8. **Minors, sensitive categories, legal holds**: out of scope for v1; the spec requires a legal review before launch.

## What would make us stop

If the legal review concludes public per-vote identity cannot be offered lawfully in the EU/UK, fall back to pseudonymous-by-default with public aggregate cohorts. The ledger, algorithm and proofs survive unchanged. That is the reason for the HMAC design.
