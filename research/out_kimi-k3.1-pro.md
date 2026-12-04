## Executive assessment: the cryptography is easier than the publication model

The draft currently promises three things it cannot simultaneously deliver:

1. **Stable public voter histories and exact per-account anti-fraud evidence.**
2. **Meaningful erasure, minimisation, and protection against re-identification.**
3. **Independent public recomputation of every trust-weighted vote.**

A transparency log can prove that an operator committed to particular records. It cannot prove that a voter was human, that a `why` reason was truthful, that a cluster decision was fair, or that a product was correctly classified. Publishing the underlying anti-fraud data would improve replayability while creating a permanent behavioural surveillance system.

Three statements should be removed immediately:

- **“It must not add new personal data” is wrong.** Even if Product Hunt already displays upvoters on a launch, a durable cross-product history, exact timing, structured motivation, source, cohort membership, trust score, and device-cluster linkage materially changes the processing. Public availability elsewhere does not eliminate GDPR obligations; *Google Spain*, C‑131/12, 13 May 2014, is a useful warning against treating further aggregation and dissemination as inconsequential.
- **“Erasure = destroy the salt” is not generally sufficient.** Crypto-shredding may help, but a vote can remain identifiable through its product, timestamp, reason, public handle, cohort, or copies held by others.
- **“FOSS flat +1 is bounded by public scrutiny” is false.** Six hundred undetected sybil accounts add 600 points to a FOSS_PURE launch. Public scrutiny has no mathematical damping effect.

There are also two correctness defects: `d_cluster(50)` is approximately **0.2402**, not 0.27, and `ageHalfLifeDays: 180` is a time constant, not a half-life; the age factor reaches 0.5 after approximately **124.8 days**.

The right architecture is a **private identity and anti-abuse plane**, a **minimised public verification plane**, and a **mutable public presentation layer**. Keep the kitties; stop putting their veterinary records on an immutable noticeboard.

---

## Privacy and legal redesign

### 1. Publication decisions, not just security controls

| PROBLEM | WHY IT MATTERS | SOLUTION | TRADE-OFF |
|---|---|---|---|
| Stable public `voter` plus exact timestamp and product | Enables cross-product profiling, correlation with launch-day upvoter lists, and identification even without a handle | Default to a random 128-bit `vote_ref`; publish coarse time and no stable account identifier | Public voters cannot independently prove global account uniqueness |
| Public `account.attest` with trust factors, cohorts, and tests | Creates permanent reputation scores, exposes anti-fraud logic, and invites discrimination and appeals disputes | Remove this public event; retain signed private attestations for authorised auditors | Public observers can replay arithmetic but cannot independently reproduce trust inputs |
| Public `why`, `source`, and `maker-asked` | Can expose relationships, health/political interests, solicitation, or vulnerable users’ motivations | Keep private by default; publish only with separate opt-in or as thresholded aggregates | Less per-vote narrative and fewer public mismatch signals |
| Public `fraud-confirmed` state | Is an accusation with reputational and potential defamation consequences | Publish weight changes and aggregate fraud statistics, not a permanent offender registry | Less community shaming power; that is a benefit |
| Arbitrary cohort API | Permits differencing attacks and small-cohort identification | Replace with fixed, non-overlapping reports and privacy accounting | Editors lose arbitrary slicing |
| Public handles inside immutable leaves | Makes withdrawal and erasure practically impossible | Keep handle bindings in a mutable projection joined by `vote_ref`; never put the handle itself in the log | The log authenticates the vote event, not an immutable real-world identity claim |
| Optional daily Ethereum L2 calldata | Adds a permanent replication channel without improving the core privacy or integrity story | Remove it from the default design; anchor only a root with OpenTimestamps | Less “on-chain” marketing |
| Exact per-vote weight plus stable history | Allows observers to infer trust and anti-fraud attributes | Publish exact `weightBp` only with an unlinkable vote reference; keep trust inputs private | Score summation is public, trust-model evaluation is auditor-assisted |

A suitable default public vote body is:

```json
{
  "vote_ref": "base64url-encoded-random-128-bit-value",
  "product": "product_123",
  "day": "2026-12-04",
  "weightBp": 4739,
  "algoVersion": "kitty-count/1.0.0"
}
```

`why`, public-history linkage, and handle display are separate opt-ins. A retraction references `vote_ref`. The private service retains the account mapping and proves one-account/one-product rules; the public log proves that the published events and weights have not subsequently been rewritten.

### 2. Lawful basis must be assigned per purpose

The governing instruments include Regulation (EU) 2016/679 (GDPR), the UK GDPR and Data Protection Act 2018, Directive 2002/58/EC (ePrivacy), Regulation (EU) 2022/2065 (DSA), and, where its thresholds are met, the CCPA as amended by the CPRA, California Civil Code §1798.100 et seq.

| Processing | Plausible basis | Required qualification |
|---|---|---|
| Recording and displaying a vote to the voter | GDPR Art. 6(1)(b), where genuinely necessary for the service | Does not automatically cover public historical disclosure |
| Security, duplicate-vote prevention, and fraud investigation | Art. 6(1)(f), supported by a documented legitimate-interests assessment | Necessity, balancing, retention limits, security, and Art. 21 objection handling are required |
| Stable public voter history | Opt-in consent under Art. 6(1)(a) is the defensible default | It must be optional, granular, withdrawable, and without loss of basic voting functionality |
| Public handle and public `why` | Separate opt-in consent | Explain mirrors, search engines, harassment, and withdrawal limits before publication |
| Device fingerprinting or reading terminal identifiers | GDPR basis plus ePrivacy Directive Art. 5(3), where information is stored on or accessed from the terminal | Strictly necessary security exemptions are narrow; server-side IP processing is not automatically subject to the same rule |
| Public trust/test attestation | No demonstrated necessity | Remove rather than attempting to solve with consent |
| Witness and timestamp distribution of a root | Usually legitimate interests, if the root is genuinely non-identifying | Witnesses should receive checkpoints only, never voter payloads |

“Legitimate interest” is not a shortcut for publishing everything. It requires a specific purpose, proof that the publication is necessary, and a balancing test addressing reasonable expectations and consequences. Consent is also not magic: if withdrawal cannot be honoured because handles and reasons have already been embedded in globally mirrored leaves, the design is defective.

The EDPB document to cite is **Guidelines 02/2025 on processing of personal data through blockchain technologies, Version 1.0, adopted 8 April 2025 for public consultation**. **[Unverified: whether a later final version exists as of 4 December 2026; check before publication.]** Its cautious treatment of on-chain personal data should not be paraphrased as approval of crypto-shredding.

### 3. Pseudonymisation, anonymisation, and crypto-shredding

GDPR Art. 4(5) treats pseudonymisation as a security measure, not anonymisation. Recital 26 requires assessment of all means reasonably likely to be used for identification. Article 29 Working Party **Opinion 05/2014 on Anonymisation Techniques, WP216, 10 April 2014**, remains useful on singling out, linkability, and inference.

Also assess **C‑413/23 P, EDPS v SRB**, concerning pseudonymised data and recipient-specific identifiability. **[Unverified: confirm the judgment date and precise paragraphs before citing them.]** It should not be reduced to “pseudonyms are anonymous for everyone except the key holder.” The controller retaining the key plainly still processes personal data, and a recipient’s context matters.

If crypto-shredding is retained, specify it properly:

```text
k_u       = independent random 256-bit key, held in a KMS
voter_ref = HMAC-SHA256(k_u, "ph-v1" || user_id || epoch)
erasure   = delete k_u, backups, replicas, caches, identity mappings,
            raw anti-abuse evidence no longer required, and search indexes
```

A global salt is unacceptable. Key destruction must include backups and derived caches, with a tested completion record. Even then, call the result **“cryptographically de-linked”**, not automatically erased or anonymous. Counsel must assess residual identification from the remaining event and context.

For public-mode users, handles must remain outside the immutable log. On withdrawal:

1. Disable public display and future public-history linkage.
2. Destroy the relevant linkage key and private mappings no longer required.
3. Remove handles and reasons from Product Hunt’s mutable projections and search indexes.
4. Append a non-identifying status event where necessary.
5. Take reasonable steps to notify downstream controllers under GDPR Art. 17(2).
6. Tell the user exactly what remains: an unlinkable event, a still-pseudonymous event, or data retained under another lawful basis.

Do not promise deletion from third-party mirrors that Product Hunt does not control.

### 4. Retention and minimisation schedule

Publish concrete starting limits rather than “as long as necessary”:

| Data | Proposed maximum | Disposition |
|---|---:|---|
| Raw IP security logs | 7 days, except an active incident | Delete or aggregate |
| Detailed security investigation logs | 30 days after incident closure unless a case remains open | Delete |
| Device/network cluster features | 90 days rolling | Recompute or delete |
| Private fraud-case evidence | 24 months after case closure, subject to legal-claims assessment | Delete or restrict under a documented hold |
| Public identity projection | Until withdrawal, account closure, or inactivity review | Remove and de-link |
| Public minimised vote events | Retain only after a documented necessity and residual-identifiability assessment | Preserve root/proof integrity where lawful |
| Consent and rights-request records | Limitation period justified by applicable law | Restricted compliance archive |

Monthly public account snapshots should disappear entirely. “Strong ID” should not be a routine path to a trust score of 1.0; it is disproportionate for ordinary voting and creates exclusion and breach risks.

### 5. Re-identification and safe cohort reporting

Neither k-anonymity nor l-diversity fixes public raw vote rows. They apply to particular aggregate releases and do not prevent every inference.

A concrete launch-report policy:

- No cohort breakdown for a launch with fewer than **100 votes**.
- Fixed, non-overlapping buckets only; remove arbitrary `cohort=` query composition.
- Suppress cells below **20**, including complementary cells when subtraction would reveal them.
- For a published reason distribution, require at least **5 distinct reason values** in the cell; treat this as a heuristic, not an anonymity guarantee.
- Do not publish `trustBp`, cluster IDs, test outcomes, or exact account-age values.
- Apply differential privacy to aggregate reports, starting with **ε = 1 per launch report**, split as **ε = 0.25 across four fixed reports**, with a documented cross-launch privacy budget such as **ε = 4 per user per month**.
- Clip each user to one contribution per product and bound cross-report contributions before calculating sensitivity.
- Use a differentially private thresholding mechanism where suppression itself could leak information; noisy counts followed by exact-count suppression is not automatically safe.
- Display uncertainty and never present negative noised counts as real measurements.

Example: a filter returns 100 votes, while the same filter excluding phone verification returns 99. Publishing both reveals one voter’s verification status. A second query adding `why=uses-daily` may reveal their reason. Rate limits alone do not solve this; fixed reports and contribution-bounded DP do more useful work.

### 6. Harassment, minors, and sensitive categories

Safe defaults should include:

- No public retraction history attached to a person.
- No public trust bands, ring-risk labels, cluster membership, or failed tests.
- No public voter leaderboard or downloadable stable voter history.
- No public `maker-asked` attribution without separate consent.
- No public-mode voting for accounts reasonably believed to belong to minors.
- No public identity/reason display for product categories likely to reveal health, sexuality, religion, political opinion, union membership, or similar sensitive circumstances.
- A report control for harassment, impersonation, coercion, and unwanted exposure.

GDPR Art. 8 is not a universal “under-16s cannot use the service” rule; it concerns consent for information-society services and permits Member State variation down to 13. Age assurance must itself be proportionate—do not respond by collecting identity documents from everyone.

Voting for a product can reveal sensitive interests even when `why` is selected from harmless chips. Structured reasons reduce free-text risk but do not solve product-level inference.

### 7. Controller roles, transfers, DSA, and CCPA

Product Hunt and the ledger operator must document their actual roles under GDPR Art. 26 or Art. 28; labels in a README do not decide the issue. **C‑604/22, IAB Europe, 7 March 2024**, is relevant to joint-controllership analysis, but does not make every technical participant a joint controller.

- A witness receiving only a checkpoint may not process personal data at all, subject to a Recital 26 assessment.
- A mirror downloading identifiable vote histories is normally making its own disclosure and may be an independent controller.
- Joint controllership requires jointly determined purposes and means, not merely running compatible software.
- Public accessibility from another country is not automatically a Chapter V transfer, but deliberately sending data to an overseas witness or mirror can be. See **EDPB Guidelines 05/2021 on the Interplay between Article 3 and Chapter V**.
- Where required, use an adequacy decision or appropriate safeguards such as the European Commission’s SCCs, Implementing Decision (EU) 2021/914, plus transfer assessment; the UK requires its own mechanism where applicable.

The DSA does not generally require a public per-voter ledger. Depending on Product Hunt’s status and functionality, relevant provisions include Art. 17 statements of reasons, Art. 20 internal complaints, Art. 24 transparency reporting, and Art. 27 main parameters of recommender systems. Arts. 34, 35, and 40 impose additional obligations on very large platforms/search engines; do not claim they automatically apply.

For CCPA/CPRA, provide required notices and rights workflows, assess access/deletion/correction, and do not describe disclosure as a “sale” or “share” without analysis. Data does not become exempt merely because a user chose a public handle.

### 8. DPIA and user-rights workflow

The DPIA should contain:

1. Purpose-by-purpose data-flow maps, including witnesses, mirrors, crawlers, and support tools.
2. Lawful-basis and legitimate-interests assessments.
3. Necessity and less-intrusive alternatives, especially aggregate-only publication.
4. Identifiability analysis for each release and adversary.
5. Harassment, discrimination, minors, sensitive-category, and anti-fraud error risks.
6. Retention, key management, mirror notification, and incident response.
7. Security controls under Art. 32 and data-protection-by-design controls under Art. 25.
8. Residual-risk acceptance by named owners; if high residual risk remains, consider Art. 36 prior consultation.

A rights request should follow: **verify proportionately → locate through the private mapping → preserve relevant appeal evidence → assess basis and exceptions → hide/de-link/delete or explain refusal → append correction/restoration events → notify downstream recipients where required → provide a human review route**. Target GDPR’s Art. 12(3) one-month deadline and log every action.

Fraud appeals need notice, specific reason codes, access to a comprehensible explanation, human review, restoration of weights, and correction of downstream cards. A successful appeal must not leave a public “former cheater” badge.

---

## Educational pack

### Beginner-to-expert learning path

1. **Verify:** hashes, canonical JSON, leaves, roots, inclusion, and offline verification.
2. **Understand trust:** checkpoints, witnesses, gossip, split views, and what timestamping proves.
3. **Replay scoring:** integer weights, damping, tiers, simulations, and governance events.
4. **Attack the design:** sybils, rings, tier gaming, cohort differencing, and operator equivocation.
5. **Operate responsibly:** DPIAs, erasure experiments, appeals, DP reports, witness failure, and incident response.

Each level should end with a machine-checked exercise and a one-page “what this does **not** prove” note.

### Glossary: 40 terms

1. **Hash:** A fixed-length fingerprint that changes unpredictably when its input changes.
2. **Canonicalisation:** Rules that ensure equivalent signed data is serialised into exactly the same bytes.
3. **Hash chain:** A sequence in which each record commits to the previous record’s hash.
4. **Merkle tree:** A tree of hashes that authenticates many records with one root.
5. **Leaf:** The hash committing to one log entry.
6. **Root hash:** The top hash committing to the entire tree.
7. **Inclusion proof:** Sibling hashes showing that a particular entry belongs to a claimed root.
8. **Consistency proof:** Evidence that one signed tree is an append-only extension of another.
9. **Transparency log:** An append-only service designed to make unauthorised history changes detectable.
10. **Sequencer:** The component that orders entries and constructs batches.
11. **Checkpoint:** A signed statement of a log’s size, root, and time.
12. **Witness:** An independent party that checks and cosigns checkpoints.
13. **Cosignature:** A witness’s signature endorsing a checkpoint it has verified.
14. **Split-view attack:** Showing different users incompatible versions of history.
15. **Gossip:** Comparing checkpoints among clients and witnesses to detect inconsistent views.
16. **Anchoring:** Committing a log root to an external timestamping system.
17. **OpenTimestamps:** A system for Bitcoin-backed timestamp proofs without putting each document on Bitcoin.
18. **Cryptographic commitment:** A value that fixes later verification to particular hidden or published content.
19. **Ed25519:** A modern digital-signature scheme used to sign checkpoints.
20. **Replay:** Recomputing outputs deterministically from recorded inputs and parameters.
21. **Sybil attack:** One operator creating many apparently independent accounts.
22. **Voting ring:** Accounts coordinating reciprocal or mutual upvotes.
23. **Trust score:** A model estimating how much weight an account’s vote should receive.
24. **Weight:** The numerical contribution of a vote to a score.
25. **Basis point:** One ten-thousandth, used here to avoid floating-point signed data.
26. **Cohort:** A group defined by shared attributes such as account-age range.
27. **Transparency card:** A product-level explanation of classification, scoring, and aggregate vote patterns.
28. **Damping:** A rule reducing weights under specified burst or cluster conditions.
29. **Pseudonymisation:** Replacing identifiers while retaining possible re-linkage with additional information.
30. **Anonymisation:** Processing so that a person is no longer identifiable under the applicable contextual test.
31. **HMAC:** A keyed hash construction that can produce keyed pseudonymous references.
32. **Crypto-shredding:** Destroying keys so encrypted or keyed data becomes practically inaccessible or unlinkable.
33. **Data minimisation:** Collecting and publishing only data necessary for a defined purpose.
34. **Lawful basis:** The legal ground permitting a specific processing purpose.
35. **DPIA:** A structured assessment of high-risk processing and its mitigations.
36. **k-anonymity:** A release property where each equivalence class contains at least k records.
37. **l-diversity:** A heuristic requiring diversity of sensitive values within an equivalence class.
38. **Differential privacy:** A formal bound on how much one person’s contribution can affect released output.
39. **Re-identification:** Linking apparently anonymous data back to a person or singled-out record.
40. **Erasure:** Deletion or other legally sufficient removal of personal data where a right or obligation applies.

### Twelve blockchain myths versus reality

1. **“The ledger proves votes are genuine.”** It proves committed records were not silently changed, not that the underlying votes were honest.
2. **“Immutable means accurate.”** False data can be immutably false.
3. **“A hash contains no personal data.”** A hash can remain linkable and personal in context.
4. **“Deleting a salt always satisfies erasure.”** Residual context and public copies may still identify someone.
5. **“Witnesses make the system decentralised.”** Independent witnesses reduce unilateral rewriting but do not create open consensus.
6. **“k-of-n witnesses automatically defeat split views.”** Clients also need checkpoint gossip, sound witness independence, and availability handling.
7. **“OpenTimestamps proves the exact server time.”** It supports existence by an externally anchored time, not the truth of every logged timestamp.
8. **“Open algorithms are automatically fair.”** Fairness depends on inputs, errors, objectives, governance, and disparate effects.
9. **“More public data means more accountability.”** It can instead produce surveillance, harassment, and gaming.
10. **“k-anonymity makes arbitrary cohort filters safe.”** Differencing and background knowledge can defeat it.
11. **“Differential privacy protects raw public rows.”** DP protects defined aggregate computations, not publication of the underlying records.
12. **“Flat +1 is sybil-resistant because the product is FOSS.”** Licence status says nothing about whether an account is an independent person.

### Thirty FAQs

1. **Is this a cryptocurrency?** No; there is no token, transfer system, or investment asset.
2. **Why call it a blockchain?** The logo is playful; the specification correctly calls the core a transparency log.
3. **Why use both a chain and a Merkle tree?** The chain gives simple ordering evidence; the tree gives compact inclusion and consistency proofs.
4. **Can Product Hunt secretly edit a vote?** Not without invalidating later commitments or presenting an inconsistent history, assuming clients verify independent checkpoints.
5. **Can it silently exclude a vote?** Detection requires an external expectation or receipt; inclusion proofs cannot prove completeness of all real-world votes.
6. **What does a voter receipt add?** It lets a voter demand inclusion of a specific committed event.
7. **Do witnesses inspect voter identities?** They should inspect log consistency and checkpoints only.
8. **Why anchor anywhere else?** An external anchor adds independent evidence against later backdating or rewriting.
9. **Are individual votes written to Bitcoin?** No; only batched commitments are timestamped.
10. **Can anyone verify offline?** Anyone can verify hashes, proofs, signatures, and published score arithmetic.
11. **Can anyone reproduce trust scores?** Not without private anti-abuse inputs; that limitation must be stated.
12. **Why not publish those inputs?** They would expose behavioural, network, and fraud-investigation data and help attackers evade detection.
13. **Is my handle public by default?** Under the revised design, no.
14. **Is my reason public?** Only with separate opt-in or as part of a protected aggregate.
15. **Can I withdraw public mode?** Yes; future linkage stops and mutable identity projections are removed.
16. **Does withdrawal erase every mirror?** Product Hunt must take reasonable required steps but cannot guarantee deletion from unrelated archives.
17. **What remains after crypto-shredding?** Potentially an unlinkable event, subject to a residual-identifiability assessment.
18. **Why not delete the leaf?** Deletion would break append-only verification; the safer solution is not to put identity in the leaf initially.
19. **Are cohort filters anonymous?** Not automatically; small groups and query differencing can identify people.
20. **Why suppress small cells?** To reduce singling-out and attribute disclosure.
21. **Why add noise to counts?** Properly budgeted DP limits what a release reveals about any one contributor.
22. **Does a low trust score mean someone cheated?** No; it may reflect a new account or limited history.
23. **Why hide individual trust scores?** Public permanent reputation labels create harassment and discrimination risks.
24. **Why does FOSS receive flat +1?** It is a policy preference for a defined class of products, not a measurement of vote quality.
25. **Can FOSS be brigaded?** Yes, severely, unless suspected sybils are excluded or the flat score is separated from fraud-resistant ranking.
26. **Can a rival sabotage a commercial launch?** Fresh-vote-only damping reduces that risk, but simulations must test manipulation of `freshShare`.
27. **Can makers game FOSS classification?** Yes; pricing changes, hosted upsells, and repository control require continuing review.
28. **How are algorithm changes governed?** Parameters are published before activation and scores remain replayable by version.
29. **What happens after a successful appeal?** A new event restores or changes weight without rewriting history, and affected cards are regenerated.
30. **What is the minimum viable success?** Independent verification, useful aggregate transparency, working appeals, and no avoidable public voter profiling.

### Eight hands-on exercises

#### 1. Reproduce the sample root

Run `npm run verify`, then independently hash the canonical entries and compare every checkpoint. Change only the algorithm version and explain why the resulting root must change even when no vote changes.

#### 2. Tamper and localise the damage

Change one `weightBp` in `examples/ledger.sample.json` without updating hashes. Verification should fail at that entry; then recompute its hash and observe the next `prev` mismatch. Finally rebuild the entire tree and explain why witness checkpoints still reject the rewritten history.

#### 3. Verify a four-leaf inclusion proof by hand

For entries `e0` through `e3`:

```text
h0 = SHA256(00 || JCS(e0))       h1 = SHA256(00 || JCS(e1))
h2 = SHA256(00 || JCS(e2))       h3 = SHA256(00 || JCS(e3))
h01 = SHA256(01 || h0 || h1)     h23 = SHA256(01 || h2 || h3)
root = SHA256(01 || h01 || h23)
```

For `e2`, the proof is `h3`, then `h01`: concatenate `h2 || h3` to obtain `h23`, then `h01 || h23` to obtain the root. Use this standard-library demonstration for ASCII/integer examples only; production must use an RFC 8785 implementation:

```python
import hashlib, json

def H(x): return hashlib.sha256(x).digest()
def leaf(x):
    b = json.dumps(x, sort_keys=True, separators=(",", ":")).encode()
    return H(b"\x00" + b)
def node(a, b): return H(b"\x01" + a + b)

entries = [{"seq": n} for n in range(4)]
h = [leaf(e) for e in entries]
h01, h23 = node(h[0], h[1]), node(h[2], h[3])
root = node(h01, h23)
assert node(h01, node(h[2], h[3])) == root
print("root:", root.hex())
print("proof for e2:", h[3].hex(), h01.hex())
```

#### 4. Detect a split view

Create two checkpoints with the same tree size but different roots, have only one cosigned by the required witnesses, and make the client reject the other. Then give both valid signatures from a compromised witness set and demonstrate why checkpoint gossip and witness independence still matter.

#### 5. Test crypto-shredding honestly

Generate 100 keyed voter references, destroy one user’s key and mapping, and confirm that brute-force lookup through the user-ID space no longer works. Then attach exact launch time, handle, and rare reason to the event and document why the experiment has **not** established anonymisation.

#### 6. Break a cohort report, then repair it

Publish counts for `all=100`, `not-phone=99`, and `not-phone + uses-daily=99`; identify the single phone-verified voter and their reason. Replace arbitrary filters with fixed cells, apply the 100-launch/20-cell thresholds, add Laplace noise with sensitivity 1 and the stated ε, and measure error over 1,000 seeded runs.

#### 7. Forge a sybil attack and expose the FOSS exception

Start with 100 established commercial votes at `m=0.6`, `T=0.8`, and no damping: score **48**. Add 600 fresh sybils in one cluster with `T=0.05`; with `freshShare=600/700`, `d_burst≈0.4739`, and `d_cluster≈0.0706`, each sybil contributes approximately **0.0010**, so 600 add only about **0.60**. Switch the product to FOSS_PURE without confirming fraud: the same sybils add **600**. This exercise should force an explicit policy decision rather than hiding it in a footnote.

#### 8. Run an appeal without rewriting history

Zero a vote, publish the product-level correction, then append an appeal-upheld event restoring its weight. Replay both algorithm versions and confirm that old roots remain valid, current scores change, and no public account-level accusation appears.

### Six diagrams to include

#### 1. Two-plane data architecture

```text
PRIVATE PLANE                         PUBLIC PLANE
account / IP / device                 random vote_ref
trust inputs / review evidence  --->  product + day + weightBp
mutable handle projection       --->  Merkle log -> checkpoint -> witnesses
        |                                      |
        +-- erasure / appeal controls           +-- roots only -> OpenTimestamps
```

#### 2. Four-leaf Merkle proof

```text
                 ROOT
             /          \
          h01            h23
         /  \           /   \
       h0    h1       h2*    h3 [proof]
                       e2*
       proof for e2 = [h3, h01]
```

#### 3. Checkpoint verification

```text
sequencer -> checkpoint -> witness A ┐
                        -> witness B ├-> k-of-n + gossip -> client
                        -> witness C ┘
client A <---------------- checkpoint comparison ----------------> client B
```

#### 4. Identity withdrawal lifecycle

```text
public opt-in -> mutable handle projection -> public UI
                     |
withdraw -> remove projection + indexes -> destroy linkage key
         -> notify downstream recipients -> retain only assessed residual event
```

#### 5. Cohort differencing attack

```text
Query A: all matching voters             = 100
Query B: A without phone-verified voters =  99
A - B: phone-verified voter              =   1  -> suppress / fixed DP reports
```

#### 6. Appeal and correction

```text
vote -> review flag -> provisional weight -> notice -> human appeal
  |                                                    |
  +---------------- immutable event history -----------+-> restoration event
                                                           -> regenerated card
```

## Top 10 changes to make to our draft

1. Replace public handles and stable voter pseudonyms in immutable leaves with random vote references and a mutable opt-in identity projection — `PROTOCOL.md`.
2. Remove public account trust factors, tests, cohorts, and fraud accusations, replacing them with private attestations and product-level aggregates — `PROTOCOL.md`.
3. Add a purpose-by-purpose lawful-basis, retention, transfer, DPIA, and Art. 17 analysis rather than treating GDPR as one short section — `THREAT-MODEL.md`.
4. Replace arbitrary cohort queries with fixed thresholded and differentially private reports — `ARCHITECTURE.md`.
5. State plainly that public users can replay score arithmetic but not private trust inputs, and define an authorised-auditor model — `README.md`.
6. Resolve the FOSS sybil contradiction by separating raw flat support from fraud-resistant ranking or restricting flat +1 to validated eligible votes — `ALGORITHM.md`.
7. Correct `d_cluster(50)` to 0.2402 and rename `ageHalfLifeDays` to `ageTimeConstantDays` — `ALGORITHM.md` and `src/algorithm.config.js`.
8. Add voter receipts, checkpoint gossip, witness-independence requirements, and a more precise claim about what k-of-n witnessing prevents — `PROTOCOL.md`.
9. Add the complete rights, harassment, minor-safety, fraud-appeal, restoration, and mirror-notification workflows — `THREAT-MODEL.md`.
10. Add the glossary, myths, FAQs, eight executable exercises, and six diagrams as tested educational artifacts rather than marketing appendices — `docs/LEARNING.md`.

## Landing-page and README content to add

### “What the ledger proves—and what it cannot prove”
The ledger proves that published entries, weights, and checkpoints form a verifiable committed history. It does not prove that every account was human, every fraud decision was correct, or every real-world vote was included; those require receipts, governance, audits, and appeals.

### “Public does not have to mean personally identifiable”
Vote events, algorithm versions, roots, product evidence, and protected aggregate statistics are public by default. Handles, reasons, stable voter histories, and anti-abuse attributes are not embedded in the immutable log.

### “The reproducibility boundary”
Anyone can verify inclusion, consistency, signatures, and the sum of published integer weights. Trust-score reproduction requires private anti-abuse evidence, so independent auditors and published methodology fill that gap without pretending otherwise.

### “Erasure without sawing branches off the Merkle tree”
Identity bindings live outside immutable leaves and can be removed, while keyed references can be cryptographically de-linked. We distinguish hiding, de-linking, deletion, and anonymisation instead of promising that destroying one salt solves every case.

### “The FOSS +1 policy choice”
Flat +1 is an explicit preference for eligible support of fully free, open-source, no-upsell products, not a claim that FOSS votes are naturally spam-proof. The simulation includes a FOSS sybil worst case so readers can judge whether raw support and ranking should be separated.

### Five beginner analogies

- **Hash chain:** A notebook where every page repeats the previous page’s seal, so changing an old page forces every later seal to be forged.
- **Merkle inclusion proof:** Showing a few branch labels from a family tree instead of bringing every relative to prove where one person belongs.
- **Witness:** Several independent shopkeepers signing today’s closing total so the shop cannot show each customer a different ledger tomorrow.
- **Crypto-shredding:** Throwing away the only key to a labelled safe, while remembering that a photograph of the safe’s surroundings may still reveal its owner.
- **Differential privacy:** Reporting a neighbourhood’s noisy headcount so readers learn the crowd size without learning whether one particular neighbour attended.

## What would make you kill this project

- Product Hunt insists that immutable public handles, exact histories, and reasons are non-negotiable after the DPIA shows that withdrawal and erasure cannot be handled lawfully or safely.
- The team claims exact public trust replay is mandatory but refuses to publish the sensitive inputs, leaving a fundamentally misleading reproducibility promise.
- FOSS flat +1 remains available to every unvalidated account despite simulations showing that cheap sybils dominate launches.
- The project cannot fund human fraud review, appeals, classification disputes, harassment response, and mirror/right-request operations; hashing is cheap, accountable operation is not.
- Witnesses are controlled by the same operator, clients do not gossip checkpoints, and marketing continues to describe the result as decentralised.
- Public cohort data repeatedly permits singling-out or harassment and the team refuses aggregate-only publication.
- Product Hunt will not provide vote receipts, completeness monitoring, correction events, and an appeals path, reducing the system to verifiable publication of whatever the operator chose to include.
- The primary success metric becomes “we anchored something on Bitcoin” rather than detected tampering, reproducible scores, successful user remedies, and measurably reduced manipulation.