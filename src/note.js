// C2SP signed-note + tlog-checkpoint + tlog-cosignature (Ed25519), implemented from the public specs:
//   https://c2sp.org/signed-note   https://c2sp.org/tlog-checkpoint   https://c2sp.org/tlog-cosignature
// A checkpoint body is:   <origin>\n<tree size>\n<base64 root hash>\n
// A signed note is:       <body>\n— <key name> <base64( 4-byte key ID || signature )>\n
// A witness cosignature:  sig over  "cosignature/v1\ntime <unix>\n" + body ; payload = 8-byte BE time || 64-byte sig
import { createHash, createPublicKey, sign, verify } from 'node:crypto';

const DASH = '\u2014'; // em dash, as the spec requires
const SIG_ED25519 = 0x01, SIG_COSIG = 0x04;

export const rawPublicKey = keyObject => Buffer.from(keyObject.export({ format: 'jwk' }).x, 'base64url');
export const keyId = (name, type, pub) => createHash('sha256').update(Buffer.concat([Buffer.from(name + '\n'), Buffer.from([type]), pub])).digest().subarray(0, 4);

export const checkpointBody = (origin, size, rootHex) => `${origin}\n${size}\n${Buffer.from(rootHex, 'hex').toString('base64')}\n`;

export function parseCheckpointBody(body) {
  const [origin, size, rootB64] = body.split('\n');
  return { origin, size: Number(size), rootHex: Buffer.from(rootB64, 'base64').toString('hex') };
}

/** Sign a body as the log (note signature type 0x01). */
export function signNote(body, name, signer) {
  const pub = rawPublicKey(signer.publicKey);
  const sig = sign(null, Buffer.from(body), signer.privateKey);
  return `${body}\n${DASH} ${name} ${Buffer.concat([keyId(name, SIG_ED25519, pub), sig]).toString('base64')}\n`;
}

/** Witness cosignature line for `body` at time `ts` (type 0x04, timestamped). */
export function cosignLine(body, ts, name, signer) {
  const pub = rawPublicKey(signer.publicKey);
  const t = Buffer.alloc(8); t.writeBigUInt64BE(BigInt(ts));
  const sig = sign(null, Buffer.from(`cosignature/v1\ntime ${ts}\n${body}`), signer.privateKey);
  return `${DASH} ${name} ${Buffer.concat([keyId(name, SIG_COSIG, pub), t, sig]).toString('base64')}\n`;
}

export function splitNote(note) {
  const i = note.indexOf('\n\n');
  return { body: note.slice(0, i + 1), sigLines: note.slice(i + 2).split('\n').filter(Boolean) };
}

function parseSigLine(line) {
  const m = line.trim().match(new RegExp(`^${DASH} (\\S+) (\\S+)$`));
  if (!m) return null;
  return { name: m[1], raw: Buffer.from(m[2], 'base64') };
}

/** Verify the log's own signature on a note. */
export function verifyLogSignature(note, name, publicKeyPem) {
  const { body, sigLines } = splitNote(note);
  const pub = createPublicKey(publicKeyPem);
  const rawPub = rawPublicKey(pub);
  for (const l of sigLines) {
    const p = parseSigLine(l); if (!p || p.name !== name) continue;
    if (!p.raw.subarray(0, 4).equals(keyId(name, SIG_ED25519, rawPub))) continue;
    if (verify(null, Buffer.from(body), pub, p.raw.subarray(4))) return true;
  }
  return false;
}

/** Verify one cosignature line from a known witness. Returns its timestamp or null. */
export function verifyCosignature(line, body, name, publicKeyPem) {
  const p = parseSigLine(line); if (!p || p.name !== name) return null;
  const pub = createPublicKey(publicKeyPem), rawPub = rawPublicKey(pub);
  if (!p.raw.subarray(0, 4).equals(keyId(name, SIG_COSIG, rawPub))) return null;
  const ts = Number(p.raw.readBigUInt64BE(4));
  return verify(null, Buffer.from(`cosignature/v1\ntime ${ts}\n${body}`), pub, p.raw.subarray(12)) ? ts : null;
}

/** k-of-n policy check: the log signed it AND at least k distinct trusted witnesses cosigned it. */
export function verifyWithPolicy(note, cosigLines, policy) {
  const { body } = splitNote(note);
  if (!verifyLogSignature(note, policy.log.name, policy.log.publicKeyPem)) return { ok: false, reason: 'bad log signature' };
  const good = new Set();
  for (const l of cosigLines) for (const w of policy.witnesses) if (verifyCosignature(l, body, w.name, w.publicKeyPem) !== null) good.add(w.name);
  return good.size >= policy.k ? { ok: true, witnesses: [...good] } : { ok: false, reason: `only ${good.size} of required ${policy.k} witnesses cosigned` };
}
