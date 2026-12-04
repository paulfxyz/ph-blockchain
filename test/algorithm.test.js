import test from 'node:test';
import assert from 'node:assert/strict';
import { voteWeight, scoreProduct, trust, burstDamping, clusterDamping } from '../src/algorithm.js';

const acct = (o = {}) => ({ id: 'a', ageDays: 400, eligibleVotes90d: 40, distinctMakers90d: 10, categoryEntropy: 0.8, verification: 'phone',
  comments90d: 10, launches: 0, timingEntropy: 0.8, clusterNovelty: 0.9, ringRisk: 0, fraudConfirmed: false, ...o });
const newbie = acct({ ageDays: 0, eligibleVotes90d: 0, distinctMakers90d: 0, categoryEntropy: 0, verification: 'none', comments90d: 0, timingEntropy: 0, clusterNovelty: 0, ringRisk: 0 });
const ctx = { freshShare: 0, clusterVotes: 1 };

test('FOSS_PURE: every non-fraud vote is exactly +1, even from a brand-new account', () => {
  assert.equal(voteWeight(newbie, { tier: 'FOSS_PURE' }, ctx).weight, 1);
  assert.equal(voteWeight(acct(), { tier: 'FOSS_PURE' }, { freshShare: 0.99, clusterVotes: 500 }).weight, 1);
});
test('FOSS_PURE has no cap: 100k votes = 100k points', () => {
  const votes = Array.from({ length: 100000 }, () => ({ account: newbie }));
  assert.equal(scoreProduct({ tier: 'FOSS_PURE' }, votes).score, 100000);
});
test('confirmed fraud counts 0 on every tier', () => {
  for (const tier of ['FOSS_PURE', 'COMMERCIAL']) assert.equal(voteWeight(acct({ fraudConfirmed: true }), { tier }, ctx).weight, 0);
});
test('commercial weight is in [0,1] and never exceeds a FOSS vote', () => {
  for (const tier of ['FREE_CLOSED', 'OPEN_CORE', 'FREEMIUM', 'COMMERCIAL']) {
    const w = voteWeight(acct({ ageDays: 1e5, eligibleVotes90d: 1e4, distinctMakers90d: 99, categoryEntropy: 1, verification: 'strongId', comments90d: 99, timingEntropy: 1, clusterNovelty: 1 }), { tier }, ctx).weight;
    assert.ok(w > 0 && w <= 1, tier + ' ' + w);
  }
});
test('tier ordering: same account weighs more on more-open products', () => {
  const w = t => voteWeight(acct(), { tier: t }, ctx).weight;
  assert.ok(w('FREE_CLOSED') > w('OPEN_CORE') && w('OPEN_CORE') > w('FREEMIUM') && w('FREEMIUM') > w('COMMERCIAL'));
});
test('trust grows with age and verification; ring risk cuts it', () => {
  assert.ok(trust(acct({ ageDays: 400 })) > trust(acct({ ageDays: 10 })));
  assert.ok(trust(acct({ verification: 'phone' })) > trust(acct({ verification: 'none' })));
  assert.ok(trust(acct({ ringRisk: 0.9 })) < trust(acct()) * 0.2);
});
test('damping functions are monotonic and bounded', () => {
  assert.equal(burstDamping(0.1), 1);
  assert.ok(burstDamping(0.9) < burstDamping(0.5) && burstDamping(1) >= 0.35);
  assert.ok(clusterDamping(1) === 1 && clusterDamping(50) < clusterDamping(5));
});
test('600 sybils cannot out-score 300 honest voters on a commercial launch', () => {
  const honest = Array.from({ length: 300 }, (_, i) => ({ account: acct({ id: 'h' + i }) }));
  const sybils = Array.from({ length: 600 }, (_, i) => ({ clusterId: 'c' + (i % 20), account: { ...newbie, id: 's' + i, ringRisk: 0.6 } }));
  const honestOnly = scoreProduct({ tier: 'COMMERCIAL' }, honest).score;
  const attacked = scoreProduct({ tier: 'COMMERCIAL' }, [...honest, ...sybils]).score;
  assert.ok(attacked >= honestOnly, 'sabotage must not hurt the victim');
  assert.ok(attacked < honestOnly * 1.1, `attacked=${attacked} honest=${honestOnly}`);
});
