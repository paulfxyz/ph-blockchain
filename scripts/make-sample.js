// Builds examples/ledger.sample.json (+ public key) so anyone can run `npm run verify`.
import { writeFileSync } from 'node:fs';
import { Ledger, newSigner } from '../src/ledger.js';
const signer = newSigner();
const L = new Ledger(signer);
const t0 = 1796342400; // 2026-12-04T00:00:00Z
L.append('algo.publish', { version: 'kitty-count/1.0.0', configSha256: 'see src/algorithm.config.js' }, t0);
L.append('product.classify', { product: 'p_jager', tier: 'FOSS_PURE', license: 'MIT', repo: 'github.com/example/jager', evidence: 'spdx+pricing-page', claimedBy: 'maker_01' }, t0 + 5);
L.append('product.classify', { product: 'p_shiny', tier: 'FREEMIUM', evidence: 'pricing-page', claimedBy: 'maker_02' }, t0 + 6);
L.append('account.attest', { account: 'u_bubbles', epoch: '2026-12', ageDays: 912, verification: 'phone', trustBp: 8123, cohorts: ['age:>1y', 'verified:phone', 'role:hunter'], tests: ['liveness:pass', 'ring:clean'] }, t0 + 10);
L.append('account.attest', { account: 'u_throwaway9', epoch: '2026-12', ageDays: 1, verification: 'none', trustBp: 112, cohorts: ['age:<7d', 'verified:none'], tests: ['ring:suspect'] }, t0 + 11);
const votes = [['u_bubbles','p_jager','tried-it'],['u_bubbles','p_shiny','supporter'],['u_throwaway9','p_shiny','unspecified']];
votes.forEach(([a, p, why], i) => L.append('vote.cast', { account: a, product: p, why, source: 'feed', weightBp: p === 'p_jager' ? 10000 : (a === 'u_bubbles' ? 4900 : 40), tierAtCast: p === 'p_jager' ? 'FOSS_PURE' : 'FREEMIUM' }, t0 + 100 + i));
L.checkpoint(t0 + 200);
L.append('vote.retract', { account: 'u_throwaway9', product: 'p_shiny', reason: 'fraud-confirmed' }, t0 + 300);
L.checkpoint(t0 + 400);
writeFileSync('examples/ledger.sample.json', JSON.stringify({ ...L.export(), publicKeyPem: signer.publicKeyPem }, null, 1));
const cp = L.checkpoints[0];
writeFileSync('examples/proof.sample.json', JSON.stringify({ seq: 5, size: cp.size, root: cp.root, entry: L.entries[5], proof: L.inclusionProof(5, cp.size) }, null, 1));
console.log('wrote sample ledger,', L.entries.length, 'entries');
