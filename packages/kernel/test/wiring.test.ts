import "./no-network.js";
// The kernel's authority and sandbox seams (T64a; ADR-221, ADR-222), over T51's stand-ins, testkit's
// seam fakes (its probe fake is HOST-03a's seam) and its stand-in authority with AUTHORIZATION_VECTORS.
// Each composed half (the kernel with `authority`, the macOS backend and a real store) is T94's
// (D-T64a-1); these are the kernel halves, at fixture layer.
import { readFileSync, readdirSync } from "node:fs";
import ts from "typescript";
import { type Refusal, check, refusal } from "@heniochos/contracts";
import {
  GRANTS_BOUND_LIMITS,
  type CapabilityRequirement,
  type DecisionContext,
  type DecisionPoint,
  type ProposedEffect,
  type SandboxProfile,
} from "@heniochos/contracts/authority";
import type {
  ExecHandle,
  ExecRequest,
  ExecResult,
  HolderGeneration,
} from "@heniochos/contracts/compute";
import type { RunEnv } from "@heniochos/contracts/harness";
import {
  BUDGET_DIMENSIONS,
  BUDGET_METERS,
  type EventDraft,
  type EventSink,
} from "@heniochos/contracts/run";
import {
  AUTHORIZATION_VECTORS,
  createFakeDecisionPoint,
  createFakeExec,
  createFakeProbe,
  createStandInAuthority,
  seededRandom,
} from "@heniochos/testkit";
import { type ToolDefinition, createToolRegistry } from "@heniochos/tools";
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  type AdmissionAnswer,
  type AdmissionRequest,
  HANDLING,
  type KernelAdmission,
  type KernelDeps,
  type Materialize,
  type ToolPlane,
  budgetExtension,
  createKernel,
} from "../src/index.js";
import {
  CONTEXT,
  DEFINITION,
  GRANTS,
  READ,
  RUN,
  SPEC,
  committedSchema,
  kinds,
  okOutcome,
  payloadsOf,
  plane,
  rig,
  runKernel,
  strategy,
  withBudget,
} from "./support.js";

const H = (c: string) => `sha256:${c.repeat(64)}` as const;
const FENCE = { holder: "h-1", generation: 1 } as HolderGeneration;
const REQUEST = (): ExecRequest =>
  ({
    fence: FENCE,
    stop: "cooperative",
    environment: { exposures: [], allowlist: { PATH: "/bin" } },
    timeoutMs: 1_000,
    writeSet: "none",
  }) as ExecRequest;
const PROFILE = { fs: { forbid: [] } } as unknown as SandboxProfile;
const HEADER = ["ledger.run.created", "compose.plan.bound", "kernel.strategy.bound"];
const execStrategy = () => Object.assign(strategy(), { requires: { tools: "exec" } });

/** testkit's emulated workspace, every completion taking `ms`; `seen` keeps each request that reached it. */
function sandboxStandIn(ms = 0, throws = false) {
  const fake = createFakeExec({ placement: "p-1", fence: FENCE }, { random: seededRandom(1) });
  const seen: ExecRequest[] = [];
  const handle: ExecHandle = {
    ...fake,
    async exec(command, request, options) {
      if (throws) {
        throw new Error("backend lost");
      }
      seen.push(request);
      const r = await fake.exec(command, request, options);
      return r.kind === "completed" ? { ...r, completion: { ...r.completion, ms } } : r;
    },
  };
  return { handle, seen };
}
/** A plane whose every call runs `commands` commands through its permit's handle, keeping each result. */
const commanding = (commands = 1, results: ExecResult[] = []) =>
  plane(async (tool, permit) => {
    for (let i = 0; i < commands; i += 1) {
      results.push(
        await (permit.exec as ExecHandle).exec({ kind: "argv", argv: ["echo", tool] }, REQUEST()),
      );
    }
    return okOutcome(tool);
  });
/** The admission seam over testkit's probe fake: one probe per run, then the grants to record. */
function admitting(
  level: "full" | "partial" | "none",
  grantsBound: typeof GRANTS | undefined = GRANTS,
) {
  const probe = createFakeProbe({ level });
  const requests: AdmissionRequest[] = [];
  const recorded: unknown[] = [];
  const admission: KernelAdmission = {
    async admit(q) {
      requests.push(q);
      return {
        kind: "admitted",
        probes: [await probe.probe(PROFILE)],
        ...(grantsBound ? { grantsBound } : {}),
      };
    },
    recorded: (_run, o) => void recorded.push(o),
  };
  return { probe, requests, recorded, admission };
}
/** The run's decision point, keeping each effect and context it is asked about. */
function spying(point: DecisionPoint) {
  const asked: [ProposedEffect, DecisionContext][] = [];
  return {
    asked,
    point: {
      ...point,
      decide: (e: ProposedEffect, c: DecisionContext) => (asked.push([e, c]), point.decide(e, c)),
    } as DecisionPoint,
  };
}
const failedBy = (reason: string, cause: string, errorClass?: string) => ({
  kind: "ended",
  outcome: { kind: "failed", reason, cause, ...(errorClass ? { errorClass } : {}) },
});

describe("admission through the injected seam (AC1; REQ-KRN-126, REQ-POS-221; HOST-03a; D-T49-4)", () => {
  it("refuses a command-requiring run whose probe reports none: refused/enforcement_unavailable, no model call, no command, no grants bound", async () => {
    const sandbox = sandboxStandIn();
    const a = admitting("none");
    const r = await rig([{ calls: ["read"] }], {
      strategy: execStrategy(),
      tools: commanding(),
      admission: a.admission,
    });
    const { exit } = await runKernel(r, DEFINITION, { ...r.env, exec: sandbox.handle });
    expect(exit).toMatchObject({
      kind: "ended",
      outcome: {
        kind: "refused",
        by: "sandbox",
        reason: "enforcement_unavailable",
        cause: "infrastructure",
      },
      refusal: { code: "enforcement_unavailable", path: ["admission", "probes", 0] },
    });
    expect(kinds(r)).toEqual([...HEADER, "ledger.run.refused"]);
    expect([r.model.requests.length, sandbox.seen.length, a.probe.probed.length]).toEqual([
      0, 0, 1,
    ]);
    expect(a.recorded).toEqual([
      { ok: false, error: expect.objectContaining({ code: "enforcement_unavailable" }) as unknown },
    ]);
  });

  it("refuses one with no admission seam bound, and admits under a full or partial probe, recording the grants in the header under authority", async () => {
    const bare = await rig([{ text: "never" }], { strategy: execStrategy(), tools: commanding() });
    expect(
      (await runKernel(bare, DEFINITION, { ...bare.env, exec: sandboxStandIn().handle })).exit,
    ).toMatchObject({
      outcome: { reason: "enforcement_unavailable" },
      refusal: { path: ["admission", "probes"] },
    });
    for (const level of ["full", "partial"] as const) {
      const a = admitting(level);
      const r = await rig([{ text: "done" }], {
        strategy: execStrategy(),
        tools: commanding(),
        admission: a.admission,
      });
      expect(
        (await runKernel(r, DEFINITION, { ...r.env, exec: sandboxStandIn().handle })).exit,
        level,
      ).toMatchObject({ outcome: { kind: "completed" } });
      expect(kinds(r).slice(0, 5)).toEqual([
        "ledger.run.created",
        "compose.plan.bound",
        "authority.grants.bound",
        "kernel.strategy.bound",
        "ledger.run.started",
      ]);
      expect(r.ledger.log[2]).toMatchObject({ producer: "authority", payload: GRANTS.payload });
      expect(a.recorded).toEqual([
        {
          ok: true,
          value: {
            stream: { kind: "run", ref: RUN },
            seq: 3,
            hash: expect.stringMatching(/^sha256:/u) as unknown,
          },
        },
      ]);
    }
  });

  it.each(Object.entries(GRANTS_BOUND_LIMITS))(
    "refuses grants past %s's bound of %i in the header, with no authority.grants.bound committed",
    async (member, max) => {
      const over = {
        ...GRANTS,
        payload: { ...GRANTS.payload, [member]: Array.from({ length: max + 1 }, () => H("8")) },
      } as typeof GRANTS;
      const a = admitting("full", over);
      const r = await rig([{ text: "never" }], { admission: a.admission });
      const { exit } = await runKernel(r);
      expect(exit).toMatchObject({
        outcome: { kind: "refused", by: "kernel", reason: "definition_invalid" },
        refusal: { code: "bounds_exceeded", path: ["grantsBound", member] },
      });
      expect(kinds(r)).toEqual([...HEADER, "ledger.run.refused"]);
      expect(a.recorded).toEqual([
        { ok: false, error: expect.objectContaining({ code: "bounds_exceeded" }) as unknown },
      ]);
    },
  );

  it("maps authority's refusal to its K1 reason, and a failing seam fails closed", async () => {
    for (const [cause, expected] of [
      ["denied", { by: "authority", reason: "denied" }],
      ["enforcement_unavailable", { by: "sandbox", reason: "enforcement_unavailable" }],
      ["unsupported_requirement", { by: "kernel", reason: "unsupported_requirement" }],
    ] as const) {
      const r = await rig([{ text: "never" }], {
        admission: {
          admit: async () => ({
            kind: "refused",
            cause,
            refusal: refusal("fixture_refused", cause),
          }),
        },
      });
      expect((await runKernel(r)).exit, cause).toMatchObject({
        outcome: { kind: "refused", ...expected },
        refusal: { code: "fixture_refused" },
      });
    }
    const r = await rig([{ text: "never" }], {
      admission: { admit: async () => Promise.reject(new Error("fault")) },
    });
    expect((await runKernel(r)).exit).toMatchObject({
      outcome: { reason: "enforcement_unavailable" },
      refusal: { path: ["admission"] },
    });
  });

  it("a declared component dependency grants nothing: the call it names still goes to the decision point, which denies it", async () => {
    const sandbox = sandboxStandIn();
    const point = spying(createFakeDecisionPoint({ permit: [] }));
    const tools = commanding();
    const r = await rig([{ calls: ["build"] }, { text: "done" }], {
      strategy: execStrategy(),
      tools,
      admission: admitting("full").admission,
    });
    expect(
      (await runKernel(r, DEFINITION, { ...r.env, decide: point.point, exec: sandbox.handle }))
        .exit,
    ).toMatchObject({ outcome: { kind: "completed" } });
    expect([point.asked.length, tools.executed.length, sandbox.seen.length]).toEqual([1, 0, 0]);
    expect(r.strategy.decided.map((d) => d.kind)).toEqual([
      "model_step",
      "dispatch",
      "model_step",
      "finish",
    ]);
  });
});

describe("every effect through the decision point, every command through ExecHandle (AC3; REQ-KRN-126, REQ-DX-151; D-T55-6, D-T56-5)", () => {
  it("decides each call with the provider's context and the proposal's facts; a permit's Authorization reaches ExecHandle; a deny is the call's typed outcome", async () => {
    const sandbox = sandboxStandIn();
    const point = spying(createFakeDecisionPoint({ permit: ["fs.read"] }));
    const facts: unknown[] = [];
    const tools = plane(
      async (tool, permit) => (
        await (permit.exec as ExecHandle).exec(
          { kind: "argv", argv: ["git", "status"] },
          REQUEST(),
        ),
        okOutcome(tool)
      ),
      (c) =>
        c.tool === "write"
          ? [{ kind: "state.write", scope: { store: "memory", owner: "o" } } as never]
          : [READ],
      () => ({ command: { kind: "argv", argv: ["git", "status"] }, facts: { exposure: [] } }),
    );
    const outcomes: unknown[] = [];
    const r = await rig([{ calls: ["read", "write"] }, { text: "done" }], {
      strategy: execStrategy(),
      tools,
      admission: admitting("full").admission,
      decisions: {
        context: () => CONTEXT,
        facts: (e, f) => void facts.push([e.effect.ordinal, f]),
      },
      seams: { afterOutcome: (o) => void outcomes.push(o) },
    });
    await runKernel(r, DEFINITION, { ...r.env, decide: point.point, exec: sandbox.handle });
    expect(point.asked.map(([e, c]) => [e.effect.ordinal, c])).toEqual([
      [1, CONTEXT],
      [2, CONTEXT],
    ]);
    expect(facts).toEqual([
      [1, { exposure: [], command: ["git", "status"] }],
      [2, { exposure: [], command: ["git", "status"] }],
    ]);
    const permit = tools.executed[0]?.permit;
    expect(sandbox.seen).toEqual([{ ...REQUEST(), authorization: permit?.authorization }]);
    expect(outcomes).toEqual([
      okOutcome("read"),
      {
        kind: "denied",
        tool: "write",
        decision: expect.objectContaining({ seq: expect.any(Number) as unknown }) as unknown,
      },
    ]);
  });

  it.each(AUTHORIZATION_VECTORS.map((v) => [v.name, v] as const))(
    "hands ExecHandle the decision point's own authorization, unchanged and never minted: %s",
    async (_name, v) => {
      const standIn = createStandInAuthority({
        stream: { kind: "run", ref: RUN },
        seq: 2,
        hash: H("b"),
      } as never);
      const point: DecisionPoint = {
        decide: async (effect, context) => {
          standIn.mint(effect, context, v.singleUse);
          const authorization = standIn.present(v.presented[0] as never, effect, context);
          return (
            authorization ? { verdict: "permit", authorization } : { verdict: "permit" }
          ) as never;
        },
        revalidate: () => Promise.reject(new Error("unused")),
        verify: standIn.verify,
      };
      const tools = commanding(v.presented.length);
      const uses: unknown[] = [];
      const sandbox = sandboxStandIn();
      const guarded: ExecHandle = {
        ...sandbox.handle,
        exec: (c, q, o) => (
          uses.push(
            standIn.guard.use(q.authorization, {
              run: RUN,
              effect: (tools.proposedEffects[0] as ProposedEffect).effect,
              args: (tools.proposedEffects[0] as ProposedEffect).argsDigest,
            }),
          ),
          sandbox.handle.exec(c, q, o)
        ),
      };
      const r = await rig([{ calls: ["read"] }, { text: "done" }], {
        strategy: execStrategy(),
        tools,
        admission: admitting("full").admission,
      });
      const { exit } = await runKernel(r, DEFINITION, { ...r.env, decide: point, exec: guarded });
      if (v.presented[0] === "none") {
        expect([exit, uses]).toMatchObject([
          failedBy("seam_fault", "infrastructure", "decision_malformed"),
          [],
        ]);
      } else {
        expect(uses).toEqual([...v.expect]);
      }
    },
  );

  it("an ask dispatches nothing: the plane executes no asked call and no command reaches ExecHandle", async () => {
    const sandbox = sandboxStandIn();
    const tools = commanding();
    const r = await rig([{ calls: ["read", "read"] }], {
      strategy: execStrategy(),
      tools,
      admission: admitting("full").admission,
    });
    await runKernel(r, DEFINITION, {
      ...r.env,
      decide: createFakeDecisionPoint({ permit: [], ask: ["fs.read"] }),
      exec: sandbox.handle,
    });
    expect(HANDLING["authority.ask"]).toEqual({ rows: [21], next: "await_decision" });
    expect([tools.executed.length, sandbox.seen.length]).toEqual([0, 0]);
  });

  it.each([
    ["throws", { decide: () => Promise.reject(new Error("fault")) }, {}, "decision_point_threw"],
    [
      "answers no typed decision",
      { decide: async () => ({ verdict: "maybe" }) },
      {},
      "decision_malformed",
    ],
    [
      "has a context provider that throws",
      {},
      { decisions: { context: () => Promise.reject(new Error("fault")) } },
      "decision_point_threw",
    ],
  ] as const)(
    "a decision point that %s ends the run failed/seam_fault with cause infrastructure (HOST-01j)",
    async (_name, point, over, errorClass) => {
      const sandbox = sandboxStandIn();
      const r = await rig([{ calls: ["read"] }], {
        strategy: execStrategy(),
        tools: commanding(),
        admission: admitting("full").admission,
        ...over,
      });
      const { exit } = await runKernel(r, DEFINITION, {
        ...r.env,
        decide: { ...r.env.decide, ...point } as never,
        exec: sandbox.handle,
      });
      expect(exit).toMatchObject(failedBy("seam_fault", "infrastructure", errorClass));
      expect([sandbox.seen.length, kinds(r).at(-1)]).toEqual([0, "ledger.run.failed"]);
    },
  );

  it("charges each command's ExecCompletion.ms as sandbox time; a run past its sandbox_ms ceiling ends budget_exhausted on sandbox_ms", async () => {
    for (const [ceiling, expected] of [
      [5_000, { kind: "completed" }],
      [
        1_000,
        {
          kind: "budget_exhausted",
          dimension: "sandbox_ms",
          limit: 1_000,
          observed: 1_400,
          overshoot: { value: 400, provenance: "measured" },
        },
      ],
    ] as const) {
      const policy = withBudget({ sandbox_ms: ceiling });
      const r = await rig(
        [{ calls: ["read"] }, { text: "done" }],
        { strategy: execStrategy(), tools: commanding(2), admission: admitting("full").admission },
        policy,
      );
      const { exit } = await runKernel(
        r,
        { ...DEFINITION, envelope: policy },
        { ...r.env, exec: sandboxStandIn(700).handle },
      );
      expect(exit, String(ceiling)).toMatchObject({ outcome: expected });
      expect((await r.subject.made[0]!.view()).consumed.sandbox_ms).toBe(1_400);
    }
  });

  it.each([
    ["throws", sandboxStandIn(0, true)],
    ["reports no measured time", sandboxStandIn(Number.NaN)],
  ] as const)(
    "a backend that %s is lost: failed/sandbox_unavailable, cause infrastructure",
    async (_name, sandbox) => {
      const r = await rig([{ calls: ["read"] }], {
        strategy: execStrategy(),
        tools: commanding(),
        admission: admitting("full").admission,
      });
      expect(
        (await runKernel(r, DEFINITION, { ...r.env, exec: sandbox.handle })).exit,
      ).toMatchObject(failedBy("sandbox_unavailable", "infrastructure"));
    },
  );

  it("requests a budget extension as capability@2's budget.extend over the dimension's meter; contracts carries capability@2 only", () => {
    const by = { coefficient: "5", scale: 1 } as const;
    for (const d of BUDGET_DIMENSIONS) {
      const ask = budgetExtension(d, by);
      expect(ask, d).toEqual({ kind: "budget.extend", scope: { dimension: BUDGET_METERS[d], by } });
      expect(check(committedSchema("heniochos/capability-requirement@1"), ask), d).toMatchObject({
        ok: true,
      });
    }
    const types = readFileSync(
      new URL("../../contracts/src/generated/types.ts", import.meta.url),
      "utf8",
    );
    expect(new Set([...types.matchAll(/heniochos\/capability@(\d+)/gu)].map((m) => m[1]))).toEqual(
      new Set(["2"]),
    );
  });
});

describe("the sandbox's kernel half (AC4, AC5; REQ-POS-106, REQ-POS-209, REQ-POS-411, REQ-POS-323, REQ-POS-408)", () => {
  it.each([
    ["without", []],
    ["with", ["sandbox.weaken"]],
  ] as const)(
    "refuses a run-outside-the-sandbox request %s a recorded per-call grant, as the call's typed outcome; no command runs",
    async (_name, permit) => {
      const sandbox = sandboxStandIn();
      const weaken = {
        kind: "sandbox.weaken",
        scope: { mode: "none", placement: "exec" },
      } as never;
      const tools = plane(
        (tool) => okOutcome(tool),
        () => [weaken],
      );
      const outcomes: unknown[] = [];
      const r = await rig([{ calls: ["unsandboxed"] }, { text: "done" }], {
        strategy: execStrategy(),
        tools,
        admission: admitting("full").admission,
        seams: { afterOutcome: (o) => void outcomes.push(o) },
      });
      await runKernel(r, DEFINITION, {
        ...r.env,
        decide: createFakeDecisionPoint({ permit: [...permit] }),
        exec: sandbox.handle,
      });
      expect([tools.executed.length, sandbox.seen.length]).toEqual([0, 0]);
      expect(outcomes).toEqual([
        permit.length
          ? {
              kind: "tool_error",
              tool: "unsandboxed",
              errorClass: "sandbox_refused",
              message: expect.any(Object) as unknown,
            }
          : { kind: "denied", tool: "unsandboxed", decision: expect.any(Object) as unknown },
      ]);
      expect(tools.refusals.map((x) => x.code)).toEqual(
        permit.length ? ["presence_verifier_not_admitted"] : [],
      );
    },
  );

  it("offers no exec path to a strategy that declares none, and the request the sandbox sees is the plane's with only the permit's Authorization added", async () => {
    const sandbox = sandboxStandIn();
    const tools = plane((tool, permit) => okOutcome(tool, permit.exec ? "exec" : "none"));
    const r = await rig([{ calls: ["read"] }, { text: "done" }], {
      strategy: Object.assign(strategy(), { requires: { tools: "non-exec" } }),
      tools,
    });
    await runKernel(r, DEFINITION, { ...r.env, exec: sandbox.handle });
    expect(tools.executed.map((e) => e.permit.exec)).toEqual([undefined]);
    expect(committedSchema("heniochos/exec-request@1")).toMatchObject({
      additionalProperties: false,
    });
    expect(
      Object.keys(
        (committedSchema("heniochos/exec-request@1") as { properties: object }).properties,
      ).filter((k) => /profile|sandbox|fs|net|deny/iu.test(k)),
    ).toEqual([]);
    expectTypeOf<keyof Extract<AdmissionAnswer, { kind: "admitted" }>>().toEqualTypeOf<
      "kind" | "probes" | "grantsBound"
    >();
  });

  /** Static (read from source): a sandbox profile or its fields, a settings or policy layer, the host environment, a process or a module of its own. */
  const holdings = (files: ReadonlyMap<string, string>): string[] => {
    const NAMES = new Set([
      "SandboxProfile",
      "resolveSettings",
      "narrowWorkspace",
      "resolvePolicy",
      "createAuthority",
      "createDecisionPoint",
      "createSandbox",
      "process",
    ]);
    const FIELDS = new Set([
      "fs",
      "net",
      "env",
      "environment",
      "allowlist",
      "forbid",
      "extensions",
      "deny",
      "allow",
      "write",
    ]);
    const out: string[] = [];
    for (const [name, text] of files) {
      const visit = (n: ts.Node): void => {
        if (ts.isIdentifier(n) && NAMES.has(n.text)) {
          out.push(`${name}: names ${n.text}`);
        }
        if (
          (ts.isPropertyAccessExpression(n) || ts.isPropertyAssignment(n)) &&
          ts.isIdentifier(n.name) &&
          FIELDS.has(n.name.text)
        ) {
          out.push(`${name}: a profile's ${n.name.text}`);
        }
        if (
          ts.isImportDeclaration(n) &&
          ts.isStringLiteral(n.moduleSpecifier) &&
          n.moduleSpecifier.text.startsWith("node:")
        ) {
          out.push(`${name}: imports ${n.moduleSpecifier.text}`);
        }
        ts.forEachChild(n, visit);
      };
      visit(ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true));
    }
    return out;
  };
  it("holds and builds no sandbox profile, merges no layer and copies no host environment: a static check over kernel source, which each seeded line fails", () => {
    const src = new URL("../src/", import.meta.url);
    expect(
      holdings(new Map(readdirSync(src).map((f) => [f, readFileSync(new URL(f, src), "utf8")]))),
    ).toEqual([]);
    for (const line of [
      "let p: SandboxProfile | undefined;",
      "const w = profile.fs?.write?.deny;",
      "q.environment.allowlist = { ...process.env };",
      'import { spawn } from "node:child_process";',
      "const s = resolveSettings([]);",
      "const n = { net: { mode: 'none' } };",
    ]) {
      expect(holdings(new Map([["seeded.ts", line]])), line).not.toEqual([]);
    }
  });
});

describe("the minimal C0 read-only and plan mode (AC7; REQ-POS-1306; A-11; HOST-03d; D-T61-4)", () => {
  const def = (id: string, cls: string): ToolDefinition =>
    ({
      id,
      version: "1.0.0",
      provenance: { kind: "builtin", package: "@heniochos/tools" },
      model: {
        name: id,
        description: `The ${id} tool.`,
        input: {
          form: "json",
          schema: { type: "object", properties: {}, additionalProperties: false },
        },
      },
      effect: {
        class: cls,
        idempotency: cls === "irreversible" ? "none" : "natural",
        boundary: "workspace",
      },
      authority: {
        requires: () => [],
        version: "1",
        risk: "low",
        openWorld: false,
        outputTrust: "trusted",
      },
      execution: { timeoutMs: { default: 1_000, max: 2_000 } },
      output: { chars: 1_000, lines: 100 },
      cost: { kind: "compute", dimensions: ["tool_calls"] },
      observability: { otelType: "function" },
      validation: { repairs: [] },
      knobs: [],
      tier: "C0",
    }) as unknown as ToolDefinition;
  const registry = createToolRegistry([
    {
      provider: "kernel-test",
      tools: [def("read", "observe"), def("write", "idempotent"), def("shell", "irreversible")],
    },
  ]);
  const declaration = (name: string) => ({
    surfaceName: name,
    description: name,
    input: { form: "json", schema: { type: "object" }, strict: false },
  });
  const run = async (mode?: "read-only" | "plan", rejected?: ToolPlane["rejected"]) => {
    const tools = plane();
    const toolsets: unknown[] = [];
    const a = admitting("full");
    if (!registry.ok) {
      throw new Error(registry.error.code);
    }
    const r = await rig([{ calls: ["write", "shell", "read"] }, { text: "done" }], {
      tools: rejected ? { ...tools, rejected } : tools,
      admission: a.admission,
      registry: registry.value,
      project: (v) =>
        (toolsets.push(v.directive.toolset),
        {
          system: [],
          messages: [{ role: "user", content: [{ type: "text", text: "go" }] }],
          tools: ["read", "write", "shell"].map(declaration),
        }) as never,
    });
    const outcomes: unknown[] = [];
    const { exit } = await runKernel(
      { ...r, deps: { ...r.deps, seams: { afterOutcome: (o) => void outcomes.push(o) } } },
      { ...DEFINITION, ...(mode ? { mode } : {}) },
    );
    return { r, exit, tools, toolsets, outcomes, requests: a.requests };
  };

  it.each(["read-only", "plan"] as const)(
    "a %s run gives the model client no tool above observe, through effectClassToolset; a write-class call is never proposed, decided or run",
    async (mode) => {
      const { r, exit, tools, toolsets, outcomes, requests } = await run(mode);
      expect(exit).toMatchObject({ outcome: { kind: "completed" } });
      for (const q of r.model.requests) {
        expect(q.tools?.map((t) => t.surfaceName)).toEqual(["read"]);
      }
      expect(toolsets).toEqual([["read"], ["read"]]);
      expect(tools.proposedEffects).toHaveLength(1);
      expect(outcomes).toEqual([
        { kind: "rejected", rejection: "unknown_tool", errors: [] },
        { kind: "rejected", rejection: "unknown_tool", errors: [] },
        okOutcome("read"),
      ]);
      expect(payloadsOf(r, "kernel.strategy.bound")[0]).toMatchObject({ mode });
      expect(requests.map((q) => q.mode)).toEqual([mode]);
    },
  );

  it("is structural, not prompt text: the same projection with no mode gives the model every tool, and the record names no mode", async () => {
    const { r, tools, requests } = await run();
    expect(r.model.requests[0]?.tools?.map((t) => t.surfaceName)).toEqual([
      "read",
      "write",
      "shell",
    ]);
    expect(tools.proposedEffects).toHaveLength(3);
    expect(payloadsOf(r, "kernel.strategy.bound")[0]).not.toHaveProperty("mode");
    expect(requests.map((q) => q.mode)).toEqual([undefined]);
  });

  it("hands each mode-filtered call's unknown_tool to the plane's rejected member, never proposed (worker ruling 2 for T94g; ADR-309)", async () => {
    const handed: [string, unknown][] = [];
    const { exit, tools, outcomes } = await run("read-only", (call, outcome) => {
      handed.push([call.tool, outcome]);
    });
    expect(exit).toMatchObject({ outcome: { kind: "completed" } });
    const unknown = { kind: "rejected", rejection: "unknown_tool", errors: [] };
    expect(handed).toEqual([
      ["write", unknown],
      ["shell", unknown],
    ]);
    expect(outcomes.slice(0, 2)).toEqual([unknown, unknown]);
    expect(tools.proposedEffects).toHaveLength(1);
  });
});

describe("the owed rows' kernel halves (AC10; D-T48-3, D-T61-4)", () => {
  it("awaits the materialise hook once, before the placement's first command; a refused hook holds every command", async () => {
    const placements: string[] = [];
    let release: (r: Refusal | null) => void = () => undefined;
    let reached: () => void = () => undefined;
    const hooked = new Promise<void>((resolve) => (reached = resolve));
    const hook: Materialize = (placement) => (
      placements.push(placement),
      reached(),
      new Promise((resolve) => (release = resolve))
    );
    const sandbox = sandboxStandIn();
    const r = await rig([{ calls: ["read", "read"] }, { text: "done" }], {
      strategy: execStrategy(),
      tools: commanding(),
      admission: admitting("full").admission,
      materialize: hook,
    });
    const handle = createKernel(DEFINITION, r.deps).start(SPEC, {
      ...r.env,
      exec: sandbox.handle,
    } as RunEnv);
    await hooked;
    expect(sandbox.seen).toHaveLength(0);
    release(null);
    expect(await handle.exit).toMatchObject({ outcome: { kind: "completed" } });
    expect([sandbox.seen.length, placements]).toEqual([2, ["p-1"]]);

    const held = sandboxStandIn();
    const results: ExecResult[] = [];
    const refused = await rig([{ calls: ["read"] }, { text: "done" }], {
      strategy: execStrategy(),
      tools: commanding(2, results),
      admission: admitting("full").admission,
      materialize: async () => refusal("workspace_partial", "fixture"),
    });
    await runKernel(refused, DEFINITION, { ...refused.env, exec: held.handle });
    expect([held.seen.length, results.map((x) => (x as Refusal).code)]).toEqual([
      0,
      ["workspace_partial", "workspace_partial"],
    ]);
  });

  it("hands the admission seam the run's part sink: the sandbox's own records after the header and before the terminal, nothing else", async () => {
    const fence = {
      kind: "sandbox.fence.applied",
      schema: { id: "heniochos/sandbox-fence-applied@1", digest: H("0") },
      payload: {
        previous: { holder: "h-0", generation: 0 },
        placements: ["p-1"],
        method: "process-group",
        stopped: 1,
        unaccounted: 0,
        confirmed: true,
        ms: 3,
      },
    } as EventDraft;
    const codeOf = (p: Promise<unknown>) =>
      p.then(
        () => "appended",
        (e: unknown) => (e as { refusal?: Refusal }).refusal?.code,
      );
    let sink: EventSink | undefined;
    const seen: unknown[] = [];
    const a = admitting("full");
    const admission: KernelAdmission = {
      ...a.admission,
      admit: async (q) => (
        (sink = q.sink),
        seen.push(await codeOf(q.sink.append([fence]))),
        a.admission.admit(q)
      ),
    };
    const tools = plane(
      async (tool) => (
        seen.push(
          await codeOf((sink as EventSink).append([fence])),
          await codeOf((sink as EventSink).append([{ ...fence, kind: "kernel.seam.faulted" }])),
        ),
        okOutcome(tool)
      ),
    );
    const r = await rig([{ calls: ["read"] }, { text: "done" }], { tools, admission });
    await runKernel(r);
    seen.push(await codeOf((sink as EventSink).append([fence])));
    expect(seen).toEqual(["header_order", "appended", "owner_mismatch", "after_terminal"]);
    expect(
      r.ledger.log.filter((e) => e.kind === "sandbox.fence.applied").map((e) => e.producer),
    ).toEqual(["sandbox"]);
  });
});

describe("the handling table's decision-point row (AC3; REQ-DX-151)", () => {
  it("ends a faulting decision point failed/seam_fault with cause infrastructure, apart from a host seam's subject", () => {
    expect(HANDLING["authority.fault"]).toEqual({
      rows: [20, 29],
      end: { kind: "failed", reason: "seam_fault", cause: "infrastructure" },
    });
    expect(HANDLING["seam.fault"]).toMatchObject({ end: { cause: "subject" } });
  });
});

describe("K1's `any` at run start (T90a AC3; ADR-288; K1:375, :509; rows 20, 23–25)", () => {
  const anyStrategy = () => Object.assign(strategy(), { requires: { tools: "any" } });
  const need = (kind: string) => ({ kind, scope: {} }) as unknown as CapabilityRequirement;
  const NET = need("net.fetch");
  const ECHO = { kind: "argv", argv: ["echo", "tests"] } as const;
  /** A plane where `fetch` needs only `net.fetch` and names no command, and every other call reads with a command, run through the permit's handle when it has one. */
  const onPath = () =>
    plane(
      async (tool, permit) => (
        permit.exec && (await permit.exec.exec(ECHO, REQUEST())),
        okOutcome(tool, permit.exec ? "exec" : "none")
      ),
      (c) => (c.tool === "fetch" ? [NET] : [READ]),
      (c) => (c.tool === "fetch" ? {} : { command: ECHO }),
    );
  const REFUSED = {
    kind: "ended",
    outcome: {
      kind: "refused",
      by: "sandbox",
      reason: "enforcement_unavailable",
      cause: "infrastructure",
    },
    refusal: { code: "enforcement_unavailable", path: ["admission"] },
  };

  it.each(["full", "partial"] as const)(
    "an `any` run admitted under a %s probe gets the handle: the permit's Authorization on the command, its time charged, the materialise hook first",
    async (level) => {
      const order: string[] = [];
      const sandbox = sandboxStandIn(700);
      const tracked: ExecHandle = {
        ...sandbox.handle,
        exec: (c, q, o) => (order.push("command"), sandbox.handle.exec(c, q, o)),
      };
      const tools = onPath();
      const policy = withBudget({ sandbox_ms: 5_000 });
      const r = await rig(
        [{ calls: ["read"] }, { text: "done" }],
        {
          strategy: anyStrategy(),
          tools,
          admission: admitting(level).admission,
          materialize: async (p) => (order.push(`materialize ${p}`), null),
        },
        policy,
      );
      const { exit } = await runKernel(
        r,
        { ...DEFINITION, envelope: policy },
        { ...r.env, exec: tracked },
      );
      expect(exit).toMatchObject({ outcome: { kind: "completed" } });
      expect(sandbox.seen).toEqual([
        { ...REQUEST(), authorization: tools.executed[0]?.permit.authorization },
      ]);
      expect(order).toEqual(["materialize p-1", "command"]);
      expect((await r.subject.made[0]!.view()).consumed.sandbox_ms).toBe(700);
    },
  );

  it.each([
    ["a probe at none", () => ({ admission: admitting("none").admission }), true],
    [
      "no probe report",
      () => ({ admission: { admit: async () => ({ kind: "admitted", probes: [] }) } }),
      true,
    ],
    ["no admission seam", () => ({}), true],
    [
      "a full probe but no ExecHandle bound",
      () => ({ admission: admitting("full").admission }),
      false,
    ],
  ] as const)(
    "an `any` run with %s starts and runs a call off the command path with no handle; its first exec call ends it refused, never decided",
    async (_name, over, bound) => {
      const sandbox = sandboxStandIn();
      const point = spying(createFakeDecisionPoint({ permit: ["fs.read", "net.fetch"] }));
      const tools = onPath();
      const r = await rig([{ calls: ["fetch", "read", "read"] }, { text: "never" }], {
        strategy: anyStrategy(),
        tools,
        ...(over() as Partial<KernelDeps>),
      });
      const { exit } = await runKernel(r, DEFINITION, {
        ...r.env,
        decide: point.point,
        ...(bound ? { exec: sandbox.handle } : {}),
      });
      expect(exit).toMatchObject(REFUSED);
      expect([
        point.asked.length,
        tools.executed.map((e) => [e.call.tool, e.permit.exec]),
        sandbox.seen.length,
        r.model.requests.length,
      ]).toEqual([1, [["fetch", undefined]], 0, 1]);
      const k = kinds(r);
      expect(k).toContain("ledger.run.started");
      expect(k.filter((x) => x === "ledger.turn.closed")).toHaveLength(1);
      expect(k.slice(-2)).toEqual(["ledger.turn.closed", "ledger.run.refused"]);
    },
  );

  it.each([
    ["a named command", [NET], true],
    ["an exec requirement", [need("exec")], false],
    ["an fs.read requirement", [READ], false],
    ["an fs.write requirement", [need("fs.write")], false],
    ["exec and sandbox.weaken", [need("exec"), need("sandbox.weaken")], false],
  ] as const)(
    "an unenforced `any` run's call with %s is on the command path: refused at the check, before any decision",
    async (_name, requirements, command) => {
      const point = spying(
        createFakeDecisionPoint({
          permit: ["exec", "fs.read", "fs.write", "net.fetch", "sandbox.weaken"],
        }),
      );
      const tools = plane(
        (tool) => okOutcome(tool),
        () => requirements,
        () => (command ? { command: ECHO } : {}),
      );
      const r = await rig([{ calls: ["call"] }, { text: "never" }], {
        strategy: anyStrategy(),
        tools,
        admission: admitting("none").admission,
      });
      const { exit } = await runKernel(r, DEFINITION, { ...r.env, decide: point.point });
      expect(exit).toMatchObject(REFUSED);
      expect([point.asked.length, tools.executed.length, tools.refusals.length]).toEqual([0, 0, 0]);
    },
  );

  it("refuses an `any` strategy with no tools plane bound refused/unsupported_requirement, before any probe", async () => {
    const a = admitting("full");
    const r = await rig([{ text: "never" }], { strategy: anyStrategy(), admission: a.admission });
    expect((await runKernel(r)).exit).toMatchObject({
      outcome: { kind: "refused", by: "kernel", reason: "unsupported_requirement" },
      refusal: { path: ["strategy", "requires", "tools"] },
    });
    expect([kinds(r), a.probe.probed.length]).toEqual([[...HEADER, "ledger.run.refused"], 0]);
  });

  it.each(["non-exec", "none"] as const)(
    "offers a %s strategy no handle and never refuses its command path, enforced or not",
    async (value) => {
      for (const level of ["full", "none"] as const) {
        const sandbox = sandboxStandIn();
        const tools = onPath();
        const r = await rig([{ calls: ["read"] }, { text: "done" }], {
          strategy: Object.assign(strategy(), { requires: { tools: value } }),
          tools,
          admission: admitting(level).admission,
        });
        const { exit } = await runKernel(r, DEFINITION, { ...r.env, exec: sandbox.handle });
        expect(exit, level).toMatchObject({ outcome: { kind: "completed" } });
        expect([tools.executed.map((e) => e.permit.exec), sandbox.seen.length], level).toEqual([
          [undefined],
          0,
        ]);
      }
    },
  );
});
