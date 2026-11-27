// T90 D1 (REQ-DX-146; SD-145): `validatorsFromAssembly` reads a stand-in `Assembly`'s
// `verify/validator@1` fillers in plan order, and none when the slot is empty.
import { SLOT_KEYS, type Assembly, type SlotKey } from "@heniochos/contracts/compose";
import { describe, expect, it } from "vitest";
import { type TaskValidator, validatorsFromAssembly } from "../src/index.js";

const assemblyOf = (fills: Partial<Record<SlotKey, unknown>>) =>
  ({
    planDigest: `sha256:${"2".repeat(64)}`,
    slot: (key: SlotKey) => fills[key] ?? [],
    chain: () => async (x: unknown) => x,
    stop: async () => undefined,
  }) as unknown as Assembly;

describe("validatorsFromAssembly (T90 D1; REQ-DX-146)", () => {
  it("reads the bound validators in plan order", () => {
    const v = (instance: string) => ({ binding: { instance } }) as unknown as TaskValidator;
    const got = validatorsFromAssembly(
      assemblyOf({ [SLOT_KEYS.verifyValidator]: [v("tests-pass"), v("lint")] }),
    );
    expect(got.map((x) => x.binding.instance)).toEqual(["tests-pass", "lint"]);
    expect(validatorsFromAssembly(assemblyOf({}))).toEqual([]);
  });
});
