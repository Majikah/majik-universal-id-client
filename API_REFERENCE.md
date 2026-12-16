# API Reference

This reference covers the MUID identity and Signature V2 integration added in client 1.1.0. Existing Majik Key Client, contact-directory, preference, V1 signature, and SLink APIs remain available.

## Client configuration

`MajikUniversalIdClientConfig` accepts the existing key/client-state adapters, contact adapters, and two identity configuration points:

- `identityManager`: provide a preconfigured `MajikUniversalIDManager`.
- `adapters.identities`: provide a `MajikUniversalIDStorageAdapter`.

When neither is supplied, the client creates an in-memory identity manager. In-memory storage is not durable across reloads or process restarts.

Built-in identity adapters:

- `InMemoryMajikUniversalIDAdapter`
- `IDB_ADAPTER_UNIVERSAL_ID`
- `SQLiteMajikUniversalIDAdapter`

SQLite integrations must include `MAJIKAH_SQL_SCHEMA_MAJIK_UNIVERSAL_IDS` when creating/upgrading the database schema.

## MUID identity lifecycle

| Method | Purpose |
|---|---|
| `createUniversalID(user, key, options)` | Create a V2 identity, persist its split bundle, and emit `create-id`. |
| `getUniversalID(id)` | Resolve an identity from the hydrated cache. |
| `listUniversalIDs()` | List hydrated identities. |
| `importUniversalID(input, options?)` | Import versioned full JSON; V1 remains V1 by default. |
| `importUniversalIDFromBase64(input, options?)` | Import canonical Base64 full JSON. |
| `importUniversalIDBundle(bundle, options?)` | Reconstruct a V1/V2 compact projection and artifact bundle. |
| `exportUniversalIDBundle(id)` | Export the version-appropriate split-persistence bundle. |
| `exportUniversalIDAsJSON(id)` | Export full compatibility JSON. |
| `exportUniversalIDAsBase64(id)` | Export full JSON as Base64. |
| `exportUniversalIDArtifact(id)` | Export versioned binary MUID bytes. |
| `removeUniversalID(id)` | Remove the stored identity and cached instance. |
| `migrateUniversalIDToV2(id, accountId?)` | Explicitly migrate a V1 identity using the matching unlocked account key. |
| `updateUniversalIDUsername(id, username, accountId?)` | Update a username claim; V2 changes are re-attested and persisted. |
| `addUniversalIDPublicKey(id, namespace, accountId?, publicKey?)` | Add a V2 key namespace and re-attest. |
| `updateUniversalIDPublicKey(id, namespace, accountId?, publicKey?)` | Replace a V2 public key and re-attest. |
| `removeUniversalIDPublicKey(id, namespace, accountId?)` | Remove an optional V2 key namespace and re-attest. |
| `rotateUniversalIDKey(id, user, newAccountId, reason)` | Rotate a V2 identity to another locally-managed unlocked key. |

The identity storage record contains the compact projection and the binary artifact. It does not contain decrypted private information. Hydration reconstructs each identity through `MajikUniversalID.fromBundle()`, which performs the protocol-specific validation and attestation checks.

The root MUID facade reports `identity.protocolVersion`. Loading a V1 identity does not silently change its protocol. Migration requires the matching unlocked MajikKey and is persisted only after the MUID migration succeeds.

### Identity-bound cryptographic methods

| Method | Purpose |
|---|---|
| `signUniversalIDContent(id, content, options?, accountId?)` | Sign through the loaded identity and its active protocol/profile. |
| `verifyUniversalIDContent(id, content, signature, options?)` | Verify through the loaded identity's versioned key registry. |
| `signUniversalIDFile(id, file, options?, accountId?)` | Sign a file with the identity's registered algorithm profile. |
| `verifyUniversalIDFile(id, file, options?)` | Verify a file through the loaded identity. |

For MUID V2 identities, the underlying SDK enforces that signing keys match the identity binding and registered signer profile. These APIs preserve V1 behavior for historical V1 identities; migrate explicitly before expecting a V2 profile.

## Version-aware Signature handling

| Method | Purpose |
|---|---|
| `deserializeSignatureVersioned(serialized)` | Deserialize either supported signature version through the Signature root facade. |
| `getSignatureProtocolVersion(input)` | Read the declared V1/V2 wire version; unsupported versions throw. |
| `getSignatureMetadataVersioned(serialized)` | Extract display metadata without cryptographic verification. |
| `verifyVersioned(content, signature, trustedSigner, optionsOrNow?)` | Dispatch by declared version using a V1 key descriptor or V2 expected-signer descriptor. |

The existing `deserializeSignature()` and `getSignatureMetadata()` methods remain V1-specific for compatibility. Metadata extraction is not verification. Always verify against a trusted signer source before treating a signature as authentic.

## Direct Signature V2 workflows

Existing convenience methods such as `sign()`, `verify()`, `signFile()`, and `verifyFile()` remain V1.

The additive V2 methods are:

| Method | Purpose |
|---|---|
| `getExpectedSignerV2(accountId?, algorithms?)` | Build a V2 trust descriptor from a local MajikKey public-key set. |
| `getExpectedSignerV2ForContact(contactId)` | Build a V2 trust descriptor from the contact card's Ed25519 + ML-DSA-87 public keys. |
| `verifyWithContactV2(content, signature, contactId, options?)` | Verify a V2 content signature against a locally trusted contact. |
| `verifyFileWithContactV2(file, contactId, options?)` | Verify an embedded V2 file signature against a locally trusted contact. |
| `verifyFileDetachedWithContactV2(file, envelope, contactId, options?)` | Verify detached V2 file evidence against a locally trusted contact. |
| `signV2(content, options?, accountId?)` | Create a V2 content signature. |
| `signFileV2(file, options?, accountId?)` | Create an embedded V2 file signature. |
| `signFileDetachedV2(file, options?, accountId?)` | Create detached V2 file evidence. |
| `verifyFileV2(file, expectedSigners, options?)` | Verify an embedded V2 file using caller-trusted signers. |
| `verifyFileDetachedV2(file, envelope, expectedSigners, options?)` | Verify detached V2 evidence against caller-trusted signers. |
| `signBatchDetachedV2(files, options?, accountId?)` | Sign a buffered V2 batch into MJKSMAP or sidecars. |
| `signBatchDetachedStreamV2(files, options?, accountId?)` | Sign one-shot file streams using the bounded-memory V2 batch API. |
| `verifyFilesFromMjksMapV2(map, files, expectedSigners, options?)` | Verify buffered files against a V2 MJKSMAP. |
| `verifyFilesFromMjksMapStreamV2(map, files, expectedSigners, options?)` | Verify one-shot streams against a V2 MJKSMAP without buffering entire files. |
| `summarizeBatchVerificationV2(results)` | Summarize per-file V2 batch verification outcomes. |
| `verifyFileOrderV2(file, expectedOrder, options?)` | Verify chronological signer order. |
| `verifyFileDetachedOrderV2(file, envelope, expectedOrder, options?)` | Verify signing order against clean bytes and a detached V2 envelope. |
| `verifyFileChainV2(file, expectedSigners, options?)` | Verify the embedded revision commitment chain. |
| `verifyDetachedChainV2(file, envelope, expectedSigners, options?)` | Verify a detached V2 revision chain. |
| `verifyFileRevisionsV2(finalFile, revisions, expectedSigners, options?)` | Verify supplied historical file bytes against embedded revision records. |
| `verifyFileRevisionsDetachedV2(finalFile, revisions, envelope, expectedSigners, options?)` | Verify archived bytes against a detached revision envelope. |
| `sealFileV2(file, options?, accountId?)` | Add a V2 integrity seal. |
| `verifySealV2(file)` | Verify the file's V2 seal metadata and integrity. |
| `canAnchorV2(file)` | Check whether the file has an anchorable V2 seal. |
| `buildChainAnchorMemoV2(sealHash)` | Build the external chain-anchor memo. |
| `registerChainAnchorV2(file, anchor)` | Register supplied anchor metadata in the file envelope. |
| `getChainAnchorsV2(file)` | Read registered V2 anchor metadata. |

### Trust requirements

- V2 content verification requires an `ExpectedSignerV2` descriptor.
- V2 file verification requires at least one caller-supplied expected signer.
- The client does not promote keys embedded in an untrusted signature or envelope into trusted signer records.
- Contact convenience verification currently supports the public-key pair represented by existing contact cards: Ed25519 and ML-DSA-87. MUID custom or extended profiles require a full algorithm-indexed trusted descriptor resolved from an account/key registry and supplied explicitly.
- `registerChainAnchorV2()` records metadata supplied by the caller. It does not submit a transaction or prove external chain finality. Submit the memo, independently confirm the transaction, and only then register its confirmed metadata.

## Events

The client adds these typed event names:

- `identity-restored`: a persisted identity was reconstructed during hydration.
- `identity-imported`: an identity was imported and saved.
- `identity-updated`: an identity was migrated or otherwise updated through the client.
- `identity-removed`: an identity was removed from the configured store.
- `create-id`: a newly-created identity has been persisted through the configured adapter.

The existing `sign`, `verify`, account lifecycle, contact, group, history, and activity events remain available.

## Compatibility rules

1. Do not change the output of established V1 client methods as part of additive V2 integration.
2. Do not infer the wire protocol from the installed package version. Dispatch from the record's declared version.
3. Do not silently migrate V1 identities or V1 signatures.
4. Do not treat compact MUID JSON as a complete identity; restore it with the matching artifact.
5. Do not persist decrypted private information.
6. Do not treat an embedded public key as an independent trust anchor.
