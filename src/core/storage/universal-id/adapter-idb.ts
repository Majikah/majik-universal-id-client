import { IDBGenericAdapter } from "../idb-adapter";
import type { MajikUniversalIDStorageEntry } from "./_types";

const IDB_DB_NAME = "majik-universal-id";
const IDB_STORE_NAME = "identities";
const IDB_VERSION = 1;

/**
 * IndexedDB adapter for MUID compact projections and authoritative binary
 * artifacts. Uint8Array values are structured-cloned by IndexedDB.
 */
export const IDB_ADAPTER_UNIVERSAL_ID =
  new IDBGenericAdapter<MajikUniversalIDStorageEntry>(
    IDB_DB_NAME,
    IDB_STORE_NAME,
    IDB_VERSION,
  );
