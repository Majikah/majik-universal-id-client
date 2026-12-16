# Majik Universal ID Client

[![Developed by Zelijah](https://img.shields.io/badge/Developed%20by-Zelijah-red?logo=github&logoColor=white&style=for-the-badge)](https://thezelijah.world) ![GitHub Sponsors](https://img.shields.io/github/sponsors/jedlsf?style=for-the-badge&label=Sponsors&link=https%3A%2F%2Fgithub.com%2Fsponsors%2Fjedlsf)

![npm](https://img.shields.io/npm/v/@majikah/majik-universal-id-client) ![npm downloads](https://img.shields.io/npm/dm/@majikah/majik-universal-id-client) [![Socket Badge](https://badge.socket.dev/npm/package/@majikah/majik-universal-id-client)](https://badge.socket.dev/npm/package/@majikah/majik-universal-id-client) [![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](https://opensource.org/licenses/Apache-2.0) ![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue)

[![IANA MUID](https://img.shields.io/badge/IANA-vnd.majikah.muid-green?style=for-the-badge)](https://www.iana.org/assignments/media-types/application/vnd.majikah.muid) [![IANA MJKSIG](https://img.shields.io/badge/IANA-vnd.majikah.mjksig-green?style=for-the-badge)](https://www.iana.org/assignments/media-types/application/vnd.majikah.mjksig)

**Majik Universal ID Client** is the TypeScript client layer for applications built on the Majikah identity ecosystem. It combines local Majik Key account management, contact and group management, versioned MUID V1/V2 identity lifecycle, Signature V1 compatibility, explicit Signature V2 workflows, and SLink V2 verification behind one client.

The client is designed to keep key material and client data under the application's configured storage adapters. It uses in-memory adapters by default; configure persistent adapters before relying on the client across application restarts.

## Requirements

- Node.js **24 or later** for the package's declared runtime/toolchain requirement.
- TypeScript **5.0+** or a compatible TypeScript toolchain.
- An environment that provides the Web Crypto APIs used by the underlying Majik libraries.
- IndexedDB when using the built-in IndexedDB adapters.

## Install

```bash
npm install @majikah/majik-universal-id-client
```

## Quick start

Create a client and hydrate its configured stores:

```ts
import { MajikUniversalIdClient } from "@majikah/majik-universal-id-client";

const client = await MajikUniversalIdClient.create();

// The default adapters are in-memory. Data is not persisted across process
// or page restarts unless persistent adapters are configured.
```

You can also construct an instance and hydrate it yourself:

```ts
const client = new MajikUniversalIdClient();
await client.hydrate();
```

## Persistent browser storage

The package exports ready-to-use IndexedDB adapters for keys, client state, contacts, and contact groups:

```ts
import {
  IDB_ADAPTER_CLIENT_STATE,
  IDB_ADAPTER_CONTACT,
  IDB_ADAPTER_CONTACT_GROUP,
  IDB_ADAPTER_KEYSTORE,
  MajikUniversalIdClient,
} from "@majikah/majik-universal-id-client";

const client = await MajikUniversalIdClient.create({
  adapters: {
    keys: IDB_ADAPTER_KEYSTORE,
    clientState: IDB_ADAPTER_CLIENT_STATE,
    contacts: {
      contacts: IDB_ADAPTER_CONTACT,
      groups: IDB_ADAPTER_CONTACT_GROUP,
    },
  },
});
```

The IndexedDB adapters are shared adapter instances backed by separate databases. Use custom implementations of the exported storage adapter interfaces when your application needs a different persistence layer. The default in-memory adapters are useful for tests and short-lived sessions, but they are not durable storage.

## Account management

The client inherits account lifecycle methods from `MajikKeyClient`, including account creation, mnemonic-backup import/export, MJKKEY import/export, account selection, and lock/unlock operations.

```ts
// Supply a mnemonic and passphrase obtained through your application's
// secure onboarding flow. Do not hard-code either value.
const account = await client.createAccount(
  mnemonic,
  passphrase,
  "Primary account",
);

await client.setActiveAccount(account.id);

// Keep the returned mnemonic backup in a secure recovery flow.
const recoveryBackup = account.backup;
```

Account creation returns an `id`, `fingerprint`, and mnemonic `backup`. Treat the mnemonic and backup as sensitive recovery material. Do not log them or store them in ordinary application preferences.

For additional account algorithms and account-key registry operations, see the [Majik Key](https://github.com/Majikah/majik-key) and [Majik Key Client](https://github.com/Majikah/majik-key-client) documentation.

## MUID V2 identity creation

The client delegates identity creation to `@majikah/majik-universal-id` 2.x. Creation is asynchronous and returns the resolved identity after its initial V2 attestation is created and checked.

```ts
import type { MajikUser } from "@thezelijah/majik-user";

const user = authenticatedMajikUser as MajikUser;
const key = client.keyManager.get(account.id);

if (!key) {
  throw new Error("Account key was not found");
}

// MUID requires an unlocked key. Unlock it through the client first when needed.
const identity = await client.createUniversalID(user, key, {
  account_id: tenantAccountId,
});

console.log(identity.id);
```

`CreateUniversalIDV2Options` requires the tenant's `account_id`. Optional Signature V2 algorithm and identity-transcript hash selections are available through the MUID V2 options type. When omitted, MUID applies its current defaults.

The client emits `create-id` only after the asynchronous factory resolves. Event listeners therefore receive the completed identity object, not a pending Promise.

See the [Majik Universal ID repository](https://github.com/Majikah/majik-universal-id) for the MUID V2 artifact and protocol APIs.

## MUID identity lifecycle and persistence

The client exposes the version-aware `MajikUniversalID` facade for creating, importing, restoring, migrating, and exporting identities. New identities are created with MUID V2 and its Signature V2 identity attestation.

### Persistent identity storage

Configure an identity adapter alongside the existing key, client-state, and contact adapters:

```ts
import {
  IDB_ADAPTER_CLIENT_STATE,
  IDB_ADAPTER_CONTACT,
  IDB_ADAPTER_CONTACT_GROUP,
  IDB_ADAPTER_KEYSTORE,
  IDB_ADAPTER_UNIVERSAL_ID,
  MajikUniversalIdClient,
} from "@majikah/majik-universal-id-client";

const client = await MajikUniversalIdClient.create({
  adapters: {
    keys: IDB_ADAPTER_KEYSTORE,
    clientState: IDB_ADAPTER_CLIENT_STATE,
    contacts: {
      contacts: IDB_ADAPTER_CONTACT,
      groups: IDB_ADAPTER_CONTACT_GROUP,
    },
    identities: IDB_ADAPTER_UNIVERSAL_ID,
  },
});
```

The default identity adapter is in-memory. IndexedDB and SQLite adapters are also exported. Identity persistence uses the MUID split-persistence format: compact JSON plus the authoritative binary `.muid` artifact. Decrypted private information is not written to the identity adapter.

### Create, import, restore, and export

```ts
const identity = await client.createUniversalID(user, key, {
  account_id: tenantAccountId,
  signatureProfile: "hybrid-standard",
  // Optional: privateInfoKemKeyId, hashAlgorithm, or custom signatureAlgorithms.
});

// Export a complete split-persistence bundle.
const bundle = await client.exportUniversalIDBundle(identity.id);

// Restore and cryptographically validate the bundle.
const restored = await client.importUniversalIDBundle(bundle);

// Full JSON and Base64 are available when an integration requires them.
const json = client.exportUniversalIDAsJSON(restored.id);
const base64 = client.exportUniversalIDAsBase64(restored.id);
```

Use `importUniversalID()` for full JSON and `importUniversalIDFromBase64()` for Base64 full JSON. Use `importUniversalIDBundle()` for split persistence. Compact JSON alone is not a complete identity and must not be passed to the full-JSON importer.

### Update and rotate identities

V2 identity mutations are re-attested by MUID and persisted by the client after success:

```ts
await client.updateUniversalIDUsername(identity.id, "new-handle", account.id);
import { KeyId } from "@majikah/majik-key";

await client.addUniversalIDPublicKey(identity.id, KeyId.SLH_DSA_SHA2_128S, account.id);

// Rotate to an existing, unlocked account key.
await client.rotateUniversalIDKey(
  identity.id,
  user,
  replacementAccount.id,
  "voluntary",
);
```

Key-registry mutations and rotation require MUID V2. Historical V1 identities must first be explicitly migrated. The client does not automatically choose a new signature profile during rotation; MUID preserves its active Signature V2 algorithm profile and checks the replacement key has those algorithms.

### Explicit V1-to-V2 migration

Loading a V1 identity never silently changes its protocol. Migration is explicit and requires the matching unlocked MajikKey:

```ts
const legacy = await client.importUniversalID(legacyIdentityJSON);

// accountId identifies the locally-managed MajikKey to unlock.
const migrated = await client.migrateUniversalIDToV2(legacy.id, accountId);
```

The MUID SDK checks the key binding and verifies the new attestation before the identity is replaced in the client cache and adapter.

## Signing and verification

The client's established content-signing helpers deliberately use **Majik Signature V1 records**. This preserves the existing client signature and file-signature formats while the underlying Signature dependency is on 2.x.

```ts
const signed = await client.sign("Hello, Majikah!", {
  contentType: "text/plain",
});

const result = client.verify("Hello, Majikah!", signed.signature);

if (!result.valid) {
  throw new Error("Signature verification failed");
}
```

Useful methods include:

- `sign()`, `signAndSerialize()`, and `signToJSON()`.
- `verify()`, `verifyWithAccount()`, and `verifyWithContact()`.
- `signText()`, `signAndDetach()`, `verifyText()`, and `verifyDetached()`.
- `signFile()`, `signFileDetached()`, `verifyFile()`, and `verifyFileDetached()`.
- `getSignatureMetadata()`, `getFileSignatureInfo()`, and `getSigningPublicKeys()`.

V1 signature record types are available from the `@majikah/majik-signature/v1` subpath. Use `deserializeSignatureVersioned()`, `getSignatureProtocolVersion()`, and `verifyVersioned()` when the wire version is not known in advance. The established V1-only `deserializeSignature()` remains available for legacy callers.

## Signature V2 workflows

The existing `sign()`, `verify()`, text/detached helpers, and file helpers remain on Signature V1 for wire compatibility. Use the explicit V2 methods for new generic Signature V2 work:

```ts
const signatureV2 = await client.signV2("Hello, V2!", {
  contentType: "text/plain",
});

const expectedSigner = client.getExpectedSignerV2(account.id);
const verificationV2 = await client.verifyVersioned(
  "Hello, V2!",
  signatureV2,
  expectedSigner,
);
```

V2 file verification requires independently trusted signer descriptors. The verifier does not treat public keys embedded in an untrusted signature as proof of signer identity:

```ts
const { blob: signedFile } = await client.signFileV2(file);
const trustedSigner = client.getExpectedSignerV2(account.id);
const fileResult = await client.verifyFileV2(file, [trustedSigner]);
```

The explicit V2 surface also includes detached file signing and verification, buffered and streaming detached batch signing, MJKSMAP batch verification, signing-order checks, revision-chain verification, sealing, and chain-anchor helpers.

For documents and content associated with a MUID identity, prefer `signUniversalIDContent()`, `verifyUniversalIDContent()`, `signUniversalIDFile()`, and `verifyUniversalIDFile()`. These delegate to the loaded identity so its registered signing profile and key registry are enforced. A historical V1 identity keeps its original V1 behavior until explicitly migrated.

## SLink V2

`signURL()` creates a link in an allowed initial state: `unverified` by default, or `pending` when the caller indicates that its external claim challenge has already completed. With `verified: true`, the client calls `markVerified()` using the current key's V2 expected-signer descriptor.

```ts
// The client user must be set to a valid authenticated MajikUser first.
client.user = user;

const link = await client.signURL(
  "https://example.com/.well-known/majik-slink",
  identity.id,
);

// Verify a returned SLink against the active account's Signature V2 keys.
const verification = await client.verifySLink(link);
```

**Important:** `verified: true` is an assertion by the calling application that its external URL-ownership challenge has already succeeded. The client checks the link's signature and canonical URL while marking it verified, but it does not perform your DNS, HTTP-file, or other external ownership challenge on your behalf. Only pass `true` after your application has completed that challenge.

`verifySLink()` returns the V2 `VerificationResultV2` shape from Majik Signature 2.x.

See [Majik SLink](https://github.com/Majikah/majik-slink) for the protocol and verification model.

## Contacts and groups

The client exposes contact-directory and contact-group operations, including:

- Add, remove, import, export, and look up contacts.
- Resolve contacts by ID, fingerprint, or public-key address.
- Create and update contact groups, and manage group membership.
- Manage favorites and blocked contacts.
- Resolve a signer's display label from the local contact directory.

Contact persistence is configured separately through `adapters.contacts.contacts` and `adapters.contacts.groups`.

## Events

The client inherits the typed event interface from Majik Key Client and adds domain events including:

- `create-id`
- `identity-restored`, `identity-imported`, `identity-updated`, and `identity-removed`
- `sign` and `verify`
- `new-contact` and `removed-contact`
- `new-contact-group` and `removed-contact-group`
- `contact-group-change`
- `new-stamp` and `removed-stamp`
- `history-log` and `activity-log`

The base client also emits account lifecycle, lock/unlock, active-account, and error events. Event callbacks should not be used as a substitute for awaiting the Promise returned by an operation.

## API and migration references

- [MIGRATION.md](./MIGRATION.md) — moving from client 0.6.x to 1.0.0.
- [CHANGELOG.md](./CHANGELOG.md) — release history.
- [Majik Universal ID](https://github.com/Majikah/majik-universal-id)
- [Majik Signature](https://github.com/Majikah/majik-signature)
- [Majik SLink](https://github.com/Majikah/majik-slink)
- [Majik Key](https://github.com/Majikah/majik-key)
- [Majik Key Client](https://github.com/Majikah/majik-key-client)

## License

[Apache-2.0](LICENSE) — free for personal and commercial use.

---

## Author

Developed by **Josef Elijah Fabian (Zelijah)** | [Majikah Solutions OPC](https://majikah.solutions/about)

**Developer**: [Josef Elijah Fabian](https://github.com/jedlsf)
**GitHub**: [https://github.com/Majikah](https://github.com/Majikah)
**Project Repository**: [https://github.com/Majikah/majik-universal-id-client](https://github.com/Majikah/majik-universal-id-client)

---

## Contact

- **Business Email**: [business@majikah.solutions](mailto:business@majikah.solutions)
- **Official Website**: [https://www.thezelijah.world](https://www.thezelijah.world)
- **Majikah Ecosystem**: [https://majikah.solutions](https://majikah.solutions)