import "./no-network.js";
// T94k deliverable 1's hand-over guard (ADR-319): the start's `createRun` wrap hands the header's
// writer over before the compile, and `ledgerOf`'s later `opened` with the same writer does nothing,
// so a start builds its effect gate once. Counted through `effects`' own factory.
import type * as EffectsPart from "@heniochos/effects";
import { describe, expect, it, vi } from "vitest";
import { KINDS } from "./approval-support.js";
import { composed, install, runScripted } from "./composed-support.js";

const built = vi.hoisted(() => ({ gates: 0 }));
vi.mock("@heniochos/effects", async (original) => {
  const m = await original<typeof EffectsPart>();
  return {
    ...m,
    createEffectGate: (...a: Parameters<typeof m.createEffectGate>) => (
      (built.gates += 1),
      m.createEffectGate(...a)
    ),
  };
});

describe("the hand-over in the createRun wrap (AC1)", () => {
  it("hands the header's writer over once: one effect gate per start", async () => {
    const k = await composed("handover");
    install(k.w, KINDS);
    const r = await runScripted(k, 1, []);
    expect(r.exit?.outcome).toMatchObject({ kind: "completed" });
    expect(built.gates).toBe(1);
  });
});
