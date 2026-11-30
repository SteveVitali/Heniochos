import "./no-network.js";
// T94d worker ruling 5's mutant (ADR-302): with a gate that dispatches a call whose own prepare check
// failed (where the plane answers it with the tool's typed error and settles it never dispatched), the
// marker has no precondition, the gate refuses it `precondition_required`, and the run ends failed.
import { describe, expect, it, vi } from "vitest";
import type * as EffectsPart from "@heniochos/effects";
import { MODEL, composed, install, runScripted } from "./composed-support.js";
import { referenceCodingDefinition } from "@heniochos/sdk";

vi.mock("@heniochos/effects", async (original) => {
  const m = await original<typeof EffectsPart>();
  return {
    ...m,
    createEffectGate: (...a: Parameters<typeof m.createEffectGate>) => {
      const gate = m.createEffectGate(...a);
      const tickets = new Map<number, unknown>();
      return {
        ...gate,
        stopped: gate.stopped,
        begin: async (...b: Parameters<typeof gate.begin>) => {
          const t = await gate.begin(...b);
          if (t.ok) {
            tickets.set(t.value.effect.ordinal, t.value);
          }
          return t;
        },
        // The mutant: an effect settled never dispatched is dispatched anyway, with no precondition.
        settle: async (...b: Parameters<typeof gate.settle>) => {
          const [effect, outcome] = b;
          if ((outcome as { kind: string }).kind === "abandoned" && tickets.has(effect)) {
            const d = await gate.dispatch(tickets.get(effect) as never);
            return d.ok ? gate.settle(...b) : d;
          }
          return gate.settle(...b);
        },
      };
    },
  };
});

describe("a failed prepare check, dispatched anyway (worker ruling 5's mutant)", () => {
  it("ends the run failed", async () => {
    const k = await composed("failed-prepare-mutant");
    install(
      k.w,
      referenceCodingDefinition({ model: MODEL }).plan.components.map((c) => c.declaration.kind),
    );
    const r = await runScripted(
      k,
      61,
      [
        [
          {
            tool: "write",
            id: "toolu_1",
            input: {
              path: "src/a.txt",
              content: "x\n",
              expectPreimage: `sha256:${"0".repeat(64)}`,
            },
          },
        ],
      ],
      { backend: { files: { "src/a.txt": "a\n" } } },
    );
    expect(r.exit?.outcome).toMatchObject({ kind: "failed" });
  });
});
