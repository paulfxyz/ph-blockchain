## Critique of Draft v0.1 Classification Mechanics

Your current classification specification in `ALGORITHM.md` and `PROTOCOL.md` is fatally naive against rational adversaries. Because `FOSS_PURE` grants `w = 1.0` with **zero trust discounting, zero burst damping, and zero cluster damping**, while an honest voter (`T = 0.55`) on a `COMMERCIAL` launch (`m_tier = 0.6`) yields `w = 0.33`, `FOSS_PURE` provides a **3.03× multiplier on honest votes** and an **infinite multiplier on fresh-account Sybil swarms** (until manual `fraud-confirmed` review catches up, long after launch-day rankings settle). 

Under this incentive gradient, every rational maker will engineer legalistic, architectural, or temporal loopholes to claim `FOSS_PURE` or `FREE_CLOSED` on launch day. Your v0.1 defenses contain five major structural holes:

| Problem in Draft v0.1 | Why It Matters | Concrete Fix | Trade-Off |
|---|---|---|---|
| **1. License-file-only check** (`SPDX on OSI list` from `LICENSE` file) | Makers put `MIT` in root `LICENSE` while putting core logic in closed submodules, private npm/PyPI packages, proprietary `/ee` directories (GitLab/Supabase style), or adding a `COMMONS CLAUSE` in `README.md`. | Verify **Complete Corresponding Source (CCS)** + dependency graph + directory-level license scan via `licensee` / `scancode-toolkit` (SPDX 2.3 / 3.0). Any non-OSI file or closed first-party dependency disqualifies `FOSS_PURE`. | Increases CI/verifier compute from milliseconds to ~15–60s per repo; requires deterministic reproducible-build or tree-hash checks. |
| **2. Single-shot HTML crawler** ("snapshots pricing/CTA pages") | Trivial to evade via temporal bait-and-switch (strip `/pricing` for 24h, restore on Day 2), geo/ASN cloaking (serve clean HTML to PH crawler IPs), SPA client-side rendering, or putting the paywall *inside* the post-login dashboard. | Multi-vantage headless Chromium (`Playwright`) over residential proxies across 30 days (`T+0h, +6h, +18h, +72h, +7d, +30d`), inspecting DOM, network HAR (Stripe/Paddle/LemonSqueezy SDK loads), and manifest permissions. | Higher crawler maintenance; false positives if a maker legitimately uses Stripe for pure, non-gated donations. |
| **3. Undefined "no upsell / free" boundary** | Fails to address non-price monetization: ad-tech SDKs, data brokerage, affiliate injection, VC-subsidized land-grabs ("free during beta"), open-weights AI without training code, or BYOK wrappers for a maker's own paid API. | Define **Zero-Extraction Free (`ZEF`)** and **OSI-Complete (`OSIC`)** predicates explicitly in a formal rubric. Separate *direct price*, *indirect extraction*, and *enterprise/affiliated funneling*. | Strictness pushes many beloved "free-ish" dev tools into `OPEN_CORE` or `FREEMIUM`, causing maker pushback. |
| **4. `tierAtCast` immutability trap** (`PROTOCOL.md` stores `tierAtCast` on `vote.cast`, floating-point `round4` in `algorithm.js`) | First, `PROTOCOL.md` says "No floats... basis points", yet `algorithm.js` uses JS IEEE-754 floats (`round4`). Second, if a product cheats as `FOSS_PURE` at 08:00 and is reclassified to `COMMERCIAL` at 16:00, scoring off `tierAtCast` preserves stolen weight! | Scorer must join against the *latest resolved* `product.classify` state for the 24h window (retroactive recomputation), using `tierAtCast` **only** to prove whether voters were deceived (bait-and-switch flag). Rewrite `algorithm.js` in `BigInt` basis points. | Live leaderboard ranks can shift abruptly mid-day if an emergency reclassification fires. |
| **5. Unbonded 7-day challenge window** | Product Hunt's front page value is 90% realized in the **first 24 hours**. A 7-day unbonded dispute resolves 6 days after the traffic spike is already captured and monetized. Zero-cost challenges also invite rival spam. | Two-speed SLA: **Fast-Track Freeze (< 2h)** during launch day for provable objective violations, backed by staked reputation/kudos or micro-bonds, plus **90-day Probationary Monitoring** with permanent maker-level strike multipliers. | Requires on-call reviewers or automated deterministic circuit-breakers during peak PH hours (00:01–12:00 PST). |

---

## Formal Classification Decision Tree & Predicates

To eliminate ambiguity, we replace prose descriptions with four boolean predicates evaluated over the **Product Boundary** (defined as the launched artifact, its landing domain, its source repository, and any service operated by the **Maker Entity**—meaning the makers, their employer, or any entity sharing ≥10% beneficial ownership or common corporate control).

### The Four Core Predicates

1. **`P_OSIC` (OSI-Complete Source & Weights):**
   - Every file required to build, run, and reproduce the advertised product functionality is publicly available without registration under an **OSI-approved license** (verified via SPDX 3.0 identifier) OR **FSF-approved free documentation/content license** for non-code assets (CC-BY-4.0, CC0-1.0).
   - **No source-available/non-compete riders:** Explicitly excludes BSL 1.1, SSPL v1, Elastic License 2.0, Fair Source, Functional Source License (FSL-1.1-MIT/Apache2), PolyForm, Commons Clause, and JSON License ("Good, not Evil").
   - **No CLA asymmetry with proprietary fork:** If a Contributor License Agreement (CLA) exists AND the Maker Entity sells a proprietary edition (`P_MON == true`), the repo fails pure community neutrality (drops to `OPEN_CORE`).
   - **AI/ML Completeness (per OSI Open Source AI Definition v1.0, Oct 2024):** If the product includes first-party ML weights, `P_OSIC` requires OSI-licensed inference/training code, open weights under an unrestricted license (e.g., Apache-2.0, MIT; **not** Llama Community License or Rail/OpenRAIL behavioral restrictions), and sufficiently detailed data/methodology provenance to recreate substantially equivalent performance.

2. **`P_ZEF` (Zero-Extraction Free to End-User):**
   - **Zero monetary cost** for 100% of advertised features, for all user types (individuals, commercial entities, enterprises), with no time/trial/credit expiration.
   - **Zero indirect extraction:** No third-party ad networks, no sale/sharing of telemetry/user data (must satisfy GDPR Art. 25 data-minimization / zero non-essential trackers), no affiliate-link injection, no cryptomining, no mandatory account creation solely to harvest leads when local execution is technically feasible.
   - **Permitted exceptions:** Completely optional, non-nagging, zero-gate donations (GitHub Sponsors, OpenCollective, Liberapay, Ko-fi, Buy Me a Coffee) where donors receive **zero software features, zero priority SLAs, and zero license exemptions**; and pass-through BYOK (Bring Your Own Key) to *unaffiliated* third-party infrastructure (e.g., user supplies their own AWS or OpenAI API key to a local CLI).

3. **`P_NO_FUNNEL` (No Commercial Adjacency or Upsell Funnel):**
   - Neither the Maker Entity nor an affiliated sponsor sells: managed cloud hosting of this software, paid enterprise plugins/SSO ("SSO Tax"), commercial dual-licenses, paid support/SLAs packaged as a product tier, "Contact Sales" enterprise funnels, or a paid parent SaaS for which this launch acts as a lead-generation tool (" Engineering-as-Marketing").
   - **90-Day Anti-Bait-and-Switch Commitment:** Maker signs a ledger attestation committing that introducing paid tiers, hosting, or acquisition paywalls within 90 days of launch triggers automatic retroactive reclassification of the launch record and a `bait-and-switch` badge on future launches unless prior history remains transparent.

4. **`P_FREE_ENTRY` (Meaningful Perpetual Free Utility):**
   - An ordinary user can use core functionality indefinitely at $0 without entering payment credentials (no "free trial requiring credit card"). Time-limited trials (7/14/30 days) or one-time depletable credit grants (`10 free credits ever`) evaluate to `P_FREE_ENTRY = false`.

### Deterministic Decision Tree

```text
START: Evaluate Product P and Maker Entity M at Launch Window W
 │
 ├─► Is P_OSIC == true? (100% OSI-approved code/weights, no closed core, no BSL/SSPL/FSL)
 │    │
 │    ├─► YES: Is P_ZEF == true AND P_NO_FUNNEL == true?
 │    │    ├─► YES ────────────────────────────────────────────────► [ FOSS_PURE ]   (m = 1.00*)
 │    │    └─► NO  (Has paid cloud, dual-license, EE dir, or SLA) ─► [ OPEN_CORE ]   (m = 0.80)
 │    │
 │    └─► NO: Does P have a substantial OSI-licensed core (≥50% of functional modules,
 │             independently buildable & usable at $0) alongside proprietary add-ons/cloud?
 │         ├─► YES ────────────────────────────────────────────────► [ OPEN_CORE ]   (m = 0.80)
 │         └─► NO  (Closed source, source-available BSL/SSPL/FSL, or thin OSS wrapper)
 │              │
 │              ├─► Is P_ZEF == true AND P_NO_FUNNEL == true?
 │              │    ├─► YES (True freeware, no ads/data/upsell) ──► [ FREE_CLOSED ] (m = 0.90)
 │              │    └─► NO: Is P_FREE_ENTRY == true?
 │              │         ├─► YES (Freemium, ad/data-funded, BYOK to own paid API,
 │              │         │        free-for-indie/paid-for-corp) ──► [ FREEMIUM ]    (m = 0.70)
 │              │         └─► NO  (Paid-only, trial-only, depletable credits,
 │              │                  credit-card wall, enterprise) ──► [ COMMERCIAL ]  (m = 0.60)
```
*\*Note: Whether `FOSS_PURE` should remain uncapped/unweighted (`w=1.0`) vs. trust-weighted is critiqued in Part 2; this rubric ensures that whatever privilege `FOSS_PURE` gets, it cannot be gamed by quasi-commercial hybrids.*

---

## 28 Concrete Edge Cases: Rulings and Legalistic Reasoning

Every edge case below represents a real launch pattern observed on Product Hunt, Hacker News, or GitHub between 2018 and 2026.

| # | Edge Case Scenario | Real-World Archetype | Predicate Vector (`OSIC`, `ZEF`, `NO_FUNNEL`, `FREE_ENTRY`) | Ruling | Explicit Mechanism Reasoning |
|---|---|---|---|---|---|
| **1** | **Source-available delayed-open license (BSL 1.1 / FSL)** converting to Apache-2.0 after 2–4 years. | Sentry (FSL-1.1), CockroachDB (historically BSL), HashiCorp (BSL 1.1, 2023). | `(F, T/F, F, T)` | **`FREEMIUM`** *(or `COMMERCIAL` if no perpetual free local/cloud tier)* | BSL/FSL are **not** OSI-approved at launch time; they legally prohibit competing commercial use. Granting `OPEN_CORE` rewards license-washing. If runnable locally for free by end-users without fee, `P_FREE_ENTRY=T` → `FREEMIUM`; if enterprise-gated, `COMMERCIAL`. |
| **2** | **SSPL v1 or Elastic License v2 (ELv2)** with free self-hosting and paid cloud. | MongoDB (SSPL, 2018), Elasticsearch (ELv2, 2021–2024). | `(F, F, F, T)` | **`FREEMIUM`** | OSI explicitly rejected SSPL (2019) as discriminatory against fields of endeavor (OSD #6). Because `P_OSIC=F` and no standalone OSI-licensed core exists independent of the SSPL codebase, it cannot take `OPEN_CORE`. Self-hosting is $0 → `FREEMIUM`. |
| **3** | **100% MIT/Apache-2.0 repo, Maker sells 1-click Managed Cloud Hosting.** | Plausible Analytics, Supabase, Cal.com, PostHog. | `(T, T, F, T)` | **`OPEN_CORE`** | `P_OSIC=T` and self-hosted software has `P_ZEF=T`, but `P_NO_FUNNEL=F` because the Maker Entity monetizes hosting on the primary domain. PH launch traffic directly feeds their SaaS ARR. |
| **4** | **100% GPLv3 repo + Paid Commercial Dual-License** to bypass copyleft for OEMs. | Qt, MySQL, Artifex Ghostscript, Sidekiq Pro/Ent variants. | `(T, T, F, T)` | **`OPEN_CORE`** | Dual-licensing is a direct commercial monetization funnel (`P_NO_FUNNEL=F`). Even though the GPLv3 code is complete (`P_OSIC=T`), PH visibility drives commercial license inquiries. |
| **5** | **Monorepo with MIT core + `/ee` proprietary folder** ("SSO Tax" / RBAC / Audit logs paywalled). | GitLab CE/EE, Mattermost, Metabase. | `(F*, F, F, T)` | **`OPEN_CORE`** | Full repo fails `P_OSIC`, *but* the CE build satisfies the secondary branch: ≥50% functional modules are OSI-licensed and independently buildable/usable at $0. |
| **6** | **Thin MIT CLI/SDK whose sole purpose is calling Maker's proprietary paid SaaS API.** | Stripe CLI, Ngrok v3 client, proprietary-backend "open-source" agents. | `(F, F, F, T/F)` | **`FREEMIUM`** or **`COMMERCIAL`** | Fails the "independently usable core" test. An MIT-licensed HTTP client for a closed SaaS is a distribution wrapper, not `OPEN_CORE`. Tier follows the underlying SaaS pricing (`FREEMIUM` if SaaS has free tier; `COMMERCIAL` if paid). |
| **7** | **100% MIT CLI/Desktop app using BYOK (Bring Your Own Key) to *unaffiliated* paid APIs.** | Aider, Simon Willison's `llm` CLI, MacWhisper (local Whisper + optional user OpenAI key). | `(T, T, T, T)` | **`FOSS_PURE`** | Maker extracts $0 (`P_ZEF=T`, `P_NO_FUNNEL=T`). The fact that electricity, Apple hardware, or an unaffiliated OpenAI/Anthropic API costs the user money does not accrue to the Maker Entity. *(Note: if the Maker inserts an affiliate/referral proxy URL like OpenRouter with rev-share markup, drops to `OPEN_CORE`.)* |
| **8** | **Open-Source CLI + Paid E2EE Cloud Sync** operated by Maker. | Obsidian-style model if core were OSS; Joplin + Joplin Cloud; Atuin (MIT shell history + paid sync, though self-hostable sync exists). | `(T, T, F, T)` | **`OPEN_CORE`** | Even when the sync server itself is MIT-licensed (like Atuin), if the Maker operates a paid hosted sync tier linked from the landing page/app settings, `P_NO_FUNNEL=F` → `OPEN_CORE`. |
| **9** | **GitHub Sponsors / Ko-fi button on README, gating zero features.** | Neovim, curl, ripgrep, Godot Engine. | `(T, T, T, T)` | **`FOSS_PURE`** | Pure patronage without excludability (`P_ZEF=T`). Donors get warm glow or a README logo, not software functionality. *(Exception: if Corporate Gold Sponsors get bundled SLA contracts, drops to `OPEN_CORE`.)* |
| **10** | **Sponsorware / Donation-gated early access** (code becomes MIT only after $10k goal or 60 days for sponsors). | Caleb Porzio's early Livewire/Alpine sponsorware model; Insiders builds (Material for MkDocs Insiders). | `(F, F, F, T)` | **`OPEN_CORE`** | At launch timestamp `t_0`, the advertised Insiders features are paywalled behind sponsorship (`P_OSIC=F` for full feature set, `P_ZEF=F`). Public MIT base qualifies it for `OPEN_CORE`, never `FOSS_PURE`. |
| **11** | **Closed-source free app monetized by AdMob / Programmatic Ads or Data Brokerage.** | Free VPNs, weather apps, ad-supported mobile utilities, Honey-style coupon browser extensions. | `(F, F, F, T)` | **`FREEMIUM`** | Users pay with attention and behavioral surplus (`P_ZEF=F`). Classifying surveillance/adware as `FREE_CLOSED` (`0.9`) would reward extractive dark patterns over honest SaaS. Drops to `FREEMIUM` (`0.7`). |
| **12** | **VC-funded closed-source product, 100% "Free during Beta" (no ads, no paid tier today).** | Classic Silicon Valley blitzscaling launch (e.g., Cron/Notion early launches, Arc Browser). | `(F, T*, F, T)` | **`FREEMIUM`** *(unless 90d binding `FREE_CLOSED` pledge signed)* | Institutional VC equity (Delaware C-Corp / SAFE / priced round) legally mandates future fiduciary return. Unless the maker signs the 90-day `P_NO_FUNNEL` ledger attestation (accepting retroactive demotion + strike if they monetize within 90d) AND has zero waitlist/enterprise lead capture, default is `FREEMIUM`. If signed with zero funnel, `FREE_CLOSED` (`0.9`), never `FOSS_PURE`. |
| **13** | **Free for Individuals / Non-Commercial, Paid for Companies (>N employees or commercial use).** | Docker Desktop (post-2021), Tailscale free plan vs business, JetBrains Aqua/RustRover non-commercial license, PolyForm Noncommercial. | `(F, F, F, T)` | **`FREEMIUM`** | Fails OSD #6 (No Discrimination Against Fields of Endeavor) so `P_OSIC=F`, and charges commercial entities (`P_ZEF=F`). Classic market-segmented freemium. |
| **14** | **AI Wrapper with 20 free one-time credits, then $20/mo subscription.** | 80% of 2023–2026 PH AI launches (headshot generators, PDF chatters). | `(F, F, F, F)` | **`COMMERCIAL`** | Depletable one-time credits fail `P_FREE_ENTRY` (not *perpetual* free utility; it is a metered free trial). Prevents trialware from claiming `FREEMIUM`. *(Compare: 20 renewing credits *every month forever* → `FREEMIUM`.)* |
|