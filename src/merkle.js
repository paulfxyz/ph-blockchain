// RFC 6962 / RFC 9162 Merkle tree: domain-separated leaf (0x00) and node (0x01) hashes,
// inclusion proofs and consistency proofs. Same construction as Certificate Transparency.
import { createHash } from 'node:crypto';

const sha = (...bufs) => { const h = createHash('sha256'); for (const b of bufs) h.update(b); return h.digest(); };
export const leafHash = data => sha(Buffer.from([0]), data);
export const nodeHash = (l, r) => sha(Buffer.from([1]), l, r);
export const EMPTY_ROOT = sha(Buffer.alloc(0));

const pow2lt = n => { let k = 1; while (k * 2 < n) k *= 2; return k; }; // largest power of two < n

/** @param {Buffer[]} leaves already leaf-hashed */
export function root(leaves) {
  const n = leaves.length;
  if (n === 0) return EMPTY_ROOT;
  if (n === 1) return leaves[0];
  const k = pow2lt(n);
  return nodeHash(root(leaves.slice(0, k)), root(leaves.slice(k)));
}

export function inclusionProof(leaves, m) {
  const n = leaves.length;
  if (n <= 1) return [];
  const k = pow2lt(n);
  return m < k
    ? [...inclusionProof(leaves.slice(0, k), m), root(leaves.slice(k))]
    : [...inclusionProof(leaves.slice(k), m - k), root(leaves.slice(0, k))];
}

export function verifyInclusion(leaf, index, size, proof, expectedRoot) {
  if (index >= size) return false;
  let fn = index, sn = size - 1, r = leaf;
  for (const p of proof) {
    if (sn === 0) return false;
    if (fn & 1 || fn === sn) {
      r = nodeHash(p, r);
      if (!(fn & 1)) while (!(fn & 1) && fn !== 0) { fn >>= 1; sn >>= 1; }
    } else r = nodeHash(r, p);
    fn >>= 1; sn >>= 1;
  }
  return sn === 0 && r.equals(expectedRoot);
}

function subproof(m, leaves, b) {
  const n = leaves.length;
  if (m === n) return b ? [] : [root(leaves)];
  const k = pow2lt(n);
  return m <= k
    ? [...subproof(m, leaves.slice(0, k), b), root(leaves.slice(k))]
    : [...subproof(m - k, leaves.slice(k), false), root(leaves.slice(0, k))];
}
/** proof that the tree of the first `m` leaves is a prefix of the tree of all `leaves` */
export const consistencyProof = (leaves, m) => (m === 0 || m === leaves.length) ? [] : subproof(m, leaves, true);

export function verifyConsistency(oldSize, newSize, oldRoot, newRoot, proof) {
  if (oldSize === newSize) return proof.length === 0 && oldRoot.equals(newRoot);
  if (oldSize === 0) return proof.length === 0;
  if (oldSize > newSize) return false;
  const path = [...proof];
  if ((oldSize & (oldSize - 1)) === 0) path.unshift(oldRoot);
  let fn = oldSize - 1, sn = newSize - 1;
  while (fn & 1) { fn >>= 1; sn >>= 1; }
  let fr = path[0], sr = path[0];
  for (const c of path.slice(1)) {
    if (sn === 0) return false;
    if (fn & 1 || fn === sn) {
      fr = nodeHash(c, fr); sr = nodeHash(c, sr);
      if (!(fn & 1)) while (!(fn & 1) && fn !== 0) { fn >>= 1; sn >>= 1; }
    } else sr = nodeHash(sr, c);
    fn >>= 1; sn >>= 1;
  }
  return sn === 0 && fr.equals(oldRoot) && sr.equals(newRoot);
}
