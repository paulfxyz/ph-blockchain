// A tiny witness: the thing that defeats "split views" (showing different histories to different people).
// Protocol (c2sp.org/tlog-witness add-checkpoint, simplified): the log sends a signed checkpoint plus a consistency proof from
// the last checkpoint this witness cosigned. The witness verifies the log's signature and the proof, and ONLY THEN cosigns.
import { verifyConsistency } from './merkle.js';
import { cosignLine, parseCheckpointBody, splitNote, verifyLogSignature } from './note.js';

export class Witness {
  constructor(name, signer, trustedLogs) { this.name = name; this.signer = signer; this.trusted = trustedLogs; this.state = new Map(); }
  /** @returns {{ok:true, cosignature:string}|{ok:false, status:number, reason:string, knownSize?:number}} */
  addCheckpoint(note, consistencyHex, now) {
    const { body } = splitNote(note);
    const cp = parseCheckpointBody(body);
    const log = this.trusted[cp.origin];
    if (!log) return { ok: false, status: 404, reason: 'unknown log' };
    if (!verifyLogSignature(note, log.name, log.publicKeyPem)) return { ok: false, status: 403, reason: 'bad log signature' };
    const prev = this.state.get(cp.origin);
    if (prev) {
      if (cp.size < prev.size) return { ok: false, status: 409, reason: 'checkpoint older than witness state', knownSize: prev.size };
      const proof = consistencyHex.map(h => Buffer.from(h, 'hex'));
      if (!verifyConsistency(prev.size, cp.size, Buffer.from(prev.rootHex, 'hex'), Buffer.from(cp.rootHex, 'hex'), proof))
        return { ok: false, status: 422, reason: 'INCONSISTENT: the log is trying to show a history that is not an extension of the one I signed' };
    }
    this.state.set(cp.origin, { size: cp.size, rootHex: cp.rootHex });
    return { ok: true, cosignature: cosignLine(body, now, this.name, this.signer) };
  }
}
