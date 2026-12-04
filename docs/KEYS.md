# Signing keys: custody, rotation and compromise

Proofs never depend on keys; only checkpoints do. So rotation is safe if the origin string never changes and key validity is bound to tree-size ranges.

| Key | Custody | Signs | Lifetime |
|---|---|---|---|
| Root (3-of-5) | Offline hardware keys; at least two holders outside Product Hunt | `keyring.json` (TUF-style: version, expiry, vkeys, witness policy) | Rotated per holder |
| Checkpoint | Non-exportable Ed25519 in a cloud KMS or HSM | Checkpoints only | 12 months |
| Release | Separate key (Sigstore or minisign) | Verifier binaries and algorithm config | Independent |

The signer behaves like a witness toward itself: it persists `(size, root)` and refuses to sign anything inconsistent with it, so a stolen sequencer credential cannot produce a fork through the HSM.

## Rotation without breaking old proofs

1. The root quorum publishes keyring v+1 with `{vkey_new, fromSize: N}` and `{vkey_old, toSize: N+overlap}`.
2. A `key.rotate` entry goes in the log (transparency only; authority comes from the root signatures, otherwise it is circular).
3. During the overlap, checkpoints carry both signature lines (signed notes allow it).
4. The old key is destroyed in the HSM and the destruction logged.

`valid(cp) := exists key k in keyring: k.fromSize <= cp.size < k.toSize and verify(k, cp) and witness_quorum(cp) and keyring not expired`. A keyring expiry of about 90 days forces clients to refresh, TUF's defence against freeze attacks.

## Compromise

A thief can sign checkpoints, but honest witnesses will not cosign anything inconsistent with their stored state, so the thief can append forged entries, not rewrite history.

1. Operator disables the KMS key. The root quorum publishes a keyring with `vkey_old: revoked, lastGoodSize: S` where S is the largest size that was both witness-cosigned and OpenTimestamps-anchored before the earliest suspected compromise.
2. Witnesses drop the old key and keep their stored state; any that holds two inconsistent signed checkpoints publishes them as a fork proof.
3. Clients reject checkpoints signed by the old key with size above S.
4. Operator diffs entries above S against the database outbox and publishes a `log.incident` entry. No fork: continue under the same origin. Fork: freeze the log and start a new origin whose entry 0 commits to `(old origin, S, root_S)`.

Threshold signing (FROST, RFC 9591) is skipped in v1: a two-round protocol every few seconds adds a liveness dependency and duplicates what witness cosigning already provides. Use a plain multi-signature at the root only. Compromise of the root quorum means a new trust anchor shipped through verifier releases, and that must be stated openly.

Every keyring version is logged, OpenTimestamps-stamped, committed to Git and pinned by witnesses out of band. The key id is the first 4 bytes of `SHA-256(name || 0x0A || 0x01 || pub)` per C2SP signed-note (implemented in `src/note.js`; a byte-reproducible example is in `test/vectors.json`).

## Ceremony (half a day, five people)

Publish the script and tooling hash in advance and record the session; use an air-gapped laptop booted from a reproducible image with an announced hash; each holder generates a root key on their own device and reads the fingerprint aloud; create the checkpoint key in the KMS and export only the public key and attestation; assemble keyring v1, collect 3-of-5 signatures, verify on a second machine; sign the size-0 checkpoint and submit it to witnesses; stamp the keyring and transcript and commit them. Drill compromise quarterly and rehearse rotation yearly. Sigstore's root-signing ceremonies are the model.
