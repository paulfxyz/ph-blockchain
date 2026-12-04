#!/usr/bin/env node
// Usage: node scripts/verify.js <ledger.json>
// Recomputes every leaf hash and the Merkle root of each checkpoint, checks the log signature, the exactly-once and
// nullifier rules, and (if the file carries witness cosignatures) the k-of-n witness policy on the latest checkpoint.
import { readFileSync } from 'node:fs';
import { verifyExport } from '../src/ledger.js';
import { verifyWithPolicy } from '../src/note.js';
const data = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const r = verifyExport(data, data.publicKeyPem);
let w = '';
if (r.ok && data.policy && data.cosignatures) {
  const last = data.checkpoints[data.checkpoints.length - 1];
  const p = verifyWithPolicy(last.note, data.cosignatures, data.policy);
  if (!p.ok) { console.log('FAILED witness policy: ' + p.reason); process.exit(1); }
  w = `, latest checkpoint cosigned by ${p.witnesses.length} of ${data.policy.witnesses.length} witnesses (policy k=${data.policy.k})`;
}
console.log(r.ok ? `OK  ${data.entries.length} entries, ${data.checkpoints.length} checkpoints verified${w}. No tampering.` : 'FAILED\n' + r.errors.join('\n'));
process.exit(r.ok ? 0 : 1);
