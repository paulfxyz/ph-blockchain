## Signing key management

### What the draft gets wrong

- "Signed with Ed25519 by the operator" names one key that must be online, since it signs every ~1 s. The draft defines no custody, rotation, or revocation for it.
- The checkpoint body is not C2SP `tlog-checkpoint`. That format is an origin line, a decimal size, and a **base64** root, with no timestamp line (time lives in the `cosignature/v1` signature). Existing witnesses will not cosign the draft's format.
- Proofs never depend on keys, only checkpoints do. So rotation is safe if the **origin string never changes** and key validity is bound to tree-size ranges.

### Hierarchy (three roles, never shared)

| Key | Custody | Signs | Lifetime |
|---|---|---|---|
| Root (3-of-5) | Offline YubiKeys/YubiHSM 2; at least 2 holders outside PH | `keyring.json` (TUF-style: version, expiry, vkeys, witness policy) | Rotated per holder |
| Checkpoint | Non-exportable Ed25519 in cloud KMS/HSM (GCP KMS `EC_SIGN_ED25519`; AWS KMS EdDSA [unverified]) | Checkpoints only | 12 months |
| Release | Separate key (Sigstore/minisign) | Verifier binaries, algorithm config | Independent |

The signer service should behave like a witness toward itself: it persists `(size, root)` and refuses to sign unless the new size is at least the old one and a consistency proof verifies. A stolen sequencer credential then cannot produce a fork through the HSM.

### Rotation without breaking old proofs

1. Root quorum publishes keyring v+1: `{vkey_new, fromSize: N}` and `{vkey_old, toSize: N+overlap}`.
2. A `key.rotate` entry goes in the log. This is for transparency only; authority comes from the root signatures, otherwise it is circular.
3. During the overlap, checkpoints carry **both** signature lines, which signed notes allow.
4. The old key is destroyed in the HSM and the destruction logged.

```
valid(cp) := ∃ key k in keyring: k.fromSize ≤ cp.size < k.toSize
             ∧ verify(k, cp) ∧ witness_quorum(cp) ∧ keyring not expired
```

Keyring expiry (for example 90 days) forces clients to refresh. This is TUF's defence against freeze attacks.

### Threshold signing: an honest take

FROST (RFC 9591, 2024) yields standard RFC 8032 Ed25519 signatures. But a two-round protocol every second adds a liveness dependency, and it duplicates what witness cosigning already provides. I recommend a threshold only at the root (plain multi-signature) and skipping FROST in v1.

### Compromise of the checkpoint key

A thief can sign checkpoints, but honest witnesses will not cosign anything inconsistent with their stored state. So the thief can **append forged entries, not rewrite history**. The response:

1. **Operator:** disable the KMS key. The root quorum publishes a keyring with `vkey_old: revoked, lastGoodSize: S`. S is the largest size that was both witness-cosigned and OpenTimestamps-anchored before the earliest suspected compromise.
2. **Witnesses:** drop the old vkey and keep their stored state. If any holds two inconsistent signed checkpoints, it publishes them as fork proof.
3. **Clients:** reject checkpoints signed by the old key with size above S. Older ones stay valid because Bitcoin anchoring proves they predate revocation.
4. **Operator:** diff entries above S against the Postgres outbox and publish a `log.incident` entry. If there is no fork, continue under the same origin. If there is a fork, freeze the log and start a new origin whose entry 0 commits to `(old origin, S, root_S)`. Certificate Transparency precedent favours retiring a damaged log over repairing it (DigiCert Yeti2022 bit-flip, 2021).

Compromise of the root quorum means a new trust anchor shipped through verifier releases. State that openly in the docs.

### Transparency for the log's own key

Every keyring version should be:

- logged as an entry;
- OpenTimestamps-stamped;
- committed to the Git repo;
- pinned by witnesses out of band.

Publish the vkey as `producthunt.com/kitty-ledger+<keyID>+<base64(0x01‖pub)>`. The key ID is the first 4 bytes of `SHA-256(name ‖ 0x0A ‖ 0x01 ‖ pub)`, per C2SP `signed-note`. Include it as a test vector.

### Key ceremony (half a day, five people)

1. Publish the script and a hash of the tooling in advance; livestream or record the session.
2. Use an air-gapped laptop booted from a reproducible live image, and announce the image hash.
3. Each holder generates a root key **on their own device** (no export) and reads the fingerprint aloud.
4. Create the checkpoint key in KMS and export only the public key and attestation.
5. Assemble keyring v1, collect 3-of-5 signatures, and verify on a second machine.
6. Sign the size-0 checkpoint and submit it to witnesses.
7. OpenTimestamps-stamp the keyring and transcript, and commit them to the repo.
8. Hold a compromise drill every quarter and rehearse rotation every year.

Sigstore's `root-signing` ceremonies are the model to copy.