# Proposal to the Product Hunt team

An unofficial, open-source proposal. Not affiliated with Product Hunt.

## 1. The problem

Product Hunt's daily rank allocates press, customers and fundraising attention. Outsiders cannot recompute it, purchased or coordinated votes and honest launches look similar from the outside, and quiet ranking changes are exactly the legitimacy gap a public log would close. Scale is small enough to audit: a #1 launch has historically landed at a few hundred final upvotes (third-party analysis puts the median around 344, and #5 around 152, per [Hunted](https://hunted.space/product-hunt-upvotes-to-rank-1)). Product Hunt already states policies against vote manipulation ([Community Guidelines](https://help.producthunt.com/en/articles/3615694-community-guidelines), [fair voting](https://help.producthunt.com/en/articles/11869098-how-does-product-hunt-ensure-fair-voting-and-prevent-spam-or-vote-manipulation)); a public, witnessed log makes that stance checkable.

## 2. The proposal in two products

| Product | What it is | What it needs from Product Hunt |
|---|---|---|
| A. The ledger | A public, append-only, witnessed log of vote events, plus receipts for voters, plus fixed cohort reports | An outbox in the vote transaction; the keys; a counsel review |
| B. The Kitty Count | An open, integer-only scoring function that publishes three numbers per launch: Raw, Clean, Kitty. The Kitty view prefers fully free, open-source, no-upsell products | Nothing, until the community agrees on the policy |

You can adopt A without B. Everything in B is a named knob with a neutral setting.

## 3. Why Product Hunt should want it

- A free audit: if the shadow ranking agrees with yours, you have independent proof; if it does not, you learn where.
- Evidence for human review that already exists, with reason-coded decisions and an appeal path.
- A defence against both sides: makers accused of buying votes can prove they did not; rivals cannot flood a launch to depress it (floods cannot lower honest weights).
- A relying party for journalists, editors and extensions.

## 4. What we are asking for

A 90-day shadow experiment: a named owner in trust and safety, a read-only export or permission to mirror public pages within robots and terms, and a counsel review before any identity link is published. See [PITCH.md](PITCH.md).

## 5. What we are not asking for

A token. Votes on a public chain. A replacement homepage. Public accusation of any account. Public per-voter identity by default.

## 6. Risks we own

Classification disputes, review cost, honest-newcomer false positives, aged-account markets, the legal burden of any identity disclosure, and brand risk of the joke. Each is written down with a mitigation in [FAILURE-MODES.md](FAILURE-MODES.md), [THREAT-MODEL.md](THREAT-MODEL.md), [PRIVACY.md](PRIVACY.md) and [BRAND-SAFETY.md](BRAND-SAFETY.md).
