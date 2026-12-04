## Precedents: what actually transferred, and what did not

The draft treats “public log + open formula” as one idea. The record splits it into four different bets. Only two of them have shipped at scale, and neither is “publish every voter’s identity on an append-only log.”

| Precedent | What was public | What worked | What failed | Import for Kitty Count |
|---|---|---|---|---|
| Twitter/X recommendation code, 31 Mar 2023 (`twitter/the-algorithm`) | A snapshot of ranking code, not the served scores, not the training set, not a promise the binary matched the repo | Press and engineers could name signals (graph, engagement). Educational, not operational | Production diverged immediately; many weights were not the live system; no inclusion proof that a given tweet was ranked by the published code. Open-sourcing a formula without a log of inputs does not make a ranking contestable | Do not lead with “we open-sourced an algorithm.” Lead with **recomputable inputs**. Code without a log is a press release |
| X Community Notes (Birdwatch data + open scorer) | Pseudonymous rater IDs, note text, helpfulness labels, bridging algorithm | Outsiders reproduced scores. Bridging (agreement across clusters) is harder to brigade than raw majority. Publication created a research literature, not just a README | Rater identity is not a legal name; the operator still chooses what is shown; gaming and slow publication remain. Openness did not remove the platform | This is the closest product analogue. Copy the **downloadable matrix + versioned scorer**, not a doxxing layer. Pseudonyms were a feature |
| Reddit score fuzzing; HN ring handling | Reddit: algorithm folklore (Salihefendic write-up of the hot formula, mid-2000s) plus **deliberately noisy counts**. HN: public “flagged/dead,” private ring detection; `news.arc` was open years ago; dang has described rings in moderator comments [exact post IDs unverified] | Fuzzing raised the cost of checking whether a bought vote landed. Human review caught reciprocal rings that formulas miss | Exact ranks stayed unauditable, so manipulation folklore never died. Silent penalties read as bias | A public ledger **undoes** Reddit’s anti-audit trick. Say that out loud. You are choosing auditability over fuzzing. You then need another anti-farm tool, because farms will read the log too |
| Wikipedia | Full revision history, talk pages, public pseudonyms; CheckUser and oversight stay private | Public history made citation and revert wars inspectable. Norms (NPOV, RS) matter more than the hash | Harassment via edit history is real. The foundation did **not** publish IP/CheckUser. ArbCom records are redacted | Public *actions*, private *sensors*. Your threat model already says this; the rollout must not “temporarily” publish cluster fingerprints “for the demo” |
| Certificate Transparency | RFC 6962 (2013), RFC 9162 (2021); Chrome CT enforcement for certs issued after 30 Apr 2018 | Logs were voluntary until a **client everyone already used** refused non-logged certs. Witnesses and gossip came after the log existed | Early logs had split-view and “log says yes, browser never checks” problems. Operators still mis-issued; CT made it *visible*, not impossible | External Kitty Count is the log **before** the browser mandate. It proves a method. It does not govern PH until something users already open (a extension, a journalist CMS, an editor bookmark) refuses the unverified number |
| Sigstore Rekor; C2SP signed-note / tlog-witness | Signature transparency log, checkpoints, optional witnesses | Cheap append-only proofs without a token. Rekor showed developers will verify if the client (cosign) does it for them | A log nobody’s client checks is a write-only hard drive | Ship a verifier in the extension, not a whitepaper about witnesses. Witnesses without a client policy are theatre |
| Key transparency (CONIKS, Melara et al., USENIX Security 2015; Google Key Transparency; later SEEMless / IETF KT drafts; Apple Contact Key Verification) | Consistency proofs that a key binding did not silently change, with privacy of the lookup | The user-visible object is “this key is the same one as yesterday,” not “here is everyone’s social graph” | Full publication of the binding graph was rejected for privacy. Auditing ≠ dumping | Your HMAC-salt design matches this literature. A no-permission mirror that keys rows by **raw PH handle** walks away from it |
| Estonia / Guardtime KSI | Hash-calendar timestamps for some government logs, 2010s [which registries, and whether they are “a blockchain,” are oversold in vendor copy — treat marketing claims as unverified] | Independent timestamping of roots is useful and old | Branding a hash calendar as a new chain convinced nobody technical and attracted the wrong allies | OpenTimestamps on **roots** is the honest version. Do not cite KSI as proof that “governments put every vote on a chain” |
| Steam review-bomb policy (~2019 off-topic score windows); Amazon fake-review lawsuits and purges (2022–2023 civil cases; FTC fake-review rule, 2024) | Platforms deleted or segmented reviews and sometimes sued brokers. Criteria were partly public (Steam histograms, “off-topic”) | Visible separation of “this burst is not the product” beat silent deletion for user trust | Purges without a stable public rule spawned conspiracy. Lawsuits hit sellers and brokers, not “transparency startups” | A transparency card that **segments** fresh-account votes is Steam-shaped and politically easier than zeroing people. Suing farms is PH’s job, not yours |
| Product Hunt’s own anti-manipulation rules | PH has long prohibited bought and coordinated upvotes [exact policy revision dates and wording unverified — quote the live ToS/help center, do not invent a year] | The community already believes rings exist. You are not introducing the scandal | PH staff have private signals you will never have. Public re-rankings that claim to “prove fraud” without those signals have been wrong often enough to burn reporters | Label every external score **incomplete**. “PH rank vs public-only Kitty Count” is a disagreement report, not a guilty verdict |

**Draft error to fix.** `ARCHITECTURE.md` “shadow mode” assumes a trigger on PH’s Postgres. That is a partnership feature, not an experiment. An external project that implies it has `trustBp`, device clusters, or phone-verification bands is fabricating features. Split the spec:

- `kitty-count/public-1` — only fields a stranger can see.
- `kitty-count/1.x` — full formula, **inapplicable** until PH (or the user, on their own session) supplies the private factors.

Publishing the full formula while scoring with the public subset is fine. Publishing a number as if the full formula ran is not.

## What a no-permission shadow mode is allowed to know

Public launch pages already list upvoters by handle [confirm against a live page before the README claims “already visible”; do not rely on memory of the UI]. That is the entire lawful corpus until someone opts in.

You do **not** get: IP, device, phone/OAuth level, session entropy, email, salted cluster IDs computed from PH’s secret, retraction reasons, or “fraud-confirmed.” Join date, prior launches, and a sample of past upvotes may be on profiles; treat each as **present/absent per page**, not as a guaranteed column.

So the public weight cannot be your `T(account)`. A honest public score:

```
w_pub(v) =
  0                      if voter handle is on the public retraction list you maintain
  1                      if tier == FOSS_PURE and license evidence verifies
  m_tier * T_pub(handle) otherwise

T_pub = 0.5*age_if_shown + 0.3*log_prior_public_upvotes + 0.2*reciprocity_penalty
missing field => that term is ABSENT, not zero, and the card says "unobserved"
```

Missing ≠ suspicious. A card that prints “trust 0.00” because the profile hid a join date is a defamation engine.

FOSS classification **can** be external and is the part worth doing first: launch URL → linked repo → `LICENSE` blob hash → OSI SPDX list → pricing-page snapshot hash. That does not need PH’s database. It will be wrong (monorepos, paid cloud beside an MIT core, launch-day pricing pages). Publish the evidence hashes and a dispute button. Never auto-apply flat +1 on a crawl you have not re-checked after the launch hour. Your own “strip the pricing page for launch day” weakness is the default case, not an edge case.

## Staying clean: legal and ToS

This is not legal advice. It is the risk list counsel should redline before the first fetch.

**Contract.** PH’s Terms almost certainly restrict scraping, automated collection, and derivative ranking products [exact clause unverified]. A ToS breach is a contract problem even when it is not a crime. Practical consequence: cease-and-desist, account bans, Cloudflare blocks, not a dramatic prosecution. Do not open PH accounts whose only job is scraping. Do not ask volunteers to “just log in and dump.”

**CFAA (US).** *Van Buren v. United States*, 594 U.S. 374 (2021), held that “exceeds authorized access” is about gates, not purpose. *hiQ Labs v. LinkedIn* (9th Cir. 2022, after the Supreme Court GVR) is the public-page scraping case people cite. Neither case is a permission slip. Bypassing login walls, CAPTCHAs, or IP blocks moves you toward “without authorization.” Stay on pages a logged-out browser can open. Stop when blocked. Do not rotate proxies to evade a block — that is the fact pattern that makes the case ugly.

**Copyright and database right.** Facts (handle X upvoted product Y, if displayed) are not copyrightable in the US. The page design, copy, and images are. EU sui generis database right (Directive 96/9/EC) can protect a substantial extraction of a database even when individual facts are thin. A systematic daily pull of every upvoter on every launch, republished as your own searchable voter graph, is the extraction a rights holder would plead. Mitigations that actually change the facts: fetch only the launches you re-rank that day; store the minimum fields; link back; do not offer “download every PH user.” A journalist-style sample beats a mirror of the whole social graph.

**GDPR / UK GDPR.** Handles are personal data. You did not get them from the user, so Art. 14 transparency applies if you are in scope (establishment or targeting). Art. 6 needs a basis; “we found it on PH” is not one. Legitimate interest (Art. 6(1)(f)) is arguable for a ranking audit and weak for a permanent, searchable “who upvotes whom” graph. Art. 17 does not care that you hashed the row. Crypto-shredding in *your* mirror means: delete the handle, keep an unlinkable count. Do not put raw handles in an OpenTimestamps payload or an L2 calldata blob — your own `BLOCKCHAIN-OPTIONS.md` already forbids that, and a public mirror is where people will violate it for the screenshot.

**Defamation and harassment.** “Sybil,” “farm,” “bought” are accusations. Public-only signals do not prove them. Allowed copy: “62% of visible upvoters have no other public upvote in our 90-day window.” Forbidden copy: “this maker bought votes.” Reciprocal-handle graphs are especially explosive (two friends who always upvote each other). Show the edge list to the subjects first, or do not show it. No voter-shaming pages, no “worst voter” boards, no notifications that ping a person because they upvoted.

**Extension store rules.** Manifest V3, no remote code, no reading of PH cookies, no `webRequest` blocking of PH, no injection into logged-in API responses that the user did not ask to export. The extension may overlay a number on pages the user is already viewing, fetched from **your** static site. That is the clean architecture: the extension is a viewer, not a crawler farm.

**What “clean” costs you.** You will miss private anti-abuse signals, so you will under-call some farms and over-call some legitimate launch-day communities (a Discord of real users who joined PH this week). Print the false-positive mode on the card. If you cannot say the sentence “this is not a fraud finding,” you are not ready to ship the number.

## Two-week MVP: a leaderboard, not a chain

Week-one blockchain branding is how this fails a security-engineer sniff test. Ship the disagreement report. Add the hash chain only where it stops you lying about your own history.

**Days 1–3 — corpus and honesty boundary.** A single logged-out fetcher for the public daily leaderboard and each launch’s visible upvoter list, rate-limited, identified User-Agent, abort-on-403. Schema:

```sql
launch(id, day, name, url, ph_rank, ph_votes_visible, repo_url, tier_claim, tier_status)
upvote(launch_id, handle, position_on_page, fetched_at)  -- no email, no ip
evidence(