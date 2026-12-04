## 1. Fatal Flaws in Kitty Count v1: Goodhart, Campbell, and Equilibrium Collapse

Publishing exact coefficients (`src/algorithm.config.js`) alongside a severe structural discontinuity (`FOSS_PURE` flat $+1.0$ vs. `COMMERCIAL` $\le 0.6 \times T$) guarantees immediate metric gaming.

**Goodhart’s Law** (Charles Goodhart, *Problems of Monetary Management: The U.K. Experience*, 1975; Marilyn Strathern restatement, 1997) dictates that once `trust(a)` becomes the explicit currency of Product Hunt visibility, upvote marketplaces will cease selling raw clicks and start farming exact feature vectors. **Campbell’s Law** (Donald T. Campbell, *Assessing the Impact of Planned Social Change*, 1979) warns that the higher the stakes attached to a quantitative social indicator, the more subject it will be to corruption pressures—and the more it will distort the social processes it is meant to monitor.

### Vector A: White-Box Trust Farming (`src/algorithm.js`)
Your draft exposes exact functional forms and saturation constants. Let us price the cost of manufacturing a synthetic high-trust account (`T` $\approx 0.72$) for a commercial upvote farm:
1. **`age` (`weight: 0.20`, half-life 180d)**: Pre-register accounts 180 days in advance (`age` $= 1 - e^{-1} = 0.6321$) or buy aged accounts. Marginal cost: $\approx \$0.05$/account.
2. **`history` (`weight: 0.20`, saturation 40) & `diversity` (`weight: 0.15`)**: Have an LLM-driven headless browser upvote 45 random products across 12 distinct categories and >10 makers over 90 days. `history` $= 1 - e^{-45/40} = 0.6753$; `diversity` $= 1.0$. Marginal cost: negligible compute.
3. **`verification` (`weight: 0.15`)**: Non-VoIP SIM verification via SMS pools costs $\$0.15$–$\$0.40$ (`phone` $= 0.70$), or custom cheap domains with Google Workspace/Zoho aliases (`domain` $= 0.85$).
4. **`engagement` (`weight: 0.10`)**: Post 20 LLM-generated, context-aware comments over 90 days (`20/20 = 1.0`).
5. **`behavior` (`weight: 0.10`)**: Your doc states *"bots are metronomes"*. Modern bots sample inter-arrival times from a Poisson or Hawkes process fitted to real human diurnal curves (`timingEntropy` $= 0.95+$).
6. **`novelty` (`weight: 0.10`) & `d_cluster`**: Residential proxy rotation ($\$2$/GB) assigns each vote a distinct consumer ASN/IP (`clusterVotes = 1`, `d_cluster = 1.0`, `novelty = 1.0`).
7. **`ringRisk`**: Avoid dense small subgraphs by mixing 80% random decoy upvotes on popular organic launches (bipartite camouflage, a classic evasion against graph algorithms like SybilRank [Cao et al., NSDI 2012] and EigenTrust [Kamvar et al., WWW 2003]). `ringRisk` $\approx 0.05$.

**Result**: A farmed account achieves $T = (0.20(0.632) + 0.20(0.675) + 0.15(1.0) + 0.15(0.70) + 0.10(1.0) + 0.10(0.95) + 0.10(1.0)) \times 0.95 = 0.771 \times 0.95 = \mathbf{0.733}$, exceeding most genuine casual human users (who typically lack 40 votes/90d or 20 comments and sit around $T \approx 0.42$–$0.58$).

### Vector B: Two Deadly Sabotage Bugs in `src/algorithm.js`
Your `ALGORITHM.md` explicitly claims: *"honest votes never lose weight (tested)"*. **Your code contradicts your spec in two ways:**

1. **The `freshShare` Dilution Attack (Sabotage via Denominator)**:
   Look at `scoreProduct` in `src/algorithm.js`:
   ```js
   const fresh = votes.filter(v => v.account.ageDays < cfg.burst.freshAccountDays).length;
   const freshShare = votes.length ? fresh / votes.length : 0;
   ```
   Suppose a legitimate `COMMERCIAL` product goes viral on Hacker News or X, bringing in 100 genuine new Product Hunt signups (`ageDays < 7`, $T = 0.25$) alongside 300 existing users ($T = 0.60$). Initially, `freshShare` $= 100 / 400 = 0.25$, so `burstDamping` $= 1.0$. Those 100 honest new users contribute $100 \times 0.6 \times 0.25 \times 1.0 = 15.0$ points.
   Now a competitor spends $\$20$ to send 800 bot upvotes from 1-day-old accounts (`fraudConfirmed` is `false` at cast time because human review takes hours/days). Now `freshShare` $= 900 / 1200 = 0.75$. `burstDamping(0.75)` drops to $1 - \frac{0.50}{0.75}(0.65) = \mathbf{0.5667}$. **Every single one of the victim's 100 legitimate new-user votes just lost 43.3% of its weight** because of a rival's bots! Worse, if the attacker uses *aged* sleeper bots (`ageDays = 30`) to dilute `freshShare` *downward* on their own launch, they can mask a genuine fresh-account bot swarm!
2. **Cluster Poisoning / NAT Collateral Damage**:
   `d_cluster` groups by `clusterId` ("shared device/IP/ASN fingerprint"). At Y Combinator Demo Day, a university campus eduroam NAT, or corporate Cloudflare WARP egress, 40 honest users share an IP/ASN egress (`k = 40`). Under `1 / sqrt(1 + 39/3)`, every honest employee/student gets a $0.267\times$ multiplier—and if an attacker happens to route bots through the same commercial VPN/ASN, honest users in that cluster are crushed.

### Vector C: What Flat $+1.0$ (`uncapped: true`) Does to Equilibrium Maker Behaviour
Let us compute the **Launch Day Exchange Rate**.
- An average honest Product Hunt user has `ageDays = 250` ($0.75$), `votes90d = 12` ($0.26$), `diversity = 0.5`, `verification = oauth` ($0.4$), `engagement = 0.2`, `behavior = 0.8`, `novelty = 0.9`, `ringRisk = 0.05` $\implies T \approx \mathbf{0.52}$.
- On a `COMMERCIAL` launch (`m_tier = 0.6`), 1 honest human vote $= 0.6 \times 0.52 = \mathbf{0.312}$ Kitty points.
- On a `FOSS_PURE` launch (`uncapped: true`), **1 zero-day unverified bot (`ageDays = 0`, `verification = none`, $T = 0.02$) $= \mathbf{1.000}$ Kitty point!** (Remember: `fraudConfirmed` defaults to `false` until asynchronous manual review catches up—*after* the 24-hour front-page attention window has closed).

Even comparing 100% honest voters ($T = 0.52$), **a `COMMERCIAL` SaaS needs $3.21\times$ as many real human upvotes to tie a `FOSS_PURE` repo** ($1.0 / 0.312 = 3.205$). If a commercial product attracts new users (`ageDays < 7`, $T \approx 0.22$), it needs **$7.58\times$ as many real humans**!

In Nash equilibrium, rational commercial makers will completely abandon launching as `COMMERCIAL` and execute five predictable evasions:

| Evasion Strategy | How Makers Execute It Under v1 Rules | Why v1 Defences Fail | Equilibrium Distortion |
|---|---|---|---|
| **1. "Trojan FOSS" Wrapper** | Launch an MIT-licensed CLI, SDK, or local UI (`FOSS_PURE`) with zero pricing pages. 14 days *after* winning #1 Product of the Day (past your 7-day challenge window!), update `README.md` with *"Try Managed Cloud"* or add telemetry/waitlist links. | Crawler checks launch day + 7d window. Retroactive reclassification on Day 15 cannot claw back the 50,000 front-page impressions already harvested on Day 1. | Commercial SaaS masquerades as toy MIT wrappers on launch day; honest SaaS makers who show pricing upfront get buried. |
| **2. Cross-Domain / Companion Monetisation** | Ship `awesome-agent` (MIT, 100% free repo + docs). Meanwhile, the founder's bio, X pinned post, and launch video pitch `agent-cloud.io` (paid SaaS) or a $\$299$ course/newsletter. | Rule 3 only checks *"on the product's own pages"*. Monitoring external founder bios and social funnels does not scale. | Turns PH into a content-marketing lead-gen funnel of loss-leader mini-tools rather than real flagship product launches. |
| **3. BYOK (Bring Your Own Key) AI Proxy** | Ship an Apache-2.0 AI app requiring an API key, defaulted to the maker's separate commercial inference router (`openrouter`-style affiliate or sister company). | Technically OSI-licensed, zero upsell on the UI repo itself; revenue is captured at the API layer. | Penalises integrated AI apps (which *must* charge to cover GPU costs) while rewarding thin open-source wrappers. |
| **4. Day-1 Bot Brigading on `FOSS_PURE`** | Because `FOSS_PURE` skips `T`, `d_burst`, and `d_cluster`, a maker spins up 500 fresh bots at hour 1 (`w = 1.0` each) to lock #1 on the leaderboard, driving real organic herd upvotes (Salganik, Dodds & Watts, *Science*, 2006). Even if bots are marked `fraudConfirmed` 36h later, the organic cascade remains! | Asynchronous fraud zeroing ignores path-dependence: #1 slot at 02:00 PST generates $5\times$ organic click-through all day. | `FOSS_PURE` becomes the *highest-ROI target* for bot farms on the entire platform. |
| **5. Commercial Maker Exit** | Honest bootstrapped makers and VC startups realise 500 hard-won customer upvotes score $156$, losing to an weekend MIT script with 160 votes. They stop embedding PH badges and move launches to X/HN/LinkedIn. | Platform-level adverse selection (Akerlof's Market for Lemons, *QJE*, 1970, inverted: driving out revenue-generating supply). | Product Hunt loses its core commercial launch inventory and sponsor revenue. |

---

## 2. Mechanism-Design Alternatives to Flat $+1$

Eliminate `uncapped: true` on `FOSS_PURE` immediately. **Sybil resistance is an orthogonal axis to business-model openness.** Never disable Sybil damping (`T`, `d_burst`, `d_cluster`) as a "reward" for open source—that is equivalent to turning off spam filters for `.org` emails.

Below is a rigorous evaluation of seven mechanism-design replacements:

| Mechanism | Mathematical Formulation / Rule | Pros | Cons / Attack Surface | Verdict for `ph-blockchain` |
|---|---|---|---|---|
| **1. Sybil-Weighted + Bounded Openness Boost (or Tier Badges)** | $w(v) = b_{\text{tier}} \cdot T(a) \cdot d_{\text{burst}} \cdot d_{\text{cluster}}$, with narrow band $b_{\text{tier}} \in [1.0, 1.15]$—or $b_{\text{tier}} = 1.0$ globally with separate FOSS leaderboards. | Kills `FOSS_PURE` bot brigading instantly; keeps commercial makers competitive ($1.15\times$ max gap instead of $7.5\times$). | Still requires tier classification if $b_{\text{tier}} > 1.0$. | **ADOPT ($b_{\text{tier}} = 1.0$ default feed; dedicated FOSS tab).** |
| **2. Concave Cluster / Cohort Aggregation** | Group votes into $M$ independent trust/network clusters $C_m$: $\text{Score}(p) = \sum_{m=1}^{M} \sqrt{\sum_{v \in C_m} T(a_v)}$. | Provably bounds Sybil gain inside any single network/ASN/community cluster to $O(\sqrt{k})$; echoes Gitcoin Passport + cluster-matching [Weyl, Buterin & Hitzig, *Liberal Radicalism*, *Management Science* 2019]. | False-positive clustering penalises big companies/universities; hard to explain arithmetic on a casual consumer UI card. | **ADOPT for `d_cluster`**, replacing arbitrary `kappa = 3` per-vote formula with exact sub-additive cluster sum. |
| **3. Daily Voice-Credit Budget (1-D Quadratic Voting)** | Each user gets $B = 100$ voice credits/week; casting $c$ credits on product $p$ costs $c^2$ credits, yielding $\sqrt{c^2} \cdot T(a) = c \cdot T(a)$ points [Lalley & Weyl, *AEA Papers & Proc.*, 2018]. | Forces *opportunity cost*: upvote rings that vote on 15 products/day exhaust budget ($15 \times 1^2$ vs. focused genuine fan casting $c=3$ for cost $9$). | Classic QV collapses under Sybils: splitting 9 credits across 9 fake accounts yields $9\sqrt{1} = 9$ vs. 1 honest user getting $\sqrt{9} = 3$. Must still multiply by $T(a)$. | **ADOPT simplified version: Soft Daily Scarcity** (after $k=5$ votes/day, marginal weight decays as $1/\sqrt{n - 4}$). |
| **4. Conviction Voting / Time-Weighted Decay** | Inspired by 1Hive / Commons Stack [Zargham et al., 2019]: score integrates sustained engagement over 7 days ($y_t = \alpha y_{t-1} + w_t$) plus 7-day retention re-attestation. | Defeats "hour-1 flash brigades" and launch-day pricing-page stripping; rewards tools people still use on Day 7. | Incompatible with Product Hunt's signature *24-hour daily sprint* excitement; delays media/PR narrative. | **USE FOR "Product of the Week/Month"**, not the 24h daily board. |
| **5. Maker Reputation / Stake-Free Escrow Bond** | Claiming `FOSS_PURE` locks **Maker Reputation Escrow** (e.g., 30-day homepage ban + permanent red `[MISCLASSIFIED]` badge on maker profile + retroactive score recalculation if caught switching to paid within 90 days). | Zero crypto/financial friction; solves the Day-15 Trojan FOSS rug-pull by extending the liability window from 7d to **90d**. | Throwaway maker accounts have nothing to lose unless maker identity is verified (`domain` or `strongId` required to claim `FOSS_PURE`). | **ADOPT (90-day Continuous Covenant + verified maker ID).** |
| **6. Cryptographic Randomised Audits** | Using the Bitcoin blockhash anchored via OpenTimestamps at 00:01 UTC as public randomness seed (cf. RFC 3797 public randomness), draw 5% of launches + 100% of Top-5 launches for deep human + headless-browser audit. | Slashes review panel workload by $>85\%$ while maintaining deterrence via Becker's crime-and-punishment inequality ($p_{\text{audit}} \times \text{Penalty} > \text{Gain}$, Gary Becker, *JPE*, 1968). | Unaudited mid-tier launches (#12–#30) may slip minor infractions through. | **ADOPT immediately.** |
| **7. Prediction / Challenge Markets (Kleros / UMA Optimistic Oracle style)** | Maker posts $\$100$ bond for tier claim; challengers stake $\$100$ to dispute; jury resolves and slashes loser. | Self-funding enforcement; incentivises bounty hunters to catch hidden upsells. | Violates your `BLOCKCHAIN-OPTIONS.md` ("No token... Kitties are not for sale"), creates US CFTC/gambling friction, and enables rich rivals to grief indie FOSS devs with frivolous disputes. | **REJECT financial markets.** Use **Reputation-Staked Bounties** instead (challengers risk their own `T(account)` score if filing >2 rejected challenges). |

### Concrete Code Fix for `src/algorithm.js` (Fixes Sabotage + Scarcity + FOSS Brigading)
Replace `burstDamping` (which uses manipulable `freshShare`) with an **un-gameable baseline prior** (`priorVotes = 50`), apply Sybil defenses to **all** tiers including `FOSS_PURE`, and add **Daily Vote Scarcity**:

```javascript
// Drop-in replacement for voteWeight & burstDamping in src/algorithm.js
export function bayesianBurstDamping(freshCount, totalCount, cfg = CONFIG) {
  // Smoothed fresh ratio prevents a 10-vote launch or