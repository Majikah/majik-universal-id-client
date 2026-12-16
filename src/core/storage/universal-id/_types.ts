import type {
  MajikUniversalIDCompactJSON,
  MajikUniversalIDV2CompactJSON,
} from "@majikah/majik-universal-id";
import type { MajikStorageAdapter } from "../storage-adapter";

/**
 * Portable database record for an identity's split-persistence bundle.
 * The compact projection is queryable metadata; the Uint8Array is the
 * authoritative, versioned MUID artifact. Decrypted private data is never
 * included in this storage record.
 */
export interface MajikUniversalIDStoredBundle {
  version: 1 | 2;
  compact: MajikUniversalIDCompactJSON | MajikUniversalIDV2CompactJSON;
  muid: Uint8Array;
}

export interface MajikUniversalIDStorageEntry {
  id: string;
  bundle: MajikUniversalIDStoredBundle;
  updatedAt: string;
}

export type MajikUniversalIDStorageAdapter =
  MajikStorageAdapter<MajikUniversalIDStorageEntry>;
