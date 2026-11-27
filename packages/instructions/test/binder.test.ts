import "./no-network.js";
// T90 D1 (REQ-DX-146; SD-145): `instructionsFromAssembly` reads a stand-in `Assembly`'s
// `instructions/source@1` fillers in plan order, and none when the slot is empty.
import { SLOT_KEYS, type Assembly, type SlotKey } from "@heniochos/contracts/compose";
import { describe, expect, it } from "vitest";
import {
  type BoundInstructions,
  INSTRUCTIONS_SLOT,
  instructionsFromAssembly,
} from "../src/index.js";

const assemblyOf = (fills: Partial<Record<SlotKey, unknown>>) =>
  ({
    planDigest: `sha256:${"2".repeat(64)}`,
    slot: (key: SlotKey) => fills[key] ?? [],
    chain: () => async (x: unknown) => x,
    stop: async () => undefined,
  }) as unknown as Assembly;

describe("instructionsFromAssembly (T90 D1; REQ-DX-146)", () => {
  it("reads the bound instruction sets from the part's own slot, in plan order", () => {
    const set = (digest: string) => ({ digest }) as unknown as BoundInstructions;
    expect(INSTRUCTIONS_SLOT).toBe(SLOT_KEYS.instructionsSource);
    const got = instructionsFromAssembly(
      assemblyOf({ [SLOT_KEYS.instructionsSource]: [set("sha256:a"), set("sha256:b")] }),
    );
    expect(got.map((s) => s.digest)).toEqual(["sha256:a", "sha256:b"]);
    expect(instructionsFromAssembly(assemblyOf({}))).toEqual([]);
  });
});
