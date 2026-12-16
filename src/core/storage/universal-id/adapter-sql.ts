import { arrayToBase64, base64ToArrayBuffer } from "../../utils/utilities";
import { SQLiteDatabase } from "../sql-db-manager";
import { MAJIKAH_SQL_TABLES } from "../sql-schema";
import type {
  MajikUniversalIDStorageAdapter,
  MajikUniversalIDStorageEntry,
} from "./_types";

interface StoredIdentityRow {
  id: string;
  json: string;
  updated_at: string;
}

type EncodedIdentityEntry = Omit<
  MajikUniversalIDStorageEntry,
  "bundle"
> & {
  bundle: Omit<MajikUniversalIDStorageEntry["bundle"], "muid"> & {
    muid: string;
  };
};

function encodeEntry(entry: MajikUniversalIDStorageEntry): string {
  const encoded: EncodedIdentityEntry = {
    ...entry,
    bundle: {
      ...entry.bundle,
      muid: arrayToBase64(entry.bundle.muid),
    },
  };
  return JSON.stringify(encoded);
}

function decodeEntry(json: string): MajikUniversalIDStorageEntry {
  const value = JSON.parse(json) as EncodedIdentityEntry;
  if (
    !value ||
    typeof value.id !== "string" ||
    !value.bundle ||
    (value.bundle.version !== 1 && value.bundle.version !== 2) ||
    typeof value.bundle.muid !== "string"
  ) {
    throw new TypeError("Stored MUID identity record is malformed");
  }
  return {
    ...value,
    bundle: {
      ...value.bundle,
      muid: new Uint8Array(base64ToArrayBuffer(value.bundle.muid)),
    },
  };
}

/** SQLite adapter; the binary MUID artifact is stored as canonical Base64. */
export class SQLiteMajikUniversalIDAdapter
  implements MajikUniversalIDStorageAdapter
{
  constructor(private readonly db: SQLiteDatabase) {}

  async save(entry: MajikUniversalIDStorageEntry): Promise<void> {
    await this.db.run(
      `INSERT OR REPLACE INTO ${MAJIKAH_SQL_TABLES.MAJIK_UNIVERSAL_IDS}
       (id, json, updated_at) VALUES (?, ?, ?)`,
      [entry.id, encodeEntry(entry), entry.updatedAt],
    );
  }

  async getById(id: string): Promise<MajikUniversalIDStorageEntry | null> {
    const row = await this.db.get<StoredIdentityRow>(
      `SELECT id, json, updated_at FROM ${MAJIKAH_SQL_TABLES.MAJIK_UNIVERSAL_IDS} WHERE id = ?`,
      [id],
    );
    return row ? decodeEntry(row.json) : null;
  }

  async list(): Promise<MajikUniversalIDStorageEntry[]> {
    const rows = await this.db.all<{ json: string }>(
      `SELECT json FROM ${MAJIKAH_SQL_TABLES.MAJIK_UNIVERSAL_IDS}`,
    );
    return rows.map((row) => decodeEntry(row.json));
  }

  async remove(id: string): Promise<boolean> {
    const existed = await this.exists(id);
    if (!existed) return false;
    await this.db.run(
      `DELETE FROM ${MAJIKAH_SQL_TABLES.MAJIK_UNIVERSAL_IDS} WHERE id = ?`,
      [id],
    );
    return true;
  }

  async clear(): Promise<void> {
    await this.db.run(
      `DELETE FROM ${MAJIKAH_SQL_TABLES.MAJIK_UNIVERSAL_IDS}`,
    );
  }

  async count(): Promise<number> {
    const row = await this.db.get<{ n: number }>(
      `SELECT COUNT(*) as n FROM ${MAJIKAH_SQL_TABLES.MAJIK_UNIVERSAL_IDS}`,
    );
    return row?.n ?? 0;
  }

  async exists(id: string): Promise<boolean> {
    const row = await this.db.get(
      `SELECT 1 FROM ${MAJIKAH_SQL_TABLES.MAJIK_UNIVERSAL_IDS} WHERE id = ?`,
      [id],
    );
    return Boolean(row);
  }

  async bulkSave(entries: MajikUniversalIDStorageEntry[]): Promise<void> {
    if (entries.length === 0) return;
    await this.db.transaction(async (tx) => {
      for (const entry of entries) {
        await tx.run(
          `INSERT OR REPLACE INTO ${MAJIKAH_SQL_TABLES.MAJIK_UNIVERSAL_IDS}
           (id, json, updated_at) VALUES (?, ?, ?)`,
          [entry.id, encodeEntry(entry), entry.updatedAt],
        );
      }
    });
  }

  async bulkRemove(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    await this.db.transaction(async (tx) => {
      for (const id of ids) {
        await tx.run(
          `DELETE FROM ${MAJIKAH_SQL_TABLES.MAJIK_UNIVERSAL_IDS} WHERE id = ?`,
          [id],
        );
      }
    });
  }
}
