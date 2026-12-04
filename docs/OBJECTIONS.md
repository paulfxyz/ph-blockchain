# Twenty objections, and the honest answer

Written from the Grok review, tagged by who will say it. "We changed it" means the repository was modified because of the objection. "No good answer" means the design cannot answer it without changing the proposal.

| # | Who | Objection | Honest answer | Status |
|---|---|---|---|---|
| 1 | Product Hunt | The multipliers are a subsidy for non-customers and a hostile fork of the ranking | Two products are glued together: a tamper-evident log, and an editorial policy. The log does not need the policy. Ship the Clean tab (tier-neutral) as default; Kitty is a co-equal, labelled opt-in index | We changed it: three views, Clean first |
| 2 | Product Hunt | You still cannot prove completeness; CT worked because browsers demanded SCTs | Correct. Receipts with a deadline, canary votes, monitors and "as of tree size N" are the analogue; without a relying party the log is a hobby log | We changed it: receipts and honest-limits box |
| 3 | Product Hunt | Witnesses will not cosign personal data | Witnesses receive checkpoints only (a root and a size), never voter payloads. Do not list imaginary witness logos | We changed it: privacy plane, no witness logos |
| 4 | Trust and safety | You published the evasion manual | Publish score arithmetic and the parts that affected a product; delay live detector thresholds by 30 to 90 days | Partly: delayed openness section in ECONOMICS |
| 5 | Trust and safety | Appeals will eat a team you do not have | Cap public outputs at aggregates; named fraud labels only after 60 days of shadow review with a measured appeal rate | We changed it: no public offender list |
| 6 | Trust and safety / legal | A public fraud label is a defamation product | Three states: private review flag, weight-held (shown as pending), and an adjudicated weight change with a reason code; never an offender registry | We changed it |
| 7 | Trust and safety | FOSS flat +1 is the farm's new objective | Right. Admission gate, adjudication, audit trigger, `gated` default, simulation shows the cost | We changed it |
| 8 | Trust and safety | Sabotage is not solved (reports, aged accounts, rival FOSS farms) | Floods cannot reduce honest weights any more (tested); v1 does not beat a professional upvote market | We changed it; limit stated |
| 9 | Trust and safety | Public trust bands are a harassment feature | Removed from the public log; fixed cohort reports with suppression | We changed it |
| 10 | Trust and safety | Retroactive recompute makes yesterday's ranking a lie | The log is append-only; the number people acted on is explained, not silently rewritten: provisional, award-time and corrected ranks are separate | We changed it |
| 11 | Founders | "Free and open source" is a moral claim you are imposing | It is an explicit policy knob with a neutral setting; the repository ships the neutral view | Policy knob |
| 12 | Founders | Honest paid products are punished | Clean view counts them fully; Kitty discount is labelled and optional | Three views |
| 13 | Indie / OSS | Maker-invited newcomers look like fraud | A false positive we measured (Kitty.dev in the day simulation); appeals and invited-versus-organic comparisons | Stated in simulation |
| 14 | Indie / OSS | Classification is bureaucratic | Four predicates, decision tree, 28 edge cases, fast-track dispute with micro-bond | CLASSIFICATION.md |
| 15 | OSS | The licence check is gameable | Complete-source verification, multi-vantage 30-day monitoring, covenant | CLASSIFICATION.md |
| 16 | Press | "Blockchain" in the name will be the headline and it will be wrong | The spec calls it a transparency log and says so on the first screen; the logo keeps the joke | We changed it |
| 17 | Law | GDPR: public per-voter history and erasure | Pseudonymous-open by default, identity opt-in and mutable, DPIA outline, retention table | PRIVACY.md |
| 18 | Law | Trademark: Product Hunt and a TV character | Original art only, no show assets, parody note, serious mode, TRADEMARKS disclaimers | BRAND-SAFETY.md |
| 19 | Security | The operator signs everything; where is voter authenticity | Honest claim is "tamper-evident record of PH's assertions"; per-device signed vote intents are the upgrade | Stated in PROTOCOL |
| 20 | Everyone | Why would Product Hunt ever adopt this | They may not, and the license allows anyone to run a rival reproducible ranking on public data. The realistic ask is a 90-day shadow experiment with a named owner and a counsel review | PITCH.md, SHADOW-MODE.md |

## Where the reviewers disagreed

| Topic | Positions | Our call |
|---|---|---|
| Should flat +1 stay? | Gemini, Grok, GPT, Kimi: not unguarded. Paul: keep the +1 for FOSS | Kept as a named policy with a gate; the debate lives on the page and in the simulator |
| Public identity | Kimi: not by default. Paul's brief: fully public | Mode A default, mode B opt-in, mode C documented and not recommended |
| Delay detector disclosure | Grok: yes. GPT, Kimi: publish inputs with bands | Publish arithmetic; delay live thresholds |
| L2 anchoring | Kimi: drop it. Fable: optional daily root for about $4/year | Optional daily root, never per vote |
| Bubbles theme | Grok: seasoning only. Paul: the identity of the project | Kept on the landing page with original art, plus a serious mode toggle and a brand-safety doc |
