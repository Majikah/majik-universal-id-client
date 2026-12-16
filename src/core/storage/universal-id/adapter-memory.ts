import type {
  MajikUniversalIDStorageAdapter,
  MajikUniversalIDStorageEntry,
} from "./_types";

/** Non-durable default adapter, useful for tests and short-lived sessions. */
export class InMemoryMajikUniversalIDAdapter
  implements MajikUniversalIDStorageAdapter
{
  private readonly entries = new Map<string, MajikUniversalIDStorageEntry>();

  async save(item: MajikUniversalIDStorageEntry): Promise<void> {
    this.entries.set(item.id, item);
  }

  async getById(id: string): Promise<MajikUniversalIDStorageEntry | null> {
    return this.entries.get(id) ?? null;
  }

  async list(): Promise<MajikUniversalIDStorageEntry[]> {
    return [...this.entries.values()];
  }

  async remove(id: string): Promise<boolean> {
    return this.entries.delete(id);
  }

  async clear(): Promise<void> {
    this.entries.clear();
  }

  async count(): Promise<number> {
    return this.entries.size;
  }

  async exists(id: string): Promise<boolean> {
    return this.entries.has(id);
  }

  async bulkSave(items: MajikUniversalIDStorageEntry[]): Promise<void> {
    for (const item of items) this.entries.set(item.id, item);
  }

  async bulkRemove(ids: string[]): Promise<void> {
    for (const id of ids) this.entries.delete(id);
  }
}
