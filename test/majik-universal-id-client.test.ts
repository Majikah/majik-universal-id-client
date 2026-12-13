import { afterEach, describe, expect, it, vi } from "vitest";
import { MajikUniversalID } from "@majikah/majik-universal-id";
import { MajikSignature } from "@majikah/majik-signature";
import type { CreateUniversalIDV2Options } from "@majikah/majik-universal-id";
import type { MajikSignatureRecordV1 } from "@majikah/majik-signature/v1";
import type { MajikKey } from "@majikah/majik-key";
import type { MajikSLink } from "@majikah/majik-slink";
import type { VerificationResultV2 } from "@majikah/majik-signature";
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


describe("MajikUniversalIdClient crypto API version boundaries", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps the client sign() convenience method on Signature V1", async () => {
    const key = {} as MajikKey;
    const signature = {
      signerId: "signer-1",
      contentHash: "content-hash",
      timestamp: "2026-12-13T00:00:00.000Z",
      contentType: "text/plain",
    } as MajikSignatureRecordV1;

    const signV1 = vi
      .spyOn(
        Object.getPrototypeOf(MajikSignature.v1) as {
          sign: typeof MajikSignature.v1.sign;
        },
        "sign",
      )
      .mockResolvedValue(signature);
    const emit = vi.fn();
    const client = Object.create(
      MajikUniversalIdClient.prototype,
    ) as MajikUniversalIdClient;

    Object.defineProperty(client, "_emit", { value: emit });
    Object.defineProperty(client, "_withSigningKey", {
      value: async (
        _accountId: string | undefined,
        _operation: string,
        callback: (signingKey: MajikKey) => Promise<unknown>,
      ) => callback(key),
    });

    const result = await client.sign("hello", undefined, "account-1");

    expect(signV1).toHaveBeenCalledWith("hello", key, undefined);
    expect(result.signature).toBe(signature);
    expect(emit).toHaveBeenCalledWith("sign", result);
  });

  it("verifies SLinks using the Signature V2 expected-signer descriptor", async () => {
    const key = { hasSigningKeys: true } as MajikKey;
    const expectedSigner = {} as ReturnType<
      typeof MajikSignature.expectedSignerFromKey
    >;
    const verification = {
      valid: true,
      timestamp: "2026-12-13T00:00:00.000Z",
    } as VerificationResultV2;
    const verify = vi.fn().mockResolvedValue(verification);
    const slink = { verify } as unknown as MajikSLink;
    const ensureUnlocked = vi.fn().mockResolvedValue(undefined);
    const get = vi.fn().mockReturnValue(key);
    const expectedSignerFromKey = vi
      .spyOn(
        Object.getPrototypeOf(MajikSignature.v2) as {
          expectedSignerFromKey: typeof MajikSignature.v2.expectedSignerFromKey;
        },
        "expectedSignerFromKey",
      )
      .mockReturnValue(expectedSigner);

    const client = Object.create(
      MajikUniversalIdClient.prototype,
    ) as MajikUniversalIdClient;
    Object.defineProperty(client, "_keys", {
      value: { ensureUnlocked, get },
    });
    Object.defineProperty(client, "getActiveAccount", {
      value: () => ({ id: "account-1" }),
    });

    await expect(client.verifySLink(slink)).resolves.toBe(verification);

    expect(ensureUnlocked).toHaveBeenCalledWith("account-1");
    expect(get).toHaveBeenCalledWith("account-1");
    expect(expectedSignerFromKey).toHaveBeenCalledWith(key, undefined);
    expect(verify).toHaveBeenCalledWith(expectedSigner);
  });
});
