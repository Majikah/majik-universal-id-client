import { MajikUniversalID } from "@majikah/majik-universal-id";
import type {
  MajikUniversalIDBundle,
  MajikUniversalIDV2Bundle,
} from "@majikah/majik-universal-id";
import type {
  MajikUniversalIDStorageAdapter,
  MajikUniversalIDStorageEntry,
  MajikUniversalIDStoredBundle,
} from "./storage/universal-id/_types";
import { InMemoryMajikUniversalIDAdapter } from "./storage/universal-id/adapter-memory";

/**
 * Owns the in-memory MUID identity cache and its split-persistence adapter.
 * Hydration always reconstructs and validates the binary artifact through
 * MajikUniversalID.fromBundle(); compact JSON alone is never treated as an
 * authoritative identity.
 */
export class MajikUniversalIDManager {
  private readonly identities = new Map<string, MajikUniversalID>();
  private readonly adapter: MajikUniversalIDStorageAdapter;

  constructor(adapter: MajikUniversalIDStorageAdapter = new InMemoryMajikUniversalIDAdapter()) {
    this.adapter = adapter;
  }

  get storageAdapter(): MajikUniversalIDStorageAdapter {
    return this.adapter;
  }

  async hydrate(): Promise<MajikUniversalID[]> {
    const entries = await this.adapter.list();
    const restored = new Map<string, MajikUniversalID>();

    for (const entry of entries) {
      const identity = await MajikUniversalID.fromBundle(
        entry.bundle as unknown as MajikUniversalIDBundle | MajikUniversalIDV2Bundle,
      );
      if (identity.id !== entry.id) {
        throw new Error(
          `Stored MUID identity key mismatch: record ${entry.id} contains ${identity.id}`,
        );
      }
      restored.set(identity.id, identity);
    }

    this.identities.clear();
    for (const [id, identity] of restored) this.identities.set(id, identity);
    return this.list();
  }

  async save(identity: MajikUniversalID): Promise<MajikUniversalID> {
    if (!identity?.id?.trim()) {
      throw new TypeError("Cannot persist a MUID identity without an ID");
    }

    const bundle: MajikUniversalIDStoredBundle = {
      version: identity.protocolVersion,
      compact: identity.toCompact(),
      muid: identity.toMUIDBytes(),
    };

    const entry: MajikUniversalIDStorageEntry = {
      id: identity.id,
      bundle,
      updatedAt: new Date().toISOString(),
    };

    await this.adapter.save(entry);
    this.identities.set(identity.id, identity);
    return identity;
  }

  get(id: string): MajikUniversalID | null {
    if (!id?.trim()) throw new TypeError("Identity ID is required");
    return this.identities.get(id) ?? null;
  }

  list(): MajikUniversalID[] {
    return [...this.identities.values()];
  }

  async remove(id: string): Promise<boolean> {
    if (!id?.trim()) throw new TypeError("Identity ID is required");
    const removed = await this.adapter.remove(id);
    this.identities.delete(id);
    return removed;
  }

  async clear(): Promise<void> {
    await this.adapter.clear();
    this.identities.clear();
  }

  async exportBundle(
    id: string,
  ): Promise<MajikUniversalIDBundle | MajikUniversalIDV2Bundle> {
    const identity = this.get(id);
    if (!identity) throw new Error(`MUID identity not found: ${id}`);
    return identity.toBundle();
  }
}
