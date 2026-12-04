// The two-plane privacy design (docs/PRIVACY.md). The PUBLIC log never contains a stable account identifier.
//   vote ref   random 128-bit handle, the only thing other events refer to
//   nullifier  nf = HMAC(k_user, "nf" || product): one vote per account per product, UNLINKABLE across products
//   cluster    tag = HMAC(k_epoch, "cl" || clusterId || product): lets anyone count linked votes inside ONE product only
// Deleting k_user makes an account's nullifiers permanently unlinkable to each other and to the person ("cryptographic de-linking").
// Honest limit: the operator holds k_user and the private mapping, so nobody outside can prove each nullifier is a real person.
import { createHmac, randomBytes } from 'node:crypto';

const hmac = (key, label, ...parts) => createHmac('sha256', key).update([label, ...parts].join('\u0000')).digest('hex');

export const newVoteRef = () => randomBytes(16).toString('hex');
export const nullifier = (kUser, productId) => hmac(kUser, 'ph-kitty/v1.1/nf', productId);
export const clusterTag = (kEpoch, clusterId, productId) => hmac(kEpoch, 'ph-kitty/v1.1/cl', clusterId, productId).slice(0, 16);

/** Coarsen timestamps so a public vote cannot be joined to a visible activity feed by exact second. */
export const bucketTs = (tsMs, bucketMs = 60_000) => tsMs - (tsMs % bucketMs);

/** Quantise exact inputs into published bands (exact vectors would re-link votes across products). */
export const bandAge = d => (d < 7 ? 'lt7d' : d < 90 ? '7-90d' : d < 365 ? '90-365d' : 'gt1y');
export const bandTrust = bp => (bp < 2000 ? 'very-low' : bp < 4000 ? 'low' : bp < 6000 ? 'medium' : bp < 8000 ? 'high' : 'very-high');
