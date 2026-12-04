import test from 'node:test';
import assert from 'node:assert/strict';
import { Ledger, newSigner, verifyExport } from '../src/ledger.js';
import { verifyInclusion, verifyConsistency, leafHash } from '../src/merkle.js';
import { canonical } from '../src/canonical.js';

const build = n => { const L = new Ledger(newSigner()); for (let i = 0; i < n; i++) L.append('vote.cast', { account: 'u' + i, product: 'p' + (i % 3) }, 1000 + i); return L; };

test('canonical JSON is key-order independent and rejects floats', () => {
  assert.equal(canonical({ b: 1, a: [true, null, 'x'] }), canonical({ a: [true, null, 'x'], b: 1 }));
  assert.throws(() => canonical({ x: 0.5 }));
});

test('export verifies; tampering is detected', () => {
  const L = build(20); L.checkpoint(2000);
  const data = { ...L.export(), publicKeyPem: L.signer.publicKeyPem };
  assert.ok(verifyExport(JSON.parse(JSON.stringify(data)), data.publicKeyPem).ok);
  const bad = JSON.parse(JSON.stringify(data)); bad.entries[7].body.product = 'p-evil';
  assert.equal(verifyExport(bad, data.publicKeyPem).ok, false);
  const dropped = JSON.parse(JSON.stringify(data)); dropped.entries.splice(3, 1);
  assert.equal(verifyExport(dropped, data.publicKeyPem).ok, false);
});

test('inclusion proofs verify for every leaf, every tree size 1..33', () => {
  for (let n = 1; n <= 33; n++) {
    const L = build(n); const cp = L.checkpoint(1);
    for (let i = 0; i < n; i++) {
      const proof = L.inclusionProof(i).map(h => Buffer.from(h, 'hex'));
      assert.ok(verifyInclusion(L.leaves[i], i, n, proof, Buffer.from(cp.root, 'hex')), `n=${n} i=${i}`);
    }
  }
});

test('inclusion proof fails for wrong leaf', () => {
  const L = build(10); const cp = L.checkpoint(1);
  const proof = L.inclusionProof(4).map(h => Buffer.from(h, 'hex'));
  assert.equal(verifyInclusion(leafHash(Buffer.from('forged')), 4, 10, proof, Buffer.from(cp.root, 'hex')), false);
});

test('consistency proofs: the log only ever grows (all size pairs up to 20)', () => {
  const L = build(20);
  const roots = [];
  for (let n = 0; n <= 20; n++) { const sub = new Ledger(L.signer); sub.leaves = L.leaves.slice(0, n); sub.entries = L.entries.slice(0, n); roots.push(n ? Buffer.from(sub.checkpoint(1).root, 'hex') : null); }
  for (let m = 1; m <= 20; m++) for (let n = m; n <= 20; n++) {
    const proof = L.consistencyProof(m, n).map(h => Buffer.from(h, 'hex'));
    assert.ok(verifyConsistency(m, n, roots[m], roots[n], proof), `m=${m} n=${n}`);
  }
});
