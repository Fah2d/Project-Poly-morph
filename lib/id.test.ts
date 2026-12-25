import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { describe, test } from "node:test";
import { randomId } from "./id.ts";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Like `crypto` in an insecure context (plain HTTP on a LAN address): no randomUUID. */
const insecureCrypto = { getRandomValues: webcrypto.getRandomValues.bind(webcrypto) };

describe("randomId", () => {
  test("uses crypto.randomUUID when it exists", () => {
    const c = { randomUUID: () => "from-random-uuid", getRandomValues: insecureCrypto.getRandomValues };
    assert.equal(randomId(c), "from-random-uuid");
  });

  test("falls back to a v4 UUID from getRandomValues without randomUUID", () => {
    for (let i = 0; i < 50; i++) assert.match(randomId(insecureCrypto), UUID_V4);
  });

  test("sets the version and variant bits even when every random byte is 0xff or 0x00", () => {
    const fill = (value: number) => ({
      getRandomValues: <T extends ArrayBufferView | null>(array: T): T => {
        if (array instanceof Uint8Array) array.fill(value);
        return array;
      },
    });
    assert.equal(randomId(fill(0xff)), "ffffffff-ffff-4fff-bfff-ffffffffffff");
    assert.equal(randomId(fill(0x00)), "00000000-0000-4000-8000-000000000000");
  });

  test("fallback ids don't repeat", () => {
    const ids = new Set(Array.from({ length: 1000 }, () => randomId(insecureCrypto)));
    assert.equal(ids.size, 1000);
  });

  test("default argument works in this runtime", () => {
    assert.match(randomId(), UUID_V4);
  });
});
