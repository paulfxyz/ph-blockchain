# Classifying products: free, open source, and no upsell

The openness bonus is only as good as the classification, and classification is where the incentives to cheat are strongest: one false label can upgrade hundreds of genuine votes without buying a single voter. The Gemini review's formal rubric is adopted here.

## 1. Why the v0.1 check was too weak

| v0.1 behaviour | Why it fails | Fix |
|---|---|---|
| Look for an OSI licence file | A root `LICENSE` can say MIT while core logic sits in closed submodules, private packages or a proprietary `/ee` directory | Verify complete corresponding source: directory-level licence scan, dependency graph, build from source |
| Single-shot crawl of the pricing page | Bait-and-switch (strip `/pricing` for 24 h), geo or ASN cloaking, client-rendered pages, paywall inside the post-login dashboard | Multi-vantage headless crawl over 30 days (T+0, 6 h, 18 h, 72 h, 7 d, 30 d): DOM, network requests (payment SDKs), manifest permissions |
| "Free / no upsell" undefined | Ads, data brokerage, affiliate injection, VC-subsidised "free during beta", open weights without training code, BYOK wrappers for the maker's own paid API | Four formal predicates (below) |
| Tier at cast time | Reclassification does not remove stolen weight | Scorer uses the latest resolved classification; `tierAtCast` is only evidence for a bait-and-switch flag |
| 7-day unbonded challenge window | Most of the front-page value happens in 24 to 48 hours | Fast-track freeze under 2 hours on launch day for provable objective violations, plus about 180 days of probationary monitoring and an optional bond |

## 2. Four predicates over the product boundary

Product boundary: the launched artefact, its landing domain, its source repository and any service operated by the Maker Entity (the makers, their employer, or any entity with at least 10% beneficial ownership or common control).

| Predicate | Meaning |
|---|---|
| `P_OSIC` (OSI-complete) | Every file needed to build, run and reproduce the advertised functionality is public, without registration, under an OSI-approved licence (SPDX). Excludes BSL, SSPL, Elastic License 2.0, Functional Source, PolyForm, Commons Clause, JSON licence. If a CLA exists and the maker sells a proprietary edition, the project fails community neutrality. For ML weights: OSI-licensed inference and training code, unrestricted-licence weights, and enough data provenance to recreate substantially equivalent performance (per the OSI Open Source AI Definition 1.0). |
| `P_ZEF` (zero-extraction free) | Zero cost for 100% of advertised features for every user type with no time or credit expiry; no ad networks, no sale of telemetry, no affiliate injection. Allowed: optional zero-gate donations (donors receive no features, SLA or licence exemption); BYOK to unaffiliated third parties. |
| `P_NO_FUNNEL` | Neither the maker nor an affiliate sells managed hosting of this software, paid enterprise plugins or SSO, commercial dual-licences, packaged paid support, "contact sales" funnels, or a paid parent SaaS the launch feeds. Maker signs a 90-day covenant: introducing a paid tier, hosting or paywall inside 90 days triggers automatic retroactive reclassification and a bait-and-switch flag. |
| `P_FREE_ENTRY` | An ordinary user can use core functionality indefinitely at zero without payment credentials. Time-limited trials and one-time depletable credits do not count. |

## 3. Decision tree

```
P_OSIC?
 ├─ yes ─ P_ZEF and P_NO_FUNNEL? ─ yes → FOSS_PURE      (x1.00)
 │                              └─ no  → OPEN_CORE      (x0.80)
 └─ no ─ substantial independently usable OSI core (≥50% of modules, $0)? ─ yes → OPEN_CORE (x0.80)
        └─ no ─ P_ZEF and P_NO_FUNNEL? ─ yes → FREE_CLOSED (x0.90)
                └─ no ─ P_FREE_ENTRY? ─ yes → FREEMIUM    (x0.70)
                                       └─ no  → COMMERCIAL (x0.60)
```

## 4. Edge cases with rulings

Rows 1 to 14 come from the Gemini review (real launch archetypes: Sentry, MongoDB, Supabase, Qt, GitLab, Aider and others). The review output was cut off after row 14, so rows 15 to 28 are our own extension of the same predicates and are draft rulings for the review panel to challenge.

| # | Scenario | Ruling | Reason |
|---|---|---|---|
| 1 | Source-available delayed-open licence (BSL 1.1, FSL) | FREEMIUM (COMMERCIAL if no perpetual free tier) | Not OSI-approved at launch; prohibits competing use. Granting OPEN_CORE rewards licence-washing |
| 2 | SSPL or Elastic License 2.0 with free self-hosting and paid cloud | FREEMIUM | OSI rejected SSPL; no standalone OSI core |
| 3 | 100% MIT repo, maker sells one-click managed hosting | OPEN_CORE | Hosting is a funnel; launch traffic feeds ARR |
| 4 | 100% GPLv3 plus paid commercial dual licence | OPEN_CORE | Dual licensing is monetisation |
| 5 | MIT core plus a proprietary `/ee` folder (SSO tax) | OPEN_CORE | Community edition is a usable OSI core |
| 6 | Thin MIT CLI whose only purpose is calling the maker's paid SaaS | FREEMIUM or COMMERCIAL by the SaaS pricing | Fails the independently usable core test |
| 7 | MIT CLI using BYOK to unaffiliated paid APIs | FOSS_PURE | The maker extracts nothing (unless an affiliate or rev-share proxy is inserted, then OPEN_CORE) |
| 8 | Open-source CLI plus the maker's paid cloud sync | OPEN_CORE | Paid hosted tier linked from the app |
| 9 | Sponsor button, zero features gated | FOSS_PURE | Patronage without excludability (corporate gold sponsors with SLAs drop to OPEN_CORE) |
| 10 | Sponsorware: code opens after a funding goal | OPEN_CORE | At launch time features are paywalled |
| 11 | Free closed app funded by ads or data | FREEMIUM | Users pay with attention; not FREE_CLOSED |
| 12 | VC-funded closed product "free during beta" | FREEMIUM unless a 90-day no-funnel covenant is signed and there is no enterprise lead capture | Future fiduciary return; never FOSS_PURE |
| 13 | Free for individuals, paid for companies | FREEMIUM | Fails the no-discrimination principle and charges commercial users |
| 14 | AI wrapper with 20 one-time free credits then a subscription | COMMERCIAL | Depletable credits are not perpetual free entry |
| 15 | 20 renewing credits every month forever | FREEMIUM | Perpetual free entry |
| 16 | Open-weights model under a custom licence with usage restrictions | FREEMIUM (not FOSS_PURE) | Behavioural restrictions fail OSIC |
| 17 | Open code, but the free app requires an account on the maker's cloud | FREEMIUM or OPEN_CORE by funnel | Mandatory account harvests leads when local execution is feasible |
| 18 | Donations that unlock a badge or early access | OPEN_CORE | Excludable benefit |
| 19 | Maker is a company with paid products elsewhere, this tool is free and open and unrelated | FOSS_PURE if no funnel | Related-service disclosure required |
| 20 | Same, but the README links to the company's paid product | OPEN_CORE | Lead-generation funnel |
| 21 | Open source, free, plus a paid "Pro" binary build of the same code | OPEN_CORE | Paid tier of the same product |
| 22 | Free closed app, one-time paid desktop version | FREEMIUM | Paid tier exists |
| 23 | Free closed utility with optional tip jar | FREE_CLOSED | Zero-gate donation |
| 24 | Maker changes the model on day 40 | Retroactive reclassification inside the covenant window; later changes are honest business-model changes, not proof the original claim was false | Avoids punishing good-faith evolution |
| 25 | Fork of an OSI project with a paid support contract on the maker's site | OPEN_CORE | Packaged paid support |
| 26 | Marketplace plugin that is MIT but only works inside a paid host | FREEMIUM/COMMERCIAL by host | Same as case 6 |
| 27 | Educational open data set with a non-commercial licence | FREE_CLOSED or FREEMIUM (not FOSS_PURE) | Non-commercial restrictions fail OSIC |
| 28 | Product open-sourced one hour before launch | Classified at the time, bound to a specific release and artefact; maker covenant applies | Evidence must name the release |

## 5. Process

Maker claims (with evidence bundle) → automated multi-vantage verification → status `verified`, `disputed`, `rejected`, `revoked` → every state change is a `product.classify` event with the evidence hash → disputes cost a micro-bond to deter rival spam and are deduplicated by evidence, not petition size → fast-track freeze under 2 h on launch day for provable violations → probation window about 180 days with a permanent maker-level strike for bait-and-switch. Reclassification changes score on replay and is stated on the card; the number people acted on yesterday is explained, not silently rewritten.

Automated checks (`licensee`, `scancode-toolkit`, headless browser, HAR analysis) are tooling suggestions, not a built component in this repository. See [EVALUATION.md](EVALUATION.md) for how to measure classifier accuracy before trusting it.
