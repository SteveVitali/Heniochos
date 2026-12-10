import "./no-network.js";
// T95b AC4: the onboarding (D-T93a-2's onboarding half; ADR-372) over T95a.1's composed world. Each
// start is the world's `start()` on a world of its own, so no case meets another's live-run slot.
// - **The verified start** answers an argv unlike the world's `[CHECK]`, and reads it back from the
//   validator effect's captured arguments. A verified start with no argv is refused before any run.
// - **The mutants** replace the wrapped `run` binding: one keeps the bound binding's
//   `verification`, one drops the onboarding's binding, so its launch keeps the world's. No case
//   relies on `sdk`'s throw.
import { describe, expect, it, vi } from "vitest";
import type { LiveRunLaunch } from "@heniochos/sdk";
import type * as OnboardingModule from "../src/onboarding.js";
import { type DefinitionEntry, type OnboardingAnswers, listRuns } from "../src/index.js";
import type { Captured } from "./flow-support.js";
import {
  CHECK,
  answer,
  composedWorld,
  recordsOf,
  sessionOf,
  until,
  verification,
} from "./composed-world.js";

const mutant = vi.hoisted(() => ({ mode: undefined as "keep-bound" | "drop-binding" | undefined }));
// The mutants: the onboarding's wrapper replaced in the engine's own wiring while `mutant.mode`
// names one.
vi.mock("../src/onboarding.js", async (importOriginal) => {
  const real = await importOriginal<typeof OnboardingModule>();
  return {
    ...real,
    createOnboarding(...args: Parameters<typeof real.createOnboarding>) {
      const made = real.createOnboarding(...args);
      const bound = args[2];
      const run = (launch: LiveRunLaunch) => {
        if (mutant.mode === "drop-binding") {
          const { operation: _dropped, ...rest } = launch;
          return made.run(rest);
        }
        const inputs = made.run(launch);
        const kept = bound(launch).request.verification;
        return mutant.mode === "keep-bound" && kept
          ? { ...inputs, request: { ...inputs.request, verification: kept } }
          : inputs;
      };
      return { ...made, run };
    },
  };
});
const ARGV = [CHECK, "--all"];
/** The answer port: the argv it gives, and the definitions it was asked about or shown. */
function port(argv?: readonly string[]) {
  const asked: string[] = [];
  const shown: string[] = [];
  const answers: OnboardingAnswers = {
    testArgv: async (entry: DefinitionEntry) => (asked.push(entry.key), argv),
    unverified: async (entry: DefinitionEntry) => void shown.push(entry.key),
  };
  return { answers, asked, shown };
}
/** The verified start's test command less its argv, and the task's fields, from the world's own. */
const taskOf = (root: string) => {
  const { config, task } = verification(root);
  const { argv: _argv, ...command } = config;
  return { command, fields: task } as never;
};
/** The argv the run's validator effect ran, read back through `runs/events` and `content/read`. */
async function argvOf(e: Captured, run: Parameters<typeof recordsOf>[1]) {
  const intended = (await recordsOf(e, run)).find(
    (r) =>
      r.kind === "effects.effect.intended" &&
      (r.payload as { tool: { id: string } }).tool.id === "verify.test-command",
  );
  const ref = (intended?.payload as { args: unknown }).args;
  const read = await sessionOf(e).content.read({ ref, present: true } as never);
  const data = read.kind === "result" ? (read.value as { data?: string }).data : undefined;
  return (JSON.parse(Buffer.from(data ?? "", "base64").toString()) as { argv: string[] }).argv;
}
async function onboarded(label: string, definition: string, argv?: readonly string[]) {
  const cw = composedWorld(label, [answer("Done")], { check: true });
  const e = await cw.start();
  const { answers, asked, shown } = port(argv);
  const request = { operationId: "op-onboard", definition, answers };
  const task = definition === "coding" ? { task: taskOf(cw.workspace) } : {};
  const result = await e.engine.onboard(sessionOf(e), { ...request, ...task });
  return { e, result, asked, shown };
}
async function terminalOf(e: Captured, run: Parameters<typeof recordsOf>[1]) {
  const ends = ["completed", "failed", "cancelled", "refused"].map((o) => `ledger.run.${o}`);
  await until(async () => (await recordsOf(e, run)).some((r) => ends.includes(r.kind)));
  return (await recordsOf(e, run)).at(-1);
}

describe("the onboarding over the composed world (AC4)", () => {
  it("binds the answered argv into the verified task, and the run completes verified and passed", async () => {
    const { e, result, asked } = await onboarded("onboard-verified", "coding", ARGV);
    if (!result.ok) {
      throw new Error(result.error.code);
    }
    expect([asked, result.value.verified]).toEqual([["coding"], true]);
    expect(result.value.contract?.requirements).toHaveLength(1);
    const end = await terminalOf(e, result.value.run);
    expect(end?.payload).toMatchObject({
      kind: "completed",
      verification: { required: true, status: "passed" },
    });
    expect(await argvOf(e, result.value.run)).toEqual(ARGV);
  });

  it.each([
    ["keeps the bound binding's verification", "keep-bound"],
    ["drops the onboarding's binding", "drop-binding"],
  ] as const)("fails a mutant wrapper that %s: the run keeps the world's argv", async (_n, m) => {
    mutant.mode = m;
    try {
      const { e, result } = await onboarded(`onboard-${m}`, "coding", ARGV);
      if (!result.ok) {
        throw new Error(result.error.code);
      }
      await terminalOf(e, result.value.run);
      expect(await argvOf(e, result.value.run)).toEqual([CHECK]);
    } finally {
      mutant.mode = undefined;
    }
  });

  it("presents the conversation definition as unverified, and its run completes not-run", async () => {
    const { e, result, asked, shown } = await onboarded("onboard-conversation", "conversation");
    if (!result.ok) {
      throw new Error(result.error.code);
    }
    expect([asked, shown, result.value.verified]).toEqual([[], ["conversation"], false]);
    const end = await terminalOf(e, result.value.run);
    expect(end?.payload).toMatchObject({
      kind: "completed",
      reason: "answered",
      verification: { required: false, status: "not-run" },
    });
    const kinds = (await recordsOf(e, result.value.run)).map((r) => r.kind);
    expect(kinds.filter((k) => k.startsWith("verify."))).toEqual([]);
  });

  it("refuses a verified start with no argv at [config] before any run, as a value", async () => {
    const { e, result, asked } = await onboarded("onboard-no-argv", "coding");
    expect(asked).toEqual(["coding"]);
    expect(result).toMatchObject({
      ok: false,
      error: { code: "config_invalid", path: ["config"] },
    });
    expect(await listRuns(sessionOf(e))).toEqual({ ok: true, value: [] });
  });
});
