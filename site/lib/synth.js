// Synthetic populations for simulations and the in-browser lab. Dependency-free (runs in Node and in the browser).
// These are ASSUMED behaviours, not measurements of Product Hunt. Every profile is a published, arguable guess (docs/EVALUATION.md).
export function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pickOne = (r, xs) => xs[Math.floor(r() * xs.length)];

export const KINDS = {
  honest:     { label: 'Honest regulars',                       truth: 'honest', note: 'Real, established users with varied activity.' },
  newHonest:  { label: 'Honest newcomers (invited by the maker)', truth: 'honest', note: 'Real people, fresh accounts. Look like a farm to any detector.' },
  farm:       { label: 'Cheap fresh farm',                       truth: 'fake',   note: 'Accounts made this week, thin history. 60% are linked by the cluster detector.' },
  agedBought: { label: 'Aged accounts bought on a marketplace',  truth: 'fake',   note: 'Old accounts with plausible history. Nothing here can tell them from honest regulars.' },
};

export function profile(kind, r) {
  switch (kind) {
    case 'honest': return { ageDays: ri(r, 40, 1800), votes90d: ri(r, 5, 120), makers90d: ri(r, 3, 40), catEntBp: ri(r, 4000, 9500), verification: pickOne(r, ['email', 'oauth', 'phone', 'oauth', 'phone']), comments90d: ri(r, 0, 30), launches: r() < 0.08 ? 1 : 0, timeEntBp: ri(r, 5000, 9500), noveltyBp: ri(r, 7000, 10000), ringBp: ri(r, 0, 800) };
    case 'newHonest': return { ageDays: ri(r, 0, 10), votes90d: ri(r, 0, 3), makers90d: ri(r, 0, 2), catEntBp: ri(r, 0, 3000), verification: pickOne(r, ['email', 'oauth', 'oauth']), comments90d: ri(r, 0, 2), launches: 0, timeEntBp: ri(r, 2000, 6000), noveltyBp: ri(r, 5000, 9000), ringBp: ri(r, 0, 1500) };
    case 'farm': return { ageDays: ri(r, 0, 6), votes90d: ri(r, 0, 2), makers90d: ri(r, 0, 2), catEntBp: ri(r, 0, 1500), verification: pickOne(r, ['none', 'email']), comments90d: 0, launches: 0, timeEntBp: ri(r, 0, 2000), noveltyBp: ri(r, 0, 2000), ringBp: ri(r, 4000, 9000) };
    case 'agedBought': return { ageDays: ri(r, 200, 900), votes90d: ri(r, 10, 60), makers90d: ri(r, 4, 20), catEntBp: ri(r, 3000, 6000), verification: pickOne(r, ['email', 'oauth', 'phone']), comments90d: ri(r, 0, 8), launches: 0, timeEntBp: ri(r, 4000, 7000), noveltyBp: ri(r, 5000, 8000), ringBp: ri(r, 0, 500) };
    default: throw new Error('unknown kind ' + kind);
  }
}

/** @returns ballots {ref, account, cluster, kind} for n accounts of one kind. Deterministic for (kind, n, seed). */
export function population(kind, n, seed, idPrefix = kind) {
  const r = prng(seed);
  const clusters = Math.max(1, Math.round(n / 25));
  return Array.from({ length: n }, (_, i) => {
    const account = { id: idPrefix + i, ...profile(kind, r) };
    const cluster = kind === 'farm' && r() < 0.6 ? idPrefix + '-c' + (i % clusters) : null;
    return { ref: idPrefix + '-' + i, account, cluster, kind };
  });
}
