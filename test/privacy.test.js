import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nullifier, clusterTag, newVoteRef, bucketTs, bandAge } from '../src/privacy.js';
import { launchReport, differencingAttack } from '../src/reports.js';

const k = Buffer.alloc(32, 7), ke = Buffer.alloc(32, 9);
const b = (ageDays, verification = 'email') => ({ ref: Math.random() + '', account: { ageDays, votes90d: 10, makers90d: 3, catEntBp: 5000, verification, comments90d: 0, launches: 0, timeEntBp: 5000, noveltyBp: 5000, ringBp: 0 } });
const pop = (n, f) => Array.from({ length: n }, (_, i) => f(i));

test('nullifier: deterministic per (key, product); unlinkable across products and across users', () => {
  assert.equal(nullifier(k, 'p1'), nullifier(k, 'p1'));
  assert.notEqual(nullifier(k, 'p1'), nullifier(k, 'p2'));
  assert.notEqual(nullifier(k, 'p1'), nullifier(Buffer.alloc(32, 8), 'p1'));
  assert.match(nullifier(k, 'p1'), /^[0-9a-f]{64}$/);
});

test('cluster tags only link inside one product; vote refs are random', () => {
  assert.equal(clusterTag(ke, 'c1', 'p1'), clusterTag(ke, 'c1', 'p1'));
  assert.notEqual(clusterTag(ke, 'c1', 'p1'), clusterTag(ke, 'c1', 'p2'));
  assert.notEqual(newVoteRef(), newVoteRef());
});

test('timestamps are bucketed and ages are banded', () => {
  assert.equal(bucketTs(1_700_000_123_456), 1_700_000_100_000);
  assert.deepEqual([3, 30, 200, 900].map(bandAge), ['lt7d', '7-90d', '90-365d', 'gt1y']);
});

test('vectors: privacy values are reproducible', () => {
  const v = JSON.parse(readFileSync(new URL('./vectors.json', import.meta.url)));
  assert.equal(nullifier(k, 'p-foss'), v.privacy.nullifier);
  assert.equal(clusterTag(ke, 'c-1', 'p-foss'), v.privacy.clusterTag);
});

test('cohort reports: no report under 100 votes; small cells suppressed incl. complementary suppression', () => {
  assert.equal(launchReport(pop(99, () => b(500))).published, false);
  const ballots = [...pop(110, () => b(500)), ...pop(5, () => b(2)), ...pop(30, () => b(30))];
  const r = launchReport(ballots);
  assert.equal(r.published, true);
  assert.equal(r.cuts.age['lt7d'], 'suppressed');
  const hidden = Object.values(r.cuts.age).filter(x => x === 'suppressed').length;
  assert.ok(hidden >= 2, 'a lone hidden cell would be recoverable by subtraction from the total, so a second one is hidden');
});

test('differencing attack is real, which is why arbitrary cohort filters are not offered', () => {
  const ballots = [...pop(150, () => b(500)), b(800, 'strongId')];
  const d = differencingAttack(ballots);
  assert.equal(d.q1 - d.q2, 1);
});

test('differential privacy: seeded noise is reproducible and different seeds differ', () => {
  const ballots = pop(300, i => b(i % 2 ? 500 : 50));
  const a = launchReport(ballots, { epsilon: 1, seed: 7 }), a2 = launchReport(ballots, { epsilon: 1, seed: 7 }), c = launchReport(ballots, { epsilon: 1, seed: 8 });
  assert.deepEqual(a, a2); assert.notDeepEqual(a.cuts, c.cuts);
});
