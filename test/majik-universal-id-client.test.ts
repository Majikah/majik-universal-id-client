import { afterEach, describe, expect, it, vi } from "vitest";
import { MajikUniversalID } from "@majikah/majik-universal-id";
import type { CreateUniversalIDV2Options } from "@majikah/majik-universal-id";
import type { MajikKey } from "@majikah/majik-key";
import type { MajikUser } from "@thezelijah/majik-user";

// The published Majik Key Client entrypoint uses an extensionless internal
// ESM import. Mock the base class because this unit test exercises only the
// MUID factory/event ordering, not key-client behavior.
vi.mock("@majikah/majik-key-client", () => ({
  BASE_CLIENT_STATE_KEYS: {
    ACCOUNT_ORDER: "user_account_order",
  },
  MajikKeyClient: class {},
  MajikKeyClientStateManager: class {},
}));

import { MajikUniversalIdClient } from "../src/majik-universal-id-client.js";

describe("MajikUniversalIdClient.createUniversalID", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("awaits V2 identity creation before emitting the create-id event", async () => {
    let resolveCreation!: (identity: MajikUniversalID) => void;
    const creation = new Promise<MajikUniversalID>((resolve) => {
      resolveCreation = resolve;
    });
    const createSpy = vi
      .spyOn(MajikUniversalID, "create")
      .mockReturnValue(creation);

    const emit = vi.fn();
    const client = Object.create(
      MajikUniversalIdClient.prototype,
    ) as MajikUniversalIdClient;
    Object.defineProperty(client, "_emit", { value: emit });

    const user = {} as MajikUser;
    const key = {} as MajikKey;
    const options = {
      account_id: "test-account",
    } satisfies CreateUniversalIDV2Options;
    const identity = {} as MajikUniversalID;

    const result = client.createUniversalID(user, key, options);

    expect(createSpy).toHaveBeenCalledWith(user, key, options);
    expect(emit).not.toHaveBeenCalled();

    resolveCreation(identity);

    await expect(result).resolves.toBe(identity);
    expect(emit).toHaveBeenCalledOnce();
    expect(emit).toHaveBeenCalledWith("create-id", identity);
  });
});
