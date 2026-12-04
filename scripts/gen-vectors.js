// Deterministic test vectors anyone can reproduce in another language: node scripts/gen-vectors.js > test/vectors.json
import { createHash } from 'node:crypto';
import { leafHash, nodeHash, root, inclusionProof, consistencyProof, EMPTY_ROOT } from '../src/merkle.js';
import { canonical } from '../src/canonical.js';
import { nullifier, clusterTag } from '../src/privacy.js';
import { signerFromSeed, Ledger } from '../src/ledger.js';
import { rawPublicKey } from '../src/note.js';
import { trustBp, scoreLaunch } from '../src/algorithm.js';
import { TABLES_SHA256 } from '../src/tables.js';
const hx = b => Buffer.from(b).toString('hex');
const leaves = n => Array.from({ length: n }, (_, i) => leafHash(Buffer.from('leaf-' + i)));
const L4 = leaves(4), L7 = leaves(7);
const seed = createHash('sha256').update('ph-blockchain test vector seed v1').digest();
const signer = signerFromSeed(seed);
const led = new Ledger(signer);
led.append('product.classify', { product: 'p-foss', tier: 'FOSS_PURE', evidence: 'sha256:00' }, 1_700_000_000_000, 'id-0001');
led.append('vote.cast', { ref: 'r-0001', product: 'p-foss', nul: nullifier(Buffer.alloc(32, 7), 'p-foss'), ageBand: '90-365d', trustBand: 'high', cl: clusterTag(Buffer.alloc(32, 9), 'c-1', 'p-foss') }, 1_700_000_060_000, 'id-0002');
led.seal(1_700_000_120_000);
const cp = led.checkpoint(0);
const acct = { id: 'a', ageDays: 400, votes90d: 35, makers90d: 10, catEntBp: 7000, verification: 'phone', comments90d: 10, launches: 0, timeEntBp: 8000, noveltyBp: 9000, ringBp: 0 };
const bal = (ref, cl) => ({ ref, cluster: cl, account: acct });
const v = {
  _about: 'Reproducible vectors for ph-blockchain v1.1. Merkle: RFC 6962/9162. Canonical JSON: sorted keys, integers only, UTF-8.',
  merkle: {
    emptyRoot: hx(EMPTY_ROOT),
    leaves4: L4.map(hx), root4: hx(root(L4)), inclusion4_leaf2: inclusionProof(L4, 2).map(hx),
    leaves7: L7.map(hx), root7: hx(root(L7)), root3of7: hx(root(L7.slice(0, 3))), consistency_3_7: consistencyProof(L7, 3).map(hx), consistency_4_7: consistencyProof(L7, 4).map(hx), root4of7: hx(root(L7.slice(0, 4))),
  },
  canonical: { input: { b: 1, a: [true, null, 'é'], z: { y: -2, x: 'x' } }, output: canonical({ b: 1, a: [true, null, 'é'], z: { y: -2, x: 'x' } }) },
  privacy: { kUserHex: '07'.repeat(32), product: 'p-foss', nullifier: nullifier(Buffer.alloc(32, 7), 'p-foss'), otherProduct: nullifier(Buffer.alloc(32, 7), 'p-other'), clusterTag: clusterTag(Buffer.alloc(32, 9), 'c-1', 'p-foss') },
  ledger: { origin: led.origin, seedSha256Input: 'ph-blockchain test vector seed v1', publicKeyRawHex: hx(rawPublicKey(signer.publicKey)), entries: led.entries, leafHashes: led.leaves.map(hx), checkpointNote: cp.note, checkpointRoot: cp.root },
  algorithm: {
    tablesSha256: TABLES_SHA256, account: acct, trustBp: trustBp(acct),
    commercialWeightBp: scoreLaunch({ tier: 'COMMERCIAL' }, [bal('x', null)]).kittyBp,
    fossFlat: scoreLaunch({ tier: 'FOSS_PURE' }, [bal('x', null)], { policy: 'flat' }).kittyBp,
    clusterCap: scoreLaunch({ tier: 'COMMERCIAL' }, Array.from({ length: 10 }, (_, i) => bal('c' + i, 'k1'))).kittyBp,
  },
};
console.log(JSON.stringify(v, null, 2));
