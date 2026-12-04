import test from 'node:test';
import assert from 'node:assert/strict';
import { Ledger, newSigner } from '../src/ledger.js';
import { Witness } from '../src/witness.js';
import { verifyWithPolicy, splitNote } from '../src/note.js';

const setup = () => {
  const L = new Ledger(newSigner());
  const trusted = { [L.origin]: { name: L.origin, publicKeyPem: L.signer.publicKeyPem } };
  const ws = ['witness-a.example', 'witness-b.example', 'witness-c.example'].map(n => { const s = newSigner(); return { w: new Witness(n, s, trusted), name: n, publicKeyPem: s.publicKeyPem }; });
  const policy = { log: trusted[L.origin], witnesses: ws.map(({ name, publicKeyPem }) => ({ name, publicKeyPem })), k: 2 };
  const add = n => { for (let i = 0; i < n; i++) L.append('vote.cast', { voter: 'u' + L.entries.length, product: 'p1' }, 1000 + L.entries.length); };
  return { L, ws, policy, add };
};

test('checkpoint is a C2SP-shaped signed note', () => {
  const { L, add } = setup(); add(3);
  const cp = L.checkpoint(1);
  const { body, sigLines } = splitNote(cp.note);
  assert.match(body, /^ph-blockchain\.example\/ledger-v1\n3\n[A-Za-z0-9+/=]{44}\n$/);
  assert.equal(sigLines.length, 1);
  assert.ok(sigLines[0].startsWith('\u2014 ph-blockchain.example/ledger-v1 '));
});

test('2-of-3 witnesses cosign an honest, growing log; a client accepts it', () => {
  const { L, ws, policy, add } = setup();
  add(5); let cp = L.checkpoint(1);
  let cos = ws.map(({ w }) => w.addCheckpoint(cp.note, [], 2000));
  assert.ok(cos.every(r => r.ok));
  add(7); cp = L.checkpoint(2);
  const proof = L.consistencyProof(5, 12);
  cos = ws.map(({ w }) => w.addCheckpoint(cp.note, proof, 3000));
  assert.ok(cos.every(r => r.ok));
  const lines = cos.slice(0, 2).map(r => r.cosignature);
  assert.ok(verifyWithPolicy(cp.note, lines, policy).ok);
  assert.equal(verifyWithPolicy(cp.note, lines.slice(0, 1), policy).ok, false, 'one witness is not enough for k=2');
});

test('split view: a log that rewrites history gets NO cosignature', () => {
  const { L, ws, add } = setup();
  add(6); const honest = L.checkpoint(1);
  ws[0].w.addCheckpoint(honest.note, [], 2000);
  // evil operator forks: replaces entry #2, appends more, signs a new checkpoint with the same key
  const evil = new Ledger(L.signer);
  for (let i = 0; i < 9; i++) evil.append('vote.cast', { voter: i === 2 ? 'forged' : 'u' + i, product: 'p1' }, 1000 + i);
  const forked = evil.checkpoint(2);
  const r = ws[0].w.addCheckpoint(forked.note, evil.consistencyProof(6, 9), 3000);
  assert.equal(r.ok, false);
  assert.equal(r.status, 422);
  assert.match(r.reason, /INCONSISTENT/);
});

test('rollback and unknown-log requests are refused', () => {
  const { L, ws, add } = setup();
  add(8); const a = L.checkpoint(1); ws[0].w.addCheckpoint(a.note, [], 1);
  const small = new Ledger(L.signer); for (let i = 0; i < 4; i++) small.append('vote.cast', { voter: 'u' + i, product: 'p1' }, 1000 + i);
  assert.equal(ws[0].w.addCheckpoint(small.checkpoint(1).note, [], 2).status, 409);
  const stranger = new Ledger(newSigner(), 'evil.example/log');
  assert.equal(ws[0].w.addCheckpoint(stranger.checkpoint(1).note, [], 2).status, 404);
});
