import "./no-network.js";
// T90 D1 (REQ-DX-146; SD-145): `contextFromAssembly` reads the context slots of a stand-in `Assembly`:
// the bound assembler (the part's `assemble` when none is bound), the compaction strategies and the
// notice providers in plan order.
import { SLOT_KEYS, type Assembly, type SlotKey } from "@heniochos/contracts/compose";
import { describe, expect, it } from "vitest";
import {
  type CompactionStrategy,
  type NoticeProvider,
  assemble,
  contextFromAssembly,
} from "../src/index.js";

const assemblyOf = (fills: Partial<Record<SlotKey, unknown>>) =>
  ({
    planDigest: `sha256:${"2".repeat(64)}`,
    slot: (key: SlotKey) => fills[key] ?? (key === SLOT_KEYS.contextAssemble ? undefined : []),
    chain: () => async (x: unknown) => x,
    stop: async () => undefined,
  }) as unknown as Assembly;
const notice = (id: string) => ({ id, render: () => null }) as NoticeProvider;
const strategy = (instance: string) => ({ instance }) as unknown as CompactionStrategy;

describe("contextFromAssembly (T90 D1; REQ-DX-146)", () => {
  it("reads the bound assembler, the compaction strategies and the notice providers in plan order", () => {
    const own = (async () => ({ ok: false })) as unknown as typeof assemble;
    const got = contextFromAssembly(
      assemblyOf({
        [SLOT_KEYS.contextAssemble]: own,
        [SLOT_KEYS.contextCompact]: [strategy("c-1"), strategy("c-2")],
        [SLOT_KEYS.contextNotice]: [notice("budget"), notice("state")],
      }),
    );
    expect(got.assemble).toBe(own);
    expect(got.compaction.map((s) => s.instance)).toEqual(["c-1", "c-2"]);
    expect(got.notices.map((n) => n.id)).toEqual(["budget", "state"]);
  });

  it("falls back to the part's own assembler, with no strategy and no notice bound", () => {
    expect(contextFromAssembly(assemblyOf({}))).toEqual({
      assemble,
      compaction: [],
      notices: [],
    });
  });
});
