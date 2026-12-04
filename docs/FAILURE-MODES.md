# Failure modes and kill criteria

Every reviewer was asked what would make them stop. The union, deduplicated. If these happen, the project should be killed or narrowed, and we say so now.

## Kill or narrow if

| # | Condition | Raised by |
|---|---|---|
| 1 | After the DPIA, Product Hunt insists immutable public handles, exact histories and reasons are non-negotiable and withdrawal and erasure cannot be handled lawfully | Kimi |
| 2 | Exact public trust replay is declared mandatory but sensitive inputs cannot be published, leaving a misleading reproducibility promise | Kimi |
| 3 | The flat +1 remains available to every unvalidated account despite simulations showing cheap sybils dominate launches | Kimi, Gemini, Grok, GPT |
| 4 | Nobody funds human review, appeals, classification disputes and harassment response ("hashing is cheap, accountable operation is not") | Kimi, Grok |
| 5 | Witnesses are controlled by the same operator and marketing still says "decentralised" | Kimi, Fable |
| 6 | Cohort data repeatedly permits singling-out or harassment and the team refuses aggregate-only publication | Kimi |
| 7 | No receipts, completeness monitoring, correction events or appeals path, so the system verifies whatever the operator chose to include | Kimi, Fable |
| 8 | The success metric becomes "we anchored something on Bitcoin" instead of detected tampering, reproducible scores, remedies and reduced manipulation | Kimi |
| 9 | Counsel at Product Hunt says no to the identity link in a 60-minute review | Grok |
| 10 | In shadow mode the proxy ranking never differs from the official one on contested days (no story, no value) | Grok |
| 11 | A rival campaign shows a sybil attack on the testbed that the audit cannot catch and the gate cannot stop at low cost | GPT |

## Operational failure modes

| Failure | Impact | Mitigation |
|---|---|---|
| Sequencer down | Voting continues, unwitnessed; daily rank stays provisional | Outbox absorbs load; banner; `log.outage` entry |
| Witnesses below k | Clients cannot reach quorum | Operator-only checkpoints labelled as such; contact witnesses |
| Restore from stale backup | Self-inflicted fork witnesses refuse forever | Signer guard; freeze and new origin committing to last good checkpoint |
| Clock skew | Backdating arguments | Three NTS sources; refuse to sign on skew over 2 s; witness timestamps |
| Key compromise | Forged appends | Keyring revoke at `lastGoodSize` ([KEYS.md](KEYS.md)) |
| False-positive wave on honest newcomers | Backlash, appeals flood | Audit triggers route to human review, never auto-penalise others; appeal SLA |
| Classification fraud | Hundreds of votes upgraded | Covenant window, fast-track freeze, bond |
| Defamation claim over a label | Legal | No public offender registry; weight changes with reason codes only |
| Brand or trademark letter | Takedown | Original art, serious mode, content survives deleting the joke |
