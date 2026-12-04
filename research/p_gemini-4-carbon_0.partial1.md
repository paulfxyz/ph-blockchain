## 1. Critique of v0.1 Classification & Incentives

Your v0.1 classification design creates a discontinuous economic cliff that guarantees widespread equilibrium gaming (Goodhart’s Law, 1975). Let us compute the exact size of the arbitrage.

In `algorithm.js`, a typical honest voter (1-year-old account, phone verified, moderate history/diversity) has a trust score $T \approx 0.55$, with $d_{\text{burst}} = 1.0$ and $d_{\text{cluster}} = 1.0$. 
* On a `COMMERCIAL` launch ($m_{\text{tier}} = 0.6$), that honest user’s vote yields $0.6 \times 0.55 = 0.33$ Kitty Count.
* On an `OPEN_CORE` launch ($m_{\text{tier}} = 0.8$), that same honest user yields $0.8 \times 0.55 = 0.44$ Kitty Count.
* On a `FOSS_PURE` launch (`uncapped: true`), **even a 1-minute-old unverified bot account ($T = 0.02$) in a 50-account sybil cluster ($d_{\text{cluster}} = 0.24$)** yields **1.00** Kitty Count—unless manually caught and marked `fraudConfirmed`.

Thus, crossing the boundary from `OPEN_CORE` to `FOSS_PURE` grants a **2.27x multiplier on honest votes** ($1.0 / 0.44$) and a **~200x multiplier on fresh/sybil votes** ($1.0 / (0.8 \times 0.02 \times 0.35 \times 0.24)$). Worse, `transparencyCard()` in `algorithm.js` is explicitly scoped as *"Transparency card for non-FOSS launches"*, creating an opacity shield for `FOSS_PURE` launches. Every rational commercial or VC-backed maker will restructure their launch-day artifact to synthetically qualify as `FOSS_PURE`, harvest the top rank and newsletter slot, and monetize 30 days later (the " rug-pull launch").

| Problem in v0.1 Draft | Why It Matters (Economic / Technical Failure) | Concrete Fix | Trade-Off |
|---|---|---|---|
| **License check only inspects root `LICENSE` file** | Makers put MIT `LICENSE` in root, while placing core business logic in `/ee` under a proprietary license, or require an asymmetric Contributor License Agreement (CLA) to relicense later (e.g., HashiCorp 2023, Redis 2024). | Require REUSE 3.3 / SPDX file-level checks or complete repo tree license scanning; require the *built artifact* to correspond to the OSI-licensed commit tree. | Fails messy hobbyist repos that forgot license headers in sub-packages; requires automated tree heuristics. |
| **Static launch-day crawler snapshot** | Makers strip `/pricing` and enterprise CTAs for 24h on launch day ("Launch-Day Stripping"), or serve clean HTML to PH’s crawler User-Agent/ASN while serving paywalls to real residential IPs (cloaking). | Multi-vantage headless Playwright crawls over a **90-day post-launch covenant window** + Wayback Machine (`web.archive.org`) historical diffing + client-side telemetry reports. | Higher infra cost; penalizes honest makers who genuinely pivot to paid 6 weeks after a failed free launch. |
| **"Free" ignores indirect & two-sided monetization** | Ad-tech wrappers, telemetry harvesters, affiliate-link injectors, and VC growth traps have $0 user price and no "upsell" page, qualifying for `FREE_CLOSED` (0.9) or `FOSS_PURE` (1.0) over honest $5 indie tools (`COMMERCIAL`, 0.6). | Define "Commercial Extraction" across 5 vectors: direct fees, enterprise/hosted plans, ad/affiliate networks, non-essential data brokerage, and token/crypto taxes. | Requires inspecting network requests/privacy policies, not just pricing DOM nodes. |
| **AI/LLM Open-Weights & BYOK ambiguity** | In 2026, most AI launches are either "Open Weights" under custom licenses (Llama, RAIL) or MIT-licensed thin UIs requiring an OpenAI/Anthropic API key—sometimes routed through the maker’s paid proxy. | Adopt the **Open Source Initiative Open Source AI Definition (OSAID 1.0, Oct 2024)** for models; distinguish pure client-side BYOK (`FOSS_PURE`) from maker-proxied billing (`OPEN_CORE` / `FREEMIUM`). | Strict OSAID 1.0 excludes almost all frontier open-weight models (e.g., Llama, Gemma, DeepSeek weights with use restrictions) from `FOSS_PURE`. |
| **Retroactive recompute after 7 days is toothless** | Product Hunt’s value (80%+ of traffic, tech press, daily newsletter) is captured in the **first 24 hours**. Losing rank on Day 7 costs a dishonest maker almost nothing. | Require a **90-Day No-Monetization Covenant** signed in `.ph-blockchain`, backed by maker/domain strike permanence and immediate badge revocation ("Rug-Pulled Tier") on the live product page. | Cannot claw back emails already sent in the Day-1 PH Daily Newsletter. |

---

## 2. Formal Classification Rubric & Deterministic Decision Tree

To eliminate subjective moderator arguments, classification must be a deterministic pure function over observable, verifiable predicates. Every launch is evaluated as a **Product Surface** $P = (A, R, D, E)$, where:
* $A$ = Distributed Artifact(s) (web app, binary, mobile app, CLI, model weights, hardware schematic).
* $R$ = Source Repository (git commit SHA at launch).
* $D$ = Domain & Web Surface (landing page, docs, web app, linked org properties).
* $E$ = Economic Entity & Network Flows (payment processors, ad networks, telemetry endpoints, cloud endpoints).

### 2.1 Core Predicates

1. **`P_SOURCE_COMPLETE(R, A)`**: 100% of the source code required to build the exact user-facing artifact $A$ (excluding standard OS/browser runtimes and third-party user-supplied BYOK endpoints) is public in $R$, **and** every file/dependency authored by the maker is governed by an SPDX license on the **OSI Approved Licenses list** or **FSF Free Software list** (e.g., MIT, Apache-2.0, GPL-3.0-only, MPL-2.0, AGPL-3.0-only). For AI models, satisfies **OSAID 1.0** (code, architecture, parameters, and training data information/reproducibility per OSI spec). *Explicitly false* for source-available licenses: BUSL-1.1 (BSL), SSPL-1.0, Elastic-2.0, FSL-1.1-MIT/Apache-2.0 (Functional Source License / Fair Source), PolyForm, Commons Clause, or custom "non-commercial"/RAIL licenses.
2. **`P_NO_PROPRIETARY_COMPLEMENT(P)`**: Neither the maker nor any affiliated legal entity (shared beneficial owners >10%, parent/subsidiary, or exclusive commercial partner) sells or markets a proprietary plugin, enterprise edition (`/ee`), managed cloud hosting, paid API proxy, SLA/support subscription sold as a tiered product, or commercial license exception (dual-licensing upsell) for $A$ or $R$.
3. **`P_ZERO_EXTRACTION(D, A, E)`**: End users can access 100% of $A$’s functionality indefinitely with $0 payment to the maker/affiliates, **and** $A$/$D$ contains:
   * Zero payment gateways, trials, credit limits, IAPs, token minting fees, or "Contact Sales / Book a Demo" enterprise lead-gen forms.
   * Zero third-party behavioral advertising networks or affiliate-commission injection (first-party ethical sponsor logos that do not track users or gate features are permitted; see Edge Case #8/#9).
   * Zero sale, brokerage, or external monetization of user data/telemetry.
4. **`P_COVENANT_CLEAN(D, R, Maker)`**: Historical snapshots of $D$ and $R$ over the preceding **30 days** show no stripped pricing/enterprise tiers, the maker signs the **90-day post-launch tier covenant**, and the maker has `activeStrikes == 0`.
5. **`P_USABLE_FREE_TIER(P)`**: A user can complete a core, non-trivial workflow continuously (not time-bombed, e.g., not a 7/14/30-day trial) without paying or entering a payment method.

### 2.2 Reference Decision Tree (Drop-in Replacement for Classifier)

```javascript
/**
 * Deterministic Tier Classifier for ph-blockchain (kitty-count/1.1.0)
 * Evaluates strictly in precedence order. Any failed proof defaults downward.
 */
export function classifyProduct(p) {
  // 1. FOSS_PURE: Complete OSI source + zero commercial complements + zero extraction + clean history/covenant
  if (
    p.sourceCompleteOSI &&
    p.repoControlVerified &&
    p.reproducibleOrVerifiableBuild &&
    p.noProprietaryComplement &&
    p.zeroExtraction &&
    p.covenant90dSigned &&
    p.noStrippedPricing30dLookback &&
    p.makerActiveStrikes === 0
  ) {
    return 'FOSS_PURE';
  }

  // 2. OPEN_CORE: Complete OSI source for a genuinely usable standalone artifact,
  //    BUT maker monetizes via hosting, enterprise add-ons, dual-licensing, paid cloud sync, or support tiers.
  if (
    p.sourceCompleteOSI &&
    p.repoControlVerified &&
    p.standaloneArtifactUsableFree
  ) {
    return 'OPEN_CORE';
  }

  // 3. FREE_CLOSED: Closed-source or Source-Available (BSL/FSL/SSPL/Open-Weights-NC),
  //    AND completely free to all users (individuals + companies) with zero upsells, ads, or data brokerage.
  if (
    !p.sourceCompleteOSI &&
    p.noProprietaryComplement &&
    p.zeroExtraction &&
    p.covenant90dSigned &&
    p.noStrippedPricing30dLookback &&
    p.makerActiveStrikes === 0
  ) {
    return 'FREE_CLOSED';
  }

  // 4. FREEMIUM: Closed or Source-Available (or crippled OSI wrapper that cannot run without maker's cloud),
  //    offering a permanent, non-time-limited functional free tier alongside paid tiers, ads, or commercial gating.
  if (p.permanentFunctionalFreeTier && !p.requiresCreditCardForFree) {
    return 'FREEMIUM';
  }

  // 5. COMMERCIAL: Everything else (paid upfront, time-limited trials, credit-card-required trials,
  //    B2B "Book a Demo" only, hardware, paid APIs without permanent free tier, or penalized makers).
  return 'COMMERCIAL';
}
```

> **Critical Policy Fix Required in `algorithm.config.js`:** Even with this tight rubric, `FOSS_PURE` **must still emit a `transparencyCard`** (never hide cohort stats on any tier!) and **must apply `d_cluster` and `d_burst` to fresh accounts** if you want to prevent FOSS sybil brigading. If you insist on keeping `uncapped: true` as a philosophical commitment in v1, the rubric above is your *only* firewall—so every single ambiguity must resolve downward away from `FOSS_PURE`.

---

## 3. 28 Concrete Edge Cases: Rulings & Economic Reasoning

| # | Scenario / Archetype | Real-World Analog | Ruling | Exact Predicate & Incentive Reasoning |
|---|---|---|---|---|
| 1 | **Business Source License (BUSL-1.1)** converting to Apache-2.0 after 4 years | Sentry (2019–2023), MariaDB MaxScale, HashiCorp Terraform (post-Aug 2023) | `FREEMIUM` (if free tier/self-host free) or `COMMERCIAL` | Fails `sourceCompleteOSI`. BUSL-1.1 is not OSI-approved during the change window; granting `OPEN_CORE` rewards delayed-openness lock-in identically to true OSI open core. |
| 2 | **SSPL-1.0 or Elastic License 2.0 (ELv2)** | MongoDB Community, Elasticsearch (2021–2024) | `FREEMIUM` | Fails `sourceCompleteOSI`. OSI explicitly rejected SSPL in 2019 (violates OSD #9). Self-hosting is free, so `permanentFunctionalFreeTier` holds $\rightarrow$ `FREEMIUM` (0.7), not `OPEN_CORE` (0.8). |
| 3 | **Functional Source License (FSL-1.1-MIT / Fair Source)** | Sentry (2024 Fair Source), Codecov | `FREEMIUM` | Fails `sourceCompleteOSI`. Non-compete restriction violates OSD #6 ("No Discrimination Against Fields of Endeavor"). |
| 4 | **100% AGPL-3.0 repo + Maker sells Managed Cloud Hosting on main domain** | Plausible Analytics, Mastodon-hosted forks, Supabase, PostHog | `OPEN_CORE` | Passes `sourceCompleteOSI` and `standaloneArtifactUsableFree`, but fails `noProprietaryComplement` and `zeroExtraction` because the launch builds demand for the maker's paid SaaS. |
| 5 | **Dual-Licensed: AGPL-3.0 for public, Commercial License sold to enterprises avoiding copyleft** | Qt, Artifex Ghostscript, Sidekiq Pro/Enterprise variants | `OPEN_CORE` | Passes `sourceCompleteOSI` (AGPL-3.0 is OSI-approved), fails `noProprietaryComplement` ("Contact us for a commercial OEM license" is a direct upsell funnel). |
| 6 | **100% MIT repo + GitHub Sponsors / OpenCollective / Ko-fi link (perks: name in README only)** | curl, Svelte, Obsidian-style community plugins, Excalidraw (CLI/lib) | `FOSS_PURE` | Passes all predicates. Voluntary patronage with zero feature/support gating (`zeroExtraction == true`). |
| 7 | **MIT repo + GitHub Sponsors where $10/mo unlocks Insiders repo / early builds / Discord support channel** | Material for MkDocs ("Insiders" sponsorware) | `OPEN_CORE` | Fails `zeroExtraction` and `noProprietaryComplement`. Sponsorware gates code/features behind payment; public MIT repo is usable standalone $\rightarrow$ `OPEN_CORE`. |
| 8 | **MIT docs/CLI site with static, non-tracking corporate sponsor logos ("Backed by Vercel")** | Vite, Astro, Vue.js | `FOSS_PURE` | Static sponsor attribution without ad-tech trackers, affiliate redirects, or product upsells by the maker passes `zeroExtraction`. |
| 9 | **Free closed-source consumer app funded by Google AdMob / programmatic ad networks or data brokerage** | Free VPNs, free weather/flashlight apps, Honey-style shopping extensions | `FREEMIUM` | Fails `sourceCompleteOSI` and fails `zeroExtraction` (monetizes user attention/PII via third-party ad/affiliate extraction). Must not get `FREE_CLOSED` (0.9); ruled `FREEMIUM` (0.7). |
| 10 | **Free for individuals / students / non-profits; Paid seat license for commercial companies (> $1M rev or >1 user)** | Docker Desktop (post-2021), JetBrains non-commercial licenses (2024), Tailscale | `FREEMIUM` | Fails `sourceCompleteOSI` and `zeroExtraction` (commercial users pay). Has a permanent functional free tier for individuals $\rightarrow$ `FREEMIUM`. |
| 11 | **PolyForm Noncommercial 1.0.0 repo (source on GitHub, free for personal use, paid for business)** | Various indie dev tools | `FREEMIUM` | Fails `sourceCompleteOSI` (OSD #6 forbids non-commercial restrictions). Treated identically to Case #10. |
| 12 | **AI App: MIT-licensed local/browser UI + strict Bring-Your-Own-Key (BYOK) calling OpenAI/Anthropic/Ollama directly** | Open WebUI, LibreChat, Jan.ai | `FOSS_PURE` | Maker takes $0 cut, runs no paid proxy, and user can point to local Ollama or their own API key. Passes `zeroExtraction` and `noProprietaryComplement`. |
| 13 | **AI App: MIT repo, defaults to Maker’s hosted API with 50 free credits/mo, then $20/mo Pro (even if BYOK is buried in settings)** | Cursor-style forks, hosted RAG wrappers | `OPEN_CORE` (if self-host/BYOK works fully) or `FREEMIUM` | Fails `zeroExtraction` and `noProprietaryComplement`. If the MIT repo genuinely runs standalone with BYOK, `OPEN_CORE`; if repo omits backend orchestration, `FREEMIUM`. |
| 14 | **AI Model: Weights released under Llama 3 / Gemma / RAIL license + free HuggingFace Space + paid inference API** | Meta Llama derivatives, Mistral API + weights, Black Forest Labs Flux.1 [dev] | `FREEMIUM` | Custom acceptable-use / active-user caps (e.g., Llama 700M MAU clause, Flux.1 [dev] non-commercial) fail **OSAID 1.0** (`sourceCompleteOSI == false`). Free weights + paid API $\rightarrow$ `FREEMIUM`. |
| 15 | **AI Model: Apache-2.0 weights + code + dataset manifest meeting OSAID 1.0, zero paid API by maker** | OLMo (Allen Institute for AI), Pythia (EleutherAI) | `FOSS_PURE` | Satisfies **OSAID 1.0** completely; non-profit research release with zero commercial upsell. |
| 16 | **Open-Source CLI / Desktop App (MIT/GPL) + Paid End-to-End Encrypted Cloud Sync or Team Sharing** | Joplin (Joplin Cloud), Anki (iOS paid / AnkiWeb), Obsidian (note: Obsidian core is closed $\rightarrow$ `FREEMIUM`; Logseq w/ paid sync $\rightarrow$ `OPEN_CORE`) | `OPEN_CORE` | Local MIT/GPL app is 100% functional standalone (`standaloneArtifactUsableFree`), paid sync is a proprietary complement $\rightarrow$ `OPEN_CORE`. |
| 17 | **Closed-source Free App with Cosmetic or Functional In-App Purchases (IAP) / "Pay What You Want" tip jar that unlocks themes** | Indie iOS utilities (e.g., Apollo-era tip-unlocks) | `FREEMIUM` | Any feature/theme gated behind payment fails `zeroExtraction`. (If tip jar unlocks *literally nothing* and app is 100% closed + ad-free, it qualifies for `FREE_CLOSED`.) |
| 18 | **Time