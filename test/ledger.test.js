import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Ledger, newSigner, verifyExport, verifyReceipt, signerFromSeed } from '../src/ledger.js';
import { verifyInclusion, verifyConsistency, leafHash, root, EMPTY_ROOT } from '../src/merkle.js';
import { canonical } from '../src/canonical.js';
import { createHash } from 'node:crypto';

const build = n => { const L = new Ledger(newSigner()); for (let i = 0; i < n; i++) L.append('vote.cast', { ref: 'r' + i, product: 'p' + (i % 3), nul: 'n' + i }, 1000 + i); return L; };
const clone = x => JSON.parse(JSON.stringify(x));

test('canonical JSON is key-order independent and rejects floats', () => {
  assert.equal(canonical({ b: 1, a: [true, null, 'x'] }), canonical({ a: [true, null, 'x'], b: 1 }));
  assert.throws(() => canonical({ x: 0.5 }));
});

test('export verifies; edits, deletions and reordering are detected', () => {
  const L = build(20); L.checkpoint(2000);
  const data = { ...L.export(), publicKeyPem: L.signer.publicKeyPem };
  assert.ok(verifyExport(clone(data), data.publicKeyPem).ok);
  const bad = clone(data); bad.entries[7].body.product = 'p-evil';
  assert.equal(verifyExport(bad, data.publicKeyPem).ok, false);
  const dropped = clone(data); dropped.entries.splice(3, 1);
  assert.equal(verifyExport(dropped, data.publicKeyPem).ok, false);
  const swapped = clone(data); [swapped.entries[4], swapped.entries[5]] = [swapped.entries[5], swapped.entries[4]];
  assert.equal(verifyExport(swapped, data.publicKeyPem).ok, false);
});

test('a checkpoint signed by someone else is rejected', () => {
  const L = build(5); L.checkpoint(1);
  const other = newSigner();
  assert.equal(verifyExport(L.export(), other.publicKeyPem).ok, false);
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

test('inclusion proof fails for a forged leaf', () => {
  const L = build(10); const cp = L.checkpoint(1);
  const proof = L.inclusionProof(4).map(h => Buffer.from(h, 'hex'));
  assert.equal(verifyInclusion(leafHash(Buffer.from('forged')), 4, 10, proof, Buffer.from(cp.root, 'hex')), false);
});

test('consistency proofs: the log only ever grows (all size pairs up to 20)', () => {
  const L = build(20);
  const roots = [null]; for (let n = 1; n <= 20; n++) roots.push(root(L.leaves.slice(0, n)));
  for (let m = 1; m <= 20; m++) for (let n = m; n <= 20; n++) {
    const proof = L.consistencyProof(m, n).map(h => Buffer.from(h, 'hex'));
    assert.ok(verifyConsistency(m, n, roots[m], roots[n], proof), `m=${m} n=${n}`);
  }
});

test('exactly-once: replaying an event id is idempotent; duplicate ids in an export are rejected', () => {
  const L = new Ledger(newSigner());
  const a = L.append('vote.cast', { ref: 'r1', product: 'p', nul: 'n1' }, 1, 'evt-1');
  const b = L.append('vote.cast', { ref: 'r1', product: 'p', nul: 'n1' }, 2, 'evt-1');
  assert.equal(a, b); assert.equal(L.entries.length, 1);
  L.checkpoint(3);
  const data = L.export(); data.entries.push({ ...data.entries[0] });
  assert.equal(verifyExport(data, L.signer.publicKeyPem).ok, false);
});

test('timestamps must not go backwards', () => {
  const L = new Ledger(newSigner()); L.append('vote.cast', { ref: 'a', product: 'p', nul: 'x' }, 100);
  assert.throws(() => L.append('vote.cast', { ref: 'b', product: 'p', nul: 'y' }, 99));
});

test('nullifier rule: one live vote per account per product; cast -> retract -> cast is allowed', () => {
  const ok = new Ledger(newSigner());
  ok.append('vote.cast', { ref: 'r1', product: 'p', nul: 'N' }, 1);
  ok.append('vote.retract', { ref: 'r1' }, 2);
  ok.append('vote.cast', { ref: 'r2', product: 'p', nul: 'N' }, 3); ok.checkpoint(4);
  assert.ok(verifyExport(ok.export(), ok.signer.publicKeyPem).ok);
  const dup = new Ledger(newSigner());
  dup.append('vote.cast', { ref: 'r1', product: 'p', nul: 'N' }, 1);
  dup.append('vote.cast', { ref: 'r2', product: 'p', nul: 'N' }, 2); dup.checkpoint(3);
  const r = verifyExport(dup.export(), dup.signer.publicKeyPem);
  assert.equal(r.ok, false); assert.match(r.errors.join(), /nullifier reuse/);
  const other = new Ledger(newSigner());   // same nullifier on a DIFFERENT product is a different person-product pair
  other.append('vote.cast', { ref: 'r1', product: 'p1', nul: 'N' }, 1);
  other.append('vote.cast', { ref: 'r2', product: 'p2', nul: 'N' }, 2); other.checkpoint(3);
  assert.ok(verifyExport(other.export(), other.signer.publicKeyPem).ok);
});

test('block.seal commits to the previous seal, forming an explorer-friendly chain of blocks', () => {
  const L = new Ledger(newSigner());
  for (let i = 0; i < 3; i++) L.append('vote.cast', { ref: 'r' + i, product: 'p', nul: 'n' + i }, i + 1);
  const s0 = L.seal(10);
  for (let i = 3; i < 7; i++) L.append('vote.cast', { ref: 'r' + i, product: 'p', nul: 'n' + i }, i + 8);
  const s1 = L.seal(30);
  assert.equal(s0.body.height, 0); assert.equal(s0.body.prevSize, 0);
  assert.equal(s1.body.height, 1); assert.equal(s1.body.prevSize, 4);   // 3 votes + the first seal
  assert.equal(s1.body.prevRoot, Buffer.from(root(L.leaves.slice(0, 4))).toString('hex'));
});

test('receipts: a signed promise of inclusion that anyone can check', () => {
  const L = build(3); const e = L.entries[1];
  const r = L.receipt(e.id, 5000);
  assert.ok(verifyReceipt(r, L.signer.publicKeyPem));
  assert.match(r.text, /^kitty-receipt\/v1\n[0-9a-f]{64}\n5000\n65000\n$/);
  r.text = r.text.replace('5000', '4000');
  assert.equal(verifyReceipt(r, L.signer.publicKeyPem), false);
});

test('published vectors are reproducible (RFC 6962 empty root, fixed-seed Ed25519, canonical JSON)', () => {
  const v = JSON.parse(readFileSync(new URL('./vectors.json', import.meta.url)));
  assert.equal(Buffer.from(EMPTY_ROOT).toString('hex'), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(v.merkle.emptyRoot, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  const leaves = Array.from({ length: 7 }, (_, i) => leafHash(Buffer.from('leaf-' + i)));
  assert.equal(root(leaves).toString('hex'), v.merkle.root7);
  assert.equal(root(leaves.slice(0, 4)).toString('hex'), v.merkle.root4of7);
  const seed = createHash('sha256').update(v.ledger.seedSha256Input).digest();
  const s = signerFromSeed(seed);
  const L = new Ledger(s);
  for (const e of v.ledger.entries) L.append(e.type, e.body, e.ts, e.id);
  assert.deepEqual(L.leaves.map(b => b.toString('hex')), v.ledger.leafHashes);
  const cp = L.checkpoint(0);
  assert.equal(cp.note, v.ledger.checkpointNote, 'Ed25519 is deterministic, so the signed note must match byte for byte');
  assert.equal(canonical(v.canonical.input), v.canonical.output);
});
