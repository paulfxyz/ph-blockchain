// Kitty Ledger v1.1: an append-only RFC 9162 Merkle log of public events, published as C2SP signed-note checkpoints.
// No prev-hash chain in leaves (consistency proofs already prove append-only and keep us tlog-tiles compatible);
// the "blocks" you can show in an explorer are `block.seal` leaves that commit to the previous seal's tree root.
import { generateKeyPairSync, randomBytes, sign, verify, createPublicKey, createPrivateKey } from 'node:crypto';
import { canonical } from './canonical.js';
import { leafHash, root, inclusionProof, consistencyProof, EMPTY_ROOT } from './merkle.js';
import { checkpointBody, signNote, splitNote, parseCheckpointBody, verifyLogSignature } from './note.js';

const hex = b => b.toString('hex');
export const entryBytes = e => Buffer.from(canonical(e));
export const EVENT_TYPES = ['vote.cast', 'vote.retract', 'product.classify', 'algo.publish', 'weight.adjust', 'block.seal', 'score.checkpoint'];

export function newSigner() {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  return { publicKey, privateKey, publicKeyPem: publicKey.export({ type: 'spki', format: 'pem' }) };
}
/** Deterministic Ed25519 signer from a 32-byte seed (for reproducible test vectors only). */
export function signerFromSeed(seed32) {
  const der = Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'), seed32]);
  const privateKey = createPrivateKey({ key: der, format: 'der', type: 'pkcs8' });
  const publicKey = createPublicKey(privateKey);
  return { publicKey, privateKey, publicKeyPem: publicKey.export({ type: 'spki', format: 'pem' }) };
}

export class Ledger {
  constructor(signer, origin = 'ph-blockchain.example/ledger-v1') {
    this.signer = signer; this.origin = origin;
    this.entries = []; this.leaves = []; this.checkpoints = []; this.ids = new Map(); this.lastSeal = null;
  }

  /** Append an event. Idempotent on `id` (exactly-once is publicly checkable). Returns the entry (existing one on replay). */
  append(type, body, tsMs, id = randomBytes(16).toString('base64url')) {
    if (!EVENT_TYPES.includes(type)) throw new Error('unknown event type ' + type);
    if (this.ids.has(id)) return this.entries[this.ids.get(id)];
    const last = this.entries.length ? this.entries[this.entries.length - 1].ts : 0;
    if (tsMs < last) throw new Error('ts must be non-decreasing');
    const entry = { v: 2, id, ts: tsMs, type, body };
    this.ids.set(id, this.entries.length);
    this.entries.push(entry);
    this.leaves.push(leafHash(entryBytes(entry)));
    return entry;
  }

  /** A "block" boundary: commits to the tree as of the previous seal, so the explorer can draw a real chain of blocks. */
  seal(tsMs) {
    const prevSize = this.lastSeal ? this.lastSeal.size : 0;
    const prevRoot = prevSize ? hex(root(this.leaves.slice(0, prevSize))) : hex(EMPTY_ROOT);
    const e = this.append('block.seal', { height: this.lastSeal ? this.lastSeal.height + 1 : 0, prevSize, prevRoot }, tsMs);
    this.lastSeal = { size: this.entries.length, height: e.body.height };
    return e;
  }

  /** Signed tree head as a C2SP signed note. Time comes from witness cosignatures; `ts` here is informational. */
  checkpoint(tsMs) {
    const size = this.entries.length;
    const rootHash = hex(root(this.leaves));
    const note = signNote(checkpointBody(this.origin, size, rootHash), this.origin, this.signer);
    const cp = { size, root: rootHash, ts: tsMs, note };
    this.checkpoints.push(cp);
    return cp;
  }

  inclusionProof(index, size = this.entries.length) { return inclusionProof(this.leaves.slice(0, size), index).map(hex); }
  consistencyProof(oldSize, newSize = this.entries.length) { return consistencyProof(this.leaves.slice(0, newSize), oldSize).map(hex); }

  /** Promised-inclusion receipt (like a CT SCT): signed by the operator at commit time, enforceable by deadline. */
  receipt(id, issuedAtMs, maxMergeDelayMs = 60_000) {
    const i = this.ids.get(id); if (i === undefined) throw new Error('unknown id');
    const text = `kitty-receipt/v1\n${hex(this.leaves[i])}\n${issuedAtMs}\n${issuedAtMs + maxMergeDelayMs}\n`;
    return { text, signature: sign(null, Buffer.from(text), this.signer.privateKey).toString('base64') };
  }

  export() { return { entries: this.entries, checkpoints: this.checkpoints }; }
}

export function verifyReceipt(r, publicKeyPem) { return verify(null, Buffer.from(r.text), createPublicKey(publicKeyPem), Buffer.from(r.signature, 'base64')); }

/** Independent verification of an exported ledger. Needs only the log's public key. Returns {ok, errors[]}. */
export function verifyExport(data, publicKeyPem, origin = 'ph-blockchain.example/ledger-v1') {
  const errors = [];
  const leaves = [];
  const ids = new Set(); let lastTs = 0;
  const liveNul = new Map(), refNul = new Map();
  data.entries.forEach((e, i) => {
    if (e.v !== 2) errors.push(`entry ${i}: unsupported version`);
    if (!EVENT_TYPES.includes(e.type)) errors.push(`entry ${i}: unknown type ${e.type}`);
    if (ids.has(e.id)) errors.push(`entry ${i}: duplicate id (exactly-once violated)`);
    ids.add(e.id);
    if (e.ts < lastTs) errors.push(`entry ${i}: ts goes backwards`);
    lastTs = e.ts;
    if (e.type === 'vote.cast') {
      const key = e.body.product + '|' + e.body.nul;
      if (liveNul.get(key)) errors.push(`entry ${i}: two live casts for one account on one product (nullifier reuse)`);
      liveNul.set(key, true); refNul.set(e.body.ref, key);
    }
    if (e.type === 'vote.retract') { const k = refNul.get(e.body.ref); if (k) liveNul.set(k, false); else errors.push(`entry ${i}: retract of unknown ref`); }
    leaves.push(leafHash(entryBytes(e)));
  });
  for (const cp of data.checkpoints) {
    const { body } = splitNote(cp.note);
    const parsed = parseCheckpointBody(body);
    if (parsed.origin !== origin) errors.push(`wrong origin at size ${cp.size}`);
    if (parsed.size !== cp.size) errors.push(`size mismatch at checkpoint ${cp.size}`);
    if (parsed.size > leaves.length) { errors.push(`checkpoint ${parsed.size} is larger than the log`); continue; }
    if (hex(root(leaves.slice(0, parsed.size))) !== parsed.rootHex) errors.push(`checkpoint root mismatch at size ${parsed.size}`);
    if (!verifyLogSignature(cp.note, origin, publicKeyPem)) errors.push(`bad signature at size ${parsed.size}`);
  }
  return { ok: errors.length === 0, errors };
}
