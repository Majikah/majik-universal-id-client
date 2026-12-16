import { afterEach, describe, expect, it, vi } from "vitest";
import { MajikUniversalID } from "@majikah/majik-universal-id";
import { InMemoryMajikUniversalIDAdapter } from "../src/core/storage/universal-id/adapter-memory.js";
import { MajikUniversalIDManager } from "../src/core/identity-manager.js";

describe("MajikUniversalIDManager", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("persists compact metadata together with the authoritative artifact bytes", async () => {
    const adapter = new InMemoryMajikUniversalIDAdapter();
    const manager = new MajikUniversalIDManager(adapter);
    const compact = {
      compact_version: 1,
      identity_version: 2,
      id: "muid-test",
      metadata: { private: { encrypted: true } },
    };
    const artifact = new Uint8Array([0x4d, 0x55, 0x49, 0x44]);
    const identity = {
      id: "muid-test",
      protocolVersion: 2,
      toCompact: vi.fn(() => compact),
      toMUIDBytes: vi.fn(() => artifact),
    } as unknown as MajikUniversalID;

    await manager.save(identity);

    const stored = await adapter.getById("muid-test");
    expect(stored?.bundle.version).toBe(2);
    expect(stored?.bundle.compact).toBe(compact);
    expect(stored?.bundle.muid).toEqual(artifact);
    expect(stored?.bundle.compact).not.toHaveProperty("privateInfo");
    expect(manager.get("muid-test")).toBe(identity);
  });

  it("reconstructs each stored bundle through the version-aware MUID facade", async () => {
    const adapter = new InMemoryMajikUniversalIDAdapter();
    const manager = new MajikUniversalIDManager(adapter);
    const identity = {
      id: "muid-restored",
      protocolVersion: 2,
      toCompact: () => ({
        compact_version: 1,
        identity_version: 2,
        id: "muid-restored",
        metadata: { private: { encrypted: true } },
      }),
      toMUIDBytes: () => new Uint8Array([1, 2, 3]),
    } as unknown as MajikUniversalID;

    await manager.save(identity);
    const fromBundle = vi
      .spyOn(MajikUniversalID, "fromBundle")
      .mockResolvedValue(identity);

    const restored = await manager.hydrate();

    expect(fromBundle).toHaveBeenCalledOnce();
    expect(fromBundle.mock.calls[0][0]).toMatchObject({
      version: 2,
      muid: new Uint8Array([1, 2, 3]),
    });
    expect(restored).toEqual([identity]);
    expect(manager.get("muid-restored")).toBe(identity);
  });

  it("removes identities from both the adapter and cache", async () => {
    const adapter = new InMemoryMajikUniversalIDAdapter();
    const manager = new MajikUniversalIDManager(adapter);
    const identity = {
      id: "muid-remove",
      protocolVersion: 2,
      toCompact: () => ({
        compact_version: 1,
        identity_version: 2,
        id: "muid-remove",
        metadata: { private: { encrypted: true } },
      }),
      toMUIDBytes: () => new Uint8Array([1]),
    } as unknown as MajikUniversalID;

    await manager.save(identity);
    await expect(manager.remove("muid-remove")).resolves.toBe(true);
    expect(manager.get("muid-remove")).toBeNull();
    expect(await adapter.exists("muid-remove")).toBe(false);
  });
});
