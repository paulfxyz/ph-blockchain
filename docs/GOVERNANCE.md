# Governance

## Principles

1. Arithmetic is public; judgement is documented. Every score change, classification decision and weight adjustment lands on the log with a reason code and an evidence hash.
2. Policy is separable from measurement. The openness multipliers and the FOSS policy are named knobs; a tier-neutral configuration is always shippable by changing parameters only.
3. Nobody judges their own case. A panel member cannot rule on a product they or their employer have a stake in; stakes are declared publicly. The attestor and the appeals reviewer are different people.
4. Fork-friendly. MIT licence. If Product Hunt declines, anyone can run the ledger and scorer over public data and publish a reproducible rival ranking.

## Algorithm changes

Proposals are pull requests to `docs/` and `src/algorithm.config.js`, simulated against the public replay, and published as `algo.publish` at least 14 days before activation, with the config hash and the tables hash. Parameters are versioned; old scores stay replayable by version. Detector thresholds that are not required to reproduce the arithmetic may be disclosed after a 30 to 90 day delay.

## Roles

| Role | Does | Cannot |
|---|---|---|
| Operator (Product Hunt or a mirror) | Runs the sequencer and signer, publishes tiles | Rewrite history; change weights without an event |
| Witnesses (5 to 7, independent) | Verify consistency, cosign checkpoints | See entries; collude with the operator |
| Review panel (mix of staff, makers from both free and commercial worlds, independents) | Classification disputes, fraud adjudications with written reasons | Rule on their own stake |
| Appeals panel (second, disjoint) | Reviews panel decisions; restores weights | Be the same people as the first panel |
| Monitors and auditors (anyone) | Replay, compare, publish discrepancies | n/a |

## Decision states for a ballot

`review-flag` (private) then `weight-held` (shown as "pending" on the card, not as an accusation) then an adjudicated `weight.adjust` with a reason code. A successful appeal appends a `restore` event; nothing is rewritten and no badge remains. Target: written reasons, notice, human review, and restoration within a published service level.

## Fast track

Launch-day provable violations (for example a repository that does not contain the product, or a payment page appearing during the launch window) can freeze the tier within 2 hours; the freeze is a log event and is reviewed afterward. Disputes by rivals carry a micro-bond and are deduplicated by evidence, not petition size.

## Transparency about the operation itself

Publish monthly: number of classification disputes, median time to resolution, upheld and overturned shares, appeals filed and upheld, witness uptime, log incidents, and the share of cohort reports suppressed. Telemetry is aggregate; no per-account data leaves the private plane.

## Neutrality note

The multipliers favour free and open products by design, and that is the debate to have in the open. Anyone can compare Clean (tier-neutral) and Kitty on every launch. If the community decides the preference should go, the change is one `algo.publish` event.
