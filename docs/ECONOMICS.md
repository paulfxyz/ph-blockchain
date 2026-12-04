# Economics and mechanism design

The question is not "can a cheater be caught?" but "what does it cost to move the front page, and what does it pay?". Every number below is an assumption to be replaced with data. They are written down so they can be argued with.

## 1. Goodhart and Campbell, applied to the spec

Goodhart's law: when a measure becomes a target it ceases to be a good measure. Campbell's law: the more a quantitative indicator is used for decisions, the more it is subject to corruption pressure. A public scorer is a published target. Every trust factor has a cheap adversarial strategy once it is published:

| Factor | Cheap strategy for a patient attacker | Cost |
|---|---|---|
| Age | Pre-register accounts months ahead or buy aged accounts on grey markets | Capital lock-up, roughly $0.50 to $2 per account (reviewer estimate, unverified) |
| History | Upvote a few top launches regularly so votes survive review | O(1) API calls |
| Diversity | Script uniform choice across categories and makers during warm-up | O(1) |
| Verification | Phone pools, or catch-all mailboxes on cheap domains | Cents at scale |
| Engagement | Generic comments plus a few dummy launches | Pennies of LLM tokens |
| Behaviour | Sample timings from a distribution instead of cron | A few lines of code |
| Ring and novelty | Residential proxies plus randomised bipartite assignment | Cents per account |

The honest conclusion: the scorer is a filter against casual, cheap abuse. It is not a defence against a professional upvote market. The simulation includes aged bought accounts that no factor catches, so nobody can mistake the 600-fresh-bot demo for robustness.

## 2. Equilibrium behaviour when an exemption is worth 2.4 to 160 times as much

A flat, undamped +1 for FOSS_PURE creates an arbitrage cliff: one unverified day-old bot on a FOSS launch was worth 158 times a bot on a commercial launch in v0.1, and 2.9 times an honest human on a commercial launch. Rational makers respond.

| Behaviour | What happens | Defence in v1.1 |
|---|---|---|
| Trojan CLI | A venture-backed SaaS launches an MIT CLI, SDK or template pack with no pricing page and adds "try our cloud" in the README a week later | `P_NO_FUNNEL` covers affiliated paid services; covenant window about 180 days; related-service disclosure |
| Day-8 monetisation | Launch under MIT with no payment links, take the flat votes, add Pro two weeks later | Retroactive reclassification inside the covenant and a permanent maker-level bait-and-switch flag |
| Licence-washing | Put MIT at the repo root and the core logic in closed submodules | Complete-source verification, directory-level scan |
| Sybil on FOSS | 600 undetected accounts add 600 points under flat | Admission gate (`gated` default), audit triggers, adjudication, simulation shows the cost |
| Honest-newcomer penalty | Maker-invited real users look like a farm | Documented false positive; appeals; the gate is the lenient one |

## 3. The economics of buying a win

Use a few-hundred-vote winner as a planning scenario, not a verified statistic. Third-party analysis of Product Hunt launches puts a #1 launch at a median of around 344 final upvotes and a #5 at around 152 ([Hunted](https://hunted.space/product-hunt-upvotes-to-rank-1)), so the swing needed is small. A rough break-even for a conditional prize:

```
V       = incremental qualified visits x conversion x contribution margin
dp      = P(valuable placement | campaign) - P(valuable placement | no campaign)
net EV  = dp x V - fixed cost - n x marginal cost - expected sanctions
```

Illustration only (not market prices): 1,500 incremental visits x 2% x $40 = $1,200; at dp = 0.5 the gross expected benefit is $600. Suppose the leader has 310 points and the challenger 294: the challenger needs 17 flat votes, or 34 commercial votes worth 0.48 each. Buying one false classification can upgrade hundreds of genuine votes: at T = 0.8 and no damping, 300 genuine votes are 144 commercial points versus 300 flat points, a swing of 156 without buying a voter. So classification integrity is worth more to defend than any individual vote.

Also relevant: the US FTC's rule on fake indicators of social-media influence and fake reviews has been in force since 21 October 2024 (16 CFR 465.8), so purchased engagement has legal exposure for buyers ([summary](https://launchrepo.dev/guides/product-hunt-launch-services/)).

## 4. Mechanism alternatives we considered

| Mechanism | Idea | Why not default |
|---|---|---|
| Flat +1 for FOSS (original) | Maximum community signal, zero newcomer penalty | Sybil surface; kept as a policy |
| Gated +1 (v1.1 default) | +1 for credible accounts, trust weight for brand-new ones | Penalises honest newcomers |
| Floor `max(0.4, T)` | Bounded sybil upside | Still a subsidy; sybils at floor are not free |
| Tier-neutral clean score as the default board | Separates anti-spam from openness preference | Does not express the community's preference |
| Quadratic or sqrt voting per cluster | Diminishing returns for linked accounts | Replaced by a hard cluster cap that is easier to reason about |
| Lottery or random-sample audit of ballots | Detection by sampling | Complement, not replacement |
| Staked reputation bond for classification | Cost for false claims | Optional, adds friction for small makers |
| Delayed openness (publish thresholds after 30 to 90 days) | Resist adaptive attackers | A trade against same-day reproducibility; recommended for detector thresholds, not for the arithmetic |
| Bridging-based ranking (Community Notes style) | Reward cross-group agreement | Strong idea for a later experiment; needs rater graph |

Delayed openness deserves a note. The weights and formulas here are public; the live detector thresholds, cluster-linking features and fraud classifier are not required to reproduce the arithmetic and should be disclosed with a delay. The public reproducibility boundary is: anyone can verify inclusion, consistency, signatures and the sum of published integer weights; reproducing trust inputs requires private evidence, handled by independent auditors.

## 5. Where this would be wrong

- If most legitimate winners are FOSS-adjacent, the bonus is redundant and only adds attack surface.
- If aged-account markets are cheap and deep, every trust factor is a discount that bots simply pay for.
- If review capacity is below the dispute rate, the right move is to cut public fraud labels, not hire from the community for free. Budget about 1 appeal per 2,000 weighted votes as a starting guess (reviewer assumption) and price a review panel before claiming "buildable".
