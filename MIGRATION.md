# Migration guide: 0.6.x to 1.0.0

Majik Universal ID Client 1.0.0 aligns the client with MUID 2.0, Majik Signature 2.2, and Majik SLink 2.0. This is the first stable 1.x release of the client and should be treated as a major ecosystem API update.

## Runtime requirement

The package declares Node.js `>=24.0.0`. Update the Node.js runtime used for development, CI, and supported server-side deployments before upgrading.

## Dependency alignment

The client now targets these Majik ecosystem versions:

| Package | Client 0.6.x | Client 1.0.0 |
|---|---:|---:|
| `@majikah/majik-contact` | `^0.2.0` | `^1.0.0` |
| `@majikah/majik-key` | `^1.1.0` | `^1.4.0` |
| `@majikah/majik-key-client` | `^0.8.0` | `^1.1.0` |
| `@majikah/majik-signature` | `^1.2.0` | `^2.2.0` |
| `@majikah/majik-slink` | `^0.5.0` | `^2.0.0` |
| `@majikah/majik-universal-id` | `^0.8.0` | `^2.0.0` |

## MUID creation

The client now uses the MUID V2-first factory and accepts `CreateUniversalIDV2Options`.

```ts
const identity = await client.createUniversalID(user, key, {
  account_id: tenantAccountId,
});
```

The method returns a Promise for the completed identity. Keep the `await`; the client emits the `create-id` event after the V2 factory resolves and its initial attestation is ready.

The required `account_id` identifies the Majikah tenant. MUID V2 also permits optional Signature V2 algorithm and identity-transcript hash selection; omitted options use the MUID V2 defaults.

## Signature record compatibility

The client's established content and file-signature methods remain explicitly on **Signature V1**:

- `sign()`, `verify()`, and their text/detached variants.
- File signing, detached file signing, and file verification.
- V1 record serialization, deserialization, and metadata extraction.

The implementation uses `MajikSignature.v1` and `MajikSignatureRecordV1` from the Signature 2.x package. Existing client-produced V1 signature data is not silently converted into V2 records.

When importing Signature record types in application code, use the V1 subpath:

```ts
import type { MajikSignatureRecordV1 } from "@majikah/majik-signature/v1";
```

Do not pass V1 records to Signature V2 APIs. Use the explicit V1 namespace for legacy formats and the root Signature facade for V2.

## SLink changes

SLink 2.x restricts the initial state supplied when a link is created. The client no longer attempts to create a link directly with status `verified`.

- Default `signURL(url, muid)` creates an `unverified` link.
- `signURL(url, muid, true)` creates a `pending` link, then calls `markVerified()` with the current account's V2 expected-signer descriptor.
- `verifySLink(slink)` is asynchronous and returns `VerificationResultV2`.

The boolean argument means the host application has already completed its external ownership challenge. The client verifies the signed link and canonical URL during the status transition; it does not fetch a DNS record, hosted proof file, or other external challenge response itself. Only pass `true` after the application has independently validated ownership.

Update callers that explicitly annotated `verifySLink()` with the old V1 `VerificationResult` type to use `VerificationResultV2` from Majik Signature 2.x.

## Persistence and initialization

No storage adapter migration is introduced by this release. The client still defaults to in-memory adapters, and it still supports the existing key, client-state, contact, and contact-group adapter contracts.

For durable data, configure persistent adapters before creating and hydrating the client. Do not assume the default in-memory configuration survives a page or process restart.

## CI and packaging

- CI runs on Node.js 24.
- The test command is enabled in CI.
- CI checks the generated npm package with `npm pack --dry-run`.
- The `package` script is now a local build-and-pack dry run; it no longer increments a version or pushes Git commits/tags.
- Publishing remains tag-driven through the repository's publishing workflow. Review CI and package contents before creating a `v1.0.0` tag.

## Upgrade

```bash
npm install @majikah/majik-universal-id-client@1.0.0
```

After updating, run your project's typecheck and integration tests, especially tests that create MUID identities, verify SLinks, or exchange stored signature records with other services.

## Migration: client 1.0.0 to 1.1.0

Client 1.1.0 adds MUID identity storage/lifecycle APIs and explicit Signature V2 workflows. The release is additive: existing V1 convenience methods retain their V1 wire behavior.

### Identity persistence

The client now owns a `MajikUniversalIDManager` and accepts `adapters.identities`. The default is in-memory. Use `IDB_ADAPTER_UNIVERSAL_ID` for browser persistence or `SQLiteMajikUniversalIDAdapter` with the MUID table schema for SQLite.

Identity persistence stores a compact projection together with the authoritative binary MUID artifact. It does not persist decrypted private information. Existing deployments do not get automatic import of identities held outside this new adapter; import them with `importUniversalID()`, `importUniversalIDFromBase64()`, or `importUniversalIDBundle()`.

### New identity lifecycle APIs

- `getUniversalID()`, `listUniversalIDs()`, and `removeUniversalID()`.
- `importUniversalID()`, `importUniversalIDFromBase64()`, and `importUniversalIDBundle()`.
- `exportUniversalIDAsJSON()`, `exportUniversalIDAsBase64()`, `exportUniversalIDArtifact()`, and `exportUniversalIDBundle()`.
- `migrateUniversalIDToV2()` for explicit V1-to-V2 migration.
- `updateUniversalIDUsername()`, `addUniversalIDPublicKey()`, `updateUniversalIDPublicKey()`, and `removeUniversalIDPublicKey()` for signed V2 identity mutations.
- `rotateUniversalIDKey()` for identity key rotation to another locally-managed unlocked account.

Newly created identities are saved through the configured adapter before the `create-id` event is emitted. Hydration reconstructs stored identities through `MajikUniversalID.fromBundle()`. V1 identities are not silently upgraded. Migration requires the matching unlocked MajikKey.

### Signature V2 APIs

The existing `sign()`, `verify()`, `signText()`, detached helpers, and V1 file helpers remain on Signature V1. Use the explicit `signV2()`, `signFileV2()`, `signFileDetachedV2()`, `verifyFileV2()`, and `verifyFileDetachedV2()` methods for generic Signature V2 workflows.

Use `deserializeSignatureVersioned()`, `getSignatureProtocolVersion()`, `getSignatureMetadataVersioned()`, and `verifyVersioned()` when handling mixed V1/V2 signature records. V2 verification requires an `ExpectedSignerV2` built from a trusted account, contact, or key registry. The client can construct a descriptor from the Ed25519 and ML-DSA-87 fields in an existing contact card through `getExpectedSignerV2ForContact()`; the related `verifyWithContactV2()` and file-verification methods use that descriptor. The current contact-card format does not carry custom/extended signature algorithm keys, so custom profiles must use a complete independently trusted descriptor supplied by the application. Do not use public keys embedded in an untrusted record as a trust source.

For MUID V2 identity-bound signing, use `signUniversalIDContent()`, `verifyUniversalIDContent()`, `signUniversalIDFile()`, and `verifyUniversalIDFile()`. Identity-bound signing enforces the active identity's signed key profile. MUID V1 identities must be explicitly migrated before using the identity-bound V2 signing methods.

### Batch, revision, seal, and anchor workflows

Client 1.1.0 exposes buffered and streaming MJKSMAP verification/signing, embedded and detached signer-order and revision verification, V2 sealing, and chain-anchor metadata helpers. Chain-anchor helpers only build/register metadata. They do not submit blockchain transactions or confirm finality.

### Package version

The package version is prepared as `1.1.0`. This PR does not publish the package or create a release tag. Run CI and the release checks before publishing.

