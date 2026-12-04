// A real run of the split-view attack against 3 witnesses, recorded for the landing page.
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Ledger, signerFromSeed } from '../src/ledger.js';
import { Witness } from '../src/witness.js';
import { verifyWithPolicy } from '../src/note.js';
const seed = s => signerFromSeed(createHash('sha256').update(s).digest());
const signer = seed('splitview log');
const trusted = o => ({ [o]: { name: o, publicKeyPem: signer.publicKeyPem } });
const honest = new Ledger(signer); const T = trusted(honest.origin);
const ws = ['witness-1.example', 'witness-2.example', 'witness-3.example'].map((n, i) => { const s = seed('sv-w' + i); return { name: n, publicKeyPem: s.publicKeyPem, w: new Witness(n, s, T) }; });
const policy = { log: T[honest.origin], witnesses: ws.map(w => ({ name: w.name, publicKeyPem: w.publicKeyPem })), k: 2 };
const add = (L, n, tamper) => { for (let i = 0; i < n; i++) L.append('vote.cast', { ref: 'r' + i, product: 'p1', nul: (tamper === i ? 'FORGED-' : 'n') + i }, 1000 + i, 'e' + i); };
add(honest, 8); const a = honest.checkpoint(1);
const r1 = ws.map(w => w.w.addCheckpoint(a.note, [], 10));
const evil = new Ledger(signer); add(evil, 11, 3);          // entry #3 rewritten, 3 more appended
const b = evil.checkpoint(2);
const proof = evil.consistencyProof(8, 11);
const r2 = ws.map(w => w.w.addCheckpoint(b.note, proof, 20));
add(honest, 3); const c = honest.checkpoint(3);             // the honest log grows normally
const r3 = ws.map(w => w.w.addCheckpoint(c.note, honest.consistencyProof(8, 11), 30));
const verdict = (cp, res) => verifyWithPolicy(cp.note, res.filter(x => x.ok).map(x => x.cosignature), policy);
const out = {
  note: 'Recorded from src/witness.js. Same signing key, two histories, same size (11). Only one can be cosigned.',
  steps: [
    { title: 'Honest checkpoint, 8 votes', size: 8, root: a.root, witnesses: r1.map(x => x.ok ? 'cosigned' : x.reason), clientAccepts: verdict(a, r1).ok },
    { title: 'Operator forks: rewrites vote #3, appends 3 more, signs with the SAME key', size: 11, root: b.root, witnesses: r2.map(x => x.ok ? 'cosigned' : x.reason), clientAccepts: verdict(b, r2).ok, status: r2.map(x => x.status ?? 200) },
    { title: 'Honest log keeps growing, 11 votes', size: 11, root: c.root, witnesses: r3.map(x => x.ok ? 'cosigned' : x.reason), clientAccepts: verdict(c, r3).ok },
  ],
};
writeFileSync('site/data/splitview.json', JSON.stringify(out, null, 1));
writeFileSync('examples/splitview.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out.steps.map(s => [s.size, s.clientAccepts, s.witnesses[0]]), null, 1));
