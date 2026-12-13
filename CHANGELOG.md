# Changelog

All notable changes to this project are documented here.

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
- Add explicit package exports for the root entry point.

### Documentation
- Document persistent storage adapter configuration and the in-memory default.
- Document the external ownership-challenge responsibility for `signURL(..., true)`.
- Add upgrade instructions for consumers moving from 0.6.x.

