import "./no-network.js";
// T95 AC1 (deliverable 1; SD-166; REQ-DX-300; D-T76-3): `createReferenceEngine` over `sdk`'s round-1
// composition, on a per-test temporary home with every host reader injected and `sdk`'s real sidecar
// child.
// - **It starts the one engine** through the supervisor, and a client of it is the schema-defined
//   Engine client over one credential's binding. `close` drains the composition, custody last.
// - **It builds the command tree** from each shipped definition's published component list: the
//   components and digests `compileDefinition` gives for the definitions the entry compiled.
// - **The production compile (D-T76-3).** A definition whose compaction sets `stateCarrier: "off"` is
//   refused with compose's `research_only_refused` at its knob, before any composition is built, while
//   the same plan compiles outside production.
// - **Refusals** are typed values, each with its part's own code, and a refusal before the start
//   builds no composition: the configuration, a missing binding, the host's layout, the start.
// - **The operator setting (FIX.9 AC5; ADR-401).** `operator.workspaceInclude` reaches the authority
//   configuration the engine hands `LiveRuns`, absent states none, and an include that is not absolute
//   and resolved, or an unknown member, is refused `config_invalid` before any binding is read.
import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  type CodingDefinition,
  type PublishedDefinition,
  budget,
  compileDefinition,
  compose,
  contracts,
  createLiveCoreComposition,
  referenceCodingDefinition,
  referenceConversationDefinition,
  sandbox,
} from "@heniochos/sdk";
import { describe, expect, it } from "vitest";
import { commandAt, createReferenceEngine } from "../src/index.js";
import {
  CONFIG,
  LATER,
  MODEL,
  SCOPE,
  bindings,
  fakeComposition,
  reference,
  started,
  world,
} from "./support.js";

/** The coding definition with its compaction's state carrier off: a research-only plan. */
function researchDefinition(): CodingDefinition {
  const base = referenceCodingDefinition({ model: MODEL });
  const components = base.plan.components.map((c) =>
    c.name === "compact" ? { ...c, config: { ...c.config, stateCarrier: "off" } } : c,
  );
  return { ...base, plan: { ...base.plan, components } };
}
const compiled = (definition: PublishedDefinition) => {
  const r = compileDefinition(definition);
  if (!r.ok) {
    throw new Error(JSON.stringify(r.error));
  }
  return r.value;
};

describe("createReferenceEngine starts the one engine (AC1)", () => {
  it("starts the composition through the supervisor and answers the schema-defined client over a credential", async () => {
    const w = world("start");
    const engine = await started(w);
    expect(engine.scope).toEqual(SCOPE);
    expect(existsSync(join(w.home, ".heniochos", "data", "ledger.db"))).toBe(true);

    const connection = engine.open();
    if (!connection.ok) {
      throw new Error(connection.error.code);
    }
    const discovered = await connection.value.client.server.discover({});
    expect(discovered).toMatchObject({
      kind: "result",
      value: { protocol: { id: "heniochos/engine@1" } },
    });
    const methods = discovered.kind === "result" ? discovered.value.methods : [];
    expect(methods).toEqual(expect.arrayContaining(["runs/start", "runs/events", "content/read"]));
    connection.value.close();

    const drained = await engine.close(LATER);
    expect(drained).toMatchObject({ kind: "drained", completed: true });
    const stopped = drained.kind === "drained" ? drained.stopped : [];
    expect(stopped.at(-1)).toBe("custody");
  });

  it("builds the command tree from the published component list of each definition it compiled", async () => {
    const engine = await started(world("tree"));
    const coding = compiled(referenceCodingDefinition({ model: MODEL }));
    const conversation = compiled(referenceConversationDefinition({ model: MODEL }));

    expect(engine.definitions.map((d) => [d.key, d.definition, d.cell])).toEqual([
      ["coding", coding.definition, "reference"],
      ["conversation", conversation.definition, "conversation"],
    ]);
    for (const [key, plan] of [
      ["coding", coding],
      ["conversation", conversation],
    ] as const) {
      for (const verb of ["start", "definitions"]) {
        const entry = commandAt(engine.commands, [verb, key])?.entry;
        expect(entry?.components, `${verb} ${key}`).toEqual(plan.components);
        expect(entry?.planDigest).toBe(plan.planDigest);
        expect(entry?.settingsDigest).toBe(plan.settingsDigest);
      }
    }
    expect(commandAt(engine.commands, ["start", "coding"])?.entry?.verified).toBe(true);
    expect(commandAt(engine.commands, ["start", "conversation"])?.entry?.verified).toBe(false);
  });
});

describe("the production compile refuses a research-only plan (D-T76-3)", () => {
  it("refuses stateCarrier off with compose's code at its knob, and builds no composition", async () => {
    const recorded = fakeComposition();
    const r = await reference(world("research"), {
      definitions: { coding: researchDefinition() },
      createComposition: recorded.create,
    });
    expect(r).toMatchObject({
      ok: false,
      error: {
        code: "research_only_refused",
        path: ["definitions", "coding", "components", 2, "config", "stateCarrier"],
      },
    });
    expect(recorded.constructed).toEqual([]);
  });

  it("refuses it because the compile is a production one: the same plan compiles outside production", () => {
    const plan = researchDefinition().plan;
    const outside = compose.toPlan(plan, { resolveEnvelope: budget.resolveExecutionEnvelope });
    expect(outside.ok).toBe(true);
  });
});

describe("refusals are typed values, and none before the start builds a composition (AC1)", () => {
  it.each([
    [
      "an identifier outside the pattern",
      { ...CONFIG, deployment: "not an id" },
      ["config", "deployment"],
    ],
    ["a member the schema does not name", { ...CONFIG, extra: true }, ["config"]],
    ["a model with no endpoint", { ...CONFIG, model: { model: "m" } }, ["config", "model"]],
  ])("refuses config_invalid for %s", async (_name, config, path) => {
    const recorded = fakeComposition();
    const w = world("config");
    const r = await createReferenceEngine(
      config as never,
      bindings(w, { createComposition: recorded.create }),
    );
    expect(r).toMatchObject({ ok: false, error: { code: "config_invalid" } });
    expect(r.ok ? [] : r.error.path?.slice(0, path.length)).toEqual(path);
    expect(recorded.constructed).toEqual([]);
  });

  it.each(["host", "fetch", "identity", "run"] as const)(
    "refuses seam_missing for a missing %s binding",
    async (name) => {
      const recorded = fakeComposition();
      const given = { ...bindings(world("seam"), { createComposition: recorded.create }) };
      delete (given as Partial<typeof given>)[name];
      const r = await createReferenceEngine(CONFIG, given);
      expect(r).toMatchObject({ ok: false, error: { code: "seam_missing", path: ["deps", name] } });
      expect(recorded.constructed).toEqual([]);
    },
  );

  it("the preflight refuses a platform with no C0 layout with the support statement's code, before the layout", async () => {
    const recorded = fakeComposition();
    const r = await reference(world("platform", { platform: () => "win32" }), {
      createComposition: recorded.create,
    });
    const refusing = sandbox.supportStatement().platforms.find((p) => p.status === "refusing");
    expect(r).toMatchObject({
      ok: false,
      error: {
        code: refusing?.status === "refusing" && refusing.refusal,
        path: ["host", "platform"],
      },
    });
    expect(recorded.constructed).toEqual([]);
  });

  it("drains a started composition whose engine is not ready, and answers the engine field's refusal", async () => {
    const refusal = contracts.refusal("engine_unavailable", "the engine role is not ready", [
      "engine",
    ]);
    const recorded = fakeComposition(refusal, true);
    const r = await reference(world("unready"), { createComposition: recorded.create });
    expect(r).toMatchObject({ ok: false, error: { code: "engine_unavailable", path: ["engine"] } });
    expect(recorded.drained).toEqual(["2026-01-01T00:00:00.000Z"]);
  });

  it("answers the supervisor's refusal when the composition does not start, after one construction", async () => {
    const refusal = contracts.refusal("custody_unavailable", "custody did not start", ["custody"]);
    const recorded = fakeComposition(refusal);
    const r = await reference(world("refused"), { createComposition: recorded.create });
    expect(r).toMatchObject({
      ok: false,
      error: { code: "custody_unavailable", path: ["custody"] },
    });
    expect(recorded.constructed).toHaveLength(1);
    expect(recorded.constructed[0]?.config).toEqual({
      deployment: CONFIG.deployment,
      scope: SCOPE,
    });
  });
});

describe("the operator setting reaches the run's authority, or is refused first (FIX.9 AC5)", () => {
  const ABS = "/fixture/seeded/.npmrc";
  it("hands authority the include when given, and an engine so configured starts", async () => {
    const handed: unknown[] = [];
    const recording = ((c, d) => (
      handed.push(d.runs.authority),
      createLiveCoreComposition(c, d)
    )) as typeof createLiveCoreComposition;
    const config = { ...CONFIG, operator: { workspaceInclude: [ABS] } };
    await started(world("operator"), { createComposition: recording }, config);
    expect(handed).toMatchObject([{ operator: { workspaceInclude: [ABS] } }]);
  });

  it("hands exactly the policies and roots when the setting is absent", async () => {
    const recorded = fakeComposition();
    await reference(world("operator-none"), { createComposition: recorded.create });
    expect(Object.keys(recorded.constructed[0]?.deps.runs.authority ?? {})).toEqual([
      "policies",
      "roots",
    ]);
  });

  it.each<[string, string | undefined, number | undefined]>([
    ["a relative path", "fixture/seeded/.npmrc", 1],
    ["a . segment", "/fixture/./seeded/.npmrc", 1],
    ["a .. segment", "/fixture/../seeded/.npmrc", 1],
    ["an empty string", "", 1],
    ["an unknown member", undefined, undefined],
  ])("refuses config_invalid for %s, reading no binding", async (_name, entry, at) => {
    const recorded = fakeComposition();
    const read: string[] = [];
    const given = new Proxy(
      bindings(world("operator-bad"), { createComposition: recorded.create }),
      {
        get: (t, k, r): unknown => (read.push(String(k)), Reflect.get(t, k, r) as unknown),
      },
    );
    const operator =
      entry === undefined
        ? { workspaceInclude: [ABS], direct: ["X"] }
        : { workspaceInclude: [ABS, entry] };
    const r = await createReferenceEngine({ ...CONFIG, operator } as never, given);
    // An unknown member is refused under `operator`, at its own key, as the schema's validator names it.
    const path = [
      "config",
      "operator",
      ...(at === undefined ? ["direct"] : ["workspaceInclude", at]),
    ];
    expect(r).toMatchObject({ ok: false, error: { code: "config_invalid", path } });
    expect([read, recorded.constructed]).toEqual([[], []]);
  });
});
