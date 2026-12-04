# Proposal to the Product Hunt team

**From:** Paul Fleury (maker, long-time Product Hunt user) and contributors · **Status:** open draft, MIT licensed · **Unofficial**

## 1. The problem

Daily rank is the most valuable public number in the maker ecosystem and the least auditable. Makers cannot tell if a rival's launch was lifted by coordinated or purchased votes; editors cannot filter by who actually voted; free and open-source projects, which give the most to the community, compete on equal terms with funded commercial launches that can buy volume.

## 2. The proposal

Three independent layers, each valuable alone:

1. **The ledger.** Every upvote, retraction, account snapshot, product classification and algorithm version is published in a verifiable append-only log ([PROTOCOL](PROTOCOL.md)). Proof of integrity does not require trusting Product Hunt, the maker, or us.
2. **The cohorts.** Public account attestations with versioned cohort definitions, so anyone can ask "how many of this launch's votes came from verified accounts older than a year?" ([ARCHITECTURE](ARCHITECTURE.md)).
3. **The Kitty Count.** A weighting that rewards account credibility and openness ([ALGORITHM](ALGORITHM.md)): flat +1, uncapped, for fully free open-source products; trust-weighted for the rest, with a transparency card.

## 3. Why Product Hunt should want this

- **Credibility moat**: "the only launch platform whose ranking you can verify."
- **Lower moderation cost**: public evidence and community review scale better than a private trust-and-safety queue.
- **Cultural alignment**: it explicitly rewards makers who give things away, which is how the platform's early community was built.
- **No lock-in**: MIT; Product Hunt keeps full control of its product, ranking choice and rollout.

## 4. What we are asking for

1. A conversation with the right owner (product or trust & safety).
2. Read-only, anonymised sample data (vote timestamps, account ages, no identifiers) to calibrate the trust coefficients.
3. A **shadow-mode pilot** (Phase 1) with no change to the live ranking.

## 5. What we are not asking for

No token, no payment, no exclusivity, no change to current rankings until a public comparison has been reviewed.

## 6. Risks we own

Privacy and GDPR ([THREAT-MODEL](THREAT-MODEL.md)); algorithm gaming by tier claims; the policy debate about favouring free and open products (a tier-neutral mode is one config change); and the real cost of review and appeals. Each has a mitigation in this repo, and none is pretended away.
