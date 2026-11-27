import "./no-network.js";
// T90 D1 (REQ-DX-146; SD-145): `toolsFromAssembly` reads the tools slots of a stand-in `Assembly` into
// one registry in provider order, the argument chain and the output strategy (the part's `present`
// when none is bound), and refuses what the registry refuses.
import { SLOT_KEYS, type Assembly, type SlotKey } from "@heniochos/contracts/compose";
import { describe, expect, it } from "vitest";
import { type ProposedCall, type ToolSource, present, toolsFromAssembly } from "../src/index.js";
import { READ, SHELL, WRITE } from "./support.js";

const assemblyOf = (fills: Partial<Record<SlotKey, unknown>>, stage?: (x: unknown) => unknown) =>
  ({
    planDigest: `sha256:${"2".repeat(64)}`,
    slot: (key: SlotKey) => fills[key] ?? (key === SLOT_KEYS.toolsOutput ? undefined : []),
    chain: (key: SlotKey) => async (x: unknown) =>
      key === SLOT_KEYS.toolsArgs && stage ? stage(x) : x,
    stop: async () => undefined,
  }) as unknown as Assembly;
const SOURCES: readonly ToolSource[] = [
  { provider: "pack-b", tools: [SHELL] },
  { provider: "pack-a", tools: [WRITE, READ] },
];

describe("toolsFromAssembly (T90 D1; REQ-DX-146)", () => {
  it("admits every provider's tools into one registry in provider order, with the argument chain and the output strategy", async () => {
    const shown = async () => ({ text: "shown", spill: [] });
    const got = toolsFromAssembly(
      assemblyOf({ [SLOT_KEYS.toolsProvider]: SOURCES, [SLOT_KEYS.toolsOutput]: shown }, (x) => ({
        ...(x as object),
        repaired: true,
      })),
    );
    expect(got.ok).toBe(true);
    const tools = got.ok ? got.value : undefined;
    expect(tools?.registry.tools.map((t) => [t.provider, t.definition.id])).toEqual([
      ["pack-b", SHELL.id],
      ["pack-a", READ.id],
      ["pack-a", WRITE.id],
    ]);
    const call = { name: "read", args: {} } as unknown as ProposedCall;
    expect(await tools?.args(call)).toEqual({ ...call, repaired: true });
    expect(tools?.output).toBe(shown);
  });

  it("falls back to the part's own output strategy, and passes a call on unchanged when no stage is bound", async () => {
    const got = toolsFromAssembly(assemblyOf({ [SLOT_KEYS.toolsProvider]: SOURCES }));
    const call = { name: "read", args: {} } as unknown as ProposedCall;
    expect(got.ok && got.value.output).toBe(present);
    expect(got.ok && (await got.value.args(call))).toBe(call);
  });

  it("refuses what the registry refuses: one tool id from two providers", () => {
    const got = toolsFromAssembly(
      assemblyOf({
        [SLOT_KEYS.toolsProvider]: [...SOURCES, { provider: "pack-c", tools: [READ] }],
      }),
    );
    expect(got.ok).toBe(false);
  });
});
