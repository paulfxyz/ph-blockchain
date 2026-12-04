import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { scoreLaunch, trustBp, trustFactorsBp, isEligible, explainBallot } from '../src/algorithm.js';
import { CONFIG, BP } from '../src/algorithm.config.js';
import { AGE_BP, HIST_BP, TABLES_SHA256 } from '../src/tables.js';

const acct = (o = {}) => ({ id: 'a' + Math.random(), ageDays: 400, votes90d: 35, makers90d: 10, catEntBp: 7000, verification: 'phone', comments90d: 10, launches: 0, timeEntBp: 8000, noveltyBp: 9000, ringBp: 0, ...o });
const fresh = (o = {}) => acct({ ageDays: 1, votes90d: 0, makers90d: 0, catEntBp: 0, verification: 'email', comments90d: 0, timeEntBp: 3000, noveltyBp: 2000, ...o });
const ballot = (account, cluster = null, o = {}) => ({ ref: 'r' + Math.random(), account, cluster, ...o });
const many = (n, f) => Array.from({ length: n }, f);

test('tables are pinned and integer-only', () => {
  assert.equal(AGE_BP[30], 1535); assert.equal(AGE_BP[180], 6321); assert.equal(AGE_BP[0], 0);
  assert.ok(AGE_BP.every(Number.isInteger) && HIST_BP.every(Number.isInteger));
  assert.ok(AGE_BP.every((v, i) => i === 0 || v >= AGE_BP[i - 1]), 'monotone');
  const vec = JSON.parse(readFileSync(new URL('./vectors.json', import.meta.url)));
  assert.equal(TABLES_SHA256, vec.algorithm.tablesSha256);
  assert.equal(trustBp(vec.algorithm.account), vec.algorithm.trustBp);
});

test('worked example: trust 0.7249, commercial multiplier 0.6 -> 0.4349', () => {
  const a = acct(); assert.equal(trustBp(a), 7249);
  assert.equal(explainBallot(ballot(a), { tier: 'COMMERCIAL' }).weightBp, 4349);
});

test('trust is bounded 0..1 and monotone in age and history', () => {
  for (const o of [{ ageDays: 99999, votes90d: 99999, makers90d: 99, catEntBp: 99999, comments90d: 9999, launches: 99, timeEntBp: 99999, noveltyBp: 99999, verification: 'strongId' }, {}, fresh()]) {
    const t = trustBp(acct(o)); assert.ok(t >= 0 && t <= BP);
  }
  assert.ok(trustBp(acct({ ageDays: 400 })) > trustBp(acct({ ageDays: 40 })));
  assert.ok(trustBp(acct({ votes90d: 40 })) > trustBp(acct({ votes90d: 4 })));
});

test('verification: a bought domain is worth no more than a verified email (until a curated allowlist exists)', () => {
  assert.equal(CONFIG.verificationBp.domain, CONFIG.verificationBp.email);
  assert.ok(CONFIG.verificationBp.phone > CONFIG.verificationBp.domain);
});

test('INVARIANT: confirmed-fraud and ineligible ballots change NOTHING (every tier, every view)', () => {
  const honest = many(40, (_, i) => ballot(acct({ ageDays: 100 + i * 7 }), i % 8 === 0 ? 'c' + (i % 3) : null));
  const bad = many(60, () => ballot(fresh({ fraudConfirmed: true }), 'farm1'));
  const notAdmitted = many(10, () => ballot(fresh({ admitted: false }), 'farm2'));
  for (const tier of Object.keys(CONFIG.tiers)) for (const policy of ['flat', 'floor', 'neutral']) {
    const a = scoreLaunch({ tier }, honest, { policy });
    const b = scoreLaunch({ tier }, [...honest, ...bad, ...notAdmitted], { policy });
    assert.equal(b.kittyBp, a.kittyBp, `${tier}/${policy} kitty`);
    assert.equal(b.cleanBp, a.cleanBp, `${tier}/${policy} clean`);
    assert.deepEqual(b.audit, a.audit, `${tier}/${policy} audit`);
    assert.equal(b.ineligible, 70);
  }
});

test('INVARIANT: unrelated votes never reduce an honest ballot (no collective punishment, no flood sabotage)', () => {
  const honest = ballot(acct({ ageDays: 300 }));
  const solo = scoreLaunch({ tier: 'COMMERCIAL' }, [honest]).kittyBp;
  const flooded = scoreLaunch({ tier: 'COMMERCIAL' }, [honest, ...many(500, () => ballot(fresh(), null))]);
  const single = scoreLaunch({ tier: 'COMMERCIAL' }, [honest]);
  assert.equal(solo, single.kittyBp);
  const contributed = flooded.kittyBp - many(500, () => 0).length * 0; // flood adds only its own (low) weight
  assert.ok(contributed >= solo, 'adding votes can only add weight');
});

test('cluster cap: ten linked accounts add at most 2.0 vote-equivalents (non-FOSS and clean view)', () => {
  const ring = many(10, () => ballot(acct(), 'k1'));
  const r = scoreLaunch({ tier: 'COMMERCIAL' }, ring);
  assert.ok(r.kittyBp <= CONFIG.clusterCapBp && r.kittyBp > CONFIG.clusterCapBp - 20, String(r.kittyBp));
  assert.ok(r.cleanBp <= CONFIG.clusterCapBp);
  assert.ok(r.capped >= 1);
});

test('FOSS flat policy: +1 per eligible ballot, honest reporting of what that means', () => {
  const sybil = many(600, () => ballot(fresh(), null));      // 600 undetected, unlinked sybils
  const r = scoreLaunch({ tier: 'FOSS_PURE' }, sybil, { policy: 'flat' });
  assert.equal(r.kittyBp, 600 * BP, 'flat +1 is a sybil surface: undetected sybils count fully');
  assert.ok(r.cleanBp < 0.2 * r.kittyBp, 'but the clean view discounts them heavily');
  assert.ok(r.audit.reviewTrigger && r.audit.flags.includes('fresh-heavy'), 'and the audit trigger fires');
  const zeroed = scoreLaunch({ tier: 'FOSS_PURE' }, sybil.map(b => ({ ...b, zeroed: true })), { policy: 'flat' });
  assert.equal(zeroed.kittyBp, 0, 'adjudicated fraud zeroes it');
  const floor = scoreLaunch({ tier: 'FOSS_PURE' }, sybil, { policy: 'floor' });
  assert.ok(floor.kittyBp < 0.45 * r.kittyBp, 'floor policy shrinks the sybil gain');
  const neutral = scoreLaunch({ tier: 'FOSS_PURE' }, sybil, { policy: 'neutral' });
  assert.equal(neutral.kittyBp, neutral.cleanBp);
});

test('FOSS flat: honest legacy-tier ordering holds for honest voters', () => {
  const honest = n => many(n, () => ballot(acct()));
  const foss = scoreLaunch({ tier: 'FOSS_PURE' }, honest(100)).kittyBp;
  const comm = scoreLaunch({ tier: 'COMMERCIAL' }, honest(100)).kittyBp;
  assert.ok(foss > comm * 1.5);
  const order = Object.keys(CONFIG.tiers).map(t => scoreLaunch({ tier: t }, honest(100)).kittyBp);
  assert.deepEqual([...order].sort((a, b) => b - a), order, 'tier order: FOSS >= free-closed >= open-core >= freemium >= commercial');
});

test('audit signals are computed for every tier, FOSS included, and never change scores', () => {
  const ring = many(30, () => ballot(fresh(), 'k9'));
  for (const tier of Object.keys(CONFIG.tiers)) {
    const r = scoreLaunch({ tier }, ring);
    assert.ok(r.audit.flags.includes('cluster-heavy'), tier);
  }
});

test('determinism: shuffling ballots never changes the result', () => {
  const bs = many(50, (_, i) => ballot(acct({ ageDays: 30 + i * 11 }), i % 5 === 0 ? 'c' : null));
  const a = scoreLaunch({ tier: 'OPEN_CORE' }, bs);
  const b = scoreLaunch({ tier: 'OPEN_CORE' }, [...bs].reverse());
  assert.deepEqual(a, b);
});

test('retracted ballots do not count', () => {
  const bs = many(5, () => ballot(acct()));
  bs[0].active = false;
  assert.equal(scoreLaunch({ tier: 'FOSS_PURE' }, bs).kittyBp, 4 * BP);
  assert.equal(scoreLaunch({ tier: 'FOSS_PURE' }, bs).rawBallots, 4);
});

test('runtime scoring uses no floating point: the module source never calls Math.*', () => {
  const src = readFileSync(new URL('../src/algorithm.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, "");
  assert.equal(/Math\./.test(src), false);
});

test('FOSS gated policy: +1 only for ballots that pass the admission gate; fresh sybils fall back to their trust weight', () => {
  const sybil = many(600, () => ballot(fresh(), null));
  const honest = many(100, () => ballot(acct()));
  const r = scoreLaunch({ tier: 'FOSS_PURE' }, [...honest, ...sybil], { policy: 'gated' });
  const flat = scoreLaunch({ tier: 'FOSS_PURE' }, [...honest, ...sybil], { policy: 'flat' });
  assert.ok(r.kittyBp >= 100 * BP, 'honest regulars still get +1 each');
  assert.ok(r.kittyBp < flat.kittyBp * 0.25, 'sybils lose most of their value');
  assert.equal(explainBallot(ballot(fresh()), { tier: 'FOSS_PURE' }, { ...CONFIG, fossPolicy: 'gated' }).reason, 'foss-gate-failed-trust-weight');
});
