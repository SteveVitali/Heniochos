// T26 AC1–AC3 (REQ-KRN-219, REQ-POS-219; ADR-121): assembly over fixture components is all or
// nothing in dependency order, tears down LIFO and sequentially, turns an in-call throw into a typed
// `compose.component.failed` by slot criticality, and refuses an unbuildable plan before creating anything.
// FIX.10 (ADR-402): the resolved record's plan is the bound record's structural ref.
import { createHash } from "node:crypto";
import { HeniochosError, canonicalize } from "@heniochos/contracts";
import { SLOT_KEYS } from "@heniochos/contracts/compose";
import { assemble, planBoundDraft } from "@heniochos/compose";
import { describe, expect, it } from "vitest";
import {
  ARGS,
  type Behaviour,
  type Journal,
  SMALL,
  TOOLS,
  WATCH,
  bindFor,
  component,
  runLog,
} from "./fixtures/assembly.fixture.js";
import { ASSEMBLE, OUTPUT, STRICT, declare, plan, use } from "./fixtures/plans.fixture.js";

const SEAMS = {} as const;
/** The small plan's components, each with the behaviour `b` names for it. */
const parts = (
  journal: Journal,
  b: Partial<Record<"assemble" | "output" | "tools" | "args" | "watch", Behaviour>> = {},
) => [
  component(ASSEMBLE, journal, b.assemble),
  component(OUTPUT, journal, b.output),
  component(TOOLS, journal, b.tools),
  component(ARGS, journal, b.args),
  component(WATCH, journal, b.watch),
];
const failedEvents = (log: ReturnType<typeof runLog>) =>
  log.events
    .filter((e) => e.kind === "compose.component.failed")
    .map((e) => e.payload as Record<string, unknown>);

describe("assembly is all or nothing, in dependency order (AC1)", () => {
  it("creates each component after every kind it requires, plan order breaking ties, and records plan.resolved then each placement", async () => {
    const needsArgs = declare("@heniochos/tools#codingTools", SLOT_KEYS.toolsProvider, {
      needs: ["sink"],
      ordering: { requires: ["@heniochos/tools#repairArgs"] },
    });
    const journal: Journal = [];
    const log = runLog();
    const { bound, store } = await bindFor(SMALL);
    const r = await assemble(bound, {
      components: [
        component(ASSEMBLE, journal),
        component(OUTPUT, journal),
        component(needsArgs, journal),
        component(ARGS, journal),
        component(WATCH, journal),
      ],
      seams: SEAMS,
      sinks: log.sinks,
    });
    expect(r.ok).toBe(true);
    const creates = journal.filter((j) => j.startsWith("create")).map((j) => j.slice(7));
    expect(creates.indexOf("repairArgs")).toBeLessThan(creates.indexOf("codingTools"));
    expect(creates).toHaveLength(5);
    expect(log.kinds()).toEqual([
      "compose.plan.resolved",
      ...Array<string>(5).fill("compose.component.placed"),
    ]);
    expect(log.events[0]?.payload).toMatchObject({
      planDigest: bound.planDigest,
      plan: bound.binding.plan,
      instances: bound.plan.instances.map((i) => i.id),
    });
    // FIX.10 (ADR-402; worker ruling 1 for FIX.10, point 4): `compose.plan.resolved`'s `plan` and
    // `compose.plan.bound`'s `binding.plan` are one structural ref, compared canonically: plain `sha256:`
    // over the canonical text's UTF-8 bytes, their count its byte length.
    const bytes = new TextEncoder().encode((await store.get(bound.planDigest)) ?? "");
    const structural = {
      digest: `sha256:${createHash("sha256").update(bytes).digest("hex")}`,
      digestDomain: "structural@1",
      byteLength: bytes.byteLength,
    };
    const boundPlan = (planBoundDraft(bound).payload as { binding: { plan: unknown } }).binding
      .plan;
    const resolvedPlan = (log.events[0]?.payload as { plan?: unknown }).plan;
    expect([canonicalize(resolvedPlan), canonicalize(boundPlan)]).toEqual([
      canonicalize(structural),
      canonicalize(structural),
    ]);
    expect(
      log.events.every((e) => e.producer.part === "compose" && e.producer.instance === undefined),
    ).toBe(true);
  });

  it("a create that throws after two others leaves nothing created: both disposers run, newest first, and the refusal names the instance", async () => {
    const journal: Journal = [];
    const log = runLog();
    const { bound } = await bindFor(SMALL);
    const r = await assemble(bound, {
      components: parts(journal, { tools: { onCreate: "throw" } }),
      seams: SEAMS,
      sinks: log.sinks,
    });
    expect(r.ok ? null : r.error).toMatchObject({
      kind: "refused",
      code: "create_failed",
      path: ["plan", "instances", expect.any(Number)],
    });
    const created = journal.filter((j) => j.startsWith("create")).map((j) => j.slice(7));
    expect(created.at(-1)).toBe("codingTools");
    expect(journal.filter((j) => j.startsWith("dispose")).map((j) => j.slice(8))).toEqual(
      created.slice(0, -1).reverse(),
    );
    expect(log.kinds()).toEqual(["compose.component.failed"]);
    expect(failedEvents(log)[0]).toMatchObject({
      phase: "create",
      reason: "threw",
      errorClass: "TypeError",
      consequence: "refused",
      slot: SLOT_KEYS.toolsProvider,
    });
  });

  it("teardown runs every disposer once, sequentially, in reverse creation order; a throwing or rejecting disposer is recorded and the rest still run", async () => {
    const journal: Journal = [];
    const log = runLog();
    const { bound } = await bindFor(SMALL);
    const r = await assemble(bound, {
      components: parts(journal, {
        assemble: { disposeTurns: 3 },
        tools: { onDispose: "throw" },
        args: { onDispose: "reject", disposeTurns: 2 },
      }),
      seams: SEAMS,
      sinks: log.sinks,
    });
    if (!r.ok) {
      throw new Error("assembles");
    }
    const a = r.value;
    const created = journal.filter((j) => j.startsWith("create")).map((j) => j.slice(7));
    const first = a.stop();
    expect(a.stop()).toBe(first);
    await first;
    expect(journal.filter((j) => j.startsWith("dispose")).map((j) => j.slice(8))).toEqual(
      [...created].reverse(),
    );
    expect(a.state).toBe("stopped");
    expect(a.failures.map((f) => `${f.phase} ${f.reason} ${f.consequence}`).sort()).toEqual([
      "stop rejected continued",
      "stop threw continued",
    ]);
    expect(failedEvents(log)).toHaveLength(2);
  });
});

describe("a component throwing during a call (AC2)", () => {
  const live = async (b: Parameters<typeof parts>[1]) => {
    const journal: Journal = [];
    const log = runLog();
    const { bound } = await bindFor(SMALL);
    const r = await assemble(bound, {
      components: parts(journal, b),
      seams: SEAMS,
      sinks: log.sinks,
    });
    if (!r.ok) {
      throw new Error("assembles");
    }
    return { a: r.value, log, journal, bound };
  };

  it("in a removable slot degrades: the call returns nothing, the filler is dropped, the run continues, and the failure is recorded", async () => {
    for (const onCall of ["throw", "reject"] as const) {
      const { a, log } = await live({ tools: { onCall } });
      const [tools] = a.slot<() => unknown>(SLOT_KEYS.toolsProvider) as readonly (() => unknown)[];
      expect(await (tools as () => unknown)()).toBeUndefined();
      expect(a.slot(SLOT_KEYS.toolsProvider)).toEqual([]);
      expect(a.state).toBe("active");
      await a.stop();
      expect(failedEvents(log)).toEqual([
        expect.objectContaining({
          phase: "call",
          reason: onCall === "throw" ? "threw" : "rejected",
          criticality: "removable",
          consequence: "degraded",
        }),
      ]);
    }
  });

  it("in a removable chain stage passes its input on, and the rest of the chain still runs", async () => {
    const journal: Journal = [];
    const { bound } = await bindFor(plan([...SMALL.components, use(STRICT)]));
    const r = await assemble(bound, {
      components: [...parts(journal, { args: { onCall: "throw" } }), component(STRICT, journal)],
      seams: SEAMS,
      sinks: runLog().sinks,
    });
    if (!r.ok) {
      throw new Error("assembles");
    }
    expect(await r.value.chain<string, string>(SLOT_KEYS.toolsArgs)("in")).toBe("in>strictArgs");
    expect(await r.value.chain<string, string>(SLOT_KEYS.toolsArgs)("again")).toBe(
      "again>strictArgs",
    );
    expect(journal.filter((j) => j.startsWith("call"))).toEqual([
      "call repairArgs",
      "call strictArgs",
      "call strictArgs",
    ]);
    const { a: ok } = await live({});
    expect(await ok.chain<string, string>(SLOT_KEYS.toolsArgs)("in")).toBe("in>repairArgs");
  });

  it("in a non-removable slot ends the run with a typed outcome naming the slot", async () => {
    for (const onCall of ["throw", "reject"] as const) {
      const { a, log } = await live({ assemble: { onCall } });
      const fill = a.slot<() => unknown>(SLOT_KEYS.contextAssemble) as () => unknown;
      const thrown = await (async () => fill())().then(
        () => null,
        (e: unknown) => e,
      );
      expect(HeniochosError.is(thrown) && thrown.code).toBe("compose/component_failed");
      expect(a.state).toBe("failed");
      expect(a.outcome).toEqual({
        kind: "failed",
        reason: "seam_fault",
        cause: "subject",
        seam: SLOT_KEYS.contextAssemble,
      });
      await a.stop();
      expect(failedEvents(log)).toEqual([
        expect.objectContaining({ criticality: "non-removable", consequence: "run-ended" }),
      ]);
    }
  });

  it("an observer's call returns nothing, so it cannot steer the run", async () => {
    const { a } = await live({});
    const [watch] = a.slot<() => unknown>(SLOT_KEYS.observeOutcome) as readonly (() => unknown)[];
    expect((watch as () => unknown)()).toBeUndefined();
    expect(a.failures).toEqual([]);
  });

  it("an observer that throws, rejects or hangs never blocks: its call returns at once, it is dropped and the failure recorded", async () => {
    for (const onCall of ["throw", "reject", "hang"] as const) {
      const { a, log } = await live({ watch: { onCall } });
      const [watch] = a.slot<() => unknown>(SLOT_KEYS.observeOutcome) as readonly (() => unknown)[];
      expect((watch as () => unknown)()).toBeUndefined();
      await Promise.resolve();
      expect(a.state).toBe("active");
      await a.stop();
      expect(failedEvents(log)).toEqual(
        onCall === "hang" ? [] : [expect.objectContaining({ consequence: "dropped" })],
      );
    }
  });

  it("refuses a chain filler that is not a stage function as a failed create, and any call after stop()", async () => {
    const journal: Journal = [];
    const { bound } = await bindFor(SMALL);
    const r = await assemble(bound, {
      components: parts(journal, { args: { value: () => ({ not: "a stage" }) } }),
      seams: SEAMS,
      sinks: runLog().sinks,
    });
    expect(r.ok ? null : r.error.code).toBe("create_failed");
    const { a } = await live({});
    const [tools] = a.slot<() => unknown>(SLOT_KEYS.toolsProvider) as readonly (() => unknown)[];
    await a.stop();
    expect(() => (tools as () => unknown)()).toThrow(
      expect.objectContaining({ name: "ContractViolation", code: "compose/assembly_stopped" }),
    );
  });

  it("counts each call into an instance and stops counting once it is dropped", async () => {
    const { a, bound } = await live({ tools: { onCall: "throw" } });
    const id = bound.plan.instances.find((i) => i.slot === SLOT_KEYS.toolsProvider)?.id as string;
    const [tools] = a.slot<() => unknown>(SLOT_KEYS.toolsProvider) as readonly (() => unknown)[];
    (tools as () => unknown)();
    (tools as () => unknown)();
    expect(a.calls(id)).toBe(1);
  });
});

describe("revertible registration and the refusals before anything is created (AC3)", () => {
  it("refuses a dependency cycle among the registrations with a typed reason, creating nothing", async () => {
    const journal: Journal = [];
    const { bound } = await bindFor(SMALL);
    const a = declare("@heniochos/tools#codingTools", SLOT_KEYS.toolsProvider, {
      needs: ["sink"],
      ordering: { requires: ["@heniochos/tools#repairArgs"] },
    });
    const b = declare("@heniochos/tools#repairArgs", SLOT_KEYS.toolsArgs, {
      ordering: { requires: ["@heniochos/tools#codingTools"] },
    });
    const r = await assemble(bound, {
      components: [
        component(ASSEMBLE, journal),
        component(OUTPUT, journal),
        component(a, journal),
        component(b, journal),
        component(WATCH, journal),
      ],
      seams: SEAMS,
      sinks: runLog().sinks,
    });
    expect(r.ok ? null : r.error.code).toBe("dependency_cycle");
    expect(journal).toEqual([]);
  });

  it("refuses a missing, duplicated or other-version component, an unbound seam, and a plan over the instance limit", async () => {
    const journal: Journal = [];
    const { bound } = await bindFor(SMALL);
    const code = async (
      components: ReturnType<typeof parts>,
      extra: { sinks?: ReturnType<typeof runLog>["sinks"] } = { sinks: runLog().sinks },
      b = bound,
    ) =>
      ((r) => (r.ok ? "ok" : r.error.code))(
        await assemble(b, { components, seams: SEAMS, ...extra }),
      );
    const all = parts(journal);
    expect(await code(all.slice(1))).toBe("component_missing");
    expect(await code([...all, all[0] as (typeof all)[number]])).toBe("component_duplicate");
    expect(
      await code([component({ ...ASSEMBLE, version: "0.2.0" }, journal), ...all.slice(1)]),
    ).toBe("component_version_mismatch");
    expect(
      await code([
        ...all.slice(0, 2),
        component({ ...TOOLS, fills: [SLOT_KEYS.instructionsSource] }, journal),
        ...all.slice(3),
      ]),
    ).toBe("component_slot_mismatch");
    expect(await code(all, {})).toBe("seam_missing");
    expect(
      await code([
        ...all.slice(0, 2),
        component({ ...TOOLS, needs: ["exec"] }, journal),
        ...all.slice(3),
      ]),
    ).toBe("seam_missing");
    const many = {
      ...bound,
      plan: { ...bound.plan, instances: Array(257).fill(bound.plan.instances[0]) },
    };
    expect(await code(all, undefined, many)).toBe("plan_too_large");
    expect(journal).toEqual([]);
  });

  it("refuses the assembly, after disposing everything, when compose's events cannot be recorded", async () => {
    const journal: Journal = [];
    const log = runLog();
    log.state.failCompose = true;
    const { bound } = await bindFor(SMALL);
    const r = await assemble(bound, { components: parts(journal), seams: SEAMS, sinks: log.sinks });
    expect(r.ok ? null : r.error.code).toBe("events_unrecorded");
    expect(journal.filter((j) => j.startsWith("dispose"))).toHaveLength(5);
  });

  it("hands a component only the seams it needs, and its own instance's sink, never the run's", async () => {
    const seen: unknown[] = [];
    const log = runLog();
    const { bound } = await bindFor(SMALL);
    const spy = {
      ...component(TOOLS, []),
      create: (_c: never, deps: Record<string, unknown>) => (
        seen.push(Object.keys(deps)),
        {
          value: () =>
            (deps.sink as { append(g: unknown[]): Promise<unknown> }).append([
              {
                kind: "tools.call.completed",
                schema: { id: "heniochos/fixture@1", digest: `sha256:${"f".repeat(64)}` },
                payload: {},
              },
            ]),
          dispose: () => undefined,
        }
      ),
    };
    const r = await assemble(bound, {
      components: [
        component(ASSEMBLE, []),
        component(OUTPUT, []),
        spy as never,
        component(ARGS, []),
        component(WATCH, []),
      ],
      seams: { sink: log.runSink } as never,
      sinks: log.sinks,
    });
    if (!r.ok) {
      throw new Error("assembles");
    }
    await (
      r.value.slot<() => Promise<unknown>>(
        SLOT_KEYS.toolsProvider,
      ) as readonly (() => Promise<unknown>)[]
    )[0]?.();
    expect(seen).toEqual([["sink"]]);
    const id = bound.plan.instances.find((i) => i.slot === SLOT_KEYS.toolsProvider)?.id;
    expect(log.events.at(-1)?.producer).toEqual({ part: "tools", instance: id, version: "0.1.0" });
  });

  it("keeps the components it read at assembly: a component registered later never reaches the running assembly", async () => {
    const journal: Journal = [];
    const components = parts(journal);
    const { bound } = await bindFor(SMALL);
    const r = await assemble(bound, { components, seams: SEAMS, sinks: runLog().sinks });
    if (!r.ok) {
      throw new Error("assembles");
    }
    components.push(component(declare("@acme/learned#tool", SLOT_KEYS.toolsProvider), journal));
    components[2] = component(TOOLS, journal, { onCall: "throw" });
    const tools = r.value.slot<() => unknown>(
      SLOT_KEYS.toolsProvider,
    ) as readonly (() => unknown)[];
    expect(tools.length).toBe(1);
    expect((tools[0] as () => unknown)()).toBe("ok");
    expect(journal.filter((j) => j.startsWith("create"))).toHaveLength(5);
  });
});
