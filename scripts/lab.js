// `npm run lab` : runs the executable parts of docs/LEARNING.md exercises and prints what happened.
import { createHash } from 'node:crypto';
import { Ledger, newSigner, verifyExport } from '../src/ledger.js';
import { leafHash, nodeHash, root as merkleRoot, inclusionProof, verifyInclusion } from '../src/merkle.js';
import { Witness } from '../src/witness.js';
import { verifyWithPolicy } from '../src/note.js';
import { population } from '../src/synth.js';
import { scoreLaunch } from '../src/algorithm.js';
import { launchReport, differencingAttack } from '../src/reports.js';
const h = b => Buffer.from(b).toString('hex').slice(0, 12);
const title = s => console.log('\n=== ' + s);

title('Exercise 2: tamper and localise');
const L = new Ledger(newSigner());
for (let i = 0; i < 8; i++) L.append('vote.cast', { ref: 'r' + i, product: 'p', nul: 'n' + i }, 1000 + i);
L.checkpoint(1);
const data = JSON.parse(JSON.stringify({ ...L.export() }));
console.log('honest export   :', verifyExport(data, L.signer.publicKeyPem).ok);
data.entries[3].body.product = 'p-evil';
console.log('edited entry #3 :', verifyExport(data, L.signer.publicKeyPem).errors);

title('Exercise 3: four-leaf inclusion proof by hand');
const e = [0, 1, 2, 3].map(n => Buffer.from(JSON.stringify({ seq: n })));
const hs = e.map(leafHash);
const h01 = nodeHash(hs[0], hs[1]), h23 = nodeHash(hs[2], hs[3]), rt = nodeHash(h01, h23);
console.log('root', h(rt), '| proof for e2 = [h3, h01] =', [h(hs[3]), h(h01)]);
console.log('library agrees   :', verifyInclusion(hs[2], 2, 4, inclusionProof(hs, 2), rt));

title('Exercise 4: split view');
const log = new Ledger(newSigner()); const T = { [log.origin]: { name: log.origin, publicKeyPem: log.signer.publicKeyPem } };
const ws = [1, 2, 3].map(i => { const s = newSigner(); return { name: 'w' + i, publicKeyPem: s.publicKeyPem, w: new Witness('w' + i, s, T) }; });
for (let i = 0; i < 6; i++) log.append('vote.cast', { ref: 'r' + i, product: 'p', nul: 'n' + i }, i);
const a = log.checkpoint(1); ws.forEach(x => x.w.addCheckpoint(a.note, [], 1));
const evil = new Ledger(log.signer); for (let i = 0; i < 9; i++) evil.append('vote.cast', { ref: i === 2 ? 'FORGED' : 'r' + i, product: 'p', nul: 'n' + i }, i);
const f = evil.checkpoint(2);
console.log('witness verdicts on the forked history:', ws.map(x => x.w.addCheckpoint(f.note, evil.consistencyProof(6, 9), 2).status));

title('Exercise 6: break a cohort report, then repair it');
const pop = [...population('honest', 150, 3), ...population('agedBought', 1, 4)];
pop[150].account.verification = 'strongId';
console.log('differencing attack:', differencingAttack(pop));
console.log('fixed report (suppression + seeded DP):', JSON.stringify(launchReport(pop, { epsilon: 1, seed: 9 }).cuts.verification));

title('Exercise 7: forge a sybil attack and meet the FOSS exception');
const sybils = population('farm', 600, 5);
const honest = population('honest', 100, 6);
for (const [tier, policy] of [['COMMERCIAL', 'flat'], ['FOSS_PURE', 'flat'], ['FOSS_PURE', 'gated'], ['FOSS_PURE', 'floor'], ['FOSS_PURE', 'neutral']]) {
  const r0 = scoreLaunch({ tier }, honest, { policy }), r1 = scoreLaunch({ tier }, [...honest, ...sybils], { policy });
  console.log(`${tier.padEnd(10)} ${policy.padEnd(7)} 100 honest = ${(r0.kittyBp / 10000).toFixed(1).padStart(6)}   + 600 farm = ${(r1.kittyBp / 10000).toFixed(1).padStart(6)}   (farm adds ${((r1.kittyBp - r0.kittyBp) / 10000).toFixed(1)}; audit: ${r1.audit.flags.join(',') || 'none'})`);
}
