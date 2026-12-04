# Roadmap

| Phase | Weeks | Deliverable | Exit criterion |
|---|---|---|---|
| 0. Reference | done | Spec, reference log, witness simulator, integer scorer, simulations, vectors, landing page | `npm test` passes; independent re-implementation reproduces `test/vectors.json` |
| 1. Shadow mode (no permission) | 1 to 4 | Public-data collector, classifier with `unknown` tier, proxy ranker, static board ([SHADOW-MODE.md](SHADOW-MODE.md)) | A stranger reclones and matches scores; first disagreement report |
| 2. Counsel and DPIA | 2 to 6 | DPIA, lawful-basis assessments, retention schedule signed off | 60-minute counsel review passes, or the project narrows |
| 3. Read-only pilot | 6 to 10 | One historical Product Hunt day through the full pipeline on a sandbox export | Replay reproduces yesterday's shadow scores from tiles alone |
| 4. Dual-write | 10 to 18 | Outbox in the vote transaction, tiles, 5-of-7 witnesses, anchors. No change to ranking | Zero missed events over 30 days; receipts honoured within the 60-second deadline |
| 5. Cards and cohort reports | 14 to 22 | Transparency card for every tier; fixed cohort reports with suppression | No re-identification found by the bounty |
| 6. Clean and Kitty tabs | 22 to 30 | Both views live as labelled tabs; appeals live | Appeal rate and false-positive burden under the published threshold |
| 7. Bounty and audit | 30 onward | Public bounty; independent audit of the scorer and the privacy design | Findings published, including the embarrassing ones |

Not on the roadmap, deliberately: a token, per-vote blockchain writes, public per-account trust scores, public offender lists.

Deferred research: device-signed vote intents (closes the "operator-authored entries" gap), Semaphore-style anonymous membership for opt-in FOSS votes, a verifiable per-product map, bridging-based ranking, a calibrated vote-validity model.
