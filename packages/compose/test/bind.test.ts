// T26 AC4, AC5, AC8 (REQ-KRN-207, REQ-KRN-218, REQ-KRN-232, REQ-SEC-335; SD-052; ADR-120): a run's
// plan is stored by digest and bound once; a resume reads back the recorded plan, never a newer one;
// compose's C0 kinds are stated with durable audit retention and bounded bodies; nothing is loaded
// into a running participant. The header-order check against the ledger is tooling's (T23's order).
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { type RunRef, digest, kindTable, unwrap } from "@heniochos/contracts";
import { SLOT_KEYS } from "@heniochos/contracts/compose";
import {
  COMPOSE_EVENT_SCHEMAS,
  assemble,
  createPlanBinder,
  planBoundDraft,
  planDigest,
  resolvePlan,
  toPlan,
} from "@heniochos/compose";
import { describe, expect, it } from "vitest";
import {
  ARGS,
  type Journal,
  SMALL,
  TOOLS,
  WATCH,
  component,
  planStore,
  runLog,
} from "./fixtures/assembly.fixture.js";
import {
  ASSEMBLE,
  COMPACT,
  OUTPUT,
  RUN,
  SCOPE,
  declare,
  firstPartyOf,
  plan,
  use,
} from "./fixtures/plans.fixture.js";

const SCHEMAS = new URL("../../contracts/schemas/compose/", import.meta.url);
const SRC = new URL("../src/", import.meta.url);
const NEW_RUN = { scope: SCOPE, run: "run-9" } as RunRef;
const resolved = (p = SMALL) => {
  const r = toPlan(p);
  if (!r.ok) {
    throw new Error("the fixture plan resolves");
  }
  return r.value;
};
const CHANGED = plan([...SMALL.components, use(COMPACT)]);

describe("the plan bound by digest (AC4)", () => {
  it("stores the plan as an artifact whose text is retrievable by the plan digest, and binds the run to that artifact", async () => {
    const store = planStore();
    const r = resolved();
    const bound = unwrap(await createPlanBinder({}, { plans: store }).bind(RUN, r), "compose");
    const text = await store.get(bound.planDigest);
    expect(text).toBeDefined();
    expect(
      unwrap(planDigest(JSON.parse(text as string) as Parameters<typeof planDigest>[0]), "compose"),
    ).toBe(r.planDigest);
    expect(bound.binding).toEqual({ ...r.binding, plan: bound.binding.plan });
    expect(bound.binding.plan.digestDomain).toBe("keyed-content@1");
    expect(planBoundDraft(bound)).toEqual({
      kind: "compose.plan.bound",
      schema: COMPOSE_EVENT_SCHEMAS["compose.plan.bound"],
      payload: { run: RUN, binding: bound.binding },
    });
  });

  it("keeps a run's plan for its whole lifetime: another plan for the run is refused, the same plan is the binding already made, and a changed plan binds only a new run", async () => {
    const store = planStore();
    const binder = createPlanBinder({}, { plans: store });
    const first = unwrap(await binder.bind(RUN, resolved()), "compose");
    const changed = resolved(CHANGED);
    expect(changed.planDigest).not.toBe(first.planDigest);
    expect(await binder.bind(RUN, changed)).toEqual({
      ok: false,
      error: expect.objectContaining({ code: "plan_already_bound" }) as unknown,
    });
    expect(store.texts.has(changed.planDigest)).toBe(false);
    expect(unwrap(await binder.bind(RUN, resolved()), "compose")).toBe(first);
    expect(unwrap(await binder.bind(NEW_RUN, changed), "compose").planDigest).toBe(
      changed.planDigest,
    );
  });

  it("rebuilds a resumed run's assembly from the digest its header recorded, even when a newer plan exists", async () => {
    const store = planStore();
    const recorded = unwrap(
      await createPlanBinder({}, { plans: store }).bind(RUN, resolved()),
      "compose",
    ).binding;
    await createPlanBinder({}, { plans: store }).bind(NEW_RUN, resolved(CHANGED));
    const binder = createPlanBinder({}, { plans: store });
    const back = unwrap(await binder.resume(RUN, recorded), "compose");
    expect(back.planDigest).toBe(recorded.planDigest);
    expect(await binder.bind(RUN, resolved(CHANGED))).toMatchObject({
      ok: false,
      error: { code: "plan_already_bound" },
    });
    const journal: Journal = [];
    const a = await assemble(back, {
      components: [
        component(ASSEMBLE, journal),
        component(OUTPUT, journal),
        component(TOOLS, journal),
        component(ARGS, journal),
        component(WATCH, journal),
      ],
      seams: {},
      sinks: runLog().sinks,
    });
    expect(a.ok && a.value.planDigest).toBe(recorded.planDigest);
    expect(a.ok && a.value.slot(SLOT_KEYS.contextCompact)).toEqual([]);
  });

  it("refuses a resume whose recorded plan is absent from the store, or whose stored text is another plan", async () => {
    const store = planStore();
    const recorded = unwrap(
      await createPlanBinder({}, { plans: store }).bind(RUN, resolved()),
      "compose",
    ).binding;
    expect(await createPlanBinder({}, { plans: planStore() }).resume(RUN, recorded)).toMatchObject({
      ok: false,
      error: { code: "plan_artifact_missing" },
    });
    store.texts.set(recorded.planDigest, JSON.stringify(resolved(CHANGED).plan));
    expect(await createPlanBinder({}, { plans: store }).resume(RUN, recorded)).toMatchObject({
      ok: false,
      error: { code: "plan_artifact_mismatch" },
    });
    store.texts.set(recorded.planDigest, "{");
    expect(await createPlanBinder({}, { plans: store }).resume(RUN, recorded)).toMatchObject({
      ok: false,
      error: { code: "plan_artifact_mismatch" },
    });
  });

  it("refuses a resolution whose digest is not its plan's, and never freezes the caller's objects", async () => {
    const r = resolved();
    expect(
      await createPlanBinder({}, { plans: planStore() }).bind(RUN, {
        ...r,
        planDigest: resolved(CHANGED).planDigest,
      }),
    ).toMatchObject({ ok: false, error: { code: "plan_artifact_mismatch" } });
    const run = { scope: { ...SCOPE }, run: "run-5" } as RunRef;
    const b = unwrap(await createPlanBinder({}, { plans: planStore() }).bind(run, r), "compose");
    expect([Object.isFrozen(run), Object.isFrozen(b), Object.isFrozen(b.binding.plan)]).toEqual([
      false,
      true,
      true,
    ]);
  });

  it("refuses a binder without its plan store or with configuration", () => {
    expect(() => createPlanBinder({}, {} as never)).toThrow(/plans/u);
    expect(() => createPlanBinder({ x: 1 } as never, { plans: planStore() })).toThrow();
  });
});

describe("compose's C0 events (AC5)", () => {
  it("states the four C0 kinds with durable audit retention and a derived body cap, each draft naming its committed schema", () => {
    for (const [kind, ref] of Object.entries(COMPOSE_EVENT_SCHEMAS)) {
      const spec = kindTable.find((k) => k.kind === kind);
      expect(spec, kind).toMatchObject({
        durability: "durable",
        retention: "audit",
        versions: [1],
        tier: "C0",
      });
      expect(typeof spec?.maxBodyBytes === "number" && spec.maxBodyBytes < 65_536).toBe(true);
      const file = JSON.parse(
        readFileSync(
          new URL(`${ref.id.slice("heniochos/compose/".length, -2)}.1.json`, SCHEMAS),
          "utf8",
        ),
      ) as { readonly $id?: unknown };
      expect(file.$id).toBe(ref.id);
      expect(unwrap(digest(file), "compose")).toBe(ref.digest);
    }
  });

  it("names a component's instance id as the producer of every event it appends, and compose's own events under compose", async () => {
    const log = runLog();
    const bound = unwrap(
      await createPlanBinder({}, { plans: planStore() }).bind(RUN, resolved()),
      "compose",
    );
    const r = await assemble(bound, {
      components: [
        component(ASSEMBLE, []),
        component(OUTPUT, []),
        component(TOOLS, [], {
          value: (_j, deps) => () =>
            deps.sink?.append([
              {
                kind: "tools.call.completed",
                schema: { id: "heniochos/fixture@1", digest: `sha256:${"f".repeat(64)}` },
                payload: {},
              },
            ] as never),
        }),
        component(ARGS, []),
        component(WATCH, []),
      ],
      seams: {},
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
    const tools = resolved().plan.instances.find((i) => i.slot === SLOT_KEYS.toolsProvider)?.id;
    expect(log.events.filter((e) => !e.kind.startsWith("compose.")).map((e) => e.producer)).toEqual(
      [{ part: "tools", instance: tools, version: "0.1.0" }],
    );
    expect(
      log.events
        .filter((e) => e.kind.startsWith("compose."))
        .every((e) => e.producer.part === "compose"),
    ).toBe(true);
  });
});

describe("no in-run load (AC8; REQ-SEC-335's C0 slice)", () => {
  it("refuses learned code for a running run: as another plan for the bound run, and as a model-authored component of its own run", async () => {
    const learned = use(declare("@acme/learned#tool", SLOT_KEYS.toolsProvider), {
      origin: { kind: "model-authored", run: RUN },
      placement: "sandboxed-exec",
    });
    const binder = createPlanBinder({}, { plans: planStore() });
    unwrap(await binder.bind(RUN, resolved()), "compose");
    expect(await binder.bind(RUN, resolved(plan([...SMALL.components, learned])))).toMatchObject({
      ok: false,
      error: { code: "plan_already_bound" },
    });
    const r = resolvePlan(plan([...SMALL.components, learned]), {
      run: RUN,
      firstParty: firstPartyOf(SMALL),
    });
    expect(r.ok ? [] : r.error.map((i) => i.code)).toContain("model_authored_same_run");
  });

  it("compose's source has no dynamic import, require, eval, Function constructor or vm: code reaches a run only as a component the host created it from", () => {
    const files = readdirSync(SRC).filter((f) => f.endsWith(".ts"));
    expect(files.length).toBeGreaterThan(5);
    for (const f of files) {
      const text = readFileSync(join(SRC.pathname, f), "utf8").replace(
        /\/\*[\s\S]*?\*\/|\/\/.*$/gmu,
        "",
      );
      expect(text, f).not.toMatch(
        /\bimport\s*\(|\brequire\s*\(|\beval\s*\(|\bnew\s+Function\b|node:vm|from\s+"vm"/u,
      );
    }
  });
});
