#!/usr/bin/env node
// Usage: node scripts/verify.js <ledger.json>   — verifies hash chain, Merkle roots and signatures.
import { readFileSync } from 'node:fs';
import { verifyExport } from '../src/ledger.js';
const data = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const r = verifyExport(data, data.publicKeyPem);
console.log(r.ok ? `OK  ${data.entries.length} entries, ${data.checkpoints.length} checkpoints verified. No tampering.` : 'FAILED\n' + r.errors.join('\n'));
process.exit(r.ok ? 0 : 1);
