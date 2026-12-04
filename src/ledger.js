// Append-only, hash-chained, Merkle-committed ledger of public events.
// Each entry links to the previous entry hash (the "chain") and is a leaf in an RFC 6962 tree
// (the "transparency log"), so anyone can check both continuity and inclusion.
import { createHash, generateKeyPairSync, sign, verify, createPublicKey } from 'node:crypto';
import { canonical } from './canonical.js';
import { leafHash, root, inclusionProof, consistencyProof } from './merkle.js';

export const GENESIS = '0'.repeat(64);
const hex = b => b.toString('hex');
const sha256hex = s => createHash('sha256').update(s).digest('hex');

export function newSigner() {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  return { publicKey, privateKey, publicKeyPem: publicKey.export({ type: 'spki', format: 'pem' }) };
}

export class Ledger {
  /** @param {{privateKey:any}} signer */
  constructor(signer) { this.signer = signer; this.entries = []; this.leaves = []; this.checkpoints = []; }

  /** Append a typed event. `type` is one of: vote.cast, vote.retract, account.attest, product.classify, algo.publish */
  append(type, body, ts) {
    const seq = this.entries.length;
    const prev = seq ? this.entries[seq - 1].hash : GENESIS;
    const payload = { v: 1, seq, ts, type, body, prev };
    const hash = sha256hex(canonical(payload));
    const entry = { ...payload, hash };
    this.entries.push(entry);
    this.leaves.push(leafHash(Buffer.from(canonical(entry))));
    return entry;
  }

  /** Signed tree head (checkpoint): what witnesses co-sign and what gets anchored on-chain / OpenTimestamps. */
  checkpoint(ts) {
    const size = this.entries.length;
    const rootHash = hex(root(this.leaves));
    const note = `ph-blockchain/v1\n${size}\n${rootHash}\n${ts}\n`;
    const signature = sign(null, Buffer.from(note), this.signer.privateKey).toString('base64');
    const cp = { size, root: rootHash, ts, signature };
    this.checkpoints.push(cp);
    return cp;
  }

  inclusionProof(seq, size = this.entries.length) {
    return inclusionProof(this.leaves.slice(0, size), seq).map(hex);
  }
  consistencyProof(oldSize, newSize = this.entries.length) {
    return consistencyProof(this.leaves.slice(0, newSize), oldSize).map(hex);
  }

  export() { return { entries: this.entries, checkpoints: this.checkpoints }; }
}

/** Independent verification of an exported ledger. Returns {ok, errors[]}. No trust in the operator needed. */
export function verifyExport(data, publicKeyPem) {
  const errors = [];
  let prev = GENESIS;
  const leaves = [];
  data.entries.forEach((e, i) => {
    const { hash, ...payload } = e;
    if (e.seq !== i) errors.push(`seq gap at ${i}`);
    if (e.prev !== prev) errors.push(`broken chain link at ${i}`);
    if (sha256hex(canonical(payload)) !== hash) errors.push(`hash mismatch at ${i}`);
    prev = hash;
    leaves.push(leafHash(Buffer.from(canonical(e))));
  });
  const pub = createPublicKey(publicKeyPem);
  for (const cp of data.checkpoints) {
    const rootHex = hex(root(leaves.slice(0, cp.size)));
    if (rootHex !== cp.root) errors.push(`checkpoint root mismatch at size ${cp.size}`);
    const note = `ph-blockchain/v1\n${cp.size}\n${cp.root}\n${cp.ts}\n`;
    if (!verify(null, Buffer.from(note), pub, Buffer.from(cp.signature, 'base64'))) errors.push(`bad signature at size ${cp.size}`);
  }
  return { ok: errors.length === 0, errors };
}
