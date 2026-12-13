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
