import "./no-network.js";
// T94k.1 deliverable 1 (ADR-320): the kernel's late admission, one optional `KernelAdmission` member the
// kernel awaits once on a fresh run's first turn, after `openTurn` and before the turn's first boundary
// and model step. A refusal ends the run `refused/<cause>` through the kernel's own admission facts,
// the turn closed before the terminal; a throw or an untyped answer ends it
// `refused/enforcement_unavailable`, as the pre-header seam's fault does. A resumed run never calls it.
import { type EventEnvelope, refusal } from "@heniochos/contracts";
import type { RunEnv } from "@heniochos/contracts/harness";
import type { ModelClient, UsageRecord } from "@heniochos/contracts/model";
import { describe, expect, it } from "vitest";
import {
  type KernelAdmission,
  type LateAdmissionAnswer,
  type ResumeBinding,
  createKernel,
} from "../src/index.js";
import {
  CONTEXT,
  DEFINITION,
  RUN,
  SPEC,
  kinds,
  manualTimer,
  rig,
  runKernel,
  scriptedModel,
} from "./support.js";
import { standInResumer } from "./resume-support.js";

/** The admission seam with a late member answering `answer`, keeping the ledger's kinds at each call. */
function late(answer: () => Promise<unknown>) {
  const at: string[][] = [];
  const log: { kinds: () => string[] } = { kinds: () => [] };
  const admission: KernelAdmission = {
    admit: async () => ({ kind: "admitted", probes: [] }),
    late: async () => (at.push(log.kinds()), answer() as Promise<LateAdmissionAnswer>),
  };
  return { at, log, admission };
}
const refusedWith = (cause: "unsupported_requirement" | "budget_insufficient") =>
  late(async () => ({
    kind: "refused",
    cause,
    refusal: refusal(`fixture_${cause}`, `the late admission refuses ${cause}`, ["late", cause]),
  }));
const UNTYPED: readonly (readonly [string, () => Promise<unknown>])[] = [
  ["a throw", () => Promise.reject(new Error("fault"))],
  ["an unknown kind", async () => ({ kind: "maybe" })],
  [
    "a pre-header cause",
    async () => ({ kind: "refused", cause: "denied", refusal: refusal("x", "x") }),
  ],
  ["a refusal with no Refusal", async () => ({ kind: "refused", cause: "budget_insufficient" })],
];

describe("the late admission (AC1; ADR-320)", () => {
  it.each(["budget_insufficient", "unsupported_requirement"] as const)(
    "a refused answer ends the run refused/%s: no model call, the turn closed before the terminal, the refusal's path",
    async (cause) => {
      const a = refusedWith(cause);
      const r = await rig([{ text: "never" }], { admission: a.admission });
      a.log.kinds = () => kinds(r);
      const { exit } = await runKernel(r);
      expect(exit).toMatchObject({
        kind: "ended",
        outcome: { kind: "refused", by: "kernel", reason: cause, cause: "policy" },
        refusal: { code: `fixture_${cause}`, path: ["late", cause] },
      });
      expect(r.model.requests).toHaveLength(0);
      expect(kinds(r)).not.toContain("model.call.requested");
      expect(kinds(r).slice(-2)).toEqual(["ledger.turn.closed", "ledger.run.refused"]);
      // Called once, with the header committed and the first turn opened.
      expect(a.at).toHaveLength(1);
      expect(a.at[0]?.at(-1)).toBe("ledger.turn.opened");
      expect(a.at[0]).toContain("ledger.run.started");
    },
  );

  it("an admitted answer runs the first step; without the member a run is as before", async () => {
    const a = late(async () => ({ kind: "admitted" }));
    const r = await rig([{ text: "done" }], { admission: a.admission });
    a.log.kinds = () => kinds(r);
    expect((await runKernel(r)).exit).toMatchObject({ outcome: { kind: "completed" } });
    expect([a.at.length, r.model.requests.length]).toEqual([1, 1]);
    const bare = await rig([{ text: "done" }], {
      admission: { admit: async () => ({ kind: "admitted", probes: [] }) },
    });
    expect((await runKernel(bare)).exit).toMatchObject({ outcome: { kind: "completed" } });
    expect(kinds(bare)).toEqual(kinds(r));
    expect(bare.model.requests).toHaveLength(1);
  });

  it.each(UNTYPED)(
    "%s ends the run refused/enforcement_unavailable, never admitting",
    async (_name, answer) => {
      const a = late(answer);
      const r = await rig([{ text: "never" }], { admission: a.admission });
      const { exit } = await runKernel(r);
      expect(exit).toMatchObject({
        kind: "ended",
        outcome: { kind: "refused", by: "sandbox", reason: "enforcement_unavailable" },
        refusal: { code: "enforcement_unavailable", path: ["admission", "late"] },
      });
      expect(r.model.requests).toHaveLength(0);
      expect(kinds(r).slice(-2)).toEqual(["ledger.turn.closed", "ledger.run.refused"]);
    },
  );

  it("a resumed run does not call it: only the fresh start did", async () => {
    const a = late(async () => ({ kind: "admitted" }));
    const r = await rig([{ text: "cut" }], { admission: a.admission, timer: manualTimer().timer });
    // The first request never answers, so the process is killed mid-call (resume.test.ts's form).
    const stalled: ModelClient = {
      ...r.model,
      async *stream(request, options, call) {
        for await (const e of r.model.stream(request, options, call)) {
          yield e;
          if (e.type === "start") {
            await new Promise<void>(() => undefined);
          }
        }
      },
    } as ModelClient;
    createKernel(DEFINITION, r.deps).start(SPEC, { ...r.env, model: stalled });
    for (let i = 0; i < 2_000 && kinds(r).at(-1) !== "model.call.requested"; i += 1) {
      await new Promise((x) => setImmediate(x));
    }
    expect([a.at.length, kinds(r).at(-1)]).toEqual([1, "model.call.requested"]);
    r.ledger.kill(RUN);
    const resume: ResumeBinding = {
      resumer: standInResumer(r.ledger),
      recovery: () => ({ placements: [], context: CONTEXT, actions: {} as never }),
      usage: async (e: EventEnvelope) =>
        (
          r.model.recorded[(e.payload as { call: number }).call - 1]?.at(-1) as {
            usage: UsageRecord;
          }
        )?.usage,
    };
    const model = scriptedModel([{ text: "done" }], r.ledger);
    const k = createKernel(DEFINITION, { ...r.deps, resume });
    const exit = await k.resume(RUN, { ...r.env, model } as RunEnv).exit;
    expect(exit).toMatchObject({ outcome: { kind: "completed" } });
    expect(kinds(r)).toContain("ledger.run.resumed");
    expect(a.at).toHaveLength(1);
  });
});
