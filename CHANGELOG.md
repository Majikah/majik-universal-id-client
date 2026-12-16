# Changelog

All notable changes to this project are documented here.

## [1.1.0] - Unreleased

### Added
- Add split-persistence MUID identity management with in-memory, IndexedDB, and SQLite adapters.
- Add identity import, restoration, export, and explicit V1-to-V2 migration APIs.
- Add identity-bound content and file signing/verification that delegates to the loaded MUID protocol and signer profile.
- Add explicit Signature V2 content/file signing, detached workflows, buffered/streaming batch operations, signer-order and revision verification, sealing, and chain-anchor helpers.
- Add version-aware Signature parsing, metadata extraction, and verification while preserving the established V1 client methods.
- Add V2 contact verification helpers using the contact card's trusted Ed25519 and ML-DSA-87 public-key pair.
- Add persisted MUID username, public-key registry, and key-rotation operations.

### Changed
- Persist newly-created identities through the configured identity adapter and hydrate stored bundles during client startup.
- Keep compact JSON separate from the authoritative binary MUID artifact; never persist decrypted private information.
- Update the package description and API documentation for the MUID V2 and Signature V2 integration.

### Compatibility
- Existing `sign()`, `verify()`, V1 text/detached helpers, and V1 file-signing methods retain their V1 wire behavior.
- V1 identities remain V1 when loaded. Migration requires an explicit call and the matching unlocked MajikKey.
- V2 file verification requires caller-supplied trusted expected-signer descriptors.

## [1.0.0] - 2026-12-13

### Added
- Initial stable 1.x release of Majik Universal ID Client.
- Comprehensive package README, API overview, and migration guide.
- Regression coverage for MUID V2 asynchronous identity creation, Signature V1 client signing, and SLink V2 verification.
- npm package dry-run validation in CI.

### Changed
- Align ecosystem dependencies with Majik Contact 1.0, Majik Key 1.4, Majik Key Client 1.1, Majik Signature 2.2, SLink 2.0, and MUID 2.0.
- Declare Node.js 24 or later.
- Keep the client's existing content and file signature APIs on Signature V1 while using the V2 Signature APIs required by MUID and SLink.
- Await MUID V2 identity creation before emitting the `create-id` event.
- Use the SLink 2.x pending/unverified status lifecycle and V2 expected-signer verification.
- Replace the automatic version-and-push `package` script with a local build-and-pack dry run.

### Documentation
- Document persistent storage adapter configuration and the in-memory default.
- Document the external ownership-challenge responsibility for `signURL(..., true)`.
- Add upgrade instructions for consumers moving from 0.6.x.

