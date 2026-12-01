import "./no-network.js";
// T90 D1 (REQ-DX-146; SD-145): `createKernelFromAssembly` over a stand-in of `contracts`' `Assembly`.
// The kernel reads only its own slots; every other part's object arrives in its deps; the assembly
// must be the binding's plan's; and the completion gate's composition can pass its factory, add its
// producers and take the run's writer (D-T87a-6, D-T89-5).
import { RefusedError } from "@heniochos/contracts";
import {
  SLOT_CATALOGUE,
  SLOT_KEYS,
  type Assembly,
  type SlotKey,
} from "@heniochos/contracts/compose";
import type { CompletionDecision, CompletionGate } from "@heniochos/contracts/harness";
import type { ProducerRef } from "@heniochos/contracts";
import type { RunWriter } from "@heniochos/contracts/run";
import { describe, expect, it } from "vitest";
import {
  type AssemblyDeps,
  type CompletionFactory,
  KERNEL_PRODUCERS,
  createKernelFromAssembly,
  headerProducers,
} from "../src/index.js";
import { DEFINITION, type Rig, SPEC, okOutcome, plane, rig, step, strategy } from "./support.js";

const KERNEL_SLOTS: readonly SlotKey[] = [
  SLOT_KEYS.controlStrategy,
  SLOT_KEYS.prepareRequest,
  SLOT_KEYS.finishTurn,
  SLOT_KEYS.retry,
  SLOT_KEYS.observeOutcome,
];
/** An assembly of `fills` for `planDigest`, recording every slot it is asked for. */
function assemblyOf(
  fills: Partial<Record<SlotKey, unknown>>,
  planDigest = DEFINITION.plan.planDigest,
) {
  const read: SlotKey[] = [];
  const many = (key: SlotKey) => SLOT_CATALOGUE.find((s) => s.key === key)?.cardinality.max !== 1;
  const assembly: Assembly = {
    planDigest,
    slot: <C>(key: SlotKey) => {
      read.push(key);
      const v = fills[key];
      return (many(key) ? ((v as C[] | undefined) ?? []) : v) as C;
    },
    chain:
      <I, O>(key: SlotKey) =>
      async (input: I) => (read.push(key), input as unknown as O),
    stop: async () => undefined,
  };
  return { assembly, read };
}
const depsOf = (r: Rig, over: Partial<AssemblyDeps> = {}): AssemblyDeps => {
  const { strategy: _s, seams: _seams, ...rest } = r.deps;
  return { ...rest, definition: DEFINITION, ...over };
};
const drive = async (r: Rig, a: Assembly, over: Partial<AssemblyDeps> = {}) =>
  createKernelFromAssembly(DEFINITION.plan, a, depsOf(r, over)).start(SPEC, r.env).exit;

describe("createKernelFromAssembly (T90 D1; REQ-DX-146)", () => {
  it("drives a run from the kernel's own slots alone: its strategy, its three decisions and its observers in plan order", async () => {
    const seen: string[] = [];
    const r = await rig([{ error: "overloaded" }, { calls: ["read"] }, { text: "done" }], {
      tools: plane((tool) => okOutcome(tool, "fixture")),
    });
    const s = strategy((o) => {
      if (o.last?.stop === "end_turn") {
        return { kind: "yield_turn" } as never;
      }
      return o.last?.stop === "tool_use" ? ({ kind: "dispatch", calls: [1] } as never) : step();
    });
    const { assembly, read } = assemblyOf({
      [SLOT_KEYS.controlStrategy]: s,
      [SLOT_KEYS.prepareRequest]: (q: { model: object }) => (
        seen.push("prepare"),
        { replace: { ...q, model: { ...q.model, model: "chained-model" } } }
      ),
      [SLOT_KEYS.finishTurn]: () => (seen.push("finish"), "end"),
      [SLOT_KEYS.retry]: () => (seen.push("retry"), { kind: "retry", delayMs: 0 }),
      [SLOT_KEYS.observeOutcome]: [
        (o: { kind: string }) => void seen.push(`first:${o.kind}`),
        (o: { kind: string }) => void seen.push(`second:${o.kind}`),
      ],
    });
    const exit = await drive(r, assembly);
    expect(exit).toMatchObject({ kind: "ended", outcome: { kind: "completed" } });
    expect(s.decided.map((d) => d.kind)).toEqual([
      "model_step",
      "dispatch",
      "model_step",
      "yield_turn",
    ]);
    expect(r.model.requests.every((q) => q.model.model === "chained-model")).toBe(true);
    expect(seen).toEqual([
      "prepare",
      "retry",
      "prepare",
      "first:ok",
      "second:ok",
      "prepare",
      "finish",
    ]);
    expect([...new Set(read)].sort()).toEqual([...KERNEL_SLOTS].sort());
  });

  it("keeps the kernel's default for every unfilled decision and observer", async () => {
    const r = await rig([{ text: "done" }]);
    const { assembly } = assemblyOf({ [SLOT_KEYS.controlStrategy]: r.strategy });
    expect(await drive(r, assembly)).toMatchObject({ outcome: { kind: "completed" } });
  });

  it("refuses an assembly of another plan, digest_mismatch, and one with no strategy filler, seam_missing", async () => {
    const r = await rig([]);
    const refused = (a: Assembly) => {
      try {
        createKernelFromAssembly(DEFINITION.plan, a, depsOf(r));
      } catch (e) {
        return e instanceof RefusedError ? e.refusal : e;
      }
      return undefined;
    };
    const other = assemblyOf(
      { [SLOT_KEYS.controlStrategy]: strategy() },
      `sha256:${"9".repeat(64)}`,
    );
    expect(refused(other.assembly)).toMatchObject({
      code: "digest_mismatch",
      path: ["assembly", "planDigest"],
    });
    expect(refused(assemblyOf({}).assembly)).toMatchObject({
      code: "seam_missing",
      path: ["deps", "strategy"],
    });
    // A filler that is not the bound strategy fails the strategy binding at admission, as createKernel's does.
    const wrong = assemblyOf({ [SLOT_KEYS.controlStrategy]: { ...strategy(), version: "9.9.9" } });
    expect(await drive(r, wrong.assembly)).toMatchObject({ outcome: { kind: "refused" } });
  });

  it("adds the composition's producers to the header once each, and hands the run's writer over after the header commits (D-T87a-6)", async () => {
    const r = await rig([{ text: "done" }]);
    const opened: { writer: RunWriter; headers: number }[] = [];
    const given: (readonly ProducerRef[])[] = [];
    const ledger = {
      ...r.ledger,
      createRun: (async (header, producers, ...rest) => (
        given.push(producers),
        r.ledger.createRun(header, producers, ...rest)
      )) as Rig["ledger"]["createRun"],
    };
    const { assembly } = assemblyOf({ [SLOT_KEYS.controlStrategy]: r.strategy });
    const exit = await drive(r, assembly, {
      ledger,
      producers: [{ part: "effects" }, { part: "kernel" }],
      opened: (writer) => void opened.push({ writer, headers: r.ledger.log.length }),
    });
    expect(exit).toMatchObject({ outcome: { kind: "completed" } });
    expect(given).toEqual([[...KERNEL_PRODUCERS, { part: "effects" }]]);
    expect(opened).toHaveLength(1);
    expect(opened[0]?.writer.run.run).toBe(r.ledger.headers[0]?.run);
    expect(opened[0]?.headers).toBeGreaterThan(0);
    // A hook that throws is its own fault: the committed header stands and the run goes on.
    const again = await rig([{ text: "done" }]);
    const throwing = assemblyOf({ [SLOT_KEYS.controlStrategy]: again.strategy });
    expect(
      await drive(again, throwing.assembly, {
        opened: () => {
          throw new Error("the hook failed");
        },
      }),
    ).toMatchObject({ outcome: { kind: "completed" } });
  });

  it("places a composition producer naming an instance before the kernel's part-only producer of its part, keeping every other order (T94c; REQ-RUN-216)", async () => {
    const r = await rig([{ text: "done" }]);
    const given: (readonly ProducerRef[])[] = [];
    const ledger = {
      ...r.ledger,
      createRun: (async (header, producers, ...rest) => (
        given.push(producers),
        r.ledger.createRun(header, producers, ...rest)
      )) as Rig["ledger"]["createRun"],
    };
    const tests = { part: "verify", instance: "inst-tests", version: "0.4.0" } as ProducerRef;
    const compact = { part: "context", instance: "inst-compact", version: "0.6.0" } as ProducerRef;
    const { assembly } = assemblyOf({ [SLOT_KEYS.controlStrategy]: r.strategy });
    const exit = await drive(r, assembly, {
      ledger,
      producers: [{ part: "effects" }, tests, { part: "kernel" }, compact],
    });
    expect(exit).toMatchObject({ outcome: { kind: "completed" } });
    const at = KERNEL_PRODUCERS.findIndex((p) => p.part === "verify");
    // The ledger takes the first producer of a kind's owning part, so `verify`'s verdicts carry the instance.
    expect(given).toEqual([
      [
        ...KERNEL_PRODUCERS.slice(0, at),
        tests,
        ...KERNEL_PRODUCERS.slice(at),
        { part: "effects" },
        compact,
      ],
    ]);
  });

  it("orders a header's producers by the one exported rule, which the binder's createRun uses (T94f; ADR-307)", async () => {
    const r = await rig([{ text: "done" }]);
    const given: (readonly ProducerRef[])[] = [];
    const ledger = {
      ...r.ledger,
      createRun: (async (header, producers, ...rest) => (
        given.push(producers),
        r.ledger.createRun(header, producers, ...rest)
      )) as Rig["ledger"]["createRun"],
    };
    const tests = { part: "verify", instance: "inst-tests", version: "0.4.0" } as ProducerRef;
    const extra = [{ part: "effects" }, tests, { part: "kernel" }, { part: "tools" }];
    const { assembly } = assemblyOf({ [SLOT_KEYS.controlStrategy]: r.strategy });
    await drive(r, assembly, { ledger, producers: extra });
    // A resume, which never calls createRun, takes its takeover's producers from the same export.
    expect(given).toEqual([headerProducers(KERNEL_PRODUCERS, extra)]);
    expect(headerProducers(KERNEL_PRODUCERS, [])).toEqual([...KERNEL_PRODUCERS]);
    expect(headerProducers([{ part: "verify" }], [{ part: "effects" }, tests])).toEqual([
      tests,
      { part: "verify" },
      { part: "effects" },
    ]);
  });

  it("passes the composition's completion factory through: every finish passes its gate (D-T89-5)", async () => {
    const r = await rig([{ text: "done" }]);
    const built: string[] = [];
    const factory: CompletionFactory = (run, seams) => {
      built.push(run.run);
      const gate: CompletionGate = {
        required: false,
        async beforeFinish(candidate) {
          const head = await seams.head();
          const H = (c: string) => `sha256:${c.repeat(64)}` as const;
          return {
            kind: "allow",
            verification: { required: false, status: "not-run" },
            token: { run: candidate.run, task: H("1"), head, snapshot: H("2"), digest: H("3") },
            feedback: [],
            drafts: [],
          } as unknown as CompletionDecision;
        },
        admit: async (token) => ({ ok: true, value: token }),
      };
      return gate;
    };
    const { assembly } = assemblyOf({ [SLOT_KEYS.controlStrategy]: r.strategy });
    expect(await drive(r, assembly, { completion: factory })).toMatchObject({
      outcome: { kind: "completed", verification: { required: false, status: "not-run" } },
    });
    expect(built).toEqual([r.ledger.headers[0]?.run]);
  });
});
