// Builds examples/ledger.sample.json (+ witness cosignatures) so anyone can run `npm run verify`, and the explorer data for the landing page.
import { writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Ledger, signerFromSeed, newSigner } from '../src/ledger.js';
import { Witness } from '../src/witness.js';
import { nullifier, clusterTag, bandAge, bandTrust, bucketTs } from '../src/privacy.js';
import { population } from '../src/synth.js';
import { trustBp } from '../src/algorithm.js';

const signer = signerFromSeed(createHash('sha256').update('ph-blockchain sample ledger v1.1').digest());
const L = new Ledger(signer);
const trusted = { [L.origin]: { name: L.origin, publicKeyPem: signer.publicKeyPem } };
const wit = ['witness-1.example', 'witness-2.example', 'witness-3.example'].map((n, i) => {
  const s = signerFromSeed(createHash('sha256').update('sample witness ' + i).digest());
  return { name: n, signer: s, w: new Witness(n, s, trusted), publicKeyPem: s.publicKeyPem };
});
const t0 = 1796342400000; // 2026-12-04T00:00:00Z
let t = t0; const tick = ms => bucketTs(t += ms);
const products = [['p_jager', 'FOSS_PURE'], ['p_openledger', 'FOSS_PURE'], ['p_shiny', 'FREEMIUM']];
L.append('algo.publish', { version: 'kitty-count/1.1.0', configSha256: createHash('sha256').update('src/algorithm.config.js').digest('hex').slice(0, 16), tablesSha256: 'see src/tables.js' }, t, 'evt-algo-1');
for (const [p, tier] of products) L.append('product.classify', { product: p, tier, evidence: 'sha256:' + createHash('sha256').update(p).digest('hex').slice(0, 16), predicates: tier === 'FOSS_PURE' ? ['P_OSIC', 'P_ZEF', 'P_NO_FUNNEL'] : ['P_FREE_ENTRY'] }, tick(1000), 'evt-cls-' + p);
L.seal(tick(1000));
let n = 0;
const kUserOf = id => createHash('sha256').update('k-user ' + id).digest();
const kEpoch = createHash('sha256').update('k-epoch 2026-12').digest();
const cast = (b, product) => {
  const ref = createHash('sha256').update(b.ref + product).digest('hex').slice(0, 32);
  const body = { ref, product, nul: nullifier(kUserOf(b.account.id), product), ageBand: bandAge(b.account.ageDays), trustBand: bandTrust(trustBp(b.account)), src: 'feed' };
  if (b.cluster) body.cl = clusterTag(kEpoch, b.cluster, product);
  L.append('vote.cast', body, tick(7000 + (n++ % 5) * 1000), 'evt-vote-' + n);
  return ref;
};
const pops = [...population('honest', 40, 11, 'h'), ...population('newHonest', 6, 12, 'n'), ...population('farm', 12, 13, 'f')];
const refs = [];
pops.forEach((b, i) => { const p = products[i % 3][0]; refs.push([cast(b, p), b, p]); });
L.seal(tick(1000));
// a retraction and a re-vote (allowed: cast -> retract -> cast) plus an adjudicated weight adjustment for a farm account
const [r0, b0, p0] = refs[0];
L.append('vote.retract', { ref: r0, reason: 'user' }, tick(2000), 'evt-retract-1');
cast({ ...b0, ref: b0.ref + '-again' }, p0);
const [rf, , pf] = refs.find(([, b]) => b.account.id.startsWith('f'));
L.append('weight.adjust', { ref: rf, product: pf, action: 'zero', reason: 'adjudicated:coordinated-farm', evidence: 'sha256:' + createHash('sha256').update('case-1').digest('hex').slice(0, 16) }, tick(2000), 'evt-adj-1');
L.seal(tick(1000));
const first = L.checkpoint(tick(1000));
const size1 = L.entries.length;
for (const w of wit) w.w.addCheckpoint(first.note, [], t);
L.append('score.checkpoint', { product: 'p_jager', algo: 'kitty-count/1.1.0', tickSize: size1, rawBallots: 14, cleanBp: 99100 }, tick(1000), 'evt-score-1');
L.seal(tick(1000));
const last = L.checkpoint(tick(1000));
const cos = wit.map(w => w.w.addCheckpoint(last.note, L.consistencyProof(size1, last.size), t));
const policy = { log: trusted[L.origin], witnesses: wit.map(w => ({ name: w.name, publicKeyPem: w.publicKeyPem })), k: 2 };
const out = { ...L.export(), publicKeyPem: signer.publicKeyPem, policy, cosignatures: cos.filter(c => c.ok).map(c => c.cosignature) };
mkdirSync('site/data', { recursive: true });
writeFileSync('examples/ledger.sample.json', JSON.stringify(out, null, 1));
writeFileSync('site/data/ledger.sample.json', JSON.stringify(out));
const idx = out.entries.findIndex(e => e.type === 'vote.cast');
writeFileSync('examples/proof.sample.json', JSON.stringify({ index: idx, size: last.size, root: last.root, entry: L.entries[idx], proof: L.inclusionProof(idx, last.size) }, null, 1));
console.log('sample ledger:', L.entries.length, 'entries,', L.checkpoints.length, 'checkpoints,', out.cosignatures.length, 'cosignatures');
