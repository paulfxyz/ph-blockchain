# Contributing

Issues, critiques and better coefficients are the whole point. Rules of the house:

- Keep `npm test` green. Zero runtime dependencies for the reference code.
- Any algorithm change must include simulation output (`npm run simulate`) and a test for the behaviour you want. If you change `src/algorithm.config.js` or the lookup tables, regenerate with `npm run tables`, `npm run vectors` and `npm run build:site`, and say so in the pull request.
- `src/algorithm.js` must stay free of `Math.*` and of imports other than the config and tables: the same file runs in the browser lab.
- Claims need a source or a test. Mark anything unverified as unverified.
- Be kind to people, ruthless with cheaters' incentives.
- No tokens, no coins, no NFTs, no per-vote blockchain writes.
- Never publish an accusation about a real maker or account. Use synthetic data and neutral vocabulary ("cluster concentration", not "fraud").
- Branding: original art only. No stills, audio, fonts or likenesses from any show. See [BRAND-SAFETY](docs/BRAND-SAFETY.md).
- Review the [objections](docs/OBJECTIONS.md) and [failure modes](docs/FAILURE-MODES.md) before proposing a big change; if you can answer one of them better, open a pull request.
