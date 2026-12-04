# Privacy, law and openness modes

Not legal advice. This document is an engineering and policy design written to be handed to counsel and a DPO. Anything we could not verify is marked.

## 1. The headline decision

v0.1 published a stable pseudonym, an exact timestamp, a `why` code, trust factors, cohorts and test results for every voter, and claimed "this adds no new personal data". Four of the five model reviews, independently, said that is the biggest design flaw. We could also not verify that Product Hunt upvoter identities are publicly displayed at all: the public GraphQL API exposes a `votes` connection on a post ([API reference](https://api-v2-docs.producthunt.com/query/post/)), but third-party SDK documentation says voter user information is redacted for non-owners ([producthunt-sdk](https://pypi.org/project/producthunt-sdk/)). So the line "upvoter lists are already visible" was removed and the design assumes they are not.

New default: pseudonymous-open. Everything about the vote is public (product, time bucket, bands, algorithm version, proof); nothing public identifies the account. Identity is an opt-in, revocable, mutable layer on top. The three modes:

| Mode | What is public | Who it fits | Legal and safety risk |
|---|---|---|---|
| A. Pseudonymous open (default, recommended) | Random vote ref, per-product nullifier, banded inputs, bucketed time. No handle, no stable cross-product id. | Everyone | Lowest. Still personal data while the operator holds keys. |
| B. Opt-in public identity ("Open Hunters") | A handle bound to chosen votes, through a mutable sidecar outside the log | Voters who want to be seen; FOSS communities | Moderate. Needs granular, withdrawable consent. |
| C. Full open book (stable handles, exact times, reasons for everyone) | Everything | Nobody should start here | High. Harassment, maker pressure, GDPR objection and erasure problems. Documented, not recommended. |

Maker pressure is a concrete reason for A: with public voter lists a founder can see who did not vote for them, and an employer or investor can demand proof-of-vote.

## 2. Two planes

```
PRIVATE PLANE: account, IP, device, trust inputs, review evidence, k_user keys, opt-in identity
                      │
                      │  outbox (banded values only)
                      ▼
PUBLIC PLANE:  vote ref (random 128-bit) · nullifier (per product) · cluster tag (per product) · ageBand/trustBand · ts (minute)
```

Implemented in `src/privacy.js`:

- `nf = HMAC-SHA256(k_user, "ph-kitty/v1.1/nf" || 0x00 || product)`: enforces one live vote per account per product (public rule: cast, retract, cast), unlinkable across products.
- `cl = HMAC-SHA256(k_epoch, "ph-kitty/v1.1/cl" || 0x00 || clusterId || product)`: lets anyone count linked votes inside one product, unlinkable across products.
- Banding: age in 4 bands, trust in 5 bands, verification not published per vote. Exact vectors would re-link votes across products.
- Time: bucketed to 60 seconds. Pseudonymous votes should also be excluded from any UI upvoter list or a timing join returns.

What this does not do: prove that each nullifier belongs to a real account (the operator holds the mapping and could mint nullifiers). Mitigation now is sampled audits: a witness samples `n` entries and the operator opens `k_user` against the account database; with `n = 300`, 1% stuffing is caught with about 95% probability. Deferred: Semaphore-style zero-knowledge membership proofs, at most as an opt-in for FOSS flat votes, because users must manage keys and per-account weighting and fraud-zeroing need linkage which that design removes.

Cost, stated honestly: with this design the public can no longer recompute account trust from cross-product history. Diversity and ring risk become operator-attested bands. The public can verify inclusion, consistency, signatures, algorithm version, and the sum of published integer weights. Reproducing trust scores requires private inputs, so independent auditors and a published methodology fill the gap.

## 3. Pseudonymisation is not anonymisation

- GDPR Art. 4(5) treats pseudonymisation as a safeguard, not anonymisation; Recital 26 requires assessing all means reasonably likely to be used for identification.
- The EDPB's Guidelines 02/2025 on blockchain processing recommend keeping personal data off-chain and warn that erasing off-chain data may only prevent future identification; they prefer permissioned designs ([EDPB](https://www.edpb.europa.eu/documents/guideline/guidelines-022025-on-processing-of-personal-data-through-blockchain_en)). Adopted 8 April 2025 for consultation; the final version was adopted in July 2026.
- The CJEU held on 4 September 2025 in C-413/23 P (EDPS v SRB) that pseudonymised data are not necessarily personal data for every recipient; identifiability is assessed from the recipient's perspective ([EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=celex:62023CJ0413)). That helps a witness that receives only a checkpoint; it does not help the operator, which holds the key.
- Crypto-shredding done properly: independent random 256-bit `k_user` in a KMS; erasure deletes the key, backups, replicas, caches, identity mappings and raw anti-abuse evidence no longer required, with a tested completion record. Call the result "cryptographically de-linked", never automatically "erased" or "anonymous". A single global salt is unacceptable.
- With mode A, there is nothing in a leaf for erasure to chase: no handle, no user id, a random ref, a per-product nullifier. De-linking the key makes an account's nullifiers unlinkable to each other and to the person.

## 4. Lawful basis, per purpose

| Processing | Plausible basis | Qualification |
|---|---|---|
| Recording and showing a vote to the voter | Art. 6(1)(b), where necessary for the service | Does not cover public historical disclosure |
| Security, duplicate-vote prevention, fraud investigation | Art. 6(1)(f), documented legitimate-interests assessment | Necessity, balancing, retention limits, Art. 21 objection handling |
| Stable public voter history (mode B) | Art. 6(1)(a) consent | Optional, granular, withdrawable, no loss of basic voting |
| Public handle and public `why` | Separate opt-in consent | Explain mirrors, search engines, harassment and withdrawal limits first |
| Device fingerprinting or terminal identifiers | GDPR basis plus ePrivacy Art. 5(3) | The strictly-necessary exemption is narrow |
| Public per-account trust or test attestation | No demonstrated necessity | Removed from the protocol |
| Witness and timestamp distribution of a root | Usually legitimate interests, if the root is non-identifying | Witnesses receive checkpoints only, never voter payloads |

Also relevant: ePrivacy Directive 2002/58/EC, DSA (Arts. 17, 20, 24, 27 depending on status; the DSA does not generally require a public per-voter ledger), UK GDPR and DPA 2018, CCPA/CPRA (do not describe disclosure as a "sale" or "share" without analysis). Controller roles (Art. 26 versus Art. 28) are decided by facts, not README labels; CJEU C-604/22 IAB Europe (7 March 2024) is the relevant joint-controllership authority. A mirror that downloads identifiable histories is likely its own controller. Deliberately sending data to an overseas witness can be a Chapter V transfer (use SCCs, Implementing Decision (EU) 2021/914, plus a transfer assessment).

## 5. Retention schedule (starting limits, to be set by counsel)

| Data | Maximum | Disposition |
|---|---|---|
| Raw IP security logs | 7 days, unless an active incident | Delete or aggregate |
| Detailed security investigation logs | 30 days after incident closure | Delete |
| Device and network cluster features | 90 days rolling | Recompute or delete |
| Private fraud-case evidence | 24 months after closure, subject to legal-claims assessment | Delete or restrict under a documented hold |
| Public identity projection (mode B) | Until withdrawal, account closure or inactivity review | Remove and de-link |
| Public minimised vote events | Retained after a documented necessity and residual-identifiability assessment | Preserve root and proof integrity where lawful |
| Consent and rights-request records | Limitation period justified by law | Restricted compliance archive |

Monthly public per-account snapshots are removed entirely. Strong ID must not be a routine path to a perfect trust score; it is disproportionate for ordinary voting and creates exclusion and breach risks.

## 6. Cohort reports without singling anyone out

The v0.1 API let anyone compose arbitrary cohort filters. That is a differencing attack waiting to happen: a filter returns 100 votes, the same filter excluding phone verification returns 99, and one voter's verification status is revealed; a third query adds `why=uses-daily` and reveals their reason. `src/reports.js` implements the replacement, and `test/privacy.test.js` demonstrates the attack and the repair.

- Fixed, non-overlapping reports only (age, verification, trust band). No `cohort=` query composition in the API.
- No report for a launch with fewer than 100 votes; individual votes remain public as unlinkable events.
- Suppress cells below 20, plus complementary suppression when subtraction would reveal a hidden cell.
- Never publish per-account trust, cluster ids, test outcomes or exact ages.
- Optional differential privacy: seeded Laplace noise with epsilon = 1 per launch report, split evenly across the cuts (0.25 each across four fixed reports), with a documented cross-launch budget. The seed is published so the report can be re-derived and audited. Noisy counts followed by exact-count suppression are not automatically safe; use a DP thresholding mechanism where suppression itself could leak.
- k-anonymity and l-diversity do not make arbitrary filters safe; DP protects defined aggregates, not publication of raw rows.

## 7. Harassment, minors and sensitive categories

Defaults: no public retraction history tied to a person; no public trust bands, ring-risk labels, cluster membership or failed tests; no public voter leaderboard or downloadable stable voter history; no public `maker-asked` attribution without separate consent; no public-mode voting for accounts reasonably believed to be minors; no public identity or reason for categories that reveal health, sexuality, religion, politics or union membership; a report control for harassment, impersonation, coercion and unwanted exposure. GDPR Art. 8 sets a consent age between 13 and 16 by Member State and concerns consent for information-society services; age assurance must be proportionate (do not collect identity documents from everyone).

The optional `why` reason is new personal data even when chosen from chips. It stays optional, voter-chosen, and is not shown in public rows unless the voter opts in.

## 8. DPIA outline

1. Purpose-by-purpose data-flow maps including witnesses, mirrors, crawlers and support tools.
2. Lawful-basis and legitimate-interests assessments.
3. Necessity and less-intrusive alternatives, especially aggregate-only publication.
4. Identifiability analysis per release and adversary.
5. Harassment, discrimination, minors, sensitive-category and anti-fraud error risks.
6. Retention, key management, mirror notification, incident response.
7. Security (Art. 32) and data protection by design (Art. 25).
8. Residual-risk acceptance by named owners; if high, consider Art. 36 prior consultation.

## 9. Rights workflow

Verify proportionately, locate through the private mapping, preserve appeal evidence, assess basis and exceptions, hide or de-link or delete or explain refusal, append correction or restoration events, notify downstream recipients where required, provide a human review route. Target Art. 12(3)'s one month and log every action. Withdrawal of public mode: disable display, destroy the linkage and private mappings no longer needed, remove handles from projections and search indexes, append a non-identifying status event if needed, notify downstream controllers where Art. 17(2) applies, and tell the user exactly what remains. Do not promise deletion from third-party mirrors you do not control.

Fraud appeals need notice, specific reason codes, an understandable explanation, human review, restoration of weights and correction of downstream cards. A successful appeal must leave no public "former cheater" badge: the log shows a weight change with a reason code, never an offender registry.
